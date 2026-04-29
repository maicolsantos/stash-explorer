import * as vscode from "vscode";
import { GitService, StashEntry } from "./gitService";

export class StashItem extends vscode.TreeItem {
  constructor(public readonly entry: StashEntry) {
    super(entry.message, vscode.TreeItemCollapsibleState.None);
    this.description = `${entry.ref}  •  ${entry.branch}`;
    this.iconPath = new vscode.ThemeIcon("archive");
    this.contextValue = "stashEntry";
    this.tooltip = `${entry.ref}\nBranch: ${entry.branch}\n${entry.message}`;
    this.command = {
      command: "stash.showDiff",
      title: "Show Diff",
      arguments: [this],
    };
  }
}

export class StashProvider implements vscode.TreeDataProvider<StashItem> {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(private readonly git: GitService) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: StashItem): vscode.TreeItem {
    return element;
  }

  getChildren(): vscode.ProviderResult<StashItem[]> {
    try {
      return this.git.listStashes().map((entry) => new StashItem(entry));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      vscode.window.showErrorMessage(`Stash Explorer: ${msg}`);
      return [];
    }
  }
}
