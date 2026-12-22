import { Book } from '@models/book.model';

const NAME_SUFFIXES = /^(jr|sr|ii|iii|iv)\.?$/i;
const ARTICLES = new Set(['a', 'an', 'the']);
// Latin letters that do not decompose into a base letter and an accent
const LATIN_LETTERS: Record<string, string> = { ø: 'o', ł: 'l', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe' };

// Lowercases, removes Latin accents and drops everything but letters and digits. NFC puts Hangul
// (and other scripts that NFKD decomposes) back together.
function toKeyPart(text: string): string {
  return (
    text
      .normalize('NFKD')
      // Only Latin letters lose their accents: the marks in "ё" or "й" make them different letters
      .replace(/(\p{Script=Latin})[\u0300-\u036f]+/gu, '$1')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[øłđßæœ]/g, letter => LATIN_LETTERS[letter])
      .replace(/[^\p{L}\p{M}\p{N}]/gu, '')
  );
}

// "Rowling, J. K." and "J. K. Rowling" give "Rowling". A name without spaces, such as "한강", is used whole.
function getFamilyName(author: string): string {
  if (author.includes(',')) {
    const [family, rest] = author.split(',');
    if (!NAME_SUFFIXES.test(rest.trim())) return family;
    author = family;
  }
  const words = author.trim().split(/\s+/);
  while (words.length > 1 && NAME_SUFFIXES.test(words[words.length - 1])) words.pop();
  // A Korean family name written apart comes first: "홍 길동"
  if (words.length > 1 && /^\p{Script=Hangul}$/u.test(words[0])) return words[0];
  return words[words.length - 1];
}

// The first word of the title, skipping English articles and bracketed tags such as "[세트]"
function getTitleWord(title: string): string {
  const untagged = title.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  const words = (toKeyPart(untagged) ? untagged : title)
    .replace(/['’]/g, '')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .map(toKeyPart)
    .filter(Boolean);
  return words.find(word => !ARTICLES.has(word)) ?? words[0] ?? '';
}

// A short citation key such as `smith2020deep`: first author's family name, publication year and first
// title word. Missing parts are left out, and the key only has letters and digits, so it is a safe file name.
export function makeCiteKey(book: Book, publishYear: string): string {
  // Merging custom front matter into the book can turn `authors` into one comma-separated string
  const authors = (book.authors ?? []) as string[] | string;
  const first = Array.isArray(authors) ? authors[0] : authors.split(',')[0];
  const author = first || book.author || '';
  return toKeyPart(getFamilyName(author)) + publishYear + getTitleWord(book.title ?? '');
}
