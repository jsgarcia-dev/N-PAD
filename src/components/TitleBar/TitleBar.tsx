import { getCurrentWindow } from "@tauri-apps/api/window";

const win = getCurrentWindow();

export function TitleBar() {
  return (
    <div
      className="no-print h-8 shrink-0 flex items-center bg-gray-100 dark:bg-[#1e1e1e] border-b border-gray-200 dark:border-gray-800 select-none"
    >
      {/* Drag region — programmatic drag is more reliable than data-tauri-drag-region on Windows */}
      <div
        className="flex-1 h-full cursor-grab active:cursor-grabbing"
        onMouseDown={(e) => {
          if (e.button === 0) win.startDragging().catch(() => {});
        }}
      />

      {/* Window controls */}
      <div className="flex h-full">
        <button
          onClick={() => win.minimize()}
          className="w-12 h-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm"
          title="Minimizar"
        >
          ─
        </button>
        <button
          onClick={() => win.toggleMaximize()}
          className="w-12 h-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-sm"
          title="Maximizar"
        >
          □
        </button>
        <button
          onClick={() => win.close()}
          className="w-12 h-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-red-500 hover:text-white transition-colors text-sm"
          title="Fechar"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
