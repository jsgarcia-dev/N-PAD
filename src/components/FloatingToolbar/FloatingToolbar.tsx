import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Editor } from "@tiptap/react";
import { ColorPickerDropdown } from "../Toolbar/ColorPickerDropdown";
import { CalcPopup } from "../Toolbar/CalcPopup";
import { TableDropdown } from "../Toolbar/TableDropdown";

const FONT_FAMILIES = [
  { label: "Padrão", value: "" },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Verdana", value: "Verdana, sans-serif" },
  { label: "Courier New", value: "'Courier New', monospace" },
  { label: "Times New Roman", value: "'Times New Roman', serif" },
];

const FONT_SIZES = ["10px", "11px", "12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "36px", "48px"];

function Sep() {
  return <div className="w-px h-5 bg-gray-300 dark:bg-gray-600 mx-0.5 shrink-0" />;
}

interface BtnProps {
  onClick: () => void;
  active?: boolean;
  title: string;
  disabled?: boolean;
  children: React.ReactNode;
}

function Btn({ onClick, active, title, disabled, children }: BtnProps) {
  return (
    <button
      onMouseDown={(ev) => { ev.preventDefault(); onClick(); }}
      title={title}
      disabled={disabled}
      className={[
        "px-2 py-1 text-sm rounded transition-colors shrink-0",
        "disabled:opacity-40 disabled:cursor-not-allowed",
        active
          ? "bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-gray-100 font-semibold"
          : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

interface Props {
  editor: Editor | null;
}

export function FloatingToolbar({ editor }: Props) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [hidden, setHidden] = useState(false);

  const updatePosition = useCallback(() => {
    if (!editor || editor.state.selection.empty) {
      setPos(null);
      return;
    }
    const { from, to } = editor.state.selection;
    const start = editor.view.coordsAtPos(from);
    const end = editor.view.coordsAtPos(to);
    const midX = (start.left + end.left) / 2;
    const top = start.top - 48; // 48px above selection (coordsAtPos returns viewport coords, use with position:fixed)
    const left = midX;
    setPos({ top, left });
    setHidden(false);
  }, [editor]);

  useEffect(() => {
    if (!editor) return;

    const handleSelectionUpdate = () => updatePosition();
    const handleBlur = () => setPos(null);

    editor.on("selectionUpdate", handleSelectionUpdate);
    editor.on("blur", handleBlur);

    return () => {
      editor.off("selectionUpdate", handleSelectionUpdate);
      editor.off("blur", handleBlur);
    };
  }, [editor, updatePosition]);

  // Window-level Escape listener: hides toolbar while it is visible
  useEffect(() => {
    if (!pos || hidden) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        setHidden(true);
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [pos, hidden]);

  if (!editor || !pos || hidden) return null;

  const e = editor;

  const toolbar = (
    <div
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        transform: "translateX(-50%)",
        zIndex: 9999,
      }}
      onMouseDown={(ev) => ev.preventDefault()}
    >
      <div className="flex items-center gap-0.5 px-2 py-1 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg flex-wrap">
        {/* Heading */}
        <select
          className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 mr-1 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300 cursor-pointer"
          onMouseDown={(ev) => ev.stopPropagation()}
          onChange={(ev) => {
            const v = ev.target.value;
            if (v === "p") e.chain().focus().setParagraph().run();
            else e.chain().focus().setHeading({ level: parseInt(v) as 1 | 2 | 3 }).run();
          }}
          value={
            e.isActive("heading", { level: 1 }) ? "1"
            : e.isActive("heading", { level: 2 }) ? "2"
            : e.isActive("heading", { level: 3 }) ? "3"
            : "p"
          }
        >
          <option value="p">Parágrafo</option>
          <option value="1">Título 1</option>
          <option value="2">Título 2</option>
          <option value="3">Título 3</option>
        </select>

        {/* Font family */}
        <select
          className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300 cursor-pointer"
          title="Fonte"
          onMouseDown={(ev) => ev.stopPropagation()}
          value={e.getAttributes("textStyle")?.fontFamily ?? ""}
          onChange={(ev) => {
            const v = ev.target.value;
            if (v === "") e.chain().focus().unsetFontFamily().run();
            else e.chain().focus().setFontFamily(v).run();
          }}
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>

        {/* Font size */}
        <select
          className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300 cursor-pointer w-16"
          title="Tamanho"
          onMouseDown={(ev) => ev.stopPropagation()}
          value={e.getAttributes("textStyle")?.fontSize ?? ""}
          onChange={(ev) => {
            const v = ev.target.value;
            if (v === "") e.chain().focus().unsetFontSize().run();
            else e.chain().focus().setFontSize(v).run();
          }}
        >
          <option value="">--</option>
          {FONT_SIZES.map((s) => (
            <option key={s} value={s}>{s.replace("px", "")}</option>
          ))}
        </select>

        <Sep />

        <Btn onClick={() => e.chain().focus().toggleBold().run()} active={e.isActive("bold")} title="Negrito (Ctrl+B)">
          <strong>B</strong>
        </Btn>
        <Btn onClick={() => e.chain().focus().toggleItalic().run()} active={e.isActive("italic")} title="Itálico (Ctrl+I)">
          <em>I</em>
        </Btn>
        <Btn onClick={() => e.chain().focus().toggleUnderline().run()} active={e.isActive("underline")} title="Sublinhado">
          <u>U</u>
        </Btn>
        <Btn onClick={() => e.chain().focus().toggleStrike().run()} active={e.isActive("strike")} title="Tachado">
          <s>S</s>
        </Btn>

        <Sep />

        <Btn onClick={() => e.chain().focus().toggleBulletList().run()} active={e.isActive("bulletList")} title="Lista">≡</Btn>
        <Btn onClick={() => e.chain().focus().toggleOrderedList().run()} active={e.isActive("orderedList")} title="Lista numerada">1.</Btn>
        <Btn onClick={() => e.chain().focus().toggleTaskList().run()} active={e.isActive("taskList")} title="Checklist">☑</Btn>

        <Sep />

        <TableDropdown editor={editor} />
        <Btn onClick={() => e.chain().focus().setHorizontalRule().run()} title="Linha horizontal">—</Btn>

        <Sep />

        <ColorPickerDropdown editor={editor} />
        <CalcPopup editor={editor} />
      </div>
    </div>
  );

  return createPortal(toolbar, document.body);
}
