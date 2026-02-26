# N-PAD Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build N-PAD, a modern Windows notepad with Tauri 2 + React 19 + TailwindCSS 4 + TipTap 2, supporting multi-file management, inline Markdown rendering, financial detection, and rich text features.

**Architecture:** Tauri 2 shell with Rust backend handling filesystem/dialogs/file-watching via IPC commands, React 19 frontend with TipTap 2 as the editor engine and Zustand for global state. All notes stored as `.md` files with optional HTML inline for highlights.

**Tech Stack:** Tauri 2, Rust (notify, serde_json), React 19, TailwindCSS 4, TipTap 2, Zustand, Vite 6

---

## Prerequisites (verify before starting)

```bash
node --version    # >= 20
cargo --version   # >= 1.75
rustup target list --installed | grep x86_64-pc-windows-msvc
```

If Rust target missing: `rustup target add x86_64-pc-windows-msvc`

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `vite.config.ts`, `tailwind.config.ts`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`

**Step 1: Scaffold Tauri 2 + React + TypeScript project**

```bash
cd C:/Users/JULIO/Documents/Dev/N-PAD
npm create tauri-app@latest . -- --template react-ts --manager npm
```

When prompted:
- App name: `n-pad`
- Window title: `N-PAD`
- Accept defaults for the rest

**Step 2: Install frontend dependencies**

```bash
npm install @tiptap/react @tiptap/pm @tiptap/starter-kit \
  @tiptap/extension-highlight @tiptap/extension-text-style \
  @tiptap/extension-color @tiptap/extension-typography \
  @tiptap/extension-placeholder @tiptap/extension-heading \
  @tiptap/extension-bullet-list @tiptap/extension-ordered-list \
  @tiptap/extension-task-list @tiptap/extension-task-item \
  @tiptap/extension-table @tiptap/extension-table-row \
  @tiptap/extension-table-cell @tiptap/extension-table-header \
  @tiptap/extension-link @tiptap/extension-image \
  @tiptap/extension-horizontal-rule @tiptap/extension-code-block \
  @tiptap/extension-underline \
  zustand \
  @tauri-apps/api @tauri-apps/plugin-dialog @tauri-apps/plugin-fs \
  @tauri-apps/plugin-shell
```

**Step 3: Install TailwindCSS 4**

```bash
npm install -D tailwindcss @tailwindcss/vite
```

**Step 4: Install dev dependencies**

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom \
  @testing-library/user-event jsdom @vitejs/plugin-react
```

**Step 5: Add Rust dependencies to `src-tauri/Cargo.toml`**

Replace the `[dependencies]` section:

```toml
[dependencies]
tauri = { version = "2", features = ["protocol-asset"] }
tauri-plugin-dialog = "2"
tauri-plugin-fs = "2"
tauri-plugin-shell = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
notify = "6"
dirs = "5"

[dev-dependencies]
tempfile = "3"
```

