import type { BookSearchPluginSettings } from '@settings/settings';
import { ServiceProvider } from '@src/constants';

export const NAVER_SHUTDOWN_DATE = '2026-07-31';
export const NAVER_SHUTDOWN_MESSAGE = `네이버 책 검색 API는 ${NAVER_SHUTDOWN_DATE}에 종료되었습니다. 다른 서비스 제공자(Google 또는 Open Library)를 선택해 주세요. / The Naver book search API was shut down on ${NAVER_SHUTDOWN_DATE}. Please choose another service provider (Google or Open Library).`;

export function isNaverProvider(settings: Pick<BookSearchPluginSettings, 'serviceProvider'>) {
  return settings.serviceProvider === ServiceProvider.naver;
}

// One-time migration: users who still have Naver selected are switched to Google. The Naver code and the stored
// client id/secret are kept, and the user can select Naver again (the flag stops it from being switched back).
// Returns true when the settings were changed and should be saved.
export function migrateAwayFromNaver(
  settings: Pick<BookSearchPluginSettings, 'serviceProvider' | 'naverShutdownMigrated'>,
): boolean {
  if (settings.naverShutdownMigrated) return false;
  settings.naverShutdownMigrated = true;
  if (isNaverProvider(settings)) {
    settings.serviceProvider = ServiceProvider.google;
  }
  return true;
}
