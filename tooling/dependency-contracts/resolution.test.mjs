import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import config from "../../next.config.mjs";

function fixture() {
  return {
    resolve: {
      alias: {
        existing: "/existing",
      },
    },
    module: {
      rules: [
        {
          test: /\.(png|jpg|svg)$/i,
          issuer: /\.[jt]sx?$/,
        },
      ],
    },
  };
}

test("Webpack resolves project root aliases", () => {
  const webpack = config.webpack(fixture());

  assert.equal(webpack.resolve.alias["@"], process.cwd());

  assert.equal(webpack.resolve.alias.existing, "/existing");

  assert.ok(fs.existsSync(path.join(webpack.resolve.alias["@"], "components/uai/gallery.tsx")));
});

test("SVG rule matches real paths", () => {
  const webpack = config.webpack(fixture());

  const svg = webpack.module.rules[1];

  for (const filename of ["icon.svg", "/assets/icon.svg", "/assets/icon.SVG"]) {
    assert.ok(svg.test.test(filename));
  }

  for (const filename of ["icon.png", "icon.svg.js", "iconsvg", "icon.jsx"]) {
    assert.ok(!svg.test.test(filename));
  }
});

test("SVG is excluded from native image handling", () => {
  const webpack = config.webpack(fixture());

  const [asset, svg] = webpack.module.rules;

  assert.ok(asset.exclude.some((rule) => rule.test("/assets/icon.svg")));

  assert.ok(svg.test.test("/assets/icon.svg"));
});

test("published UAI source packages are transpiled", () => {
  assert.ok(config.transpilePackages.includes("@rodkisten/uai-ui"));

  assert.ok(config.transpilePackages.includes("@rodkisten/uai-tokens"));
});
