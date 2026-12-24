import { Book, FrontMatter } from '@models/book.model';
import { BookSearchPluginSettings, DefaultFrontmatterKeyType } from '@settings/settings';
import { Edit, editFrontmatter, findTemplateFrontmatter, getAuthorNames, toLinkText } from '@utils/author_links';
import { makeCiteKey } from '@utils/citekey';
import { Piece, escapeScriptValue, findScriptRanges, joinPieces } from '@utils/escape_template_tags';

// == Format Syntax == //
export const NUMBER_REGEX = /^-?[0-9]*$/;
export const DATE_REGEX = /{{DATE(\+-?[0-9]+)?}}/;
export const DATE_REGEX_FORMATTED = /{{DATE:([^}\n\r+]*)(\+-?[0-9]+)?}}/;

export function replaceIllegalFileNameCharactersInString(text: string) {
  return text.replace(/[\\#%&{}/*<>$":@.?|]/g, '').replace(/\s+/g, ' ');
}

export function isISBN(str: string) {
  return /^(97(8|9))?\d{9}(\d|X)$/.test(str);
}

// Most file systems limit a single file name to 255 bytes (not characters), and UTF-8 encodes
// Korean/CJK characters as 3 bytes each. Leave room for the extension and for a "(1)"-style suffix.
export const MAX_FILE_NAME_BYTES = 200;

function utf8ByteLength(char: string) {
  const code = char.codePointAt(0) ?? 0;
  if (code < 0x80) return 1;
  if (code < 0x800) return 2;
  if (code < 0x10000) return 3;
  return 4;
}

// Truncates a file name (without extension) to at most `maxBytes` UTF-8 bytes without splitting a character.
export function truncateFileName(name: string, maxBytes = MAX_FILE_NAME_BYTES) {
  let bytes = 0;
  let result = '';
  for (const char of name) {
    bytes += utf8ByteLength(char);
    if (bytes > maxBytes) break;
    result += char;
  }
  return result.trim();
}

// `[[A [2판]]]` does not link to `A [2판].md`, so a closing bracket pair at the end of a note name becomes
// parentheses. A `]` without a `[` is dropped. Single brackets elsewhere link fine and are kept.
function replaceTrailingBracket(name: string): string {
  if (!name.endsWith(']')) return name;
  let depth = 0;
  for (let i = name.length - 1; i >= 0; i--) {
    if (name[i] === ']') depth++;
    else if (name[i] === '[' && --depth === 0) return `${name.slice(0, i)}(${name.slice(i + 1, -1)})`;
  }
  return replaceTrailingBracket(name.slice(0, -1).trim());
}

export function makeFileName(book: Book, fileNameFormat?: string, extension = 'md') {
  let result;
  if (fileNameFormat) {
    result = replaceVariableSyntax(book, replaceDateInString(fileNameFormat), { forNote: false });
  } else {
    result = !book.author ? book.title : `${book.title} - ${book.author}`;
  }
  const name = truncateFileName(replaceIllegalFileNameCharactersInString(result));
  // Only notes are linked without their extension.
  return `${extension === 'md' ? replaceTrailingBracket(name) : name}.${extension}`;
}

// `/` and `\` separate folders, except inside a `{{...}}` variable (e.g. `{{DATE:YYYY/MM}}`).
function splitPath(path: string): string[] {
  return path.match(/(?:{{[^{}]*}}|[^\\/])+/g) ?? [];
}

function isPathSegment(segment: string) {
  return !['', '.', '..'].includes(segment.trim());
}

// Literal folder names are kept as typed, so an existing setting such as "01. Books" or "R&D" keeps working.
// Only segments that contain variables are sanitized.
function renderFolderSegment(book: Book, segment: string) {
  if (!segment.includes('{{')) return segment;

  const rendered = segment.replace(/{{[^{}]*}}/g, variable =>
    replaceIllegalFileNameCharactersInString(
      replaceVariableSyntax(book, replaceDateInString(variable), { forNote: false }),
    ),
  );
  // Also drop what is illegal in the literal text around the variables, and the trailing dots Windows rejects.
  return truncateFileName(rendered.replace(/[:*?"<>|]/g, '')).replace(/[. ]+$/, '');
}

function renderNoteParts(book: Book, folder: string, fileNameFormat = '') {
  const folders = splitPath(folder).map(segment => renderFolderSegment(book, segment));

  const nameFormats = splitPath(fileNameFormat).filter(isPathSegment);
  const nameFormat = nameFormats.pop();
  const subfolders = nameFormats.map(format =>
    truncateFileName(
      replaceIllegalFileNameCharactersInString(
        replaceVariableSyntax(book, replaceDateInString(format), { forNote: false }),
      ),
    ),
  );

  return { folders, subfolders, nameFormat };
}

// The file name of a note or cover image, using the default name when the format renders to nothing.
function makeNameOrDefault(book: Book, nameFormat: string | undefined, extension: string) {
  const fileName = makeFileName(book, nameFormat, extension);
  return fileName === `.${extension}` ? makeFileName(book, undefined, extension) : fileName;
}

// Builds the vault path of a new note. The folder setting and the file name format both accept variables,
// and separators in the file name format create subfolders. Variable values never create folders.
export function makeNotePath(book: Book, folder: string, fileNameFormat?: string, extension = 'md') {
  const { folders, subfolders, nameFormat } = renderNoteParts(book, folder, fileNameFormat);
  const fileName = makeNameOrDefault(book, nameFormat, extension);

  return [...folders, ...subfolders, fileName].filter(isPathSegment).join('/');
}

// The name, without folders or `.md`, of the note created for this book. It is what `{{noteName}}` renders to.
export function makeNoteName(book: Book, fileNameFormat?: string): string {
  const path = makeNotePath(book, '', fileNameFormat);
  return path.slice(path.lastIndexOf('/') + 1, -'.md'.length);
}

type NoteNameSettings = Pick<
  BookSearchPluginSettings,
  'templateFile' | 'useDefaultFrontmatter' | 'defaultFrontmatterKeyType' | 'frontmatter' | 'fileNameFormat'
>;

// Without a template file, creating a note first merges the front matter setting into the book, so the file name
// can use the merged values. Returns a copy.
function withLegacyFrontMatter(book: Book, settings: NoteNameSettings, noteName?: string): Book {
  const { templateFile, useDefaultFrontmatter, defaultFrontmatterKeyType, frontmatter } = settings;
  const named = { ...book };
  if (!templateFile && useDefaultFrontmatter) {
    const rendered = replaceVariableSyntax(book, frontmatter, { forNote: false, noteName });
    applyDefaultFrontMatter(named, rendered, defaultFrontmatterKeyType);
  }
  return named;
}

// `makeNoteName` for a book as it came from the search.
export function makeLinkedNoteName(book: Book, settings: NoteNameSettings): string {
  return makeNoteName(withLegacyFrontMatter(book, settings), settings.fileNameFormat);
}

// The path creating a note for this book would use, known before anything is rendered or downloaded.
export function makeNewNotePath(book: Book, settings: NoteNameSettings & Pick<BookSearchPluginSettings, 'folder'>) {
  // Creation fills `{{noteName}}` in the front matter setting, so do the same.
  const named = withLegacyFrontMatter(book, settings, makeLinkedNoteName(book, settings));
  return makeNotePath(named, settings.folder, settings.fileNameFormat);
}

// The vault path of the note that books are appended to, or '' when the setting names no note. Date variables
// are filled in first, so `{{DATE:YYYY/MM}}` creates folders. Literal names are kept as typed, so that an
// existing note is found, and only what the book variables render is sanitized.
export function makeAppendNotePath(book: Book, setting: string): string {
  const segments = splitPath(replaceDateInString(setting.trim().replace(/\.md$/i, ''))).filter(isPathSegment);
  const rendered = segments.map(segment => renderFolderSegment(book, segment));
  // Without a name of its own the note must not take the name of its folder.
  if (!isPathSegment(rendered[rendered.length - 1] ?? '')) return '';
  return `${rendered.filter(isPathSegment).join('/')}.md`;
}

// FNV-1a: a short, stable tag for a note path.
function hashPath(path: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < path.length; i++) {
    hash = Math.imul(hash ^ path.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

// Cover images share one folder. When notes can land in different folders, two books may have the same
// file name, so the image name gets a tag derived from the note path.
export function makeCoverImageName(book: Book, folder: string, fileNameFormat?: string, extension = 'jpg') {
  const { subfolders, nameFormat } = renderNoteParts(book, folder, fileNameFormat);
  const fileName = makeNameOrDefault(book, nameFormat, extension);
  // A name without the title, such as `{{citekey}}` or `{{dewey}}`, is easily shared by different books, and a
  // second note with that name is refused only after its cover has been saved. Tag the image with the book
  // itself, so it cannot replace the first book's cover.
  const sharedName = !!nameFormat && !/{{title}}/i.test(nameFormat);
  if (!sharedName && !folder.includes('{{') && !subfolders.length) return fileName;

  const tagged = [makeNotePath(book, folder, fileNameFormat)];
  if (sharedName) tagged.push(book.title, book.isbn13 ?? '', book.isbn10 ?? '', book.publisher ?? '');
  const baseName = truncateFileName(fileName.slice(0, -(extension.length + 1)), MAX_FILE_NAME_BYTES - 9);
  return `${baseName} ${hashPath(tagged.join('\n'))}.${extension}`;
}

export function changeSnakeCase(book: Book) {
  return Object.entries(book).reduce((acc, [key, value]) => {
    acc[camelToSnakeCase(key)] = value;
    return acc;
  }, {});
}

export function applyDefaultFrontMatter(
  book: Book,
  frontmatter: FrontMatter | string,
  keyType: DefaultFrontmatterKeyType = DefaultFrontmatterKeyType.snakeCase,
) {
  const frontMater = keyType === DefaultFrontmatterKeyType.camelCase ? book : changeSnakeCase(book);

  const extraFrontMatter = typeof frontmatter === 'string' ? parseFrontMatter(frontmatter) : frontmatter;
  for (const key in extraFrontMatter) {
    const value = extraFrontMatter[key]?.toString().trim() ?? '';
    if (frontMater[key] && frontMater[key] !== value) {
      frontMater[key] = `${frontMater[key]}, ${value}`;
    } else {
      frontMater[key] = value;
    }
  }

  return frontMater as object;
}

// The first run of four digits in publishDate ("2009-10-13" or "October 13, 2009" -> "2009"), or '' if unknown.
export function getPublishYear(publishDate?: string): string {
  return publishDate?.match(/\d{4}/)?.[0] ?? '';
}

// Replaces `{{key}}` with the book value in one pass, so text inside a value is never expanded again. Values are
// escaped where the template puts them in a `<% %>` script block. Unknown variables are removed.
// File and folder names pass `forNote: false`: they are sanitized afterwards and never run.
// `noteName` is given for note contents only. File names are rendered without it, so a format cannot refer to itself.
export function replaceVariableSyntax(
  book: Book,
  text: string,
  { forNote = true, noteName }: { forNote?: boolean; noteName?: string } = {},
): string {
  if (!text?.trim()) {
    return '';
  }

  const values = new Map<string, string>();
  const publishYear = getPublishYear(book.publishDate);
  const computed = { publishYear, citekey: makeCiteKey(book, publishYear), noteName };
  for (const [key, val = ''] of Object.entries({ ...book, ...computed })) {
    if (!values.has(key.toLowerCase())) values.set(key.toLowerCase(), String(val));
  }

  const scripts = findScriptRanges(text);
  const frontmatter = forNote ? findTemplateFrontmatter(text, scripts) : null;
  const authorNames = getAuthorNames(book.authors);
  const edits: Edit[] = [];
  for (const match of text.matchAll(/{{([^{}]+)}}/g)) {
    const from = match.index ?? 0;
    const to = from + match[0].length;
    const name = match[1].toLowerCase();
    const inScript = forNote && scripts.some(([open, close]) => from > open && from < close);
    let value: string | undefined;
    if (name === 'authorlinks') {
      if (!inScript && frontmatter && from >= frontmatter[0] && from < frontmatter[1]) {
        edits.push(...editFrontmatter(text, from, to, authorNames));
        continue;
      }
      // Links are of no use in file and folder names.
      value = forNote ? toLinkText(authorNames) : '';
    } else {
      // Legacy front matter can add keys such as `my-key`. Other unknown text, like `{{DATE:...}}`, is kept.
      value = values.get(name) ?? (/^\w+$/.test(match[1]) ? '' : undefined);
    }
    if (value === undefined) continue;
    let inserted = value;
    if (forNote) inserted = inScript ? escapeScriptValue(value) : value.replace(/<%/g, '< %');
    edits.push({ from, to, text: inserted, untrusted: forNote });
  }

  const pieces: Piece[] = [];
  let end = 0;
  for (const { from, to, text: inserted, untrusted } of edits.sort((a, b) => a.from - b.from)) {
    pieces.push({ text: text.slice(end, from) });
    // A variable in a removed line goes with it.
    if (from >= end) pieces.push({ text: inserted, untrusted });
    end = Math.max(end, to);
  }
  pieces.push({ text: text.slice(end) });

  return joinPieces(pieces).trim();
}

export function camelToSnakeCase(str) {
  return str.replace(/[A-Z]/g, letter => `_${letter?.toLowerCase()}`);
}

export function parseFrontMatter(frontMatterString: string) {
  if (!frontMatterString) return {};
  return frontMatterString
    .split('\n')
    .map(item => {
      const index = item.indexOf(':');
      if (index === -1) return [item.trim(), ''];

      const key = item.slice(0, index)?.trim();
      const value = item.slice(index + 1)?.trim();
      return [key, value];
    })
    .reduce((acc, [key, value]) => {
      if (key) {
        acc[key] = value?.trim() ?? '';
      }
      return acc;
    }, {});
}

export function needsQuoting(value: string): boolean {
  if (!value) {
    return false;
  }
  if (/[\r\n]/.test(value)) {
    return true;
  }
  if (value.includes(': ') || value.endsWith(':')) {
    return true;
  }
  if (value.includes(' #')) {
    return true;
  }
  if (value.startsWith('- ') || value.startsWith('? ') || value.startsWith(': ')) {
    return true;
  }
  if (value === '-' || value === '?') {
    return true;
  }
  const indicatorChars = '[]{}#&*!|>\'"%@`,';
  return indicatorChars.includes(value[0]);
}

export function toStringFrontMatter(frontMatter: object): string {
  return Object.entries(frontMatter)
    .map(([key, value]) => {
      const newValue = value?.toString().trim() ?? '';
      if (needsQuoting(newValue)) {
        return `${key}: ${JSON.stringify(newValue)}\n`;
      }
      return `${key}: ${newValue}\n`;
    })
    .join('')
    .trim();
}

export function getDate(input?: { format?: string; offset?: number }) {
  let duration;

  if (input?.offset !== null && input?.offset !== undefined && typeof input.offset === 'number') {
    duration = window.moment.duration(input.offset, 'days');
  }

  return input?.format
    ? window.moment().add(duration).format(input?.format)
    : window.moment().add(duration).format('YYYY-MM-DD');
}

export function replaceDateInString(input: string) {
  let output: string = input;

  while (DATE_REGEX.test(output)) {
    const dateMatch = DATE_REGEX.exec(output);
    let offset = 0;

    if (dateMatch?.[1]) {
      const offsetString = dateMatch[1].replace('+', '').trim();
      const offsetIsInt = NUMBER_REGEX.test(offsetString);
      if (offsetIsInt) offset = parseInt(offsetString);
    }
    output = replacer(output, DATE_REGEX, getDate({ offset }));
  }

  while (DATE_REGEX_FORMATTED.test(output)) {
    const dateMatch = DATE_REGEX_FORMATTED.exec(output);
    const format = dateMatch?.[1];
    let offset = 0;

    if (dateMatch?.[2]) {
      const offsetString = dateMatch[2].replace('+', '').trim();
      const offsetIsInt = NUMBER_REGEX.test(offsetString);
      if (offsetIsInt) offset = parseInt(offsetString);
    }

    output = replacer(output, DATE_REGEX_FORMATTED, getDate({ format, offset }));
  }

  return output;
}

function replacer(str: string, reg: RegExp, replaceValue) {
  return str.replace(reg, function () {
    return replaceValue;
  });
}
