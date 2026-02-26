import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/useAppStore";

export function useAutoSave(tabId: string, content: string) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { tabs, markDirty } = useAppStore();

  useEffect(() => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab?.isDirty) return;

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        await invoke("write_file", { path: tab.path, content });
        markDirty(tabId, false);
      } catch (err) {
        console.error("Auto-save failed:", err);
      }
    }, 2000);

    return () => clearTimeout(timerRef.current);
  }, [content, tabId]);
}
