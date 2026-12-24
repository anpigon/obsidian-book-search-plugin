// `{{authorLinks}}` writes each author as an Obsidian link. In the front matter of a template it becomes a YAML list.

import { Piece } from '@utils/escape_template_tags';

// A replacement of `from`-`to` in the template.
export interface Edit extends Piece {
  from: number;
  to: number;
}

// An unquoted YAML key can contain a colon, but not one followed by a space.
const KEY = String.raw`(?:"(?:\\.|[^"\\])*"|'(?:''|[^'])*'|(?:{{[^{}]*}}|[^\s"'#\[\]{}&*!|>%@,?:\x60-]|[?:-](?=\S))#*(?:[^\s:#]#*|:(?=\S)#*|[ \t])*?)`;
const DASHES = String.raw`[ \t]*(?:-[ \t]+)*`;
// `key: ` up to the value, `- ` up to a list item, and what may follow either one.
const PROPERTY_REGEX = new RegExp(String.raw`^(${DASHES})(${KEY}[ \t]*:)[ \t]+(["']?)$`);
const ITEM_REGEX = /^([ \t]*(?:-[ \t]+)+)(["']?)$/;
const LINE_END_REGEX = /^(["']?)(?:[ \t]*|[ \t]+#.*)$/;
const VALUE_PREFIX_REGEX = new RegExp(String.raw`^${DASHES}(?:${KEY}[ \t]*:[ \t]+)?`);

// The characters that would end a link or point it elsewhere become spaces.
export function getAuthorNames(authors: string | string[] | undefined): string[] {
  return [authors ?? []]
    .flat()
    .map(name =>
      String(name)
        .replace(/[[\]|#^]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean);
}

export function toLinkText(names: string[]): string {
  return names.map(name => `[[${name}]]`).join(', ');
}

// The content of the frontmatter at the top of a template. Blank lines and scripts may come before it.
export function findTemplateFrontmatter(template: string, scripts: [number, number][]): [number, number] | null {
  let top = 0;
  for (;;) {
    top += /^(?:[ \t]*\r?\n)*/.exec(template.slice(top))?.[0].length ?? 0;
    const script = top + (/^[ \t]*/.exec(template.slice(top))?.[0].length ?? 0);
    const ends = scripts.filter(([from, to]) => from === script && template.slice(0, to).endsWith('%>'));
    if (!ends.length) break;
    top = Math.max(...ends.map(([, to]) => to));
  }

  const opening = /^---[ \t]*\r?\n/.exec(template.slice(top));
  if (!opening || (top > 0 && template[top - 1] !== '\n')) return null;
  const start = top + opening[0].length;
  const closing = [...template.matchAll(/^---[ \t]*\r?$/gm)].find(
    ({ index = 0 }) => index >= start && !scripts.some(([from, to]) => index > from && index < to),
  );
  return closing ? [start, closing.index ?? 0] : null;
}

// Whether text that ends at an element start is inside a flow list, and not inside a string or a comment.
function isInFlowList(value: string): boolean {
  // Variables and whole strings are blanked, so that brackets in them do not count.
  const bare = value.replace(/{{[^{}]*}}/g, 'x').replace(/([[,{:][ \t]*)(?:"(?:\\.|[^"\\])*"|'(?:''|[^'])*')/g, '$1x');
  if (!bare.startsWith('[') || /[[,{:][ \t]*["']|[ \t]#/.test(bare)) return false;
  return bare.split('[').length > bare.split(']').length;
}

// The edits for one `{{authorLinks}}` at `start`-`end`, on a line of the template's frontmatter.
export function editFrontmatter(template: string, start: number, end: number, names: string[]): Edit[] {
  const lineStart = template.lastIndexOf('\n', start) + 1;
  const newline = template.indexOf('\n', end);
  const lineEnd = template[newline - 1] === '\r' ? newline - 1 : newline;
  const eol = template.slice(lineEnd, newline + 1);
  const before = template.slice(lineStart, start);
  const after = template.slice(end, lineEnd);

  const links = names.map(name => JSON.stringify(`[[${name}]]`).replace(/<%/g, '< %'));
  const edit = (from: number, to: number, text = ''): Edit => ({ from, to, text, untrusted: true });
  const quote = LINE_END_REGEX.exec(after)?.[1];

  const property = PROPERTY_REGEX.exec(before);
  if (property && quote === property[3]) {
    const [, dashes, key] = property;
    const colon = lineStart + dashes.length + key.length;
    // Trailing spaces go too.
    const valueEnd = after.includes('#') ? end + quote.length : lineEnd;
    const value = edit(colon, valueEnd, links.length ? '' : ' []');
    const indent = `${dashes.replace(/-/g, ' ')}  - `;
    const items = links.map(link => `${eol}${indent}${link}`).join('');
    // The list goes below the line, so that a comment stays next to the key.
    return [value, edit(lineEnd, lineEnd, items)];
  }

  const item = ITEM_REGEX.exec(before);
  if (item && quote === item[2]) {
    if (!links.length) return [edit(lineStart, newline + 1)];
    const [, dashes] = item;
    // In `- - item`, only the last dash starts a new item on the following lines.
    const next = dashes.replace(/-(?=[ \t]+-)/g, ' ');
    const [first, ...rest] = links;
    const items = rest.map(link => `${eol}${next}${link}`).join('');
    return [edit(start - quote.length, end + quote.length, first), edit(lineEnd, lineEnd, items)];
  }

  const opening = /([[,])[ \t]*(["']?)$/.exec(before);
  const closing = /^(["']?)[ \t]*(?:\]|(,[ \t]*))/.exec(after);
  const prefix = VALUE_PREFIX_REGEX.exec(before)?.[0].length ?? 0;
  if (opening && closing && opening[2] === closing[1] && isInFlowList(before.slice(prefix, opening.index + 1))) {
    const from = start - opening[2].length;
    const to = end + opening[2].length;
    if (links.length) return [edit(from, to, links.join(', '))];
    // Take one comma along, since YAML does not allow an empty element.
    if (closing[2]) return [edit(from, end + closing[0].length)];
    return [edit(opening[1] === ',' ? lineStart + opening.index : from, to)];
  }

  return [edit(start, end, toLinkText(names).replace(/<%/g, '< %'))];
}
