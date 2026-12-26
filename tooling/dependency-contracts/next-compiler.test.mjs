import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const root = require("typescript");

const nextRequire = createRequire(require.resolve("next/package.json"));

const { hasNecessaryDependencies } = require("next/dist/lib/has-necessary-dependencies");

test("application retains TypeScript 7", () => {
  assert.match(root.version, /^7\./);
});

test("Next retains isolated legacy compiler", () => {
  const compiler = nextRequire("typescript");

  assert.equal(compiler.version, "5.9.3");

  assert.equal(typeof compiler.createProgram, "function");

  assert.equal(typeof compiler.sys.fileExists, "function");
});

test("Next discovers its own legacy compiler", async () => {
  const result = await hasNecessaryDependencies(process.cwd(), [
    {
      file: "typescript/lib/typescript.js",
      pkg: "typescript",
      exportsRestrict: true,
    },
  ]);

  assert.equal(result.missing.length, 0);

  const filename = result.resolved.get("typescript");

  assert.ok(filename);

  assert.equal(require(filename).version, "5.9.3");
});

test("ordinary dependencies remain project resolved", async () => {
  const result = await hasNecessaryDependencies(process.cwd(), [
    {
      file: "react/package.json",
      pkg: "react",
      exportsRestrict: false,
    },
  ]);

  assert.equal(result.missing.length, 0);

  assert.ok(result.resolved.get("react"));
});

test("missing dependencies remain missing", async () => {
  const result = await hasNecessaryDependencies(process.cwd(), [
    {
      file: "uai-missing-package/package.json",
      pkg: "uai-missing-package",
      exportsRestrict: false,
    },
  ]);

  assert.equal(result.missing.length, 1);
});
