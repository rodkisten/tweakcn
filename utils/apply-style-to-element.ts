export function applyStyleToElement(
  element: HTMLElement,
  key: string,
  value: string,
) {
  const property = key.startsWith("--") ? key : `--${key}`;

  element.style.setProperty(property, value);
}
