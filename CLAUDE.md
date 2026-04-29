# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Visão Geral

Extensão do VSCode para visualizar e gerir git stashes na barra lateral SCM. Permite ver diff, pop, apply e drop sem sair do editor.

**Stack:** TypeScript · VSCode Extension API · Node.js `child_process`

## Comandos

```bash
npm run compile          # compilar uma vez
npm run watch            # watch mode (desenvolvimento)
npx vsce package         # gerar .vsix
code --install-extension stash-explorer-*.vsix  # instalar localmente
```

Debug: abrir no VSCode → F5 (abre "Extension Development Host").

## Verificação antes de considerar completo

1. `npm run compile` — zero erros TypeScript
2. F5 → testar manualmente na janela de debug
3. TreeView aparece no painel SCM
4. Todos os comandos (pop, apply, drop, show diff) funcionam num repo git real com 2-3 stashes

## Arquitectura

```
src/
  extension.ts      # activate() — ponto de entrada, regista tudo
  gitService.ts     # execSync wrappers para comandos git (timeout 5s)
  stashProvider.ts  # TreeDataProvider — lista de stashes (flat, sem collapse)
  diffProvider.ts   # TextDocumentContentProvider — scheme "stash-diff"
package.json        # contributes.commands, contributes.views, menus
```

Fluxo de dados: `extension.ts` instancia `GitService` e `StashProvider`, regista `diffProvider` com o scheme `stash-diff`, e liga comandos VSCode aos métodos correspondentes. Refresh da TreeView via `EventEmitter<void>.fire()`.

## Convenções críticas

- **Sem `any` implícito** — TypeScript strict mode
- Erros git capturados com try/catch; nunca crashes silenciosos
- Comandos perigosos (drop, pop) — `showWarningMessage` modal obrigatório antes de executar
- Nomes de comandos: padrão `stash.<ação>` (ex: `stash.pop`)
- `contextValue = "stashEntry"` em todos os TreeItems (menus inline dependem disto)
- Todos os disposables em `context.subscriptions` — memory leaks são problema real em extensões
- Usar `vscode.ThemeIcon` para ícones (nunca paths absolutos)
- **Não usar `shell: true`** no execSync sem sanitizar inputs
- Sem dependências de runtime — só VSCode API e Node built-ins

## Comportamento por funcionalidade

| Funcionalidade | Modal | Após executar |
|---|---|---|
| Show Diff | Não | — (só leitura, abre `ViewColumn.Beside`) |
| Apply | Não | `provider.refresh()` |
| Pop | Sim | `provider.refresh()` |
| Drop | Sim ("apagar permanentemente") | `provider.refresh()` |

TreeView: cada item mostra mensagem do stash + `stash@{N}` + branch de origem. Ícone `ThemeIcon("archive")`.

## Contexto de desenvolvimento

`workspaceFolders?.[0]?.uri.fsPath` pode ser `undefined` — tratar sempre esse caso em `gitService.ts`.
