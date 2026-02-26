mod commands;
mod config;

use commands::config_cmds::{get_config, set_workspace, set_theme};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            get_config,
            set_workspace,
            set_theme,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
