import type { MockedFunction } from 'vitest';
import { Book } from '@models/book.model';
import { requestUrl } from 'obsidian';
import { GoogleBooksApi } from './google_books_api';

vi.mock('obsidian', () => ({
  requestUrl: vi.fn(),
}));

const mockedRequestUrl = requestUrl as MockedFunction<typeof requestUrl>;

const THUMBNAIL =
  'http://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api';
const LARGE = THUMBNAIL.replace('zoom=1', 'zoom=3');

function response(status: number, contentType: string) {
  return { status, headers: { 'content-type': contentType } } as unknown as Awaited<ReturnType<typeof requestUrl>>;
}

describe('convertGoogleBookImageURLSize', () => {
  it('changes the zoom parameter', () => {
    expect(GoogleBooksApi.convertGoogleBookImageURLSize(THUMBNAIL, 3)).toBe(LARGE);
  });

  it('leaves a URL without zoom untouched', () => {
    expect(GoogleBooksApi.convertGoogleBookImageURLSize('http://example.com/a.jpg', 3)).toBe(
      'http://example.com/a.jpg',
    );
  });
});

describe('GoogleBooksApi.getBookDetails', () => {
  const api = new GoogleBooksApi('default', true);
  const book = { title: 'Flow', author: 'x', coverUrl: THUMBNAIL } as Book;

  beforeEach(() => {
    mockedRequestUrl.mockReset();
  });

  it('uses the larger cover when Google serves a JPEG', async () => {
    mockedRequestUrl.mockResolvedValue(response(200, 'image/jpeg'));
    const result = await api.getBookDetails(book);
    expect(result.coverUrl).toBe(LARGE);
    expect(result.coverLargeUrl).toBe(LARGE);
    expect(mockedRequestUrl.mock.calls[0][0]).toMatchObject({ url: LARGE.replace('http://', 'https://') });
  });

  it('keeps the thumbnail when Google returns the "image not available" PNG placeholder', async () => {
    mockedRequestUrl.mockResolvedValue(response(200, 'image/png'));
    const result = await api.getBookDetails(book);
    expect(result.coverUrl).toBe(THUMBNAIL);
    expect(result.coverLargeUrl).toBeUndefined();
  });

  it('keeps the thumbnail on an HTTP error', async () => {
    mockedRequestUrl.mockResolvedValue(response(404, 'text/html'));
    expect((await api.getBookDetails(book)).coverUrl).toBe(THUMBNAIL);
  });

  it('keeps the thumbnail when the request throws', async () => {
    mockedRequestUrl.mockRejectedValue(new Error('network'));
    expect((await api.getBookDetails(book)).coverUrl).toBe(THUMBNAIL);
  });

  it('does not request anything for a book without a cover', async () => {
    const noCover = { ...book, coverUrl: '' } as Book;
    expect(await api.getBookDetails(noCover)).toBe(noCover);
    expect(mockedRequestUrl).not.toHaveBeenCalled();
  });
});
