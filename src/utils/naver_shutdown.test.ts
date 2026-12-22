import { ServiceProvider } from '@src/constants';
import { NAVER_SHUTDOWN_MESSAGE, isNaverProvider, migrateAwayFromNaver } from './naver_shutdown';

describe('migrateAwayFromNaver', () => {
  it("maps a stored 'naver' provider to Open Library and records the migration", () => {
    const settings = { serviceProvider: 'naver', naverShutdownMigrated: false };
    expect(migrateAwayFromNaver(settings)).toBe(true);
    expect(settings).toEqual({ serviceProvider: ServiceProvider.openlibrary, naverShutdownMigrated: true });
  });

  it("maps 'naver' to Google when the user already has a Google API key", () => {
    const settings = { serviceProvider: 'naver', naverShutdownMigrated: false, apiKey: 'abc' };
    migrateAwayFromNaver(settings);
    expect(settings.serviceProvider).toBe(ServiceProvider.google);
  });

  it("maps 'naver' to Kakao when the user already has a Kakao key", () => {
    const settings = { serviceProvider: 'naver', naverShutdownMigrated: false, kakaoApiKey: 'abc' };
    expect(migrateAwayFromNaver(settings)).toBe(true);
    expect(settings.serviceProvider).toBe(ServiceProvider.kakao);
  });

  it("still maps 'naver' when the old migration flag was already set (user re-picked Naver after 0.8.4)", () => {
    const settings = { serviceProvider: 'naver', naverShutdownMigrated: true };
    expect(migrateAwayFromNaver(settings)).toBe(true);
    expect(settings.serviceProvider).toBe(ServiceProvider.openlibrary);
  });

  it('ignores leftover Naver client id/secret values', () => {
    const settings = {
      serviceProvider: 'naver',
      naverShutdownMigrated: false,
      naverClientId: 'id',
      naverClientSecret: 'secret',
    };
    expect(() => migrateAwayFromNaver(settings)).not.toThrow();
    expect(settings.serviceProvider).toBe(ServiceProvider.openlibrary);
  });

  it('leaves other providers alone', () => {
    for (const serviceProvider of [ServiceProvider.google, ServiceProvider.kakao, ServiceProvider.openlibrary]) {
      const settings = { serviceProvider, naverShutdownMigrated: false };
      expect(migrateAwayFromNaver(settings)).toBe(false);
      expect(settings.serviceProvider).toBe(serviceProvider);
    }
  });

  it('does not map again once the provider was replaced', () => {
    const settings = { serviceProvider: 'naver', naverShutdownMigrated: false };
    migrateAwayFromNaver(settings);
    expect(migrateAwayFromNaver(settings)).toBe(false);
  });
});

describe('Naver shutdown notice', () => {
  it('detects the stored Naver provider', () => {
    expect(isNaverProvider({ serviceProvider: 'naver' })).toBe(true);
    expect(isNaverProvider({ serviceProvider: ServiceProvider.google })).toBe(false);
  });

  it('points users to Kakao in Korean and English', () => {
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('카카오');
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('Kakao');
  });

  it('mentions the shutdown date in Korean and English', () => {
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('2026-07-31');
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('네이버 책 검색 API');
    expect(NAVER_SHUTDOWN_MESSAGE).toContain('shut down');
  });
});
