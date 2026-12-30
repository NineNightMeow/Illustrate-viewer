import { createApp, h, nextTick } from "vue";
import { createPinia } from "pinia";
import { createI18n } from "vue-i18n";
import { createRouter, createWebHashHistory, RouterView } from "vue-router";
import zhCN from "../../src/i18n/zh-CN";
import "../../src/shared/styles/globals.scss";
import Topbar from "../../src/shared/components/layout/Topbar.vue";
import Gallery from "../../src/features/gallery/GalleryPage.vue";
import Search from "../../src/features/search/SearchPage.vue";
import Favorites from "../../src/features/favorites/FavoritesPage.vue";
import Collection from "../../src/features/collections/CollectionDetailPage.vue";
import Tag from "../../src/features/tags/TagDetailPage.vue";
import Smart from "../../src/features/smartCollections/SmartCollectionDetailPage.vue";
import Viewer from "../../src/features/viewer/ViewerPage.vue";
import { useLibraryStore } from "../../src/features/library/libraryStore";
import { useThumbnailStore } from "../../src/features/library/thumbnailStore";
import { useSearchStore } from "../../src/features/search/searchStore";
import { useQuickPreviewStore } from "../../src/features/gallery/quickPreviewStore";
import { useViewerStore } from "../../src/features/viewer/viewerStore";

const assets = Array.from({ length: 50 }, (_, i) => ({
  id: String(i), libraryId: "lib", path: i + ".png", filename: i + ".png", extension: "png",
}));
const favorites = new Set(assets.slice(2).map((asset) => asset.id));
const library = { id: "lib", name: "Test" };
const calls = [];
let failFavorite = false;
window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} };
window.__TAURI_INTERNALS__ = {
  transformCallback: () => 1,
  convertFileSrc: () => "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=",
  async invoke(command, args) {
    calls.push(command);
    switch (command) {
      case "list_libraries":
      case "list_tags":
      case "list_collections": return [library];
      case "list_smart_collections": return [{ ...library, rule: { kind: "format", extension: "png" } }];
      case "list_smart_collection_images":
      case "list_tag_images":
      case "list_collection_images":
      case "filter_images": return assets;
      case "list_favorites": return assets.filter((asset) => favorites.has(asset.id));
      case "add_favorite": favorites.add(args.imageId); return;
      case "remove_favorite":
        if (failFavorite) throw new Error("save failed");
        favorites.delete(args.imageId);
        return;
      case "open_reference_window": throw new Error("window unavailable");
      case "prepare_image_asset": return args.asset.sourcePath;
      case "plugin:event|listen": return 1;
      default: return [];
    }
  },
};

const pages = [
  ["gallery", "/library/:libraryId", Gallery],
  ["search", "/search", Search],
  ["favorites", "/favorites", Favorites],
  ["collection-detail", "/collections/:collectionId", Collection],
  ["tag-detail", "/tags/:tagId", Tag],
  ["smart-collection-detail", "/smart-collections/:collectionId", Smart],
];
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    ...pages.map(([name, path, component]) => ({ name, path, component })),
    ...["home", "library", "collections", "tags", "smart-collections"].map((name) => ({
      name, path: name === "home" ? "/" : "/" + name, component: () => Promise.resolve({ render: () => null }),
    })),
    { name: "viewer", path: "/viewer/:libraryId", component: Viewer },
  ],
});
const app = createApp({ render: () => [h(Topbar), h("main", { style: "height:700px" }, h(RouterView))] });
const i18n = createI18n({ legacy: false, locale: "zh-CN", messages: { "zh-CN": zhCN } });
app.use(createPinia()).use(i18n).use(router);
const query = (selector) => document.querySelector(selector);
const settle = () => new Promise((resolve) => setTimeout(resolve, 15));
function check(value, message) {
  if (!value) throw new Error(router.currentRoute.value.path + " " + message);
}
function key(key, options) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options });
  document.activeElement.dispatchEvent(event);
  return event.defaultPrevented;
}

