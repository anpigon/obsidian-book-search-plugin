import { Book } from '@models/book.model';

// Book data comes from the search provider. Break up `<%` in it, so Templater never runs it as a command.
export function escapeTemplateTags(book: Book): Book {
  const escape = (value: unknown) => (typeof value === 'string' ? value.replace(/<%/g, '< %') : value);
  return Object.fromEntries(
    Object.entries(book).map(([key, value]) => [key, Array.isArray(value) ? value.map(escape) : escape(value)]),
  ) as unknown as Book;
}

// Templater leaves `<% tp.file.cursor() %>` in its output. Removes the first one in cursor order and returns where
// it was. The others stay for Templater's "jump to next cursor location" command.
export function takeCursorMarker(text: string): { text: string; offset: number | null } {
  const markers = [...text.matchAll(/<%\s*tp\.file\.cursor\((\d*)\)\s*%>/g)];
  if (!markers.length) return { text, offset: null };

  const first = markers.reduce((best, marker) => (Number(marker[1]) < Number(best[1]) ? marker : best));
  const offset = first.index ?? 0;
  return { text: text.slice(0, offset) + text.slice(offset + first[0].length), offset };
}
