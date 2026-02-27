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
