# Contributing to Taxonomy Note-Taker for Obsidian

Thank you for your interest in contributing to **Taxonomy Note-Taker for Obsidian**!

## Reporting Issues

- Open a GitHub issue with your Obsidian version, theme, OS/platform (Desktop or Mobile), plugin version, and steps to reproduce.
- Include a short Markdown snippet if reporting a formatting, palette, Digest, or card-rendering edge case.

## Local Development

The build uses **pure Node.js built-ins** (`esbuild.config.mjs` bundles cleanly without external runtime dependencies, `isDesktopOnly: false`):

```bash
git clone https://github.com/Asstrole/obsidian-taxonomy-notetaker.git
cd obsidian-taxonomy-notetaker
npm run build
npm test
```

## Coding & Obsidian Plugin Guidelines

- Keep `isDesktopOnly: false` (Desktop & Mobile safe — no Node `fs`, `child_process`, or native binaries).
- Use Obsidian APIs (`requestUrl`, `vault.create`/`modify`, `workspace.getMostRecentLeaf()`) rather than deprecated `activeLeaf` or raw `innerHTML`.
- Avoid `!important` and `text-decoration` rules in `styles.css` to keep Obsidian theme compatibility clean.
- Maintain palette JSON and Markdown Codebook (`tnt-palette-v1`) compatibility with [Taxonomy Note-Taker for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker).
- Ensure `npm run build` and `npm test` pass cleanly before opening a pull request.

## Pull Requests

1. Fork the repository and create a focused branch from `main`.
2. Add or update unit tests in `test/notetaker.test.js` for any new helper or settings logic.
3. Submit a pull request describing the motivation, user-facing changes, and verification performed.
