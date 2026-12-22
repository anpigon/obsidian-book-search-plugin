import { Book } from '@models/book.model';
import * as utils from './utils';

jest.mock('@settings/settings', () => ({
  DefaultFrontmatterKeyType: { snakeCase: 'Snake Case', camelCase: 'Camel Case' },
}));

describe('util.js', () => {
  const book: Book = {
    title: '코스모스',
    author: '칼 세이건',
    authors: ['칼 세이건'],
  };

  it('replaceIllegalFileNameCharactersInString 1', () => {
    expect(utils.replaceIllegalFileNameCharactersInString('재레드 다이아몬드의 <대변동 : 위기, 선택, 변화>')).toBe(
      '재레드 다이아몬드의 대변동 위기, 선택, 변화',
    );
  });

  it('replaceIllegalFileNameCharactersInString 2', () => {
    expect(utils.replaceIllegalFileNameCharactersInString('2022 고시넷 초록이 NCS 모듈형 1 | 통합기본서(2판)')).toBe(
      '2022 고시넷 초록이 NCS 모듈형 1 통합기본서(2판)',
    );
  });

  it('replaceIllegalFileNameCharactersInString keeps commas', () => {
    expect(utils.replaceIllegalFileNameCharactersInString('Sagan, Carl')).toBe('Sagan, Carl');
  });

  it('makeFileName 1', () => {
    expect(utils.makeFileName(book)).toBe('코스모스 - 칼 세이건.md');
  });

  it('makeFileName 2', () => {
    const newBook = {
      ...book,
      author: '',
    };
    expect(utils.makeFileName(newBook)).toBe('코스모스.md');
  });

  it('makeFileName 3', () => {
    expect(utils.makeFileName(book, '{{author}}-{{title}}')).toBe('칼 세이건-코스모스.md');
  });

  it('makeFileName 4', () => {
    expect(utils.makeFileName(book, '{{author}}-{{title}}')).toBe('칼 세이건-코스모스.md');
  });

  it('makeFileName keeps the comma in a "{{author}}, {{title}}" format', () => {
    expect(utils.makeFileName(book, '{{author}}, {{title}}')).toBe('칼 세이건, 코스모스.md');
  });

  it('makeFileName 5', () => {
    const newBook = {
      ...book,
      title: '코스모스 : 창백한 푸른점',
    };
    expect(utils.makeFileName(newBook, '{{title}} - {{author}}')).toBe('코스모스 창백한 푸른점 - 칼 세이건.md');
  });
});

describe('toStringFrontMatter', () => {
  it('writes a plain value unquoted', () => {
    expect(utils.toStringFrontMatter({ title: 'Cosmos' })).toBe('title: Cosmos');
  });

  it('quotes a value containing ": " and escapes inner double quotes', () => {
    const result = utils.toStringFrontMatter({ title: 'Hello: "World"' });
    expect(result).toBe('title: "Hello: \\"World\\""');
    expect(result).not.toContain('&quot;');
  });

  it('keeps a multi-line value as one line with \\n escapes', () => {
    const result = utils.toStringFrontMatter({ description: 'line1\nline2' });
    expect(result).toBe('description: "line1\\nline2"');
    expect(result.split('\n')).toHaveLength(1);
  });

  it('quotes values starting with indicator characters', () => {
    expect(utils.toStringFrontMatter({ title: '#1 Bestseller' })).toBe('title: "#1 Bestseller"');
    expect(utils.toStringFrontMatter({ title: '[Draft] Title' })).toBe('title: "[Draft] Title"');
  });

  it('escapes backslashes in quoted values', () => {
    expect(utils.toStringFrontMatter({ title: 'a: b\\c' })).toBe('title: "a: b\\\\c"');
  });

  it('leaves numbers and dates unquoted', () => {
    expect(utils.toStringFrontMatter({ pages: 317, published: '2021-05-04' })).toBe(
      'pages: 317\npublished: 2021-05-04',
    );
  });

  it('writes an empty value as "key: "', () => {
    expect(utils.toStringFrontMatter({ key: '', next: 'value' })).toBe('key: \nnext: value');
  });

  it('quotes other indicator-leading and comment-like values', () => {
    expect(utils.toStringFrontMatter({ title: 'value # comment' })).toBe('title: "value # comment"');
    expect(utils.toStringFrontMatter({ title: 'value:' })).toBe('title: "value:"');
    expect(utils.toStringFrontMatter({ title: '- item' })).toBe('title: "- item"');
    expect(utils.toStringFrontMatter({ title: '*' })).toBe('title: "*"');
    expect(utils.toStringFrontMatter({ title: '&anchor' })).toBe('title: "&anchor"');
  });

  it('needsQuoting returns false for plain values and true for line breaks', () => {
    expect(utils.needsQuoting('plain')).toBe(false);
    expect(utils.needsQuoting('')).toBe(false);
    expect(utils.needsQuoting('line1\r\nline2')).toBe(true);
    expect(utils.needsQuoting('-')).toBe(true);
    expect(utils.needsQuoting('?')).toBe(true);
  });
});

describe('file name length', () => {
  const book = {
    title: '코스모스',
    author: '칼 세이건',
  } as Book;

  it('makeFileName truncates very long names to the byte limit', () => {
    const longBook = { ...book, author: Array.from({ length: 40 }, (_, i) => `작가${i}`).join(', ') };
    const fileName = utils.makeFileName(longBook, '{{title}} - {{author}}');
    expect(fileName.endsWith('.md')).toBe(true);
    expect(Buffer.byteLength(fileName, 'utf8')).toBeLessThanOrEqual(utils.MAX_FILE_NAME_BYTES + '.md'.length);
    expect(fileName.startsWith('코스모스 - 작가0')).toBe(true);
  });

  it('truncateFileName does not split multi-byte characters', () => {
    expect(utils.truncateFileName('가나다라', 7)).toBe('가나');
    expect(utils.truncateFileName('a😀b', 4)).toBe('a');
    expect(utils.truncateFileName('short')).toBe('short');
  });
});

