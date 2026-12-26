import type { Mock } from 'vitest';
import { Book } from '@models/book.model';
import { KEEP_LINE } from '@utils/refresh_note';
import { App, TFile, requestUrl } from 'obsidian';
import BookSearchPlugin from './main';

const mockNotices: string[] = [];

vi.mock('obsidian', () => ({
  Plugin: class {},
  Modal: class {},
  SuggestModal: class {},
  MarkdownView: class {},
  TFile: class {},
  Notice: class {
    constructor(message: string) {
      mockNotices.push(message);
    }
  },
  normalizePath: (path: string) => path,
  requestUrl: vi.fn(),
}));
vi.mock('@settings/settings', () => ({
  DefaultFrontmatterKeyType: { snakeCase: 'Snake Case', camelCase: 'Camel Case' },
  DEFAULT_SETTINGS: {},
  BookSearchSettingTab: class {},
}));
vi.mock('@views/book_search_modal', () => ({}));
vi.mock('@views/book_suggest_modal', () => ({}));
vi.mock('@views/category_suggest_modal', () => ({}));

const book: Book = { title: 'Dune', author: 'Frank Herbert', authors: ['Frank Herbert'], publishDate: '1965' };
const NOTE_PATH = 'Dune - Frank Herbert.md';

const defaultSettings = {
  folder: '',
  fileNameFormat: '',
  templateFile: '',
  frontmatter: '',
  content: '',
  useDefaultFrontmatter: true,
  defaultFrontmatterKeyType: 'Camel Case',
  openPageOnCompletion: true,
  enableCoverImageSave: false,
  coverImagePath: '',
  categoryList: '',
};

function setup(files: Record<string, string> = {}, settings: object = {}, templater?: Mock) {
  const notes = new Map(Object.entries(files));
  const file = (path: string) => Object.assign(new TFile(), { path });
  const vault = {
    getAbstractFileByPath: (path: string) => (notes.has(path) ? file(path) : null),
    getMarkdownFiles: () => [...notes.keys()].map(file),
    createFolder: vi.fn(),
    createBinary: vi.fn(),
    create: vi.fn(async (path: string, data: string) => {
      notes.set(path, data);
      return file(path);
    }),
    read: async ({ path }: { path: string }) => notes.get(path) ?? '',
    cachedRead: async ({ path }: { path: string }) => notes.get(path) ?? '',
    process: vi.fn(async ({ path }: { path: string }, fn: (text: string) => string) => {
      notes.set(path, fn(notes.get(path) ?? ''));
    }),
  };
  const leaf = { openFile: vi.fn(), setEphemeralState: vi.fn() };
  const app = {
    vault,
    metadataCache: { getFirstLinkpathDest: (path: string) => (notes.has(path) ? file(path) : null) },
    // Stops the cursor jump of a new note.
    workspace: { getLeaf: () => leaf, getActiveViewOfType: (): null => null },
    plugins: {
      plugins: templater && {
        'templater-obsidian': {
          settings: { trigger_on_file_creation: true },
          templater: { create_running_config: vi.fn(), parse_template: templater },
        },
      },
    },
  };

  const Constructor = BookSearchPlugin as unknown as new () => BookSearchPlugin;
  const plugin = new Constructor();
  plugin.app = app as unknown as App;
  plugin.settings = { ...defaultSettings, ...settings } as unknown as BookSearchPlugin['settings'];
  vi.spyOn(plugin, 'searchBookMetadata').mockImplementation(async () => ({ ...book }));
  const choose = vi.spyOn(plugin, 'openExistingNoteModal');
  const download = vi.spyOn(plugin, 'downloadAndSaveImage').mockResolvedValue('cover.jpg');
  return { plugin, notes, vault, leaf, choose, download };
}

beforeEach(() => mockNotices.splice(0));

