import assert from "node:assert/strict";
import test from "node:test";
import { unwrapDefault } from "./module-interop.mjs";

const config = {
  turbopack: {
    rules: {},
  },
};

test("preserves native ESM configuration", () => {
  assert.equal(unwrapDefault(config), config);
});

test("unwraps CommonJS interoperability", () => {
  assert.equal(unwrapDefault({ default: config }), config);
});

test("unwraps nested default exports", () => {
  assert.equal(
    unwrapDefault({
      default: {
        default: config,
      },
    }),
    config
  );
});

test("preserves objects with additional keys", () => {
  const value = {
    default: config,
    other: true,
  };

  assert.equal(unwrapDefault(value), value);
});

test("handles __esModule metadata", () => {
  assert.equal(
    unwrapDefault({
      __esModule: true,
      default: config,
    }),
    config
  );
});

test("rejects circular exports", () => {
  const value = {};
  value.default = value;

  assert.throws(() => unwrapDefault(value), /Circular/);
});
