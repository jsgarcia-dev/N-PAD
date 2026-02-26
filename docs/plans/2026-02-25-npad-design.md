# N-PAD — Design Document

**Data:** 2026-02-25
**Status:** Aprovado
**Stack:** Tauri 2 + Rust + React 19 + TailwindCSS 4 + TipTap 2

---

## 1. Visão Geral

N-PAD é um bloco de notas moderno para Windows, com editor de texto rico no estilo Typora (Markdown renderizado inline), gerenciamento de múltiplos arquivos em hierarquia de pastas, abas, split view, e funcionalidades avançadas como detecção financeira automática e highlight colorido.

Todos os arquivos são salvos em formato `.md` (Markdown com HTML inline para highlights).

---

## 2. Arquitetura Geral

```
┌─────────────────────────────────────────────────────┐
│                    N-PAD (Tauri 2)                  │
│  ┌──────────────────────────────────────────────┐   │
│  │            React 19 + TailwindCSS             │   │
│  │  ┌──────────┐  ┌────────────────────────┐    │   │
│  │  │ Sidebar  │  │     Editor Area        │    │   │
│  │  │ (pastas/ │  │  ┌──────┬──────────┐   │    │   │
│  │  │  notas)  │  │  │ Tab1 │  Tab 2   │   │    │   │
│  │  │          │  │  ├──────┴──────────┤   │    │   │
│  │  │          │  │  │ TipTap Editor  │   │    │   │
│  │  │          │  │  │  (split view)  │   │    │   │
│  │  └──────────┘  └────────────────────────┘    │   │
│  └──────────────────────────────────────────────┘   │
│                         │                           │
│              Tauri Commands (IPC)                   │
│                         │                           │
│  ┌──────────────────────────────────────────────┐   │
│  │              Rust Backend                    │   │
│  │  • fs: ler/escrever .md                      │   │
│  │  • watch: detectar mudanças externas         │   │
│  │  • dialog: Save As nativo                    │   │
│  │  • path: resolver caminhos de workspace      │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

**Comunicação:** React chama `invoke()` do Tauri para operações de arquivo. Rust emite eventos para o React quando arquivos mudam externamente.

**Estado global:** Zustand para gerenciar abas abertas, nota ativa, split view, workspace root.

---

## 3. Layout da UI

```
┌─────────────────────────────────────────────────────────────────┐
│  TOOLBAR                                                        │
│  [Arquivo ▾] [Editar ▾] [Exibir ▾]  │  [H1▾][≡▾][B][I][S][⇆][🔗][⊞] [🎨▾][⚙] │
├──────────────────┬──────────────────────────────────────────────┤
│  SIDEBAR         │  TABS BAR                                    │
│  ┌─ 📁 Trabalho  │  [nota-reunião.md ×] [ideias.md ×] [+]      │
│  │  ├─ 📄 ata    ├──────────────────────────────────────────────┤
│  │  └─ 📄 ideas  │  EDITOR ESQUERDO    │  EDITOR DIREITO        │
│  ├─ 📁 Pessoal   │  (TipTap)           │  (TipTap - split)      │
│  │  └─ 📄 diário │                     │                        │
│  └─ [+ Nova nota]│                     │                        │
│  └─ [+ Nova pasta│                     │                        │
│                  │  STATUS BAR: palavras | linhas | R$ total    │
└──────────────────┴──────────────────────────────────────────────┘
```

---

## 4. Componentes

| Componente | Responsabilidade |
|---|---|
| `Toolbar` | Menus (Arquivo/Editar/Exibir) + botões de formatação TipTap |
| `Sidebar` | Árvore de pastas/notas, drag-and-drop, criar/renomear/deletar |
| `TabBar` | Abas abertas, indicador de não-salvo (•), fechar |
| `EditorPane` | Instância do TipTap, recebe a nota ativa da aba |
| `SplitView` | Container que divide dois `EditorPane` lado a lado |
| `StatusBar` | Contagem de palavras, linhas, soma de valores R$ visíveis |
| `ColorPicker` | Paleta flutuante ao selecionar texto (8 cores + transparente) |
| `CalcPopup` | Popup com resultado ao detectar seleção com valores monetários |

### Extensões customizadas do TipTap

- **`MoneyExtension`** — detecta padrões `R$ 00,00` / `$00.00`, aplica decoration visual e alimenta o StatusBar
- **`HighlightColorExtension`** — highlight com 8 cores, salva como `<mark style="background:#cor">` no `.md`
- **`IndentExtension`** — controle de indentação com Tab/Shift+Tab e botão na toolbar
- **`MultipleSelectionExtension`** — múltiplas seleções com Ctrl+D (próxima ocorrência)

---

## 5. Fluxo de Dados

### Workspace

- Na primeira abertura, usuário escolhe pasta raiz do workspace
- Caminho salvo em `~/.config/npad/config.json`
- Sidebar reflete exatamente a estrutura de diretórios do filesystem

### Ciclo de vida de uma nota

```
Usuário digita
     │
     ▼
TipTap (estado em memória)
     │
     ├─── Auto-save a cada 2s de inatividade ──► Rust: write_file(.md)
     │
     └─── Ctrl+S / "Salvar" ──────────────────► Rust: write_file(.md)

"Salvar Como" ──► Rust: native dialog (escolhe pasta) ──► write_file(.md)
```

### Formato do arquivo salvo

```markdown
# Título da nota

Texto normal com **negrito** e _itálico_.

Valor detectado: R$ 150,00 e R$ 80,00

<mark style="background:#fef08a">texto destacado amarelo</mark>
```

### Detecção financeira

```
Regex:
  /R\$\s?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/g
  /\$(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/g

Fluxo:
  1. Regex detecta valores ao digitar/colar
  2. Aplica decoration visual (sublinhado verde sutil)
  3. StatusBar atualiza: "Σ R$ 230,00"
  4. Ao selecionar texto com valores → CalcPopup: soma + média + [Copiar]
```

### Estado global (Zustand)

```typescript
{
  workspacePath: string,
  openTabs: Tab[],          // { id, path, isDirty, content }
  activeTabId: string,
  splitView: boolean,
  splitTabId: string | null,
  moneyDecorations: MoneyMatch[]
}
```

### Watch de arquivos externos

```
Rust: notify::watcher detecta mudança no .md
     │
     ▼
Tauri event: "file-changed" com path
     │
     ▼
React: sem edições pendentes → recarrega automaticamente
       com edições pendentes → dialog "Arquivo mudou externamente"
```

---

## 6. Funcionalidades e Atalhos

### Menus

| Menu | Itens |
|---|---|
| Arquivo | Novo arquivo, Nova pasta, Abrir workspace, Salvar `Ctrl+S`, Salvar Como `Ctrl+Shift+S`, Fechar aba `Ctrl+W`, Exportar HTML/PDF |
| Editar | Desfazer `Ctrl+Z`, Refazer `Ctrl+Y`, Copiar, Colar, Localizar `Ctrl+F`, Substituir `Ctrl+H` |
| Exibir | Toggle Sidebar `Ctrl+B`, Split View `Ctrl+\`, Zoom +/-, Tema Claro/Escuro `Ctrl+Shift+T`, Zen Mode `F11` |

### Atalhos do editor

| Ação | Atalho |
|---|---|
| Negrito | `Ctrl+B` |
| Itálico | `Ctrl+I` |
| Tachado | `Ctrl+Shift+X` |
| Heading 1/2/3 | `Ctrl+1` / `Ctrl+2` / `Ctrl+3` |
| Lista com marcador | `Ctrl+Shift+8` |
| Lista numerada | `Ctrl+Shift+7` |
| Indentação + / - | `Tab` / `Shift+Tab` |
| Múltipla seleção | `Ctrl+D` |
| Highlight cor | Selecionar texto → botão `🎨` na toolbar |
| Calcular seleção | Selecionar valores → `Ctrl+Enter` ou CalcPopup |
| Localizar | `Ctrl+F` |

### ColorPicker

- 8 cores: amarelo `#fef08a`, verde `#bbf7d0`, azul `#bfdbfe`, rosa `#fbcfe8`, laranja `#fed7aa`, roxo `#e9d5ff`, vermelho `#fecaca`, cinza `#e5e7eb`
- 1 opção "remover highlight"
- Dropdown no botão `🎨` da toolbar quando há texto selecionado
- Salva como `<mark style="background:#hex">texto</mark>`

### Funcionalidades extras

| Feature | Descrição |
|---|---|
| Word count live | Contagem de palavras/caracteres na status bar |
| Zen mode | `F11` esconde tudo exceto editor, fonte maior |
| Tema claro/escuro | Toggle `Ctrl+Shift+T`, preferência salva |
| Busca global | `Ctrl+Shift+F` busca em todas as notas do workspace |
| Pins de notas | Fixar notas favoritas no topo da sidebar |
| Preview de imagem | Imagens referenciadas no `.md` renderizam inline |
| Exportar HTML/PDF | Menu Arquivo → Exportar |
| Auto-backup | Cópia `.md.bak` antes de sobrescrever |

---

## 7. Tratamento de Erros

| Cenário | Comportamento |
|---|---|
| Falha ao salvar | Toast de erro + aba marcada com `⚠` |
| Arquivo deletado externamente | Dialog: "Manter em memória ou fechar?" |
| Arquivo modificado externamente | Dialog: "Recarregar ou manter edições?" |
| Workspace inacessível | Tela de boas-vindas pedindo novo workspace |
| Permissão negada para escrita | Toast explicativo + opção "Salvar Como" |

---

## 8. Estrutura do Projeto

```
n-pad/
├── src-tauri/
│   ├── src/
│   │   ├── main.rs
│   │   ├── commands/
│   │   │   ├── fs.rs
│   │   │   ├── watcher.rs
│   │   │   └── dialog.rs
│   │   └── config.rs
│   └── Cargo.toml
│
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── store/
│   │   └── useAppStore.ts
│   ├── components/
│   │   ├── Toolbar/
│   │   ├── Sidebar/
│   │   ├── TabBar/
│   │   ├── EditorPane/
│   │   ├── SplitView/
│   │   ├── StatusBar/
│   │   ├── ColorPicker/
│   │   └── CalcPopup/
│   ├── editor/
│   │   └── extensions/
│   │       ├── MoneyExtension.ts
│   │       ├── HighlightColorExtension.ts
│   │       ├── IndentExtension.ts
│   │       └── MultipleSelectionExtension.ts
│   └── hooks/
│       ├── useFileWatcher.ts
│       └── useAutoSave.ts
│
├── package.json
├── vite.config.ts
└── tailwind.config.ts
```

---

## 9. Tech Stack

| Camada | Tecnologia |
|---|---|
| Shell nativo | Tauri 2 |
| Backend | Rust (commands, fs, watcher) |
| Frontend framework | React 19 |
| Estilo | TailwindCSS 4 |
| Editor engine | TipTap 2 |
| Estado global | Zustand |
| Build tool | Vite |
| File watching | `notify` crate (Rust) |
