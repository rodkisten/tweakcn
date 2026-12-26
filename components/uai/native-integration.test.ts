import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const families = [
  "alert-dialog",
  "context-menu",
  "dialog",
  "drawer",
  "dropdown-menu",
  "hover-card",
  "menubar",
  "popover",
  "revola",
  "select",
  "sheet",
  "tooltip",
];

function read(file: string) {
  return readFileSync(new URL(file, import.meta.url), "utf8");
}

for (const family of families) {
  test(`${family} uses scoped native portals`, () => {
    const source = read(`../ui/${family}.tsx`);

    assert.match(source, /useNativePortalContainer\(\)/);

    assert.match(source, /container=\{nativePortalContainer\}/);
  });
}

test("native preview contains the scoped portal provider", () => {
  const source = read("../editor/theme-preview-panel.tsx");

  assert.match(source, /<NativePortalScope>/);
  assert.match(source, /<\/NativePortalScope>/);
  assert.match(source, /data-native-preview-scope/);
});

test("native preset selector exposes UAI consumers", () => {
  const source = read("../editor/theme-preset-select.tsx");

  assert.match(source, /heading="UAI consumers"/);
  assert.match(source, /uaiSession\.activate\(consumer\)/);

  for (const consumer of [
    "mosaico",
    "x3",
    "jardim",
    "orb",
    "userscripts",
    "ladle",
  ]) {
    assert.ok(source.includes(`"${consumer}"`));
  }
});

test("native preset selection remains available", () => {
  const source = read("../editor/theme-preset-select.tsx");

  assert.match(source, /applyThemePreset/);
  assert.match(source, /CommandList/);
});

test("portal scope imports its React state hook", () => {
  const source = read("./native-portal-context.tsx");

  assert.match(
    source,
    /import\s*\{[^}]*\buseState\b[^}]*\}\s*from\s*["']react["']/,
  );

  assert.match(source, /useState<HTMLDivElement/);
  assert.match(source, /data-native-portal-root/);
  assert.match(source, /ref=\{setContainer\}/);
});
