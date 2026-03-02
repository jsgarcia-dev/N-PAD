import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { useEditorContext } from "../../context/EditorContext";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Typography from "@tiptap/extension-typography";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { TextStyle } from "@tiptap/extension-text-style";
import { FontFamily } from "@tiptap/extension-font-family";
import { Color } from "@tiptap/extension-color";
import { FontSizeExtension } from "../../editor/extensions/FontSizeExtension";
import { SearchAndReplaceExtension } from "../../editor/extensions/SearchAndReplaceExtension";
import { SearchBar } from "../SearchBar/SearchBar";
import { FloatingToolbar } from "../FloatingToolbar/FloatingToolbar";
import { useAppStore } from "../../store/useAppStore";
import { useAutoSave } from "../../hooks/useAutoSave";
import "./EditorPane.css";

interface Props {
  tabId: string;
}

export function EditorPane({ tabId }: Props) {
  const { tabs, updateTabContent, setActiveTab, isSearchOpen, config } = useAppStore();
  const tab = tabs.find((t) => t.id === tabId);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight.configure({ multicolor: true }),
      Typography,
      Underline,
      Link.configure({ openOnClick: false }),
      Image,
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      TaskList,
      TaskItem.configure({ nested: true }),
      TextStyle,
      FontFamily,
      Color,
      FontSizeExtension,
      SearchAndReplaceExtension.configure({ disableRegex: true }),
    ],
    content: tab?.content ?? "",
    onUpdate: ({ editor }) => {
      updateTabContent(tabId, editor.getHTML());
    },
    onFocus: () => setActiveTab(tabId),
    editorProps: {
      attributes: {
        class: "focus:outline-none",
      },
    },
  });

  const { registerEditor } = useEditorContext();

  useEffect(() => {
    if (editor) registerEditor(editor);
    return () => registerEditor(null);
  }, [editor]);

  const content = tabs.find((t) => t.id === tabId)?.content ?? "";
  useAutoSave(tabId, content);

  // Apply spell_check setting to editor DOM
  useEffect(() => {
    if (!editor) return;
    editor.view.dom.setAttribute("spellcheck", (config.spell_check ?? true) ? "true" : "false");
  }, [editor, config.spell_check]);

  // Sync file-watcher content changes into the editor (only when file is clean)
  useEffect(() => {
    if (!editor || !tab || tab.isDirty) return;
    if (editor.getHTML() !== tab.content) {
      editor.commands.setContent(tab.content, { emitUpdate: false });
    }
  }, [tab?.content]);

  if (!tab) return null;

  return (
    <div className="flex-1 overflow-y-auto h-full bg-white dark:bg-[#1e1e1e] relative">
      {isSearchOpen && <SearchBar editor={editor} />}
      <FloatingToolbar editor={editor} />
      <EditorContent editor={editor} className="h-full" />
    </div>
  );
}
