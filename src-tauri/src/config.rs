use dirs::config_dir;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppConfig {
    pub workspace_path: Option<String>,
    pub theme: String,
}

impl Default for AppConfig {
    fn default() -> Self {
        AppConfig {
            workspace_path: None,
            theme: "light".to_string(),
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
        };
        let json = serde_json::to_string(&config).unwrap();
        let restored: AppConfig = serde_json::from_str(&json).unwrap();
        assert_eq!(restored.workspace_path, Some("/home/user/notes".to_string()));
        assert_eq!(restored.theme, "dark");
    }
}