describe('publishYear', () => {
  const book = { title: 'Flow', author: 'M. C.', publishDate: '2009-10-13' } as Book;

  it('takes the year from an ISO date', () => {
    expect(utils.getPublishYear('2009-10-13')).toBe('2009');
    expect(utils.getPublishYear('1999')).toBe('1999');
  });

  it('finds the year in a free-form date', () => {
    expect(utils.getPublishYear('October 13, 2009')).toBe('2009');
  });

  it('is empty when the date is missing or has no year', () => {
    expect(utils.getPublishYear(undefined)).toBe('');
    expect(utils.getPublishYear('')).toBe('');
    expect(utils.getPublishYear('unknown')).toBe('');
  });

  it('is available as {{publishYear}} in templates', () => {
    expect(utils.replaceVariableSyntax(book, 'year: {{publishYear}}')).toBe('year: 2009');
    expect(utils.replaceVariableSyntax({ ...book, publishDate: '' }, 'year: {{publishYear}}')).toBe('year:');
  });

  it('is computed from publishDate even if the book already has a publishYear', () => {
    const withStale = { ...book, publishYear: '1999' } as Book;
    expect(utils.replaceVariableSyntax(withStale, '{{publishYear}}')).toBe('2009');
  });

  it('can be used in the file name', () => {
    expect(utils.makeFileName(book, '{{title}} ({{publishYear}})')).toBe('Flow (2009).md');
  });
});

describe('noteName', () => {
  const book: Book = { title: 'Dune', author: 'Frank Herbert', authors: ['Frank Herbert'], publishDate: '1965' };
  const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1);

  it.each<[string, Partial<Book>, string | undefined, string]>([
    ['the default format', {}, undefined, 'Dune - Frank Herbert'],
    ['a custom format', {}, '{{title}} ({{publishYear}})', 'Dune (1965)'],
    ['a format with folders', {}, '{{author}}/{{publishYear}}/{{title}}', 'Dune'],
    ['a leading tag', { title: '[세트] B' }, '{{title}}', '[세트] B'],
    ['brackets in the middle', { title: 'G [x] H' }, '{{title}}', 'G [x] H'],
    ['a caret', { title: 'C^D' }, '{{title}}', 'C^D'],
    ['a trailing bracket pair', { title: 'A [2판]' }, '{{title}}', 'A (2판)'],
    ['only the last pair', { title: '[세트] A [2판]' }, '{{title}}', '[세트] A (2판)'],
    ['nested brackets', { title: 'A [x [y]]' }, '{{title}}', 'A (x [y])'],
    ['a closing bracket alone', { title: 'A 2판]' }, '{{title}}', 'A 2판'],
    ['nothing but a closing bracket, which gives the default name', { title: ']' }, '{{title}}', '] - Frank Herbert'],
    ['brackets in the format itself', {}, '[book] {{title}}', '[book] Dune'],
    ['the default format ending in a bracket', { author: 'Kim [ed]' }, undefined, 'Dune - Kim (ed)'],
    ['removed characters', { title: 'I#J K|L' }, '{{title}}', 'IJ KL'],
    [
      'a Korean title',
      { title: '[세트] 코스모스 #1', author: '칼 세이건' },
      undefined,
      '[세트] 코스모스 1 - 칼 세이건',
    ],
    ['template tags in the title', { title: 'A<%B' }, '{{title}}', 'AB'],
    ['a name that is cut', { title: '가'.repeat(100) }, '{{title}}', '가'.repeat(66)],
    ['a format that refers to itself', {}, '{{noteName}}', 'Dune - Frank Herbert'],
  ])('is the file name of the note for %s', (_, fields, format, expected) => {
    const named = { ...book, ...fields };
    const noteName = utils.makeNoteName(named, format);
    expect(noteName).toEqual(expected);
    expect(`${noteName}.md`).toEqual(basename(utils.makeNotePath(named, 'Books', format)));
    expect(utils.replaceVariableSyntax(named, '[[{{noteName}}]]', { noteName })).toEqual(`[[${expected}]]`);
  });

  it.each<[string, string, string]>([
    ['Camel Case', '', 'Read-Dune'],
    ['Snake Case', '', '-Dune'],
    ['Camel Case', 'tpl.md', '-Dune'],
  ])('follows the front matter merge of note creation (%s, template %p)', (keyType, templateFile, expected) => {
    const settings = {
      templateFile,
      useDefaultFrontmatter: true,
      defaultFrontmatterKeyType: keyType as never,
      frontmatter: 'shelf: Read',
      fileNameFormat: '{{shelf}}-{{title}}',
    };
    const found = { ...book };
    expect(utils.makeLinkedNoteName(found, settings)).toEqual(expected);
    expect(found).toEqual(book);
  });

  it('leaves cover image names as they are', () => {
    expect(utils.makeFileName({ ...book, title: 'A [2판]' }, '{{title}}', 'jpg')).toEqual('A [2판].jpg');
  });

  it('is not added to the default front matter', () => {
    const frontMatter = utils.applyDefaultFrontMatter({ ...book }, {});
    expect(Object.keys(frontMatter)).not.toContain('noteName');
    expect(Object.keys(frontMatter)).not.toContain('note_name');
  });
});
