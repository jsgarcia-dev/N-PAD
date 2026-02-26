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
    entries.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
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

    #[test]
    fn write_file_creates_backup() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("note.md").to_string_lossy().to_string();
        write_file(path.clone(), "original".to_string()).unwrap();
        write_file(path.clone(), "updated".to_string()).unwrap();
        let bak = format!("{}.bak", path);
        assert!(Path::new(&bak).exists(), "Backup file should exist");
        let bak_content = fs::read_to_string(&bak).unwrap();
        assert_eq!(bak_content, "original");
    }

    #[test]
    fn rename_entry_works() {
        let dir = tempdir().unwrap();
        let old = dir.path().join("old.md").to_string_lossy().to_string();
        let new = dir.path().join("new.md").to_string_lossy().to_string();
        create_file(old.clone()).unwrap();
        rename_entry(old.clone(), new.clone()).unwrap();
        assert!(!Path::new(&old).exists());
        assert!(Path::new(&new).exists());
    }
}
