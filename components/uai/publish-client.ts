import {
  validateTheme,
  type ThemeDocument,
} from "@rodkisten/uai-tokens/contract";

import type { ConsumerSession } from "./session";

export async function publishSession(
  session: ConsumerSession,
): Promise<ThemeDocument> {
  const response = await fetch("/api/uai/publish", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(session),
    signal: AbortSignal.timeout(20000),
  });

  const result = await response.json();

  if (!response.ok) {
    if (response.status === 409) {
      throw new Error(
        "Published theme changed. Load the latest theme before retrying.",
      );
    }

    throw new Error(
      typeof result.error === "string"
        ? result.error
        : "Publication failed",
    );
  }

  const theme = validateTheme(result.theme);

  if (theme.consumer !== session.draft.consumer) {
    throw new Error("Unexpected published consumer");
  }

  return theme;
}
