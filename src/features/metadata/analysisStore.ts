import { invoke } from "@tauri-apps/api/core";
import { defineStore } from "pinia";
import { computed, ref } from "vue";

export const analysisKinds = ["metadata", "fingerprint"] as const;
export type AnalysisKind = typeof analysisKinds[number];
type Coverage = {
  libraryId: string;
  total: number;
  metadata: number;
  fingerprint: number;
  exactGroups: number;
};
type Job = {
  libraryId: string;
  kind: AnalysisKind;
  cursor: string;
  paused: boolean;
  failed: number;
  error: boolean;
  done: boolean;
};
type Batch = { cursor: string | null; completed: number; failed: number };

export const useAnalysisStore = defineStore("library-analysis", () => {
  const coverage = ref<Record<string, Coverage>>({});
  const jobs = ref<Job[]>([]);
  const revisions = ref({ metadata: 0, fingerprint: 0 });
  const unavailable = ref(false);
  const totals = computed(() => Object.values(coverage.value).reduce((sum, row) => ({
    total: sum.total + row.total,
    metadata: sum.metadata + row.metadata,
    fingerprint: sum.fingerprint + row.fingerprint,
  }), { total: 0, metadata: 0, fingerprint: 0 }));
  let latestRead = 0;
  let running = false;

  async function refresh() {
    if (typeof window === "undefined" || !("__TAURI_INTERNALS__" in window)) return;
    const request = ++latestRead;
    try {
      const rows = await invoke<Coverage[]>("library_analysis_status");
      if (request !== latestRead) return;
      coverage.value = Object.fromEntries(rows.map((row) => [row.libraryId, row]));
      unavailable.value = false;
    } catch {
      if (request === latestRead) unavailable.value = true;
    }
  }

  function find(libraryId: string, kind: AnalysisKind) {
    return jobs.value.find((job) => job.libraryId === libraryId && job.kind === kind);
  }

  function remove(libraryId: string) {
    jobs.value = jobs.value.filter((job) => job.libraryId !== libraryId);
    latestRead++;
    delete coverage.value[libraryId];
  }

  function start(libraryId: string, kind: AnalysisKind) {
    const previous = find(libraryId, kind);
    if (previous) jobs.value.splice(jobs.value.indexOf(previous), 1);
    jobs.value.push({ libraryId, kind, cursor: "", paused: false, failed: 0, error: false, done: false });
    void drain();
  }

  function toggle(job: Job) {
    job.paused = !job.paused;
    if (!job.paused) void drain();
  }

  // One batch in flight across all libraries. Rotate jobs after each batch so
  // a large folder never blocks a newly opened one or a manual duplicate scan.
  async function drain() {
    if (running) return;
    running = true;
    try {
      while (true) {
        const job = jobs.value.find((item) => !item.paused && !item.done);
        if (!job) return;
        const { libraryId, kind, cursor } = job;
        try {
          const batch = await invoke<Batch>("analyze_library_batch", { libraryId, kind, after: cursor });
          // A rescan or removal can replace the active job while Rust is working.
          if (find(libraryId, kind) !== job) continue;
          job.failed += batch.failed;
          const row = coverage.value[libraryId];
          if (row) row[kind] = Math.max(0, Math.min(row.total - job.failed, row[kind] + batch.completed));
          if (batch.cursor === null) {
            job.done = true;
            await refresh();
            revisions.value[kind]++;
          } else {
            job.cursor = batch.cursor;
            jobs.value.splice(jobs.value.indexOf(job), 1);
            jobs.value.push(job);
          }
        } catch {
          job.done = true;
          job.error = true;
        }
        await new Promise((resolve) => setTimeout(resolve, 24));
      }
    } finally {
      running = false;
    }
  }

  return { coverage, jobs, totals, revisions, unavailable, find, refresh, start, toggle, remove };
});
