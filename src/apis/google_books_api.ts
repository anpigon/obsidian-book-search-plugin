import { ApiRequestError, apiGet, BaseBooksApiImpl } from '@apis/base_api';
import { Book } from '@models/book.model';
import { upgradeToHttps } from '@utils/cover_image';
import { requestUrl } from 'obsidian';
import { GoogleBooksResponse, Type, VolumeInfo } from './models/google_books_response';

const GOOGLE_BOOKS_URL = 'https://www.googleapis.com/books/v1/volumes';
// Google's search results only carry the zoom=1 thumbnail (~128 px wide). zoom=3 is ~575 px wide.
const HIGH_RES_COVER_ZOOM = 3;

export const GOOGLE_KEY_REQUIRED_MESSAGE =
  'Google Books no longer allows searches without an API key. Add your own key in the plugin settings (Google API), or switch the service provider to Open Library (no key needed) or Kakao (needs a free Kakao key).';

// Google refuses a search because no API key is set.
export class GoogleKeyRequiredError extends Error {
  constructor(status: number) {
    super(`Request failed, status ${status}. ${GOOGLE_KEY_REQUIRED_MESSAGE}`);
    this.name = 'GoogleKeyRequiredError';
  }
}

// Explains what a failed Google Books request usually means and what to do about it.
export function describeGoogleBooksError(status: number, hasApiKey: boolean): string {
  if (!hasApiKey && (status === 429 || status === 403)) return GOOGLE_KEY_REQUIRED_MESSAGE;
  switch (status) {
    case 429:
      return 'The request quota for your API key has been exceeded. Try again later, or switch the service provider to Open Library in the plugin settings.';
    case 400:
    case 403:
      return hasApiKey
        ? 'Check that your Google Books API key is correct and that the Books API is enabled for it in Google Cloud.'
        : 'Google rejected the request. If you set an API key it may be invalid; otherwise set a valid Google Books API key in the plugin settings.';
    case 401:
      return 'Google did not authorize the request. Check your Google Books API key in the plugin settings.';
    default:
      return status >= 500
        ? 'Google Books is temporarily unavailable. Try again later.'
        : 'Check your network connection and the plugin settings.';
  }
}

export class GoogleBooksApi implements BaseBooksApiImpl {
  private static readonly MAX_RESULTS = 40;
  private static readonly PRINT_TYPE = 'books';

  constructor(
    private readonly localePreference: string,
    private readonly enableCoverImageEdgeCurl: boolean,
    private readonly apiKey?: string,
  ) {}

  private getLanguageRestriction(local: string): string {
    const locale = local === 'default' ? window.moment.locale() : local;
    // langRestrict takes a two-letter ISO-639-1 code, so 'en-gb' or 'zh-cn' become 'en' or 'zh'.
    return locale.split(/[-_]/)[0].trim().toLowerCase();
  }

  // Returns the ISBN digits when the whole query is an ISBN-10 or ISBN-13 (hyphens and spaces allowed).
  static parseIsbn(query: string): string | undefined {
    const digits = query.trim().replace(/[-\s]/g, '');
    return /^(\d{9}[\dXx]|\d{13})$/.test(digits) ? digits.toUpperCase() : undefined;
  }

  buildSearchParams(query: string, options?: Record<string, string>): Record<string, string | number> {
    const isbn = GoogleBooksApi.parseIsbn(query);
    const params: Record<string, string | number> = {
      q: isbn ? `isbn:${isbn}` : query,
      maxResults: GoogleBooksApi.MAX_RESULTS,
      printType: GoogleBooksApi.PRINT_TYPE,
    };

    // An ISBN identifies one edition in any language, and restricting the language
    // would hide books whose language differs from the locale preference.
    const langRestrict = isbn ? '' : this.getLanguageRestriction(options?.locale || this.localePreference);
    if (langRestrict) {
      params['langRestrict'] = langRestrict;
    }

    if (this.apiKey) {
      params['key'] = this.apiKey;
    }
    return params;
  }

  async getByQuery(query: string, options?: Record<string, string>): Promise<Book[]> {
    try {
      const params = this.buildSearchParams(query, options);
      const searchResults = await apiGet<GoogleBooksResponse>(GOOGLE_BOOKS_URL, params);
      if (!searchResults?.totalItems) return [];
      return searchResults.items.map(({ volumeInfo }) => this.createBookItem(volumeInfo));
    } catch (error) {
      console.warn(error);
      if (error instanceof ApiRequestError) {
        if (!this.apiKey && (error.status === 429 || error.status === 403)) {
          throw new GoogleKeyRequiredError(error.status);
        }
        throw new Error(`${error.message}. ${describeGoogleBooksError(error.status, !!this.apiKey)}`, { cause: error });
      }
      throw error;
    }
  }

