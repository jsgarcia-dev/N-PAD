import { useEffect, useState } from "react";
import { Editor } from "@tiptap/react";
import {
  extractMoneyValues,
  sumMoneyValues,
} from "../../editor/extensions/MoneyExtension";

interface Props {
  editor: Editor | null;
}

interface CalcResult {
  sum: number;
  avg: number;
  count: number;
}

function formatBRL(n: number): string {
  return `R$ ${n
    .toFixed(2)
    .replace(".", ",")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function CalcPopup({ editor }: Props) {
  const [result, setResult] = useState<CalcResult | null>(null);

  useEffect(() => {
    if (!editor) return;

    function checkSelection() {
      if (!editor) return;
      const { from, to } = editor.state.selection;
      if (from === to) {
        setResult(null);
        return;
      }
      const text = editor.state.doc.textBetween(from, to, " ");
      const values = extractMoneyValues(text);
      if (values.length >= 2) {
        const sum = sumMoneyValues(values);
        setResult({ sum, avg: sum / values.length, count: values.length });
      } else {
        setResult(null);
      }
    }

    editor.on("selectionUpdate", checkSelection);
    return () => {
      editor.off("selectionUpdate", checkSelection);
    };
  }, [editor]);

  if (!result) return null;

  return (
    <div className="flex items-center gap-3 px-3 py-0.5 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded text-sm text-green-800 dark:text-green-300 ml-2">
      <span>
        Σ <strong>{formatBRL(result.sum)}</strong>
      </span>
      <span className="text-green-600 dark:text-green-400">Média: {formatBRL(result.avg)}</span>
      <span className="text-green-400 dark:text-green-500 text-xs">({result.count} valores)</span>
      <button
        onClick={() => navigator.clipboard.writeText(formatBRL(result.sum))}
        className="text-xs text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200 underline hover:no-underline"
      >
        Copiar
      </button>
    </div>
  );
}
