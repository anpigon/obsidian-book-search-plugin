import { Book } from '@models/book.model';
import { applyCategory, getCategoryOptions, parseCategoryList, usesCategory } from './category_list';

const baseBook: Book = {
  title: 'Dune',
  author: 'Frank Herbert',
  authors: ['Frank Herbert'],
  category: 'Science Fiction',
  categories: ['Science Fiction', 'Adventure'],
};

describe('parseCategoryList', () => {
  test('splits one category per line, trims, and drops blank lines', () => {
    expect(parseCategoryList('  Leadership \n\nStrategy\n  ')).toEqual(['Leadership', 'Strategy']);
  });

  test('handles CRLF input', () => {
    expect(parseCategoryList('Leadership\r\nStrategy\r\n')).toEqual(['Leadership', 'Strategy']);
  });

  test('returns an empty list for undefined or empty text', () => {
    expect(parseCategoryList(undefined)).toEqual([]);
    expect(parseCategoryList('')).toEqual([]);
    expect(parseCategoryList('\n  \n')).toEqual([]);
  });

  test('drops exact duplicates and keeps order', () => {
    expect(parseCategoryList('Strategy\nLeadership\nStrategy')).toEqual(['Strategy', 'Leadership']);
  });

  test('keeps a comma as part of the name', () => {
    expect(parseCategoryList('History, Ancient\nLeadership')).toEqual(['History, Ancient', 'Leadership']);
  });
});

describe('getCategoryOptions', () => {
  test('matches the trimmed query ignoring letter case, in list order', () => {
    expect(getCategoryOptions(['Leadership', 'Strategy', 'leadership basics'], ' LEAD ')).toEqual([
      { label: 'Leadership', category: 'Leadership' },
      { label: 'leadership basics', category: 'leadership basics' },
      { label: 'Leave the category empty' },
    ]);
  });

  test('includes every entry for an empty query', () => {
    expect(getCategoryOptions(['Leadership', 'Strategy'], '')).toEqual([
      { label: 'Leadership', category: 'Leadership' },
      { label: 'Strategy', category: 'Strategy' },
      { label: 'Leave the category empty' },
    ]);
  });

  test('still gives the keep option when nothing matches', () => {
    expect(getCategoryOptions(['Leadership'], 'zzz', 'Science Fiction')).toEqual([{ label: 'Keep "Science Fiction"' }]);
  });

  test('labels the keep option with the current category when there is one', () => {
    const options = getCategoryOptions(['Leadership'], '', 'Science Fiction');
    expect(options[options.length - 1]).toEqual({ label: 'Keep "Science Fiction"' });
    expect(options[options.length - 1]).not.toHaveProperty('category');
  });

  test('labels the keep option as leaving the category empty without a current category', () => {
    expect(getCategoryOptions(['Leadership'], '', undefined)).toEqual([
      { label: 'Leadership', category: 'Leadership' },
      { label: 'Leave the category empty' },
    ]);
  });
});

describe('applyCategory', () => {
  test('returns the same book when the category is undefined', () => {
    expect(applyCategory(baseBook, undefined)).toBe(baseBook);
  });

  test('sets category and categories on a copy, leaving the original unchanged', () => {
    const result = applyCategory(baseBook, 'Leadership');
    expect(result).not.toBe(baseBook);
    expect(result.category).toBe('Leadership');
    expect(result.categories).toEqual(['Leadership']);
    expect(baseBook.category).toBe('Science Fiction');
    expect(baseBook.categories).toEqual(['Science Fiction', 'Adventure']);
  });
});

describe('usesCategory', () => {
  test('is true when a category is used inside {{ }} or <% %>', () => {
    expect(usesCategory('Lists/{{category}}')).toBe(true);
    expect(usesCategory('{{CATEGORIES}}')).toBe(true);
    expect(usesCategory('<%= book.categories.join() %>')).toBe(true);
    expect(usesCategory('<%=\n book.category %>')).toBe(true);
  });

  test('is false when a category only appears as literal text', () => {
    expect(usesCategory('Categories/Reading')).toBe(false);
    expect(usesCategory('Categories/{{title}}')).toBe(false);
    expect(usesCategory('category: x')).toBe(false);
    expect(usesCategory('<% tp.date.now() %> category')).toBe(false);
    expect(usesCategory('{{title}} categories {{author}}')).toBe(false);
    expect(usesCategory('')).toBe(false);
    expect(usesCategory()).toBe(false);
    expect(usesCategory(undefined, 'title only')).toBe(false);
  });
});
