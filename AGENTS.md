# AGENTS.md

## Feature testing (required)

Every time a feature is added to the plugin, install it in an empty Obsidian vault and test the feature yourself. Do not report the work as done on the basis of unit tests (`pnpm test`) or a successful build alone.

- Build: `pnpm build` (includes lint). The output is `main.js`, `manifest.json`, and `styles.css`.
- Test vault: create a new empty folder as a vault, copy the three files above into `<vault>/.obsidian/plugins/obsidian-book-search-plugin/`, then enable Book Search under Community plugins. Never install into the user's real vault.
- Use the Obsidian app (`/Applications/Obsidian.app`) and the `obsidian` CLI (plugin reload, error checks, screenshots) to actually exercise the new feature, and report the behavior you checked and the results.
- Put the test vault in a visible folder, such as one directly under the home folder. The macOS folder picker hides `/tmp`, so a vault there cannot be selected.
- A new vault starts in restricted mode and does not load community plugins. Turn it off for the test vault only: `obsidian vault=<test vault name> plugins:restrict off`. Pass `vault=<test vault name>` on every `obsidian` command so that it never runs in the user's vault.
- Only one agent at a time may drive the Obsidian app. When several agents work in parallel, run the app tests one after another.
- When done, close the test vault window, remove the vault from Obsidian's vault list, delete its folder, and check that only the user's own vaults remain in the list.

## GitHub account (required for maintainer agents)

Post everything on this repository (pull requests, reviews, comments, issues, merges) as `anpigon`. The active `gh` account on the maintainer's machine can be a different one, so a plain `gh` call may post under the wrong name.

- Set the token for each command: `GH_TOKEN=$(gh auth token --user anpigon) gh pr create ...`. Do not run `gh auth switch`, because it changes the account for every other session.
- After posting, check that the author is `anpigon`.
- If `anpigon` is not logged in to `gh`, stop and ask the maintainer instead of posting from another account.
