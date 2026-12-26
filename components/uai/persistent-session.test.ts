import assert from "node:assert/strict";
import test from "node:test";
import { defaultThemeState } from "@/config/theme";
import type { ThemeEditorState } from "@/types/editor";
import { createSession } from "./session";
import { freshSnapshot, SessionEngine } from "./session-engine";
import {
  emptyWorkspace,
  maxHistoryEntries,
  maxStorageLength,
  restorePreferences,
  restoreSnapshot,
  restoreWorkspace,
  serializeWorkspace,
} from "./persistent-session";

function fixture() {
  const workspace = emptyWorkspace();

  workspace.sessions.x3 = createSession("x3");

  workspace.snapshots.x3 = freshSnapshot(defaultThemeState);

  workspace.preferences.x3 = {
    density: "compact",
    viewport: "mobile",
  };

  return workspace;
}

test("migrates V1 drafts", () => {
  const legacy = {
    jardim: createSession("jardim"),
  };

  const restored = restoreWorkspace(null, JSON.stringify(legacy));

  assert.equal(restored.schemaVersion, 2);
  assert.deepEqual(restored.sessions, legacy);
  assert.deepEqual(restored.snapshots, {});
});

test("roundtrips complete V2 workspace", () => {
  const workspace = fixture();

  assert.deepEqual(restoreWorkspace(serializeWorkspace(workspace)), workspace);
});

test("restores history and future after reload", () => {
  const workspace = fixture();

  const snapshot = workspace.snapshots.x3!;

  snapshot.history.push({
    state: structuredClone(defaultThemeState),
    timestamp: 1,
  });

  snapshot.future.push({
    state: structuredClone(defaultThemeState),
    timestamp: 2,
  });

  const restored = restoreWorkspace(serializeWorkspace(workspace));

  const engine = new SessionEngine<string, ThemeEditorState>();

  engine.restore("x3", restored.snapshots.x3!);

  const active = engine.enter("x3", freshSnapshot(defaultThemeState), defaultThemeState);

  assert.equal(active.history.length, 1);
  assert.equal(active.future.length, 1);

  assert.deepEqual(active.themeCheckpoint, snapshot.themeCheckpoint);
});

test("hydration clones snapshots", () => {
  const engine = new SessionEngine<string, ThemeEditorState>();

  const snapshot = freshSnapshot(defaultThemeState);

  engine.restore("x3", snapshot);

  const original = snapshot.themeState.currentMode;

  snapshot.themeState.currentMode = original === "light" ? "dark" : "light";

  assert.equal(engine.entries()[0][1].themeState.currentMode, original);
});

test("exported snapshots cannot mutate engine", () => {
  const engine = new SessionEngine<string, ThemeEditorState>();

  engine.restore("x3", freshSnapshot(defaultThemeState));

  const exported = engine.entries()[0][1];

  exported.history.push({
    state: defaultThemeState,
    timestamp: 1,
  });

  assert.equal(engine.entries()[0][1].history.length, 0);
});

test("rejects hydration while active", () => {
  const engine = new SessionEngine<string, ThemeEditorState>();

  engine.enter("x3", freshSnapshot(defaultThemeState), defaultThemeState);

  assert.throws(() => engine.restore("jardim", freshSnapshot(defaultThemeState)));
});

test("retains newest undo entries", () => {
  const snapshot = freshSnapshot(defaultThemeState);

  snapshot.history = Array.from({ length: 100 }, (_, timestamp) => ({
    state: defaultThemeState,
    timestamp,
  }));

  const restored = restoreSnapshot(snapshot);

  assert.equal(restored?.history.length, maxHistoryEntries);

  assert.equal(restored?.history.at(-1)?.timestamp, 99);
});

test("retains next redo entries", () => {
  const snapshot = freshSnapshot(defaultThemeState);

  snapshot.future = Array.from({ length: 100 }, (_, timestamp) => ({
    state: defaultThemeState,
    timestamp,
  }));

  const restored = restoreSnapshot(snapshot);

  assert.equal(restored?.future.length, maxHistoryEntries);

  assert.equal(restored?.future[0]?.timestamp, 0);
});

test("drops corrupted history entries", () => {
  const snapshot = freshSnapshot(defaultThemeState);

  const restored = restoreSnapshot({
    ...snapshot,
    history: [
      null,
      { state: {}, timestamp: 1 },
      {
        state: defaultThemeState,
        timestamp: 2,
      },
    ],
  });

  assert.equal(restored?.history.length, 1);
});

test("rejects invalid editor mode", () => {
  const snapshot = freshSnapshot(defaultThemeState);

  assert.equal(
    restoreSnapshot({
      ...snapshot,
      themeState: {
        ...snapshot.themeState,
        currentMode: "invalid",
      },
    }),
    undefined
  );
});

test("recovers corrupt V2 from legacy", () => {
  const legacy = {
    orb: createSession("orb"),
  };

  assert.deepEqual(restoreWorkspace("{broken", JSON.stringify(legacy)).sessions, legacy);
});

test("ignores orphan snapshots", () => {
  const workspace = fixture();

  workspace.snapshots.jardim = freshSnapshot(defaultThemeState);

  const restored = restoreWorkspace(serializeWorkspace(workspace));

  assert.equal(restored.snapshots.jardim, undefined);
});

test("normalizes invalid preferences", () => {
  assert.deepEqual(
    restorePreferences({
      density: "unknown",
      viewport: "unknown",
    }),
    {
      density: "comfortable",
      viewport: "fluid",
    }
  );
});

test("rejects oversized writes", () => {
  assert.throws(() =>
    serializeWorkspace({
      ...fixture(),
      extra: "x".repeat(maxStorageLength),
    } as ReturnType<typeof fixture>)
  );
});

test("rejects oversized reads", () => {
  const restored = restoreWorkspace("x".repeat(maxStorageLength + 1));

  assert.deepEqual(restored, emptyWorkspace());
});

test("isolates consumer preferences", () => {
  const workspace = fixture();

  workspace.sessions.jardim = createSession("jardim");

  workspace.preferences.jardim = {
    density: "comfortable",
    viewport: "desktop",
  };

  const restored = restoreWorkspace(serializeWorkspace(workspace));

  assert.equal(restored.preferences.x3?.viewport, "mobile");

  assert.equal(restored.preferences.jardim?.viewport, "desktop");
});

test("V2 draft takes precedence over V1", () => {
  const workspace = fixture();

  const legacy = createSession("x3");

  legacy.draft.styles.light.primary = "#123456";

  const restored = restoreWorkspace(serializeWorkspace(workspace), JSON.stringify({ x3: legacy }));

  assert.deepEqual(restored.sessions.x3, workspace.sessions.x3);
});
