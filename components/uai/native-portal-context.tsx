"use client";

import { useState, createContext, useContext, type ReactNode } from "react";

const NativePortalContext = createContext<HTMLElement | undefined>(undefined);

export function NativePortalProvider({
  container,
  children,
}: {
  container: HTMLElement | undefined;
  children: ReactNode;
}) {
  return (
    <NativePortalContext.Provider value={container}>
      {children}
    </NativePortalContext.Provider>
  );
}

export function useNativePortalContainer() {
  return useContext(NativePortalContext);
}

export function NativePortalScope({ children }: { children: ReactNode }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  return (
    <NativePortalProvider container={container ?? undefined}>
      {children}
      <div ref={setContainer} data-native-portal-root="" />
    </NativePortalProvider>
  );
}
