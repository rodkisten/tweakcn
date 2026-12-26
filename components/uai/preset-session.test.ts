import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canWriteSavedPreset,
  replaceSavedPresets,
  withoutSavedPresets,
} from "../../store/preset-session";

const native = { source: "DEFAULT", label: "Native" };
const savedA = { source: "SAVED", label: "Account A" };
const savedB = { source: "SAVED", label: "Account B" };

test("logout removes saved presets", () => {
  assert.deepEqual(withoutSavedPresets({ native, a: savedA }), { native });
});

test("account switch replaces old saved presets", () => {
  assert.deepEqual(replaceSavedPresets({ native, a: savedA }, "B", { b: savedB }), {
    native,
    b: savedB,
  });
});

test("anonymous session cannot import saved presets", () => {
  assert.deepEqual(replaceSavedPresets({ native }, null, { a: savedA }), { native });
});

test("late account A callback is rejected for account B", () => {
  assert.equal(canWriteSavedPreset("A", "B"), false);
});

test("late callback is rejected after logout", () => {
  assert.equal(canWriteSavedPreset("A", null), false);
});

test("anonymous callback is rejected", () => {
  assert.equal(canWriteSavedPreset(null, null), false);
});

test("current account callback is accepted", () => {
  assert.equal(canWriteSavedPreset("A", "A"), true);
});

test("native presets cannot be overwritten by saved IDs", () => {
  assert.deepEqual(replaceSavedPresets({ native }, "A", { native: savedA }), { native });
});

test("projection does not mutate previous presets", () => {
  const previous = { native, a: savedA };

  replaceSavedPresets(previous, "B", { b: savedB });

  assert.deepEqual(previous, { native, a: savedA });
});

test("empty authenticated result removes deleted presets", () => {
  assert.deepEqual(replaceSavedPresets({ native, a: savedA }, "A", {}), { native });
});
