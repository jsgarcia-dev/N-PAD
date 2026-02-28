# Mica + Settings Panel Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Apply Windows Mica effect to the FloatingToolbar and add a full Settings Panel (slide-in from right) with appearance, editor, and app configuration options.

**Architecture:** New config fields are added to the Rust `AppConfig` struct with serde defaults so old config files load cleanly. A `set_config` command persists the full config at once. On the frontend, a `applyCssVars(config)` utility applies visual settings as CSS variables on `:root`, consumed by `EditorPane.css`. The `SettingsPanel` component is always mounted in `App.tsx` and slides in/out using Tailwind `translate-x-full` transitions.

**Tech Stack:** Tauri 2, React 19, TailwindCSS 4, Zustand 5, Rust (serde_json)

---

## Task 1: FloatingToolbar Mica Effect

**Files:**
- Modify: `src/components/FloatingToolbar/FloatingToolbar.tsx`

**Step 1: Read the file**
Read `src/components/FloatingToolbar/FloatingToolbar.tsx`. Find the inner `<div>` with className containing `bg-white dark:bg-[#252525]` (around line 111).

**Step 2: Replace the inner div className**

Find:
```tsx
<div className="flex items-center gap-0.5 px-2 py-1 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg flex-wrap">
```

Replace with:
```tsx
<div className="flex items-center gap-0.5 px-2 py-1 bg-white/70 dark:bg-[#252525]/80 backdrop-blur-xl backdrop-saturate-[180%] border border-white/40 dark:border-white/10 rounded-lg shadow-xl flex-wrap">
```

**Step 3: Build and verify**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && npm run build 2>&1 | tail -4
```
Expected: `✓ built in ...s`

**Step 4: Commit**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && git add src/components/FloatingToolbar/FloatingToolbar.tsx && git commit -m "feat: apply Mica glass effect to FloatingToolbar"
```

---

## Task 2: Rust AppConfig Expansion

**Files:**
- Modify: `src-tauri/src/config.rs`
- Modify: `src-tauri/src/commands/config_cmds.rs`
- Modify: `src-tauri/src/lib.rs`

**Step 1: Read `src-tauri/src/config.rs`** (already read — shown below for reference)

Current `AppConfig`:
```rust
pub struct AppConfig {
    pub workspace_path: Option<String>,
    pub theme: String,
}
```

**Step 2: Replace the entire `src-tauri/src/config.rs`**

