import { useAppStore } from "../../store/useAppStore";
import { EditorPane } from "../EditorPane/EditorPane";
import { TabBar } from "../TabBar/TabBar";

export function SplitView() {
  const { activeTabId, splitTabId, isSplitView, tabs } = useAppStore();

  const hasActiveTab = activeTabId && tabs.some((t) => t.id === activeTabId);
  const hasSplitTab =
    isSplitView && splitTabId && tabs.some((t) => t.id === splitTabId);

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="no-print">
        <TabBar />
      </div>
      <div className="flex flex-1 overflow-hidden">
        {/* Primary editor pane */}
        <div
          className={[
            "flex flex-col overflow-hidden",
            hasSplitTab ? "w-1/2 border-r border-gray-200 dark:border-gray-700" : "flex-1",
          ].join(" ")}
        >
          {hasActiveTab ? (
            <EditorPane key={activeTabId} tabId={activeTabId} />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 gap-3">
              <span className="text-4xl">📝</span>
              <p className="text-sm">Abra uma nota na sidebar</p>
              <p className="text-xs text-gray-300 dark:text-gray-600">
                ou crie uma nova com o botão +
              </p>
            </div>
          )}
        </div>

        {/* Split pane */}
        {hasSplitTab && (
          <div className="flex flex-col w-1/2 overflow-hidden">
            <EditorPane key={splitTabId} tabId={splitTabId} />
          </div>
        )}
      </div>
    </div>
  );
}