**Step 6: Update `vite.config.ts`**

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  envPrefix: ["VITE_", "TAURI_ENV_*"],
  build: {
    target: "chrome105",
    minify: !process.env.TAURI_ENV_DEBUG ? "esbuild" : false,
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
```

**Step 7: Create `src/index.css`**

```css
@import "tailwindcss";

:root {
  --sidebar-width: 240px;
  --toolbar-height: 40px;
  --tabbar-height: 36px;
  --statusbar-height: 24px;
}

* { box-sizing: border-box; }
body { margin: 0; font-family: 'Segoe UI', system-ui, sans-serif; }
```

**Step 8: Update `src-tauri/tauri.conf.json` — add plugins and permissions**

In the `bundle` section ensure `identifier` is `"com.npad.app"`. Add to the root:

```json
{
  "app": {
    "windows": [{
      "title": "N-PAD",
      "width": 1200,
      "height": 800,
      "minWidth": 800,
      "minHeight": 500,
      "decorations": true
    }]
  },
  "plugins": {
    "dialog": {},
    "fs": {
      "scope": ["**"]
    }
  }
}
```

**Step 9: Verify build works**

```bash
npm run tauri dev
```

Expected: App window opens with default Tauri React template. Close it.

**Step 10: Commit**

```bash
git init
git add .
git commit -m "feat: scaffold Tauri 2 + React 19 + TailwindCSS 4 project"
```

---

## Task 2: Rust Backend — Config

**Files:**
- Create: `src-tauri/src/config.rs`
- Modify: `src-tauri/src/lib.rs`

**Step 1: Write test for config**

Create `src-tauri/src/config.rs`:

```rust
use dirs::config_dir;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppConfig {
    pub workspace_path: Option<String>,
    pub theme: String,
}

impl Default for AppConfig {
    fn default() -> Self {
        AppConfig {
            workspace_path: None,
            theme: "light".to_string(),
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
    serde_json::from_str(&content).unwrap_or_default()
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
    use tempfile::tempdir;

    #[test]
    fn default_config_has_no_workspace() {
        let config = AppConfig::default();
        assert!(config.workspace_path.is_none());
        assert_eq!(config.theme, "light");
    }
}
```

**Step 2: Create Tauri commands for config**

Create `src-tauri/src/commands/mod.rs`:

```rust
pub mod config_cmds;
pub mod fs_cmds;
pub mod dialog_cmds;
pub mod watcher_cmds;
```

Create `src-tauri/src/commands/config_cmds.rs`:

```rust
use crate::config::{load_config, save_config, AppConfig};

#[tauri::command]
pub fn get_config() -> AppConfig {
    load_config()
}

#[tauri::command]
pub fn set_workspace(path: String) -> Result<(), String> {
    let mut config = load_config();
    config.workspace_path = Some(path);
    save_config(&config)
}

#[tauri::command]
pub fn set_theme(theme: String) -> Result<(), String> {
    let mut config = load_config();
    config.theme = theme;
    save_config(&config)
}
```

**Step 3: Run config tests**

```bash
cd src-tauri && cargo test config -- --nocapture
```

Expected: `test config::tests::default_config_has_no_workspace ... ok`

**Step 4: Commit**

```bash
cd ..
git add src-tauri/src/config.rs src-tauri/src/commands/
git commit -m "feat: add app config persistence (workspace path, theme)"
```

---

## Task 3: Rust Backend — Filesystem Commands

**Files:**
- Create: `src-tauri/src/commands/fs_cmds.rs`

**Step 1: Write filesystem commands with tests**

Create `src-tauri/src/commands/fs_cmds.rs`:

```rust
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub children: Option<Vec<FileEntry>>,
}

#[tauri::command]
pub fn list_dir(path: String) -> Result<Vec<FileEntry>, String> {
    let dir = Path::new(&path);
    if !dir.is_dir() {
        return Err(format!("Not a directory: {}", path));
    }
    let mut entries: Vec<FileEntry> = fs::read_dir(dir)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok())
        .map(|entry| {
            let p = entry.path();
            let is_dir = p.is_dir();
            FileEntry {
                name: p.file_name().unwrap_or_default().to_string_lossy().to_string(),
                path: p.to_string_lossy().to_string(),
                is_dir,
                children: if is_dir { Some(vec![]) } else { None },
            }
        })
        .collect();
    entries.sort_by(|a, b| {
        match (a.is_dir, b.is_dir) {
            (true, false) => std::cmp::Ordering::Less,
            (false, true) => std::cmp::Ordering::Greater,
            _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
        }
    });
    Ok(entries)
}

#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn write_file(path: String, content: String) -> Result<(), String> {
    if let Some(parent) = Path::new(&path).parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    // Auto-backup before overwrite
    if Path::new(&path).exists() {
        let bak = format!("{}.bak", path);
        let _ = fs::copy(&path, &bak);
    }
    fs::write(&path, content).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_file(path: String) -> Result<(), String> {
    if Path::new(&path).exists() {
        return Err(format!("File already exists: {}", path));
    }
    if let Some(parent) = Path::new(&path).parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&path, "").map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_dir_cmd(path: String) -> Result<(), String> {
    fs::create_dir_all(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_entry(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if p.is_dir() {
        fs::remove_dir_all(p).map_err(|e| e.to_string())
    } else {
        fs::remove_file(p).map_err(|e| e.to_string())
    }
}

#[tauri::command]
pub fn rename_entry(old_path: String, new_path: String) -> Result<(), String> {
    fs::rename(&old_path, &new_path).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn write_and_read_file() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("test.md").to_string_lossy().to_string();
        write_file(path.clone(), "# Hello".to_string()).unwrap();
        let content = read_file(path).unwrap();
        assert_eq!(content, "# Hello");
    }

    #[test]
    fn list_dir_sorts_dirs_first() {
        let dir = tempdir().unwrap();
        let file_path = dir.path().join("a-file.md").to_string_lossy().to_string();
        let sub_dir = dir.path().join("z-folder");
        fs::create_dir(&sub_dir).unwrap();
        write_file(file_path, "".to_string()).unwrap();
        let entries = list_dir(dir.path().to_string_lossy().to_string()).unwrap();
        assert!(entries[0].is_dir, "First entry should be directory");
    }

    #[test]
    fn create_and_delete_file() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("note.md").to_string_lossy().to_string();
        create_file(path.clone()).unwrap();
        assert!(Path::new(&path).exists());
        delete_entry(path.clone()).unwrap();
        assert!(!Path::new(&path).exists());
    }
}
```

**Step 2: Run filesystem tests**

```bash
cd src-tauri && cargo test fs_cmds -- --nocapture
```

Expected: 3 tests pass.

**Step 3: Commit**

```bash
cd ..
git add src-tauri/src/commands/fs_cmds.rs
git commit -m "feat: add Rust filesystem commands (CRUD + list + auto-backup)"
```

---

## Task 4: Rust Backend — Native Dialog + File Watcher

**Files:**
- Create: `src-tauri/src/commands/dialog_cmds.rs`
- Create: `src-tauri/src/commands/watcher_cmds.rs`
- Modify: `src-tauri/src/lib.rs`

**Step 1: Create dialog commands**

Create `src-tauri/src/commands/dialog_cmds.rs`:

```rust
use tauri_plugin_dialog::DialogExt;
use tauri::AppHandle;

#[tauri::command]
pub async fn pick_directory(app: AppHandle) -> Option<String> {
    app.dialog()
        .file()
        .pick_folder()
        .blocking_pick()
        .map(|p| p.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn save_file_dialog(app: AppHandle, default_name: String) -> Option<String> {
    app.dialog()
        .file()
        .add_filter("Markdown", &["md"])
        .set_file_name(&default_name)
        .save_file()
        .blocking_pick()
        .map(|p| p.to_string_lossy().to_string())
}
```

**Step 2: Create file watcher**

Create `src-tauri/src/commands/watcher_cmds.rs`:

```rust
use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use std::sync::Mutex;
use std::path::Path;
use tauri::{AppHandle, Emitter, Manager, State};

pub struct WatcherState(pub Mutex<Option<RecommendedWatcher>>);

#[tauri::command]
pub fn start_watcher(
    path: String,
    app: AppHandle,
    state: State<WatcherState>,
) -> Result<(), String> {
    let app_clone = app.clone();
    let mut watcher = notify::recommended_watcher(move |res: notify::Result<Event>| {
        if let Ok(event) = res {
            match event.kind {
                EventKind::Modify(_) | EventKind::Create(_) | EventKind::Remove(_) => {
                    for path in &event.paths {
                        if path.extension().map_or(false, |e| e == "md") {
                            let _ = app_clone.emit("file-changed", path.to_string_lossy().to_string());
                        }
                    }
                }
                _ => {}
            }
        }
    }).map_err(|e| e.to_string())?;

    watcher.watch(Path::new(&path), RecursiveMode::Recursive)
        .map_err(|e| e.to_string())?;

    *state.0.lock().unwrap() = Some(watcher);
    Ok(())
}

#[tauri::command]
pub fn stop_watcher(state: State<WatcherState>) {
    *state.0.lock().unwrap() = None;
}
```

**Step 3: Wire everything into `src-tauri/src/lib.rs`**

Replace `src-tauri/src/lib.rs` content:

```rust
mod commands;
mod config;

use commands::{config_cmds::*, dialog_cmds::*, fs_cmds::*, watcher_cmds::*};

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .manage(WatcherState(std::sync::Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![
            get_config,
            set_workspace,
            set_theme,
            list_dir,
            read_file,
            write_file,
            create_file,
            create_dir_cmd,
            delete_entry,
            rename_entry,
            pick_directory,
            save_file_dialog,
            start_watcher,
            stop_watcher,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

**Step 4: Verify Rust compiles**

```bash
cd src-tauri && cargo build 2>&1 | tail -5
```

Expected: `Finished dev [unoptimized + debuginfo]`

**Step 5: Commit**

```bash
cd ..
git add src-tauri/src/
git commit -m "feat: add dialog commands and filesystem watcher (Rust backend complete)"
```

---

## Task 5: Zustand Store

**Files:**
- Create: `src/store/useAppStore.ts`
- Create: `src/types.ts`

**Step 1: Create types**

Create `src/types.ts`:

```typescript
export interface Tab {
  id: string;
  path: string;
  title: string;
  content: string;
  isDirty: boolean;
}

export interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  children?: FileEntry[];
}

export interface AppConfig {
  workspace_path: string | null;
  theme: string;
}

export interface MoneyMatch {
  value: number;
  raw: string;
}
```

**Step 2: Create the Zustand store**

Create `src/store/useAppStore.ts`:

```typescript
import { create } from "zustand";
import { Tab, FileEntry, AppConfig } from "../types";

interface AppStore {
  // Config
  config: AppConfig;
  setConfig: (config: AppConfig) => void;
  setWorkspacePath: (path: string) => void;

  // File tree
  fileTree: FileEntry[];
  setFileTree: (tree: FileEntry[]) => void;

  // Tabs
  tabs: Tab[];
  activeTabId: string | null;
  splitTabId: string | null;
  isSplitView: boolean;

  openTab: (tab: Omit<Tab, "isDirty">) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  setSplitTab: (id: string | null) => void;
  toggleSplitView: () => void;
  markDirty: (id: string, dirty: boolean) => void;
  updateTabContent: (id: string, content: string) => void;
  updateTabPath: (id: string, newPath: string) => void;

  // UI state
  isSidebarVisible: boolean;
  isZenMode: boolean;
  toggleSidebar: () => void;
  toggleZenMode: () => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  config: { workspace_path: null, theme: "light" },
  setConfig: (config) => set({ config }),
  setWorkspacePath: (path) =>
    set((s) => ({ config: { ...s.config, workspace_path: path } })),

  fileTree: [],
  setFileTree: (fileTree) => set({ fileTree }),

  tabs: [],
  activeTabId: null,
  splitTabId: null,
  isSplitView: false,

  openTab: (tab) =>
    set((s) => {
      const existing = s.tabs.find((t) => t.path === tab.path);
      if (existing) return { activeTabId: existing.id };
      const newTab: Tab = { ...tab, isDirty: false };
      return { tabs: [...s.tabs, newTab], activeTabId: newTab.id };
    }),

  closeTab: (id) =>
    set((s) => {
      const newTabs = s.tabs.filter((t) => t.id !== id);
      const newActive =
        s.activeTabId === id
          ? newTabs[newTabs.length - 1]?.id ?? null
          : s.activeTabId;
      const newSplit = s.splitTabId === id ? null : s.splitTabId;
      return {
        tabs: newTabs,
        activeTabId: newActive,
        splitTabId: newSplit,
        isSplitView: newSplit ? s.isSplitView : false,
      };
    }),

  setActiveTab: (id) => set({ activeTabId: id }),
  setSplitTab: (id) => set({ splitTabId: id, isSplitView: !!id }),
  toggleSplitView: () =>
    set((s) => ({ isSplitView: !s.isSplitView, splitTabId: null })),

  markDirty: (id, dirty) =>
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, isDirty: dirty } : t)),
    })),

  updateTabContent: (id, content) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id ? { ...t, content, isDirty: true } : t
      ),
    })),

  updateTabPath: (id, newPath) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.id === id
          ? {
              ...t,
              path: newPath,
              title: newPath.split(/[\\/]/).pop() ?? newPath,
            }
          : t
      ),
    })),

  isSidebarVisible: true,
  isZenMode: false,
  toggleSidebar: () => set((s) => ({ isSidebarVisible: !s.isSidebarVisible })),
  toggleZenMode: () => set((s) => ({ isZenMode: !s.isZenMode })),
}));
```

**Step 3: Write Zustand store tests**

Create `src/store/useAppStore.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { useAppStore } from "./useAppStore";

beforeEach(() => {
  useAppStore.setState({
    tabs: [],
    activeTabId: null,
    splitTabId: null,
    isSplitView: false,
  });
});

describe("tabs", () => {
  it("opens a new tab", () => {
    useAppStore.getState().openTab({
      id: "1",
      path: "/notes/test.md",
      title: "test.md",
      content: "# Hello",
    });
    expect(useAppStore.getState().tabs).toHaveLength(1);
    expect(useAppStore.getState().activeTabId).toBe("1");
  });

  it("does not duplicate open tab", () => {
    const open = useAppStore.getState().openTab;
    open({ id: "1", path: "/notes/test.md", title: "test.md", content: "" });
    open({ id: "2", path: "/notes/test.md", title: "test.md", content: "" });
    expect(useAppStore.getState().tabs).toHaveLength(1);
  });

  it("closes a tab and updates active", () => {
    useAppStore.getState().openTab({ id: "1", path: "/a.md", title: "a.md", content: "" });
    useAppStore.getState().openTab({ id: "2", path: "/b.md", title: "b.md", content: "" });
    useAppStore.getState().closeTab("2");
    expect(useAppStore.getState().tabs).toHaveLength(1);
    expect(useAppStore.getState().activeTabId).toBe("1");
  });

  it("marks tab as dirty", () => {
    useAppStore.getState().openTab({ id: "1", path: "/a.md", title: "a.md", content: "" });
    useAppStore.getState().markDirty("1", true);
    expect(useAppStore.getState().tabs[0].isDirty).toBe(true);
  });
});
```

**Step 4: Configure vitest in `vite.config.ts`**

Add to `vite.config.ts` inside `defineConfig`:

```typescript
test: {
  globals: true,
  environment: "jsdom",
  setupFiles: ["./src/test-setup.ts"],
},
```

Create `src/test-setup.ts`:

```typescript
import "@testing-library/jest-dom";
```

**Step 5: Run store tests**

```bash
npm run test -- --run
```

Expected: 4 tests pass.

**Step 6: Commit**

```bash
git add src/types.ts src/store/ src/test-setup.ts vite.config.ts
git commit -m "feat: add Zustand store with tabs, file tree, and UI state"
```

---

## Task 6: App Shell & Welcome Screen

**Files:**
- Modify: `src/App.tsx`
- Create: `src/components/WelcomeScreen.tsx`
- Create: `src/hooks/useTauriInit.ts`

**Step 1: Create the initialization hook**

Create `src/hooks/useTauriInit.ts`:

```typescript
import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { AppConfig } from "../types";
import { useAppStore } from "../store/useAppStore";

export function useTauriInit() {
  const { setConfig } = useAppStore();

  useEffect(() => {
    invoke<AppConfig>("get_config").then((config) => {
      setConfig(config);
    });
  }, []);
}
```

**Step 2: Create WelcomeScreen**

Create `src/components/WelcomeScreen.tsx`:

```tsx
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/useAppStore";

export function WelcomeScreen() {
  const { setWorkspacePath } = useAppStore();

  async function handleChooseWorkspace() {
    const path = await invoke<string | null>("pick_directory");
    if (path) {
      await invoke("set_workspace", { path });
      setWorkspacePath(path);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-50 gap-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">N-PAD</h1>
        <p className="text-gray-500 text-lg">Bloco de notas moderno e poderoso</p>
      </div>
      <button
        onClick={handleChooseWorkspace}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
      >
        Escolher pasta de trabalho
      </button>
      <p className="text-sm text-gray-400">
        Todas as suas notas ficam salvas como arquivos .md
      </p>
    </div>
  );
}
```

**Step 3: Update `src/App.tsx`**

```tsx
import { useTauriInit } from "./hooks/useTauriInit";
import { useAppStore } from "./store/useAppStore";
import { WelcomeScreen } from "./components/WelcomeScreen";
import "./index.css";

function App() {
  useTauriInit();
  const workspacePath = useAppStore((s) => s.config.workspace_path);

  if (!workspacePath) {
    return <WelcomeScreen />;
  }

  return (
    <div className="flex flex-col h-screen bg-white text-gray-900">
      {/* Toolbar placeholder */}
      <div className="h-10 bg-gray-100 border-b border-gray-200 flex items-center px-2 text-sm text-gray-500">
        Toolbar — em breve
      </div>
      {/* Main area placeholder */}
      <div className="flex flex-1 overflow-hidden">
        <div className="w-60 border-r border-gray-200 text-sm text-gray-500 p-2">
          Sidebar — em breve
        </div>
        <div className="flex-1 p-4 text-sm text-gray-500">
          Editor — em breve
        </div>
      </div>
    </div>
  );
}

export default App;
```

**Step 4: Run dev and verify welcome screen**

```bash
npm run tauri dev
```

Expected: Welcome screen with "Escolher pasta de trabalho" button. Click it — native folder picker opens. After selection, layout skeleton appears.

**Step 5: Commit**

```bash
git add src/App.tsx src/components/WelcomeScreen.tsx src/hooks/useTauriInit.ts
git commit -m "feat: add welcome screen with workspace picker and app shell"
```

---

## Task 7: Sidebar Component

**Files:**
- Create: `src/components/Sidebar/Sidebar.tsx`
- Create: `src/components/Sidebar/FileTreeNode.tsx`
- Create: `src/hooks/useFileTree.ts`

**Step 1: Create the file tree hook**

Create `src/hooks/useFileTree.ts`:

```typescript
import { useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { FileEntry } from "../types";
import { useAppStore } from "../store/useAppStore";

export function useFileTree() {
  const { config, setFileTree } = useAppStore();

  const refresh = useCallback(async () => {
    if (!config.workspace_path) return;
    const entries = await invoke<FileEntry[]>("list_dir", {
      path: config.workspace_path,
    });
    setFileTree(entries);
  }, [config.workspace_path]);

  return { refresh };
}
```

**Step 2: Create FileTreeNode**

Create `src/components/Sidebar/FileTreeNode.tsx`:

```tsx
import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { FileEntry } from "../../types";
import { useAppStore } from "../../store/useAppStore";
import { useFileTree } from "../../hooks/useFileTree";

interface Props {
  entry: FileEntry;
  depth?: number;
}

export function FileTreeNode({ entry, depth = 0 }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [children, setChildren] = useState<FileEntry[]>([]);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(entry.name);
  const { openTab, tabs } = useAppStore();
  const { refresh } = useFileTree();

  async function handleClick() {
    if (entry.is_dir) {
      setIsOpen((prev) => !prev);
      if (!isOpen) {
        const sub = await invoke<FileEntry[]>("list_dir", { path: entry.path });
        setChildren(sub);
      }
    } else {
      const existingTab = tabs.find((t) => t.path === entry.path);
      if (existingTab) {
        useAppStore.getState().setActiveTab(existingTab.id);
        return;
      }
      const content = await invoke<string>("read_file", { path: entry.path });
      openTab({
        id: crypto.randomUUID(),
        path: entry.path,
        title: entry.name,
        content,
      });
    }
  }

  async function handleRename() {
    const dir = entry.path.substring(0, entry.path.lastIndexOf("/") + 1) ||
                entry.path.substring(0, entry.path.lastIndexOf("\\") + 1);
    const newPath = dir + renameValue + (entry.is_dir ? "" : "");
    await invoke("rename_entry", { oldPath: entry.path, newPath });
    setIsRenaming(false);
    refresh();
  }

  async function handleDelete() {
    if (confirm(`Deletar "${entry.name}"?`)) {
      await invoke("delete_entry", { path: entry.path });
      refresh();
    }
  }

  return (
    <div style={{ paddingLeft: `${depth * 12}px` }}>
      <div
        className="flex items-center gap-1 px-1 py-0.5 rounded hover:bg-gray-100 cursor-pointer group text-sm"
        onClick={handleClick}
      >
        <span className="text-xs select-none">
          {entry.is_dir ? (isOpen ? "▾" : "▸") : ""}
        </span>
        <span>{entry.is_dir ? "📁" : "📄"}</span>
        {isRenaming ? (
          <input
            className="text-xs border rounded px-1 flex-1 outline-none"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => e.key === "Enter" && handleRename()}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 truncate">{entry.name}</span>
        )}
        <span className="hidden group-hover:flex gap-1 text-gray-400">
          <button
            className="hover:text-gray-700 text-xs px-0.5"
            onClick={(e) => { e.stopPropagation(); setIsRenaming(true); }}
            title="Renomear"
          >✏️</button>
          <button
            className="hover:text-red-500 text-xs px-0.5"
            onClick={(e) => { e.stopPropagation(); handleDelete(); }}
            title="Deletar"
          >🗑️</button>
        </span>
      </div>
      {isOpen && children.map((child) => (
        <FileTreeNode key={child.path} entry={child} depth={depth + 1} />
      ))}
    </div>
  );
}
```

**Step 3: Create Sidebar**

Create `src/components/Sidebar/Sidebar.tsx`:

```tsx
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../../store/useAppStore";
import { useFileTree } from "../../hooks/useFileTree";
import { FileTreeNode } from "./FileTreeNode";

export function Sidebar() {
  const { fileTree, config } = useAppStore();
  const { refresh } = useFileTree();
  const [newItemName, setNewItemName] = useState("");
  const [isCreating, setIsCreating] = useState<"file" | "folder" | null>(null);

  useEffect(() => { refresh(); }, [config.workspace_path]);

  async function handleCreate() {
    if (!newItemName || !config.workspace_path) return;
    const sep = config.workspace_path.includes("\\") ? "\\" : "/";
    if (isCreating === "file") {
      const name = newItemName.endsWith(".md") ? newItemName : `${newItemName}.md`;
      await invoke("create_file", { path: `${config.workspace_path}${sep}${name}` });
    } else {
      await invoke("create_dir_cmd", { path: `${config.workspace_path}${sep}${newItemName}` });
    }
    setNewItemName("");
    setIsCreating(null);
    refresh();
  }

  return (
    <div className="flex flex-col h-full border-r border-gray-200 bg-gray-50 text-sm select-none">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200">
        <span className="font-semibold text-xs text-gray-500 uppercase tracking-wide">Notas</span>
        <div className="flex gap-1">
          <button
            className="text-gray-400 hover:text-blue-600 px-1 text-lg leading-none"
            onClick={() => setIsCreating("file")}
            title="Nova nota"
          >+</button>
          <button
            className="text-gray-400 hover:text-blue-600 px-1 text-xs"
            onClick={() => setIsCreating("folder")}
            title="Nova pasta"
          >📁+</button>
        </div>
      </div>

      {isCreating && (
        <div className="px-2 py-1 border-b border-gray-200">
          <input
            className="w-full text-xs border rounded px-1 py-0.5 outline-none"
            placeholder={isCreating === "file" ? "nome-nota.md" : "nome-pasta"}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreate();
              if (e.key === "Escape") { setIsCreating(null); setNewItemName(""); }
            }}
            autoFocus
          />
        </div>
      )}

      <div className="flex-1 overflow-y-auto py-1">
        {fileTree.map((entry) => (
          <FileTreeNode key={entry.path} entry={entry} />
        ))}
      </div>
    </div>
  );
}
```

**Step 4: Commit**

```bash
git add src/components/Sidebar/ src/hooks/useFileTree.ts
git commit -m "feat: add Sidebar with file tree, create/rename/delete notes and folders"
```

---

## Task 8: TabBar Component

**Files:**
- Create: `src/components/TabBar/TabBar.tsx`

**Step 1: Create TabBar**

Create `src/components/TabBar/TabBar.tsx`:

```tsx
import { useAppStore } from "../../store/useAppStore";

export function TabBar() {
  const { tabs, activeTabId, setActiveTab, closeTab } = useAppStore();

  if (tabs.length === 0) return null;

  return (
    <div className="flex items-end border-b border-gray-200 bg-gray-50 overflow-x-auto min-h-[36px]">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`
            flex items-center gap-1 px-3 py-1.5 text-sm cursor-pointer border-r border-gray-200
            min-w-[120px] max-w-[180px] select-none group
            ${activeTabId === tab.id
              ? "bg-white border-t-2 border-t-blue-500 text-gray-900"
              : "text-gray-500 hover:bg-gray-100"
            }
          `}
        >
          <span className="truncate flex-1">{tab.title}</span>
          {tab.isDirty && <span className="text-blue-500 text-xs">●</span>}
          <button
            onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-700 text-xs ml-1 rounded hover:bg-gray-200 px-0.5"
            title="Fechar"
          >×</button>
        </div>
      ))}
      <div className="flex-1" />
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add src/components/TabBar/TabBar.tsx
git commit -m "feat: add TabBar with dirty indicator and close button"
```

---

## Task 9: TipTap Editor — Core Setup

**Files:**
- Create: `src/components/EditorPane/EditorPane.tsx`
- Create: `src/hooks/useAutoSave.ts`

**Step 1: Create auto-save hook**

Create `src/hooks/useAutoSave.ts`:

```typescript
import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../store/useAppStore";

export function useAutoSave(tabId: string, content: string) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const { tabs, markDirty } = useAppStore();

  useEffect(() => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab?.isDirty) return;

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        await invoke("write_file", { path: tab.path, content });
        markDirty(tabId, false);
      } catch (err) {
        console.error("Auto-save failed:", err);
      }
    }, 2000);

    return () => clearTimeout(timerRef.current);
  }, [content, tabId]);
}
```

**Step 2: Create EditorPane**

Create `src/components/EditorPane/EditorPane.tsx`:

```tsx
import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Typography from "@tiptap/extension-typography";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { useAppStore } from "../../store/useAppStore";
import { useAutoSave } from "../../hooks/useAutoSave";
import "./EditorPane.css";

interface Props {
  tabId: string;
}

export function EditorPane({ tabId }: Props) {
  const { tabs, updateTabContent, setActiveTab } = useAppStore();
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
    ],
    content: tab?.content ?? "",
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      updateTabContent(tabId, html);
    },
    onFocus: () => setActiveTab(tabId),
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none focus:outline-none min-h-full p-6",
      },
    },
  });

  const content = tabs.find((t) => t.id === tabId)?.content ?? "";
  useAutoSave(tabId, content);

  // Sync external changes to editor
  useEffect(() => {
    if (!editor || !tab) return;
    const current = editor.getHTML();
    if (current !== tab.content && !tab.isDirty) {
      editor.commands.setContent(tab.content, false);
    }
  }, [tab?.content]);

  if (!tab) return null;

  return (
    <div className="flex-1 overflow-y-auto h-full bg-white">
      <EditorContent editor={editor} className="h-full" />
    </div>
  );
}
```

**Step 3: Create `src/components/EditorPane/EditorPane.css`**

```css
.ProseMirror {
  min-height: calc(100vh - 120px);
}

.ProseMirror p.is-editor-empty:first-child::before {
  color: #adb5bd;
  content: attr(data-placeholder);
  float: left;
  height: 0;
  pointer-events: none;
}

.ProseMirror mark {
  border-radius: 2px;
  padding: 0 1px;
}
```

**Step 4: Commit**

```bash
git add src/components/EditorPane/ src/hooks/useAutoSave.ts
git commit -m "feat: add TipTap editor core with auto-save"
```

---

## Task 10: TipTap Extensions — Indent, HighlightColor, Money, MultiSelect

**Files:**
- Create: `src/editor/extensions/IndentExtension.ts`
- Create: `src/editor/extensions/HighlightColorExtension.ts`
- Create: `src/editor/extensions/MoneyExtension.ts`

**Step 1: Create IndentExtension**

Create `src/editor/extensions/IndentExtension.ts`:

```typescript
import { Extension } from "@tiptap/core";

export const IndentExtension = Extension.create({
  name: "indent",
  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (this.editor.isActive("listItem") || this.editor.isActive("taskItem")) {
          return this.editor.commands.sinkListItem("listItem") ||
                 this.editor.commands.sinkListItem("taskItem");
        }
        return this.editor.commands.insertContent("\t");
      },
      "Shift-Tab": () => {
        if (this.editor.isActive("listItem") || this.editor.isActive("taskItem")) {
          return this.editor.commands.liftListItem("listItem") ||
                 this.editor.commands.liftListItem("taskItem");
        }
        return false;
      },
    };
  },
});
```

**Step 2: Create HighlightColorExtension**

Create `src/editor/extensions/HighlightColorExtension.ts`:

```typescript
import Highlight from "@tiptap/extension-highlight";

export const HIGHLIGHT_COLORS = [
  { label: "Amarelo", value: "#fef08a" },
  { label: "Verde", value: "#bbf7d0" },
  { label: "Azul", value: "#bfdbfe" },
  { label: "Rosa", value: "#fbcfe8" },
  { label: "Laranja", value: "#fed7aa" },
  { label: "Roxo", value: "#e9d5ff" },
  { label: "Vermelho", value: "#fecaca" },
  { label: "Cinza", value: "#e5e7eb" },
];

export const HighlightColorExtension = Highlight.configure({
  multicolor: true,
  HTMLAttributes: { class: "npad-highlight" },
});
```

**Step 3: Create MoneyExtension**

Create `src/editor/extensions/MoneyExtension.ts`:

```typescript
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

const MONEY_REGEX = /R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)|(\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?))/g;

export function extractMoneyValues(text: string): number[] {
  const values: number[] = [];
  let match;
  const regex = new RegExp(MONEY_REGEX.source, "g");
  while ((match = regex.exec(text)) !== null) {
    const raw = match[1] || match[3];
    if (raw) {
      const normalized = raw.replace(/\./g, "").replace(",", ".");
      values.push(parseFloat(normalized));
    }
  }
  return values;
}

export function sumMoneyValues(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

const moneyKey = new PluginKey("money");

export const MoneyExtension = Extension.create({
  name: "money",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: moneyKey,
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (!node.isText || !node.text) return;
              let match;
              const regex = new RegExp(MONEY_REGEX.source, "g");
              while ((match = regex.exec(node.text)) !== null) {
                decorations.push(
                  Decoration.inline(pos + match.index, pos + match.index + match[0].length, {
                    class: "npad-money",
                    style: "border-bottom: 2px solid #22c55e; cursor: default;",
                  })
                );
              }
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
```

**Step 4: Write money tests**

Create `src/editor/extensions/MoneyExtension.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { extractMoneyValues, sumMoneyValues } from "./MoneyExtension";

describe("extractMoneyValues", () => {
  it("extracts R$ values", () => {
    expect(extractMoneyValues("Paguei R$ 150,00 e R$ 80,50")).toEqual([150, 80.5]);
  });

  it("extracts $ values", () => {
    expect(extractMoneyValues("Total: $100.00 and $50.00")).toEqual([100, 50]);
  });

  it("returns empty for no values", () => {
    expect(extractMoneyValues("Texto sem valor")).toEqual([]);
  });
});

describe("sumMoneyValues", () => {
  it("sums values correctly", () => {
    expect(sumMoneyValues([150, 80.5, 20])).toBeCloseTo(250.5);
  });
});
```

**Step 5: Run money tests**

```bash
npm run test -- --run src/editor
```

Expected: 4 tests pass.

**Step 6: Add extensions to EditorPane**

Modify `src/components/EditorPane/EditorPane.tsx` — add imports and include in extensions array:

```typescript
// Add to imports:
import { IndentExtension } from "../../editor/extensions/IndentExtension";
import { HighlightColorExtension } from "../../editor/extensions/HighlightColorExtension";
import { MoneyExtension } from "../../editor/extensions/MoneyExtension";

// Replace Highlight in extensions array with:
HighlightColorExtension,
IndentExtension,
MoneyExtension,
```

**Step 7: Commit**

```bash
git add src/editor/ src/components/EditorPane/EditorPane.tsx
git commit -m "feat: add TipTap extensions (indent, highlight colors, money detection)"
```

---

## Task 11: Toolbar Component

**Files:**
- Create: `src/components/Toolbar/Toolbar.tsx`
- Create: `src/components/Toolbar/ColorPickerDropdown.tsx`
- Create: `src/components/Toolbar/CalcPopup.tsx`

**Step 1: Create ColorPickerDropdown**

Create `src/components/Toolbar/ColorPickerDropdown.tsx`:

```tsx
import { useState, useRef, useEffect } from "react";
import { HIGHLIGHT_COLORS } from "../../editor/extensions/HighlightColorExtension";
import { Editor } from "@tiptap/react";

interface Props {
  editor: Editor;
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
        className="toolbar-btn"
        onClick={() => setIsOpen((o) => !o)}
        title="Cor de destaque"
      >
        🎨
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 p-2 bg-white border border-gray-200 rounded shadow-lg z-50 flex flex-wrap gap-1 w-48">
          {HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.value}
              onClick={() => applyColor(c.value)}
              className="w-6 h-6 rounded border border-gray-300 hover:scale-110 transition-transform"
              style={{ background: c.value }}
              title={c.label}
            />
          ))}
          <button
            onClick={() => applyColor(null)}
            className="w-6 h-6 rounded border border-gray-300 hover:scale-110 text-xs flex items-center justify-center"
            title="Remover destaque"
          >✕</button>
        </div>
      )}
    </div>
  );
}
```

**Step 2: Create CalcPopup**

Create `src/components/Toolbar/CalcPopup.tsx`:

```tsx
import { useEffect, useState } from "react";
import { Editor } from "@tiptap/react";
import { extractMoneyValues, sumMoneyValues } from "../../editor/extensions/MoneyExtension";

interface Props {
  editor: Editor | null;
}

export function CalcPopup({ editor }: Props) {
  const [result, setResult] = useState<{ sum: number; avg: number; count: number } | null>(null);

  useEffect(() => {
    if (!editor) return;
    function checkSelection() {
      if (!editor) return;
      const { from, to } = editor.state.selection;
      if (from === to) { setResult(null); return; }
      const text = editor.state.doc.textBetween(from, to, " ");
      const values = extractMoneyValues(text);
      if (values.length >= 2) {
        setResult({
          sum: sumMoneyValues(values),
          avg: sumMoneyValues(values) / values.length,
          count: values.length,
        });
      } else {
        setResult(null);
      }
    }
    editor.on("selectionUpdate", checkSelection);
    return () => editor.off("selectionUpdate", checkSelection);
  }, [editor]);

  if (!result) return null;

  const fmt = (n: number) =>
    `R$ ${n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div className="flex items-center gap-3 px-3 py-1 bg-green-50 border border-green-200 rounded text-sm text-green-800">
      <span>Σ <strong>{fmt(result.sum)}</strong></span>
      <span>Média: {fmt(result.avg)}</span>
      <span className="text-green-500">({result.count} valores)</span>
      <button
        onClick={() => navigator.clipboard.writeText(fmt(result.sum))}
        className="text-xs text-green-600 hover:text-green-800 underline"
      >
        Copiar
      </button>
    </div>
  );
}
```

**Step 3: Create Toolbar**

Create `src/components/Toolbar/Toolbar.tsx`:

```tsx
import { invoke } from "@tauri-apps/api/core";
import { Editor } from "@tiptap/react";
import { useAppStore } from "../../store/useAppStore";
import { ColorPickerDropdown } from "./ColorPickerDropdown";
import { CalcPopup } from "./CalcPopup";

interface Props {
  editor: Editor | null;
}

type BtnProps = {
  onClick: () => void;
  active?: boolean;
  title: string;
  children: React.ReactNode;
};

function Btn({ onClick, active, title, children }: BtnProps) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`px-2 py-1 text-sm rounded hover:bg-gray-200 transition-colors
        ${active ? "bg-gray-200 font-semibold" : "text-gray-700"}`}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="w-px h-5 bg-gray-300 mx-1" />;
}

export function Toolbar({ editor }: Props) {
  const { tabs, activeTabId, isSplitView, toggleSplitView, toggleSidebar, toggleZenMode, config } = useAppStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  async function handleSave() {
    if (!activeTab) return;
    await invoke("write_file", { path: activeTab.path, content: activeTab.content });
    useAppStore.getState().markDirty(activeTabId!, false);
  }

  async function handleSaveAs() {
    if (!activeTab || !editor) return;
    const path = await invoke<string | null>("save_file_dialog", {
      defaultName: activeTab.title,
    });
    if (path) {
      const finalPath = path.endsWith(".md") ? path : `${path}.md`;
      await invoke("write_file", { path: finalPath, content: activeTab.content });
      useAppStore.getState().updateTabPath(activeTabId!, finalPath);
      useAppStore.getState().markDirty(activeTabId!, false);
    }
  }

  return (
    <div className="flex flex-col border-b border-gray-200 bg-gray-50">
      {/* Menu bar */}
      <div className="flex items-center gap-4 px-3 py-1 text-sm text-gray-700 border-b border-gray-100">
        <span className="font-semibold text-gray-500 select-none">N-PAD</span>
        <Sep />
        <div className="flex gap-3">
          <div className="relative group">
            <button className="hover:bg-gray-200 px-2 py-0.5 rounded">Arquivo</button>
            <div className="hidden group-hover:block absolute top-full left-0 bg-white border border-gray-200 rounded shadow-lg py-1 z-50 min-w-[160px]">
              {[
                ["Salvar", "Ctrl+S", handleSave],
                ["Salvar Como", "Ctrl+Shift+S", handleSaveAs],
              ].map(([label, shortcut, fn]) => (
                <button
                  key={label as string}
                  onClick={fn as () => void}
                  className="w-full flex justify-between items-center px-3 py-1 hover:bg-gray-100 text-left"
                >
                  <span>{label as string}</span>
                  <span className="text-xs text-gray-400">{shortcut as string}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="relative group">
            <button className="hover:bg-gray-200 px-2 py-0.5 rounded">Exibir</button>
            <div className="hidden group-hover:block absolute top-full left-0 bg-white border border-gray-200 rounded shadow-lg py-1 z-50 min-w-[180px]">
              {[
                ["Toggle Sidebar", "Ctrl+B", toggleSidebar],
                ["Split View", "Ctrl+\\", toggleSplitView],
                ["Zen Mode", "F11", toggleZenMode],
              ].map(([label, shortcut, fn]) => (
                <button
                  key={label as string}
                  onClick={fn as () => void}
                  className="w-full flex justify-between items-center px-3 py-1 hover:bg-gray-100 text-left"
                >
                  <span>{label as string}</span>
                  <span className="text-xs text-gray-400">{shortcut as string}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Formatting bar */}
      <div className="flex items-center gap-0.5 px-2 py-1 flex-wrap">
        {editor && (
          <>
            <select
              className="text-xs border border-gray-200 rounded px-1 py-0.5 mr-1 bg-white"
              onChange={(e) => {
                const v = e.target.value;
                if (v === "p") editor.chain().focus().setParagraph().run();
                else editor.chain().focus().setHeading({ level: parseInt(v) as 1|2|3 }).run();
              }}
              value={
                editor.isActive("heading", { level: 1 }) ? "1" :
                editor.isActive("heading", { level: 2 }) ? "2" :
                editor.isActive("heading", { level: 3 }) ? "3" : "p"
              }
            >
              <option value="p">Parágrafo</option>
              <option value="1">Título 1</option>
              <option value="2">Título 2</option>
              <option value="3">Título 3</option>
            </select>
            <Sep />
            <Btn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title="Negrito (Ctrl+B)"><strong>B</strong></Btn>
            <Btn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title="Itálico (Ctrl+I)"><em>I</em></Btn>
            <Btn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title="Sublinhado"><u>U</u></Btn>
            <Btn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title="Tachado"><s>S</s></Btn>
            <Sep />
            <Btn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title="Lista">≡</Btn>
            <Btn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title="Lista numerada">1.</Btn>
            <Btn onClick={() => editor.chain().focus().toggleTaskList().run()} active={editor.isActive("taskList")} title="Checklist">☑</Btn>
            <Sep />
            <Btn onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Tabela">⊞</Btn>
            <Btn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Linha horizontal">—</Btn>
            <Sep />
            <ColorPickerDropdown editor={editor} />
            <Sep />
            <CalcPopup editor={editor} />
          </>
        )}
        <div className="flex-1" />
        <Btn onClick={toggleSplitView} active={isSplitView} title="Split View (Ctrl+\\)">⊟</Btn>
        <Btn onClick={toggleSidebar} title="Toggle Sidebar (Ctrl+B)">☰</Btn>
      </div>
    </div>
  );
}
```

**Step 4: Commit**

```bash
git add src/components/Toolbar/
git commit -m "feat: add Toolbar with menus, formatting buttons, color picker, and calc popup"
```

---

## Task 12: SplitView, StatusBar, and Final App Assembly

**Files:**
- Create: `src/components/SplitView/SplitView.tsx`
- Create: `src/components/StatusBar/StatusBar.tsx`
- Modify: `src/App.tsx`

**Step 1: Create SplitView**

Create `src/components/SplitView/SplitView.tsx`:

```tsx
import { useAppStore } from "../../store/useAppStore";
import { EditorPane } from "../EditorPane/EditorPane";
import { TabBar } from "../TabBar/TabBar";

export function SplitView() {
  const { activeTabId, splitTabId, isSplitView, tabs } = useAppStore();

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <TabBar />
      <div className="flex flex-1 overflow-hidden">
        <div className={`flex flex-col ${isSplitView && splitTabId ? "w-1/2 border-r border-gray-200" : "flex-1"} overflow-hidden`}>
          {activeTabId ? (
            <EditorPane tabId={activeTabId} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Abra uma nota na sidebar
            </div>
          )}
        </div>

        {isSplitView && splitTabId && (
          <div className="flex flex-col w-1/2 overflow-hidden">
            <EditorPane tabId={splitTabId} />
          </div>
        )}
      </div>
    </div>
  );
}
```

**Step 2: Create StatusBar**

Create `src/components/StatusBar/StatusBar.tsx`:

```tsx
import { useMemo } from "react";
import { useAppStore } from "../../store/useAppStore";
import { extractMoneyValues, sumMoneyValues } from "../../editor/extensions/MoneyExtension";

export function StatusBar() {
  const { tabs, activeTabId } = useAppStore();
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const stats = useMemo(() => {
    if (!activeTab) return null;
    const text = activeTab.content.replace(/<[^>]*>/g, " ").trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const chars = text.length;
    const lines = activeTab.content.split(/<\/p>|<br>|<\/h[1-6]>/).length;
    const values = extractMoneyValues(text);
    const total = sumMoneyValues(values);
    return { words, chars, lines, total, count: values.length };
  }, [activeTab?.content]);

  if (!stats) return <div className="h-6 bg-gray-100 border-t border-gray-200" />;

  const fmt = (n: number) =>
    `R$ ${n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div className="h-6 bg-gray-100 border-t border-gray-200 flex items-center px-3 gap-4 text-xs text-gray-500 select-none">
      <span>{stats.words} palavras</span>
      <span>{stats.chars} caracteres</span>
      <span>{stats.lines} linhas</span>
      {stats.count > 0 && (
        <span className="text-green-600 font-medium">Σ {fmt(stats.total)}</span>
      )}
      {activeTab?.isDirty && <span className="text-blue-500 ml-auto">● Não salvo</span>}
    </div>
  );
}
```

**Step 3: Wire everything in `src/App.tsx`**

Replace `src/App.tsx` content:

```tsx
import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { useTauriInit } from "./hooks/useTauriInit";
import { useFileTree } from "./hooks/useFileTree";
import { useAppStore } from "./store/useAppStore";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { Toolbar } from "./components/Toolbar/Toolbar";
import { Sidebar } from "./components/Sidebar/Sidebar";
import { SplitView } from "./components/SplitView/SplitView";
import { StatusBar } from "./components/StatusBar/StatusBar";
import "./index.css";

function App() {
  useTauriInit();
  const { config, isSidebarVisible, isZenMode, tabs, activeTabId } = useAppStore();
  const { refresh } = useFileTree();

  // Start file watcher when workspace is set
  useEffect(() => {
    if (!config.workspace_path) return;
    invoke("start_watcher", { path: config.workspace_path });
    return () => { invoke("stop_watcher"); };
  }, [config.workspace_path]);

  // Listen for external file changes
  useEffect(() => {
    const unlisten = listen<string>("file-changed", (event) => {
      const changedPath = event.payload;
      const openTab = tabs.find((t) => t.path === changedPath);
      if (openTab && !openTab.isDirty) {
        invoke<string>("read_file", { path: changedPath }).then((content) => {
          useAppStore.getState().updateTabContent(openTab.id, content);
          useAppStore.getState().markDirty(openTab.id, false);
        });
      }
      refresh();
    });
    return () => { unlisten.then((fn) => fn()); };
  }, [tabs]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === "b") { e.preventDefault(); useAppStore.getState().toggleSidebar(); }
      if (e.ctrlKey && e.key === "\\") { e.preventDefault(); useAppStore.getState().toggleSplitView(); }
      if (e.key === "F11") { e.preventDefault(); useAppStore.getState().toggleZenMode(); }
      if (e.ctrlKey && e.key === "s" && !e.shiftKey) {
        e.preventDefault();
        const tab = useAppStore.getState().tabs.find(
          (t) => t.id === useAppStore.getState().activeTabId
        );
        if (tab) invoke("write_file", { path: tab.path, content: tab.content })
          .then(() => useAppStore.getState().markDirty(tab.id, false));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!config.workspace_path) return <WelcomeScreen />;

  // Get active editor (simplified — will be wired via ref in next iteration)
  const activeEditor = null;

  if (isZenMode) {
    return (
      <div className="flex flex-col h-screen bg-white">
        <div className="flex-1 overflow-hidden max-w-3xl mx-auto w-full py-8 px-4">
          {activeTabId && <SplitView />}
        </div>
        <div className="text-center text-xs text-gray-400 py-1">
          F11 para sair do Zen Mode
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white text-gray-900 overflow-hidden">
      <Toolbar editor={activeEditor} />
      <div className="flex flex-1 overflow-hidden">
        {isSidebarVisible && (
          <div style={{ width: "var(--sidebar-width)", minWidth: 180, maxWidth: 320 }}>
            <Sidebar />
          </div>
        )}
        <SplitView />
      </div>
      <StatusBar />
    </div>
  );
}

export default App;
```

**Step 4: Run the full app**

```bash
npm run tauri dev
```

Expected: Full N-PAD opens — sidebar with file tree, tabs, editor with formatting, toolbar, status bar with word count and money sum.

**Step 5: Commit**

```bash
git add src/components/SplitView/ src/components/StatusBar/ src/App.tsx
git commit -m "feat: assemble full N-PAD UI (sidebar, tabs, editor, toolbar, statusbar)"
```

---

## Task 13: Editor-Toolbar Connection via Context

**Files:**
- Create: `src/context/EditorContext.tsx`
- Modify: `src/components/EditorPane/EditorPane.tsx`
- Modify: `src/App.tsx`

**Step 1: Create EditorContext**

Create `src/context/EditorContext.tsx`:

```tsx
import { createContext, useContext, useRef, MutableRefObject } from "react";
import { Editor } from "@tiptap/react";

interface EditorContextValue {
  editorRef: MutableRefObject<Editor | null>;
  setEditor: (editor: Editor | null) => void;
}

const EditorContext = createContext<EditorContextValue>({
  editorRef: { current: null },
  setEditor: () => {},
});

export function EditorProvider({ children }: { children: React.ReactNode }) {
  const editorRef = useRef<Editor | null>(null);
  function setEditor(editor: Editor | null) { editorRef.current = editor; }
  return (
    <EditorContext.Provider value={{ editorRef, setEditor }}>
      {children}
    </EditorContext.Provider>
  );
}

export function useEditorContext() { return useContext(EditorContext); }
```

**Step 2: Update EditorPane to register itself**

In `src/components/EditorPane/EditorPane.tsx`, add:

```typescript
// Add import:
import { useEditorContext } from "../../context/EditorContext";

// Inside component, after useEditor:
const { setEditor } = useEditorContext();
useEffect(() => {
  setEditor(editor);
  return () => setEditor(null);
}, [editor]);
```

**Step 3: Update App.tsx to use context**

Wrap App with `EditorProvider` in `src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { EditorProvider } from "./context/EditorContext";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <EditorProvider>
      <App />
    </EditorProvider>
  </React.StrictMode>
);
```

In `App.tsx`, replace `const activeEditor = null` with:

```typescript
import { useEditorContext } from "./context/EditorContext";
// ...
const { editorRef } = useEditorContext();
// Change: <Toolbar editor={activeEditor} />  to:
// <Toolbar editor={editorRef.current} />
```

**Step 4: Final build test**

```bash
npm run tauri build 2>&1 | tail -10
```

Expected: Build completes, installer created in `src-tauri/target/release/bundle/`

**Step 5: Final commit**

```bash
git add src/context/ src/components/EditorPane/EditorPane.tsx src/main.tsx src/App.tsx
git commit -m "feat: wire editor context to toolbar for formatting commands"
```

---

## Summary

| Task | Feature |
|---|---|
| 1 | Project scaffolding (Tauri 2 + React 19 + Tailwind 4) |
| 2 | Rust config persistence |
| 3 | Rust filesystem CRUD commands |
| 4 | Rust dialogs + file watcher |
| 5 | Zustand store (tabs, file tree, UI state) |
| 6 | App shell + Welcome screen |
| 7 | Sidebar (file tree, create/rename/delete) |
| 8 | TabBar (open tabs, dirty indicator) |
| 9 | TipTap editor core + auto-save |
| 10 | TipTap extensions (indent, colors, money) |
| 11 | Toolbar (menus, formatting, color picker, calc popup) |
| 12 | SplitView + StatusBar + full assembly |
| 13 | Editor-Toolbar context wiring |
