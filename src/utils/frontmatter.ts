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
const KEY_REGEX = /^([^\s#:-][^:]*?|-[^\s:][^:]*?):(?:\s|$)/;

function findFrontmatter(text: string): FrontmatterRange | null {
  const match = FRONTMATTER_REGEX.exec(text);
  if (!match || match.index !== 0) return null;
  const contentStart = match[1].length;
  return { contentStart, contentEnd: contentStart + match[2].length, bodyStart: match[0].length };
}

// Splits frontmatter text into `key -> lines` entries. Continuation lines (indented values,
// list items, ...) stay with the key they follow.
function parseTopLevelEntries(frontmatter: string): Map<string, string[]> {
  const entries = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const line of frontmatter.split(/\r?\n/)) {
    const key = KEY_REGEX.exec(line)?.[1].trim();
    if (key !== undefined) {
      current = [line];
      if (!entries.has(key)) entries.set(key, current);
    } else if (current && line.trim() !== '') {
      current.push(line);
    }
  }
  return entries;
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
    const existingKeys = parseTopLevelEntries(noteText.slice(noteFrontmatter.contentStart, noteFrontmatter.contentEnd));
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

export function applyInsertions(text: string, insertions: TextInsertion[]): string {
  return [...insertions]
    .sort((a, b) => b.offset - a.offset)
    .reduce((result, { offset, text: inserted }) => result.slice(0, offset) + inserted + result.slice(offset), text);
}