describe('looking for the existing note', () => {
  const cases = ['', 'template.md'].flatMap(templateFile =>
    ['Snake Case', 'Camel Case'].flatMap(defaultFrontmatterKeyType =>
      [true, false].flatMap(useDefaultFrontmatter =>
        ['title: Deluxe', 'title: {{noteName}}'].map(frontmatter => ({
          templateFile,
          defaultFrontmatterKeyType,
          useDefaultFrontmatter,
          frontmatter,
        })),
      ),
    ),
  );

  it.each(cases)('uses the path creation used with %p', async settings => {
    const { plugin, vault, choose } = setup(
      { 'template.md': '# {{title}}' },
      { ...settings, fileNameFormat: '{{title}}' },
    );
    choose.mockResolvedValue('open');

    await plugin.createNewBookNote();
    const created = vault.create.mock.calls[0][0];
    await plugin.createNewBookNote();

    expect(mockNotices).toEqual([]);
    expect(choose).toHaveBeenCalledWith(created);
    expect(vault.create).toHaveBeenCalledTimes(1);
  });

  it('includes the values the front matter setting merges into the book', async () => {
    const { plugin, vault } = setup({}, { fileNameFormat: '{{title}}', frontmatter: 'title: Deluxe' });
    await plugin.createNewBookNote();
    expect(vault.create.mock.calls[0][0]).toBe('Dune, Deluxe.md');
  });

  it('knows the path of the cover in the file name without downloading it', async () => {
    const { plugin, vault, choose, download } = setup(
      {},
      {
        fileNameFormat: '{{title}} {{localCoverImage}}',
        enableCoverImageSave: true,
        coverImagePath: '/assets//covers/',
      },
    );
    download.mockRestore();
    vi.spyOn(plugin, 'searchBookMetadata').mockImplementation(async () => ({
      ...book,
      coverUrl: 'https://example.com/a.jpg',
    }));
    const request = vi.mocked(requestUrl);
    request.mockReset().mockResolvedValue({ status: 200, arrayBuffer: new ArrayBuffer(1) } as never);
    choose.mockResolvedValue('open');

    await plugin.createNewBookNote();
    const created = vault.create.mock.calls[0][0];
    await plugin.createNewBookNote();

    expect(created).toContain('assets');
    expect(choose).toHaveBeenCalledWith(created);
    expect(vault.create).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('finds a note whose name differs only in letter case', async () => {
    const { plugin, vault, choose } = setup({ [NOTE_PATH.toLowerCase()]: 'mine' });
    choose.mockResolvedValue('open');
    await plugin.createNewBookNote();
    expect(choose).toHaveBeenCalledWith(NOTE_PATH.toLowerCase());
    expect(vault.create).not.toHaveBeenCalled();
  });
});

describe('an existing note', () => {
  const template = `---\ntitle: {{title}}\n---\n# {{title}}\n${KEEP_LINE}\n`;
  const note = `---\nstatus: read\n---\nold\n${KEEP_LINE}\nmine`;
  const updated = `---\nstatus: read\ntitle: Dune\n---\n# Dune\n${KEEP_LINE}\nmine`;
  const files = { [NOTE_PATH]: note, 'template.md': template };
  const settings = { templateFile: 'template.md', enableCoverImageSave: true };
  const withCover = (files: Record<string, string>, templater?: Mock, extra: object = {}) => {
    const context = setup(files, { ...settings, ...extra }, templater);
    vi.spyOn(context.plugin, 'searchBookMetadata').mockImplementation(async () => ({
      ...book,
      coverUrl: 'https://example.com/a.jpg',
    }));
    return context;
  };

  it('downloads and writes nothing while nothing is chosen', async () => {
    const { plugin, vault, leaf, choose, download } = withCover(files);
    choose.mockReturnValue(new Promise(() => undefined));

    void plugin.createNewBookNote();
    await new Promise(resolve => setTimeout(resolve));

    expect(choose).toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
    expect(vault.create).not.toHaveBeenCalled();
    expect(vault.process).not.toHaveBeenCalled();
    expect(leaf.openFile).not.toHaveBeenCalled();
  });

  it('is only opened, also when new notes are not', async () => {
    const { plugin, vault, leaf, choose, download } = withCover(files, undefined, { openPageOnCompletion: false });
    choose.mockResolvedValue('open');
    await plugin.createNewBookNote();
    expect(leaf.openFile).toHaveBeenCalledWith({ path: NOTE_PATH });
    expect(leaf.setEphemeralState).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
    expect(vault.process).not.toHaveBeenCalled();
  });

  it.each([true, false])('is updated, and opened when the setting is %p', async openPageOnCompletion => {
    const { plugin, notes, leaf, choose, download } = withCover(files, undefined, { openPageOnCompletion });
    choose.mockResolvedValue('update');
    await plugin.createNewBookNote();
    expect(download).toHaveBeenCalledTimes(1);
    expect(notes.get(NOTE_PATH)).toBe(updated);
    expect(leaf.openFile).toHaveBeenCalledTimes(openPageOnCompletion ? 1 : 0);
    expect(leaf.setEphemeralState).not.toHaveBeenCalled();
    expect(mockNotices).toEqual(['Updated the text and added 1 property.']);
  });

  it('stays unchanged when Templater fails', async () => {
    const templater = vi.fn().mockRejectedValue(new Error('boom'));
    const { plugin, notes, vault } = withCover({ ...files, 'template.md': `<% x %>\n${template}` }, templater);
    await plugin.updateBookNote(book, { path: NOTE_PATH } as never);
    expect(notes.get(NOTE_PATH)).toBe(note);
    expect(vault.process).not.toHaveBeenCalled();
    expect(mockNotices[0]).toContain('the text of the note was not changed');
  });

  const duringTemplater = (before: string, after: string) => {
    const context = setup(
      { [NOTE_PATH]: before, 'template.md': `---\na: <% x %>\n---\nnew\n${KEEP_LINE}` },
      settings,
      vi.fn(async (_: unknown, text: string) => {
        context.notes.set(NOTE_PATH, after);
        return text.replace('<% x %>', 'y');
      }),
    );
    return context;
  };

  it('says why the text was left when the keep line is added during the update', async () => {
    const { plugin, notes } = duringTemplater('old', `old\n${KEEP_LINE}`);
    await plugin.updateBookNote(book, { path: NOTE_PATH } as never);
    expect(notes.get(NOTE_PATH)).toBe(`---\na: y\n---\nold\n${KEEP_LINE}`);
    expect(mockNotices).toEqual([
      'Added 1 property. The text was not changed because the keep line was added during the update, so run it again.',
    ]);
  });

  it('says there is no keep line when it is removed during the update', async () => {
    const { plugin, notes } = duringTemplater(`old\n${KEEP_LINE}`, 'old');
    await plugin.updateBookNote(book, { path: NOTE_PATH } as never);
    expect(notes.get(NOTE_PATH)).toBe('---\na: y\n---\nold');
    expect(mockNotices[0]).toContain(`the note has no ${KEEP_LINE} line`);
  });

  it('stays unchanged when the template is missing', async () => {
    const { plugin, vault } = setup(files, { templateFile: 'gone.md' });
    await plugin.updateBookNote(book, { path: NOTE_PATH } as never);
    expect(vault.process).not.toHaveBeenCalled();
    expect(mockNotices).toEqual(['The template "gone.md" is missing or empty.']);
  });

  it('runs no Templater script of the body when it has no keep line', async () => {
    const templater = vi.fn(async (_: unknown, text: string) => text.replace('<% x %>', 'y'));
    const { plugin, notes } = setup(
      { [NOTE_PATH]: 'old', 'template.md': '---\na: <% x %>\n---\n<% tp.file.move() %>' },
      settings,
      templater,
    );
    await plugin.updateBookNote(book, { path: NOTE_PATH } as never);
    expect(templater.mock.calls.map(call => call[1])).toEqual(['---\na: <% x %>\n---\n']);
    expect(notes.get(NOTE_PATH)).toBe('---\na: y\n---\nold');
  });

  it('takes only the front matter from what a script above it leaves, and drops cursor markers', async () => {
    const templater = vi.fn(async () => '\n---\na: 1<% tp.file.cursor() %>\n---\nnew body');
    const { plugin, notes } = setup(
      { [NOTE_PATH]: 'old', 'template.md': '<%* %>\n---\na: 1\n---\nnew body' },
      settings,
      templater,
    );
    await plugin.updateBookNote(book, { path: NOTE_PATH } as never);
    expect(notes.get(NOTE_PATH)).toBe('---\na: 1\n---\nold');
  });
});

describe('{{authorLinks}} from a template file', () => {
  const template = `---\nauthors: {{authorLinks}}\n---\n{{authorLinks}}\n${KEEP_LINE}\n`;
  const rendered = `---\nauthors:\n  - "[[Frank Herbert]]"\n---\n[[Frank Herbert]]\n${KEEP_LINE}`;

  it('is written to a new note', async () => {
    const { plugin, notes } = setup({ 'template.md': template }, { templateFile: 'template.md' });
    await plugin.createNewBookNote();
    expect(notes.get(NOTE_PATH)).toBe(rendered);
  });

  it('is added to an existing note on update', async () => {
    const files = { [NOTE_PATH]: `---\na: 1\n---\nold\n${KEEP_LINE}`, 'template.md': template };
    const { plugin, notes } = setup(files, { templateFile: 'template.md' });
    await plugin.updateBookNote(book, { path: NOTE_PATH } as never);
    expect(notes.get(NOTE_PATH)).toBe(
      `---\na: 1\nauthors:\n  - "[[Frank Herbert]]"\n---\n[[Frank Herbert]]\n${KEEP_LINE}`,
    );
  });
});

describe('a template file that gives no text', () => {
  const EMPTY_NOTICE = 'The new note is empty: the template "template.md" is missing or gave no text.';

  it.each([
    ['is missing', {}],
    ['is empty', { 'template.md': '\n' }],
    ['has only a variable without a value', { 'template.md': '{{subtitle}}' }],
  ])('is reported when it %s, and the note is still created', async (_, files) => {
    const { plugin, notes, leaf } = setup(files, { templateFile: 'template.md' });
    await plugin.createNewBookNote();
    expect(notes.get(NOTE_PATH)).toBe('');
    expect(mockNotices).toEqual([EMPTY_NOTICE]);
    expect(leaf.openFile).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a template with text', { 'template.md': '# {{title}}' }, { templateFile: 'template.md' }],
    ['no template file', {}, {}],
    ['no template file and no default properties', {}, { useDefaultFrontmatter: false }],
  ])('shows no notice with %s', async (_, files, settings) => {
    const { plugin, notes } = setup(files, settings);
    await plugin.createNewBookNote();
    expect(notes.has(NOTE_PATH)).toBe(true);
    expect(mockNotices).toEqual([]);
  });
});
