import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { FileEntry } from "../../types";
import { useAppStore } from "../../store/useAppStore";

interface Props {
  entry: FileEntry;
  depth?: number;
  onRefresh: () => void;
}

export function FileTreeNode({ entry, depth = 0, onRefresh }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [children, setChildren] = useState<FileEntry[]>([]);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(entry.name);
  const { openTab, tabs, setActiveTab } = useAppStore();

  async function handleClick() {
    if (entry.is_dir) {
      const nextOpen = !isOpen;
      setIsOpen(nextOpen);
      if (nextOpen) {
        try {
          const sub = await invoke<FileEntry[]>("list_dir", { path: entry.path });
          setChildren(sub);
        } catch (err) {
          console.error("Failed to list dir:", err);
        }
      }
    } else {
      const existingTab = tabs.find((t) => t.path === entry.path);
      if (existingTab) {
        setActiveTab(existingTab.id);
        return;
      }
      try {
        const content = await invoke<string>("read_file", { path: entry.path });
        openTab({
          id: crypto.randomUUID(),
          path: entry.path,
          title: entry.name,
          content,
        });
      } catch (err) {
        console.error("Failed to open file:", err);
      }
    }
  }

  async function handleRename() {
    const sep = entry.path.includes("\\") ? "\\" : "/";
    const dir = entry.path.substring(0, entry.path.lastIndexOf(sep) + 1);
    const newPath = dir + renameValue;
    try {
      await invoke("rename_entry", { oldPath: entry.path, newPath });
      setIsRenaming(false);
      onRefresh();
    } catch (err) {
      console.error("Rename failed:", err);
      setIsRenaming(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Deletar "${entry.name}"?`)) return;
    try {
      await invoke("delete_entry", { path: entry.path });
      onRefresh();
    } catch (err) {
      console.error("Delete failed:", err);
    }
  }

  const paddingLeft = depth * 12 + 4;

  return (
    <div>
      <div
        className="flex items-center gap-1 py-0.5 pr-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer group text-sm select-none"
        style={{ paddingLeft }}
        onClick={handleClick}
      >
        <span className="text-xs text-gray-400 dark:text-gray-500 w-3 shrink-0 text-center">
          {entry.is_dir ? (isOpen ? "▾" : "▸") : ""}
        </span>
        <span className="shrink-0">{entry.is_dir ? "📁" : "📄"}</span>

        {isRenaming ? (
          <input
            className="text-xs border border-blue-400 rounded px-1 flex-1 outline-none bg-white dark:bg-[#2d2d2d] dark:text-gray-300"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleRename();
              if (e.key === "Escape") {
                setIsRenaming(false);
                setRenameValue(entry.name);
              }
            }}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 truncate text-gray-800 dark:text-gray-200">{entry.name}</span>
        )}

        {!isRenaming && (
          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
            <button
              className="hover:text-blue-600 text-gray-400 text-xs px-0.5 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
              onClick={(e) => {
                e.stopPropagation();
                setIsRenaming(true);
              }}
              title="Renomear"
            >
              ✏️
            </button>
            <button
              className="hover:text-red-500 text-gray-400 text-xs px-0.5 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
              title="Deletar"
            >
              🗑️
            </button>
          </div>
        )}
      </div>

      {isOpen &&
        children.map((child) => (
          <FileTreeNode
            key={child.path}
            entry={child}
            depth={depth + 1}
            onRefresh={onRefresh}
          />
        ))}
    </div>
  );
}
