import {
  isEditableTarget,
  normalizeKeyCombination,
  normalizeShortcut,
  shortcutDefinitions,
  type ShortcutDefinition,
  type ShortcutScope,
} from "./shortcutRegistry.ts";

export type ShortcutHandler = (event: KeyboardEvent, definition: ShortcutDefinition) => void | boolean;
export type ShortcutHandlers = Record<string, ShortcutHandler>;

export class ShortcutDispatcher {
  private readonly registrations = new Map<ShortcutScope, Map<string, ShortcutHandler>>();
  private activeScope: ShortcutScope | null = null;
  private listening = false;

  register(scope: ShortcutScope, handlers: ShortcutHandlers) {
    const registration = new Map(Object.entries(handlers));
    this.registrations.set(scope, registration);
    if (scope !== "global") this.activeScope = scope;
    else if (this.activeScope === null) this.activeScope = scope;
    this.startListening();
    return () => {
      if (this.registrations.get(scope) === registration) this.registrations.delete(scope);
      if (this.activeScope === scope) {
        const remaining = [...this.registrations.keys()];
        this.activeScope = remaining[remaining.length - 1] ?? null;
      }
      if (this.registrations.size === 0) this.stopListening();
    };
  }

  dispatch(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.metaKey) return false;
    // Reka dialogs own the keyboard, including Escape and global search.
    if (typeof document !== "undefined"
      && document.querySelector('[role="dialog"]:not(.quick-preview), [role="alertdialog"]')) return false;
    const normalized = normalizeShortcut(event);
    const activeScope = this.activeScope;
    const activeScopes: ShortcutScope[] = activeScope
      ? ["global", ...(activeScope === "global" ? [] : [activeScope])]
      : [];

    for (let index = activeScopes.length - 1; index >= 0; index -= 1) {
      const scope = activeScopes[index];
      const definition = shortcutDefinitions.find((item) =>
        item.scope === scope
        && item.keys.some((key) => normalizeKeyCombination(key) === normalized),
      );
      const handler = definition ? this.registrations.get(scope)?.get(definition.id) : undefined;
      if (!definition || !handler) continue;
      if (isEditableTarget(event.target) && !definition.allowInInput) continue;
      if (scope === "global" && typeof document !== "undefined" && document.querySelector(".quick-preview")) return false;
      if (scope === "gallery" && (normalized === "Space" || normalized === "Enter")
        && typeof HTMLElement !== "undefined" && event.target instanceof HTMLElement
        && event.target.closest("button, a[href], [role='button']")
        && !event.target.closest(".gallery-item__button, .quick-preview")) return false;

      if (event.repeat && definition.allowRepeat === false) {
        // A held Space would otherwise scroll or synthesize a button click on release.
        if (normalized === "Space") event.preventDefault();
        return false;
      }

      const handled = handler(event, definition);
      if (handled === false) return false;
      event.preventDefault();
      return true;
    }

    return false;
  }

  private readonly handleKeydown = (event: KeyboardEvent) => {
    this.dispatch(event);
  };

  private startListening() {
    if (this.listening || typeof window === "undefined") return;
    window.addEventListener("keydown", this.handleKeydown);
    this.listening = true;
  }

  private stopListening() {
    if (!this.listening || typeof window === "undefined") return;
    window.removeEventListener("keydown", this.handleKeydown);
    this.listening = false;
  }
}

export const shortcutDispatcher = new ShortcutDispatcher();
