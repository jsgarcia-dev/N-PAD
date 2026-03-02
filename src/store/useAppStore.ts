import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { Tab, FileEntry, AppConfig, SearchMatch } from "../types";
import { applyCssVars } from "../utils/cssVars";

interface AppStore {
  // Config
  config: AppConfig;
  setConfig: (config: AppConfig) => void;
  setWorkspacePath: (path: string) => void;
  toggleTheme: () => void;
  updateConfig: (partial: Partial<AppConfig>) => void;
  isSettingsOpen: boolean;
  toggleSettings: () => void;

  // File tree
  fileTree: FileEntry[];
  setFileTree: (tree: FileEntry[]) => void;

  // Tabs
  tabs: Tab[];
  activeTabId: string | null;
  splitTabId: string | null;
  isSplitView: boolean;

  openTab: (tab: Omit<Tab, "isDirty">) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  setSplitTab: (id: string | null) => void;
  toggleSplitView: () => void;
  markDirty: (id: string, dirty: boolean) => void;
  updateTabContent: (id: string, content: string) => void;
  updateTabPath: (id: string, newPath: string) => void;
  reorderTabs: (fromIndex: number, toIndex: number) => void;
  openBlankTab: (title?: string) => void;

  // UI state
  isSidebarVisible: boolean;
  isZenMode: boolean;
  isSearchOpen: boolean;
  toggleSidebar: () => void;
  toggleZenMode: () => void;
  toggleSearch: () => void;
  closeSearch: () => void;

  // Global search
  isGlobalSearchOpen: boolean;
  globalSearchResults: SearchMatch[];
  globalSearchQuery: string;
  toggleGlobalSearch: () => void;
  setGlobalSearchResults: (results: SearchMatch[], query: string) => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  config: {
    workspace_path: null,
    theme: "light",
    editor_padding: 24,
    editor_max_width: 0,
    line_spacing: "normal",
    editor_font_family: "",
    editor_font_size: 16,
    spell_check: true,
    auto_save: true,
    auto_save_interval: 30,
    reading_wpm: 200,
  },
  setConfig: (config) => set({ config }),
  setWorkspacePath: (path) =>
    set((s) => ({ config: { ...s.config, workspace_path: path } })),
  toggleTheme: () => {
    const current = get().config.theme ?? "light";
    const next = (current === "dark" ? "light" : "dark") as "light" | "dark";
    const newConfig = { ...get().config, theme: next };
    set({ config: newConfig });
    document.documentElement.classList.toggle("dark", next === "dark");
    invoke("set_theme", { theme: next }).catch(console.error);
  },

  updateConfig: (partial) => {
    const next = { ...get().config, ...partial };
    if (partial.theme !== undefined) {
      document.documentElement.classList.toggle("dark", partial.theme === "dark");
    }
    applyCssVars(next);
    invoke("set_config", { config: next }).catch(console.error);
    set({ config: next });
  },

  isSettingsOpen: false,
  toggleSettings: () => set((s) => ({ isSettingsOpen: !s.isSettingsOpen })),

  fileTree: [],
  setFileTree: (fileTree) => set({ fileTree }),

  tabs: [],
  activeTabId: null,
  splitTabId: null,
  isSplitView: false,

  openTab: (tab) =>
    set((s) => {
      const existing = s.tabs.find((t) => t.path === tab.path);
      if (existing) return { activeTabId: existing.id };
      const newTab: Tab = { ...tab, isDirty: false };
      return { tabs: [...s.tabs, newTab], activeTabId: newTab.id };
    }),

  closeTab: (id) =>
    set((s) => {
      const newTabs = s.tabs.filter((t) => t.id !== id);
      const newActive =
        s.activeTabId === id
          ? newTabs[newTabs.length - 1]?.id ?? null
          : s.activeTabId;
      const newSplit = s.splitTabId === id ? null : s.splitTabId;
      return {
        tabs: newTabs,
        activeTabId: newActive,
        splitTabId: newSplit,
        isSplitView: newSplit ? s.isSplitView : false,
      };
    }),

  setActiveTab: (id) => set({ activeTabId: id }),
  setSplitTab: (id) => set({ splitTabId: id, isSplitView: !!id }),
  toggleSplitView: () =>
    set((s) => ({ isSplitView: !s.isSplitView, splitTabId: null })),

  markDirty: (id, dirty) =>
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, isDirty: dirty } : t)),
    })),

  updateTabContent: (id, content) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id ? { ...t, content, isDirty: true } : t
      ),
    })),

  updateTabPath: (id, newPath) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id
          ? {
              ...t,
              path: newPath,
              title: newPath.split(/[\\/]/).pop() ?? newPath,
            }
          : t
      ),
    })),

  reorderTabs: (from, to) =>
    set((s) => {
      const tabs = [...s.tabs];
      const [moved] = tabs.splice(from, 1);
      tabs.splice(to, 0, moved);
      return { tabs };
    }),

  openBlankTab: (title?: string) =>
    set((s) => {
      const id = crypto.randomUUID();
      const newTab: Tab = {
        id,
        path: "",
        title: title ?? "Sem título",
        content: "",
        isDirty: false,
      };
      return { tabs: [...s.tabs, newTab], activeTabId: id };
    }),

  isSidebarVisible: true,
  isZenMode: false,
  isSearchOpen: false,
  toggleSidebar: () => set((s) => ({ isSidebarVisible: !s.isSidebarVisible })),
  toggleZenMode: () => set((s) => ({ isZenMode: !s.isZenMode })),
  toggleSearch: () => set((s) => ({ isSearchOpen: !s.isSearchOpen })),
  closeSearch: () => set({ isSearchOpen: false }),

  isGlobalSearchOpen: false,
  globalSearchResults: [],
  globalSearchQuery: "",
  toggleGlobalSearch: () =>
    set((s) => ({ isGlobalSearchOpen: !s.isGlobalSearchOpen })),
  setGlobalSearchResults: (results, query) =>
    set({ globalSearchResults: results, globalSearchQuery: query }),
}));
