import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Editor } from "@tiptap/react";
import { ColorPickerDropdown } from "../Toolbar/ColorPickerDropdown";
import { CalcPopup } from "../Toolbar/CalcPopup";
import { TableDropdown } from "../Toolbar/TableDropdown";

// 30 cores — 5 linhas × 6 colunas, organizadas por matiz
const FONT_COLORS = [
  // Neutros
  { label: "Preto",         value: "#000000" },
  { label: "Grafite",       value: "#1f2937" },
  { label: "Cinza escuro",  value: "#4b5563" },
  { label: "Cinza",         value: "#9ca3af" },
  { label: "Prata",         value: "#d1d5db" },
  { label: "Branco",        value: "#ffffff" },
  // Vermelhos / Laranjas
  { label: "Vinho",         value: "#7f1d1d" },
  { label: "Vermelho",      value: "#dc2626" },
  { label: "Coral",         value: "#f87171" },
  { label: "Marrom",        value: "#92400e" },
  { label: "Laranja",       value: "#f97316" },
  { label: "Pêssego",       value: "#fdba74" },
  // Amarelos / Verdes
  { label: "Âmbar",         value: "#b45309" },
  { label: "Amarelo",       value: "#eab308" },
  { label: "Limão",         value: "#fde047" },
  { label: "Verde escuro",  value: "#14532d" },
  { label: "Verde",         value: "#16a34a" },
  { label: "Verde claro",   value: "#86efac" },
  // Azuis / Teais
  { label: "Marinho",       value: "#1e3a8a" },
  { label: "Azul",          value: "#2563eb" },
  { label: "Céu",           value: "#93c5fd" },
  { label: "Petróleo",      value: "#0f766e" },
  { label: "Teal",          value: "#14b8a6" },
  { label: "Turquesa",      value: "#67e8f9" },
  // Roxos / Rosas
  { label: "Roxo escuro",   value: "#4c1d95" },
  { label: "Roxo",          value: "#7c3aed" },
  { label: "Lilás",         value: "#c4b5fd" },
  { label: "Carmesim",      value: "#9f1239" },
  { label: "Rosa",          value: "#ec4899" },
  { label: "Rosa claro",    value: "#fbcfe8" },
];

function FontColorPicker({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const current = editor.getAttributes("textStyle")?.color ?? "";

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Element;
      if (btnRef.current?.contains(t)) return;
      if (t.closest?.(".ft-popup")) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onDown, true);
    return () => document.removeEventListener("mousedown", onDown, true);
  }, [open]);

  const rect = open && btnRef.current ? btnRef.current.getBoundingClientRect() : null;

  return (
    <div className="shrink-0">
      <button
        ref={btnRef}
        onMouseDown={(e) => { e.preventDefault(); setOpen((o) => !o); }}
        title="Cor da fonte"
        className="px-1.5 py-1 text-sm rounded hover:bg-gray-200 dark:hover:bg-gray-700 flex flex-col items-center gap-0.5"
      >
        <span className="font-bold text-gray-700 dark:text-gray-300 leading-none">A</span>
        <span className="w-4 h-1 rounded-sm" style={{ background: current || "#000000" }} />
      </button>
      {rect && createPortal(
        <div
          className="ft-popup fixed p-2 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded shadow-lg"
          style={{ bottom: window.innerHeight - rect.top + 4, left: rect.left, zIndex: 10001, width: 196 }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-gray-400">Cor da fonte</p>
            <button
              onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().unsetColor().run(); setOpen(false); }}
              className="text-xs text-gray-400 hover:text-red-500 px-1.5 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              title="Remover cor"
            >
              ✕ Remover
            </button>
          </div>
          <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(6, 1fr)" }}>
            {FONT_COLORS.map((c) => (
              <button
                key={c.value}
                onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().setColor(c.value).run(); setOpen(false); }}
                className="w-6 h-6 rounded border border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform"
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
  const [visible, setVisible] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pinned, setPinned] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editor) return;

    const handleSelectionUpdate = () => {
      if (editor.state.selection.empty) {
        setVisible(false);
      } else {
        setVisible(true);
        setHidden(false);
      }
    };

    // Hide when mousedown lands outside BOTH the editor and the toolbar.
    // Using capture so we run before any child handler; checking the target
    // directly avoids the relatedTarget=null issue that plagued focusout.
    const handleDocMouseDown = (ev: MouseEvent) => {
      const target = ev.target as Element;
      if (containerRef.current?.contains(target as Node)) return; // inside toolbar
      if (editor.view.dom.contains(target as Node)) return;        // inside editor
      if (target.closest?.(".ft-popup")) return;                   // inside portal popup
      setVisible(false);
      setPinned(false);
    };

    editor.on("selectionUpdate", handleSelectionUpdate);
    document.addEventListener("mousedown", handleDocMouseDown, true);

    return () => {
      editor.off("selectionUpdate", handleSelectionUpdate);
      document.removeEventListener("mousedown", handleDocMouseDown, true);
    };
  }, [editor]);

  // Ctrl+Shift+T: toggle pinned toolbar
  // Escape: hide toolbar
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.ctrlKey && ev.shiftKey && ev.key === "T") {
        ev.preventDefault();
        setPinned((p) => !p);
        setHidden(false);
      }
      if (ev.key === "Escape" && (visible || pinned) && !hidden) {
        ev.stopPropagation();
        setHidden(true);
        setPinned(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [visible, pinned, hidden]);

  if (!editor || (!visible && !pinned) || hidden) return null;

  const e = editor;

  const toolbar = (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        bottom: "40px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
      }}
    >
      <div className="flex items-center gap-0.5 px-2 py-1 bg-white/70 dark:bg-[#252525]/80 backdrop-blur-xl backdrop-saturate-[180%] border border-white/40 dark:border-white/10 rounded-lg shadow-xl overflow-x-auto max-w-[96vw]" style={{ scrollbarWidth: "none" }}>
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

        <FontColorPicker editor={e} />
        <ColorPickerDropdown editor={editor} />
        <CalcPopup editor={editor} />
      </div>
    </div>
  );

  return createPortal(toolbar, document.body);
}
