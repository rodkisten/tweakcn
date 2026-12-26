"use client";

import type { UaiDensity } from "@rodkisten/uai-ui/provider";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UaiGallery } from "./gallery";
import { ComponentTokenControls } from "./component-token-controls";
import { LivePreviewControl } from "./live-preview-control";
import { useUaiSession, viewports } from "./session-provider";
import type { Viewport } from "./session-provider";

export function NativeUaiPreview() {
  const {
    view,
    consumer,
    activate,
    ready,
    density,
    setDensity,
    viewport,
    setViewport,
    themeState,
    result,
    changes,
    status,
  } = useUaiSession();

  if (view === "native") {
    return (
      <div className="grid h-full place-content-center gap-3 p-4">
        <p className="text-muted-foreground text-sm">
          Select a consumer to preview its UAI components.
        </p>
        <Button disabled={!ready} onClick={() => activate(consumer)}>
          Edit {consumer}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b p-2">
        <Select
          value={viewport}
          onValueChange={(value) => setViewport(value as Viewport)}
        >
          <SelectTrigger aria-label="Preview viewport" className="h-8 w-auto">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(viewports).map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={density}
          onValueChange={(value) => setDensity(value as UaiDensity)}
        >
          <SelectTrigger aria-label="Preview density" className="h-8 w-auto">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="comfortable">Comfortable</SelectItem>
            <SelectItem value="compact">Compact</SelectItem>
          </SelectContent>
        </Select>

        <span className="text-muted-foreground text-xs" role="status">
          {changes.length} changes
          {status && ` · ${status}`}
        </span>
      </div>

      <ComponentTokenControls />
      <LivePreviewControl />

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto" style={{ width: viewports[viewport] }}>
          <UaiGallery
            theme={result.theme}
            mode={themeState.currentMode}
            density={density}
          />
        </div>
      </div>
    </div>
  );
}