async function run() {
  await router.isReady();
  useLibraryStore().assetsByLibrary.lib = assets;
  useSearchStore().query = "png";
  useThumbnailStore().syncThumbnailWindow = async () => null;
  useThumbnailStore().releaseThumbnailWindow = async () => null;
  app.mount("#app");
  const [back, forward] = document.querySelectorAll(".topbar__navigation button");
  check(back.disabled && forward.disabled, "initial boundaries");
  const preview = useQuickPreviewStore();
  for (const [name, path] of pages) {
    await router.push(path.replace(/:\w+/, "lib"));
    await settle();
    check(!back.disabled && forward.disabled, "new branch boundaries");
    const first = query(".gallery-item__button");
    check(first, "missing grid");
    first.focus();
    first.click();
    if (name === "gallery") {
      key("s");
      key("s", { repeat: true });
      await settle();
      check(favorites.has("0"), "gallery favorite");
      failFavorite = true;
      key("s");
      await settle();
      failFavorite = false;
      const favoriteError = query(".topbar__error")?.textContent;
      check(favoriteError && query(".gallery-item__favorite").getAttribute("aria-pressed") === "true", "favorite rollback alert");
      const input = query(".topbar input");
      input.focus();
      check(!key(" ") && !key("Enter") && !key("s"), "search input isolation");
      const dialog = document.createElement("dialog");
      dialog.setAttribute("role", "dialog");
      document.body.append(dialog);
      dialog.showModal();
      check(!key("s") && !key("Enter") && !key(" ") && !key("f", { ctrlKey: true }), "dialog isolation");
      dialog.close();
      dialog.remove();
      first.focus();
      key("b");
      await settle();
      check(query(".topbar__error")?.textContent !== favoriteError, "gallery reference error");
      key(" ");
    }
    await nextTick();
    check(document.activeElement.matches(".quick-preview"), "preview focus");
    check(key(" ", { repeat: true }) && preview.isOpen, "Space repeat");
    check(key("ArrowLeft") && preview.currentImageId === first.dataset.imageId, "first boundary");
    const grid = query(".gallery-grid");
    key("ArrowRight");
    check(grid.scrollTop === 0, "unnecessary scroll");
    for (let i = 0; i < 25; i++) key("ArrowRight");
    await nextTick();
    const activeId = preview.currentImageId;
    check(grid.scrollTop > 0 && activeId !== first.dataset.imageId, "scroll to selection");
    key("Escape");
    await nextTick();
    check(!preview.isOpen && document.activeElement.dataset.imageId === activeId, "focus restoration");
    check(document.activeElement.getAttribute("aria-pressed") === "true", "selection");
    key(" ");
    await nextTick();
    key(" ");
    await nextTick();
    check(!preview.isOpen, "Space close");
    key(" ");
    await nextTick();
    key("Enter");
    await settle();
    check(router.currentRoute.value.name === "viewer" && useViewerStore().currentImageId === activeId, "Enter");
    check(!preview.isOpen && !query("#app").inert, "preview cleanup");
    if (name === "gallery") {
      const button = query(".viewer-page__actions button[aria-pressed]");
      key("s");
      await settle();
      check(button.getAttribute("aria-pressed") === "false" && !favorites.has(activeId), "viewer favorite key");
      button.click();
      await settle();
      check(button.getAttribute("aria-pressed") === "true" && favorites.has(activeId), "viewer favorite button");
      key("b");
      await settle();
      check(calls.filter((name) => name === "open_reference_window").length === 2, "viewer reference");
      back.click();
      await settle();
      check(!forward.disabled && router.currentRoute.value.name === "gallery", "back");
      forward.click();
      await settle();
      check(router.currentRoute.value.name === "viewer" && useViewerStore().currentImageId === activeId, "forward");
      key("ArrowRight");
      check(useViewerStore().currentImageId === String(Number(activeId) + 1), "forward result order");
    }
  }
  return { pages: pages.map(([name]) => name) };
}

run().catch((error) => ({ error: String(error) })).then((result) => {
  document.querySelector("#result").textContent = JSON.stringify(result);
});
