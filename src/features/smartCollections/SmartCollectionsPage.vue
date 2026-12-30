<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { FileImage, Pencil, Plus, Sparkles, Trash2, X } from "lucide-vue-next";
import AppButton from "../../shared/components/ui/AppButton.vue";
import AppDialog from "../../shared/components/ui/AppDialog.vue";
import AppInput from "../../shared/components/ui/AppInput.vue";
import AppSelect from "../../shared/components/ui/AppSelect.vue";
import {
  useSmartCollectionStore,
  type SmartCollectionErrorCode,
  type SmartCollectionSummary,
} from "./smartCollectionStore";
import { formatSmartRule, needsImageMetadata, type SmartCondition, type SmartCollectionRule } from "./smartCollectionApi";
import AnalysisCoverage from "../metadata/AnalysisCoverage.vue";
import { useAnalysisStore } from "../metadata/analysisStore";

const { locale, t } = useI18n();
const smartCollectionStore = useSmartCollectionStore();
const analysis = useAnalysisStore();
const usesMetadata = computed(() => smartCollectionStore.collections.some((item) => needsImageMetadata(item.rule)));
watch(() => analysis.revisions.metadata, () => {
  if (usesMetadata.value && !smartCollectionStore.workingId) void smartCollectionStore.load();
});
const editorOpen = ref(false);
const editingId = ref<string | null>(null);
const deleteCandidate = ref<SmartCollectionSummary | null>(null);
const name = ref("");
const conditions = ref<SmartCondition[]>([]);
const saveError = ref<SmartCollectionErrorCode | null>(null);
const dateFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium" }));
const defaults: SmartCondition[] = [
  { kind: "largeImages", minimumPixels: 8_000_000 },
  { kind: "minimumWidth", minimumWidth: 1920 },
  { kind: "minimumHeight", minimumHeight: 1080 },
  { kind: "format", extension: "png" },
  { kind: "landscape" },
  { kind: "portrait" },
  { kind: "transparentPng" },
  { kind: "favorite" },
];
const formats = ["png", "jpg", "webp", "gif"].map((value) => ({
  value, label: value === "jpg" ? "JPG / JPEG" : value.toUpperCase(),
}));

onMounted(() => void smartCollectionStore.load());

function availableConditions(index: number) {
  const others = conditions.value.filter((_, i) => i !== index);
  return defaults.filter(({ kind }) => !others.some((item) =>
    item.kind === kind
    || (kind === "landscape" && item.kind === "portrait")
    || (kind === "portrait" && item.kind === "landscape")
    || (kind === "transparentPng" && item.kind === "format")
    || (kind === "format" && item.kind === "transparentPng"),
  ));
}

function ruleOptions(index: number) {
  return availableConditions(index).map(({ kind }) => ({
    value: kind, label: t(`smartCollections.rules.${kind}`),
  }));
}

function chooseCondition(index: number, kind?: string) {
  const choice = availableConditions(index).find((item) => !kind || item.kind === kind);
  if (choice) conditions.value[index] = { ...choice };
}

function openEditor(collection?: SmartCollectionSummary) {
  editingId.value = collection?.id ?? null;
  name.value = collection?.name ?? "";
  const rule = collection?.rule ?? defaults[0];
  const items = rule.kind === "all" ? rule.rules : [rule];
  conditions.value = items.map((item) => item.kind === "format" && item.extension === "jpeg"
    ? { kind: "format", extension: "jpg" }
    : { ...item });
  saveError.value = null;
  editorOpen.value = true;
}

function setEditorOpen(open: boolean) {
  if (open) openEditor();
  else if (!smartCollectionStore.workingId) {
    editorOpen.value = false;
    if (saveError.value) {
      saveError.value = null;
      smartCollectionStore.error = null;
    }
  }
}

