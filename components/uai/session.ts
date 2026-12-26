import { applyEditorStyles, nextThemeVersion } from "@rodkisten/uai-tokens/editor-bridge";
import { createConsumerTheme } from "@rodkisten/uai-tokens/presets";
import { validateTheme } from "@rodkisten/uai-tokens/contract";
import type { Consumer, ThemeDocument } from "@rodkisten/uai-tokens/contract";

export const storageKey = "uai:theme-drafts:v1";

export interface ConsumerSession {
  baseline: ThemeDocument;
  draft: ThemeDocument;
}

export type Sessions = Partial<Record<Consumer, ConsumerSession>>;

export function createSession(consumer: Consumer): ConsumerSession {
  const baseline = createConsumerTheme(consumer);

  return {
    baseline,
    draft: baseline,
  };
}

export function captureSession(session: ConsumerSession, styles: unknown): ConsumerSession {
  return {
    ...session,
    draft: applyEditorStyles(session.draft, styles).theme,
  };
}

export function restoreSessions(raw: string | null): Sessions {
  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const sessions: Sessions = {};

    for (const [key, value] of Object.entries(parsed)) {
      try {
        const baseline = validateTheme(value.baseline);
        const draft = validateTheme(value.draft);

        if (baseline.consumer !== key || draft.consumer !== key) {
          continue;
        }

        sessions[baseline.consumer] = {
          baseline,
          draft,
        };
      } catch {
        continue;
      }
    }

    return sessions;
  } catch {
    return {};
  }
}

export function prepareRelease(session: ConsumerSession): ThemeDocument {
  return validateTheme({
    ...session.draft,
    version: nextThemeVersion(session.baseline.version),
  });
}
