import { App } from 'obsidian';

// Creates the folder and any missing parent folders. `vault.create` and
// `adapter.writeBinary` fail with ENOENT when the target folder does not exist.
// Returns the folder path to use, which differs in letter case from `folderPath` when the file system
// is case-insensitive and the folder already exists with another spelling.
export async function ensureFolderExists(app: App, folderPath: string): Promise<string> {
  const segments = folderPath.split('/').filter(segment => segment.trim() !== '' && segment !== '.');
  let current = '';
  for (const segment of segments) {
    current = current ? `${current}/${segment}` : segment;
    if (app.vault.getAbstractFileByPath(current)) continue;
    try {
      await app.vault.createFolder(current);
    } catch (error) {
      // Another call may have created it in the meantime.
      if (app.vault.getAbstractFileByPath(current)) continue;
      if (!/already exists/i.test(String(error))) throw error;
      const lowerCased = current.toLowerCase();
      // Only folders have `children`; a file with the same name cannot be used.
      const match = app.vault
        .getAllLoadedFiles()
        .find(file => 'children' in file && file.path.toLowerCase() === lowerCased);
      if (!match) throw error;
      current = match.path;
    }
  }
  return current;
}
