import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../../store/useAppStore";

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm text-gray-700 dark:text-gray-300 shrink-0">{label}</span>
      <div className="flex items-center gap-2 flex-wrap justify-end">{children}</div>
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onChange(!value)}
      title={value ? "Ativado" : "Desativado"}
      className={[
        "w-10 h-5 rounded-full transition-colors relative shrink-0",
        value ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-600",
      ].join(" ")}
    >
      <span
        className={[
          "block w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform shadow-sm",
          value ? "translate-x-5" : "translate-x-0.5",
        ].join(" ")}
      />
    </button>
  );
}

const FONT_FAMILIES = [
  { label: "Padrão", value: "" },
  { label: "Geist", value: "Geist, sans-serif" },
  { label: "JetBrains Mono", value: "'JetBrains Mono', monospace" },
  { label: "Inter", value: "Inter, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Verdana", value: "Verdana, sans-serif" },
  { label: "Courier New", value: "'Courier New', monospace" },
  { label: "Times New Roman", value: "'Times New Roman', serif" },
];

const FONT_SIZES = [12, 13, 14, 15, 16, 17, 18, 20, 22, 24];

const SELECT_CLASS =
  "text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300";

const NUMBER_CLASS =
  "w-16 text-sm px-2 py-1 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-[#2d2d2d] text-gray-700 dark:text-gray-300";

export function SettingsPanel() {
  const { isSettingsOpen, toggleSettings, config, updateConfig } = useAppStore();

  // Escape to close
  useEffect(() => {
    if (!isSettingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggleSettings();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSettingsOpen]);

  return (
    <>
      {/* Backdrop — closes panel on click */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[9998]" onMouseDown={toggleSettings} />
      )}

      {/* Panel */}
      <div
        className={[
          "fixed top-0 right-0 h-screen w-80 z-[9999] flex flex-col",
          "bg-white/85 dark:bg-[#1e1e1e]/90",
          "backdrop-blur-xl backdrop-saturate-[180%]",
          "border-l border-white/20 dark:border-white/10",
          "shadow-2xl",
          "transition-transform duration-300 ease-in-out",
          isSettingsOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200/50 dark:border-gray-700/50 shrink-0">
          <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
            ⚙ Configurações
          </span>
          <button
            onClick={toggleSettings}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-1 text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-6">

          {/* ── APARÊNCIA ─────────────────────── */}
          <section>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Aparência
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              <SettingRow label="Tema">
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    updateConfig({ theme: config.theme === "dark" ? "light" : "dark" })
                  }
                  className="text-sm px-3 py-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  {config.theme === "dark" ? "☀ Claro" : "🌙 Escuro"}
                </button>
              </SettingRow>

              <SettingRow label={`Padding (${config.editor_padding ?? 24}px)`}>
                <input
                  type="range" min={0} max={80} step={4}
                  value={config.editor_padding ?? 24}
                  onChange={(e) => updateConfig({ editor_padding: +e.target.value })}
                  className="w-28 accent-blue-500"
                />
              </SettingRow>

              <SettingRow label="Largura máx.">
                <input
                  type="number" min={0} max={1400} step={40}
                  value={config.editor_max_width ?? 0}
                  onChange={(e) => updateConfig({ editor_max_width: +e.target.value })}
                  className={NUMBER_CLASS}
                />
                <span className="text-xs text-gray-400">px (0 = livre)</span>
              </SettingRow>

              <SettingRow label="Espaçamento">
                <div className="flex gap-1">
                  {(["compact", "normal", "relaxed"] as const).map((v) => (
                    <button
                      key={v}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => updateConfig({ line_spacing: v })}
                      className={[
                        "text-xs px-2 py-1 rounded border transition-colors",
                        (config.line_spacing ?? "normal") === v
                          ? "bg-blue-500 text-white border-blue-500"
                          : "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700",
                      ].join(" ")}
                    >
                      {v === "compact" ? "Comp." : v === "normal" ? "Normal" : "Amplo"}
                    </button>
                  ))}
                </div>
              </SettingRow>
            </div>
          </section>

          {/* ── EDITOR ───────────────────────── */}
          <section>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Editor
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              <SettingRow label="Fonte">
                <select
                  value={config.editor_font_family ?? ""}
                  onChange={(e) => updateConfig({ editor_font_family: e.target.value })}
                  className={SELECT_CLASS}
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </SettingRow>

              <SettingRow label="Tamanho">
                <select
                  value={config.editor_font_size ?? 16}
                  onChange={(e) => updateConfig({ editor_font_size: +e.target.value })}
                  className={SELECT_CLASS}
                >
                  {FONT_SIZES.map((s) => (
                    <option key={s} value={s}>{s}px</option>
                  ))}
                </select>
              </SettingRow>

              <SettingRow label="Verificação ort.">
                <Toggle
                  value={config.spell_check ?? true}
                  onChange={(v) => updateConfig({ spell_check: v })}
                />
              </SettingRow>
            </div>
          </section>

          {/* ── APP ──────────────────────────── */}
          <section>
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              App
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              <SettingRow label="Auto-save">
                <Toggle
                  value={config.auto_save ?? true}
                  onChange={(v) => updateConfig({ auto_save: v })}
                />
              </SettingRow>

              {(config.auto_save ?? true) && (
                <SettingRow label="Intervalo (s)">
                  <input
                    type="number" min={5} max={300}
                    value={config.auto_save_interval ?? 30}
                    onChange={(e) =>
                      updateConfig({ auto_save_interval: Math.max(5, +e.target.value) })
                    }
                    className={NUMBER_CLASS}
                  />
                </SettingRow>
              )}

              <SettingRow label="WPM de leitura">
                <input
                  type="number" min={50} max={1000}
                  value={config.reading_wpm ?? 200}
                  onChange={(e) =>
                    updateConfig({ reading_wpm: Math.max(50, +e.target.value) })
                  }
                  className={NUMBER_CLASS}
                />
              </SettingRow>

              <SettingRow label="Workspace">
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={async () => {
                    const path = await invoke<string | null>("pick_directory").catch(() => null);
                    if (path) updateConfig({ workspace_path: path });
                  }}
                  className="text-sm px-3 py-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  Alterar pasta…
                </button>
              </SettingRow>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
