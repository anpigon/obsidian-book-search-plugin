# Review instructions

## What Important means here

Reserve Important for:

- book data from a provider running as code (template `<% %>` blocks, Templater) or writing outside the intended file
- losing or overwriting a user's note, properties, cover file or settings
- an API key that reaches a log, a notice, a note or a host other than its own provider
- a crash, or a feature that fails on mobile
- something the Obsidian Community directory review rejects

Naming, structure, wording and refactoring ideas are Nit at most.

## Cap the nits

Report at most five Nits per review. Give the rest as a count in the summary.

## Do not report

- The contents of `pnpm-lock.yaml`
- Failures that `.github/workflows/ci.yml` already shows on the pull request: Prettier format, `eslint .`, type errors (all part of `pnpm build`), `pnpm test`, and a lockfile that does not match `package.json`

CI has no Obsidian-specific lint rules, so report the directory review problems below even when CI is green.

## Always check

- **Untrusted book data.** Every provider value that reaches a template, inline script or file name must pass through `src/utils/escape_template_tags.ts` (`escapeTemplateTags`, `escapeScriptValue`, `joinPieces`). Look for a new insertion path that skips it, and for `<%` forming where an empty or joined value meets template text.
- **Keep line.** Updating a note replaces only the text above `%%==BOOK_SEARCH_KEEP==%%`. A note without the line keeps its body, and nothing below the line changes.
- **Frontmatter.** Adding properties must keep existing keys (quoted ones too), values, blank lines and line endings, and must not add a key twice.
- **Existing notes.** Creating, appending and inserting must not overwrite a note or an image that is already there, including when the path comes from a custom file name format.
- **Settings and keys.** A key typed while another is being saved must survive, and new settings need a default that keeps old `data.json` files working.
- **Providers.** Google Books, Kakao and Open Library answer with missing fields and rate limits. A request goes through `requestUrl`, and a failure says what happened instead of creating an empty note. A new host or new data sent must be stated in both READMEs.
- **Removed providers.** Dropping or replacing a provider must move users who had it selected to a working one and keep their other settings (see `src/utils/naver_shutdown.ts`).
- **Mobile.** `isDesktopOnly` is `false`: no Node or Electron APIs.
- **Directory review.** No `eslint-disable` or `@ts-ignore` to silence a finding, no `innerHTML` with provider data, and no API newer than `minAppVersion` in `manifest.json`. A raised `minAppVersion` needs its `versions.json` entry.

## Verification bar

Claims about behavior need a `file:line` citation from the source, not an inference from a name. Without one, do not mark the finding Important.
