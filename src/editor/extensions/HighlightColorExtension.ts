import Highlight from "@tiptap/extension-highlight";

export const HIGHLIGHT_COLORS = [
  { label: "Amarelo", value: "#fef08a" },
  { label: "Verde", value: "#bbf7d0" },
  { label: "Azul", value: "#bfdbfe" },
  { label: "Rosa", value: "#fbcfe8" },
  { label: "Laranja", value: "#fed7aa" },
  { label: "Roxo", value: "#e9d5ff" },
  { label: "Vermelho", value: "#fecaca" },
  { label: "Cinza", value: "#e5e7eb" },
] as const;

export const HighlightColorExtension = Highlight.configure({
  multicolor: true,
});
