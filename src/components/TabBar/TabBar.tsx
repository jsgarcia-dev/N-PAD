import { useAppStore } from "../../store/useAppStore";

export function TabBar() {
  const { tabs, activeTabId, setActiveTab, closeTab } = useAppStore();

  if (tabs.length === 0) return null;

  return (
    <div className="flex items-end bg-gray-100 border-b border-gray-200 overflow-x-auto shrink-0 min-h-[36px]">
      {tabs.map((tab) => {
        const isActive = activeTabId === tab.id;
        return (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={[
              "flex items-center gap-1.5 px-3 py-1.5 text-sm cursor-pointer border-r border-gray-200",
              "min-w-[100px] max-w-[180px] shrink-0 group relative",
              isActive
                ? "bg-white border-t-2 border-t-blue-500 text-gray-900 font-medium"
                : "text-gray-500 hover:bg-gray-200 border-t-2 border-t-transparent",
            ].join(" ")}
          >
            <span className="truncate flex-1 text-xs">{tab.title}</span>
            {tab.isDirty && (
              <span className="text-blue-500 text-xs shrink-0">●</span>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className={[
                "shrink-0 w-4 h-4 flex items-center justify-center rounded text-xs",
                "text-gray-400 hover:text-gray-700 hover:bg-gray-300",
                tab.isDirty ? "opacity-100" : "opacity-0 group-hover:opacity-100",
              ].join(" ")}
              title="Fechar (Ctrl+W)"
            >
              ×
            </button>
          </div>
        );
      })}
      <div className="flex-1" />
    </div>
  );
}
