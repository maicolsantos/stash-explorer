import * as path from "path";
import * as vscode from "vscode";
import { FileContentProvider, FILE_SCHEME } from "./fileContentProvider";
import { GitService } from "./gitService";
import { StashFileItem, StashItem, StashProvider } from "./stashProvider";

export function activate(context: vscode.ExtensionContext): void {
  const git = new GitService();
  const provider = new StashProvider(git);
  const fileContentProvider = new FileContentProvider(git);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider("stashExplorer", provider),
    vscode.workspace.registerTextDocumentContentProvider(FILE_SCHEME, fileContentProvider),

    vscode.commands.registerCommand("stash.refresh", () => {
      provider.refresh();
    }),

    vscode.commands.registerCommand("stash.showFileDiff", async (item: StashFileItem) => {
      const { ref, filepath } = item;
      const beforeUri = vscode.Uri.from({
        scheme: FILE_SCHEME,
        authority: encodeURIComponent(`${ref}^`),
        path: `/${filepath}`,
      });
      const afterUri = vscode.Uri.from({
        scheme: FILE_SCHEME,
        authority: encodeURIComponent(ref),
        path: `/${filepath}`,
      });
      const title = `${path.posix.basename(filepath)} (${ref})`;
      await vscode.commands.executeCommand("vscode.diff", beforeUri, afterUri, title);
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
