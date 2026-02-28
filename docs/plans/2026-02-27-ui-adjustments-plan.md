# N-PAD UI Adjustments Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Replace the fixed toolbar with a Notion-style floating formatting bar (appears on text selection), hide `.bak` files from the sidebar, and add a `+` button in the TabBar to create blank notes.

**Architecture:** Three independent changes. Task 1 is a one-line filter. Task 2 adds store action + TabBar button + Ctrl+S fix for untitled tabs. Task 3 creates the `FloatingToolbar` using TipTap's `BubbleMenu`. Task 4 removes the old `Toolbar` entirely and migrates the theme toggle to `StatusBar`.

**Tech Stack:** Tauri 2, React 19, TipTap v3 (`BubbleMenu` from `@tiptap/react`), Zustand 5, TailwindCSS 4

---

## Task 1: Hide `.bak` files from the sidebar

**Files:**
- Modify: `src/hooks/useFileTree.ts`

**Context:** The `refresh()` function calls `list_dir` which returns all files, including `.bak` backups. We filter them on the frontend before setting state. No Rust changes needed.

**Step 1: Read the file**

Read `src/hooks/useFileTree.ts` to find the `entries` variable.

**Step 2: Add filter**

In `src/hooks/useFileTree.ts`, find the line:
```typescript
setFileTree(entries);
```

Replace with:
```typescript
setFileTree(entries.filter((e) => !e.name.endsWith(".bak")));
```

**Step 3: Verify**

Run the app, create a file. Only the `.md` file should appear in the sidebar — the `.bak` backup should be invisible.

**Step 4: Commit**
```bash
git add src/hooks/useFileTree.ts
git commit -m "fix: hide .bak backup files from sidebar file tree"
```

---

## Task 2: Blank tab button — store action + TabBar `+` button + Ctrl+S fix

**Files:**
- Modify: `src/store/useAppStore.ts`
- Modify: `src/components/TabBar/TabBar.tsx`
- Modify: `src/App.tsx`

**Context:** `openBlankTab` must bypass the dedup check in `openTab` (which matches by `path`) so multiple blank tabs can coexist. Tabs with `path = ""` are "untitled" — Ctrl+S must detect this and open Save As dialog instead of trying to write to an empty path.

### Step 1: Add `openBlankTab` to store interface and implementation

In `src/store/useAppStore.ts`, add to the `AppStore` interface (after `reorderTabs`):
```typescript
openBlankTab: () => void;
```

Add implementation (after `reorderTabs` implementation):
```typescript
openBlankTab: () =>
  set((s) => {
    const id = crypto.randomUUID();
    const newTab: Tab = {
      id,
      path: "",
      title: "Sem título",
      content: "",
      isDirty: false,
    };
    return { tabs: [...s.tabs, newTab], activeTabId: id };
  }),
```

### Step 2: Add `+` button to TabBar

In `src/components/TabBar/TabBar.tsx`:

1. Import `openBlankTab` from the store in `TabBar`:
```typescript
const { tabs, activeTabId, setActiveTab, closeTab, reorderTabs, openBlankTab } =
  useAppStore();
```

2. Remove the early-return guard `if (tabs.length === 0) return null;` — the TabBar should always show (it will show just the `+` button when empty).

3. Inside the `DndContext > SortableContext > div`, add the `+` button **after** the `{tabs.map(...)}` block and **before** `<div className="flex-1" />`:
```tsx
<button
  onClick={openBlankTab}
  title="Nova aba em branco"
  className="px-3 py-1.5 text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 text-base shrink-0 border-r border-gray-200 dark:border-gray-700"
>
  +
</button>
```

### Step 3: Fix Ctrl+S for untitled tabs in App.tsx

In `src/App.tsx`, find the `Ctrl+S` handler (around line 116–125):
```typescript
// Ctrl+S: save
if (e.ctrlKey && !e.shiftKey && e.key === "s") {
  e.preventDefault();
  const state = useAppStore.getState();
  const tab = state.tabs.find((t) => t.id === state.activeTabId);
  if (tab) {
    invoke("write_file", { path: tab.path, content: tab.content })
      .then(() => state.markDirty(tab.id, false))
      .catch(console.error);
  }
}
```

