<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { useRouter } from "vue-router";
import { ChevronLeft, ChevronRight, House, SlidersHorizontal } from "lucide-vue-next";
import AppInput from "../ui/AppInput.vue";
import AppTooltip from "../ui/AppTooltip.vue";
import IconButton from "../ui/IconButton.vue";
import { useSearchStore } from "../../../features/search/searchStore";
import { useFavoriteStore } from "../../../features/favorites/favoriteStore";
import { useReferenceWindowStore } from "../../../features/reference/referenceWindowStore";
import { shortcutDispatcher } from "../../shortcuts/shortcutDispatcher";

const router = useRouter();
const historyState = shallowRef(router.options.history.state);
const unregisterNavigation = router.afterEach(() => {
  historyState.value = router.options.history.state;
});
const searchStore = useSearchStore();
const favoriteStore = useFavoriteStore();
const referenceWindowStore = useReferenceWindowStore();
const errorMessageKey = ref("");
let errorTimer: ReturnType<typeof setTimeout> | undefined;

function showError(key: string) {
  clearTimeout(errorTimer);
  errorMessageKey.value = key;
  errorTimer = setTimeout(() => { errorMessageKey.value = ""; }, 4500);
}

watch(() => favoriteStore.error, (error) => {
  if (error) showError(`favorites.errors.${error}`);
}, { flush: "sync" });
watch(() => referenceWindowStore.openFailed, (failed) => {
  if (failed) showError("viewer.referenceOpenFailed");
}, { flush: "sync" });

const searchInput = ref<InstanceType<typeof AppInput> | null>(null);
const searchQuery = computed({
  get: () => searchStore.query,
  set: (value: string) => { searchStore.query = value; },
});

async function openSearch() {
  if (router.currentRoute.value.name === "search") await searchStore.search();
  else await router.push({ name: "search" });
}

let unregisterShortcuts: (() => void) | null = null;

onMounted(() => {
  unregisterShortcuts = shortcutDispatcher.register("global", {
    "global.searchFocus": (event) => {
      event.preventDefault();
      searchInput.value?.focus();
    },
  });
});

onBeforeUnmount(() => {
  unregisterShortcuts?.();
  unregisterNavigation();
  clearTimeout(errorTimer);
});
</script>

<template>
  <header class="topbar iv-glass-surface" role="toolbar" :aria-label="$t('workspace.toolbar')">
    <div class="topbar__navigation">
      <IconButton :icon="ChevronLeft" :label="$t('topbar.back')" :disabled="!historyState.back" @click="router.back()" />
      <IconButton :icon="ChevronRight" :label="$t('topbar.forward')" :disabled="!historyState.forward" @click="router.forward()" />
      <AppTooltip :content="$t('topbar.goHome')">
        <RouterLink class="topbar__home-link" to="/" :aria-label="$t('topbar.goHome')">
          <House :size="20" :stroke-width="1.8" aria-hidden="true" />
        </RouterLink>
      </AppTooltip>
    </div>

    <div class="topbar__spacer" />

    <div class="topbar__search">
      <AppInput
        ref="searchInput"
        v-model="searchQuery"
        type="search"
        :placeholder="$t('topbar.search')"
        :aria-label="$t('topbar.search')"
        @keyup.enter="openSearch"
      />
    </div>
    <IconButton :icon="SlidersHorizontal" :label="$t('topbar.filters')" @click="openSearch" />
  </header>
  <Teleport to="body">
    <div v-if="errorMessageKey" class="topbar__error" role="alert">{{ $t(errorMessageKey) }}</div>
  </Teleport>
</template>

<style scoped lang="scss">
.topbar {
  display: flex;
  align-items: center;
  gap: var(--iv-space-2);
  min-width: 0;
  min-height: var(--iv-topbar-height);
  padding: 0 var(--iv-space-4);
  background-color: var(--iv-chrome-surface);
  border-bottom: 1px solid var(--iv-border-subtle);
  z-index: var(--iv-layer-shell);
}

.topbar__navigation {
  display: flex;
  align-items: center;
  gap: var(--iv-space-1);
}

.topbar__error {
  position: fixed;
  bottom: var(--iv-space-6);
  left: 50%;
  z-index: var(--iv-layer-critical);
  max-width: 90vw;
  padding: var(--iv-space-3) var(--iv-space-4);
  color: var(--iv-danger);
  font-size: var(--iv-font-size-14);
  background-color: var(--iv-floating-surface);
  border: 1px solid var(--iv-floating-border);
  border-radius: var(--iv-radius-md);
  box-shadow: var(--iv-shadow-floating);
  transform: translateX(-50%);
  pointer-events: none;
}

.topbar__spacer {
  flex: 1 1 auto;
  min-width: var(--iv-space-4);
}

.topbar__search {
  width: min(320px, 36vw);
}

.topbar__home-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--iv-control-height);
  height: var(--iv-control-height);
  color: var(--iv-text-secondary);
  border-radius: var(--iv-radius-sm);
  transition: color var(--iv-motion-fast) ease, background-color var(--iv-motion-fast) ease;
}

.topbar__home-link:hover {
  color: var(--iv-text-primary);
  background-color: var(--iv-surface-hover);
}
</style>
