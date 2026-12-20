import { ApiRequestError, apiGet, BaseBooksApiImpl } from '@apis/base_api';
import { Book } from '@models/book.model';
import { GoogleBooksResponse, VolumeInfo } from './models/google_books_response';

const GOOGLE_BOOKS_URL = 'https://www.googleapis.com/books/v1/volumes';

// Explains what a failed Google Books request usually means and what to do about it.
export function describeGoogleBooksError(status: number, hasApiKey: boolean): string {
  switch (status) {
    case 429:
      return hasApiKey
        ? 'The request quota for your API key has been exceeded. Try again later, or switch the service provider to Open Library in the plugin settings.'
        : 'The shared daily quota for requests without an API key has been used up. Set your own Google Books API key in the plugin settings (Google API Settings), or switch the service provider to Open Library.';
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
    return local === 'default' ? window.moment.locale() : local;
  }

  private buildSearchParams(query: string, options?: Record<string, string>): Record<string, string | number> {
    const params: Record<string, string | number> = {
      q: query,
      maxResults: GoogleBooksApi.MAX_RESULTS,
      printType: GoogleBooksApi.PRINT_TYPE,
      langRestrict: this.getLanguageRestriction(options?.locale || this.localePreference),
    };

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
        throw new Error(`${error.message}. ${describeGoogleBooksError(error.status, !!this.apiKey)}`);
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
          const isbnType = item.type === 'ISBN_10' ? 'isbn10' : 'isbn13';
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
      ...this.extractBasicBookInfo(item),
      ...this.extractISBNs(item.industryIdentifiers),
    };
    return book;
  }

  public formatList(list?: string[]): string {
    return list && list.length > 1 ? list.map(item => item.trim()).join(', ') : list?.[0] ?? '';
  }

  private setCoverImageEdgeCurl(url: string, enabled: boolean): string {
    // Edge curl is included in the cover image URL parameters by default,
    // so we need to remove it if it's disabled
    return enabled ? url : url.replace('&edge=curl', '');
  }

  static convertGoogleBookImageURLSize(url: string, zoom: number) {
    return url.replace(/(&zoom)=\d/, `$1=${zoom}`);
  }
}
