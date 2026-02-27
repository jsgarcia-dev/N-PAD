import { Extension } from "@tiptap/core";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { Plugin, PluginKey } from "@tiptap/pm/state";

export interface SearchAndReplaceStorage {
  searchTerm: string;
  replaceTerm: string;
  results: { from: number; to: number }[];
  resultIndex: number;
}

// Exported helper — avoids the TS browser `Storage` API name conflict at call sites
export function getSearchStorage(editor: { storage: unknown }): SearchAndReplaceStorage | undefined {
  const s = (editor.storage as Record<string, unknown>)["searchAndReplace"];
  if (!s) return undefined;
  return s as SearchAndReplaceStorage;
}

// Internal alias used by commands (always present when the extension is registered)
function getStorage(editor: { storage: unknown }): SearchAndReplaceStorage {
  return getSearchStorage(editor) as SearchAndReplaceStorage;
}

const searchPluginKey = new PluginKey<DecorationSet>("searchAndReplace");

function buildDecorations(
  doc: import("@tiptap/pm/model").Node,
  searchTerm: string,
  resultIndex: number,
  results: { from: number; to: number }[]
): DecorationSet {
  if (!searchTerm || results.length === 0) return DecorationSet.empty;

  const decorations: Decoration[] = results.map((r, i) =>
    Decoration.inline(r.from, r.to, {
      class:
        i === resultIndex
          ? "search-result search-result--current"
          : "search-result",
    })
  );
  return DecorationSet.create(doc, decorations);
}

function findResults(
  doc: import("@tiptap/pm/model").Node,
  searchTerm: string,
  disableRegex: boolean
): { from: number; to: number }[] {
  if (!searchTerm) return [];

  const results: { from: number; to: number }[] = [];

  let regex: RegExp;
  try {
    regex = disableRegex
      ? new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")
      : new RegExp(searchTerm, "gi");
  } catch {
    return [];
  }

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    let match: RegExpExecArray | null;
    regex.lastIndex = 0;
    while ((match = regex.exec(node.text)) !== null) {
      results.push({ from: pos + match.index, to: pos + match.index + match[0].length });
    }
  });

  return results;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    searchAndReplace: {
      setSearchTerm: (term: string) => ReturnType;
      setReplaceTerm: (term: string) => ReturnType;
      nextSearchResult: () => ReturnType;
      previousSearchResult: () => ReturnType;
      replace: () => ReturnType;
      replaceAll: () => ReturnType;
    };
  }
}

export interface SearchAndReplaceOptions {
  disableRegex: boolean;
}

export const SearchAndReplaceExtension = Extension.create<
  SearchAndReplaceOptions,
  SearchAndReplaceStorage
