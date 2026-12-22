import { ServiceProvider } from '@src/constants';

// Providers whose search uses the locale preference (and the per-search locale prompt).
export function providerUsesLocale(provider: ServiceProvider): boolean {
  return provider === ServiceProvider.google || provider === ServiceProvider.openlibrary;
}

// New users get Open Library, which needs no key. A stored provider is always kept. Settings saved without one
// but with a Google key belong to a Google user.
export function resolveServiceProvider(saved?: { serviceProvider?: ServiceProvider; apiKey?: string } | null) {
  if (saved?.serviceProvider) return saved.serviceProvider;
  return saved?.apiKey ? ServiceProvider.google : ServiceProvider.openlibrary;
}