```rust
use dirs::config_dir;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

fn default_theme() -> String { "light".to_string() }
fn default_editor_padding() -> u32 { 24 }
fn default_editor_max_width() -> u32 { 0 }
fn default_line_spacing() -> String { "normal".to_string() }
fn default_editor_font_size() -> u32 { 16 }
fn default_spell_check() -> bool { true }
fn default_auto_save() -> bool { true }
fn default_auto_save_interval() -> u32 { 30 }
fn default_reading_wpm() -> u32 { 200 }

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppConfig {
    #[serde(default)]
    pub workspace_path: Option<String>,
    #[serde(default = "default_theme")]
    pub theme: String,
    #[serde(default = "default_editor_padding")]
    pub editor_padding: u32,
    #[serde(default = "default_editor_max_width")]
    pub editor_max_width: u32,
    #[serde(default = "default_line_spacing")]
    pub line_spacing: String,
    #[serde(default)]
    pub editor_font_family: String,
    #[serde(default = "default_editor_font_size")]
    pub editor_font_size: u32,
    #[serde(default = "default_spell_check")]
    pub spell_check: bool,
    #[serde(default = "default_auto_save")]
    pub auto_save: bool,
    #[serde(default = "default_auto_save_interval")]
    pub auto_save_interval: u32,
    #[serde(default = "default_reading_wpm")]
    pub reading_wpm: u32,
}

impl Default for AppConfig {
    fn default() -> Self {
        AppConfig {
            workspace_path: None,
            theme: default_theme(),
            editor_padding: default_editor_padding(),
            editor_max_width: default_editor_max_width(),
            line_spacing: default_line_spacing(),
            editor_font_family: String::new(),
            editor_font_size: default_editor_font_size(),
            spell_check: default_spell_check(),
            auto_save: default_auto_save(),
            auto_save_interval: default_auto_save_interval(),
            reading_wpm: default_reading_wpm(),
        }
    }
}

fn config_path() -> PathBuf {
    let mut path = config_dir().unwrap_or_else(|| PathBuf::from("."));
    path.push("npad");
    path.push("config.json");
    path
}

pub fn load_config() -> AppConfig {
    let path = config_path();
    if !path.exists() {
        return AppConfig::default();
    }
    let content = fs::read_to_string(&path).unwrap_or_default();
    serde_json::from_str(&content).unwrap_or_else(|e| {
        eprintln!("npad: config parse error ({e}), using default");
        AppConfig::default()
    })
}

pub fn save_config(config: &AppConfig) -> Result<(), String> {
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let content = serde_json::to_string_pretty(config).map_err(|e| e.to_string())?;
    fs::write(&path, content).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_has_no_workspace() {
        let config = AppConfig::default();
        assert!(config.workspace_path.is_none());
        assert_eq!(config.theme, "light");
    }

    #[test]
    fn config_serializes_and_deserializes() {
        let config = AppConfig {
            workspace_path: Some("/home/user/notes".to_string()),
            theme: "dark".to_string(),
            ..AppConfig::default()
        };
        let json = serde_json::to_string(&config).unwrap();
        let restored: AppConfig = serde_json::from_str(&json).unwrap();
        assert_eq!(restored.workspace_path, Some("/home/user/notes".to_string()));
        assert_eq!(restored.theme, "dark");
    }

    #[test]
    fn new_fields_have_serde_defaults() {
        // Simulate old config JSON with only workspace_path and theme
        let old_json = r#"{"workspace_path": null, "theme": "light"}"#;
        let config: AppConfig = serde_json::from_str(old_json).unwrap();
        assert_eq!(config.editor_padding, 24);
        assert_eq!(config.editor_max_width, 0);
        assert_eq!(config.line_spacing, "normal");
        assert_eq!(config.editor_font_size, 16);
        assert!(config.spell_check);
        assert!(config.auto_save);
        assert_eq!(config.auto_save_interval, 30);
        assert_eq!(config.reading_wpm, 200);
    }
}
```

**Step 3: Add `set_config` to `src-tauri/src/commands/config_cmds.rs`**

Read the file first, then append this command:
```rust
#[tauri::command]
pub fn set_config(config: AppConfig) -> Result<(), String> {
    save_config(&config)
}
```

**Step 4: Register `set_config` in `src-tauri/src/lib.rs`**

Read `src-tauri/src/lib.rs`. Find the `invoke_handler!` macro. Add `set_config` to the list alongside the other config commands (`get_config`, `set_workspace`, `set_theme`). Also add it to the import at the top of lib.rs where config commands are imported.

Find the line that looks like:
```rust
config_cmds::get_config,
config_cmds::set_workspace,
config_cmds::set_theme,
```

Add after `set_theme`:
```rust
config_cmds::set_config,
```

**Step 5: Run Rust tests**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && PATH="$PATH:/c/Users/JULIO/.cargo/bin" cargo test --manifest-path src-tauri/Cargo.toml 2>&1 | tail -15
```
Expected: all tests pass including `new_fields_have_serde_defaults`

**Step 6: Commit**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && git add src-tauri/src/config.rs src-tauri/src/commands/config_cmds.rs src-tauri/src/lib.rs && git commit -m "feat: expand AppConfig with editor/app settings, add set_config command"
```

---

## Task 3: TypeScript Types + CSS Vars Utility + Store

**Files:**
- Modify: `src/types.ts`
- Create: `src/utils/cssVars.ts`
- Modify: `src/store/useAppStore.ts`
- Modify: `src/store/useAppStore.test.ts` (add tests)

**Step 1: Update `src/types.ts`**

