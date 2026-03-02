import { Editor } from "@tiptap/react";

interface Props {
  editor: Editor | null;
}

export function TableDropdown({ editor }: Props) {
  const e = editor;
  const inTable = e?.isActive("table") ?? false;

  return (
    <div className="relative group">
      <button
        disabled={!e}
        className="px-2 py-1 text-sm rounded transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
        title="Tabela"
      >
        ⊞
      </button>
      <div className="hidden group-hover:block absolute bottom-full left-0 mb-1 bg-white dark:bg-[#252525] border border-gray-200 dark:border-gray-700 rounded shadow-lg py-1 z-50 min-w-[180px]">
        <button
          onClick={() =>
            e
              ?.chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
          className="w-full text-left px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-700 dark:text-gray-300"
        >
          Inserir tabela
        </button>
        <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />
        <button
          disabled={!inTable}
          onClick={() => e?.chain().focus().addRowAfter().run()}
          className="w-full text-left px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Adicionar linha abaixo
        </button>
        <button
          disabled={!inTable}
          onClick={() => e?.chain().focus().deleteRow().run()}
          className="w-full text-left px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Remover linha
        </button>
        <button
          disabled={!inTable}
          onClick={() => e?.chain().focus().addColumnAfter().run()}
          className="w-full text-left px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Adicionar coluna à direita
        </button>
        <button
          disabled={!inTable}
          onClick={() => e?.chain().focus().deleteColumn().run()}
          className="w-full text-left px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Remover coluna
        </button>
        <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />
        <button
          disabled={!inTable}
          onClick={() => e?.chain().focus().deleteTable().run()}
          className="w-full text-left px-3 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-red-600 dark:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Remover tabela
        </button>
      </div>
    </div>
  );
}
