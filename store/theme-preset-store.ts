import { create } from "zustand";
import { ThemePreset } from "@/types/theme";
import { defaultPresets } from "@/utils/theme-presets";
import { replaceSavedPresets, withoutSavedPresets } from "./preset-session";

// UAI_PRESET_SESSION_V1
interface ThemePresetStore {
  presets: Record<string, ThemePreset>;
  savedOwner: string | null;
  registerPreset: (name: string, preset: ThemePreset) => void;
  unregisterPreset: (name: string) => void;
  updatePreset: (name: string, preset: ThemePreset) => void;
  getPreset: (name: string) => ThemePreset | undefined;
  getAllPresets: () => Record<string, ThemePreset>;
  setSavedOwner: (owner: string | null) => void;
  syncSavedPresets: (owner: string, presets: Record<string, ThemePreset>) => void;
}

export const useThemePresetStore = create<ThemePresetStore>()((set, get) => ({
  presets: defaultPresets,
  savedOwner: null,
  setSavedOwner: (owner) => {
    set((state) => {
      if (state.savedOwner === owner) return state;

      return {
        savedOwner: owner,
        presets: withoutSavedPresets(state.presets),
      };
    });
  },
  syncSavedPresets: (owner, presets) => {
    set((state) => {
      if (state.savedOwner !== owner) return state;

      return {
        presets: replaceSavedPresets(state.presets, owner, presets),
      };
    });
  },
  registerPreset: (name, preset) => {
    set((state) => {
      if (preset.source === "SAVED" && !state.savedOwner) {
        return state;
      }

      return {
        presets: { ...state.presets, [name]: preset },
      };
    });
  },
  unregisterPreset: (name) => {
    set((state) => {
      const presets = { ...state.presets };
      delete presets[name];
      return { presets };
    });
  },
  updatePreset: (name, preset) => {
    get().registerPreset(name, preset);
  },
  getPreset: (name) => get().presets[name],
  getAllPresets: () => get().presets,
}));
