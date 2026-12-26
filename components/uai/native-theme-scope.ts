"use client";

import { useLayoutEffect, useRef } from "react";
import { useEditorStore } from "@/store/editor-store";
import { applyThemeToElement } from "@/utils/apply-theme";

export function useNativeThemeScope() {
  const root = useRef<HTMLDivElement>(null);
  const themeState = useEditorStore((state) => state.themeState);

  useLayoutEffect(() => {
    const element = root.current;

    if (!element) return;

    const previousStyle = element.getAttribute("style");
    const previousDark = element.classList.contains("dark");

    applyThemeToElement(themeState, element);
    element.style.colorScheme = themeState.currentMode;

    return () => {
      if (previousStyle === null) {
        element.removeAttribute("style");
      } else {
        element.setAttribute("style", previousStyle);
      }

      element.classList.toggle("dark", previousDark);
    };
  }, [themeState]);

  return root;
}
