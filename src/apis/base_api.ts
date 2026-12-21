import { Book } from '@models/book.model';
import { BookSearchPluginSettings } from '@settings/settings';
import { ServiceProvider } from '@src/constants';
import { requestUrl } from 'obsidian';
import { GoogleBooksApi } from './google_books_api';
import { KakaoBooksApi, KAKAO_MISSING_KEY_MESSAGE } from './kakao_books_api';
import { NaverBooksApi } from './naver_books_api';
import { OpenLibraryApi } from './open_library_api';

export interface BaseBooksApiImpl {
  getByQuery(query: string, options?: Record<string, string>): Promise<Book[]>;
  // Optionally fetch extra metadata for the selected book (e.g. fields not returned by the search endpoint)
  getBookDetails?(book: Book): Promise<Book>;
}

export class ApiRequestError extends Error {
  constructor(public readonly status: number) {
    super(`Request failed, status ${status}`);
    this.name = 'ApiRequestError';
  }
}

class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

export function factoryServiceProvider(settings: BookSearchPluginSettings): BaseBooksApiImpl {
  switch (settings.serviceProvider) {
    case ServiceProvider.google:
      return new GoogleBooksApi(settings.localePreference, settings.enableCoverImageEdgeCurl, settings.apiKey);
    case ServiceProvider.naver:
      validateNaverSettings(settings);
      return new NaverBooksApi(settings.naverClientId, settings.naverClientSecret);
    case ServiceProvider.kakao:
      if (!settings.kakaoApiKey) throw new ConfigurationError(KAKAO_MISSING_KEY_MESSAGE);
      return new KakaoBooksApi(settings.kakaoApiKey);
    case ServiceProvider.openlibrary:
      return new OpenLibraryApi(settings.localePreference);
    default:
      throw new Error('Unsupported service provider.');
  }
}

function validateNaverSettings(settings: BookSearchPluginSettings): void {
  if (!settings.naverClientId || !settings.naverClientSecret) {
    throw new ConfigurationError('네이버 개발자센터에서 "Client ID"와 "Client Secret"를 발급받아 설정해주세요.');
  }
}

const MAX_API_ATTEMPTS = 4;
const API_RETRY_BASE_DELAY_MS = 500;
const MAX_RETRY_AFTER_SECONDS = 10;
// Temporary server errors (502, 503 and 504) are transient, so retry them with
// exponential backoff -- 500 ms, then 1000 ms, then 2000 ms -- up to
// MAX_API_ATTEMPTS attempts in total. A 429 is retried only when it carries a
// usable Retry-After header (a number of seconds <= 10), waiting exactly that
// long; a 429 without such a header, e.g. Google's daily-quota limit, can never
// succeed on retry and fails immediately, as does any other non-2xx status.
const RETRYABLE_STATUS_CODES = [502, 503, 504];

export async function apiGet<T>(
  url: string,
  params: Record<string, string | number> = {},
  headers?: Record<string, string>,
): Promise<T> {
  const apiURL = new URL(url);
  appendQueryParams(apiURL, params);

  for (let attempt = 1; ; attempt++) {
    const res = await requestUrl({
      url: apiURL.href,
      method: 'GET',
      headers: {
        Accept: '*/*',
        'Content-Type': 'application/json; charset=utf-8',
        ...headers,
      },
      throw: false,
    });

    if (res.status >= 200 && res.status < 300) {
      return res.json as T;
    }

    if (attempt >= MAX_API_ATTEMPTS) {
      throw new ApiRequestError(res.status);
    }

    if (RETRYABLE_STATUS_CODES.includes(res.status)) {
      await sleep(API_RETRY_BASE_DELAY_MS * 2 ** (attempt - 1));
      continue;
    }

    if (res.status === 429) {
      const retryAfterSeconds = parseRetryAfterSeconds(res.headers);
      if (retryAfterSeconds !== undefined) {
        await sleep(retryAfterSeconds * 1000);
        continue;
      }
    }

    throw new ApiRequestError(res.status);
  }
}

function parseRetryAfterSeconds(headers: Record<string, string> | undefined): number | undefined {
  if (!headers) {
    return undefined;
  }
  const raw = Object.entries(headers).find(([key]) => key.toLowerCase() === 'retry-after')?.[1];
  if (raw === undefined || raw.trim() === '') {
    return undefined;
  }
  const seconds = Number(raw.trim());
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > MAX_RETRY_AFTER_SECONDS) {
    return undefined;
  }
  return seconds;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function appendQueryParams(url: URL, params: Record<string, string | number>): void {
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.append(key, value.toString());
  });
}