Replace the `AppConfig` interface:
```typescript
export interface AppConfig {
  workspace_path: string | null;
  theme: "light" | "dark";
  editor_padding: number;       // px, default 24
  editor_max_width: number;     // px, 0 = no limit
  line_spacing: "compact" | "normal" | "relaxed";
  editor_font_family: string;   // "" = inherit
  editor_font_size: number;     // px, default 16
  spell_check: boolean;
  auto_save: boolean;
  auto_save_interval: number;   // seconds
  reading_wpm: number;
}
```

**Step 2: Create `src/utils/cssVars.ts`**

```typescript
import { AppConfig } from "../types";

const LINE_HEIGHT: Record<string, string> = {
  compact: "1.4",
  normal: "1.7",
  relaxed: "2.1",
};

export function applyCssVars(config: AppConfig) {
  const root = document.documentElement;
  root.style.setProperty("--editor-padding", `${config.editor_padding ?? 24}px`);
  root.style.setProperty(
    "--editor-max-width",
    (config.editor_max_width ?? 0) > 0 ? `${config.editor_max_width}px` : "none"
  );
  root.style.setProperty(
    "--editor-line-height",
    LINE_HEIGHT[config.line_spacing ?? "normal"] ?? "1.7"
  );
  root.style.setProperty(
    "--editor-font-family",
    config.editor_font_family || "inherit"
  );
  root.style.setProperty("--editor-font-size", `${config.editor_font_size ?? 16}px`);
}
```

**Step 3: Update `src/store/useAppStore.ts`**

Read the file. Make these changes:

a) Add `applyCssVars` import at the top:
```typescript
import { applyCssVars } from "../utils/cssVars";
```

b) Add to the `AppStore` interface (after `toggleTheme`):
```typescript
updateConfig: (partial: Partial<AppConfig>) => void;
isSettingsOpen: boolean;
toggleSettings: () => void;
```

c) Add implementations (after `toggleTheme` implementation):
```typescript
updateConfig: (partial) => {
  const next = { ...get().config, ...partial };
  if (partial.theme !== undefined) {
    document.documentElement.classList.toggle("dark", partial.theme === "dark");
    invoke("set_theme", { theme: partial.theme }).catch(console.error);
  }
  applyCssVars(next);
  invoke("set_config", { config: next }).catch(console.error);
  set({ config: next });
},

isSettingsOpen: false,
toggleSettings: () => set((s) => ({ isSettingsOpen: !s.isSettingsOpen })),
```

**Step 4: Write tests in `src/store/useAppStore.test.ts`**

Read the existing test file first. Add these tests at the end of the describe block:

```typescript
it("toggleSettings flips isSettingsOpen", () => {
  const store = useAppStore.getState();
  expect(store.isSettingsOpen).toBe(false);
  store.toggleSettings();
  expect(useAppStore.getState().isSettingsOpen).toBe(true);
  store.toggleSettings();
  expect(useAppStore.getState().isSettingsOpen).toBe(false);
});

it("updateConfig merges partial config", () => {
  const store = useAppStore.getState();
  store.updateConfig({ editor_padding: 40, line_spacing: "relaxed" });
  const updated = useAppStore.getState().config;
  expect(updated.editor_padding).toBe(40);
  expect(updated.line_spacing).toBe("relaxed");
  // Other fields unchanged
  expect(updated.theme).toBe(useAppStore.getState().config.theme);
});
```

**Step 5: Run tests**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && npx vitest run 2>&1 | tail -10
```
Expected: all tests pass

**Step 6: Commit**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && git add src/types.ts src/utils/cssVars.ts src/store/useAppStore.ts src/store/useAppStore.test.ts && git commit -m "feat: add AppConfig fields to TS types, cssVars utility, store updateConfig"
```

---

## Task 4: EditorPane CSS Variables + Startup Application

**Files:**
- Modify: `src/components/EditorPane/EditorPane.css`
- Modify: `src/hooks/useTauriInit.ts`
- Modify: `src/components/EditorPane/EditorPane.tsx`
- Modify: `src/hooks/useAutoSave.ts`

