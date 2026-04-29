import * as vscode from "vscode";
import { GitService } from "./gitService";

export const DIFF_SCHEME = "stash-diff";

export class DiffProvider implements vscode.TextDocumentContentProvider {
  constructor(private readonly git: GitService) {}

  provideTextDocumentContent(uri: vscode.Uri): string {
    // URI path encodes the stash ref, e.g. /stash@{0}
    const ref = decodeURIComponent(uri.path.slice(1));
    try {
      return this.git.showDiff(ref);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return `Error loading diff for ${ref}:\n${msg}`;
    }
  }
}
