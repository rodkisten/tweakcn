import type { ThemeDocument } from "@rodkisten/uai-tokens/contract";
import { prepareRelease } from "./session";

export function createUaiExportModel(
  baseline: ThemeDocument,
  draft: ThemeDocument,
) {
  const release = prepareRelease({ baseline, draft });

  const base = "https://themes.migos.club";
  const consumerBase = `${base}/${draft.consumer}`;
  const versionBase = `${consumerBase}/${release.version}`;

  return {
    draft: JSON.stringify(draft, null, 2),
    release: JSON.stringify(release, null, 2),
    distribution: JSON.stringify(
      {
        consumer: draft.consumer,
        candidateVersion: release.version,
        status: "unpublished",
        latest: `${consumerBase}/latest.json`,
        candidate: {
          css: `${versionBase}/theme.css`,
          json: `${versionBase}/theme.json`,
          manifest: `${versionBase}/release.json`,
        },
      },
      null,
      2,
    ),
  };
}
