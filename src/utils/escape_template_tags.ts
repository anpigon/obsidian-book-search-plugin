// Book data comes from the search provider and is not trusted. These helpers keep it from being read as
// template or script code.

// Break up `<%` in the book data, so it is never read as the start of a command.
export function escapeTemplateTags<T extends object>(data: T): T {
  const escape = (value: unknown) => (typeof value === 'string' ? value.replace(/<%/g, '< %') : value);
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, Array.isArray(value) ? value.map(escape) : escape(value)]),
  ) as T;
}

export interface Piece {
  text: string;
  untrusted?: boolean;
}

// Joins template text and inserted data, without letting a `<%` form where the two meet.
export function joinPieces(pieces: Piece[]): string {
  let result = '';
  let lastUntrusted = false;
  for (const { text, untrusted = false } of pieces) {
    // An empty value still separates its neighbours: `<{{empty}}%` must not become `<%`.
    if (!text) {
      lastUntrusted ||= untrusted;
      continue;
    }
    if ((untrusted || lastUntrusted) && result.endsWith('<') && text.startsWith('%')) result += ' ';
    result += text;
    lastUntrusted = untrusted;
  }
  return result;
}

// Writes a value so that it can be placed in a `<% %>` script block. Inside a string literal it evaluates to the
// original value. Everything except letters, digits and `_` becomes a `\uXXXX` escape, which is a syntax error
// outside a string, so an unquoted value cannot call or assign anything either. Plain numbers are kept as they are.
export function escapeScriptValue(value: string): string {
  if (/^-?\d+(\.\d+)?$/.test(value)) return value;
  return value.replace(/[^\p{L}\p{M}\p{N}_]/gu, chars =>
    [...Array(chars.length).keys()].map(i => `\\u${chars.charCodeAt(i).toString(16).padStart(4, '0')}`).join(''),
  );
}

// The ranges of a template that are script blocks. An unclosed `<%` runs to the end. The second pattern also
// covers blocks with `%>` inside a string; it steps over comments and regex
// literals, so a quote in one does not start a string.
export function findScriptRanges(template: string): [number, number][] {
  const patterns = [
    /<%[\s\S]*?(?:%>|$)/g,
    /<%(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|\/\/[^\n]*?(?=\n|%>)|\/\*[\s\S]*?\*\/|[(,=:[!&|?;{]\s*\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/[\\\n])+\/|[\s\S])*?(?:%>|$)/g,
  ];
  return patterns.flatMap(pattern =>
    [...template.matchAll(pattern)].map(match => {
      const start = match.index ?? 0;
      return [start, start + match[0].length] as [number, number];
    }),
  );
}
