# N-PAD Mica + Settings Panel Design

**Date:** 2026-02-28
**Status:** Approved

## Overview

Two improvements:
1. Apply Windows Mica (glass/blur) effect to the FloatingToolbar
2. Add a full Settings Panel accessible via a ⚙ icon in the StatusBar

---

## Part 1 — FloatingToolbar Mica Effect

**File:** `src/components/FloatingToolbar/FloatingToolbar.tsx`

Replace the solid background with translucent + backdrop-filter:

```
Before: bg-white dark:bg-[#252525] border-gray-200 dark:border-gray-700
After:  bg-white/70 dark:bg-[#252525]/80
        border-white/40 dark:border-white/10
        shadow-xl
```

CSS to apply via `style` prop (TailwindCSS 4 backdrop-filter utility):
```
backdropFilter: "blur(20px) saturate(180%)"
```

Or using Tailwind classes: `backdrop-blur-xl backdrop-saturate-[180%]`

---

## Part 2 — Settings Panel

### New Config Fields

**`src/types.ts` — AppConfig additions:**
```typescript
export interface AppConfig {
  workspace_path: string | null;
  theme: "light" | "dark";
  // New fields:
  editor_padding: number;        // px, default 48
  editor_max_width: number;      // px, default 720
  line_spacing: "compact" | "normal" | "relaxed";  // default "normal"
  editor_font_family: string;    // default ""  (uses CSS inherit)
  editor_font_size: number;      // px, default 16
  spell_check: boolean;          // default true
  auto_save: boolean;            // default true
  auto_save_interval: number;    // seconds, default 30
  reading_wpm: number;           // default 200
}
```

**`src-tauri/src/commands/config_cmds.rs`:**
- Update `AppConfig` struct to match new fields with `serde` defaults
- Add `set_config` command that writes the full config at once (existing individual set_* commands remain)

### Store Changes

**`src/store/useAppStore.ts`:**
- Add `isSettingsOpen: boolean`
- Add `toggleSettings: () => void`
- Add `updateConfig: (partial: Partial<AppConfig>) => void` — updates state + calls `invoke("set_config")`

### StatusBar Changes

**`src/components/StatusBar/StatusBar.tsx`:**
- Add `toggleSettings` from store
- Add `⚙` button left of the 🌙/☀ button:
  ```tsx
  <button onClick={toggleSettings} title="Configurações">⚙</button>
  ```
- Move theme toggle ownership into the Settings panel (keep StatusBar shortcut too)

### SettingsPanel Component

**File:** `src/components/SettingsPanel/SettingsPanel.tsx`

**Behavior:**
- Rendered in `App.tsx` (outside the main layout, as a portal overlay)
- Slides in from the right: `position: fixed, top: 0, right: 0, height: 100vh, width: 320px`
- Opens/closes via `isSettingsOpen` from store
- Animation: `transform: translateX(0)` when open, `translateX(100%)` when closed, `transition: transform 300ms ease`
- Mica styling: `bg-white/80 dark:bg-[#1e1e1e]/85 backdrop-blur-xl backdrop-saturate-[180%] border-l border-white/20 dark:border-white/10`
- Closes on Escape (window keydown listener) or backdrop click

**Layout:**
```
╔══════════════════════════════╗
║  ⚙ Configurações         ✕  ║
╠══════════════════════════════╣
║  APARÊNCIA                   ║
║  Tema              [🌙/☀ toggle]
║  Padding editor    [slider 0-80px]
║  Largura máxima    [number input]
║  Espaçamento       [radio: Compacto/Normal/Amplo]
╠══════════════════════════════╣
║  EDITOR                      ║
║  Fonte padrão      [select]  ║
║  Tamanho           [select]  ║
║  Verificação ort.  [toggle]  ║
╠══════════════════════════════╣
║  APP                         ║
║  Auto-save         [toggle]  ║
║  Intervalo (s)     [number]  ║
║  WPM leitura       [number]  ║
║  Workspace     [Alterar pasta button]
╚══════════════════════════════╝
```

**Settings applied in real time:**
- `editor_padding` → CSS variable `--editor-padding` applied to `:root`
- `editor_max_width` → CSS variable `--editor-max-width` applied to `:root`
- `line_spacing` → CSS variable `--editor-line-height` (compact: 1.4, normal: 1.7, relaxed: 2.1)
- `editor_font_family` / `editor_font_size` → CSS variables `--editor-font-family`, `--editor-font-size`
- `spell_check` → sets `spellcheck` attribute on the editor contenteditable
- `theme` → existing toggleTheme logic
- `auto_save_interval` → consumed by `useAutoSave` hook
- `reading_wpm` → consumed by `StatusBar` words calculation

**CSS variables consumed by EditorPane.css:**
```css
.ProseMirror {
  padding: var(--editor-padding, 48px) var(--editor-padding, 48px);
  max-width: var(--editor-max-width, 720px);
  line-height: var(--editor-line-height, 1.7);
  font-family: var(--editor-font-family, inherit);
  font-size: var(--editor-font-size, 16px);
  margin: 0 auto;
}
```

**CSS variables applied in `useTauriInit.ts`** on startup after loading config, and in `updateConfig` whenever settings change.

### Auto-save hook changes

**`src/hooks/useAutoSave.ts`:**
- Read `config.auto_save` and `config.auto_save_interval` from store
- If `!config.auto_save`, skip the auto-save timer

### Workspace change

When "Alterar pasta" is clicked:
- Call `invoke("pick_directory")`
- On success, call `invoke("set_workspace", { path })` and reload app (or just update store)

---

## Files Changed

| File | Change |
|---|---|
| `src/types.ts` | Add new AppConfig fields |
| `src-tauri/src/commands/config_cmds.rs` | Add new struct fields with serde defaults + `set_config` command |
| `src-tauri/src/lib.rs` | Register `set_config` command |
| `src/store/useAppStore.ts` | Add `isSettingsOpen`, `toggleSettings`, `updateConfig` |
| `src/components/StatusBar/StatusBar.tsx` | Add ⚙ button |
| `src/components/SettingsPanel/SettingsPanel.tsx` | Create new component |
| `src/App.tsx` | Render `<SettingsPanel />`, apply CSS vars on config change |
| `src/hooks/useTauriInit.ts` | Apply CSS vars from config on startup |
| `src/hooks/useAutoSave.ts` | Respect `auto_save` and `auto_save_interval` |
| `src/components/FloatingToolbar/FloatingToolbar.tsx` | Apply Mica CSS |
| `src/components/EditorPane/EditorPane.css` | Use CSS variables for padding, max-width, line-height, font |
