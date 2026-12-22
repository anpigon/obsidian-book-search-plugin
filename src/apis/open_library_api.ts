import { apiGet, BaseBooksApiImpl } from '@apis/base_api';
import { Book } from '@models/book.model';
import {
  OpenLibraryEdition,
  OpenLibraryEditionDetails,
  OpenLibrarySearchResponse,
  OpenLibraryWork,
  OpenLibraryWorkDetails,
} from './models/open_library_response';

// Open Library uses MARC language codes, Google Books ISO 639-1. Other codes are kept as they are.
const MARC_TO_ISO_LANGUAGE: Record<string, string> = {
  ara: 'ar',
  chi: 'zh',
  cze: 'cs',
  dan: 'da',
  dut: 'nl',
  eng: 'en',
  fin: 'fi',
  fre: 'fr',
  ger: 'de',
  gre: 'el',
  heb: 'he',
  hin: 'hi',
  hun: 'hu',
  ind: 'id',
  ita: 'it',
  jpn: 'ja',
  kor: 'ko',
  nor: 'no',
  per: 'fa',
  pol: 'pl',
  por: 'pt',
  rum: 'ro',
  rus: 'ru',
  spa: 'es',
  swe: 'sv',
  tha: 'th',
  tur: 'tr',
  ukr: 'uk',
  vie: 'vi',
};

