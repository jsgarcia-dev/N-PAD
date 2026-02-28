import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { AppConfig } from "../types";
import { applyCssVars } from "../utils/cssVars";
import { useAppStore } from "../store/useAppStore";

interface SessionTab {
  id: string;
  path: string;
  title: string;
  content: string;
  isDirty: boolean;
}

interface SessionData {
  tabs: SessionTab[];
  activeTabId: string | null;
}

async function restoreSession() {
  const raw = await invoke<string | null>("load_session").catch(() => null);
  if (!raw) return;

  let session: SessionData;
  try {
    session = JSON.parse(raw) as SessionData;
  } catch {
    return;
  }

  if (!Array.isArray(session.tabs) || session.tabs.length === 0) return;

  const store = useAppStore.getState();

  for (const tab of session.tabs) {
    // For clean tabs, re-read from disk to get latest content.
    // For dirty tabs (unsaved changes), use the content saved in session.
    let content = tab.content;
    if (!tab.isDirty) {
      try {
        content = await invoke<string>("read_file", { path: tab.path });
      } catch {
        // File might have been deleted; fall back to session content
      }
    }
    store.openTab({ id: tab.id, path: tab.path, title: tab.title, content });
    if (tab.isDirty) {
      store.markDirty(tab.id, true);
    }
  }

  if (session.activeTabId) {
    const exists = useAppStore.getState().tabs.find((t) => t.id === session.activeTabId);
    if (exists) store.setActiveTab(session.activeTabId);
  }
}

export function useTauriInit() {
  const { setConfig } = useAppStore();

  useEffect(() => {
    invoke<AppConfig>("get_config")
      .then((config) => {
        setConfig(config);
        document.documentElement.classList.toggle("dark", config.theme === "dark");
        applyCssVars(config);
        // Only restore session if a workspace is already configured
        if (config.workspace_path) {
          restoreSession().catch((err) =>
            console.error("Session restore failed:", err)
          );
        }
      })
      .catch((err) => console.error("Failed to load config:", err));
  }, []);
}
