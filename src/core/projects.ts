import type { InventoryFile, ProjectKind } from "./types.js";

export async function detectProjectKinds(
  files: InventoryFile[],
  readText: (file: InventoryFile) => Promise<string | undefined>
): Promise<ProjectKind[]> {
  const kinds = new Set<ProjectKind>();
  const pubspec = files.find((file) => file.relativePath === "pubspec.yaml");
  const packageFile = files.find((file) => file.relativePath === "package.json");

  if (pubspec) {
    const text = await readText(pubspec);
    if (/\bsdk:\s*flutter\b/m.test(text ?? "") || /\bflutter:\s*$/m.test(text ?? "")) {
      kinds.add("flutter");
    }
  }

  if (packageFile) {
    kinds.add("node");
    const text = await readText(packageFile);
    if (/"vite"\s*:/.test(text ?? "")) kinds.add("vite");
  }

  if (kinds.size === 0) kinds.add("unknown");
  return [...kinds];
}
