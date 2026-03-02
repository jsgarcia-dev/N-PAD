import Highlight from "@tiptap/extension-highlight";

// 24 cores — 4 linhas × 6 colunas, organizadas por matiz (claro → médio → vivo)
export const HIGHLIGHT_COLORS = [
  // Amarelos
  { label: "Amarelo claro",   value: "#fef9c3" },
  { label: "Amarelo",         value: "#fef08a" },
  { label: "Âmbar",           value: "#fde047" },
  // Laranjas
  { label: "Laranja claro",   value: "#ffedd5" },
  { label: "Laranja",         value: "#fed7aa" },
  { label: "Laranja vivo",    value: "#fb923c" },
  // Verdes
  { label: "Verde claro",     value: "#dcfce7" },
  { label: "Verde",           value: "#bbf7d0" },
  { label: "Verde vivo",      value: "#4ade80" },
  // Azuis
  { label: "Azul claro",      value: "#eff6ff" },
  { label: "Azul",            value: "#bfdbfe" },
  { label: "Azul vivo",       value: "#60a5fa" },
  // Roxos
  { label: "Roxo claro",      value: "#f5f3ff" },
  { label: "Roxo",            value: "#e9d5ff" },
  { label: "Roxo vivo",       value: "#c084fc" },
  // Rosas
  { label: "Rosa claro",      value: "#fdf2f8" },
  { label: "Rosa",            value: "#fbcfe8" },
  { label: "Rosa vivo",       value: "#f472b6" },
  // Vermelhos
  { label: "Vermelho claro",  value: "#fef2f2" },
  { label: "Vermelho",        value: "#fecaca" },
  { label: "Vermelho vivo",   value: "#f87171" },
  // Cinzas
  { label: "Cinza claro",     value: "#f9fafb" },
  { label: "Cinza",           value: "#e5e7eb" },
  { label: "Cinza escuro",    value: "#d1d5db" },
] as const;

export const HighlightColorExtension = Highlight.configure({
  multicolor: true,
});
