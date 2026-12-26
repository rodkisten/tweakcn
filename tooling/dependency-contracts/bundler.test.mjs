import assert from "node:assert/strict";
import test from "node:test";
import config from "../../next.config.mjs";

test("preserves Turbopack SVG configuration", () => {
  assert.deepEqual(config.turbopack.rules["*.svg"], {
    loaders: [
      {
        loader: "@svgr/webpack",
        options: {
          icon: true,
        },
      },
    ],
    as: "*.js",
  });
});

test("Webpack routes SVG through SVGR", () => {
  const assetRule = {
    test: /\.(png|jpg|svg)$/i,
    issuer: /\.[jt]sx?$/,
    exclude: /node_modules/,
  };

  const webpackConfig = {
    module: {
      rules: [assetRule],
    },
  };

  assert.equal(config.webpack(webpackConfig), webpackConfig);

  assert.equal(webpackConfig.module.rules.length, 2);

  assert.ok(assetRule.exclude.some((rule) => rule.test("icon.svg")));

  assert.ok(assetRule.exclude.some((rule) => rule.test("node_modules")));

  const svgRule = webpackConfig.module.rules[1];

  assert.ok(svgRule.test.test("icon.svg"));
  assert.ok(!svgRule.test.test("image.png"));

  assert.equal(svgRule.use[0].loader, "@svgr/webpack");

  assert.equal(svgRule.use[0].options.icon, true);

  assert.equal(svgRule.issuer, assetRule.issuer);
});

test("rejects unknown asset rule structure", () => {
  assert.throws(
    () =>
      config.webpack({
        module: {
          rules: [],
        },
      }),
    /Expected one native SVG asset rule/
  );
});

test("does not disable framework quality checks", () => {
  assert.notEqual(config.typescript?.ignoreBuildErrors, true);

  assert.notEqual(config.eslint?.ignoreDuringBuilds, true);
});
