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

  return projectEditorChanges(projection, current);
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
