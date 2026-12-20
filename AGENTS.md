# AGENTS.md

## Feature testing (required)

Every time a feature is added to the plugin, install it in an empty Obsidian vault and test the feature yourself. Do not report the work as done on the basis of unit tests (`pnpm test`) or a successful build alone.

- Build: `pnpm build` (includes lint). The output is `main.js`, `manifest.json`, and `styles.css`.
- Test vault: create a new empty folder as a vault, copy the three files above into `<vault>/.obsidian/plugins/obsidian-book-search-plugin/`, then enable Book Search under Community plugins. Never install into the user's real vault.
- Use the Obsidian app (`/Applications/Obsidian.app`) and the `obsidian` CLI (plugin reload, error checks, screenshots) to actually exercise the new feature, and report the behavior you checked and the results.
