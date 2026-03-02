import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../../store/useAppStore";
import { useFileTree } from "../../hooks/useFileTree";
import { FileTreeNode } from "./FileTreeNode";
import { GlobalSearch } from "./GlobalSearch";

export function Sidebar() {
  const { fileTree, config, isGlobalSearchOpen, toggleGlobalSearch, toggleSidebar } =
    useAppStore();
  const { refresh } = useFileTree();
  const [newItemName, setNewItemName] = useState("");
  const [isCreating, setIsCreating] = useState<"file" | "folder" | null>(null);

  async function openLocalFile() {
    const path = await invoke<string | null>("open_file_dialog").catch(() => null);
    if (!path) return;
    const state = useAppStore.getState();
    const existing = state.tabs.find((t) => t.path === path);
    if (existing) { state.setActiveTab(existing.id); return; }
    const content = await invoke<string>("read_file", { path }).catch(() => "");
    const title = path.split(/[\\/]/).pop() ?? path;
    state.openTab({ id: crypto.randomUUID(), path, title, content });
  }

  useEffect(() => {
    refresh();
  }, [config.workspace_path]);

  async function handleCreate() {
    if (!newItemName.trim() || !config.workspace_path) return;
    const sep = config.workspace_path.includes("\\") ? "\\" : "/";

    if (isCreating === "file") {
      // Open blank tab — file is only saved to disk when the user presses Ctrl+S
      const rawName = newItemName.endsWith(".md") ? newItemName.slice(0, -3) : newItemName;
      useAppStore.getState().openBlankTab(rawName);
    } else {
      try {
        await invoke("create_dir_cmd", {
          path: `${config.workspace_path}${sep}${newItemName}`,
        });
        refresh();
      } catch (err) {
        console.error("Create folder failed:", err);
      }
    }

    setNewItemName("");
    setIsCreating(null);
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-[#252525] select-none overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 dark:border-gray-700 shrink-0">
        <span className="font-semibold text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          {isGlobalSearchOpen ? "Buscar" : "Notas"}
        </span>
        <div className="flex gap-1">
          <button
            className={`text-xs px-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 ${isGlobalSearchOpen ? "text-blue-600" : "text-gray-400 hover:text-blue-600"}`}
            onClick={toggleGlobalSearch}
            title="Buscar em todos os arquivos (Ctrl+Shift+F)"
          >
            🔍
          </button>
          <button
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-sm px-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
            onClick={toggleSidebar}
            title="Ocultar painel (Ctrl+B)"
          >
            ‹
          </button>
          {!isGlobalSearchOpen && (
            <>
              <button
                className="text-gray-400 hover:text-blue-600 text-base leading-none px-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => setIsCreating("file")}
                title="Nova nota"
              >
                +
              </button>
              <button
                className="text-gray-400 hover:text-blue-600 text-xs px-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => setIsCreating("folder")}
                title="Nova pasta"
              >
                📁+
              </button>
              <button
                className="text-gray-400 hover:text-blue-600 text-xs px-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={openLocalFile}
                title="Abrir arquivo do computador (Ctrl+O)"
              >
                📂
              </button>
            </>
          )}
        </div>
      </div>

      {/* New item input (only when not in global search mode) */}
      {!isGlobalSearchOpen && isCreating && (
        <div className="px-2 py-1.5 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <input
            className="w-full text-xs border border-blue-400 rounded px-2 py-1 outline-none bg-white dark:bg-[#2d2d2d] dark:text-gray-300"
            placeholder={isCreating === "file" ? "nome-nota.md" : "nome-pasta"}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreate();
              if (e.key === "Escape") {
                setIsCreating(null);
                setNewItemName("");
              }
            }}
            autoFocus
          />
        </div>
      )}

      {/* Global search or file tree */}
      {isGlobalSearchOpen ? (
        <GlobalSearch />
      ) : (
        <div className="flex-1 overflow-y-auto py-1">
          {fileTree.length === 0 ? (
            <div className="px-3 py-4 text-xs text-gray-400 dark:text-gray-500 text-center">
              Nenhuma nota encontrada.
              <br />
              Clique em + para criar.
            </div>
          ) : (
            fileTree.map((entry) => (
              <FileTreeNode
                key={entry.path}
                entry={entry}
                onRefresh={refresh}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
