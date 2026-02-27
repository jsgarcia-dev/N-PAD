import { useState, useEffect, useRef } from "react";
import { Editor } from "@tiptap/react";
import { useAppStore } from "../../store/useAppStore";
import { getSearchStorage } from "../../editor/extensions/SearchAndReplaceExtension";

interface Props {
  editor: Editor | null;
}

export function SearchBar({ editor }: Props) {
  const closeSearch = useAppStore((s) => s.closeSearch);
  const [query, setQuery] = useState("");
  const [replace, setReplace] = useState("");
  const [showReplace, setShowReplace] = useState(false);
  const [, forceUpdate] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    editor?.commands.setSearchTerm(query);
  }, [query, editor]);

  // Subscribe to editor updates to refresh match counter when document changes
  useEffect(() => {
    if (!editor) return;
    const handleUpdate = () => forceUpdate((n) => n + 1);
    editor.on("update", handleUpdate);
    return () => {
      editor.off("update", handleUpdate);
    };
  }, [editor]);

  function handleClose() {
    editor?.commands.setSearchTerm("");
    closeSearch();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") handleClose();
    if (e.key === "Enter") {
      e.shiftKey
        ? editor?.commands.previousSearchResult()
        : editor?.commands.nextSearchResult();
      forceUpdate((n) => n + 1);
    }
  }

  const storage = editor ? getSearchStorage(editor) : undefined;
  const results = storage?.results ?? [];
  const resultIndex = storage?.resultIndex ?? 0;
  const resultCount = results.length;

  return (
    <div
      className="absolute top-0 right-0 z-50 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 shadow-lg rounded-bl-lg p-2 flex flex-col gap-1 min-w-64"
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-center gap-1">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar..."
          className="flex-1 text-sm border border-gray-200 dark:border-gray-600 rounded px-2 py-1 outline-none focus:border-blue-400 bg-white dark:bg-[#2d2d2d] text-gray-900 dark:text-gray-100"
        />
        <span className="text-xs text-gray-400 dark:text-gray-500 min-w-12 text-center">
          {resultCount > 0 ? `${resultIndex + 1}/${resultCount}` : query ? "0/0" : ""}
        </span>
        <button
          onClick={() => { editor?.commands.previousSearchResult(); forceUpdate((n) => n + 1); }}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-300"
          title="Anterior (Shift+Enter)"
        >&#8593;</button>
        <button
          onClick={() => { editor?.commands.nextSearchResult(); forceUpdate((n) => n + 1); }}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-300"
          title="Próximo (Enter)"
        >&#8595;</button>
        <button
          onClick={() => setShowReplace(!showReplace)}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-300 text-sm"
          title="Substituir"
        >&#177;</button>
        <button
          onClick={handleClose}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-300"
          title="Fechar (Esc)"
        >&#x2715;</button>
      </div>
      {showReplace && (
        <div className="flex items-center gap-1">
          <input
            value={replace}
            onChange={(e) => setReplace(e.target.value)}
            placeholder="Substituir..."
            className="flex-1 text-sm border border-gray-200 dark:border-gray-600 rounded px-2 py-1 outline-none focus:border-blue-400 bg-white dark:bg-[#2d2d2d] text-gray-900 dark:text-gray-100"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                editor?.commands.setReplaceTerm(replace);
                editor?.commands.replace();
                forceUpdate((n) => n + 1);
              }
            }}
          />
          <button
            onClick={() => {
              editor?.commands.setReplaceTerm(replace);
              editor?.commands.replace();
              forceUpdate((n) => n + 1);
            }}
            className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
          >Substituir</button>
          <button
            onClick={() => {
              editor?.commands.setReplaceTerm(replace);
              editor?.commands.replaceAll();
              forceUpdate((n) => n + 1);
            }}
            className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
          >Todos</button>
        </div>
      )}
    </div>
  );
}
