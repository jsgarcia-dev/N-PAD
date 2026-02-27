import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/useAppStore";

interface SessionData {
  tabs: { id: string; path: string; title: string; content: string; isDirty: boolean }[];
  activeTabId: string | null;
}

function getSession(): SessionData {
  const state = useAppStore.getState();
  return {
    tabs: state.tabs.map((t) => ({
      id: t.id,
      path: t.path,
      title: t.title,
      content: t.content,
      isDirty: t.isDirty,
    })),
    activeTabId: state.activeTabId,
  };
}

function persist() {
  const data = JSON.stringify(getSession());
  invoke("save_session", { data }).catch((err) =>
    console.error("Session save failed:", err)
  );
}

export function useSessionPersistence() {
  const tabs = useAppStore((s) => s.tabs);
  const activeTabId = useAppStore((s) => s.activeTabId);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Debounced save on any tab change
  useEffect(() => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(persist, 500);
    return () => clearTimeout(timerRef.current);
  }, [tabs, activeTabId]);

  // Immediate save on window close
  useEffect(() => {
    window.addEventListener("beforeunload", persist);
    return () => window.removeEventListener("beforeunload", persist);
  }, []);
}