**Step 1: Update `src/components/EditorPane/EditorPane.css`**

Read the file. Replace the `.ProseMirror` base rule (currently `padding: 1.5rem; outline: none;`):

```css
.ProseMirror {
  min-height: calc(100vh - 140px);
  padding: var(--editor-padding, 1.5rem);
  max-width: var(--editor-max-width, none);
  line-height: var(--editor-line-height, 1.7);
  font-family: var(--editor-font-family, inherit);
  font-size: var(--editor-font-size, 16px);
  margin: 0 auto;
  outline: none;
}
```

**Step 2: Update `src/hooks/useTauriInit.ts`**

Add import at top:
```typescript
import { applyCssVars } from "../utils/cssVars";
```

In the `.then((config) => {` callback, after `document.documentElement.classList.toggle(...)`, add:
```typescript
applyCssVars(config);
```

**Step 3: Add spell_check effect to `src/components/EditorPane/EditorPane.tsx`**

Read the file. The component already has a `useEffect` for syncing content. Add another `useEffect` after it:

```typescript
const { config } = useAppStore(); // add config to the existing useAppStore destructure

// Apply spell_check to editor DOM
useEffect(() => {
  if (!editor) return;
  editor.view.dom.setAttribute("spellcheck", (config.spell_check ?? true) ? "true" : "false");
}, [editor, config.spell_check]);
```

**Step 4: Update `src/hooks/useAutoSave.ts`**

Replace the entire file:
```typescript
import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/useAppStore";

export function useAutoSave(tabId: string, content: string) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { tabs, markDirty, config } = useAppStore();

  useEffect(() => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab?.isDirty || !tab.path) return;
    if (!(config.auto_save ?? true)) return;

    const intervalMs = (config.auto_save_interval ?? 30) * 1000;

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        await invoke("write_file", { path: tab.path, content });
        markDirty(tabId, false);
      } catch (err) {
        console.error("Auto-save failed:", err);
      }
    }, intervalMs);

    return () => clearTimeout(timerRef.current);
  }, [content, tabId, config.auto_save, config.auto_save_interval]);
}
```

**Step 5: Run tests and build**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && npx vitest run 2>&1 | tail -6 && npm run build 2>&1 | tail -4
```
Expected: all tests pass, build succeeds

**Step 6: Commit**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && git add src/components/EditorPane/EditorPane.css src/hooks/useTauriInit.ts src/components/EditorPane/EditorPane.tsx src/hooks/useAutoSave.ts && git commit -m "feat: apply CSS variables to editor, respect auto_save config"
```

---

## Task 5: SettingsPanel Component

**Files:**
- Create: `src/components/SettingsPanel/SettingsPanel.tsx`

**Step 1: Create the file**

Create `src/components/SettingsPanel/SettingsPanel.tsx` with this full content:

