import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { useTauriInit } from "./hooks/useTauriInit";
import { useSessionPersistence } from "./hooks/useSessionPersistence";
import { useFileTree } from "./hooks/useFileTree";
import { useAppStore } from "./store/useAppStore";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { Sidebar } from "./components/Sidebar/Sidebar";
import { SplitView } from "./components/SplitView/SplitView";
import { StatusBar } from "./components/StatusBar/StatusBar";
import { SettingsPanel } from "./components/SettingsPanel/SettingsPanel";
import { TitleBar } from "./components/TitleBar/TitleBar";
import "./index.css";

function App() {
  useTauriInit();
  useSessionPersistence();
  const {
    config,
    isSidebarVisible,
    isZenMode,
    tabs,
    markDirty,
    updateTabContent,
  } = useAppStore();
  const { refresh } = useFileTree();

  // Start file watcher when workspace is set
  useEffect(() => {
    if (!config.workspace_path) return;
    invoke("start_watcher", { path: config.workspace_path }).catch((err) =>
      console.error("Watcher failed:", err)
    );
    return () => {
      invoke("stop_watcher").catch(() => {});
    };
  }, [config.workspace_path]);

  // Listen for external file changes
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    listen<string>("file-changed", (event) => {
      const changedPath = event.payload;
      const openTab = tabs.find((t) => t.path === changedPath);
      if (openTab && !openTab.isDirty) {
        invoke<string>("read_file", { path: changedPath })
          .then((content) => {
            updateTabContent(openTab.id, content);
            markDirty(openTab.id, false);
          })
          .catch(console.error);
      }
      refresh();
    }).then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
  }, [tabs]);

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Ctrl+B: toggle sidebar
      if (e.ctrlKey && !e.shiftKey && e.key === "b") {
        e.preventDefault();
        useAppStore.getState().toggleSidebar();
      }
      // Ctrl+\: split view
      if (e.ctrlKey && e.key === "\\") {
        e.preventDefault();
        useAppStore.getState().toggleSplitView();
      }
      // F11: zen mode
      if (e.key === "F11") {
        e.preventDefault();
        useAppStore.getState().toggleZenMode();
      }
      // Ctrl+W: close active tab
      if (e.ctrlKey && e.key === "w") {
        e.preventDefault();
        const aid = useAppStore.getState().activeTabId;
        if (aid) useAppStore.getState().closeTab(aid);
      }
      // Ctrl+O: open file
      if (e.ctrlKey && e.key === "o") {
        e.preventDefault();
        invoke<string | null>("open_file_dialog").then(async (path) => {
          if (!path) return;
          const state = useAppStore.getState();
          const existing = state.tabs.find((t) => t.path === path);
          if (existing) { state.setActiveTab(existing.id); return; }
          const content = await invoke<string>("read_file", { path });
          const title = path.split(/[\\/]/).pop() ?? path;
          state.openTab({ id: crypto.randomUUID(), path, title, content });
        }).catch(console.error);
      }
      // Ctrl+F: find & replace
      if (e.ctrlKey && !e.shiftKey && e.key === "f") {
        e.preventDefault();
        useAppStore.getState().toggleSearch();
      }
      // Ctrl+Shift+F: global search in all files
      if (e.ctrlKey && e.shiftKey && e.key === "F") {
        e.preventDefault();
        useAppStore.getState().toggleGlobalSearch();
      }
      // Ctrl+P: export PDF
      if (e.ctrlKey && e.key === "p") {
        e.preventDefault();
        const activeTabId = useAppStore.getState().activeTabId;
        if (activeTabId) window.print();  // only print when a tab is open
      }
      // Helper to open Save As dialog and persist
      async function saveAs(tabId: string, defaultName: string) {
        const workspacePath = useAppStore.getState().config.workspace_path ?? undefined;
        const path = await invoke<string | null>("save_file_dialog", { defaultName, defaultDir: workspacePath });
        if (!path) return;
        const finalPath = path.endsWith(".md") ? path : `${path}.md`;
        const current = useAppStore.getState().tabs.find((t) => t.id === tabId);
        if (!current) return;
        await invoke("write_file", { path: finalPath, content: current.content });
        useAppStore.getState().updateTabPath(tabId, finalPath);
        useAppStore.getState().markDirty(tabId, false);
      }

      // Ctrl+S: save (opens Save As for untitled tabs with empty path)
      if (e.ctrlKey && !e.shiftKey && e.key === "s") {
        e.preventDefault();
        const state = useAppStore.getState();
        const tab = state.tabs.find((t) => t.id === state.activeTabId);
        if (!tab) return;
        if (!tab.path) {
          saveAs(tab.id, tab.title).catch(console.error);
        } else {
          invoke("write_file", { path: tab.path, content: tab.content })
            .then(() => state.markDirty(tab.id, false))
            .catch(console.error);
        }
      }

      // Ctrl+Shift+S: save as
      if (e.ctrlKey && e.shiftKey && e.key === "S") {
        e.preventDefault();
        const state = useAppStore.getState();
        const tab = state.tabs.find((t) => t.id === state.activeTabId);
        if (!tab) return;
        saveAs(tab.id, tab.title).catch(console.error);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!config.workspace_path) return <WelcomeScreen />;

  if (isZenMode) {
    return (
      <div className="flex flex-col h-screen bg-white dark:bg-[#1e1e1e] overflow-hidden">
        <TitleBar />
        <div className="flex-1 overflow-hidden max-w-3xl mx-auto w-full">
          <SplitView />
        </div>
        <div className="no-print text-center text-xs text-gray-400 dark:text-gray-500 py-1 shrink-0">
          Pressione F11 para sair do Zen Mode
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-[#1e1e1e] text-gray-900 dark:text-gray-100 overflow-hidden">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        {isSidebarVisible ? (
          <div
            className="no-print shrink-0 overflow-hidden"
            style={{ width: "var(--sidebar-width)" }}
          >
            <Sidebar />
          </div>
        ) : (
          <button
            className="no-print shrink-0 w-5 flex items-center justify-center text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            onClick={() => useAppStore.getState().toggleSidebar()}
            title="Mostrar painel (Ctrl+B)"
          >
            ›
          </button>
        )}
        <SplitView />
      </div>
      <StatusBar />
      <SettingsPanel />
    </div>
  );
}

export default App;
