import { consumers } from "@rodkisten/uai-tokens/contract";
import type { Consumer } from "@rodkisten/uai-tokens/contract";
import type { ThemeEditorState } from "@/types/editor";
import type { EditorSnapshot } from "./session-engine";
import { snapshotEditor } from "./session-engine";
import { restoreSessions } from "./session";
import type { Sessions } from "./session";

export const persistentStorageKey = "uai:theme-drafts:v2";

export const maxHistoryEntries = 30;
export const maxStorageLength = 2_000_000;

export interface SessionPreferences {
  density: "compact" | "comfortable";
  viewport: "fluid" | "mobile" | "tablet" | "desktop";
}

export const defaultPreferences: SessionPreferences = {
  density: "comfortable",
  viewport: "fluid",
};

export type EditorSnapshots = Partial<Record<Consumer, EditorSnapshot<ThemeEditorState>>>;

export type ConsumerPreferences = Partial<Record<Consumer, SessionPreferences>>;

export interface PersistentWorkspace {
  schemaVersion: 2;
  sessions: Sessions;
  snapshots: EditorSnapshots;
  preferences: ConsumerPreferences;
}

function record(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input);
}

function validStyles(input: unknown): boolean {
  if (!record(input)) return false;

  return ["light", "dark"].every((mode) => {
    const styles = input[mode];

    if (!record(styles)) return false;

    const entries = Object.entries(styles);

    return (
      entries.length <= 256 &&
      entries.every(
        ([key, value]) =>
          /^[a-zA-Z][a-zA-Z0-9-]*$/.test(key) && typeof value === "string" && value.length <= 4096
      )
    );
  });
}

function validEditorState(input: unknown): input is ThemeEditorState {
  if (!record(input)) return false;

  if (input.currentMode !== "light" && input.currentMode !== "dark") {
    return false;
  }

  if (!validStyles(input.styles)) return false;

  if (input.preset !== undefined && typeof input.preset !== "string") {
    return false;
  }

  const adjustments = input.hslAdjustments;

  if (adjustments !== undefined) {
    if (!record(adjustments)) return false;

    for (const key of ["hueShift", "saturationScale", "lightnessScale"]) {
      const value = adjustments[key];

      if (typeof value !== "number" || !Number.isFinite(value)) {
        return false;
      }
    }
  }

  return true;
}

function restoreHistory(input: unknown, future = false) {
  if (!Array.isArray(input)) return [];

  return input
    .filter(
      (entry) =>
        record(entry) &&
        validEditorState(entry.state) &&
        typeof entry.timestamp === "number" &&
        Number.isFinite(entry.timestamp)
    )
    .slice(future ? 0 : -maxHistoryEntries, future ? maxHistoryEntries : undefined)
    .map((entry) => ({
      state: entry.state as ThemeEditorState,
      timestamp: entry.timestamp as number,
    }));
}

export function restoreSnapshot(input: unknown): EditorSnapshot<ThemeEditorState> | undefined {
  if (!record(input) || !validEditorState(input.themeState)) {
    return undefined;
  }

  return snapshotEditor({
    themeState: input.themeState,
    themeCheckpoint: validEditorState(input.themeCheckpoint) ? input.themeCheckpoint : null,
    history: restoreHistory(input.history),
    future: restoreHistory(input.future, true),
  });
}

export function restorePreferences(input: unknown): SessionPreferences {
  if (!record(input)) {
    return { ...defaultPreferences };
  }

  const density = input.density === "compact" ? "compact" : "comfortable";

  const viewport =
    input.viewport === "mobile" || input.viewport === "tablet" || input.viewport === "desktop"
      ? input.viewport
      : "fluid";

  return { density, viewport };
}

export function emptyWorkspace(): PersistentWorkspace {
  return {
    schemaVersion: 2,
    sessions: {},
    snapshots: {},
    preferences: {},
  };
}

export function restoreWorkspace(
  raw: string | null,
  legacy: string | null = null
): PersistentWorkspace {
  const result = emptyWorkspace();

  result.sessions = restoreSessions(legacy);

  if (!raw || raw.length > maxStorageLength) {
    return result;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!record(parsed) || parsed.schemaVersion !== 2) {
      return result;
    }

    if (record(parsed.sessions)) {
      result.sessions = {
        ...result.sessions,
        ...restoreSessions(JSON.stringify(parsed.sessions)),
      };
    }

    for (const consumer of consumers) {
      if (!result.sessions[consumer]) continue;

      if (record(parsed.snapshots)) {
        const snapshot = restoreSnapshot(parsed.snapshots[consumer]);

        if (snapshot) {
          result.snapshots[consumer] = snapshot;
        }
      }

      if (record(parsed.preferences)) {
        result.preferences[consumer] = restorePreferences(parsed.preferences[consumer]);
      }
    }

    return result;
  } catch {
    return result;
  }
}

export function serializeWorkspace(workspace: PersistentWorkspace): string {
  const raw = JSON.stringify(workspace);

  if (raw.length > maxStorageLength) {
    throw new Error("Persistent workspace exceeds storage budget");
  }

  return raw;
}
