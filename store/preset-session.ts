export type OwnedPreset = {
  source?: string;
};

export function withoutSavedPresets<T extends OwnedPreset>(
  presets: Record<string, T>,
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(presets).filter(([, preset]) => preset.source !== "SAVED"),
  );
}

export function replaceSavedPresets<T extends OwnedPreset>(
  presets: Record<string, T>,
  owner: string | null,
  saved: Record<string, T>,
): Record<string, T> {
  const result = withoutSavedPresets(presets);

  if (!owner) return result;

  for (const [id, preset] of Object.entries(saved)) {
    if (preset.source === "SAVED" && !Object.hasOwn(result, id)) {
      result[id] = preset;
    }
  }

  return result;
}

export function canWriteSavedPreset(owner: string | null, currentOwner: string | null): boolean {
  return owner !== null && owner === currentOwner;
}
