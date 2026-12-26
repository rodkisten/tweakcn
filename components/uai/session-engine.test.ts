import assert from "node:assert/strict";
import test from "node:test";
import { freshSnapshot, SessionEngine, snapshotEditor } from "./session-engine";
import { nativeStorageState, protectNativeStorage, releaseNativeStorage } from "./native-storage";

type State = {
  primary: string;
};

function state(primary: string): State {
  return { primary };
}

test("native state is restored exactly", () => {
  const engine = new SessionEngine<string, State>();

  const native = freshSnapshot(state("native"));

  native.history.push({
    state: state("old-native"),
    timestamp: 1,
  });

  const original = snapshotEditor(native);

  const active = engine.enter("x3", native, state("blue"));

  active.themeState.primary = "green";

  assert.deepEqual(engine.leave(active), original);
});

test("consumer histories remain independent", () => {
  const engine = new SessionEngine<string, State>();

  const native = freshSnapshot(state("native"));

  const x3 = engine.enter("x3", native, state("blue"));

  x3.history.push({
    state: state("previous-blue"),
    timestamp: 1,
  });

  const jardim = engine.enter("jardim", x3, state("orange"));

  assert.equal(jardim.history.length, 0);

  const restored = engine.enter("x3", jardim, state("fallback"));

  assert.equal(restored.history.length, 1);

  assert.equal(restored.themeState.primary, "blue");
});

test("snapshots do not share mutable references", () => {
  const original = freshSnapshot(state("native"));

  const cloned = snapshotEditor(original);

  cloned.themeState.primary = "changed";

  assert.equal(original.themeState.primary, "native");
});

test("consumer switch invalidates remote requests", () => {
  const engine = new SessionEngine<string, State>();

  const x3 = engine.enter("x3", freshSnapshot(state("native")), state("blue"));

  const generation = engine.generation;

  engine.enter("jardim", x3, state("orange"));

  assert.equal(engine.accepts("x3", generation), false);
});

test("local edits invalidate remote requests", () => {
  const engine = new SessionEngine<string, State>();

  const x3 = engine.enter("x3", freshSnapshot(state("native")), state("blue"));

  const generation = engine.generation;

  x3.themeState.primary = "green";

  engine.capture(x3);

  assert.equal(engine.accepts("x3", generation), false);
});

test("published replacement resets history", () => {
  const engine = new SessionEngine<string, State>();

  engine.enter("x3", freshSnapshot(state("native")), state("blue"));

  const next = engine.replace(state("published"));

  assert.equal(next.history.length, 0);
  assert.equal(next.future.length, 0);

  assert.equal(next.themeCheckpoint?.primary, "published");
});

test("leaving invalidates pending requests", () => {
  const engine = new SessionEngine<string, State>();

  const active = engine.enter("x3", freshSnapshot(state("native")), state("blue"));

  const generation = engine.generation;

  engine.leave(active);

  assert.equal(engine.accepts("x3", generation), false);
});

test("native persistence cannot leak UAI state", () => {
  const native = freshSnapshot(state("native"));

  const active = freshSnapshot(state("consumer"));

  protectNativeStorage(native);

  try {
    assert.deepEqual(nativeStorageState(active), native);
  } finally {
    releaseNativeStorage();
  }

  assert.deepEqual(nativeStorageState(active), active);
});

test("autosave preserves remote generation", () => {
  const engine = new SessionEngine<string, State>();

  const active = engine.enter("x3", freshSnapshot(state("native")), state("blue"));

  const generation = engine.generation;

  engine.capture(active, false);

  assert.equal(engine.accepts("x3", generation), true);
});

test("autosave cannot revive an obsolete generation", () => {
  const engine = new SessionEngine<string, State>();

  const active = engine.enter("x3", freshSnapshot(state("native")), state("blue"));

  const generation = engine.generation;

  active.themeState.primary = "green";

  engine.capture(active);
  engine.capture(active, false);

  assert.equal(engine.accepts("x3", generation), false);
});

test("reenter restores the consumer redo stack", () => {
  const engine = new SessionEngine<string, State>();

  const native = freshSnapshot(state("native"));

  const active = engine.enter("x3", native, state("blue"));

  active.future.push({
    state: state("green"),
    timestamp: 2,
  });

  const restoredNative = engine.leave(active);

  assert.ok(restoredNative);

  const restored = engine.enter("x3", restoredNative, state("fallback"));

  assert.deepEqual(restored.future, active.future);
});

test("native storage keeps unrelated store fields", () => {
  const native = freshSnapshot(state("native"));

  protectNativeStorage(native);

  try {
    const result = nativeStorageState({
      ...freshSnapshot(state("consumer")),
      unrelated: "preserved",
    });

    assert.equal(result.unrelated, "preserved");

    assert.equal(result.themeState.primary, "native");
  } finally {
    releaseNativeStorage();
  }
});
