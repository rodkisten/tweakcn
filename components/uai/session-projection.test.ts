import assert from "node:assert/strict";
import { test } from "node:test";
import { createConsumerTheme } from "@rodkisten/uai-tokens/presets";
import { mergeEditorStyles } from "@rodkisten/uai-tokens/editor-bridge";
import { captureProjectedSession, projectSession } from "./session-projection";

const defaults = {
  light: {
    card: "#ffffff",
    "font-sans": "Inter, sans-serif",
  },
  dark: {
    card: "#18181b",
    "font-sans": "Inter, sans-serif",
  },
};

function fixture() {
  const baseline = createConsumerTheme("x3");

  return {
    baseline,
    draft: structuredClone(baseline),
  };
}

test("opening a theme does not dirty the draft", () => {
  const session = fixture();
  const styles = mergeEditorStyles(session.draft, defaults);

  const result = projectSession(session, defaults, styles);

  assert.equal(result.dirty, false);
  assert.deepEqual(result.theme, session.baseline);
});

test("autosave does not move the baseline", () => {
  const session = fixture();
  const styles = mergeEditorStyles(session.draft, defaults);

  styles.light.primary = "#123456";

  const saved = captureProjectedSession(session, defaults, styles);

  assert.deepEqual(saved.baseline, session.baseline);
  assert.equal(saved.draft.styles.light.primary, "#123456");
  assert.equal(saved.draft.styles.light.card, undefined);
});

test("undo after autosave restores the original document", () => {
  const session = fixture();
  const initial = mergeEditorStyles(session.baseline, defaults);

  const edited = structuredClone(initial);
  edited.light.primary = "#123456";

  const saved = captureProjectedSession(session, defaults, edited);

  const restored = captureProjectedSession(saved, defaults, initial);

  assert.deepEqual(restored.draft, session.baseline);
});

test("reload retains actual edits", () => {
  const session = fixture();
  const edited = mergeEditorStyles(session.baseline, defaults);

  edited.dark["font-sans"] = "Georgia, serif";

  const saved = captureProjectedSession(session, defaults, edited);

  const hydrated = JSON.parse(JSON.stringify(saved));

  const result = projectSession(
    hydrated,
    defaults,
    mergeEditorStyles(hydrated.draft, defaults),
  );

  assert.equal(result.dirty, true);
  assert.equal(result.changes.length, 1);
  assert.equal(result.theme.styles.dark["font-sans"], "Georgia, serif");
});

test("redo after autosave restores the edit", () => {
  const session = fixture();

  const initial = mergeEditorStyles(session.baseline, defaults);

  const edited = structuredClone(initial);
  edited.light.primary = "#123456";

  const saved = captureProjectedSession(session, defaults, edited);

  const undone = captureProjectedSession(saved, defaults, initial);

  const redone = captureProjectedSession(undone, defaults, edited);

  assert.deepEqual(redone.draft, saved.draft);
  assert.deepEqual(redone.baseline, session.baseline);
});

test("consumer projections remain independent", () => {
  const first = fixture();
  const baseline = createConsumerTheme("jardim");

  const second = {
    baseline,
    draft: structuredClone(baseline),
  };

  const edited = mergeEditorStyles(first.baseline, defaults);

  edited.light.primary = "#123456";

  const captured = captureProjectedSession(first, defaults, edited);

  assert.equal(captured.draft.consumer, "x3");

  assert.equal(
    second.draft.styles.light.primary,
    baseline.styles.light.primary,
  );

  assert.equal(
    projectSession(second, defaults, mergeEditorStyles(second.draft, defaults))
      .dirty,
    false,
  );
});

test("invalid edits preserve the baseline token", () => {
  const session = fixture();

  const edited = mergeEditorStyles(session.baseline, defaults);

  edited.light.primary = "url(example.com)";

  const result = projectSession(session, defaults, edited);

  assert.equal(result.diagnostics.invalid.length, 1);
  assert.equal(result.dirty, false);
  assert.deepEqual(result.theme, session.baseline);
});

test("mode-specific changes remain independent", () => {
  const session = fixture();

  const edited = mergeEditorStyles(session.baseline, defaults);

  edited.dark.primary = "#abcdef";

  const result = projectSession(session, defaults, edited);

  assert.equal(result.changes.length, 1);
  assert.equal(result.changes[0].mode, "dark");

  assert.deepEqual(result.theme.styles.light, session.baseline.styles.light);
});
