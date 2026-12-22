import type { BookSearchPluginSettings } from '@settings/settings';
import { ServiceProvider } from '@src/constants';

export const NAVER_SHUTDOWN_DATE = '2026-07-31';
export const NAVER_SHUTDOWN_MESSAGE = `네이버 책 검색 API는 ${NAVER_SHUTDOWN_DATE}에 종료되어 지원이 제거되었습니다. 카카오(Kakao) 책 검색을 쓰려면 설정에서 카카오 REST API 키를 입력하고 서비스 제공자를 kakao로 선택하세요. 또는 Google(API 키 필요), Open Library를 선택할 수 있습니다. / The Naver book search API was shut down on ${NAVER_SHUTDOWN_DATE} and support for it has been removed. To use Kakao book search, enter a Kakao REST API key in the settings and select the kakao provider, or choose Google (API key required) or Open Library.`;

// The Naver provider no longer exists, so a stored 'naver' value is only a string left in data.json.
const REMOVED_NAVER_PROVIDER = 'naver';

export function isNaverProvider(settings: { serviceProvider: string }) {
  return settings.serviceProvider === REMOVED_NAVER_PROVIDER;
}

// Maps a stored 'naver' provider (left over from before the Naver API ended) to Kakao when the user already has
// a Kakao REST API key, to Google when they have a Google API key, otherwise to Open Library. Old Naver client id/secret values in data.json are simply ignored.
// Returns true when the settings were changed and should be saved.
export function migrateAwayFromNaver(
  settings: Pick<BookSearchPluginSettings, 'naverShutdownMigrated'> & {
    serviceProvider: string;
    kakaoApiKey?: string;
    apiKey?: string;
  },
): boolean {
  if (!isNaverProvider(settings)) return false;
  const withoutKakao = settings.apiKey ? ServiceProvider.google : ServiceProvider.openlibrary;
  settings.serviceProvider = settings.kakaoApiKey ? ServiceProvider.kakao : withoutKakao;
  settings.naverShutdownMigrated = true;
  return true;
}
