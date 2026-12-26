"use client";

import { componentTokenRegistry } from "@rodkisten/uai-tokens/component-tokens";
import { validateTheme } from "@rodkisten/uai-tokens/contract";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { readActiveConsumer, writeActiveConsumer } from "./active-consumer";
import type { Consumer, ThemeDocument } from "@rodkisten/uai-tokens/contract";
import type { UaiDensity } from "@rodkisten/uai-ui/provider";
import { mergeEditorStyles } from "@rodkisten/uai-tokens/editor-bridge";
import { diffThemes } from "@rodkisten/uai-tokens/diff";
import { ThemeLoader } from "@rodkisten/uai-tokens/loader";
import { publishSession } from "./publish-client";
import { defaultThemeState } from "@/config/theme";
import { useEditorStore } from "@/store/editor-store";
import type { ThemeEditorState } from "@/types/editor";
import { createSession, storageKey } from "./session";
import type { Sessions } from "./session";
import { captureProjectedSession, projectSession } from "./session-projection";

import { SessionEngine, snapshotEditor } from "./session-engine";
import { protectNativeStorage, releaseNativeStorage } from "./native-storage";
import {
  persistentStorageKey,
  restoreWorkspace,
  serializeWorkspace,
  defaultPreferences,
} from "./persistent-session";
import type {
  ConsumerPreferences,
  SessionPreferences,
} from "./persistent-session";

type View = "native" | "uai";

export const viewports = {
  fluid: "100%",
  mobile: "390px",
  tablet: "768px",
  desktop: "1280px",
} as const;

export type Viewport = keyof typeof viewports;

function editorState(
  theme: ThemeDocument,
  mode: ThemeEditorState["currentMode"],
): ThemeEditorState {
  return {
    ...structuredClone(defaultThemeState),
    currentMode: mode,
    styles: mergeEditorStyles(
      theme,
      defaultThemeState.styles,
    ) as ThemeEditorState["styles"],
  };
}

function writeWorkspace(
  engine: SessionEngine<Consumer, ThemeEditorState>,
  sessions: Sessions,
  preferences: ConsumerPreferences,
) {
  localStorage.setItem(
    persistentStorageKey,
    serializeWorkspace({
      schemaVersion: 2,
      sessions,
      snapshots: Object.fromEntries(engine.entries()),
      preferences,
    }),
  );
}

