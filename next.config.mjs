import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(
  fileURLToPath(import.meta.url),
);

const svgPattern = /\.svg$/i;

/** @type {import("next").NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@rodkisten/uai-ui",
    "@rodkisten/uai-tokens",
  ],
  turbopack: {
    rules: {
      "*.svg": {
        loaders: [
          {
            loader: "@svgr/webpack",
            options: {
              icon: true,
            },
          },
        ],
        as: "*.js",
      },
    },
  },
  webpack(config) {
    config.resolve ??= {};
    config.resolve.alias ??= {};

    config.resolve.alias["@"] = root;

    const assetRules = config.module.rules.filter(
      (rule) =>
        rule &&
        rule.test instanceof RegExp &&
        rule.test.test(".svg"),
    );

    if (assetRules.length !== 1) {
      throw new Error(
        "Expected one native SVG asset rule",
      );
    }

    const [assetRule] = assetRules;

    assetRule.exclude = [
      ...(Array.isArray(assetRule.exclude)
        ? assetRule.exclude
        : assetRule.exclude
          ? [assetRule.exclude]
          : []),
      svgPattern,
    ];

    config.module.rules.push({
      test: svgPattern,
      issuer: assetRule.issuer,
      use: [
        {
          loader: "@svgr/webpack",
          options: {
            icon: true,
          },
        },
      ],
    });

    return config;
  },
};

export default nextConfig;
