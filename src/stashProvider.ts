import * as path from "path";
import * as vscode from "vscode";
import { GitService, StashEntry } from "./gitService";

export class StashItem extends vscode.TreeItem {
  constructor(public readonly entry: StashEntry) {
    super(entry.message, vscode.TreeItemCollapsibleState.Collapsed);
    this.description = `${entry.ref}  •  ${entry.branch}`;
    this.iconPath = new vscode.ThemeIcon("archive");
    this.contextValue = "stashEntry";
    this.tooltip = `${entry.ref}\nBranch: ${entry.branch}\n${entry.message}`;
  }
}

export class StashFileItem extends vscode.TreeItem {
  constructor(
    public readonly ref: string,
    public readonly filepath: string,
    status: string
  ) {
    super(path.posix.basename(filepath), vscode.TreeItemCollapsibleState.None);
    const dir = path.posix.dirname(filepath);
    this.description = dir !== "." ? dir : "";
    this.contextValue = "stashFileEntry";
    this.iconPath = new vscode.ThemeIcon(
      status === "A" ? "diff-added" : status === "D" ? "diff-removed" : "diff-modified"
    );
    this.command = {
      command: "stash.showFileDiff",
      title: "Show Diff",
      arguments: [this],
    };
  }
}

export class StashProvider implements vscode.TreeDataProvider<StashItem | StashFileItem> {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(private readonly git: GitService) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: StashItem | StashFileItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: StashItem): vscode.ProviderResult<StashItem[] | StashFileItem[]> {
    if (element) {
      try {
        return this.git
          .listStashFiles(element.entry.ref)
          .map(({ filepath, status }) => new StashFileItem(element.entry.ref, filepath, status));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        vscode.window.showErrorMessage(`Stash Explorer: ${msg}`);
        return [];
      }
    }
    try {
      return this.git.listStashes().map((entry) => new StashItem(entry));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      vscode.window.showErrorMessage(`Stash Explorer: ${msg}`);
      return [];
    }
  }
}
