import { invoke } from "@tauri-apps/api/core";
import type { ImageAsset } from "../library/types";

export type SmartCondition =
  | { kind: "largeImages"; minimumPixels: number }
  | { kind: "minimumWidth"; minimumWidth: number }
  | { kind: "minimumHeight"; minimumHeight: number }
  | { kind: "format"; extension: string }
  | { kind: "landscape" }
  | { kind: "portrait" }
  | { kind: "transparentPng" }
  | { kind: "favorite" };

export type SmartCollectionRule = SmartCondition | { kind: "all"; rules: SmartCondition[] };

export function needsImageMetadata(rule?: SmartCollectionRule) {
  return !!rule && (rule.kind === "all" ? rule.rules : [rule])
    .some((item) => item.kind !== "favorite" && item.kind !== "format");
}

export function formatSmartRule(rule: SmartCollectionRule, t: (key: string) => string): string {
  if (rule.kind === "all") return rule.rules.map((item) => formatSmartRule(item, t)).join(" · ");
  if (rule.kind === "minimumWidth") return `${t("viewer.width")} ≥ ${rule.minimumWidth} px`;
  if (rule.kind === "minimumHeight") return `${t("viewer.height")} ≥ ${rule.minimumHeight} px`;
  if (rule.kind === "largeImages") return `≥ ${rule.minimumPixels / 1_000_000} MP`;
  if (rule.kind === "format") return ["jpg", "jpeg"].includes(rule.extension) ? "JPG / JPEG" : rule.extension.toUpperCase();
  return t(`smartCollections.rules.${rule.kind}`);
}

export type SmartCollection = {
  id: string;
  name: string;
  rule: SmartCollectionRule;
  createdAt: number;
  updatedAt: number;
};

export function createSmartCollection(name: string, rule: SmartCollectionRule) {
  return invoke<SmartCollection>("create_smart_collection", { name, rule });
}

export function deleteSmartCollection(collectionId: string) {
  return invoke<void>("delete_smart_collection", { collectionId });
}

export function updateSmartCollection(collectionId: string, name: string, rule: SmartCollectionRule) {
  return invoke<SmartCollection>("update_smart_collection", { collectionId, name, rule });
}

export function listSmartCollections() {
  return invoke<SmartCollection[]>("list_smart_collections");
}

export function listSmartCollectionImages(collectionId: string) {
  return invoke<ImageAsset[]>("list_smart_collection_images", { collectionId });
}
