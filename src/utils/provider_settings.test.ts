import { ServiceProvider } from '@src/constants';
import { providerUsesLocale, resolveServiceProvider } from './provider_settings';

describe('providerUsesLocale', () => {
  it('is true for Google and Open Library', () => {
    expect(providerUsesLocale(ServiceProvider.google)).toBe(true);
    expect(providerUsesLocale(ServiceProvider.openlibrary)).toBe(true);
  });

  it('is false for Kakao', () => {
    expect(providerUsesLocale(ServiceProvider.kakao)).toBe(false);
  });
});

describe('resolveServiceProvider', () => {
  it.each([null, undefined, {}])('gives new users Open Library (%p)', saved => {
    expect(resolveServiceProvider(saved)).toBe(ServiceProvider.openlibrary);
  });

  it.each(Object.values(ServiceProvider))('keeps a saved %s provider', serviceProvider => {
    expect(resolveServiceProvider({ serviceProvider })).toBe(serviceProvider);
  });

  it.each(Object.values(ServiceProvider))('keeps a saved %s provider when a Google key is stored', serviceProvider => {
    expect(resolveServiceProvider({ serviceProvider, apiKey: 'abc' })).toBe(serviceProvider);
  });

  it('treats an empty Google key as no key', () => {
    expect(resolveServiceProvider({ apiKey: '' })).toBe(ServiceProvider.openlibrary);
  });

  it('keeps Google for saved settings that have a Google key but no provider', () => {
    expect(resolveServiceProvider({ apiKey: 'abc' })).toBe(ServiceProvider.google);
  });
});