// Catalog records add marks and suffixes, such as "813/.54" or "515.15 s", or hold "[Fic]" instead of a number
function parseDewey(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.replace(/[/']/g, '').match(/^\s*(\d{3}(\.\d+)?)/)?.[1];
}

// The records are user edited, so a value of an unexpected shape is ignored instead of failing the search
function parseDeweyList(values: unknown): string[] {
  return Array.isArray(values) ? values.map(parseDewey).filter((number): number is string => !!number) : [];
}

// A work collects the numbers of every edition, translations included, and its sort value can be any of them
// (891.433, Hindi fiction, for "Harry Potter"). It is only used when all of them are in the same class.
function getWorkDewey({ ddc, ddc_sort }: OpenLibraryWork): string | undefined {
  const classes = new Set(parseDeweyList(ddc).map(number => number.slice(0, 3)));
  return classes.size === 1 ? parseDewey(ddc_sort) : undefined;
}

const NUMERIC_SUBJECT_PATTERN = /^\d+(\.\d+)?$/;
const CALL_NUMBER_PATTERN = /^[A-Za-z]{1,3}\s?\d+(\.\d+)?\.[A-Za-z]\d+/;

export function filterSubjects(subjects?: string[]): string[] {
  if (!subjects) return [];
  const seen = new Set<string>();
  const filtered: string[] = [];
  for (const subject of subjects) {
    const trimmed = subject.trim();
    if (!trimmed || NUMERIC_SUBJECT_PATTERN.test(trimmed) || CALL_NUMBER_PATTERN.test(trimmed)) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    filtered.push(trimmed);
  }
  return filtered;
}

export class OpenLibraryApi implements BaseBooksApiImpl {
  private static readonly BASE_URL = 'https://openlibrary.org';
  private static readonly COVERS_URL = 'https://covers.openlibrary.org/b/id';
  private static readonly MAX_RESULTS = 40;
  private static readonly FIELDS = [
    'key',
    'title',
    'subtitle',
    'author_name',
    'publisher',
    'first_publish_year',
    'number_of_pages_median',
    'isbn',
    'cover_i',
    'subject',
    'ratings_average',
    'ddc',
    'ddc_sort',
    'series_name',
    'series_position',
    'editions',
    'editions.key',
    'editions.title',
    'editions.subtitle',
    'editions.publisher',
    'editions.publish_date',
    'editions.number_of_pages',
    'editions.isbn',
    'editions.cover_i',
    'editions.language',
    'editions.format',
  ].join(',');

  constructor(private readonly localePreference: string) {}

  // Open Library expects ISO 639-1 codes, while moment locales can be region specific (e.g. "pt-br")
  private getLanguage(locale: string): string {
    return (locale === 'default' ? window.moment.locale() : locale).split('-')[0];
  }

  async getByQuery(query: string, options?: Record<string, string>): Promise<Book[]> {
    try {
      const params = {
        q: query,
        fields: OpenLibraryApi.FIELDS,
        limit: OpenLibraryApi.MAX_RESULTS,
        lang: this.getLanguage(options?.locale || this.localePreference),
      };
      const searchResults = await apiGet<OpenLibrarySearchResponse>(`${OpenLibraryApi.BASE_URL}/search.json`, params);
      if (!searchResults?.numFound) return [];
      return searchResults.docs.map(work => this.createBookItem(work));
    } catch (error) {
      console.warn(error);
      throw error;
    }
  }

  // Search results don't include descriptions, Amazon IDs or the edition's Dewey number, so fetch them only
  // for the selected book
  async getBookDetails(book: Book): Promise<Book> {
    const [description, edition] = await Promise.all([this.getWorkDescription(book), this.getEdition(book)]);
    const asin = edition?.identifiers?.amazon?.[0];
    // The number of the chosen edition is more exact than the one from the search, which covers the work
    const dewey = parseDeweyList(edition?.dewey_decimal_class)[0];
    if (description === undefined && !asin && !dewey) return book;
    return {
      ...book,
      description: description ?? book.description,
      ...(asin ? { asin } : {}),
      ...(dewey ? { dewey } : {}),
    };
  }

  private async getWorkDescription(book: Book): Promise<string | undefined> {
    if (!book.link?.startsWith(`${OpenLibraryApi.BASE_URL}/works/`)) return undefined;
    try {
      const work = await apiGet<OpenLibraryWorkDetails>(`${book.link}.json`);
      return typeof work?.description === 'string' ? work.description : work?.description?.value;
    } catch (error) {
      console.warn(error);
      return undefined;
    }
  }

  // Only the matched edition's record is used: the IDs of a work belong to all of its editions
  private async getEdition(book: Book): Promise<OpenLibraryEditionDetails | undefined> {
    if (!book.previewLink?.startsWith(`${OpenLibraryApi.BASE_URL}/books/`)) return undefined;
    try {
      return await apiGet<OpenLibraryEditionDetails>(`${book.previewLink}.json`);
    } catch (error) {
      console.warn(error);
      return undefined;
    }
  }

  public createBookItem(work: OpenLibraryWork): Book {
    // The edition that best matches the query and language, if any
    const edition: OpenLibraryEdition | undefined = work.editions?.docs?.[0];
    const authors = work.author_name ?? [];
    const coverId = edition?.cover_i ?? work.cover_i;
    // Work ISBNs span all editions, so only fall back to them when no edition was matched
    const isbns = (edition ? edition.isbn : work.isbn)?.map(isbn => isbn.replace(/[\s-]/g, '')) ?? [];

    const subjects = filterSubjects(work.subject);
    // Language and format differ between editions, so there is no work-level fallback
    const language = edition?.language?.[0];
    const format = edition?.format?.[0];
    const series = work.series_name?.[0];
    const seriesNumber = work.series_position?.[0];
    const firstPublishYear = work.first_publish_year?.toString();
    const dewey = getWorkDewey(work);
    const rating = work.ratings_average ? Math.round(work.ratings_average * 100) / 100 : undefined;
    return {
      title: edition?.title ?? work.title,
      subtitle: edition?.subtitle ?? work.subtitle ?? '',
      author: this.formatList(authors),
      authors,
      category: this.formatList(subjects.slice(0, 3)),
      categories: subjects,
      publisher: edition?.publisher?.[0] ?? work.publisher?.[0] ?? '',
      publishDate: edition?.publish_date?.[0] ?? work.first_publish_year?.toString() ?? '',
      totalPage: edition?.number_of_pages ?? work.number_of_pages_median ?? '',
      coverUrl: this.getCoverUrl(coverId, 'M'),
      coverSmallUrl: this.getCoverUrl(coverId, 'S'),
      coverMediumUrl: this.getCoverUrl(coverId, 'M'),
      coverLargeUrl: this.getCoverUrl(coverId, 'L'),
      description: '',
      link: `${OpenLibraryApi.BASE_URL}${work.key}`,
      previewLink: edition?.key ? `${OpenLibraryApi.BASE_URL}${edition.key}` : '',
      isbn10: isbns.find(isbn => isbn.length === 10) ?? '',
      isbn13: isbns.find(isbn => isbn.length === 13) ?? '',
      ...(language ? { language: MARC_TO_ISO_LANGUAGE[language] ?? language } : {}),
      ...(format ? { format } : {}),
      ...(series ? { series } : {}),
      ...(series && seriesNumber ? { seriesNumber } : {}),
      ...(rating ? { rating } : {}),
      ...(firstPublishYear ? { firstPublishYear } : {}),
      ...(dewey ? { dewey } : {}),
    };
  }

  private getCoverUrl(coverId: number | undefined, size: 'S' | 'M' | 'L'): string {
    return coverId ? `${OpenLibraryApi.COVERS_URL}/${coverId}-${size}.jpg` : '';
  }

  private formatList(list?: string[]): string {
    return list?.map(item => item.trim()).join(', ') ?? '';
  }
}
