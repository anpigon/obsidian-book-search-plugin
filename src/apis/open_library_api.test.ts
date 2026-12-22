import * as baseApi from '@apis/base_api';
import { Book } from '@models/book.model';
import { OpenLibraryWork } from './models/open_library_response';
import { filterSubjects, OpenLibraryApi } from './open_library_api';

describe('Open Library book creation', () => {
  const work: OpenLibraryWork = {
    key: '/works/OL278571W',
    title: 'Flow',
    author_name: ['Mihaly Csikszentmihalyi'],
    publisher: ['HarperCollins', 'Harper Perennial'],
    first_publish_year: 1990,
    number_of_pages_median: 317,
    isbn: ['0060920432', '9780060920432'],
    cover_i: 11041932,
    subject: ['Nonfiction', 'Psychology', 'Happiness', 'Attention'],
    editions: {
      numFound: 25,
      docs: [
        {
          key: '/books/OL24266006M',
          title: 'Flow',
          subtitle: 'The Psychology of Optimal Experience',
          publisher: ['Harper Perennial Modern Classics'],
          publish_date: ['2008'],
          number_of_pages: 336,
          isbn: ['9780061548123', '0061876720'],
          cover_i: 6414772,
        },
      ],
    },
  };

  const api = new OpenLibraryApi('en');
  const book: Book = api.createBookItem(work);

  it('Prefers edition fields', () => {
    expect(book.title).toEqual('Flow');
    expect(book.subtitle).toEqual('The Psychology of Optimal Experience');
    expect(book.publisher).toEqual('Harper Perennial Modern Classics');
    expect(book.publishDate).toEqual('2008');
    expect(book.totalPage).toEqual(336);
  });

  it('Author and categories', () => {
    expect(book.author).toEqual('Mihaly Csikszentmihalyi');
    expect(book.authors).toEqual(['Mihaly Csikszentmihalyi']);
    expect(book.category).toEqual('Nonfiction, Psychology, Happiness');
    expect(book.categories).toEqual(work.subject);
  });

  it('ISBNs', () => {
    expect(book.isbn10).toEqual('0061876720');
    expect(book.isbn13).toEqual('9780061548123');
  });

  it('Cover URLs', () => {
    expect(book.coverUrl).toEqual('https://covers.openlibrary.org/b/id/6414772-M.jpg');
    expect(book.coverSmallUrl).toEqual('https://covers.openlibrary.org/b/id/6414772-S.jpg');
    expect(book.coverLargeUrl).toEqual('https://covers.openlibrary.org/b/id/6414772-L.jpg');
  });

  it('Links', () => {
    expect(book.link).toEqual('https://openlibrary.org/works/OL278571W');
    expect(book.previewLink).toEqual('https://openlibrary.org/books/OL24266006M');
  });

  it('Falls back to work fields without an edition', () => {
    const fallback = api.createBookItem({ ...work, editions: undefined });
    expect(fallback.publisher).toEqual('HarperCollins');
    expect(fallback.publishDate).toEqual('1990');
    expect(fallback.totalPage).toEqual(317);
    expect(fallback.isbn10).toEqual('0060920432');
    expect(fallback.isbn13).toEqual('9780060920432');
    expect(fallback.coverUrl).toEqual('https://covers.openlibrary.org/b/id/11041932-M.jpg');
    expect(fallback.previewLink).toEqual('');
  });

  it('Does not mix work ISBNs into a matched edition', () => {
    const noIsbnEdition = api.createBookItem({
      ...work,
      editions: { numFound: 1, docs: [{ ...work.editions!.docs[0], isbn: undefined }] },
    });
    expect(noIsbnEdition.isbn10).toEqual('');
    expect(noIsbnEdition.isbn13).toEqual('');
  });

  it('Normalizes hyphenated ISBNs', () => {
    const hyphenated = api.createBookItem({
      ...work,
      editions: { numFound: 1, docs: [{ ...work.editions!.docs[0], isbn: ['978-0-06-154812-3', '0-06-187672-0'] }] },
    });
    expect(hyphenated.isbn10).toEqual('0061876720');
    expect(hyphenated.isbn13).toEqual('9780061548123');
  });

  it('Handles missing cover and authors', () => {
    const sparse = api.createBookItem({ key: '/works/OL1W', title: 'Untitled' });
    expect(sparse.author).toEqual('');
    expect(sparse.authors).toEqual([]);
    expect(sparse.coverUrl).toEqual('');
    expect(sparse.isbn13).toEqual('');
  });

  it('Filters classification numbers, duplicates and trims subjects', () => {
    const filtered = api.createBookItem({
      key: '/works/OL1W',
      title: 'Untitled',
      subject: [
        'Bf575.h27 c85 1990',
        'Bf 575.h27 c958 1990',
        '155.2',
        'Happiness',
        'happiness',
        '  Psychology  ',
        'Attention',
        '42',
        '',
      ],
    });
    expect(filtered.categories).toEqual(['Happiness', 'Psychology', 'Attention']);
    expect(filtered.category).toEqual('Happiness, Psychology, Attention');
  });
});

