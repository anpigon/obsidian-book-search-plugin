import { TFile, type App } from 'obsidian';
import { joinVaultPath, saveBinaryToVault, upgradeToHttps } from './cover_image';

function createFakeApp(files: string[] = [], folders: string[] = []) {
  const entries = new Set([...files, ...folders]);
  const createBinary = vi.fn(async (path: string) => void entries.add(path));
  const modifyBinary = vi.fn(async () => undefined);
  const createFolder = vi.fn(async (path: string) => void entries.add(path));
  const app = {
    vault: {
      getAbstractFileByPath: (path: string) => {
        if (!entries.has(path)) return null;
        return folders.includes(path) ? { path, children: [] } : Object.assign(new TFile(), { path });
      },
      createBinary,
      modifyBinary,
      createFolder,
    },
  } as unknown as App;
  return { app, createBinary, modifyBinary, createFolder };
}

describe('upgradeToHttps', () => {
  it('upgrades http URLs', () => {
    expect(upgradeToHttps('http://books.google.com/books/content?id=1&zoom=1')).toBe(
      'https://books.google.com/books/content?id=1&zoom=1',
    );
  });

  it('leaves https URLs and empty strings alone', () => {
    expect(upgradeToHttps('https://covers.openlibrary.org/b/id/1-M.jpg')).toBe(
      'https://covers.openlibrary.org/b/id/1-M.jpg',
    );
    expect(upgradeToHttps('')).toBe('');
  });
});

describe('joinVaultPath', () => {
  it.each([
    ['Images/Covers', 'a.jpg', 'Images/Covers/a.jpg'],
    ['Images/Covers/', 'a.jpg', 'Images/Covers/a.jpg'],
    ['/Images//Covers', 'a.jpg', 'Images/Covers/a.jpg'],
    ['', 'a.jpg', 'a.jpg'],
    ['/', 'a.jpg', 'a.jpg'],
  ])('joins %j and %j into %j', (directory, name, expected) => {
    expect(joinVaultPath(directory, name)).toBe(expected);
  });
});

describe('saveBinaryToVault', () => {
  const data = new ArrayBuffer(4);

  it('creates the folder and the file through the vault', async () => {
    const { app, createBinary, createFolder } = createFakeApp();
    await expect(saveBinaryToVault(app, 'Images/Covers/', 'a.jpg', data)).resolves.toBe('Images/Covers/a.jpg');
    expect(createFolder.mock.calls.map(c => c[0])).toEqual(['Images', 'Images/Covers']);
    expect(createBinary).toHaveBeenCalledWith('Images/Covers/a.jpg', data);
  });

  it('saves to the vault root when no folder is set', async () => {
    const { app, createBinary } = createFakeApp();
    await expect(saveBinaryToVault(app, '', 'a.jpg', data)).resolves.toBe('a.jpg');
    expect(createBinary).toHaveBeenCalledWith('a.jpg', data);
  });

  it('saves into the existing folder when only the letter case differs', async () => {
    const { app, createBinary, createFolder } = createFakeApp();
    app.vault.getAllLoadedFiles = () =>
      [{ path: 'Covers', children: [] }] as unknown as ReturnType<App['vault']['getAllLoadedFiles']>;
    createFolder.mockRejectedValueOnce(new Error('Folder already exists.'));
    await expect(saveBinaryToVault(app, 'covers', 'a.jpg', data)).resolves.toBe('Covers/a.jpg');
    expect(createBinary).toHaveBeenCalledWith('Covers/a.jpg', data);
  });

  it('overwrites an existing file instead of failing', async () => {
    const { app, createBinary, modifyBinary } = createFakeApp(['Covers/a.jpg'], ['Covers']);
    await expect(saveBinaryToVault(app, 'Covers', 'a.jpg', data)).resolves.toBe('Covers/a.jpg');
    expect(createBinary).not.toHaveBeenCalled();
    expect(modifyBinary).toHaveBeenCalledTimes(1);
  });
});
