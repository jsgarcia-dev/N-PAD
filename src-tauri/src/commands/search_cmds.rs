use serde::{Deserialize, Serialize};
use std::fs;
use walkdir::WalkDir;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SearchMatch {
    pub path: String,
    pub file_name: String,
    pub line_number: usize,
    pub line_content: String,
}

#[tauri::command]
pub fn search_in_files(query: String, workspace_path: String) -> Result<Vec<SearchMatch>, String> {
    if query.trim().is_empty() {
        return Ok(vec![]);
    }
    let q = query.to_lowercase();
    let mut results = Vec::new();

    for entry in WalkDir::new(&workspace_path)
        .follow_links(false)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.path().extension().map_or(false, |ext| ext == "md"))
    {
        let path = entry.path();
        let content = match fs::read_to_string(path) {
            Ok(c) => c,
            Err(_) => continue,
        };
        for (i, line) in content.lines().enumerate() {
            if line.to_lowercase().contains(&q) {
                results.push(SearchMatch {
                    path: path.to_string_lossy().to_string(),
                    file_name: path
                        .file_name()
                        .unwrap_or_default()
                        .to_string_lossy()
                        .to_string(),
                    line_number: i + 1,
                    line_content: line.trim_end().chars().take(120).collect(),
                });
                if results.len() >= 200 {
                    return Ok(results);
                }
            }
        }
    }
    Ok(results)
}
