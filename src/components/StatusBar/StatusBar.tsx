import { useMemo } from "react";
import { useAppStore } from "../../store/useAppStore";
import {
  extractMoneyValues,
  sumMoneyValues,
} from "../../editor/extensions/MoneyExtension";

function formatBRL(n: number): string {
  return `R$ ${n
    .toFixed(2)
    .replace(".", ",")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function StatusBar() {
  const { tabs, activeTabId, config, toggleTheme, toggleSettings } = useAppStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const stats = useMemo(() => {
    if (!activeTab) return null;
    // Strip HTML tags for text analysis
    const text = activeTab.content
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const readingTime = Math.max(1, Math.ceil(words / (config.reading_wpm ?? 200)));
    const chars = text.length;
    // Count block-level tags as line breaks
    const lines = (
      activeTab.content.match(/<\/(p|h[1-6]|li|tr|blockquote)>/gi) || []
    ).length || 1;
    const values = extractMoneyValues(text);
    const total = sumMoneyValues(values);
    return { words, readingTime, chars, lines, total, count: values.length };
  }, [activeTab?.content, config.reading_wpm]);

  if (!stats) {
    return (
      <div className="no-print h-6 bg-gray-100 dark:bg-[#252525] border-t border-gray-200 dark:border-gray-700 flex items-center justify-end px-3 shrink-0">
        <button
          onClick={toggleSettings}
          title="Configurações"
          className="px-1.5 py-0.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
        >
          ⚙
        </button>
        <button
          onClick={toggleTheme}
          title="Alternar tema"
          className="ml-2 px-1.5 py-0.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
        >
          {config.theme === "dark" ? "☀" : "🌙"}
        </button>
      </div>
    );
  }

  return (
    <div className="no-print h-6 bg-gray-100 dark:bg-[#252525] border-t border-gray-200 dark:border-gray-700 flex items-center px-3 gap-4 text-xs text-gray-500 dark:text-gray-400 select-none shrink-0">
      <span>{stats.words} palavras · ~{stats.readingTime} min</span>
      <span>{stats.chars} chars</span>
      <span>{stats.lines} linhas</span>
      {stats.count > 0 && (
        <>
          <span className="text-gray-300 dark:text-gray-600">|</span>
          <span className="text-green-600 font-medium">
            Σ {formatBRL(stats.total)}
          </span>
          <span className="text-green-400 text-xs">
            ({stats.count} valor{stats.count !== 1 ? "es" : ""})
          </span>
        </>
      )}
      <div className="ml-auto flex items-center gap-2">
        {activeTab?.isDirty && (
          <span className="text-blue-500">● Não salvo</span>
        )}
        <button
          onClick={toggleSettings}
          title="Configurações"
          className="px-1.5 py-0.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
        >
          ⚙
        </button>
        <button
          onClick={toggleTheme}
          title="Alternar tema"
          className="ml-2 px-1.5 py-0.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
        >
          {config.theme === "dark" ? "☀" : "🌙"}
        </button>
      </div>
    </div>
  );
}
