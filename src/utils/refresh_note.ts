import {
  applyInsertions,
  createMetadataInsertions,
  findBodyStart,
  getPropertyKeys,
  hasFrontmatterBlock,
  splitFrontmatter,
} from '@utils/frontmatter';

export const KEEP_LINE = '%%==BOOK_SEARCH_KEEP==%%';

// Only a line of its own counts, so that the marker can be mentioned in a sentence.
const KEEP_LINE_REGEX = /^[ \t]*%%==BOOK_SEARCH_KEEP==%%[ \t]*\r?$/m;

export interface RefreshResult {
  text: string;
  bodyUpdated: boolean;
  addedProperties: number;
}

// The offset of the keep line in a note or rendered template, or -1. The frontmatter is not searched.
function findKeepLine(text: string): number {
  const bodyStart = findBodyStart(text);
  const match = KEEP_LINE_REGEX.exec(text.slice(bodyStart));
  return match ? bodyStart + match.index : -1;
}

export function hasKeepLine(text: string): boolean {
  return findKeepLine(text) !== -1;
}

// Takes a text whose frontmatter is already split off. A `---` in it is a horizontal rule, not another block.
function aboveKeepLine(body: string): string {
  const match = KEEP_LINE_REGEX.exec(body);
  return match ? body.slice(0, match.index) : body;
}

// The part of a rendered template that an update can use. It is picked before Templater runs, so that scripts in
// the rest of the template have no effect.
export function selectTemplatePart(rendered: string, noteHasKeepLine: boolean): string {
  const { block, body } = splitFrontmatter(rendered);
  if (noteHasKeepLine) return block + aboveKeepLine(body);
  if (block) return block;
  // A script or text above the frontmatter hides it until Templater has run.
  const above = aboveKeepLine(rendered);
  return above.includes('<%') && hasFrontmatterBlock(above) ? above : '';
}

const withFinalNewline = (text: string) => (text.endsWith('\n') ? text : `${text}\n`);

// Adds the properties the note lacks, and replaces the text above its keep line. Everything from the keep line on,
// and every existing property, stays as it is.
export function refreshNote(noteText: string, rendered: string): RefreshResult {
  // A byte order mark would hide the frontmatter, which would then be replaced as text.
  if (noteText.startsWith('\uFEFF')) {
    const result = refreshNote(noteText.slice(1), rendered);
    return { ...result, text: `\uFEFF${result.text}` };
  }

  const eol = noteText.includes('\r\n') ? '\r\n' : '\n';
  const toNoteEol = (text: string) => text.replace(/\r?\n/g, eol);
  const { block, body } = splitFrontmatter(rendered);

  let text = noteText;
  if (getPropertyKeys(block).length) {
    const insertions = createMetadataInsertions(noteText, withFinalNewline(block));
    text = applyInsertions(
      noteText,
      insertions.map(insertion => ({ ...insertion, text: toNoteEol(insertion.text) })),
    );
  }
  const addedProperties = getPropertyKeys(text).length - getPropertyKeys(noteText).length;

  const keep = findKeepLine(text);
  const above = aboveKeepLine(body);
  if (keep === -1 || !above.trim()) return { text, bodyUpdated: false, addedProperties };

  const updated = text.slice(0, findBodyStart(text)) + toNoteEol(withFinalNewline(above)) + text.slice(keep);
  return { text: updated, bodyUpdated: updated !== text, addedProperties };
}

export function describeRefresh(
  { bodyUpdated, addedProperties }: RefreshResult,
  noteHasKeepLine: boolean,
  keepLineAdded = false,
): string {
  const properties = `${addedProperties} ${addedProperties === 1 ? 'property' : 'properties'}`;
  if (bodyUpdated) {
    return addedProperties ? `Updated the text and added ${properties}.` : 'Updated the text.';
  }
  const summary = addedProperties ? `Added ${properties}.` : 'Nothing new to add.';
  // The text for the note was chosen before the line was there.
  if (keepLineAdded) {
    const reason = 'The text was not changed because the keep line was added during the update, so run it again.';
    return addedProperties ? `${summary} ${reason}` : reason;
  }
  return noteHasKeepLine ? summary : `${summary} The text was not changed: the note has no ${KEEP_LINE} line.`;
}
