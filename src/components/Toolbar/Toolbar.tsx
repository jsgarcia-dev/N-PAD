import { invoke } from "@tauri-apps/api/core";
import { Editor } from "@tiptap/react";
import { useAppStore } from "../../store/useAppStore";
import { ColorPickerDropdown } from "./ColorPickerDropdown";
import { CalcPopup } from "./CalcPopup";
import { TableDropdown } from "./TableDropdown";

const FONT_FAMILIES = [
  { label: "Padrão", value: "" },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Verdana", value: "Verdana, sans-serif" },
  { label: "Courier New", value: "'Courier New', monospace" },
  { label: "Times New Roman", value: "'Times New Roman', serif" },
];

const FONT_SIZES = ["10px", "11px", "12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "36px", "48px"];

interface Props {
  editor: Editor | null;
}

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
      onClick={onClick}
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

interface MenuItemProps {
  label: string;
  shortcut?: string;
  onClick: () => void;
}

function MenuItem({ label, shortcut, onClick }: MenuItemProps) {
  return (
    <button
      onClick={onClick}
      className="w-full flex justify-between items-center px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-left text-sm gap-6 text-gray-700 dark:text-gray-300"
    >
      <span>{label}</span>
      {shortcut && (
        <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">{shortcut}</span>
      )}
    </button>
  );
}

interface DropdownMenuProps {
  label: string;
  children: React.ReactNode;
}

function DropdownMenu({ label, children }: DropdownMenuProps) {
  return (
    <div className="relative group">
      <button className="px-2 py-0.5 text-sm rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300">
        {label}
      </button>
      <div className="hidden group-hover:block absolute top-full left-0 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded shadow-lg py-1 z-50 min-w-[180px]">
        {children}
      </div>
    </div>
  );
}

export function Toolbar({ editor }: Props) {
  const {
    tabs,
    activeTabId,
    isSplitView,
    toggleSplitView,
    toggleSidebar,
    toggleZenMode,
    config,
    toggleTheme,
  } = useAppStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  async function handleOpenFile() {
    try {
      const path = await invoke<string | null>("open_file_dialog");
      if (!path) return;
      const store = useAppStore.getState();
      const existing = store.tabs.find((t) => t.path === path);
      if (existing) {
        store.setActiveTab(existing.id);
        return;
      }
      const content = await invoke<string>("read_file", { path });
      const title = path.split(/[\\/]/).pop() ?? path;
      store.openTab({ id: crypto.randomUUID(), path, title, content });
    } catch (err) {
      console.error("Open file failed:", err);
    }
  }

  async function handleSave() {
    if (!activeTab) return;
    try {
      await invoke("write_file", {
        path: activeTab.path,
        content: activeTab.content,
      });
      useAppStore.getState().markDirty(activeTabId!, false);
    } catch (err) {
      console.error("Save failed:", err);
    }
  }

  async function handleSaveAs() {
    if (!activeTab) return;
    try {
      const path = await invoke<string | null>("save_file_dialog", {
        defaultName: activeTab.title,
      });
      if (path) {
        const finalPath = path.endsWith(".md") ? path : `${path}.md`;
        await invoke("write_file", {
          path: finalPath,
          content: activeTab.content,
        });
        useAppStore.getState().updateTabPath(activeTabId!, finalPath);
        useAppStore.getState().markDirty(activeTabId!, false);
      }
    } catch (err) {
      console.error("Save As failed:", err);
    }
  }

  const e = editor;
  const noEditor = !e;

  return (
    <div className="no-print flex flex-col border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#252525] shrink-0">
      {/* Menu bar */}
      <div className="flex items-center gap-1 px-3 py-1 border-b border-gray-100 dark:border-gray-700 text-sm">
        <span className="font-bold text-gray-700 dark:text-gray-300 mr-2 text-base select-none">
          N-PAD
        </span>
        <Sep />
        <DropdownMenu label="Arquivo">
          <MenuItem
            label="Abrir Arquivo"
            shortcut="Ctrl+O"
            onClick={handleOpenFile}
          />
          <MenuItem label="Salvar" shortcut="Ctrl+S" onClick={handleSave} />
          <MenuItem
            label="Salvar Como"
            shortcut="Ctrl+Shift+S"
            onClick={handleSaveAs}
          />
          <MenuItem
            label="Exportar PDF"
            shortcut="Ctrl+P"
            onClick={() => window.print()}
          />
        </DropdownMenu>
        <DropdownMenu label="Exibir">
          <MenuItem
            label="Toggle Sidebar"
            shortcut="Ctrl+B"
            onClick={toggleSidebar}
          />
          <MenuItem
            label="Split View"
            shortcut="Ctrl+\\"
            onClick={toggleSplitView}
          />
          <MenuItem label="Zen Mode" shortcut="F11" onClick={toggleZenMode} />
        </DropdownMenu>
        <div className="flex-1" />
        <button
          onClick={toggleTheme}
          title="Alternar modo escuro"
          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
        >
          {config.theme === "dark" ? "☀" : "🌙"}
        </button>
      </div>

      {/* Formatting bar */}
      <div className="flex items-center gap-0.5 px-2 py-1 flex-wrap">
        {/* Heading selector */}
        <select
          className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 mr-1 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300 cursor-pointer"
          disabled={noEditor}
          onChange={(e) => {
            if (!editor) return;
            const v = e.target.value;
            if (v === "p") editor.chain().focus().setParagraph().run();
            else
              editor
                .chain()
                .focus()
                .setHeading({ level: parseInt(v) as 1 | 2 | 3 })
                .run();
          }}
          value={
            editor?.isActive("heading", { level: 1 })
              ? "1"
              : editor?.isActive("heading", { level: 2 })
              ? "2"
              : editor?.isActive("heading", { level: 3 })
              ? "3"
              : "p"
          }
        >
          <option value="p">Parágrafo</option>
          <option value="1">Título 1</option>
          <option value="2">Título 2</option>
          <option value="3">Título 3</option>
        </select>

        {/* Font family selector */}
        <select
          className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300 cursor-pointer"
          disabled={noEditor}
          title="Fonte"
          value={e?.getAttributes("textStyle")?.fontFamily ?? ""}
          onChange={(ev) => {
            if (!editor) return;
            const v = ev.target.value;
            if (v === "") {
              editor.chain().focus().unsetFontFamily().run();
            } else {
              editor.chain().focus().setFontFamily(v).run();
            }
          }}
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        {/* Font size selector */}
        <select
          className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300 cursor-pointer w-16"
          disabled={noEditor}
          title="Tamanho"
          value={e?.getAttributes("textStyle")?.fontSize ?? ""}
          onChange={(ev) => {
            if (!editor) return;
            const v = ev.target.value;
            if (v === "") {
              editor.chain().focus().unsetFontSize().run();
            } else {
              editor.chain().focus().setFontSize(v).run();
            }
          }}
        >
          <option value="">--</option>
          {FONT_SIZES.map((s) => (
            <option key={s} value={s}>
              {s.replace("px", "")}
            </option>
          ))}
        </select>

        <Sep />

        <Btn
          onClick={() => e?.chain().focus().toggleBold().run()}
          active={e?.isActive("bold") ?? false}
          title="Negrito (Ctrl+B)"
          disabled={noEditor}
        >
          <strong>B</strong>
        </Btn>
        <Btn
          onClick={() => e?.chain().focus().toggleItalic().run()}
          active={e?.isActive("italic") ?? false}
          title="Itálico (Ctrl+I)"
          disabled={noEditor}
        >
          <em>I</em>
        </Btn>
        <Btn
          onClick={() => e?.chain().focus().toggleUnderline().run()}
          active={e?.isActive("underline") ?? false}
          title="Sublinhado"
          disabled={noEditor}
        >
          <u>U</u>
        </Btn>
        <Btn
          onClick={() => e?.chain().focus().toggleStrike().run()}
          active={e?.isActive("strike") ?? false}
          title="Tachado"
          disabled={noEditor}
        >
          <s>S</s>
        </Btn>

        <Sep />

        <Btn
          onClick={() => e?.chain().focus().toggleBulletList().run()}
          active={e?.isActive("bulletList") ?? false}
          title="Lista"
          disabled={noEditor}
        >
          ≡
        </Btn>
        <Btn
          onClick={() => e?.chain().focus().toggleOrderedList().run()}
          active={e?.isActive("orderedList") ?? false}
          title="Lista numerada"
          disabled={noEditor}
        >
          1.
        </Btn>
        <Btn
          onClick={() => e?.chain().focus().toggleTaskList().run()}
          active={e?.isActive("taskList") ?? false}
          title="Checklist"
          disabled={noEditor}
        >
          ☑
        </Btn>

        <Sep />

        <TableDropdown editor={editor} />
        <Btn
          onClick={() => e?.chain().focus().setHorizontalRule().run()}
          title="Linha horizontal"
          disabled={noEditor}
        >
          —
        </Btn>

        <Sep />

        <ColorPickerDropdown editor={editor} />

        <CalcPopup editor={editor} />

        <div className="flex-1" />

        <Btn
          onClick={toggleSplitView}
          active={isSplitView}
          title="Split View (Ctrl+\\)"
        >
          ⊟
        </Btn>
        <Btn onClick={toggleSidebar} title="Toggle Sidebar (Ctrl+B)">
          ☰
        </Btn>
      </div>
    </div>
  );
}
