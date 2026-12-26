import { componentTokenRegistry } from "@rodkisten/uai-tokens/component-tokens";
import {
  createEditorProjection,
  projectEditorChanges,
} from "@rodkisten/uai-tokens/editor-projection";
import type { EditorStyles } from "@rodkisten/uai-tokens/editor-bridge";
import type { ConsumerSession } from "./session";

export function projectSession(
  session: ConsumerSession,
  defaults: EditorStyles,
  current: unknown,
) {
  const projection = createEditorProjection(session.baseline, defaults);

  const result = projectEditorChanges(projection, current);
  const styles = {
    light: { ...result.theme.styles.light },
    dark: { ...result.theme.styles.dark },
  };

  for (const mode of ["light", "dark"] as const) {
    for (const controls of Object.values(componentTokenRegistry)) {
      for (const { token } of controls) {
        const value = session.draft.styles[mode][token];

        if (value === undefined) {
          delete styles[mode][token];
        } else {
          styles[mode][token] = value;
        }
      }
    }
  }

  return {
    ...result,
    theme: { ...result.theme, styles },
  };
}

export function captureProjectedSession(
  session: ConsumerSession,
  defaults: EditorStyles,
  current: unknown,
): ConsumerSession {
  return {
    ...session,
    draft: projectSession(session, defaults, current).theme,
  };
}
