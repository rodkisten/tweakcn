import type { ThemeEditorState } from "@/types/editor";

let nativeSnapshot: unknown;

export function protectNativeStorage(snapshot: unknown) {
  nativeSnapshot = structuredClone(snapshot);
}

export function releaseNativeStorage() {
  nativeSnapshot = undefined;
}

export function nativeStorageState<T>(current: T): T {
  if (!nativeSnapshot) return current;

  return {
    ...current,
    ...nativeSnapshot,
  };
}

export function resolveShellTheme(active: ThemeEditorState): ThemeEditorState {
  const snapshot = nativeSnapshot as
    | { themeState?: ThemeEditorState }
    | undefined;

  if (!snapshot?.themeState) {
    return active;
  }

  return {
    ...snapshot.themeState,
    currentMode: active.currentMode,
  };
}
