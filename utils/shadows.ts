import { deriveShadowTokens } from "@rodkisten/uai-tokens/shadows";
import { validateTokens } from "@rodkisten/uai-tokens/contract";
import { applyStyleToElement } from "./apply-style-to-element";
import type { ThemeEditorState } from "../types/editor";
import { defaultThemeState } from "../config/theme";

const shadowKeys = [
  "shadow-color",
  "shadow-opacity",
  "shadow-offset-x",
  "shadow-offset-y",
  "shadow-blur",
  "shadow-spread",
] as const;

export const getShadowMap = (themeEditorState: ThemeEditorState) => {
  const mode = themeEditorState.currentMode;

  const styles = {
    ...defaultThemeState.styles[mode],
    ...themeEditorState.styles[mode],
  };

  const tokens = Object.fromEntries(
    shadowKeys.map((key) => [key, styles[key]]),
  );

  try {
    return deriveShadowTokens(validateTokens(tokens));
  } catch {
    const fallback = Object.fromEntries(
      shadowKeys.map((key) => [key, defaultThemeState.styles[mode][key]]),
    );

    return deriveShadowTokens(validateTokens(fallback));
  }
};

export function setShadowVariables(
  themeEditorState: ThemeEditorState,
  rootElement: HTMLElement = document.documentElement,
) {
  const shadows = getShadowMap(themeEditorState);

  for (const [name, value] of Object.entries(shadows)) {
    applyStyleToElement(rootElement, name, value);
  }
}
