import type { MockedFunction } from 'vitest';
import { requestUrl } from 'obsidian';
import { apiGet } from './base_api';

vi.mock('obsidian', () => ({
  requestUrl: vi.fn(),
}));

const mockedRequestUrl = requestUrl as MockedFunction<typeof requestUrl>;

function response(status: number, json: unknown = {}, headers: Record<string, string> = {}) {
  return { status, json, headers } as Awaited<ReturnType<typeof requestUrl>>;
}

describe('apiGet', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockedRequestUrl.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the parsed body on success', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(200, { totalItems: 1 }));

    await expect(apiGet('https://example.com')).resolves.toEqual({ totalItems: 1 });
    expect(mockedRequestUrl).toHaveBeenCalledTimes(1);
  });

  it('retries transient 503 responses until one succeeds', async () => {
    mockedRequestUrl
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(200, { totalItems: 2 }));

    const promise = apiGet('https://example.com');
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toEqual({ totalItems: 2 });
    expect(mockedRequestUrl).toHaveBeenCalledTimes(3);
  });

  it('retries a 502 response', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(502)).mockResolvedValueOnce(response(200, { totalItems: 3 }));

    const promise = apiGet('https://example.com');
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toEqual({ totalItems: 3 });
    expect(mockedRequestUrl).toHaveBeenCalledTimes(2);
  });

  it('gives up after the maximum number of attempts', async () => {
    mockedRequestUrl.mockResolvedValue(response(503));

    const promise = apiGet('https://example.com');
    promise.catch(() => undefined); // avoid unhandled rejection while timers run
    await vi.runAllTimersAsync();

    await expect(promise).rejects.toThrow('Request failed, status 503');
    expect(mockedRequestUrl).toHaveBeenCalledTimes(4);
  });

  it('uses exponential backoff between retries', async () => {
    mockedRequestUrl
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(200, { totalItems: 2 }));

    const promise = apiGet('https://example.com');

    await vi.advanceTimersByTimeAsync(499);
    expect(mockedRequestUrl).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(mockedRequestUrl).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(999);
    expect(mockedRequestUrl).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1);
    expect(mockedRequestUrl).toHaveBeenCalledTimes(3);

    await expect(promise).resolves.toEqual({ totalItems: 2 });
  });

  it('does not retry a 429 without a Retry-After header', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(429));

    await expect(apiGet('https://example.com')).rejects.toThrow('Request failed, status 429');
    expect(mockedRequestUrl).toHaveBeenCalledTimes(1);
  });

  it('retries a 429 with a Retry-After header after the indicated delay', async () => {
    mockedRequestUrl
      .mockResolvedValueOnce(response(429, {}, { 'retry-after': '2' }))
      .mockResolvedValueOnce(response(200, { totalItems: 3 }));

    const promise = apiGet('https://example.com');

    await vi.advanceTimersByTimeAsync(1999);
    expect(mockedRequestUrl).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(mockedRequestUrl).toHaveBeenCalledTimes(2);

    await expect(promise).resolves.toEqual({ totalItems: 3 });
  });

  it('does not retry a 429 whose Retry-After exceeds 10 seconds', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(429, {}, { 'Retry-After': '60' }));

    await expect(apiGet('https://example.com')).rejects.toThrow('Request failed, status 429');
    expect(mockedRequestUrl).toHaveBeenCalledTimes(1);
  });

  it('does not retry non-transient errors', async () => {
    mockedRequestUrl.mockResolvedValueOnce(response(400));

    await expect(apiGet('https://example.com')).rejects.toThrow('Request failed, status 400');
    expect(mockedRequestUrl).toHaveBeenCalledTimes(1);
  });
});