  // Sends a real minimal request so the settings can tell whether the key works.
  static async checkConnection(apiKey?: string): Promise<{ ok: boolean; message: string }> {
    const params: Record<string, string | number> = { q: 'isbn:9780061876721', maxResults: 1 };
    if (apiKey) params['key'] = apiKey;
    try {
      await apiGet<GoogleBooksResponse>(GOOGLE_BOOKS_URL, params);
      return { ok: true, message: apiKey ? 'API key works.' : 'Request succeeded (no API key set).' };
    } catch (error) {
      if (error instanceof ApiRequestError) {
        return { ok: false, message: `${error.message}. ${describeGoogleBooksError(error.status, !!apiKey)}` };
      }
      return { ok: false, message: `Request failed. ${(error as Error)?.message ?? error}` };
    }
  }

  private extractISBNs(industryIdentifiers: VolumeInfo['industryIdentifiers']): Record<string, string> {
    return (
      industryIdentifiers?.reduce(
        (result, item) => {
          const isbnType = item.type === Type.Isbn10 ? 'isbn10' : 'isbn13';
          result[isbnType] = item.identifier.trim();
          return result;
        },
        {} as Record<string, string>,
      ) ?? {}
    );
  }

  private extractBasicBookInfo(item: VolumeInfo): Partial<Book> {
    return {
      title: item.title,
      subtitle: item.subtitle,
      author: this.formatList(item.authors),
      authors: item.authors,
      category: this.formatList(item.categories),
      categories: item.categories,
      publisher: item.publisher,
      totalPage: item.pageCount,
      coverUrl: this.setCoverImageEdgeCurl(item.imageLinks?.thumbnail ?? '', this.enableCoverImageEdgeCurl),
      coverSmallUrl: this.setCoverImageEdgeCurl(item.imageLinks?.smallThumbnail ?? '', this.enableCoverImageEdgeCurl),
      publishDate: item.publishedDate || '',
      description: item.description,
      link: item.canonicalVolumeLink || item.infoLink,
      previewLink: item.previewLink,
      language: item.language || undefined,
      rating: item.averageRating || undefined,
    };
  }

  public createBookItem(item: VolumeInfo): Book {
    const book: Book = {
      title: '',
      subtitle: '',
      author: '',
      authors: [],
      category: '',
      categories: [],
      publisher: '',
      publishDate: '',
      totalPage: '',
      coverUrl: '',
      coverSmallUrl: '',
      description: '',
      link: '',
      previewLink: '',
      ...this.omitUndefined(this.extractBasicBookInfo(item)),
      ...this.extractISBNs(item.industryIdentifiers),
    };
    return book;
  }

  // A spread of `{ key: undefined }` overwrites the default with undefined, so
  // drop missing fields to keep defaults like `authors: []` and `categories: []`.
  private omitUndefined<T extends object>(obj: T): Partial<T> {
    return Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined)) as Partial<T>;
  }

  public formatList(list?: string[]): string {
    return list && list.length > 1 ? list.map(item => item.trim()).join(', ') : (list?.[0] ?? '');
  }

  private setCoverImageEdgeCurl(url: string, enabled: boolean): string {
    // Edge curl is included in the cover image URL parameters by default,
    // so we need to remove it if it's disabled
    return enabled ? url : url.replace('&edge=curl', '');
  }

  // Replaces the small search-result thumbnail of the selected book with a higher-resolution cover.
  // Google answers a missing or unavailable large cover with a PNG placeholder ("image not available"),
  // whereas real covers are JPEGs, so anything else keeps the original thumbnail.
  async getBookDetails(book: Book): Promise<Book> {
    const original = book.coverUrl;
    if (!original || !/[?&]zoom=\d/.test(original)) return book;
    const large = GoogleBooksApi.convertGoogleBookImageURLSize(original, HIGH_RES_COVER_ZOOM);
    if (large === original) return book;
    try {
      const response = await requestUrl({ url: upgradeToHttps(large), method: 'GET', throw: false });
      const contentType = String(response.headers?.['content-type'] ?? '').toLowerCase();
      if (response.status === 200 && contentType.startsWith('image/jpeg')) {
        // Saving prefers coverLargeUrl over coverSmallUrl, so set both.
        return { ...book, coverUrl: large, coverLargeUrl: large };
      }
    } catch (error) {
      console.warn('High-resolution cover check failed, keeping the thumbnail.', error);
    }
    return book;
  }

  static convertGoogleBookImageURLSize(url: string, zoom: number) {
    return url.replace(/([?&]zoom)=\d+/, `$1=${zoom}`);
  }
}
