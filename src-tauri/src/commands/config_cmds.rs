use crate::config::{load_config, save_config, AppConfig};

#[tauri::command]
pub fn get_config() -> Result<AppConfig, String> {
    Ok(load_config())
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

#[tauri::command]
pub fn set_config(config: AppConfig) -> Result<(), String> {
    save_config(&config)
}
