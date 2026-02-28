import { AppConfig } from "../types";

const LINE_HEIGHT: Record<string, string> = {
  compact: "1.4",
  normal: "1.7",
  relaxed: "2.1",
};

export function applyCssVars(config: AppConfig) {
  const root = document.documentElement;
  root.style.setProperty("--editor-padding", `${config.editor_padding ?? 24}px`);
  root.style.setProperty(
    "--editor-max-width",
    (config.editor_max_width ?? 0) > 0 ? `${config.editor_max_width}px` : "none"
  );
  root.style.setProperty(
    "--editor-line-height",
    LINE_HEIGHT[config.line_spacing ?? "normal"] ?? "1.7"
  );
  root.style.setProperty(
    "--editor-font-family",
    config.editor_font_family || "inherit"
  );
  root.style.setProperty("--editor-font-size", `${config.editor_font_size ?? 16}px`);
}