function useSessionController() {
  const [engine] = useState(
    () => new SessionEngine<Consumer, ThemeEditorState>(),
  );
  const restoredActive = useRef(false);

  const sessionsRef = useRef<Sessions>({});

  const preferencesRef = useRef<ConsumerPreferences>({});

  const requests = useRef({
    generation: 0,
    loading: false,
  }).current;

  const [sessions, setSessions] = useState<Sessions>({});

  const [view, setView] = useState<View>("native");

  const [consumer, setConsumer] = useState<Consumer>("ladle");

  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const [density, setDensity] = useState<UaiDensity>("comfortable");

  const [viewport, setViewport] = useState<Viewport>("fluid");

  const themeState = useEditorStore((state) => state.themeState);

  function persist(next: Sessions) {
    sessionsRef.current = next;
    setSessions(next);

    try {
      writeWorkspace(engine, next, preferencesRef.current);

      return true;
    } catch {
      setStatus("Local storage unavailable");
      return false;
    }
  }

  function getSession(key: Consumer) {
    return sessionsRef.current[key] ?? createSession(key);
  }

  function captureActive() {
    const key = engine.current;

    if (key === undefined) return true;

    const current = useEditorStore.getState();

    engine.capture(snapshotEditor(current), false);

    return persist({
      ...sessionsRef.current,
      [key]: captureProjectedSession(
        getSession(key),
        defaultThemeState.styles,
        current.themeState.styles,
      ),
    });
  }

  function invalidateRequest() {
    requests.generation++;
    requests.loading = false;
    setLoading(false);
  }

  function activate(next: Consumer) {
    if (!ready) return;

    if (engine.current === next) return;

    invalidateRequest();

    const current = useEditorStore.getState();

    if (engine.current !== undefined) {
      captureActive();
    } else {
      protectNativeStorage(snapshotEditor(current));
    }

    const selected = getSession(next);

    const snapshot = engine.enter(
      next,
      snapshotEditor(current),
      editorState(selected.draft, current.themeState.currentMode),
    );

    useEditorStore.setState(snapshot);

    engine.capture(snapshot, false);

    const preferences = preferencesRef.current[next] ?? defaultPreferences;

    setConsumer(next);
    setDensity(preferences.density);
    setViewport(preferences.viewport);
    setView("uai");
    writeActiveConsumer(next);

    const saved = persist({
      ...sessionsRef.current,
      [next]: captureProjectedSession(
        selected,
        defaultThemeState.styles,
        snapshot.themeState.styles,
      ),
    });

    if (saved) {
      setStatus(`Editing ${next}`);
    }
  }

  function leave() {
    invalidateRequest();

    const saved = captureActive();

    const native = engine.leave(snapshotEditor(useEditorStore.getState()));

    releaseNativeStorage();

    if (native) {
      useEditorStore.setState(native);
    }

    setView("native");
    writeActiveConsumer("native");

    if (saved) setStatus("");
  }

  function changeView(next: View) {
    if (next === view) return;

    if (next === "native") {
      leave();
    } else {
      activate(consumer);
    }
  }

  useEffect(() => {
    try {
      const restored = restoreWorkspace(
        localStorage.getItem(persistentStorageKey),
        localStorage.getItem(storageKey),
      );

      sessionsRef.current = restored.sessions;

      preferencesRef.current = restored.preferences;

      for (const [key, snapshot] of Object.entries(restored.snapshots)) {
        if (snapshot) {
          engine.restore(key as Consumer, snapshot);
        }
      }

      setSessions(restored.sessions);
    } catch {
      setStatus("Local storage unavailable");
    }

    setReady(true);
  }, [engine]);

  useEffect(() => {
    if (!ready) return;

    const storedSessions = sessionsRef;
    const storedPreferences = preferencesRef;

    let timer: ReturnType<typeof setTimeout> | undefined;

    function flush(updateUi = true) {
      if (timer) {
        clearTimeout(timer);
        timer = undefined;
      }

      const key = engine.current;

      if (key === undefined) return;

      const current = useEditorStore.getState();

      engine.capture(snapshotEditor(current), false);

      const session = storedSessions.current[key] ?? createSession(key);

      const next = {
        ...storedSessions.current,
        [key]: captureProjectedSession(
          session,
          defaultThemeState.styles,
          current.themeState.styles,
        ),
      };

      storedSessions.current = next;

      if (updateUi) setSessions(next);

      try {
        writeWorkspace(engine, next, storedPreferences.current);
      } catch {
        if (updateUi) {
          setStatus("Autosave unavailable");
        }
      }
    }

    const unsubscribe = useEditorStore.subscribe((next, previous) => {
      if (engine.current === undefined) {
        return;
      }

      if (
        next.themeState === previous.themeState &&
        next.history === previous.history &&
        next.future === previous.future &&
        next.themeCheckpoint === previous.themeCheckpoint
      ) {
        return;
      }

      engine.capture(snapshotEditor(next));

      if (timer) clearTimeout(timer);

      timer = setTimeout(() => flush(), 300);
    });

    const onPageHide = () => flush(false);

    window.addEventListener("pagehide", onPageHide);

    return () => {
      unsubscribe();

      window.removeEventListener("pagehide", onPageHide);

      flush(false);

      requests.generation++;
      requests.loading = false;

      const native = engine.leave(snapshotEditor(useEditorStore.getState()));

      releaseNativeStorage();

      if (native) {
        useEditorStore.setState(native);
      }
    };
  }, [engine, ready, requests]);

  useEffect(() => {
    if (!ready || restoredActive.current) return;

    restoredActive.current = true;

    const previous = readActiveConsumer();

    if (previous !== "native") {
      activate(previous);
    }
  }, [ready]);

  const session = sessions[consumer] ?? createSession(consumer);

  const result = projectSession(
    session,
    defaultThemeState.styles,
    view === "uai"
      ? themeState.styles
      : mergeEditorStyles(session.draft, defaultThemeState.styles),
  );

  const changes = diffThemes(session.baseline, result.theme);

  function setComponentToken(
    token: (typeof componentTokenRegistry)[keyof typeof componentTokenRegistry][number]["token"],
    value: string | undefined,
  ) {
    const key = engine.current;

    if (key === undefined || requests.loading) return;

    captureActive();

    const current = getSession(key);
    const mode = useEditorStore.getState().themeState.currentMode;
    const draft = structuredClone(current.draft);

    if (value === undefined) {
      delete draft.styles[mode][token];
    } else {
      draft.styles[mode][token] = value;
    }

    try {
      const validated = validateTheme(draft);

      const saved = persist({
        ...sessionsRef.current,
        [key]: { ...current, draft: validated },
      });

      if (saved) {
        setStatus(`${token}: ${value ?? "Inherited"}`);
      }
    } catch {
      setStatus(`Invalid value for ${token}`);
    }
  }

  function saveDraft() {
    if (captureActive()) {
      setStatus("Draft saved locally");
    }
  }

  function updatePreferences(patch: Partial<SessionPreferences>) {
    const key = engine.current;

    if (key === undefined) return;

    preferencesRef.current = {
      ...preferencesRef.current,
      [key]: {
        ...(preferencesRef.current[key] ?? defaultPreferences),
        ...patch,
      },
    };

    captureActive();
  }

  function changeDensity(next: UaiDensity) {
    setDensity(next);

    updatePreferences({
      density: next,
    });
  }

  function changeViewport(next: Viewport) {
    setViewport(next);

    updatePreferences({
      viewport: next,
    });
  }


async function publishCurrent() {
    const key = engine.current;

    if (key === undefined || requests.loading) return;

    captureActive();

    const submitted = structuredClone(getSession(key));
    const request = ++requests.generation;

    requests.loading = true;
    setLoading(true);
    setStatus(`Publishing ${key}...`);

    try {
      const published = await publishSession(submitted);

      if (request !== requests.generation) return;

      if (engine.current === key) {
        captureActive();
      }

      const latest = getSession(key);

      const saved = persist({
        ...sessionsRef.current,
        [key]: {
          baseline: published,
          draft: {
            ...latest.draft,
            version: published.version,
          },
        },
      });

      if (saved) {
        setStatus(`Published ${key}@${published.version}`);
      }
    } catch (error) {
      if (request === requests.generation) {
        setStatus(
          error instanceof Error
            ? error.message
            : "Publication failed",
        );
      }
    } finally {
      if (request === requests.generation) {
        requests.loading = false;
        setLoading(false);
      }
    }
  }

  async function loadPublished() {
    const key = engine.current;

    if (key === undefined || requests.loading) {
      return;
    }

    captureActive();

    const current = getSession(key);

    if (
      diffThemes(current.baseline, current.draft).length &&
      !window.confirm("Replace the current draft with the published theme?")
    ) {
      return;
    }

    const request = ++requests.generation;

    const generation = engine.generation;

    requests.loading = true;
    setLoading(true);

    try {
      const loader = new ThemeLoader({
        baseUrl: "https://themes.migos.club",
        consumer: key,
        fallback: current.baseline,
      });

      const loaded = await loader.load();

      if (request !== requests.generation) {
        return;
      }

      if (!engine.accepts(key, generation)) {
        setStatus("Published response ignored: draft changed");

        return;
      }

      if (loaded.source !== "remote") {
        setStatus("Published theme unavailable");

        return;
      }

      const mode = useEditorStore.getState().themeState.currentMode;

      const snapshot = engine.replace(editorState(loaded.theme, mode));

      useEditorStore.setState(snapshot);

      const saved = persist({
        ...sessionsRef.current,
        [key]: {
          baseline: loaded.theme,
          draft: loaded.theme,
        },
      });

      if (saved) {
        setStatus(`Loaded ${key}@${loaded.theme.version}`);
      }
    } catch {
      if (request === requests.generation) {
        setStatus("Unable to load published theme");
      }
    } finally {
      if (request === requests.generation) {
        requests.loading = false;
        setLoading(false);
      }
    }
  }

  return {
    view,
    changeView,
    consumer,
    activate,
    ready,
    loading,
    status,
    density,
    setDensity: changeDensity,
    viewport,
    setViewport: changeViewport,
    themeState,
    session,
    result,
    changes,
    setComponentToken,
    saveDraft,
    loadPublished,
    publishCurrent,
  };
}

type SessionController = ReturnType<typeof useSessionController>;

const SessionContext = createContext<SessionController | null>(null);

export function UaiSessionProvider({ children }: { children: ReactNode }) {
  const controller = useSessionController();

  return (
    <SessionContext.Provider value={controller}>
      {children}
    </SessionContext.Provider>
  );
}

export function useUaiSession() {
  const controller = useContext(SessionContext);

  if (!controller) {
    throw new Error("UaiSessionProvider is required");
  }

  return controller;
}

export function useOptionalUaiSession() {
  return useContext(SessionContext);
}
