import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Editor } from "@tiptap/react";
import { HIGHLIGHT_COLORS } from "../../editor/extensions/HighlightColorExtension";

interface Props {
  editor: Editor | null;
}

export function ColorPickerDropdown({ editor }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Element;
      if (btnRef.current?.contains(t)) return;
      if (t.closest?.(".ft-popup")) return;
      setIsOpen(false);
    }
    document.addEventListener("mousedown", onDown, true);
    return () => document.removeEventListener("mousedown", onDown, true);
  }, [isOpen]);

  function applyColor(color: string | null) {
    if (!editor) return;
    if (color === null) {
      editor.chain().focus().unsetHighlight().run();
    } else {
      editor.chain().focus().setHighlight({ color }).run();
    }
    setIsOpen(false);
  }

  const rect = isOpen && btnRef.current ? btnRef.current.getBoundingClientRect() : null;

  return (
    <div className="relative">
      <button
        ref={btnRef}
        className="px-2 py-1 text-sm rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
        onMouseDown={(e) => { e.preventDefault(); setIsOpen((o) => !o); }}
        title="Cor de destaque (selecione texto primeiro)"
        disabled={!editor}
      >
        🎨
      </button>
      {rect && createPortal(
        <div
          className="ft-popup fixed p-2 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded shadow-lg"
          style={{ bottom: window.innerHeight - rect.top + 4, left: rect.left, zIndex: 10001, width: 196 }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-gray-400 dark:text-gray-500">Cor de fundo</p>
            <button
              onMouseDown={(e) => { e.preventDefault(); applyColor(null); }}
              className="text-xs text-gray-400 hover:text-red-500 px-1.5 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              title="Remover destaque"
            >
              ✕ Remover
            </button>
          </div>
          <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(6, 1fr)" }}>
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.value}
                onMouseDown={(e) => { e.preventDefault(); applyColor(c.value); }}
                className="w-6 h-6 rounded border border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform hover:border-gray-500"
                style={{ background: c.value }}
                title={c.label}
              />
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
