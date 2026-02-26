use dirs::config_dir;
use std::fs;
use std::path::PathBuf;

fn session_path() -> PathBuf {
    let mut path = config_dir().unwrap_or_else(|| PathBuf::from("."));
    path.push("npad");
    path.push("session.json");
    path
}

#[tauri::command]
pub fn save_session(data: String) -> Result<(), String> {
    let path = session_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&path, data).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn load_session() -> Option<String> {
    let path = session_path();
    fs::read_to_string(&path).ok()
}
