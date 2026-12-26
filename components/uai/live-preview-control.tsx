"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useUaiSession } from "./session-provider";

type PreviewSession = {
  target: Window;
  origin: string;
  nonce: string;
  ready: boolean;
};

export function LivePreviewControl() {
  const { consumer, result, view } = useUaiSession();

  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [connected, setConnected] = useState(false);

  const session = useRef<PreviewSession | null>(null);
  const theme = useRef(result.theme);

  function stop() {
    const current = session.current;

    if (current) {
      current.target.postMessage(
        {
          type: "uai:preview:end",
          nonce: current.nonce,
        },
        current.origin,
      );
    }

    session.current = null;
    setConnected(false);
    setStatus("Preview ended");
  }

  function start() {
    try {
      const targetUrl = new URL(url);

      if (
        targetUrl.protocol !== "https:" ||
        targetUrl.username ||
        targetUrl.password
      ) {
        throw new Error("An HTTPS consumer URL is required");
      }

      const allowed =
        consumer === "x3"
          ? ["https://x.com", "https://twitter.com"]
          : consumer === "mosaico" &&
            targetUrl.hostname.endsWith(".migos.club")
            ? [targetUrl.origin]
            : [];

      if (!allowed.includes(targetUrl.origin)) {
        throw new Error("Unsupported preview origin");
      }

      stop();

      const nonce = crypto.randomUUID();

      targetUrl.searchParams.set("uai-preview", nonce);

      const target = window.open(
        targetUrl.toString(),
        "_blank",
      );

      if (!target) {
        throw new Error("Allow popups to start live preview");
      }

      session.current = {
        target,
        origin: targetUrl.origin,
        nonce,
        ready: false,
      };

      setStatus("Waiting for consumer...");
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "Unable to open preview",
      );
    }
  }

  useEffect(() => {
    theme.current = result.theme;

    const current = session.current;

    if (current?.ready) {
      current.target.postMessage(
        {
          type: "uai:preview:theme",
          nonce: current.nonce,
          theme: JSON.stringify(theme.current),
        },
        current.origin,
      );
    }
  }, [result.theme]);

  useEffect(() => {
    function receive(event: MessageEvent) {
      const current = session.current;

      if (
        !current ||
        event.source !== current.target ||
        event.origin !== current.origin ||
        event.data?.nonce !== current.nonce ||
        event.data?.type !== "uai:preview:ready"
      ) {
        return;
      }

      if (current.ready) return;

      current.ready = true;
      setConnected(true);
      setStatus("Live preview connected");

      current.target.postMessage(
        {
          type: "uai:preview:theme",
          nonce: current.nonce,
          theme: JSON.stringify(theme.current),
        },
        current.origin,
      );
    }

    window.addEventListener("message", receive);

    return () => {
      window.removeEventListener("message", receive);

      const current = session.current;

      if (current) {
        current.target.postMessage(
          {
            type: "uai:preview:end",
            nonce: current.nonce,
          },
          current.origin,
        );
      }

      session.current = null;
    };
  }, [consumer, view]);

  if (
    view !== "uai" ||
    !["mosaico", "x3"].includes(consumer)
  ) {
    return null;
  }

  return (
    <details className="shrink-0 border-b bg-background">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
        Remote live preview
      </summary>

      <div className="space-y-2 p-3">
        <input
          type="url"
          aria-label="Consumer preview URL"
          placeholder="https://..."
          value={url}
          onChange={(event) => setUrl(event.currentTarget.value)}
          className="h-8 w-full rounded-md border bg-background px-2 text-sm"
        />

        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={start}>
            Open preview
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={stop}
          >
            Stop
          </Button>

          <span className="text-xs text-muted-foreground" role="status">
            {connected ? "Connected" : status}
          </span>
        </div>
      </div>
    </details>
  );
}
