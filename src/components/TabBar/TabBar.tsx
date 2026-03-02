import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Tab } from "../../types";
import { useAppStore } from "../../store/useAppStore";

interface SortableTabProps {
  tab: Tab;
  isActive: boolean;
  onActivate: () => void;
  onClose: () => void;
}

function SortableTab({ tab, isActive, onActivate, onClose }: SortableTabProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tab.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onActivate}
      className={[
        "flex items-center gap-1.5 px-3 py-1.5 text-sm cursor-pointer border-r border-gray-200 dark:border-gray-700",
        "min-w-[100px] max-w-[180px] shrink-0 group relative",
        isActive
          ? "bg-white dark:bg-[#1e1e1e] border-t-2 border-t-blue-500 text-gray-900 dark:text-gray-100 font-medium"
          : "text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 border-t-2 border-t-transparent",
      ].join(" ")}
    >
      <span className="truncate flex-1 text-xs">{tab.title}</span>
      {tab.isDirty && (
        <span className="text-blue-500 text-xs shrink-0">●</span>
      )}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        className={[
          "shrink-0 w-4 h-4 flex items-center justify-center rounded text-xs",
          "text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600",
          tab.isDirty ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        ].join(" ")}
        title="Fechar (Ctrl+W)"
      >
        ×
      </button>
    </div>
  );
}

export function TabBar() {
  const { tabs, activeTabId, setActiveTab, closeTab, reorderTabs, openBlankTab } =
    useAppStore();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = tabs.findIndex((t) => t.id === active.id);
    const newIndex = tabs.findIndex((t) => t.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderTabs(oldIndex, newIndex);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={tabs.map((t) => t.id)}
        strategy={horizontalListSortingStrategy}
      >
        <div className="flex items-end bg-gray-100 dark:bg-[#2d2d2d] border-b border-gray-200 dark:border-gray-700 overflow-x-auto shrink-0 min-h-[36px]">
          {tabs.map((tab) => (
            <SortableTab
              key={tab.id}
              tab={tab}
              isActive={tab.id === activeTabId}
              onActivate={() => setActiveTab(tab.id)}
              onClose={() => closeTab(tab.id)}
            />
          ))}
          <button
            onClick={() => openBlankTab()}
            title="Nova aba em branco"
            className="px-3 py-1.5 text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 text-base shrink-0 border-r border-gray-200 dark:border-gray-700"
          >
            +
          </button>
          <div className="flex-1" />
        </div>
      </SortableContext>
    </DndContext>
  );
}
