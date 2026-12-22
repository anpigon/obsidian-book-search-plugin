import { ensureFolderExists } from '@utils/folder';
import type { App, TFile } from 'obsidian';

export const DEFAULT_APPEND_TEMPLATE = '- [[{{noteName}}]]';

// Adds `block` on a new line at the end of `text`. Nothing that is already there changes.
export function appendBlock(text: string, block: string): string {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const separator = text && !text.endsWith('\n') ? eol : '';
  return `${text}${separator}${block}${eol}`;
}

// File systems that ignore letter case refuse to create "books" next to "Books", so match that way too.
function findNote(app: App, path: string): TFile | undefined {
  const lowerCased = path.toLowerCase();
  const exact = app.vault.getAbstractFileByPath(path);
  // A folder can have the name too, next to a note that differs only in letter case.
  if (exact && !('children' in exact)) return exact as TFile;
  return app.vault.getMarkdownFiles().find(file => file.path.toLowerCase() === lowerCased);
}

// Returns the note at `path`, creating it (and its folders) with `content` when it does not exist.
async function findOrCreateNote(app: App, path: string, content: string) {
  const existing = findNote(app, path);
  if (existing) return { file: existing, created: false };

  const separator = path.lastIndexOf('/');
  const directory = await ensureFolderExists(app, path.slice(0, Math.max(separator, 0)));
  const name = path.slice(separator + 1);
  try {
    return { file: await app.vault.create(directory ? `${directory}/${name}` : name, content), created: true };
  } catch (error) {
    // Sync or another plugin may have created it in the meantime.
    const file = findNote(app, path);
    if (!file) throw error;
    return { file, created: false };
  }
}

export async function getOrCreateNote(app: App, path: string): Promise<TFile> {
  return (await findOrCreateNote(app, path, '')).file;
}

// `target` is a path, or the note itself when it may have been renamed since it was looked up.
export async function appendToNote(app: App, target: string | TFile, block: string): Promise<TFile> {
  const { file, created } =
    typeof target === 'string'
      ? await findOrCreateNote(app, target, appendBlock('', block))
      : { file: target, created: false };
  if (created) return file;

  // `process` reads and writes in one step, so a change made during the search is not lost.
  if (typeof app.vault.process === 'function') {
    await app.vault.process(file, text => appendBlock(text, block));
  } else {
    // Obsidian older than 1.1.0. Only the new text is written, so a change made in between is kept.
    const text = await app.vault.read(file);
    await app.vault.append(file, appendBlock(text, block).slice(text.length));
  }
  return file;
}
