import { ApiRequestError, apiGet, BaseBooksApiImpl } from '@apis/base_api';
import { Book } from '@models/book.model';
import { KakaoBookDocument, KakaoBooksResponse } from './models/kakao_books_response';

const KAKAO_BOOKS_URL = 'https://dapi.kakao.com/v3/search/book';
const KAKAO_APP_URL = 'https://developers.kakao.com/console/app';

// Explains what a failed Kakao request usually means and what to do about it.
export function describeKakaoBooksError(status: number): string {
  switch (status) {
    case 401:
      return '카카오가 요청을 인증하지 못했습니다. 설정(Kakao API)의 REST API 키가 맞는지 확인하세요. 앱 키 중 "REST API 키"여야 합니다. / Kakao did not authorize the request. Check that the REST API key in the plugin settings is correct (it must be the REST API key, not another app key).';
    case 400:
      return '요청이 올바르지 않습니다. 검색어를 확인하세요. / The request was rejected. Check your search query.';
    case 403:
      return `카카오 앱에서 이 API를 사용할 수 없습니다. 카카오 디벨로퍼스(${KAKAO_APP_URL})에서 앱이 활성화되어 있는지 확인하세요. / Kakao denied access. Check in Kakao Developers that your app is active.`;
    case 429:
      return '카카오 API 호출 한도(책 검색 하루 30,000건)를 초과했습니다. 잠시 후 다시 시도하거나 서비스 제공자를 Google로 바꾸세요. / The Kakao request quota (30,000 book searches per day) has been exceeded. Try again later, or switch the service provider to Google.';
    default:
      return status >= 500
        ? '카카오 서버가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도하세요. / Kakao is temporarily unavailable. Try again later.'
        : '네트워크 연결과 플러그인 설정을 확인하세요. / Check your network connection and the plugin settings.';
  }
}

export const KAKAO_MISSING_KEY_MESSAGE =
  '카카오 REST API 키를 설정해 주세요. 카카오 디벨로퍼스에서 앱을 만들면 발급됩니다. / Set your Kakao REST API key in the plugin settings (Kakao API).';

export class KakaoBooksApi implements BaseBooksApiImpl {
  private static readonly PAGE_SIZE = 50;

  constructor(private readonly apiKey: string) {}

  // Returns the ISBN digits when the whole query is an ISBN-10 or ISBN-13 (hyphens and spaces allowed).
  static parseIsbn(query: string): string | undefined {
    const digits = query.trim().replace(/[-\s]/g, '');
    return /^(\d{9}[\dXx]|\d{13})$/.test(digits) ? digits.toUpperCase() : undefined;
  }

  static buildSearchParams(query: string): Record<string, string | number> {
    const isbn = KakaoBooksApi.parseIsbn(query);
    const params: Record<string, string | number> = {
      query: isbn ?? query,
      size: KakaoBooksApi.PAGE_SIZE,
    };
    if (isbn) params['target'] = 'isbn';
    return params;
  }

  private static headers(apiKey: string): Record<string, string> {
    return { Authorization: `KakaoAK ${apiKey}` };
  }

  async getByQuery(query: string): Promise<Book[]> {
    try {
      const searchResults = await apiGet<KakaoBooksResponse>(
        KAKAO_BOOKS_URL,
        KakaoBooksApi.buildSearchParams(query),
        KakaoBooksApi.headers(this.apiKey),
      );
      return (searchResults?.documents ?? []).map(doc => this.createBookItem(doc));
    } catch (error) {
      console.warn(error);
      if (error instanceof ApiRequestError) {
        throw new Error(`${error.message}. ${describeKakaoBooksError(error.status)}`, { cause: error });
      }
      throw error;
    }
  }

  // Sends a real minimal request so the settings can tell whether the key works.
  static async checkConnection(apiKey: string): Promise<{ ok: boolean; message: string }> {
    if (!apiKey) return { ok: false, message: KAKAO_MISSING_KEY_MESSAGE };
    try {
      await apiGet<KakaoBooksResponse>(
        KAKAO_BOOKS_URL,
        { query: '9780061876721', target: 'isbn', size: 1 },
        KakaoBooksApi.headers(apiKey),
      );
      return { ok: true, message: 'Kakao REST API key works. / 카카오 REST API 키가 정상 동작합니다.' };
    } catch (error) {
      if (error instanceof ApiRequestError) {
        return { ok: false, message: `${error.message}. ${describeKakaoBooksError(error.status)}` };
      }
      return { ok: false, message: `Request failed. ${(error as Error)?.message ?? error}` };
    }
  }

  // Kakao returns "ISBN10 ISBN13", either of which may be missing, separated by a space.
  static splitIsbn(isbn?: string): { isbn10?: string; isbn13?: string } {
    const result: { isbn10?: string; isbn13?: string } = {};
    for (const code of (isbn ?? '').split(/\s+/).filter(Boolean)) {
      if (code.length === 13) result.isbn13 = code;
      else if (code.length === 10) result.isbn10 = code;
    }
    return result;
  }

  // The cover URL is sometimes http://; Obsidian and most pages need https.
  static toHttps(url?: string): string {
    return (url ?? '').trim().replace(/^http:\/\//i, 'https://');
  }

  createBookItem(item: KakaoBookDocument): Book {
    const authors = (item.authors ?? []).map(name => name.trim()).filter(Boolean);
    const translators = (item.translators ?? []).map(name => name.trim()).filter(Boolean);
    const { isbn10, isbn13 } = KakaoBooksApi.splitIsbn(item.isbn);
    return {
      title: item.title ?? '',
      author: authors.join(', '),
      authors,
      translator: translators.join(', '),
      translators,
      publisher: item.publisher ?? '',
      publishDate: item.datetime?.slice(0, 10) ?? '',
      coverUrl: KakaoBooksApi.toHttps(item.thumbnail),
      description: item.contents ?? '',
      link: item.url ?? '',
      isbn: isbn13 ?? isbn10 ?? '',
      ...(isbn10 ? { isbn10 } : {}),
      ...(isbn13 ? { isbn13 } : {}),
    };
  }
}
