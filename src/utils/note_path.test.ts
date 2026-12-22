import { Book } from '@models/book.model';
import { makeCoverImageName, makeFileName, makeNotePath } from './utils';

// utils.ts imports an enum from the settings tab, which needs the Obsidian runtime.
jest.mock('@settings/settings', () => jest.fn());

const book: Book = {
  title: 'Either/Or',
  author: 'J.K. Rowling, Bell Hooks',
  authors: ['J.K. Rowling', 'Bell Hooks'],
  publishDate: '1843-02-20',
  subtitle: '',
};
const AUTHORS = 'JK Rowling, Bell Hooks';

describe('makeNotePath', () => {
  describe('variables in the folder', () => {
    test('renders each segment and keeps several authors in one folder', () => {
      expect(makeNotePath(book, 'Books/{{author}}/{{publishYear}}', '{{title}}')).toBe(
        `Books/${AUTHORS}/1843/EitherOr.md`,
      );
    });

    test('accepts backslashes', () => {
      expect(makeNotePath(book, 'Books\\{{publishYear}}', '{{title}}')).toBe('Books/1843/EitherOr.md');
    });

    test('skips folders whose variables are empty', () => {
      expect(makeNotePath(book, '{{subtitle}}/Books//{{unknown}}/', '{{title}}')).toBe('Books/EitherOr.md');
    });

    test('removes forbidden characters from templated segments only', () => {
      const dirty = { ...book, title: 'A: "B"? <C>|*' };
      expect(makeNotePath(dirty, '01. R&D/{{title}}: notes', 'note')).toBe('01. R&D/A B C notes/note.md');
    });
  });

  describe('separators in the file name format', () => {
    test.each(['{{author}}/{{title}}', '{{author}}\\{{title}}'])('%s creates a subfolder', format => {
      expect(makeNotePath(book, 'Books', format)).toBe(`Books/${AUTHORS}/EitherOr.md`);
    });

    test('collapses empty, leading and trailing segments', () => {
      expect(makeNotePath(book, '', '/{{subtitle}}//{{publishYear}}/{{title}}/')).toBe('1843/EitherOr.md');
    });

    test('falls back to the default name when the name variables are empty', () => {
      expect(makeNotePath(book, 'Books', '{{publishYear}}/{{subtitle}}')).toBe(`Books/1843/EitherOr - ${AUTHORS}.md`);
    });

    test('does not split a date format', () => {
      window.moment = (() => {
        const moment = { add: () => moment, format: () => '2026/12' };
        return moment;
      }) as unknown as typeof window.moment;
      window.moment.duration = jest.fn();

      expect(makeNotePath(book, '{{DATE:YYYY/MM}}', '{{DATE:YYYY/MM}}')).toBe('202612/202612.md');
    });
  });

  test('splits on a separator followed by stray closing braces', () => {
    expect(makeNotePath(book, '', '{{publishYear}}/Shelf}}')).toBe('1843/Shelf.md');
  });

  describe('cover image name', () => {
    test.each([
      ['Books/{{publishYear}}', '{{title}}'],
      ['', '{{author}}/{{title}}'],
    ])('is tagged when the folder can differ (%s, %s)', (folder, format) => {
      expect(makeCoverImageName(book, folder, format)).toMatch(/^EitherOr [0-9a-f]{8}\.jpg$/);
    });

    test('differs between notes in different folders', () => {
      const format = '{{author}}/Shelf/{{publisher}}';
      const first = makeCoverImageName({ ...book, author: 'X', publisher: '' }, format, 'T');
      const second = makeCoverImageName({ ...book, author: '', publisher: 'X' }, format, 'T');
      expect(first).not.toBe(second);
    });

    test('takes no characters from literal folder names', () => {
      expect(makeCoverImageName(book, '#{{publishYear}}', '{{title}}')).not.toContain('#');
    });

    test.each(['{{dewey}}', '{{author}}'])('separates books that share a name without the title (%s)', format => {
      const first = makeCoverImageName({ ...book, dewey: '813.54' }, '01. Books', format);
      const second = makeCoverImageName({ ...book, dewey: '813.54', title: 'Other' }, '01. Books', format);
      expect(first).toMatch(/ [0-9a-f]{8}\.jpg$/);
      expect(second).not.toBe(first);
    });

    test('is unchanged without variable folders', () => {
      expect(makeCoverImageName(book, '01. Books', '{{title}}')).toBe('EitherOr.jpg');
    });
  });

  describe('path traversal', () => {
    test('drops . and .. segments', () => {
      expect(makeNotePath(book, '../a/./..', '../../{{title}}')).toBe('a/EitherOr.md');
    });

    test('never creates folders from variable values', () => {
      const evil = { ...book, title: '../../etc', author: '..' };
      expect(makeNotePath(evil, '{{author}}/.{{subtitle}}.', '{{author}}/{{title}}')).toBe('etc.md');
    });
  });

  describe('settings without variables or separators in the name', () => {
    test.each([
      ['', undefined],
      ['Books', ''],
      ['01. Books/C# & R&D', 'My note'],
    ])('keeps the previous path for folder "%s"', (folder, format) => {
      const previous = `${folder}/${makeFileName(book, format)}`.replace(/^\//, '');
      expect(makeNotePath(book, folder, format)).toBe(previous);
    });
  });
});
