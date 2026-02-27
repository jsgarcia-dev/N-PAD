import { useState, useRef, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../../store/useAppStore";
import type { SearchMatch } from "../../types";

export function GlobalSearch() {
  const { globalSearchResults, globalSearchQuery, setGlobalSearchResults } =
    useAppStore();
  const openTab = useAppStore((s) => s.openTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const tabs = useAppStore((s) => s.tabs);
  const workspacePath = useAppStore((s) => s.config.workspace_path);
  const [query, setQuery] = useState(globalSearchQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleSearch(q: string) {
    setQuery(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!q.trim()) {
      setGlobalSearchResults([], "");
      return;
    }
    debounceRef.current = setTimeout(async () => {
      if (!workspacePath) return;
      setError(null);
      setLoading(true);
      try {
        const results = await invoke<SearchMatch[]>("search_in_files", {
          query: q,
          workspacePath,
        });
        setGlobalSearchResults(results, q);
      } catch (e) {
        console.error("Search error:", e);
        setError("Erro ao buscar. Verifique o workspace.");
        setGlobalSearchResults([], "");
      } finally {
        setLoading(false);
      }
    }, 300);
  }

  async function handleOpenFile(path: string) {
    const existing = tabs.find((t) => t.path === path);
    if (existing) {
      setActiveTab(existing.id);
      return;
    }
    try {
      const content = await invoke<string>("read_file", { path });
      const title = path.split(/[\\/]/).pop() ?? path;
      openTab({ id: crypto.randomUUID(), path, title, content });
    } catch (e) {
      console.error("Failed to open file:", e);
    }
  }

  // Group results by file
  const grouped = globalSearchResults.reduce<Record<string, SearchMatch[]>>(
    (acc, r) => {
      if (!acc[r.path]) acc[r.path] = [];
      acc[r.path].push(r);
      return acc;
    },
    {}
  );

  return (
    <div className="flex flex-col h-full">
      <div className="p-2">
        <input
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Buscar em todos os arquivos..."
          className="w-full text-sm border border-gray-200 dark:border-gray-600 rounded px-2 py-1 outline-none focus:border-blue-400 bg-white dark:bg-[#2d2d2d] text-gray-900 dark:text-gray-100"
          autoFocus
        />
      </div>
      <div className="flex-1 overflow-y-auto text-sm">
        {loading && (
          <div className="px-3 py-2 text-gray-400 dark:text-gray-500 text-xs">Buscando...</div>
        )}
        {error && (
          <div className="px-3 py-2 text-red-500 text-xs">{error}</div>
        )}
        {!loading && !error && query && globalSearchResults.length === 0 && (
          <div className="px-3 py-2 text-gray-400 dark:text-gray-500 text-xs">
            Nenhum resultado encontrado.
          </div>
        )}
        {!loading &&
          Object.entries(grouped).map(([filePath, matches]) => (
            <div key={filePath}>
              <div
                className="px-3 py-1 text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-[#2d2d2d] truncate"
                title={filePath}
              >
                {matches[0].file_name}
              </div>
              {matches.map((match, i) => (
                <div
                  key={i}
                  onClick={() => handleOpenFile(match.path)}
                  className="px-4 py-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer"
                >
                  <span className="text-xs text-gray-400 dark:text-gray-500 mr-2">
                    {match.line_number}
                  </span>
                  <span className="text-gray-700 dark:text-gray-300 text-xs">
                    {match.line_content}
                  </span>
                </div>
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
