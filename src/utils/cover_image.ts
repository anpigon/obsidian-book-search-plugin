import { TFile, type App } from 'obsidian';
import { ensureFolderExists } from './folder';

// Google Books returns `http://` cover URLs. iOS/iPadOS blocks cleartext requests (App Transport Security),
// so a download from such a URL fails on those devices. The hosts we use all serve the same files over https.
export function upgradeToHttps(url: string): string {
  return url.replace(/^http:\/\//i, 'https://');
}

// Builds a vault-relative path: no leading slash, no duplicate or trailing slashes.
export function joinVaultPath(directory: string, fileName: string): string {
  return [...directory.split('/'), fileName]
    .map(segment => segment.trim())
    .filter(segment => segment !== '' && segment !== '.')
    .join('/');
}

// Saves binary data into the vault and returns its vault-relative path. Goes through the vault (not the raw
// adapter) so the file is indexed immediately and `![[...]]` links resolve right after the note is created.
export async function saveBinaryToVault(app: App, directory: string, fileName: string, data: ArrayBuffer) {
  // The existing folder may be spelled with other letter case than the setting.
  const folder = await ensureFolderExists(app, directory);
  const filePath = joinVaultPath(folder, fileName);
  const existing = app.vault.getAbstractFileByPath(filePath);
  if (existing instanceof TFile) {
    await app.vault.modifyBinary(existing, data);
  } else {
    await app.vault.createBinary(filePath, data);
  }
  return filePath;
}
