import type { MockedFunction } from 'vitest';
import { requestUrl } from 'obsidian';
import { describeKakaoBooksError, KakaoBooksApi, KAKAO_MISSING_KEY_MESSAGE } from './kakao_books_api';
import { KakaoBooksResponse } from './models/kakao_books_response';

vi.mock('obsidian', () => ({
  requestUrl: vi.fn(),
}));

const mockedRequestUrl = requestUrl as MockedFunction<typeof requestUrl>;

function response(status: number, json: unknown = {}, headers: Record<string, string> = {}) {
  return { status, json, headers } as Awaited<ReturnType<typeof requestUrl>>;
}

// Shape taken from the example in the official docs:
// https://developers.kakao.com/docs/ko/daum-search/dev-guide#search-book
const fixture: KakaoBooksResponse = {
  meta: { is_end: true, pageable_count: 2, total_count: 2 },
  documents: [
    {
      authors: ['기시미 이치로', '고가 후미타케'],
      contents: '인간은 변할 수 있고, 누구나 행복해 질 수 있다.',
      datetime: '2014-11-17T00:00:00.000+09:00',
      isbn: '8996991341 9788996991342',
      price: 14900,
      publisher: '인플루엔셜',
      sale_price: 13410,
      status: '정상판매',
      thumbnail: 'http://search1.kakaocdn.net/thumb/R120x174.q85/?fname=1467038',
      title: '미움받을 용기',
      translators: ['전경아'],
      url: 'https://search.daum.net/search?w=bookpage&bookId=1467038',
    },
    {
      authors: [],
      contents: '',
      datetime: '',
      isbn: ' 9788996991342',
      publisher: '',
      thumbnail: '',
      title: 'ISBN13 only',
      translators: [],
      url: '',
    },
  ],
};

describe('KakaoBooksApi mapping', () => {
  const api = new KakaoBooksApi('key');

  it('maps a Kakao document to a Book', () => {
    const book = api.createBookItem(fixture.documents[0]);
    expect(book).toEqual({
      title: '미움받을 용기',
      author: '기시미 이치로, 고가 후미타케',
      authors: ['기시미 이치로', '고가 후미타케'],
      translator: '전경아',
      translators: ['전경아'],
      publisher: '인플루엔셜',
      publishDate: '2014-11-17',
      coverUrl: 'https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=1467038',
      description: '인간은 변할 수 있고, 누구나 행복해 질 수 있다.',
      link: 'https://search.daum.net/search?w=bookpage&bookId=1467038',
      isbn: '9788996991342',
      isbn10: '8996991341',
      isbn13: '9788996991342',
    });
  });

  it('handles empty values and a single ISBN', () => {
    const book = api.createBookItem(fixture.documents[1]);
    expect(book.authors).toEqual([]);
    expect(book.author).toBe('');
    expect(book.publishDate).toBe('');
    expect(book.coverUrl).toBe('');
    expect(book.isbn10).toBeUndefined();
    expect(book.isbn13).toBe('9788996991342');
  });

  it.each([
    ['8996991341 9788996991342', { isbn10: '8996991341', isbn13: '9788996991342' }],
    ['8996991341', { isbn10: '8996991341' }],
    ['9788996991342', { isbn13: '9788996991342' }],
    [' 9788996991342', { isbn13: '9788996991342' }],
    ['', {}],
    [undefined, {}],
  ])('splits ISBN %p', (value, expected) => {
    expect(KakaoBooksApi.splitIsbn(value)).toEqual(expected);
  });

  it('only upgrades http cover URLs to https', () => {
    expect(KakaoBooksApi.toHttps('http://a/b.jpg')).toBe('https://a/b.jpg');
    expect(KakaoBooksApi.toHttps('https://a/b.jpg')).toBe('https://a/b.jpg');
    expect(KakaoBooksApi.toHttps(undefined)).toBe('');
  });
});

describe('KakaoBooksApi requests', () => {
  beforeEach(() => {
    mockedRequestUrl.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('sends the KakaoAK header and returns the mapped books', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(200, fixture));
    const books = await new KakaoBooksApi('my-key').getByQuery('미움받을 용기');
    expect(books).toHaveLength(2);
    const request = mockedRequestUrl.mock.calls[0][0] as { url: string; headers: Record<string, string> };
    expect(request.headers.Authorization).toBe('KakaoAK my-key');
    const url = new URL(request.url);
    expect(url.origin + url.pathname).toBe('https://dapi.kakao.com/v3/search/book');
    expect(url.searchParams.get('query')).toBe('미움받을 용기');
    expect(url.searchParams.get('target')).toBeNull();
  });

  it('searches by ISBN with target=isbn', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(200, fixture));
    await new KakaoBooksApi('k').getByQuery('978-89-9699-134-2');
    const url = new URL((mockedRequestUrl.mock.calls[0][0] as { url: string }).url);
    expect(url.searchParams.get('target')).toBe('isbn');
    expect(url.searchParams.get('query')).toBe('9788996991342');
  });

  it('returns an empty list when there are no documents', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(200, { meta: {}, documents: [] }));
    await expect(new KakaoBooksApi('k').getByQuery('zzz')).resolves.toEqual([]);
  });

  it('explains a 401 with guidance about the REST API key', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(401, { errorType: 'AccessDeniedError' }));
    await expect(new KakaoBooksApi('bad').getByQuery('flow')).rejects.toThrow(/status 401\. .*REST API/);
  });

  it('explains a 429 without retrying when there is no Retry-After header', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(429));
    await expect(new KakaoBooksApi('k').getByQuery('flow')).rejects.toThrow(/status 429\. .*30,000/);
    expect(mockedRequestUrl).toHaveBeenCalledTimes(1);
  });
});

describe('describeKakaoBooksError', () => {
  it.each([400, 401, 403, 429, 500, 404])('has guidance for %i', status => {
    expect(describeKakaoBooksError(status).length).toBeGreaterThan(10);
  });

  it('reports a server problem for 5xx', () => {
    expect(describeKakaoBooksError(503)).toContain('temporarily unavailable');
  });
});

describe('KakaoBooksApi.checkConnection', () => {
  beforeEach(() => {
    mockedRequestUrl.mockReset();
  });

  it('does not send a request without a key', async () => {
    const result = await KakaoBooksApi.checkConnection('');
    expect(result).toEqual({ ok: false, message: KAKAO_MISSING_KEY_MESSAGE });
    expect(mockedRequestUrl).not.toHaveBeenCalled();
  });

  it('sends a real request and reports success', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(200, fixture));
    const result = await KakaoBooksApi.checkConnection('my-key');
    expect(result.ok).toBe(true);
    expect((mockedRequestUrl.mock.calls[0][0] as { headers: Record<string, string> }).headers.Authorization).toBe(
      'KakaoAK my-key',
    );
  });

  it('reports 401 with guidance', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(401));
    const result = await KakaoBooksApi.checkConnection('bad');
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/status 401\. .*REST API/);
  });
});

describe('Kakao fields it does not provide', () => {
  it('leaves the newer variables out', () => {
    const book = new KakaoBooksApi('key').createBookItem({ title: '소년이 온다' });
    for (const key of ['language', 'format', 'series', 'seriesNumber', 'rating', 'asin', 'firstPublishYear', 'dewey']) {
      expect(book).not.toHaveProperty(key);
    }
  });
});
