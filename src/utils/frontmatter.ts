export interface TextInsertion {
  offset: number;
  text: string;
}

interface FrontmatterRange {
  contentStart: number;
  contentEnd: number; // offset of the closing `---` line
  bodyStart: number; // offset right after the closing `---` line
}

const FRONTMATTER_REGEX = /^(---[ \t]*\r?\n)([\s\S]*?)(^---[ \t]*(?:\r?\n|$))/m;
// A quoted key can contain a colon.
const KEY_REGEX = /^("(?:\\.|[^"\\])*"|'(?:''|[^'])*'|[^\s#:-][^:]*?|-[^\s:][^:]*?)[ \t]*:(?:\s|$)/;

function findFrontmatter(text: string): FrontmatterRange | null {
  const match = FRONTMATTER_REGEX.exec(text);
  if (!match || match.index !== 0) return null;
  const contentStart = match[1].length;
  return { contentStart, contentEnd: contentStart + match[2].length, bodyStart: match[0].length };
}

// Splits frontmatter text into `key -> lines` entries. Continuation lines (indented values,
// list items, blank lines inside a value, ...) stay with the key they follow. Keys are without their quotes.
function parseTopLevelEntries(frontmatter: string): Map<string, string[]> {
  const entries = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const line of frontmatter.split(/\r?\n/)) {
    const key = KEY_REGEX.exec(line)?.[1]
      .trim()
      .replace(/^(["'])(.*)\1$/, '$2');
    if (key !== undefined) {
      current = [line];
      if (!entries.has(key)) entries.set(key, current);
    } else {
      current?.push(line);
    }
  }
  // Blank lines after the last line of a value are not part of it.
  for (const lines of entries.values()) {
    while (!lines[lines.length - 1].trim()) lines.pop();
  }
  return entries;
}

// The names of the top-level properties of a note or rendered template.
export function getPropertyKeys(text: string): string[] {
  const range = findFrontmatter(text);
  return range ? [...parseTopLevelEntries(text.slice(range.contentStart, range.contentEnd)).keys()] : [];
}

// Where the body starts: right after the frontmatter, or 0 without one.
export function findBodyStart(text: string): number {
  return findFrontmatter(text)?.bodyStart ?? 0;
}

// Splits a rendered template. Unlike `stripFrontmatter`, the body keeps its blank lines.
export function splitFrontmatter(renderedContents: string): { block: string; body: string } {
  // Blank lines before the opening `---` would hide the frontmatter.
  const rendered = renderedContents.replace(/^(?:[ \t]*\r?\n)+/, '');
  const bodyStart = findBodyStart(rendered);
  if (!bodyStart) return { block: '', body: renderedContents };
  return { block: rendered.slice(0, bodyStart), body: rendered.slice(bodyStart) };
}

// Whether there is a frontmatter block anywhere, also below a script or other text.
export function hasFrontmatterBlock(text: string): boolean {
  return FRONTMATTER_REGEX.test(text);
}

/**
 * Works out how to add rendered book metadata (`---\nfrontmatter\n---\nbody`) to an existing note.
 *
 * - If the note has no frontmatter, the rendered text is inserted at the top (previous behavior).
 * - If the note already has frontmatter, the new properties are added inside it instead of creating a second
 *   frontmatter block. Properties that already exist in the note are kept as they are. The rendered body, if any,
 *   is inserted right after the frontmatter.
 */
export function createMetadataInsertions(noteText: string, renderedContents: string): TextInsertion[] {
  const noteFrontmatter = findFrontmatter(noteText);
  if (!noteFrontmatter) {
    const needsNewline = noteText.length > 0 && !/\r?\n$/.test(renderedContents);
    return [{ offset: 0, text: needsNewline ? `${renderedContents}\n` : renderedContents }];
  }

  const renderedFrontmatter = findFrontmatter(renderedContents);
  const renderedBody = renderedContents.slice(renderedFrontmatter?.bodyStart ?? 0);
  const insertions: TextInsertion[] = [];

  if (renderedFrontmatter) {
    const existingKeys = new Set(getPropertyKeys(noteText));
    const newEntries = [
      ...parseTopLevelEntries(renderedContents.slice(renderedFrontmatter.contentStart, renderedFrontmatter.contentEnd)),
    ]
      .filter(([key]) => !existingKeys.has(key))
      .map(([, lines]) => lines.join('\n'));
    if (newEntries.length > 0) {
      insertions.push({ offset: noteFrontmatter.contentEnd, text: `${newEntries.join('\n')}\n` });
    }
  }

  if (renderedBody.trim() !== '') {
    const text = /\r?\n$/.test(renderedBody) ? renderedBody : `${renderedBody}\n`;
    insertions.push({ offset: noteFrontmatter.bodyStart, text });
  }

  return insertions;
}

// Drops the frontmatter at the top of a rendered template, and the blank lines around it.
export function stripFrontmatter(renderedContents: string): string {
  // Blank lines before the opening `---` would hide the frontmatter (e.g. left behind by a Templater script).
  const rendered = renderedContents.replace(/^(?:[ \t]*\r?\n)+/, '');
  const frontmatter = findFrontmatter(rendered);
  return frontmatter ? rendered.slice(frontmatter.bodyStart).replace(/^(?:[ \t]*\r?\n)+/, '') : renderedContents;
}

/**
 * Works out the edit that inserts `body` (a template without its frontmatter) at the selection `from`-`to` of a note.
 *
 * The edit never touches the note's own frontmatter: a selection inside it is moved to the start of the note body.
 * Returns null when there is nothing to insert.
 */
export function createCursorInsertion(noteText: string, body: string, from: number, to: number) {
  if (body.trim() === '') return null;

  const bodyStart = findFrontmatter(noteText)?.bodyStart ?? 0;
  const start = Math.max(from, bodyStart);
  // A note that ends right at the closing `---` needs a line break first.
  const needsNewline = start > 0 && start === bodyStart && noteText[bodyStart - 1] !== '\n';
  const end = Math.max(to, bodyStart);
  // Rendered templates are trimmed, so a moved insertion needs a line break to stay off the note's next line.
  const needsLineEnd = from < bodyStart && !body.endsWith('\n') && !/^(\r?\n|$)/.test(noteText.slice(end));
  return { from: start, to: end, text: `${needsNewline ? '\n' : ''}${body}${needsLineEnd ? '\n' : ''}` };
}

export function applyInsertions(text: string, insertions: TextInsertion[]): string {
  return [...insertions]
    .sort((a, b) => b.offset - a.offset)
    .reduce((result, { offset, text: inserted }) => result.slice(0, offset) + inserted + result.slice(offset), text);
}
