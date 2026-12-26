import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveShadowTokens } from "@rodkisten/uai-tokens/shadows";
import { validateTokens } from "@rodkisten/uai-tokens/contract";
import { defaultThemeState } from "../../config/theme";
import { getShadowMap } from "../../utils/shadows";

const keys = [
  "shadow-color",
  "shadow-opacity",
  "shadow-offset-x",
  "shadow-offset-y",
  "shadow-blur",
  "shadow-spread",
] as const;

for (const mode of ["light", "dark"] as const) {
  test(`${mode} native shadow parity`, () => {
    const state = structuredClone(defaultThemeState);

    state.currentMode = mode;

    const tokens = validateTokens(
      Object.fromEntries(keys.map((key) => [key, state.styles[mode][key]])),
    );

    assert.deepEqual(getShadowMap(state), deriveShadowTokens(tokens));

    assert.equal(Object.keys(getShadowMap(state)).length, 8);
  });
}

test("shadow edits reach the canonical generator", () => {
  const state = structuredClone(defaultThemeState);

  state.currentMode = "light";

  state.styles.light["shadow-color"] = "#123456";
  state.styles.light["shadow-opacity"] = "0.2";

  const result = getShadowMap(state);

  assert.match(result["shadow-md"], /#123456/);

  assert.match(result["shadow-md"], /20%/);
});
