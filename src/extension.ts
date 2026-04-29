import * as vscode from "vscode";
import { GitService } from "./gitService";
import { StashItem, StashProvider } from "./stashProvider";
import { DiffProvider, DIFF_SCHEME } from "./diffProvider";

export function activate(context: vscode.ExtensionContext): void {
  const repoPath = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!repoPath) {
    return;
  }

  const git = new GitService(repoPath);
  const provider = new StashProvider(git);
  const diffProvider = new DiffProvider(git);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider("stashExplorer", provider),
    vscode.workspace.registerTextDocumentContentProvider(DIFF_SCHEME, diffProvider),

    vscode.commands.registerCommand("stash.refresh", () => {
      provider.refresh();
    }),

    vscode.commands.registerCommand("stash.showDiff", async (item: StashItem) => {
      const uri = vscode.Uri.from({
        scheme: DIFF_SCHEME,
        path: `/${encodeURIComponent(item.entry.ref)}`,
        query: String(Date.now()), // bust cache so re-open fetches fresh diff
      });
      const doc = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(doc, {
        viewColumn: vscode.ViewColumn.Beside,
        preview: true,
      });
    }),

    vscode.commands.registerCommand("stash.apply", async (item: StashItem) => {
      try {
        git.apply(item.entry.ref);
        provider.refresh();
        vscode.window.showInformationMessage(`Applied ${item.entry.ref}`);
      } catch (err) {
        showError(err);
      }
    }),

    vscode.commands.registerCommand("stash.pop", async (item: StashItem) => {
      const confirm = await vscode.window.showWarningMessage(
        `Pop ${item.entry.ref}? This will remove it from the stash list.`,
        { modal: true },
        "Pop"
      );
      if (confirm !== "Pop") {
        return;
      }
      try {
        git.pop(item.entry.ref);
        provider.refresh();
        vscode.window.showInformationMessage(`Popped ${item.entry.ref}`);
      } catch (err) {
        showError(err);
      }
    }),

    vscode.commands.registerCommand("stash.drop", async (item: StashItem) => {
      const confirm = await vscode.window.showWarningMessage(
        `Apagar permanentemente ${item.entry.ref}? Esta acção não pode ser desfeita.`,
        { modal: true },
        "Apagar"
      );
      if (confirm !== "Apagar") {
        return;
      }
      try {
        git.drop(item.entry.ref);
        provider.refresh();
        vscode.window.showInformationMessage(`Dropped ${item.entry.ref}`);
      } catch (err) {
        showError(err);
      }
    })
  );
}

export function deactivate(): void {}

function showError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  vscode.window.showErrorMessage(`Stash Explorer: ${msg}`);
}
