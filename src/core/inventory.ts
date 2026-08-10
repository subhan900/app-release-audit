import { readdir, stat } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { matchesGlob } from "./glob.js";
import type { InventoryFile } from "./types.js";

export async function buildInventory(root: string, exclude: string[]): Promise<InventoryFile[]> {
  const files: InventoryFile[] = [];

  async function visit(directory: string): Promise<void> {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));

    for (const entry of entries) {
      const absolutePath = resolve(directory, entry.name);
      const relativePath = relative(root, absolutePath).replaceAll("\\", "/");
      const directoryCandidate = entry.isDirectory() ? `${relativePath}/` : relativePath;
      if (exclude.some((pattern) => matchesGlob(relativePath, pattern) || matchesGlob(directoryCandidate, pattern))) {
        continue;
      }
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        await visit(absolutePath);
      } else if (entry.isFile()) {
        const metadata = await stat(absolutePath);
        files.push({ absolutePath, relativePath, size: metadata.size });
      }
    }
  }

  await visit(root);
  return files;
}
