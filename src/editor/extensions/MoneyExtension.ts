import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// Matches R$ 1.234,56 or R$1234 or $100.00 or $1,000
const BRL_REGEX = /R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/g;
const USD_REGEX = /(?<!R)\$(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)/g;

export function extractMoneyValues(text: string): number[] {
  const values: number[] = [];

  let match: RegExpExecArray | null;

  const brlRegex = new RegExp(BRL_REGEX.source, "g");
  while ((match = brlRegex.exec(text)) !== null) {
    const raw = match[1];
    // BRL format: dots as thousands separator, comma as decimal
    const normalized = raw.replace(/\./g, "").replace(",", ".");
    const val = parseFloat(normalized);
    if (!isNaN(val)) values.push(val);
  }

  const usdRegex = new RegExp(USD_REGEX.source, "g");
  while ((match = usdRegex.exec(text)) !== null) {
    const raw = match[1];
    // USD format: commas as thousands separator, dot as decimal
    const normalized = raw.replace(/,/g, "");
    const val = parseFloat(normalized);
    if (!isNaN(val)) values.push(val);
  }

  return values;
}

export function sumMoneyValues(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

const moneyKey = new PluginKey("money");

export const MoneyExtension = Extension.create({
  name: "money",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: moneyKey,
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            const allRegex = new RegExp(
              `(${BRL_REGEX.source})|(${USD_REGEX.source})`,
              "g"
            );
            state.doc.descendants((node, pos) => {
              if (!node.isText || !node.text) return;
              let m: RegExpExecArray | null;
              const regex = new RegExp(allRegex.source, "g");
              while ((m = regex.exec(node.text)) !== null) {
                decorations.push(
                  Decoration.inline(
                    pos + m.index,
                    pos + m.index + m[0].length,
                    { class: "npad-money" }
                  )
                );
              }
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