Replace with:
```typescript
// Ctrl+S: save (opens Save As for untitled tabs)
if (e.ctrlKey && !e.shiftKey && e.key === "s") {
  e.preventDefault();
  const state = useAppStore.getState();
  const tab = state.tabs.find((t) => t.id === state.activeTabId);
  if (!tab) return;
  if (!tab.path) {
    // Untitled tab — open Save As
    invoke<string | null>("save_file_dialog", { defaultName: tab.title })
      .then(async (path) => {
        if (!path) return;
        const finalPath = path.endsWith(".md") ? path : `${path}.md`;
        await invoke("write_file", { path: finalPath, content: tab.content });
        state.updateTabPath(tab.id, finalPath);
        state.markDirty(tab.id, false);
      })
      .catch(console.error);
  } else {
    invoke("write_file", { path: tab.path, content: tab.content })
      .then(() => state.markDirty(tab.id, false))
      .catch(console.error);
  }
}
```

### Step 4: Add Ctrl+Shift+S global shortcut (was only in Toolbar menu)

In `src/App.tsx`, after the Ctrl+F block (around line 103), add:
```typescript
// Ctrl+Shift+S: save as
if (e.ctrlKey && e.shiftKey && e.key === "S") {
  e.preventDefault();
  const state = useAppStore.getState();
  const tab = state.tabs.find((t) => t.id === state.activeTabId);
  if (!tab) return;
  invoke<string | null>("save_file_dialog", { defaultName: tab.title })
    .then(async (path) => {
      if (!path) return;
      const finalPath = path.endsWith(".md") ? path : `${path}.md`;
      await invoke("write_file", { path: finalPath, content: tab.content });
      state.updateTabPath(tab.id, finalPath);
      state.markDirty(tab.id, false);
    })
    .catch(console.error);
}
```

### Step 5: Add store tests for openBlankTab

In `src/store/useAppStore.test.ts`, add to the `tabs` describe block:
```typescript
it("openBlankTab creates a new untitled tab with empty path", () => {
  const { openBlankTab } = useAppStore.getState();
  openBlankTab();
  const { tabs, activeTabId } = useAppStore.getState();
  const blank = tabs.find((t) => t.id === activeTabId);
  expect(blank).toBeDefined();
  expect(blank!.path).toBe("");
  expect(blank!.title).toBe("Sem título");
  expect(blank!.isDirty).toBe(false);
});

it("openBlankTab allows multiple blank tabs", () => {
  const { openBlankTab } = useAppStore.getState();
  openBlankTab();
  openBlankTab();
  const blanks = useAppStore.getState().tabs.filter((t) => t.path === "");
  expect(blanks.length).toBe(2);
});
```

### Step 6: Run tests
```bash
npx vitest run
```
Expected: all tests pass (20 total).

### Step 7: Commit
```bash
git add src/store/useAppStore.ts src/components/TabBar/TabBar.tsx src/App.tsx src/store/useAppStore.test.ts
git commit -m "feat: add blank tab button (+) in TabBar and openBlankTab store action"
```

---

## Task 3: Create FloatingToolbar component

**Files:**
- Create: `src/components/FloatingToolbar/FloatingToolbar.tsx`
- Modify: `src/components/EditorPane/EditorPane.tsx`

**Context:** `BubbleMenu` from `@tiptap/react` (already installed) automatically positions itself near the text selection. No new npm packages needed. The component contains all formatting buttons from the old Toolbar. The `Btn`, `Sep`, `FONT_FAMILIES`, `FONT_SIZES` constants move here. `TableDropdown`, `ColorPickerDropdown`, `CalcPopup` are already separate components that receive `editor` as a prop.

