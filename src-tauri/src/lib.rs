mod commands;
mod config;

use commands::config_cmds::{get_config, set_workspace, set_theme};
use commands::fs_cmds::{
    list_dir, read_file, write_file, create_file, create_dir_cmd, delete_entry, rename_entry,
};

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
            list_dir,
            read_file,
            write_file,
            create_file,
            create_dir_cmd,
            delete_entry,
            rename_entry,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
