<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useAnalysisStore, type AnalysisKind } from "./analysisStore";

const props = defineProps<{ kind: AnalysisKind; libraryId?: string | null }>();
const analysis = useAnalysisStore();
const counts = computed(() => props.libraryId ? analysis.coverage[props.libraryId] : analysis.totals);
onMounted(() => void analysis.refresh());
</script>

<template>
  <p v-if="analysis.unavailable" class="coverage">{{ $t('analysis.unavailable') }}</p>
  <p v-else-if="counts && counts[kind] < counts.total" class="coverage">
    {{ $t('analysis.incomplete', { ready: counts[kind], total: counts.total, kind: $t('analysis.' + kind) }) }}
  </p>
</template>

<style scoped>
.coverage {
  color: var(--iv-text-secondary);
  font-size: var(--iv-font-size-12);
  line-height: var(--iv-line-height-18);
  overflow-wrap: anywhere;
}
</style>
