import { Book } from '@models/book.model';
import { appendBlock, appendToNote, getOrCreateNote, DEFAULT_APPEND_TEMPLATE } from './append_note';
import { makeAppendNotePath, makeNoteName, replaceVariableSyntax } from './utils';
import type { App, TFile } from 'obsidian';

jest.mock('@settings/settings', () => jest.fn());

const book: Book = { title: 'Dune', author: 'Frank Herbert', authors: ['Frank Herbert'], publishDate: '1965' };

// A vault that keeps notes in a map.
function fakeApp(initial: Record<string, string> = {}, { withProcess = true } = {}) {
  const notes = new Map(Object.entries(initial));
  const folders = new Set<string>();
  const file = (path: string) => ({ path, extension: 'md' });
  const vault = {
    getAbstractFileByPath: (path: string) => {
      if (folders.has(path)) return { path, children: [] };
      return notes.has(path) ? file(path) : null;
    },
    getMarkdownFiles: () => [...notes.keys()].map(file),
    createFolder: async (path: string) => void folders.add(path),
    create: jest.fn(async (path: string, data: string) => {
      if (notes.has(path)) throw new Error('File already exists.');
      notes.set(path, data);
      return file(path);
    }),
    read: async ({ path }: { path: string }) => notes.get(path) as string,
    append: async ({ path }: { path: string }, data: string) => void notes.set(path, notes.get(path) + data),
    process: withProcess
      ? async ({ path }: { path: string }, fn: (text: string) => string) =>
          void notes.set(path, fn(notes.get(path) as string))
      : undefined,
  };
  return { app: { vault } as unknown as App, notes, folders, vault };
}

describe('appendBlock', () => {
  it.each([
    ['', '- b', '- b\n'],
    ['- a', '- b', '- a\n- b\n'],
    ['- a\n', '- b', '- a\n- b\n'],
    ['- a\r\n- c', '- b', '- a\r\n- c\r\n- b\r\n'],
  ])('appends to %p', (text, block, expected) => {
    expect(appendBlock(text, block)).toEqual(expected);
  });

  it('writes the default line', () => {
    const noteName = makeNoteName(book);
    expect(replaceVariableSyntax(book, DEFAULT_APPEND_TEMPLATE, { noteName })).toEqual('- [[Dune - Frank Herbert]]');
  });
});

describe('makeAppendNotePath', () => {
  beforeAll(() => {
    const moment = () => ({ add: () => ({ format: (f: string) => f.replace('YYYY', '2026').replace('MM', '12') }) });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const scope = global as any;
    scope.window ??= {};
    scope.window.moment = Object.assign(moment, { duration: () => 0 });
  });

  it.each([
    ['Antilibrary', 'Antilibrary.md'],
    [' Lists/Antilibrary.md ', 'Lists/Antilibrary.md'],
    ['01. Lists/R&D #1', '01. Lists/R&D #1.md'],
    ['Daily/{{DATE:YYYY-MM}}', 'Daily/2026-12.md'],
    ['{{DATE:YYYY/MM}}', '2026/12.md'],
    ['Authors/{{author}} ({{publishYear}})', 'Authors/Frank Herbert (1965).md'],
    ['../{{title}}', 'Dune.md'],
    ['Series/{{series}}', ''],
    ['  ', ''],
  ])('resolves %p', (setting, expected) => {
    expect(makeAppendNotePath(book, setting)).toEqual(expected);
  });

  it('keeps book values from creating folders', () => {
    expect(makeAppendNotePath({ ...book, title: '../a/b' }, '{{title}}')).toEqual('ab.md');
  });
});

describe('appendToNote', () => {
  it('creates a missing note and its folders', async () => {
    const { app, notes, folders } = fakeApp();
    await appendToNote(app, 'Lists/Books/Antilibrary.md', '- b');
    expect(notes.get('Lists/Books/Antilibrary.md')).toEqual('- b\n');
    expect([...folders]).toEqual(['Lists', 'Lists/Books']);
  });

  it.each([true, false])('keeps what the note already has (vault.process: %p)', async withProcess => {
    const { app, notes, vault } = fakeApp({ 'Antilibrary.md': '---\na: 1\n---\n- a' }, { withProcess });
    await appendToNote(app, 'Antilibrary.md', '- b');
    await appendToNote(app, 'Antilibrary.md', '- c');
    expect(notes.get('Antilibrary.md')).toEqual('---\na: 1\n---\n- a\n- b\n- c\n');
    expect(vault.create).not.toHaveBeenCalled();
  });

  it('finds a note written with other letter case', async () => {
    const { app, notes } = fakeApp({ 'Antilibrary.md': '- a\n' });
    await appendToNote(app, 'antilibrary.md', '- b');
    expect([...notes]).toEqual([['Antilibrary.md', '- a\n- b\n']]);
  });

  it('appends when the note appears while it is being created', async () => {
    const { app, notes, vault } = fakeApp();
    vault.create.mockImplementationOnce(async (path: string) => {
      notes.set(path, '- synced\n');
      throw new Error('File already exists.');
    });
    await appendToNote(app, 'Antilibrary.md', '- b');
    expect(notes.get('Antilibrary.md')).toEqual('- synced\n- b\n');
  });

  it('skips a folder that has the name of the note', async () => {
    const { app, notes, folders } = fakeApp({ 'Antilibrary.md': '- a\n' });
    folders.add('antilibrary.md');
    await appendToNote(app, 'antilibrary.md', '- b');
    expect(notes.get('Antilibrary.md')).toEqual('- a\n- b\n');
  });

  it.each([true, false])('keeps both of two appends made at once (vault.process: %p)', async withProcess => {
    const { app, notes } = fakeApp({ 'a.md': '- a\n' }, { withProcess });
    await Promise.all([appendToNote(app, 'a.md', '- b'), appendToNote(app, 'a.md', '- c')]);
    expect(notes.get('a.md')).toEqual('- a\n- b\n- c\n');
  });

  it('adds to a given note even after it was renamed', async () => {
    const { app, notes, vault } = fakeApp({ 'Archive.md': 'old\n' });
    await appendToNote(app, { path: 'Archive.md' } as TFile, '- b');
    expect([...notes]).toEqual([['Archive.md', 'old\n- b\n']]);
    expect(vault.create).not.toHaveBeenCalled();
  });

  it('creates an empty note for Templater and leaves an existing one alone', async () => {
    const { app, notes } = fakeApp({ 'a.md': 'text' });
    await getOrCreateNote(app, 'a.md');
    await getOrCreateNote(app, 'b.md');
    expect([...notes]).toEqual([
      ['a.md', 'text'],
      ['b.md', ''],
    ]);
  });
});
