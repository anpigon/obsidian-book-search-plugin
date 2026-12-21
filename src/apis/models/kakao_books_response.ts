// Response of GET https://dapi.kakao.com/v3/search/book
// https://developers.kakao.com/docs/ko/daum-search/dev-guide#search-book
export interface KakaoBooksResponse {
  meta: {
    total_count: number;
    pageable_count: number;
    is_end: boolean;
  };
  documents: KakaoBookDocument[];
}

export interface KakaoBookDocument {
  title: string;
  contents?: string;
  url?: string;
  // ISBN10 and/or ISBN13, separated by a space when both are given (e.g. "8996991341 9788996991342")
  isbn?: string;
  // ISO 8601, e.g. "2014-11-17T00:00:00.000+09:00"
  datetime?: string;
  authors?: string[];
  publisher?: string;
  translators?: string[];
  price?: number;
  sale_price?: number;
  thumbnail?: string;
  status?: string;
}