async function saveCollection() {
  if (smartCollectionStore.workingId) return;
  const rule: SmartCollectionRule = conditions.value.length === 1
    ? conditions.value[0]
    : { kind: "all", rules: conditions.value };
  const saved = await smartCollectionStore.save(editingId.value, name.value, rule);
  if (saved) editorOpen.value = false;
  else saveError.value = smartCollectionStore.error;
}

async function deleteCollection() {
  if (!deleteCandidate.value) return;
  if (await smartCollectionStore.remove(deleteCandidate.value.id)) deleteCandidate.value = null;
}
</script>

<template>
  <div class="smart-collections-page">
    <div class="smart-collections-page__inner">
      <header class="smart-collections-page__header">
        <div>
          <h1>{{ $t("smartCollections.title") }}</h1>
          <p>{{ $t("smartCollections.subtitle") }}</p>
          <AnalysisCoverage v-if="usesMetadata" kind="metadata" />
        </div>
        <AppDialog
          :open="editorOpen"
          :title="editingId ? $t('smartCollections.editTitle') : $t('smartCollections.createTitle')"
          :description="$t('smartCollections.createDescription')"
          @update:open="setEditorOpen"
        >
          <template #trigger>
            <AppButton>
              <Sparkles :size="16" :stroke-width="1.8" aria-hidden="true" />
              <span>{{ $t("smartCollections.create") }}</span>
            </AppButton>
          </template>
          <form id="smart-collection-form" class="smart-collections-form" @submit.prevent="saveCollection">
            <label for="smart-collection-name">{{ $t("smartCollections.nameLabel") }}</label>
            <AppInput
              id="smart-collection-name"
              v-model="name"
              required
              :placeholder="$t('smartCollections.namePlaceholder')"
              :aria-describedby="saveError ? 'smart-collection-error' : undefined"
            />
            <span class="smart-collections-form__label">{{ $t("smartCollections.ruleLabel") }}</span>
            <div v-for="(item, index) in conditions" :key="index" class="smart-rule">
              <AppSelect
                :model-value="item.kind"
                :options="ruleOptions(index)"
                :aria-label="$t('smartCollections.ruleLabel')"
                @update:model-value="chooseCondition(index, $event)"
              />
              <AppSelect v-if="item.kind === 'format'" v-model="item.extension" :options="formats"
                :aria-label="$t('smartCollections.rules.format')" />
              <input v-else-if="item.kind === 'largeImages'" v-model="item.minimumPixels"
                type="number" required min="1" max="1000000000" :aria-label="$t('smartCollections.rules.largeImages')" />
              <input v-else-if="item.kind === 'minimumWidth'" v-model="item.minimumWidth"
                type="number" required min="1" max="4294967295" :aria-label="$t('smartCollections.rules.minimumWidth')" />
              <input v-else-if="item.kind === 'minimumHeight'" v-model="item.minimumHeight"
                type="number" required min="1" max="4294967295" :aria-label="$t('smartCollections.rules.minimumHeight')" />
              <AppButton v-if="conditions.length > 1" class="smart-rule__remove" variant="ghost"
                :aria-label="$t('smartCollections.removeRule')" @click="conditions.splice(index, 1)">
                <X :size="16" aria-hidden="true" />
              </AppButton>
            </div>
            <AppButton v-if="availableConditions(conditions.length).length" variant="secondary"
              @click="chooseCondition(conditions.length)">
              <Plus :size="16" aria-hidden="true" />
              {{ $t("smartCollections.addRule") }}
            </AppButton>
            <p v-if="saveError" id="smart-collection-error" role="alert">
              {{ $t(`smartCollections.errors.${saveError}`) }}
            </p>
          </form>
          <template #footer>
            <AppButton variant="secondary" :disabled="!!smartCollectionStore.workingId" @click="setEditorOpen(false)">
              {{ $t("smartCollections.cancel") }}
            </AppButton>
            <AppButton type="submit" form="smart-collection-form" :disabled="!!smartCollectionStore.workingId">
              {{ smartCollectionStore.workingId ? $t("smartCollections.saving") : $t("smartCollections.save") }}
            </AppButton>
          </template>
        </AppDialog>
      </header>

      <p v-if="smartCollectionStore.error && !editorOpen && !saveError" class="smart-collections-alert" role="alert">
        {{ $t(`smartCollections.errors.${smartCollectionStore.error}`) }}
      </p>

      <section v-if="smartCollectionStore.isLoading" class="smart-collections-state" aria-busy="true">
        {{ $t("smartCollections.loading") }}
      </section>

      <section v-else-if="smartCollectionStore.collections.length === 0" class="smart-collections-state">
        <Sparkles :size="28" :stroke-width="1.6" aria-hidden="true" />
        <h2>{{ $t("smartCollections.emptyTitle") }}</h2>
        <p>{{ $t("smartCollections.emptyDescription") }}</p>
        <AppButton @click="openEditor()">
          <Sparkles :size="16" :stroke-width="1.8" aria-hidden="true" />
          <span>{{ $t("smartCollections.create") }}</span>
        </AppButton>
      </section>

      <ul v-else class="smart-collections-list" :aria-label="$t('smartCollections.title')">
        <li v-for="collection in smartCollectionStore.collections" :key="collection.id" class="smart-collection-card">
          <RouterLink class="smart-collection-card__open" :to="{ name: 'smart-collection-detail', params: { collectionId: collection.id } }">
            <span class="smart-collection-card__icon" aria-hidden="true"><FileImage :size="20" :stroke-width="1.8" /></span>
            <span class="smart-collection-card__copy">
              <strong>{{ collection.name }}</strong>
              <small :title="formatSmartRule(collection.rule, t)">{{ formatSmartRule(collection.rule, t) }}</small>
              <small>{{ $t("smartCollections.count", { count: collection.imageCount }) }}</small>
              <small>{{ $t("smartCollections.created", { date: dateFormatter.format(collection.createdAt) }) }}</small>
            </span>
          </RouterLink>
          <div class="smart-collection-card__actions">
            <AppButton variant="ghost" :aria-label="$t('smartCollections.edit')" @click="openEditor(collection)">
              <Pencil :size="17" :stroke-width="1.8" aria-hidden="true" />
            </AppButton>
            <AppDialog
              :open="deleteCandidate?.id === collection.id"
              :title="$t('smartCollections.deleteTitle')"
              :description="$t('smartCollections.deleteDescription', { name: collection.name })"
              @update:open="deleteCandidate = $event ? collection : null"
            >
              <template #trigger>
                <AppButton variant="ghost" :aria-label="$t('smartCollections.delete')">
                  <Trash2 :size="17" :stroke-width="1.8" aria-hidden="true" />
                </AppButton>
              </template>
              <template #footer>
                <AppButton variant="secondary" @click="deleteCandidate = null">
                  {{ $t("smartCollections.cancel") }}
                </AppButton>
                <AppButton variant="danger" :disabled="smartCollectionStore.workingId === collection.id" @click="deleteCollection">
                  {{ smartCollectionStore.workingId === collection.id ? $t("smartCollections.deleting") : $t("smartCollections.delete") }}
                </AppButton>
              </template>
            </AppDialog>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped lang="scss">
