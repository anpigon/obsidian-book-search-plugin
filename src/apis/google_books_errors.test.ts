import { requestUrl } from 'obsidian';
import { ApiRequestError } from './base_api';
import { describeGoogleBooksError, GoogleBooksApi } from './google_books_api';

jest.mock('obsidian', () => ({
  requestUrl: jest.fn(),
}));

const mockedRequestUrl = requestUrl as jest.MockedFunction<typeof requestUrl>;

function response(status: number, json: unknown = {}) {
  return { status, json, headers: {} } as Awaited<ReturnType<typeof requestUrl>>;
}

describe('describeGoogleBooksError (#152 #73 #128 #163 #121 #159 #120 #164)', () => {
  it('explains an anonymous 429 quota and suggests an API key or Open Library', () => {
    const text = describeGoogleBooksError(429, false);
    expect(text).toContain('API key');
    expect(text).toContain('Open Library');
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
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('keeps the status and appends guidance when a search fails', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(429));
    const api = new GoogleBooksApi('en', true);
    await expect(api.getByQuery('flow')).rejects.toThrow(/status 429\. .*Open Library/);
  });

  it('throws ApiRequestError carrying the status code', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(403));
    const api = new GoogleBooksApi('en', true, 'bad-key');
    await expect(api.getByQuery('flow')).rejects.toThrow(/status 403\. .*correct/);
    expect(new ApiRequestError(403).status).toBe(403);
  });
});

describe('GoogleBooksApi.checkConnection', () => {
  beforeEach(() => mockedRequestUrl.mockReset());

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
