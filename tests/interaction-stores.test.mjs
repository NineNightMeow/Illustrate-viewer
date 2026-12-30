import assert from "node:assert/strict";
import test, { after, beforeEach } from "node:test";
import { createPinia, setActivePinia } from "pinia";
import { createServer } from "vite";

const vite = await createServer({ appType: "custom", server: { middlewareMode: true, hmr: false } });
const requests = [];
globalThis.window = {
  __TAURI_INTERNALS__: {
    invoke: (command, args) => new Promise((resolve, reject) => {
      requests.push({ command, args, resolve, reject });
    }),
  },
};
const { useFavoriteStore } = await vite.ssrLoadModule("/src/features/favorites/favoriteStore.ts");
const { useSearchStore } = await vite.ssrLoadModule("/src/features/search/searchStore.ts");
const { useQuickPreviewStore } = await vite.ssrLoadModule("/src/features/gallery/quickPreviewStore.ts");

beforeEach(() => {
  requests.length = 0;
  setActivePinia(createPinia());
});
after(async () => {
  await vite.close();
  delete globalThis.window;
});

test("a failed favorite edit rolls back only its own image, with duplicate writes blocked", async () => {
  const store = useFavoriteStore();
  store.favoriteIds = ["a", "b"];
  const removeA = store.toggle("a");
  const addC = store.toggle("c");
  const removeB = store.toggle("b");
  await store.toggle("a");
  assert.deepEqual(requests.map((r) => r.command), ["remove_favorite", "add_favorite", "remove_favorite"]);
  requests[1].resolve();
  requests[2].resolve();
  await Promise.all([addC, removeB]);
  requests[0].reject('{"code":"favorite_image_not_found"}');
  assert.equal(await removeA, true);
  assert.deepEqual(store.favoriteIds, ["a", "c"]);
  assert.equal(store.error, "favorite_image_not_found");
  assert.deepEqual(store.pendingIds, []);

  const addD = store.toggle("d");
  const addE = store.toggle("e");
  requests[3].reject(new Error("offline"));
  assert.equal(await addD, false);
  assert.equal(store.error, "favorite_persistence_failed");
  assert.deepEqual(store.pendingIds, ["e"]);
  requests[4].resolve();
  await addE;
  assert.deepEqual(store.favoriteIds, ["a", "c", "e"]);
});

test("stale favorite loads cannot clear pending edits or replace a newer load", async () => {
  const store = useFavoriteStore();
  const stale = store.load();
  const current = store.load();
  const pending = store.toggle("b");
  requests[0].resolve([{ id: "old" }]);
  await stale;
  assert.equal(store.isLoading, true);
  requests[1].resolve([{ id: "a" }]);
  await current;
  assert.deepEqual(store.favoriteIds, ["a", "b"]);
  requests[2].reject("failed");
  await pending;
  assert.deepEqual(store.favoriteIds, ["a"]);
});

test("removing the last search condition clears loading and ignores late failures", async () => {
  const store = useSearchStore();
  store.filters.favoritesOnly = true;
  const pending = store.search();
  assert.equal(store.isLoading, true);
  store.filters.favoritesOnly = false;
  await store.search();
  assert.equal(store.isLoading, false);
  requests[0].reject("old search failed");
  await pending;
  assert.equal(store.hasSearched, false);
  assert.equal(store.error, null);
  assert.deepEqual(store.assets, []);
});

test("switching or closing Quick Preview invalidates unfinished image preparation", async () => {
  const store = useQuickPreviewStore();
  const first = store.open({ id: "a" });
  const second = store.open({ id: "b" });
  requests[0].resolve("a.png");
  await first;
  assert.equal(store.sourcePath, null);
  assert.equal(store.currentImageId, "b");
  assert.equal(store.isLoading, true);
  store.close();
  requests[1].reject("source_missing");
  await second;
  assert.equal(store.hasError, false);
  assert.equal(store.isOpen, false);
  assert.equal(store.currentImageId, null);
});
