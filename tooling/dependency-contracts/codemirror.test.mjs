import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";

const root = createRequire(path.resolve("package.json"));

const expected = {
  "@codemirror/view": "6.44.5",
  "@codemirror/state": "6.7.6",
};

function packageRoot(resolve, name) {
  let directory = path.dirname(resolve.resolve(name));

  while (true) {
    const filename = path.join(directory, "package.json");

    if (fs.existsSync(filename)) {
      const manifest = JSON.parse(fs.readFileSync(filename, "utf8"));

      if (manifest.name === name) {
        return {
          directory: fs.realpathSync(directory),
          filename,
          manifest,
        };
      }
    }

    const parent = path.dirname(directory);

    if (parent === directory) {
      throw new Error(`Package root not found: ${name}`);
    }

    directory = parent;
  }
}

function collectGraph() {
  const initial = packageRoot(root, "@rodkisten/uai-ui");

  const queue = [initial];
  const visited = new Map();

  while (queue.length) {
    const current = queue.shift();

    if (visited.has(current.directory)) {
      continue;
    }

    visited.set(current.directory, current);

    const resolve = createRequire(current.filename);

    const dependencies = {
      ...current.manifest.dependencies,
      ...current.manifest.peerDependencies,
    };

    for (const name of Object.keys(dependencies)) {
      if (
        !name.startsWith("@codemirror/") &&
        name !== "codemirror" &&
        !name.startsWith("@lezer/")
      ) {
        continue;
      }

      queue.push(packageRoot(resolve, name));
    }
  }

  return [...visited.values()];
}

for (const [name, version] of Object.entries(expected)) {
  test(`${name} has one physical identity`, () => {
    const matches = collectGraph().filter((entry) => entry.manifest.name === name);

    assert.equal(
      matches.length,
      1,
      JSON.stringify(
        matches.map((entry) => ({
          version: entry.manifest.version,
          path: entry.directory,
        }))
      )
    );

    assert.equal(matches[0].manifest.version, version);
  });
}

test("CodeMirror state and view share runtime identity", () => {
  const uai = createRequire(root.resolve("@rodkisten/uai-ui"));

  const view = packageRoot(uai, "@codemirror/view");

  const viewRequire = createRequire(view.filename);

  assert.equal(uai("@codemirror/state").EditorState, viewRequire("@codemirror/state").EditorState);
});

test("TypeScript 7 remains the application compiler", () => {
  const compiler = packageRoot(root, "typescript");

  assert.match(compiler.manifest.version, /^7\./);
});