.smart-collections-page { min-height: 100%; padding: var(--iv-content-padding); }
.smart-collections-page__inner { display: grid; gap: var(--iv-space-6); width: 100%; max-width: var(--iv-content-max-width); margin: 0 auto; }
.smart-collections-page__header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--iv-space-6); }
.smart-collections-page__header h1, .smart-collections-page__header p, .smart-collections-state h2, .smart-collections-state p, .smart-collections-form p { margin: 0; }
.smart-collections-page__header h1 { font-size: var(--iv-font-size-24); font-weight: var(--iv-font-weight-semibold); line-height: var(--iv-line-height-32); }
.smart-collections-page__header p, .smart-collections-state p, .smart-collection-card small { color: var(--iv-text-secondary); font-size: var(--iv-font-size-14); line-height: var(--iv-line-height-20); }
.smart-collections-page__header p { margin-top: var(--iv-space-1); }
.smart-collections-alert { margin: 0; padding: var(--iv-space-3) var(--iv-space-4); color: var(--iv-danger); background-color: var(--iv-danger-soft); border: 1px solid var(--iv-danger); border-radius: var(--iv-radius-sm); }
.smart-collections-state { display: grid; justify-items: center; gap: var(--iv-space-3); min-height: 260px; padding: var(--iv-space-8); color: var(--iv-text-secondary); text-align: center; background-color: var(--iv-surface); border: 1px solid var(--iv-border-subtle); border-radius: var(--iv-radius-md); }
.smart-collections-state h2 { color: var(--iv-text-primary); font-size: var(--iv-font-size-16); font-weight: var(--iv-font-weight-semibold); line-height: var(--iv-line-height-22); }
.smart-collections-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(264px, 1fr)); gap: var(--iv-space-3); padding: 0; margin: 0; list-style: none; }
.smart-collection-card { display: flex; align-items: center; gap: var(--iv-space-2); min-width: 0; padding: var(--iv-space-3); background-color: var(--iv-surface); border: 1px solid var(--iv-border-subtle); border-radius: var(--iv-radius-md); transition: border-color var(--iv-motion-fast) ease, background-color var(--iv-motion-fast) ease; }
.smart-collection-card:hover { background-color: var(--iv-surface-hover); border-color: var(--iv-accent); }
.smart-collection-card__open { display: flex; align-items: center; gap: var(--iv-space-3); flex: 1; min-width: 0; color: inherit; }
.smart-collection-card__open:focus-visible { outline: var(--iv-focus-ring-width) solid var(--iv-accent); outline-offset: var(--iv-space-1); }
.smart-collection-card__icon { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 var(--iv-control-height); width: var(--iv-control-height); height: var(--iv-control-height); color: var(--iv-accent); background-color: var(--iv-accent-soft); border-radius: var(--iv-radius-sm); }
.smart-collection-card__copy { display: grid; min-width: 0; }
.smart-collection-card__copy strong, .smart-collection-card__copy small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.smart-collection-card__copy strong { font-size: var(--iv-font-size-15); font-weight: var(--iv-font-weight-semibold); line-height: var(--iv-line-height-20); }
.smart-collection-card__copy small { font-size: var(--iv-font-size-12); line-height: var(--iv-line-height-16); }
.smart-collection-card__actions { display: flex; flex: 0 0 auto; gap: var(--iv-space-1); }
.smart-collection-card__actions :deep(.app-button) { width: var(--iv-control-small-height); min-width: var(--iv-control-small-height); height: var(--iv-control-small-height); padding: 0; }
.smart-collections-form {
  display: grid;
  gap: var(--iv-space-2);
  max-height: min(52vh, calc(100vh - 244px));
  overflow: auto;
  padding: var(--iv-space-1);
}
.smart-rule {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) auto;
  gap: var(--iv-space-2);
}
.smart-rule input {
  width: 100%;
  min-width: 0;
  padding: 0 var(--iv-space-2);
  color: var(--iv-text-primary);
  background: var(--iv-surface);
  border: 1px solid var(--iv-border-subtle);
  border-radius: var(--iv-radius-sm);
  font-size: var(--iv-font-size-14);
}
.smart-rule input:focus-visible {
  outline: var(--iv-focus-ring-width) solid var(--iv-accent);
}
.smart-rule .smart-rule__remove {
  grid-column: 3;
  padding: 0 var(--iv-space-2);
}
.smart-collections-form label, .smart-collections-form__label { color: var(--iv-text-secondary); font-size: var(--iv-font-size-13); line-height: var(--iv-line-height-18); }
.smart-collections-form :deep(.app-select) { width: 100%; }
.smart-collections-form p { color: var(--iv-danger); font-size: var(--iv-font-size-13); line-height: var(--iv-line-height-18); }
@media (max-width: 640px) { .smart-collections-page__header { flex-direction: column; } }
</style>
