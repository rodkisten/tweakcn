"use client";

import { useState } from "react";
import {
  componentTokenRegistry,
  type ComponentControl,
} from "@rodkisten/uai-tokens/component-tokens";
import { Button } from "@/components/ui/button";
import { useUaiSession } from "./session-provider";

type ComponentName = keyof typeof componentTokenRegistry;

function TokenField({
  control,
  value,
  disabled,
  onChange,
}: {
  control: ComponentControl;
  value: string | undefined;
  disabled: boolean;
  onChange: (value: string | undefined) => void;
}) {
  const [draft, setDraft] = useState(value ?? "");

  function apply() {
    const raw = draft.trim();

    if (!raw) {
      onChange(undefined);
      return;
    }

    if (control.type === "color") {
      onChange(raw);
      return;
    }

    const number = Number(raw.replace(/px$/, ""));

    if (
      Number.isFinite(number) &&
      number >= control.min &&
      number <= control.max
    ) {
      onChange(`${number}${control.unit}`);
    }
  }

  return (
    <div className="space-y-2 rounded-md border p-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={control.token} className="text-xs font-medium">
          {control.label}
        </label>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={disabled || value === undefined}
          onClick={() => {
            setDraft("");
            onChange(undefined);
          }}
        >
          Inherit
        </Button>
      </div>

      <input
        id={control.token}
        value={draft}
        disabled={disabled}
        placeholder={control.type === "length" ? "px" : "CSS color"}
        className="h-8 w-full rounded-md border bg-background px-2 text-sm"
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={apply}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
      />

      {control.type === "length" && (
        <input
          aria-label={control.label}
          type="range"
          min={control.min}
          max={control.max}
          step={1}
          disabled={disabled}
          value={
            value?.endsWith("px")
              ? Number.parseFloat(value)
              : control.min
          }
          className="w-full accent-primary"
          onChange={(event) => {
            const next = `${event.currentTarget.value}px`;
            setDraft(next);
            onChange(next);
          }}
        />
      )}

      <p className="break-all text-xs text-muted-foreground">
        {value ?? control.fallback}
      </p>
    </div>
  );
}

export function ComponentTokenControls() {
  const {
    view,
    consumer,
    result,
    themeState,
    loading,
    setComponentToken,
  } = useUaiSession();

  const [component, setComponent] =
    useState<ComponentName>("button");

  if (view !== "uai") return null;

  const mode = themeState.currentMode;
  const styles = result.theme.styles[mode];

  return (
    <details className="shrink-0 border-b bg-background">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
        Component tokens
      </summary>

      <div className="space-y-2 p-3">
        <div className="flex items-center gap-2">
          {(["button", "input"] as const).map((name) => (
            <Button
              key={name}
              type="button"
              size="sm"
              variant={component === name ? "default" : "outline"}
              onClick={() => setComponent(name)}
            >
              {name === "button" ? "Button" : "Input"}
            </Button>
          ))}

          <span className="text-xs text-muted-foreground">
            {mode}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {componentTokenRegistry[component].map((control) => (
            <TokenField
              key={`${consumer}:${mode}:${control.token}:${styles[control.token] ?? ""}`}
              control={control}
              value={styles[control.token]}
              disabled={loading}
              onChange={(value) =>
                setComponentToken(control.token, value)
              }
            />
          ))}
        </div>
      </div>
    </details>
  );
}
