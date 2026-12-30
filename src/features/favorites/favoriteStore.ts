import { defineStore } from "pinia";
import type { ImageAsset } from "../library/types";
import { addFavorite, listFavorites, removeFavorite } from "./favoriteApi";

const isTauriEnvironment = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export type FavoriteErrorCode = "favorite_image_not_found" | "favorite_persistence_failed";

function parseError(error: string) {
  try {
    return JSON.parse(error) as unknown;
  } catch {
    return error;
  }
}

function errorCode(error: unknown): FavoriteErrorCode {
  const value = typeof error === "string" ? parseError(error) : error;
  if (value && typeof value === "object" && "code" in value) {
    const code = value.code;
    if (code === "favorite_image_not_found" || code === "favorite_persistence_failed") return code;
  }
  return "favorite_persistence_failed";
}

export const useFavoriteStore = defineStore("favorite", {
  state: () => ({
    favoriteIds: [] as string[],
    pendingIds: [] as string[],
    loadSequence: 0,
    writeRevision: 0,
    isLoading: false,
    error: null as FavoriteErrorCode | null,
  }),
  actions: {
    isFavorite(imageId: string) {
      return this.favoriteIds.includes(imageId);
    },
    isPending(imageId: string) {
      return this.pendingIds.includes(imageId);
    },
    async load() {
      if (!isTauriEnvironment) return [] as ImageAsset[];

      const request = ++this.loadSequence;
      this.isLoading = true;
      this.error = null;
      try {
        let revision: number;
        let assets: ImageAsset[];
        do {
          revision = this.writeRevision;
          assets = await listFavorites();
          if (request !== this.loadSequence) return assets;
        } while (revision !== this.writeRevision);

        // Keep optimistic changes made before or during this read.
        const ids = new Set(assets.map((asset) => asset.id));
        for (const id of this.pendingIds) {
          if (this.isFavorite(id)) ids.add(id);
          else ids.delete(id);
        }
        this.favoriteIds = [...ids];
        return assets;
      } catch (error) {
        if (request === this.loadSequence) this.error = errorCode(error);
        return [] as ImageAsset[];
      } finally {
        if (request === this.loadSequence) this.isLoading = false;
      }
    },
    async toggle(imageId: string) {
      if (this.isPending(imageId)) return this.isFavorite(imageId);
      if (!isTauriEnvironment) {
        this.error = "favorite_persistence_failed";
        return this.isFavorite(imageId);
      }

      const index = this.favoriteIds.indexOf(imageId);
      const wasFavorite = index !== -1;
      this.favoriteIds = wasFavorite
        ? this.favoriteIds.filter((id) => id !== imageId)
        : [...this.favoriteIds, imageId];
      this.pendingIds = [...this.pendingIds, imageId];
      this.error = null;

      try {
        if (wasFavorite) await removeFavorite(imageId);
        else await addFavorite(imageId);
      } catch (error) {
        if (wasFavorite) this.favoriteIds.splice(index, 0, imageId);
        else this.favoriteIds = this.favoriteIds.filter((id) => id !== imageId);
        this.error = errorCode(error);
      } finally {
        this.writeRevision += 1;
        this.pendingIds = this.pendingIds.filter((id) => id !== imageId);
      }

      return this.isFavorite(imageId);
    },
  },
});
