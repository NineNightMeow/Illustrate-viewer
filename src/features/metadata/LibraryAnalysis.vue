<script setup lang="ts">
import { computed } from "vue";
import { analysisKinds, useAnalysisStore } from "./analysisStore";

const props = defineProps<{ libraryId: string }>();
const analysis = useAnalysisStore();
const coverage = computed(() => analysis.coverage[props.libraryId]);
const rows = computed(() => analysisKinds.map((kind) => ({
  kind, job: analysis.find(props.libraryId, kind),
  count: coverage.value?.[kind] ?? 0,
})));
</script>

<template>
  <div v-if="analysis.unavailable" class="library-analysis">
    <button type="button" @click="analysis.refresh()">{{ $t('analysis.retryStatus') }}</button>
  </div>
  <div v-else-if="coverage?.total" class="library-analysis">
    <div v-for="{ kind, job, count } in rows" :key="kind">
      <div class="library-analysis__row">
        <span>{{ $t('analysis.' + kind) }} · {{ count }} / {{ coverage.total }}</span>
        <button v-if="job && !job.done" type="button" @click="analysis.toggle(job)">
          {{ $t(job.paused ? 'analysis.resume' : 'analysis.pause') }}
        </button>
        <button v-else-if="count < coverage.total" type="button" @click="analysis.start(libraryId, kind)">
          {{ $t(job?.error || job?.failed ? 'analysis.retry' : 'analysis.start') }}
        </button>
      </div>
      <progress v-if="job && !job.done" :value="count" :max="coverage.total" :aria-label="$t('analysis.' + kind)" />
      <span v-if="job?.error || job?.failed" role="status">
        {{ job.error ? $t('analysis.interrupted') : $t('analysis.failed', { count: job.failed }) }}
      </span>
    </div>
    <p v-if="coverage.fingerprint">{{ $t('analysis.exactGroups', { count: coverage.exactGroups }) }}</p>
  </div>
</template>

<style scoped lang="scss">
.library-analysis {
  display: grid;
  gap: var(--iv-space-1);
  padding: 0 var(--iv-space-3) var(--iv-space-2);
  color: var(--iv-text-secondary);
  font-size: var(--iv-font-size-12);
  font-variant-numeric: tabular-nums;
}
.library-analysis__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--iv-space-1);
}
button {
  min-height: 24px;
  color: var(--iv-accent);
  cursor: pointer;
}
button:hover { text-decoration: underline; }
progress {
  display: block;
  width: 100%;
  height: 4px;
  accent-color: var(--iv-accent);
}
</style>
