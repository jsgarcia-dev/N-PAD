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

export interface MoneyMatch {
  value: number;
  raw: string;
}

export interface SearchMatch {
  path: string;
  file_name: string;
  line_number: number;
  line_content: string;
}
