"use client";

import { resetEditorAppearance } from "@/components/theme-provider";

import { consumers } from "@rodkisten/uai-tokens/contract";
import type { Consumer } from "@rodkisten/uai-tokens/contract";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Ellipsis, FolderOpen } from "lucide-react";
import { useUaiSession } from "./session-provider";

export function NativeConsumerControls() {
  const {
    view,
    consumer,
    activate,
    changeView,
    ready,
    loading,
    saveDraft,
    loadPublished,
    publishCurrent,
    status,
  } = useUaiSession();

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Select
        value={view === "native" ? "native" : consumer}
        disabled={!ready || loading}
        onValueChange={(value) => {
          if (value === "native") {
            changeView("native");
          } else {
            activate(value as Consumer);
          }
        }}
      >
        <SelectTrigger
          aria-label="Theme consumer"
          className="h-8 w-auto min-w-24 gap-2"
        >
          <FolderOpen className="size-3.5" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="native">Tweakcn</SelectItem>
          {consumers.map((name) => (
            <SelectItem key={name} value={name}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>


      {view === "uai" && (
        <Button
          size="sm"
          disabled={!ready || loading}
          onClick={publishCurrent}
          title={status || "Publish theme"}
        >
          {loading ? "Working..." : "Publish theme"}
        </Button>
      )}

      {view === "uai" && status && (
        <span
          role="status"
          className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-sm rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-sm"
        >
          {status}
        </span>
      )}

      {view === "uai" && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Consumer actions"
              disabled={loading}
            >
              <Ellipsis className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={resetEditorAppearance}>
              Reset editor appearance
            </DropdownMenuItem>
            <DropdownMenuItem onClick={saveDraft}>
              Save local draft
            </DropdownMenuItem>
            <DropdownMenuItem onClick={loadPublished}>
              Load published theme
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
