import type { BookSearchPluginSettings } from '@settings/settings';
import { ServiceProvider } from '@src/constants';

export const NAVER_SHUTDOWN_DATE = '2026-07-31';
export const NAVER_SHUTDOWN_MESSAGE = `네이버 책 검색 API는 ${NAVER_SHUTDOWN_DATE}에 종료되었습니다. 카카오(Kakao) 책 검색을 쓰려면 설정에서 카카오 REST API 키를 입력하고 서비스 제공자를 kakao로 선택하세요. 또는 Google, Open Library를 선택할 수 있습니다. / The Naver book search API was shut down on ${NAVER_SHUTDOWN_DATE}. To use Kakao book search, enter a Kakao REST API key in the settings and select the kakao provider, or choose Google or Open Library.`;

export function isNaverProvider(settings: Pick<BookSearchPluginSettings, 'serviceProvider'>) {
  return settings.serviceProvider === ServiceProvider.naver;
}

// One-time migration: users who still have Naver selected are switched to Kakao when they already have a Kakao
// REST API key, otherwise to Google. The Naver code and the stored client id/secret are kept (the flag stops
// the migration from running again).
// Returns true when the settings were changed and should be saved.
export function migrateAwayFromNaver(
  settings: Pick<BookSearchPluginSettings, 'serviceProvider' | 'naverShutdownMigrated'> & { kakaoApiKey?: string },
): boolean {
  if (settings.naverShutdownMigrated) return false;
  settings.naverShutdownMigrated = true;
  if (isNaverProvider(settings)) {
    settings.serviceProvider = settings.kakaoApiKey ? ServiceProvider.kakao : ServiceProvider.google;
  }
  return true;
}
