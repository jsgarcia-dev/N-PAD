import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/useAppStore";

export function useAutoSave(tabId: string, content: string) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { tabs, markDirty, config } = useAppStore();

  useEffect(() => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab?.isDirty || !tab.path) return;
    if (!(config.auto_save ?? true)) return;

    const intervalMs = (config.auto_save_interval ?? 30) * 1000;

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        await invoke("write_file", { path: tab.path, content });
        markDirty(tabId, false);
      } catch (err) {
        console.error("Auto-save failed:", err);
      }
    }, intervalMs);

    return () => clearTimeout(timerRef.current);
  }, [content, tabId, config.auto_save, config.auto_save_interval]);
}
