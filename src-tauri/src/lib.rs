mod commands;
mod config;

use commands::config_cmds::{get_config, set_config, set_workspace, set_theme};
use commands::dialog_cmds::{open_file_dialog, pick_directory, save_file_dialog};
use commands::fs_cmds::{
    create_dir_cmd, create_file, delete_entry, list_dir, read_file, rename_entry, write_file,
};
use commands::search_cmds::search_in_files;
use commands::session_cmds::{load_session, save_session};
use commands::watcher_cmds::{start_watcher, stop_watcher, WatcherState};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .manage(WatcherState(std::sync::Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![
            get_config,
            set_config,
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
            open_file_dialog,
            save_session,
            load_session,
            start_watcher,
            stop_watcher,
            search_in_files,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
