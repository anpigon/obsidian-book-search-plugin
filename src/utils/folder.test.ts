import type { Mock } from 'vitest';
import { App } from 'obsidian';
import { ensureFolderExists } from './folder';

function createFakeApp(existing: string[] = []) {
  const folders = new Set(existing);
  const createFolder = vi.fn(async (path: string) => {
    if (folders.has(path)) throw new Error('Folder already exists.');
    folders.add(path);
  });
  const app = {
    vault: {
      getAbstractFileByPath: (path: string) => (folders.has(path) ? { path } : null),
      getAllLoadedFiles: () => [],
      createFolder,
    },
  } as unknown as App;
  return { app, createFolder, folders };
}

describe('ensureFolderExists (#102 #113 #133 #106 #112)', () => {
  it('creates a missing folder', async () => {
    const { app, folders } = createFakeApp();
    await ensureFolderExists(app, 'Books');
    expect(folders.has('Books')).toBe(true);
  });

  it('creates missing parents of a nested path in order', async () => {
    const { app, createFolder } = createFakeApp(['Library']);
    await ensureFolderExists(app, 'Library/Books/2024');
    expect(createFolder.mock.calls.map(c => c[0])).toEqual(['Library/Books', 'Library/Books/2024']);
  });

  it('does nothing when the folder exists', async () => {
    const { app, createFolder } = createFakeApp(['Books']);
    await ensureFolderExists(app, 'Books');
    expect(createFolder).not.toHaveBeenCalled();
  });

  it('ignores an empty path (vault root)', async () => {
    const { app, createFolder } = createFakeApp();
    await ensureFolderExists(app, '');
    await ensureFolderExists(app, '/');
    expect(createFolder).not.toHaveBeenCalled();
  });

  it('tolerates a folder created concurrently', async () => {
    const { app, folders } = createFakeApp();
    (app.vault.createFolder as Mock).mockImplementationOnce(async (path: string) => {
      folders.add(path);
      throw new Error('Folder already exists.');
    });
    await expect(ensureFolderExists(app, 'Books')).resolves.toBe('Books');
  });

  it('reuses a folder that differs only in letter case', async () => {
    const { app, createFolder } = createFakeApp();
    app.vault.getAllLoadedFiles = () =>
      [{ path: 'Books', children: [] }] as unknown as ReturnType<App['vault']['getAllLoadedFiles']>;
    createFolder.mockRejectedValueOnce(new Error('Folder already exists.'));
    await expect(ensureFolderExists(app, 'books/New')).resolves.toBe('Books/New');
    expect(createFolder).toHaveBeenLastCalledWith('Books/New');
  });

  it('does not reuse a file that differs only in letter case', async () => {
    const { app, createFolder } = createFakeApp();
    app.vault.getAllLoadedFiles = () => [{ path: 'Books.md' }] as ReturnType<App['vault']['getAllLoadedFiles']>;
    createFolder.mockRejectedValueOnce(new Error('Folder already exists.'));
    await expect(ensureFolderExists(app, 'books.md')).rejects.toThrow('already exists');
  });

  it('rethrows other failures', async () => {
    const { app } = createFakeApp();
    (app.vault.createFolder as Mock).mockRejectedValueOnce(new Error('EACCES'));
    await expect(ensureFolderExists(app, 'Books')).rejects.toThrow('EACCES');
  });
});
