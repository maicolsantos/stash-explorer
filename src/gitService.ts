import { execSync } from "child_process";

export interface StashEntry {
  index: number;
  ref: string;       // stash@{N}
  branch: string;
  message: string;
}

export class GitService {
  constructor(private readonly repoPath: string) {}

  listStashes(): StashEntry[] {
    const output = this.exec("git stash list --format=%gd|||%gs");
    if (!output) {
      return [];
    }

    return output
      .split("\n")
      .filter(Boolean)
      .map((line, index) => {
        const [ref, subject] = line.split("|||");
        // subject format: "WIP on <branch>: <msg>" or "On <branch>: <msg>"
        const match = subject?.match(/^(?:WIP on|On) ([^:]+): (.+)$/);
        return {
          index,
          ref: ref?.trim() ?? `stash@{${index}}`,
          branch: match?.[1] ?? "unknown",
          message: match?.[2] ?? subject?.trim() ?? "",
        };
      });
  }

  showDiff(ref: string): string {
    return this.exec(`git stash show -p "${ref}"`);
  }

  apply(ref: string): void {
    this.exec(`git stash apply "${ref}"`);
  }

  pop(ref: string): void {
    this.exec(`git stash pop "${ref}"`);
  }

  drop(ref: string): void {
    this.exec(`git stash drop "${ref}"`);
  }

  private exec(command: string): string {
    try {
      return execSync(command, {
        cwd: this.repoPath,
        timeout: 5000,
        encoding: "utf8",
      }).trim();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`git command failed: ${msg}`);
    }
  }
}
