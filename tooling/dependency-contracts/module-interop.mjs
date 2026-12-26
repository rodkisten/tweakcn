export function unwrapDefault(value) {
  const visited = new Set();

  while (value !== null && typeof value === "object") {
    const keys = Object.keys(value).filter((key) => key !== "__esModule");

    if (keys.length !== 1 || keys[0] !== "default") {
      break;
    }

    if (visited.has(value)) {
      throw new Error("Circular default export");
    }

    visited.add(value);
    value = value.default;
  }

  return value;
}
