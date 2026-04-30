import * as vscode from "vscode";
import { GitService } from "./gitService";

export const FILE_SCHEME = "stash-file";

export class FileContentProvider implements vscode.TextDocumentContentProvider {
  constructor(private readonly git: GitService) {}

  provideTextDocumentContent(uri: vscode.Uri): string {
    // authority = encodeURIComponent(treeish), path = /filepath
    const treeish = decodeURIComponent(uri.authority);
    const filepath = uri.path.slice(1);
    return this.git.getFileContent(treeish, filepath);
  }
}
