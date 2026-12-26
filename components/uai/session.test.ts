import assert from "node:assert/strict";
import test from "node:test";
import { captureSession, createSession, prepareRelease, restoreSessions } from "./session";

test("creates independent consumer sessions", () => {
  const x3 = createSession("x3");
  const jardim = createSession("jardim");

  assert.equal(x3.draft.consumer, "x3");
  assert.equal(jardim.draft.consumer, "jardim");
  assert.notEqual(x3.draft, jardim.draft);
});

test("captures edits without mutating baseline", () => {
  const original = createSession("x3");

  const edited = captureSession(original, {
    light: { primary: "#123456" },
    dark: { primary: "#654321" },
  });

  assert.equal(edited.draft.styles.light.primary, "#123456");

  assert.notEqual(edited.baseline.styles.light.primary, "#123456");
});

test("persists and restores sessions", () => {
  const session = createSession("jardim");

  const restored = restoreSessions(JSON.stringify({ jardim: session }));

  assert.deepEqual(restored.jardim, session);
});

test("rejects mismatched consumer identities", () => {
  const restored = restoreSessions(
    JSON.stringify({
      x3: createSession("jardim"),
    })
  );

  assert.deepEqual(restored, {});
});

test("recovers from corrupted storage", () => {
  assert.deepEqual(restoreSessions("{"), {});
  assert.deepEqual(restoreSessions("null"), {});
  assert.deepEqual(restoreSessions("[]"), {});
});

test("prepares a new version without mutating draft", () => {
  const session = createSession("ladle");
  const release = prepareRelease(session);

  assert.notEqual(release.version, session.draft.version);

  assert.equal(release.consumer, "ladle");
});