describe('filterSubjects', () => {
  it('Returns an empty list for missing subjects', () => {
    expect(filterSubjects(undefined)).toEqual([]);
    expect(filterSubjects([])).toEqual([]);
  });

  it('Drops numeric and call-number subjects and dedupes case-insensitively', () => {
    expect(
      filterSubjects(['155.2', '42', 'Bf575.h27 c85 1990', 'Bf 575.h27 c958 1990', 'Happiness', 'happiness']),
    ).toEqual(['Happiness']);
  });
});

describe('Open Library extra fields', () => {
  const api = new OpenLibraryApi('en');
  const work: OpenLibraryWork = {
    key: '/works/OL82537W',
    title: 'Harry Potter and the Chamber of Secrets',
    ratings_average: 4.241071,
    series_name: ['Harry Potter'],
    series_position: ['2'],
    editions: { numFound: 1, docs: [{ key: '/books/OL1M', language: ['eng'], format: ['paperback'] }] },
  };

  it('maps language, format, series and rating', () => {
    expect(api.createBookItem(work)).toMatchObject({
      language: 'en',
      format: 'paperback',
      series: 'Harry Potter',
      seriesNumber: '2',
      rating: 4.24,
    });
  });

  it('keeps an unmapped language code', () => {
    const editions = { numFound: 1, docs: [{ key: '/books/OL1M', language: ['lat'] }] };
    expect(api.createBookItem({ ...work, editions }).language).toEqual('lat');
  });

  it('reads the ASIN from the matched edition of the selected book', async () => {
    const get = jest.spyOn(baseApi, 'apiGet').mockImplementation(async url => {
      if (url.endsWith('/books/OL1M.json')) return { identifiers: { amazon: ['B000000001'] } } as never;
      return { key: '/works/OL82537W', description: 'About' } as never;
    });
    const book = await api.getBookDetails(api.createBookItem(work));
    expect(book.asin).toEqual('B000000001');
    expect(book.description).toEqual('About');
    get.mockRestore();
  });

  it('keeps the book when the edition request fails', async () => {
    const get = jest.spyOn(baseApi, 'apiGet').mockRejectedValue(new Error('offline'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const book = api.createBookItem(work);
    expect(await api.getBookDetails(book)).toBe(book);
    get.mockRestore();
    warn.mockRestore();
  });

  it('omits missing fields', () => {
    const book = api.createBookItem({ key: '/works/OL1W', title: 'Bare' });
    for (const key of ['language', 'format', 'series', 'seriesNumber', 'rating', 'asin']) {
      expect(book).not.toHaveProperty(key);
    }
  });
});

describe('Open Library first publication year and Dewey number (#104 #97)', () => {
  const api = new OpenLibraryApi('en');
  const work: OpenLibraryWork = {
    key: '/works/OL893414W',
    title: 'Dune',
    first_publish_year: 1965,
    ddc: ['813', '813.54', '[Fic]'],
    ddc_sort: '813.54',
    editions: { numFound: 1, docs: [{ key: '/books/OL1M', publish_date: ['1990'] }] },
  };
  const select = async (edition: object) => {
    const get = jest.spyOn(baseApi, 'apiGet').mockImplementation(async url => {
      return (url.endsWith('/books/OL1M.json') ? edition : {}) as never;
    });
    const book = await api.getBookDetails(api.createBookItem(work));
    get.mockRestore();
    return book;
  };

  it('keeps the first year apart from the edition date', () => {
    const book = api.createBookItem(work);
    expect(book.firstPublishYear).toEqual('1965');
    expect(book.publishDate).toEqual('1990');
    expect(book.dewey).toEqual('813.54');
  });

  it.each([
    ['515.15 s', '515.15'],
    ['821.008 B', '821.008'],
    ['[Fic]', undefined],
    [undefined, undefined],
  ])('reads %p from the search as %p', (ddc_sort, dewey) => {
    const ddc = ddc_sort ? [ddc_sort] : undefined;
    expect(api.createBookItem({ ...work, ddc, ddc_sort }).dewey).toEqual(dewey);
  });

  it('leaves out the work number when its editions are classed differently', () => {
    const book = api.createBookItem({ ...work, ddc: ['823.914', '891.433'], ddc_sort: '891.433' });
    expect(book).not.toHaveProperty('dewey');
  });

  it('prefers the number of the chosen edition', async () => {
    expect((await select({ dewey_decimal_class: ['[Fic]', '823/.914'] })).dewey).toEqual('823.914');
  });

  it('keeps the number from the search when the edition has none', async () => {
    expect((await select({})).dewey).toEqual('813.54');
  });

  it('ignores numbers that are not in a list', async () => {
    const ddc = '813.54' as unknown as string[];
    expect(api.createBookItem({ ...work, ddc })).not.toHaveProperty('dewey');
    expect((await select({ dewey_decimal_class: '823' })).dewey).toEqual('813.54');
  });

  it('omits missing fields', () => {
    const book = api.createBookItem({ key: '/works/OL1W', title: 'Bare' });
    expect(book).not.toHaveProperty('firstPublishYear');
    expect(book).not.toHaveProperty('dewey');
  });
});
