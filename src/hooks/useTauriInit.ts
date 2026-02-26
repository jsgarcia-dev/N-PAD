import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { AppConfig } from "../types";
import { useAppStore } from "../store/useAppStore";

export function useTauriInit() {
  const { setConfig } = useAppStore();

  useEffect(() => {
    invoke<AppConfig>("get_config")
      .then((config) => setConfig(config))
      .catch((err) => console.error("Failed to load config:", err));
  }, []);
}
