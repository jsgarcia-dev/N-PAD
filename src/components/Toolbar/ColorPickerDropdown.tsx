import { useEffect, useRef, useState } from "react";
import { Editor } from "@tiptap/react";
import { HIGHLIGHT_COLORS } from "../../editor/extensions/HighlightColorExtension";

interface Props {
  editor: Editor | null;
}

export function ColorPickerDropdown({ editor }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function applyColor(color: string | null) {
    if (!editor) return;
    if (color === null) {
      editor.chain().focus().unsetHighlight().run();
    } else {
      editor.chain().focus().setHighlight({ color }).run();
    }
    setIsOpen(false);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        className="px-2 py-1 text-sm rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
        onClick={() => setIsOpen((o) => !o)}
        title="Cor de destaque (selecione texto primeiro)"
        disabled={!editor}
      >
        🎨
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 p-2 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded shadow-lg z-50 flex flex-wrap gap-1.5 w-52">
          <p className="w-full text-xs text-gray-400 dark:text-gray-500 mb-1">Destacar com cor:</p>
          {HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.value}
              onClick={() => applyColor(c.value)}
              className="w-7 h-7 rounded border border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform hover:border-gray-500"
              style={{ background: c.value }}
              title={c.label}
            />
          ))}
          <button
            onClick={() => applyColor(null)}
            className="w-7 h-7 rounded border border-gray-300 dark:border-gray-600 hover:scale-110 text-xs flex items-center justify-center hover:border-red-400 hover:text-red-500 dark:text-gray-300"
            title="Remover destaque"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
