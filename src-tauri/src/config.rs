use dirs::config_dir;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

fn default_theme() -> String { "light".to_string() }
fn default_editor_padding() -> u32 { 24 }
fn default_editor_max_width() -> u32 { 0 }
fn default_line_spacing() -> String { "normal".to_string() }
fn default_editor_font_size() -> u32 { 16 }
fn default_spell_check() -> bool { true }
fn default_auto_save() -> bool { true }
fn default_auto_save_interval() -> u32 { 30 }
fn default_reading_wpm() -> u32 { 200 }

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppConfig {
    #[serde(default)]
    pub workspace_path: Option<String>,
    #[serde(default = "default_theme")]
    pub theme: String,
    #[serde(default = "default_editor_padding")]
    pub editor_padding: u32,
    #[serde(default = "default_editor_max_width")]
    pub editor_max_width: u32,
    #[serde(default = "default_line_spacing")]
    pub line_spacing: String,
    #[serde(default)]
    pub editor_font_family: String,
    #[serde(default = "default_editor_font_size")]
    pub editor_font_size: u32,
    #[serde(default = "default_spell_check")]
    pub spell_check: bool,
    #[serde(default = "default_auto_save")]
    pub auto_save: bool,
    #[serde(default = "default_auto_save_interval")]
    pub auto_save_interval: u32,
    #[serde(default = "default_reading_wpm")]
    pub reading_wpm: u32,
}

impl Default for AppConfig {
    fn default() -> Self {
        AppConfig {
            workspace_path: None,
            theme: default_theme(),
            editor_padding: default_editor_padding(),
            editor_max_width: default_editor_max_width(),
            line_spacing: default_line_spacing(),
            editor_font_family: String::new(),
            editor_font_size: default_editor_font_size(),
            spell_check: default_spell_check(),
            auto_save: default_auto_save(),
            auto_save_interval: default_auto_save_interval(),
            reading_wpm: default_reading_wpm(),
        }
    }
}

fn config_path() -> PathBuf {
    let mut path = config_dir().unwrap_or_else(|| PathBuf::from("."));
    path.push("npad");
    path.push("config.json");
    path
}

pub fn load_config() -> AppConfig {
    let path = config_path();
    if !path.exists() {
        return AppConfig::default();
    }
    let content = fs::read_to_string(&path).unwrap_or_default();
    serde_json::from_str(&content).unwrap_or_else(|e| {
        eprintln!("npad: config parse error ({e}), using default");
        AppConfig::default()
    })
}

pub fn save_config(config: &AppConfig) -> Result<(), String> {
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let content = serde_json::to_string_pretty(config).map_err(|e| e.to_string())?;
    fs::write(&path, content).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_has_no_workspace() {
        let config = AppConfig::default();
        assert!(config.workspace_path.is_none());
        assert_eq!(config.theme, "light");
    }

    #[test]
    fn config_serializes_and_deserializes() {
        let config = AppConfig {
            workspace_path: Some("/home/user/notes".to_string()),
            theme: "dark".to_string(),
            ..AppConfig::default()
        };
        let json = serde_json::to_string(&config).unwrap();
        let restored: AppConfig = serde_json::from_str(&json).unwrap();
        assert_eq!(restored.workspace_path, Some("/home/user/notes".to_string()));
        assert_eq!(restored.theme, "dark");
    }

    #[test]
    fn new_fields_have_serde_defaults() {
        let old_json = r#"{"workspace_path": null, "theme": "light"}"#;
        let config: AppConfig = serde_json::from_str(old_json).unwrap();
        assert_eq!(config.editor_padding, 24);
        assert_eq!(config.editor_max_width, 0);
        assert_eq!(config.line_spacing, "normal");
        assert_eq!(config.editor_font_size, 16);
        assert!(config.spell_check);
        assert!(config.auto_save);
        assert_eq!(config.auto_save_interval, 30);
        assert_eq!(config.reading_wpm, 200);
    }
}
