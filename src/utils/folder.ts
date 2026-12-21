import { App } from 'obsidian';

// Creates the folder and any missing parent folders. `vault.create` and
// `adapter.writeBinary` fail with ENOENT when the target folder does not exist.
export async function ensureFolderExists(app: App, folderPath: string): Promise<void> {
  const segments = folderPath.split('/').filter(segment => segment.trim() !== '' && segment !== '.');
  let current = '';
  for (const segment of segments) {
    current = current ? `${current}/${segment}` : segment;
    if (app.vault.getAbstractFileByPath(current)) continue;
    try {
      await app.vault.createFolder(current);
    } catch (error) {
      // Another call may have created it in the meantime.
      if (!app.vault.getAbstractFileByPath(current)) throw error;
    }
  }
}
