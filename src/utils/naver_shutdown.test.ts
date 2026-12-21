import { ServiceProvider } from '@src/constants';
import { NAVER_SHUTDOWN_MESSAGE, isNaverProvider, migrateAwayFromNaver } from './naver_shutdown';

describe('migrateAwayFromNaver', () => {
  it('switches a Naver user to Google and records the migration', () => {
    const settings = { serviceProvider: ServiceProvider.naver, naverShutdownMigrated: false };
    expect(migrateAwayFromNaver(settings)).toBe(true);
    expect(settings).toEqual({ serviceProvider: ServiceProvider.google, naverShutdownMigrated: true });
  });

  it('keeps Google and Open Library users on their provider', () => {
    for (const serviceProvider of [ServiceProvider.google, ServiceProvider.openlibrary]) {
      const settings = { serviceProvider, naverShutdownMigrated: false };
      expect(migrateAwayFromNaver(settings)).toBe(true);
      expect(settings.serviceProvider).toBe(serviceProvider);
    }
  });

  it('does nothing once migrated, so choosing Naver again is respected', () => {
    const settings = { serviceProvider: ServiceProvider.naver, naverShutdownMigrated: true };
    expect(migrateAwayFromNaver(settings)).toBe(false);
    expect(settings.serviceProvider).toBe(ServiceProvider.naver);
  });
});

describe('Naver shutdown notice', () => {
  it('detects the Naver provider', () => {
    expect(isNaverProvider({ serviceProvider: ServiceProvider.naver })).toBe(true);
    expect(isNaverProvider({ serviceProvider: ServiceProvider.google })).toBe(false);
  });

  it('mentions the shutdown date in Korean and English', () => {
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('2026-07-31');
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('네이버 책 검색 API');
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('shut down');
  });
});
