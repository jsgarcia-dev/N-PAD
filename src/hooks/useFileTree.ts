import { useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { FileEntry } from "../types";
import { useAppStore } from "../store/useAppStore";

export function useFileTree() {
  const { config, setFileTree } = useAppStore();

  const refresh = useCallback(async () => {
    if (!config.workspace_path) return;
    try {
      const entries = await invoke<FileEntry[]>("list_dir", {
        path: config.workspace_path,
      });
      setFileTree(entries.filter((e) => !e.name.endsWith(".bak")));
    } catch (err) {
      console.error("Failed to list workspace:", err);
    }
  }, [config.workspace_path]);

  return { refresh };
}
