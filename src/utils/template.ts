import { Book } from '@models/book.model';
import { Piece, joinPieces } from '@utils/escape_template_tags';
import { App, normalizePath, Notice, TFile } from 'obsidian';

export async function getTemplateContents(app: App, templatePath: string | undefined): Promise<string> {
  const { metadataCache, vault } = app;
  const normalizedTemplatePath = normalizePath(templatePath ?? '');
  if (templatePath === '/') {
    return Promise.resolve('');
  }

  try {
    const templateFile = metadataCache.getFirstLinkpathDest(normalizedTemplatePath, '');
    return templateFile ? vault.cachedRead(templateFile) : '';
  } catch (err) {
    console.error(`Failed to read the daily note template '${normalizedTemplatePath}'`, err);
    new Notice('Failed to read the daily note template');
    return '';
  }
}

export function applyTemplateTransformations(rawTemplateContents: string): string {
  return rawTemplateContents.replace(
    /{{\s*(date|time)\s*(([+-]\d+)([yqmwdhs]))?\s*(:.+?)?}}/gi,
    (_, _timeOrDate, calc, timeDelta, unit, momentFormat) => {
      const now = window.moment();
      const currentDate = window
        .moment()
        .clone()
        .set({
          hour: now.get('hour'),
          minute: now.get('minute'),
          second: now.get('second'),
        });
      if (calc) {
        currentDate.add(parseInt(timeDelta, 10), unit);
      }

      if (momentFormat) {
        return currentDate.format(momentFormat.substring(1).trim());
      }
      return currentDate.format('YYYY-MM-DD');
    },
  );
}

export function executeInlineScriptsTemplates(book: Book, text: string) {
  const commandRegex = /<%(?:=)(.+?)%>/g;
  const ctor = getFunctionConstructor();
  const matchedList = [...text.matchAll(commandRegex)];
  const pieces: Piece[] = [];
  let end = 0;
  for (const match of matchedList) {
    const [matched, script] = match;
    const start = match.index ?? 0;
    pieces.push({ text: text.slice(end, start) });
    end = start + matched.length;
    try {
      const outputs = new ctor(
        [
          'const [book] = arguments',
          `const output = ${script}`,
          'if(typeof output === "string") return output',
          'return JSON.stringify(output)',
        ].join(';'),
      )(book);
      // The output can carry book data, and Templater reads the note afterwards.
      pieces.push({ text: String(outputs).replace(/<%/g, '< %'), untrusted: true });
    } catch (err) {
      console.warn(err);
      pieces.push({ text: matched });
    }
  }
  pieces.push({ text: text.slice(end) });
  return joinPieces(pieces);
}

export function getFunctionConstructor(): typeof Function {
  try {
    return new Function('return (function(){}).constructor')();
  } catch (err) {
    console.warn(err);
    if (err instanceof SyntaxError) {
      throw new Error('Bad template syntax', { cause: err });
    } else {
      throw err;
    }
  }
}

interface TemplaterSettings {
  trigger_on_file_creation?: boolean;
}

interface TemplaterEngine {
  overwrite_file_commands: (file: TFile) => unknown;
  create_running_config: (templateFile: TFile | undefined, targetFile: TFile, mode: number) => unknown;
  parse_template: (config: unknown, content: string) => string | Promise<string>;
}

interface TemplaterPlugin {
  settings: TemplaterSettings;
  templater: TemplaterEngine;
}

function getTemplaterPlugin(app: App): TemplaterPlugin | undefined {
  return (app as unknown as { plugins?: { plugins?: Record<string, unknown> } }).plugins?.plugins?.[
    'templater-obsidian'
  ] as TemplaterPlugin | undefined;
}

export async function useTemplaterPluginInFile(app: App, file: TFile) {
  const templater = getTemplaterPlugin(app);
  if (templater && !templater.settings.trigger_on_file_creation) {
    await templater.templater.overwrite_file_commands(file);
  }
}

// Runs the Templater commands in `content` alone. `useTemplaterPluginInFile` rewrites a whole file, which would
// also run commands in the text a note already has. Returns `content` as is when Templater is not installed.
export async function parseWithTemplater(
  app: App,
  templatePath: string,
  targetFile: TFile,
  content: string,
): Promise<string> {
  const templater = getTemplaterPlugin(app)?.templater;
  if (typeof templater?.parse_template !== 'function' || typeof templater?.create_running_config !== 'function') {
    return content;
  }
  const templateFile = app.metadataCache.getFirstLinkpathDest(normalizePath(templatePath), '') ?? undefined;
  const APPEND_ACTIVE_FILE = 1; // Templater's RunMode.AppendActiveFile
  const config = templater.create_running_config(templateFile, targetFile, APPEND_ACTIVE_FILE);
  return templater.parse_template(config, content);
}
