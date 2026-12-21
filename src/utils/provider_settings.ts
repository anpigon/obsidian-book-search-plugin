import { ServiceProvider } from '@src/constants';

// Providers whose search uses the locale preference (and the per-search locale prompt).
export function providerUsesLocale(provider: ServiceProvider): boolean {
  return provider === ServiceProvider.google || provider === ServiceProvider.openlibrary;
}
