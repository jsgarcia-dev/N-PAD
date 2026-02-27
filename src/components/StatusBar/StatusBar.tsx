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
  const { tabs, activeTabId } = useAppStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const stats = useMemo(() => {
    if (!activeTab) return null;
    // Strip HTML tags for text analysis
    const text = activeTab.content
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const readingTime = Math.max(1, Math.ceil(words / 200));
    const chars = text.length;
    // Count block-level tags as line breaks
    const lines = (
      activeTab.content.match(/<\/(p|h[1-6]|li|tr|blockquote)>/gi) || []
    ).length || 1;
    const values = extractMoneyValues(text);
    const total = sumMoneyValues(values);
    return { words, readingTime, chars, lines, total, count: values.length };
  }, [activeTab?.content]);

  if (!stats) {
    return (
      <div className="no-print h-6 bg-gray-100 dark:bg-[#252525] border-t border-gray-200 dark:border-gray-700 shrink-0" />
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
      {activeTab?.isDirty && (
        <span className="ml-auto text-blue-500">● Não salvo</span>
      )}
    </div>
  );
}
