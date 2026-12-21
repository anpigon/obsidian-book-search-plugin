import { ServiceProvider } from '@src/constants';
import { providerUsesLocale } from './provider_settings';

describe('providerUsesLocale', () => {
  it('is true for Google and Open Library', () => {
    expect(providerUsesLocale(ServiceProvider.google)).toBe(true);
    expect(providerUsesLocale(ServiceProvider.openlibrary)).toBe(true);
  });

  it('is false for Kakao and Naver', () => {
    expect(providerUsesLocale(ServiceProvider.kakao)).toBe(false);
    expect(providerUsesLocale(ServiceProvider.naver)).toBe(false);
  });
});
