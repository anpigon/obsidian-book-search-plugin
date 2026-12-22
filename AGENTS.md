# AGENTS.md

## Feature testing (required)

Every time a feature is added to the plugin, install it in an empty Obsidian vault and test the feature yourself. Do not report the work as done on the basis of unit tests (`pnpm test`) or a successful build alone.

- Build: `pnpm build` (includes lint). The output is `main.js`, `manifest.json`, and `styles.css`.
- Never touch the user's Obsidian: not the running app, its windows, or the user's vaults. Test only in a separate Obsidian instance with its own data folder and a throwaway vault.
- Do not use the `obsidian` CLI for these tests. It talks to the user's running app.
- Test vault: in a new temporary folder `<tmp>`, create `<tmp>/vault` and copy the three files above into `<tmp>/vault/.obsidian/plugins/obsidian-book-search-plugin/`. Write `["obsidian-book-search-plugin"]` to `<tmp>/vault/.obsidian/community-plugins.json`.
- Data folder: write `{"vaults":{"0123456789abcdef":{"path":"<real path of tmp>/vault","ts":1,"open":true}}}` to `<tmp>/data/obsidian.json`, so that the instance opens the test vault without the folder picker.
- Start it: `open -n -g -a Obsidian --args --user-data-dir=<tmp>/data --remote-debugging-port=<free port>`. Accept the dialog that asks whether to trust the vault's author, which turns the plugin on.
- Drive it through the debugging port (Chrome DevTools Protocol). Actually exercise the new feature, check the console for errors, take screenshots, and report the behavior you checked and the results.
- When done, stop only the process that was started with `--user-data-dir=<tmp>/data`, then delete `<tmp>`.

## GitHub account (required for maintainer agents)

Post everything on this repository (pull requests, reviews, comments, issues, merges) as `anpigon`. The active `gh` account on the maintainer's machine can be a different one, so a plain `gh` call may post under the wrong name.

- Look up the token first and post only when that worked: `T=$(gh auth token --user anpigon) && [ -n "$T" ] && GH_TOKEN="$T" gh pr create ...`. With an empty `GH_TOKEN`, `gh` falls back to the active account.
- Do not run `gh auth switch`, because it changes the account for every other session. Never print the token.
- After posting, check that the author is `anpigon`.
- If the lookup fails, stop and ask the maintainer instead of posting from another account.
