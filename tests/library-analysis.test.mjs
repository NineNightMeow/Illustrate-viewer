import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createPinia, setActivePinia } from "pinia";
import { createServer } from "vite";
import { setTimeout as delay } from "node:timers/promises";

const vite = await createServer({
  appType: "custom", server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true },
});
const { useAnalysisStore } = await vite.ssrLoadModule("/src/features/metadata/analysisStore.ts");
after(() => { delete globalThis.window; return vite.close(); });

async function until(predicate) {
  for (let i = 0; i < 120; i++) {
    if (predicate()) return;
    await delay(10);
  }
  assert.fail("timed out waiting for the queue");
}

test("analysis pauses between batches, resumes at the cursor and reports per-file failures", async () => {
  const store = useAnalysisStore(createPinia());
  const calls = [];
  globalThis.window = { __TAURI_INTERNALS__: { invoke: async (command, args) => {
    if (command === "library_analysis_status") return [
      { libraryId: "a", metadata: 4, fingerprint: 0, total: 5, exactGroups: 0 },
    ];
    calls.push([args.libraryId, args.after]);
    return args.after ? { cursor: null, completed: 0, failed: 1 } : { cursor: "four", completed: 4, failed: 0 };
  } } };
  store.start("a", "metadata");
  const job = store.find("a", "metadata");
  store.toggle(job);
  await until(() => job.cursor === "four");
  await delay(50);
  assert.deepEqual(calls, [["a", ""]]);
  store.toggle(job);
  await until(() => store.revisions.metadata === 1);
  assert.deepEqual(calls, [["a", ""], ["a", "four"]]);
  assert.equal(job.failed, 1);
  assert.equal(store.totals.metadata, 4);
  assert.equal(store.totals.total, 5);
});

test("removing a library invalidates the active batch and leaves the next job usable", async () => {
  const store = useAnalysisStore(createPinia());
  let finish;
  globalThis.window = { __TAURI_INTERNALS__: { invoke: async (command, args) => {
    if (command === "library_analysis_status") return [];
    if (args.libraryId === "old") return new Promise((resolve) => { finish = resolve; });
    return { cursor: null, completed: 1, failed: 0 };
  } } };
  store.start("old", "fingerprint");
  store.remove("old");
  store.start("new", "fingerprint");
  finish({ cursor: "ignored", completed: 4, failed: 0 });
  await until(() => store.revisions.fingerprint === 1);
  assert.equal(store.find("old", "fingerprint"), undefined);
  assert.equal(store.find("new", "fingerprint").done, true);
});

test("complete scans start only metadata, partial scans preserve the warning and skip background work", async () => {
  const pinia = createPinia();
  setActivePinia(pinia);
  const library = { id: "lib", name: "Images" };
  let skippedEntries = 0;
  const kinds = [];
  globalThis.window = { __TAURI_INTERNALS__: { invoke: async (command, args) => {
    switch (command) {
      case "scan_library": return { library, assets: [{ id: "lib:a" }], skippedEntries };
      case "library_analysis_status": return [
        { libraryId: "lib", total: 1, metadata: 1, fingerprint: 0, exactGroups: 0 },
      ];
      case "analyze_library_batch":
        kinds.push(args.kind);
        return { cursor: null, completed: 1, failed: 0 };
      default: throw new Error(command);
    }
  } } };
  const { useLibraryStore } = await vite.ssrLoadModule("/src/features/library/libraryStore.ts");
  const libraries = useLibraryStore(pinia);
  libraries.libraries = [library];
  const analysis = useAnalysisStore(pinia);
  await libraries.scanLibrary("lib");
  await until(() => analysis.revisions.metadata === 1);
  assert.deepEqual(kinds, ["metadata"]);
  skippedEntries = 2;
  await libraries.scanLibrary("lib");
  assert.equal(libraries.scannerStates.lib.skippedEntries, 2);
  assert.equal(analysis.find("lib", "metadata"), undefined);
  assert.deepEqual(kinds, ["metadata"]);
});
