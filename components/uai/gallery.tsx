"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ThemeDocument } from "@rodkisten/uai-tokens/contract";
import { mountTheme } from "@rodkisten/uai-tokens/runtime";
import { UaiProvider } from "@rodkisten/uai-ui/provider";
import type { UaiDensity } from "@rodkisten/uai-ui/provider";
import { examples, searchExamples } from "@rodkisten/uai-ui/examples";
import type { ExampleCategory } from "@rodkisten/uai-ui/examples";

type GalleryProps = {
  theme: ThemeDocument;
  mode: "light" | "dark";
  density: UaiDensity;
};

const categories = Array.from(
  new Set(examples.map((example) => example.category)),
);

const componentCount = new Set(
  examples.flatMap((example) => example.components),
).size;

export function UaiGallery({ theme, mode, density }: GalleryProps) {
  const root = useRef<HTMLDivElement>(null);
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExampleCategory | "all">("all");

  const visible = useMemo(
    () => searchExamples(query, category === "all" ? undefined : category),
    [query, category],
  );

  useEffect(() => {
    if (!root.current) return;

    const mounted = mountTheme(root.current, theme, mode);

    return () => mounted.dispose();
  }, [theme, mode]);

  return (
    <div
      ref={root}
      data-uai-theme={mode}
      data-uai-density={density}
      className="bg-background text-foreground relative min-h-full"
    >
      <UaiProvider density={density} portalContainer={portal}>
        <div className="flex flex-col gap-4 p-3 sm:p-5">
          <header className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">UAI Components</h2>
              <span className="text-muted-foreground text-xs">
                {componentCount} components
              </span>
            </div>

            <input
              type="search"
              aria-label="Search components"
              placeholder="Search components..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="bg-background border-input h-9 w-full rounded-md border px-3 text-sm"
            />

            <div
              role="group"
              aria-label="Component categories"
              className="flex flex-wrap gap-1"
            >
              {(["all", ...categories] as const).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={category === name}
                  onClick={() => setCategory(name)}
                  className={
                    category === name
                      ? "bg-primary text-primary-foreground rounded-md px-2 py-1 text-xs capitalize"
                      : "bg-muted text-muted-foreground rounded-md px-2 py-1 text-xs capitalize"
                  }
                >
                  {name}
                </button>
              ))}
            </div>
          </header>

          <div className="grid min-w-0 gap-3">
            {visible.map((example) => {
              const Example = example.render;

              return (
                <section
                  key={example.id}
                  className="bg-card text-card-foreground min-w-0 rounded-lg border"
                >
                  <header className="flex items-center justify-between gap-2 border-b px-3 py-2">
                    <h3 className="text-sm font-medium">{example.title}</h3>
                    <span className="text-muted-foreground text-xs">
                      {example.components.length}
                    </span>
                  </header>
                  <div className="min-w-0 p-3">
                    <Example />
                  </div>
                </section>
              );
            })}

            {visible.length === 0 && (
              <p className="text-muted-foreground p-4 text-center text-sm">
                No matching components.
              </p>
            )}
          </div>
        </div>

        <div ref={setPortal} data-uai-portal-root="" />
      </UaiProvider>
    </div>
  );
}