>({
  name: "searchAndReplace",

  addOptions() {
    return { disableRegex: false };
  },

  addStorage() {
    return {
      searchTerm: "",
      replaceTerm: "",
      results: [],
      resultIndex: 0,
    };
  },

  addCommands() {
    return {
      setSearchTerm:
        (term: string) =>
        ({ editor }) => {
          const storage = getStorage(editor);
          storage.searchTerm = term;
          storage.resultIndex = 0;
          const disableRegex =
            editor.extensionManager.extensions.find(
              (e) => e.name === "searchAndReplace"
            )?.options?.disableRegex ?? false;
          const results = findResults(editor.state.doc, term, disableRegex);
          storage.results = results;
          const { tr } = editor.state;
          tr.setMeta(searchPluginKey, { searchTerm: term, resultIndex: 0, results });
          editor.view.dispatch(tr);
          return true;
        },

      setReplaceTerm:
        (term: string) =>
        ({ editor }) => {
          getStorage(editor).replaceTerm = term;
          return true;
        },

      nextSearchResult:
        () =>
        ({ editor }) => {
          const storage = getStorage(editor);
          if (storage.results.length === 0) return false;
          storage.resultIndex = (storage.resultIndex + 1) % storage.results.length;
          const { tr } = editor.state;
          tr.setMeta(searchPluginKey, {
            searchTerm: storage.searchTerm,
            resultIndex: storage.resultIndex,
            results: storage.results,
          });
          editor.view.dispatch(tr);
          const result = storage.results[storage.resultIndex];
          if (result) {
            editor.commands.setTextSelection({ from: result.from, to: result.to });
            editor.commands.scrollIntoView();
          }
          return true;
        },

      previousSearchResult:
        () =>
        ({ editor }) => {
          const storage = getStorage(editor);
          if (storage.results.length === 0) return false;
          storage.resultIndex =
            (storage.resultIndex - 1 + storage.results.length) %
            storage.results.length;
          const { tr } = editor.state;
          tr.setMeta(searchPluginKey, {
            searchTerm: storage.searchTerm,
            resultIndex: storage.resultIndex,
            results: storage.results,
          });
          editor.view.dispatch(tr);
          const result = storage.results[storage.resultIndex];
          if (result) {
            editor.commands.setTextSelection({ from: result.from, to: result.to });
            editor.commands.scrollIntoView();
          }
          return true;
        },

      replace:
        () =>
        ({ editor, commands }) => {
          const storage = getStorage(editor);
          if (storage.results.length === 0) return false;
          const result = storage.results[storage.resultIndex];
          if (!result) return false;
          commands.setTextSelection({ from: result.from, to: result.to });
          commands.insertContent(storage.replaceTerm);
          const disableRegex =
            editor.extensionManager.extensions.find(
              (e) => e.name === "searchAndReplace"
            )?.options?.disableRegex ?? false;
          const newResults = findResults(editor.state.doc, storage.searchTerm, disableRegex);
          storage.results = newResults;
          storage.resultIndex = Math.min(storage.resultIndex, Math.max(0, newResults.length - 1));
          const { tr } = editor.state;
          tr.setMeta(searchPluginKey, {
            searchTerm: storage.searchTerm,
            resultIndex: storage.resultIndex,
            results: newResults,
          });
          editor.view.dispatch(tr);
          return true;
        },

      replaceAll:
        () =>
        ({ editor }) => {
          const storage = getStorage(editor);
          if (storage.results.length === 0) return false;
          const disableRegex =
            editor.extensionManager.extensions.find(
              (e) => e.name === "searchAndReplace"
            )?.options?.disableRegex ?? false;

          const results = findResults(editor.state.doc, storage.searchTerm, disableRegex);
          const { tr } = editor.state;
          // Replace from back to front to preserve positions
          for (let i = results.length - 1; i >= 0; i--) {
            const r = results[i];
            if (storage.replaceTerm) {
              // Note: Replacement text is inserted as plain text without marks (bold, italic, etc.)
              // are not preserved. This is a known limitation of the current implementation.
              tr.replaceWith(r.from, r.to, editor.schema.text(storage.replaceTerm));
            } else {
              tr.delete(r.from, r.to);
            }
          }
          editor.view.dispatch(tr);
          storage.results = [];
          storage.resultIndex = 0;
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    const extension = this;
    return [
      new Plugin({
        key: searchPluginKey,
        state: {
          init() {
            return DecorationSet.empty;
          },
          apply(tr, oldSet) {
            const meta = tr.getMeta(searchPluginKey) as
              | {
                  searchTerm: string;
                  resultIndex: number;
                  results: { from: number; to: number }[];
                }
              | undefined;
            if (meta !== undefined) {
              return buildDecorations(tr.doc, meta.searchTerm, meta.resultIndex, meta.results);
            }
            if (tr.docChanged) {
              const storage = extension.storage as SearchAndReplaceStorage;
              if (!storage.searchTerm) return DecorationSet.empty;
              const disableRegex =
                (extension.options as SearchAndReplaceOptions).disableRegex ?? false;
              const results = findResults(tr.doc, storage.searchTerm, disableRegex);
              storage.results = results;
              return buildDecorations(tr.doc, storage.searchTerm, storage.resultIndex, results);
            }
            return oldSet.map(tr.mapping, tr.doc);
          },
        },
        props: {
          decorations(state) {
            return searchPluginKey.getState(state);
          },
        },
      }),
    ];
  },
});
