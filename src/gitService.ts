import { spawnSync } from "child_process";
import * as vscode from "vscode";

export interface StashEntry {
  index: number;
  ref: string;       // stash@{N}
  branch: string;
  message: string;
}

const SEP = "|||";

export class GitService {
  private get repoPath(): string {
    return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
  }

  listStashes(): StashEntry[] {
    if (!this.repoPath) {
      return [];
    }
    const output = this.exec(["stash", "list", `--format=%gd${SEP}%gs`]);
    if (!output) {
      return [];
    }

    return output
      .split("\n")
      .filter(Boolean)
      .map((line, index) => {
        const [ref, subject] = line.split(SEP);
        const match = subject?.match(/^(?:WIP on|On) ([^:]+): (.+)$/);
        return {
          index,
          ref: ref?.trim() ?? `stash@{${index}}`,
          branch: match?.[1] ?? "unknown",
          message: match?.[2] ?? subject?.trim() ?? "",
        };
      })
      .reverse();
  }

  listStashFiles(ref: string): Array<{ filepath: string; status: string }> {
    const output = this.exec(["stash", "show", "--name-status", ref]);
    return output
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const tab = line.indexOf("\t");
        return {
          status: line.slice(0, tab).trim(),
          filepath: line.slice(tab + 1).trim(),
        };
      });
  }

  getFileContent(treeish: string, filepath: string): string {
    try {
      return this.exec(["show", `${treeish}:${filepath}`]);
    } catch {
      return "";
    }
  }

  apply(ref: string): void {
    this.exec(["stash", "apply", ref]);
  }

  pop(ref: string): void {
    this.exec(["stash", "pop", ref]);
  }

  drop(ref: string): void {
    this.exec(["stash", "drop", ref]);
  }

  private exec(args: string[]): string {
    const result = spawnSync("git", args, {
      cwd: this.repoPath,
      timeout: 5000,
      encoding: "utf8",
    });
    if (result.error) {
      throw new Error(`git command failed: ${result.error.message}`);
    }
    if (result.status !== 0) {
      throw new Error(`git command failed: ${result.stderr}`);
    }
    return result.stdout.trim();
  }
}
