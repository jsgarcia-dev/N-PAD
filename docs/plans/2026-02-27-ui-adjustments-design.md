# N-PAD UI Adjustments Design

**Date:** 2026-02-27
**Status:** Approved

## Overview

Three focused UI improvements:
1. Replace the fixed top toolbar with a Notion-style floating formatting bar that appears on text selection
2. Hide `.bak` backup files from the sidebar file tree
3. Add a `+` button next to tabs for creating blank notes, and migrate the dark mode toggle to the StatusBar

---

## Adjustment 1 — Floating Formatting Bar

### Toolbar Removal

`src/components/Toolbar/Toolbar.tsx` is deleted. `App.tsx` stops rendering `<Toolbar />`. All file operations remain accessible via existing keyboard shortcuts:

| Action | Shortcut |
|---|---|
| Open file | Ctrl+O |
| Save | Ctrl+S |
| Save As | Ctrl+Shift+S |
| Export PDF | Ctrl+P |
| Toggle Sidebar | Ctrl+B |
| Split View | Ctrl+\\ |
| Zen Mode | F11 |
| Find & Replace | Ctrl+F |
| Global Search | Ctrl+Shift+F |

### FloatingToolbar Component

**File:** `src/components/FloatingToolbar/FloatingToolbar.tsx`

Uses TipTap's `BubbleMenu` from `@tiptap/react`. The `BubbleMenu` handles:
- Selection detection (shows only when `!selection.empty`)
- Automatic positioning near the selection (above or below, auto-flips at viewport edges)
- Scroll and resize handling via tippy.js

**Escape to hide:** Local `hidden: boolean` state. On `Escape` keydown, `hidden = true` (bar disappears but selection stays). On `editor.on("selectionUpdate")`, `hidden` resets to `false` so the bar reappears on the next selection.

**Contents (same buttons as old formatting bar):**
```
[ Parágrafo ▾ ][ Fonte ▾ ][ Tamanho ▾ ] | [B][I][U][S] | [≡][1.][☑] | [Tabela][—] | [Cor][Calc]
```

**Styling:** `bg-white dark:bg-[#252525]`, `border border-gray-200 dark:border-gray-700`, `shadow-lg rounded-lg`, `flex items-center gap-0.5 px-2 py-1`.

### Dark Mode Toggle Migration

The `🌙/☀` theme toggle button moves from the toolbar menu bar to the **StatusBar** right side, placed after the word count / reading time display.

---

## Adjustment 2 — Hide `.bak` Files

**File:** `src/hooks/useFileTree.ts`

After receiving entries from `list_dir`, filter before calling `setFileTree`:

```typescript
const filtered = entries.filter(e => !e.name.endsWith('.bak'));
setFileTree(filtered);
```

No Rust changes needed. The `.bak` files continue to exist on disk (backup behavior unchanged); they are simply not displayed.

---

## Adjustment 3 — `+` Button in TabBar

### Store Action

New action `openBlankTab()` in `src/store/useAppStore.ts`:
- Creates a tab with `id = crypto.randomUUID()`, `title = "Sem título"`, `path = ""`, `content = ""`, `isDirty = false`
- Sets it as the active tab immediately

When the user presses `Ctrl+S` on a tab with `path === ""`, the existing save handler detects no path and automatically opens the "Save As" dialog instead.

### TabBar Button

A `+` button added inside `TabBar.tsx` after the sortable tab list (before `flex-1`):

```
[ aba1 ][ aba2 ][ aba3 ][+]          ←→ flex space
```

Styling: `px-2 py-1 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 text-base`

The button is always visible (even when tabs list is empty), replacing the current `if (tabs.length === 0) return null` guard — when there are no tabs, the TabBar shows just the `+` button.

---

## Files Changed

| File | Change |
|---|---|
| `src/components/Toolbar/Toolbar.tsx` | Delete |
| `src/components/FloatingToolbar/FloatingToolbar.tsx` | Create |
| `src/App.tsx` | Remove `<Toolbar />`, add `<FloatingToolbar />` in EditorPane area |
| `src/components/StatusBar/StatusBar.tsx` | Add dark mode toggle button |
| `src/hooks/useFileTree.ts` | Add `.bak` filter |
| `src/store/useAppStore.ts` | Add `openBlankTab` action |
| `src/components/TabBar/TabBar.tsx` | Add `+` button, remove early-return guard |
| `src/components/EditorPane/EditorPane.tsx` | Pass editor to FloatingToolbar |
