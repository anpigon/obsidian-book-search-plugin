import type { MockedFunction } from 'vitest';
import { requestUrl } from 'obsidian';
import { ApiRequestError } from './base_api';
import {
  describeGoogleBooksError,
  GOOGLE_KEY_REQUIRED_MESSAGE,
  GoogleBooksApi,
  GoogleKeyRequiredError,
} from './google_books_api';

vi.mock('obsidian', () => ({
  requestUrl: vi.fn(),
}));

const mockedRequestUrl = requestUrl as MockedFunction<typeof requestUrl>;

function response(status: number, json: unknown = {}) {
  return { status, json, headers: {} } as Awaited<ReturnType<typeof requestUrl>>;
}

describe('describeGoogleBooksError (#152 #73 #128 #163 #121 #159 #120 #164)', () => {
  it.each([429, 403])('says a key is required for %i without one, and how to fix it', status => {
    const text = describeGoogleBooksError(status, false);
    expect(text).toBe(GOOGLE_KEY_REQUIRED_MESSAGE);
    expect(text).toContain('no longer allows searches without an API key');
    expect(text).toContain('Open Library');
    expect(text).toContain('Kakao');
    expect(text).not.toMatch(/quota|later|used up/i);
  });

  it('explains a 429 for a user with their own key differently', () => {
    expect(describeGoogleBooksError(429, true)).toContain('your API key has been exceeded');
  });

  it.each([400, 403])('asks to check the API key for %i', status => {
    expect(describeGoogleBooksError(status, true)).toContain('API key');
  });

  it('reports a server problem for 5xx', () => {
    expect(describeGoogleBooksError(500, false)).toContain('temporarily unavailable');
  });
});

describe('GoogleBooksApi error messages', () => {
  beforeEach(() => {
    mockedRequestUrl.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it.each([429, 403])('flags a %i without a key, so the notice can offer to switch', async status => {
    mockedRequestUrl.mockResolvedValueOnce(response(status));
    const error = await new GoogleBooksApi('en', true).getByQuery('flow').catch(e => e);
    expect(error).toBeInstanceOf(GoogleKeyRequiredError);
    expect(error.message).toBe(`Request failed, status ${status}. ${GOOGLE_KEY_REQUIRED_MESSAGE}`);
  });

  it('keeps the quota message for a user with their own key', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(429));
    const error = await new GoogleBooksApi('en', true, 'my-key').getByQuery('flow').catch(e => e);
    expect(error).not.toBeInstanceOf(GoogleKeyRequiredError);
    expect(error.message).toMatch(/status 429\. .*your API key has been exceeded/);
  });

  it('throws ApiRequestError carrying the status code', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(403));
    const api = new GoogleBooksApi('en', true, 'bad-key');
    await expect(api.getByQuery('flow')).rejects.toThrow(/status 403\. .*correct/);
    expect(new ApiRequestError(403).status).toBe(403);
  });
});

describe('GoogleBooksApi.checkConnection', () => {
  beforeEach(() => {
    mockedRequestUrl.mockReset();
  });

  it('sends a real request including the key and reports success', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(200, { totalItems: 1, items: [] }));
    const result = await GoogleBooksApi.checkConnection('my-key');
    expect(result.ok).toBe(true);
    expect(mockedRequestUrl.mock.calls[0][0]).toMatchObject({ url: expect.stringContaining('key=my-key') });
  });

  it('reports an invalid key with guidance', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(400));
    const result = await GoogleBooksApi.checkConnection('wrong');
    expect(result.ok).toBe(false);
    expect(result.message).toContain('status 400');
    expect(result.message).toContain('API key');
  });

  it('reports a quota failure without a key', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(429));
    const result = await GoogleBooksApi.checkConnection('');
    expect(result.ok).toBe(false);
    expect(result.message).toContain('Open Library');
  });
});