**Escape to hide:** Local `hidden` state. On `Escape` keydown, `hidden = true`. `BubbleMenu`'s `shouldShow` returns `false` when `hidden = true`. On the editor's `selectionUpdate` event (via `useEffect`), reset `hidden = false` so the bar reappears on the next new selection.

### Step 1: Create `src/components/FloatingToolbar/FloatingToolbar.tsx`

```tsx
import { useState, useEffect } from "react";
import { BubbleMenu } from "@tiptap/react";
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

interface Props {
  editor: Editor | null;
}

export function FloatingToolbar({ editor }: Props) {
  const [hidden, setHidden] = useState(false);

  // Reset hidden when selection changes (new selection = show bar again)
  useEffect(() => {
    if (!editor) return;
    const handleSelectionUpdate = () => setHidden(false);
    editor.on("selectionUpdate", handleSelectionUpdate);
    return () => { editor.off("selectionUpdate", handleSelectionUpdate); };
  }, [editor]);

  if (!editor) return null;

  const e = editor;

  return (
    <BubbleMenu
      editor={editor}
      shouldShow={({ editor: ed }) => !ed.state.selection.empty && !hidden}
      tippyOptions={{ duration: 100, placement: "top" }}
    >
      <div
        className="flex items-center gap-0.5 px-2 py-1 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg flex-wrap"
        onKeyDown={(ev) => {
          if (ev.key === "Escape") {
            ev.stopPropagation();
            setHidden(true);
          }
        }}
      >
        {/* Heading */}
        <select
          className="text-xs border border-gray-200 dark:border-gray-600 rounded px-1.5 py-1 mr-1 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300 cursor-pointer"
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
    </BubbleMenu>
  );
}
```

### Step 2: Add `FloatingToolbar` to `EditorPane.tsx`

In `src/components/EditorPane/EditorPane.tsx`:

1. Add import at top:
```typescript
import { FloatingToolbar } from "../FloatingToolbar/FloatingToolbar";
```

2. Inside the `return` JSX, add `<FloatingToolbar editor={editor} />` just before `<EditorContent>`:
```tsx
return (
  <div className="flex-1 overflow-y-auto h-full bg-white dark:bg-[#1e1e1e] relative">
    {isSearchOpen && <SearchBar editor={editor} />}
    <FloatingToolbar editor={editor} />
    <EditorContent editor={editor} className="h-full" />
  </div>
);
```

### Step 3: Verify visually

Run `npm run tauri dev` (or just Vite: `npm run dev`), select text in the editor — the floating bar should appear above the selection with all formatting buttons.

Press Escape — bar hides. Make a new selection — bar reappears.

### Step 4: Commit
```bash
git add src/components/FloatingToolbar/FloatingToolbar.tsx src/components/EditorPane/EditorPane.tsx
git commit -m "feat: add FloatingToolbar using TipTap BubbleMenu (appears on text selection)"
```

---

## Task 4: Remove old Toolbar + migrate theme toggle to StatusBar

**Files:**
- Delete: `src/components/Toolbar/Toolbar.tsx`
- Modify: `src/App.tsx`
- Modify: `src/components/StatusBar/StatusBar.tsx`

**Context:** The old `Toolbar` is now unused. File operations and UI toggles are all covered by keyboard shortcuts. The `🌙/☀` theme toggle moves to the right end of the `StatusBar`. The `EditorProvider` import in `App.tsx` stays — it's still used for `EditorContext` (the `FloatingToolbar` uses `editor` directly from `EditorPane` props, so `getEditor()` is only needed if somewhere else uses it — check before removing).

### Step 1: Remove Toolbar from App.tsx

In `src/App.tsx`:

1. Remove the import line:
```typescript
import { Toolbar } from "./components/Toolbar/Toolbar";
```

2. Remove `const { getEditor } = useEditorContext();` if it's now only used for the removed `<Toolbar editor={getEditor()} />` call. Check if `getEditor` is used anywhere else in `App.tsx` — if not, remove the destructure and the `useEditorContext` import too.

3. Remove `<Toolbar editor={getEditor()} />` from the JSX render (line 148).