```tsx
import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../../store/useAppStore";

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm text-gray-700 dark:text-gray-300 shrink-0">{label}</span>
      <div className="flex items-center gap-2 flex-wrap justify-end">{children}</div>
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onChange(!value)}
      title={value ? "Ativado" : "Desativado"}
      className={[
        "w-10 h-5 rounded-full transition-colors relative shrink-0",
        value ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-600",
      ].join(" ")}
    >
      <span
        className={[
          "block w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform shadow-sm",
          value ? "translate-x-5" : "translate-x-0.5",
        ].join(" ")}
      />
    </button>
  );
}

const FONT_FAMILIES = [
  { label: "Padrão", value: "" },
  { label: "Inter", value: "Inter, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Verdana", value: "Verdana, sans-serif" },
  { label: "Courier New", value: "'Courier New', monospace" },
  { label: "Times New Roman", value: "'Times New Roman', serif" },
];

const FONT_SIZES = [12, 13, 14, 15, 16, 17, 18, 20, 22, 24];

const SELECT_CLASS =
  "text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300";

const NUMBER_CLASS =
  "w-16 text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300";

export function SettingsPanel() {
  const { isSettingsOpen, toggleSettings, config, updateConfig } = useAppStore();

  // Escape to close
  useEffect(() => {
    if (!isSettingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggleSettings();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSettingsOpen]);

  return (
    <>
      {/* Backdrop — closes panel on click */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[9998]" onMouseDown={toggleSettings} />
      )}

      {/* Panel */}
      <div
        className={[
          "fixed top-0 right-0 h-screen w-80 z-[9999] flex flex-col",
          "bg-white/85 dark:bg-[#1e1e1e]/90",
          "backdrop-blur-xl backdrop-saturate-[180%]",
          "border-l border-white/20 dark:border-white/10",
          "shadow-2xl",
          "transition-transform duration-300 ease-in-out",
          isSettingsOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200/50 dark:border-gray-700/50 shrink-0">
          <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
            ⚙ Configurações
          </span>
          <button
            onClick={toggleSettings}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-1 text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-6">

          {/* ── APARÊNCIA ─────────────────────── */}
          <section>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Aparência
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              <SettingRow label="Tema">
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    updateConfig({ theme: config.theme === "dark" ? "light" : "dark" })
                  }
                  className="text-sm px-3 py-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  {config.theme === "dark" ? "☀ Claro" : "🌙 Escuro"}
                </button>
              </SettingRow>

              <SettingRow label={`Padding (${config.editor_padding ?? 24}px)`}>
                <input
                  type="range" min={0} max={80} step={4}
                  value={config.editor_padding ?? 24}
                  onChange={(e) => updateConfig({ editor_padding: +e.target.value })}
                  className="w-28 accent-blue-500"
                />
              </SettingRow>

              <SettingRow label="Largura máx.">
                <input
                  type="number" min={0} max={1400} step={40}
                  value={config.editor_max_width ?? 0}
                  onChange={(e) => updateConfig({ editor_max_width: +e.target.value })}
                  className={NUMBER_CLASS}
                />
                <span className="text-xs text-gray-400">px (0 = livre)</span>
              </SettingRow>

              <SettingRow label="Espaçamento">
                <div className="flex gap-1">
                  {(["compact", "normal", "relaxed"] as const).map((v) => (
                    <button
                      key={v}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => updateConfig({ line_spacing: v })}
                      className={[
                        "text-xs px-2 py-1 rounded border transition-colors",
                        (config.line_spacing ?? "normal") === v
                          ? "bg-blue-500 text-white border-blue-500"
                          : "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700",
                      ].join(" ")}
                    >
                      {v === "compact" ? "Comp." : v === "normal" ? "Normal" : "Amplo"}
                    </button>
                  ))}
                </div>
              </SettingRow>
            </div>
          </section>

          {/* ── EDITOR ───────────────────────── */}
          <section>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Editor
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              <SettingRow label="Fonte">
                <select
                  value={config.editor_font_family ?? ""}
                  onChange={(e) => updateConfig({ editor_font_family: e.target.value })}
                  className={SELECT_CLASS}
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </SettingRow>

              <SettingRow label="Tamanho">
                <select
                  value={config.editor_font_size ?? 16}
                  onChange={(e) => updateConfig({ editor_font_size: +e.target.value })}
                  className={SELECT_CLASS}
                >
                  {FONT_SIZES.map((s) => (
                    <option key={s} value={s}>{s}px</option>
                  ))}
                </select>
              </SettingRow>

              <SettingRow label="Verificação ort.">
                <Toggle
                  value={config.spell_check ?? true}
                  onChange={(v) => updateConfig({ spell_check: v })}
                />
              </SettingRow>
            </div>
          </section>

          {/* ── APP ──────────────────────────── */}
          <section>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              App
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              <SettingRow label="Auto-save">
                <Toggle
                  value={config.auto_save ?? true}
                  onChange={(v) => updateConfig({ auto_save: v })}
                />
              </SettingRow>

              {(config.auto_save ?? true) && (
                <SettingRow label="Intervalo (s)">
                  <input
                    type="number" min={5} max={300}
                    value={config.auto_save_interval ?? 30}
                    onChange={(e) =>
                      updateConfig({ auto_save_interval: Math.max(5, +e.target.value) })
                    }
                    className={NUMBER_CLASS}
                  />
                </SettingRow>
              )}

              <SettingRow label="WPM de leitura">
                <input
                  type="number" min={50} max={1000}
                  value={config.reading_wpm ?? 200}
                  onChange={(e) =>
                    updateConfig({ reading_wpm: Math.max(50, +e.target.value) })
                  }
                  className={NUMBER_CLASS}
                />
              </SettingRow>

              <SettingRow label="Workspace">
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={async () => {
                    const path = await invoke<string | null>("pick_directory").catch(() => null);
                    if (path) updateConfig({ workspace_path: path });
                  }}
                  className="text-sm px-3 py-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  Alterar pasta…
                </button>
              </SettingRow>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
```

