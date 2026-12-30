import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";
import type GalleryGrid from "../../features/gallery/components/GalleryGrid.vue";
import { useQuickPreviewStore } from "../../features/gallery/quickPreviewStore";
import type { ImageAsset } from "../../features/library/types";
import type { ViewerReturnContext } from "../../features/viewer/viewerStore";
import { shortcutDispatcher, type ShortcutHandlers } from "./shortcutDispatcher";

type PreviewOptions = {
  assets: () => ImageAsset[];
  galleryGrid: Ref<InstanceType<typeof GalleryGrid> | null>;
  openFullViewer: (asset: ImageAsset) => void;
  activeImageId?: Ref<string | null>;
  selectedImageIds?: Ref<string[]>;
  shortcuts?: ShortcutHandlers;
};

export function useQuickPreviewShortcuts({
  assets, galleryGrid, openFullViewer, activeImageId = ref(null), selectedImageIds = ref([]), shortcuts,
}: PreviewOptions) {
  const quickPreviewStore = useQuickPreviewStore();
  const previewAsset = computed(() => quickPreviewStore.isOpen
    ? assets().find((asset) => asset.id === quickPreviewStore.currentImageId) ?? null
    : null);

  function select(asset: ImageAsset) {
    selectedImageIds.value = [asset.id];
    activeImageId.value = asset.id;
  }

  function openPreview(asset: ImageAsset) {
    if (activeImageId.value !== asset.id || !selectedImageIds.value.includes(asset.id)) select(asset);
    void quickPreviewStore.open(asset);
    galleryGrid.value?.scrollToAsset(asset.id);
  }

  function navigatePreview(direction: -1 | 1) {
    if (!previewAsset.value) return false;
    const items = assets();
    const index = items.indexOf(previewAsset.value);
    const next = items[index + direction];
    if (next) openPreview(next);
  }

  function keyboardAsset(event: KeyboardEvent) {
    if (quickPreviewStore.isOpen) return previewAsset.value;
    if (!galleryGrid.value) return null;
    const focusedId = typeof HTMLElement !== "undefined" && event.target instanceof HTMLElement
      ? event.target.closest<HTMLElement>(".gallery-item__button")?.dataset.imageId
      : null;
    const id = focusedId ?? activeImageId.value;
    const asset = id && assets().find((item) => item.id === id);
    if (asset && asset.id !== activeImageId.value) select(asset);
    return asset || null;
  }

  let unregister: (() => void) | undefined;
  onMounted(() => {
    unregister = shortcutDispatcher.register("gallery", {
      "gallery.preview": (event) => {
        if (quickPreviewStore.isOpen) return quickPreviewStore.close();
        const asset = keyboardAsset(event);
        if (!asset) return false;
        openPreview(asset);
      },
      "gallery.closePreview": () => {
        if (!quickPreviewStore.isOpen) return false;
        quickPreviewStore.close();
      },
      "gallery.previewPrevious": () => navigatePreview(-1),
      "gallery.previewNext": () => navigatePreview(1),
      "gallery.viewer": (event) => {
        const asset = keyboardAsset(event);
        if (!asset) return false;
        openFullViewer(asset);
      },
      ...shortcuts,
    });
  });

  // The preview is teleported to body. Keep Tab and focus out of the underlying workspace.
  let previousFocus: HTMLElement | null = null;
  let background: HTMLElement | null = null;
  function releaseBackground() {
    if (background) background.inert = false;
    background = null;
  }
  watch(() => quickPreviewStore.isOpen, (open) => {
    if (open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      background = document.querySelector<HTMLElement>(".app-root:not([inert])");
      if (background) background.inert = true;
      document.querySelector<HTMLElement>(".quick-preview")?.focus({ preventScroll: true });
    } else {
      releaseBackground();
      const active = galleryGrid.value?.$el.querySelector(".gallery-item--active .gallery-item__button");
      (active ?? previousFocus)?.focus({ preventScroll: true });
      previousFocus = null;
    }
  }, { flush: "post" });

  watch(assets, (items) => {
    if (quickPreviewStore.isOpen && !previewAsset.value) quickPreviewStore.close();
    if (!activeImageId.value && !selectedImageIds.value.length) return;
    const available = new Set(items.map((item) => item.id));
    selectedImageIds.value = selectedImageIds.value.filter((id) => available.has(id));
    if (activeImageId.value && !available.has(activeImageId.value)) {
      activeImageId.value = selectedImageIds.value[0] ?? null;
    }
  });

  async function restoreSelection(context: ViewerReturnContext) {
    const available = new Set(assets().map((item) => item.id));
    const selected = context.selectedImageIds.filter((id) => available.has(id));
    const active = available.has(context.activeImageId) ? context.activeImageId : selected[0] ?? null;
    activeImageId.value = active;
    selectedImageIds.value = active && !selected.includes(active) ? [active] : selected;
    await nextTick();
    galleryGrid.value?.restoreScrollTop(context.scrollTop);
    if (active) galleryGrid.value?.scrollToAsset(active);
  }

  onBeforeUnmount(() => {
    unregister?.();
    releaseBackground();
    quickPreviewStore.close();
  });

  return { quickPreviewStore, previewAsset, activeImageId, selectedImageIds, openPreview, navigatePreview, restoreSelection };
}
