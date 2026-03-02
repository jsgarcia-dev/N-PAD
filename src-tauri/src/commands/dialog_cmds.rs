use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
pub async fn pick_directory(app: AppHandle) -> Option<String> {
    app.dialog()
        .file()
        .blocking_pick_folder()
        .map(|p| p.to_string())
}

#[tauri::command]
pub async fn save_file_dialog(app: AppHandle, default_name: String, default_dir: Option<String>) -> Option<String> {
    let mut builder = app.dialog()
        .file()
        .add_filter("Markdown", &["md"])
        .set_file_name(&default_name);
    if let Some(dir) = default_dir {
        builder = builder.set_directory(dir);
    }
    builder
        .blocking_save_file()
        .map(|p| p.to_string())
}

#[tauri::command]
pub async fn open_file_dialog(app: AppHandle) -> Option<String> {
    app.dialog()
        .file()
        .add_filter("Texto", &["md", "txt"])
        .add_filter("Todos os arquivos", &["*"])
        .blocking_pick_file()
        .map(|p| p.to_string())
}