**Step 2: Build**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && npm run build 2>&1 | tail -4
```

**Step 3: Commit**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && git add src/components/SettingsPanel/SettingsPanel.tsx && git commit -m "feat: add SettingsPanel slide-in component with Mica effect"
```

---

## Task 6: Wiring — StatusBar + App.tsx + StatusBar reading_wpm

**Files:**
- Modify: `src/components/StatusBar/StatusBar.tsx`
- Modify: `src/App.tsx`

**Step 1: Update `src/components/StatusBar/StatusBar.tsx`**

Read the file. Make these changes:

a) Add `toggleSettings` to the `useAppStore()` destructure:
```typescript
const { tabs, activeTabId, config, toggleTheme, toggleSettings } = useAppStore();
```

b) In the `useMemo` that calculates `stats`, find `Math.ceil(words / 200)` and change to:
```typescript
const readingTime = Math.max(1, Math.ceil(words / (config.reading_wpm ?? 200)));
```

c) Add `config.reading_wpm` to the `useMemo` dependency array:
```typescript
}, [activeTab?.content, config.reading_wpm]);
```

d) Add ⚙ button **before** the theme toggle button in BOTH render branches (empty state and active tab state). Place it immediately before `{config.theme === "dark" ? "☀" : "🌙"}` button:

```tsx
<button
  onClick={toggleSettings}
  title="Configurações"
  className="px-1.5 py-0.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
>
  ⚙
</button>
```

**Step 2: Update `src/App.tsx`**

Read the file. Make these changes:

a) Add import:
```typescript
import { SettingsPanel } from "./components/SettingsPanel/SettingsPanel";
```

b) In the main return (non-zen layout), add `<SettingsPanel />` right before the closing `</div>`:
```tsx
return (
  <div className="flex flex-col h-screen ...">
    <div className="flex flex-1 overflow-hidden">
      {isSidebarVisible && (...)}
      <SplitView />
    </div>
    <StatusBar />
    <SettingsPanel />   {/* ADD THIS */}
  </div>
);
```

**Step 3: Run tests and build**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && npx vitest run 2>&1 | tail -8 && npm run build 2>&1 | tail -4
```
Expected: all tests pass, `✓ built in ...s`

**Step 4: Commit**
```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD && git add src/components/StatusBar/StatusBar.tsx src/App.tsx && git commit -m "feat: wire SettingsPanel to StatusBar gear icon and App.tsx"
```

---

## Verification

After all tasks complete:
1. Build passes: `npm run build`
2. All 22+ tests pass: `npx vitest run`
3. App runs: `PATH="$PATH:/c/Users/JULIO/.cargo/bin" npm run tauri dev`
4. Manual test: Select text → FloatingToolbar shows with Mica glass effect
5. Manual test: Click ⚙ in StatusBar → panel slides in from right
6. Manual test: Adjust padding slider → editor padding changes in real time
7. Manual test: Toggle dark mode in panel → theme switches
8. Manual test: Close panel with Escape or backdrop click
9. Manual test: Restart app → settings persist
