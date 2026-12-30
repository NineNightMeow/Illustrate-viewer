import { createPinia } from "pinia";
import { createApp, h, nextTick, ref } from "vue";
import { createI18n } from "vue-i18n";
import zhCN from "../../src/i18n/zh-CN";
import "../../src/shared/styles/globals.scss";
import GalleryGrid from "../../src/features/gallery/components/GalleryGrid.vue";
import QuickPreviewOverlay from "../../src/features/gallery/components/QuickPreviewOverlay.vue";
import { createVirtualGridLayout, GRID_PADDING } from "../../src/features/gallery/virtualGrid";

const assets = Array.from({ length: 10_003 }, (_, id) => ({ id: String(id), filename: id + ".png" }));
const thumbnailSize = ref(160);
const sourcePath = ref(null);
const grid = ref(null);
const app = createApp({
  render: () => [
    h(GalleryGrid, {
      ref: grid, assets, recordsByImageId: {}, thumbnailSize: thumbnailSize.value,
      tagsByImageId: { 0: [{ id: "1", name: "Example" }], 8000: [{ id: "2", name: "Example" }] },
      generatingLabel: "", unavailableLabel: "", favoriteLabel: "", unfavoriteLabel: "",
      style: { width: "1280px", height: "720px" },
    }),
    sourcePath.value && h(QuickPreviewOverlay, {
      asset: assets[0], sourcePath: sourcePath.value, isLoading: false, hasError: false,
      closeLabel: "", openFullLabel: "", previousLabel: "", nextLabel: "",
      loadingLabel: "", unavailableLabel: "",
    }),
  ],
});

async function checkGrid(size) {
  thumbnailSize.value = size;
  await nextTick();
  const viewport = document.querySelector(".gallery-grid");
  const { columns, rowHeight, totalHeight } = createVirtualGridLayout(viewport.clientWidth, assets.length, size);
  const expectedHeight = totalHeight + GRID_PADDING * 2;
  const metrics = { size, columns, rowHeight, minVisible: Infinity, maxRendered: 0, maxRowError: 0, maxHeightError: 0 };
  for (const fraction of [0, 0.01, 0.25, 0.5, 0.99, 0.4, 1]) {
    viewport.scrollTop = (expectedHeight - viewport.clientHeight) * fraction;
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    const bounds = viewport.getBoundingClientRect();
    const buttons = [...viewport.querySelectorAll(".gallery-item__button")];
    const visible = buttons.filter((button) => {
      const rect = button.getBoundingClientRect();
      return rect.top < bounds.bottom && rect.bottom > bounds.top;
    });
    const spacing = buttons[columns].getBoundingClientRect().top - buttons[0].getBoundingClientRect().top;
    metrics.maxRowError = Math.max(metrics.maxRowError, Math.abs(spacing - rowHeight));
    metrics.maxHeightError = Math.max(metrics.maxHeightError, Math.abs(viewport.scrollHeight - expectedHeight));
    metrics.minVisible = Math.min(metrics.minVisible, visible.length);
    metrics.maxRendered = Math.max(metrics.maxRendered, buttons.length);
    if (fraction === 0) metrics.first = visible[0]?.getAttribute("aria-label");
    if (fraction === 1) metrics.last = visible.at(-1)?.getAttribute("aria-label");
  }
  // From the bottom, navigate both backward and forward as preview selection changes.
  for (const id of ["5000", "8000"]) {
    grid.value.scrollToAsset(id);
    await nextTick();
    const item = viewport.querySelector(`.gallery-item__button[aria-label="${id}.png"]`)?.getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    if (!item || item.top < bounds.top - 1 || item.bottom > bounds.bottom + 1) {
      throw new Error(`Selected asset ${id} is clipped at thumbnail size ${size}`);
    }
    const previous = viewport.scrollTop;
    grid.value.scrollToAsset(id);
    if (viewport.scrollTop !== previous) throw new Error("Repeated selection moved an already visible item");
  }
  return metrics;
}

async function checkPreview() {
  const canvas = document.createElement("canvas");
  canvas.width = 4000;
  canvas.height = 3000;
  sourcePath.value = canvas.toDataURL("image/png");
  await nextTick();
  const image = document.querySelector(".quick-preview__image");
  if (!image.complete) await new Promise((resolve, reject) => {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", () => reject(new Error("PNG failed to load")), { once: true });
  });
  await nextTick();
  const area = document.querySelector(".quick-preview__viewport").getBoundingClientRect();
  const rect = image.getBoundingClientRect();
  const scale = Math.min(area.width / canvas.width, area.height / canvas.height);
  return {
    natural: [image.naturalWidth, image.naturalHeight],
    fitError: Math.max(Math.abs(rect.width - scale * canvas.width), Math.abs(rect.height - scale * canvas.height)),
    centerError: Math.max(Math.abs(rect.left + rect.right - area.left - area.right),
      Math.abs(rect.top + rect.bottom - area.top - area.bottom)) / 2,
  };
}

async function run() {
  const i18n = createI18n({ legacy: false, locale: "zh-CN", messages: { "zh-CN": zhCN } });
  app.use(createPinia()).use(i18n).mount("#app");
  const grids = [];
  for (const size of [160, 120, 320]) grids.push(await checkGrid(size));
  return { grids, preview: await checkPreview() };
}

run().catch((error) => ({ error: String(error) })).then((result) => {
  app.unmount();
  document.querySelector("#result").textContent = JSON.stringify(result);
});