The normal render path becomes:
```tsx
return (
  <div className="flex flex-col h-screen bg-white dark:bg-[#1e1e1e] text-gray-900 dark:text-gray-100 overflow-hidden">
    <div className="flex flex-1 overflow-hidden">
      {isSidebarVisible && (
        <div
          className="no-print shrink-0 overflow-hidden"
          style={{ width: "var(--sidebar-width)" }}
        >
          <Sidebar />
        </div>
      )}
      <SplitView />
    </div>
    <StatusBar />
  </div>
);
```

### Step 2: Add theme toggle to StatusBar

In `src/components/StatusBar/StatusBar.tsx`:

1. Import `useAppStore` additions:
```typescript
const { tabs, activeTabId, config, toggleTheme } = useAppStore();
```

2. In both `return` paths, add the theme toggle button to the right side.

**Empty state return** (no active tab, around line 38-41):
```tsx
if (!stats) {
  return (
    <div className="no-print h-6 bg-gray-100 dark:bg-[#252525] border-t border-gray-200 dark:border-gray-700 shrink-0 flex items-center justify-end px-2">
      <button
        onClick={toggleTheme}
        title="Alternar modo escuro"
        className="text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 px-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-xs"
      >
        {config.theme === "dark" ? "☀" : "🌙"}
      </button>
    </div>
  );
}
```

**Stats return** (around line 44-64): add the button after the existing `{activeTab?.isDirty && ...}` block, replacing `ml-auto` on that span:
```tsx
<div className="no-print h-6 bg-gray-100 dark:bg-[#252525] border-t border-gray-200 dark:border-gray-700 flex items-center px-3 gap-4 text-xs text-gray-500 dark:text-gray-400 select-none shrink-0">
  <span>{stats.words} palavras · ~{stats.readingTime} min</span>
  <span>{stats.chars} chars</span>
  <span>{stats.lines} linhas</span>
  {stats.count > 0 && (
    <>
      <span className="text-gray-300 dark:text-gray-600">|</span>
      <span className="text-green-600 font-medium">Σ {formatBRL(stats.total)}</span>
      <span className="text-green-400 text-xs">({stats.count} valor{stats.count !== 1 ? "es" : ""})</span>
    </>
  )}
  <div className="flex-1" />
  {activeTab?.isDirty && (
    <span className="text-blue-500">● Não salvo</span>
  )}
  <button
    onClick={toggleTheme}
    title="Alternar modo escuro"
    className="text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 px-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
  >
    {config.theme === "dark" ? "☀" : "🌙"}
  </button>
</div>
```

### Step 3: Delete Toolbar.tsx

```bash
rm src/components/Toolbar/Toolbar.tsx
```

The `ColorPickerDropdown.tsx`, `TableDropdown.tsx`, and `CalcPopup.tsx` stay — they are now imported by `FloatingToolbar`.

### Step 4: Run tests
```bash
npx vitest run
```
Expected: 20 tests pass (no regressions).

### Step 5: Commit
```bash
git add -A
git commit -m "feat: remove fixed toolbar, migrate theme toggle to StatusBar"
```

---

## Verification Checklist

After all tasks:

1. **`.bak` files** — Create a file in the sidebar. Only one file appears (no `.bak` twin).
2. **`+` button in TabBar** — Click `+`. A "Sem título" tab opens. Ctrl+S opens Save As dialog. After saving, tab gets the filename.
3. **Multiple blank tabs** — Click `+` twice. Two "Sem título" tabs coexist.
4. **FloatingToolbar** — Open a note, select text. Bar appears above selection with all buttons. B/I/U/S work. Heading selector works. Escape hides bar. Deselect and reselect — bar reappears.
5. **Dark mode** — Click 🌙 in StatusBar. Full dark mode activates and persists.
6. **Ctrl+Shift+S** — Works as Save As from keyboard.
7. **No top toolbar** — App opens without the top formatting bar.
8. **Tests** — `npx vitest run` → 20 tests pass.
