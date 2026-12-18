# Perron

Mylder's design system: design tokens, their build, fonts, icons, the Mylder mark and guidelines, and the components and patterns built on them here, one at a time through the contract and the factory loop. The components extracted from the Mylder prototype are a reference for behaviour only.

The tokens follow the W3C Design Tokens Community Group's [Design Tokens specification 2025.10](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/), its first stable version. The build checks every token file against it.

- Layout: npm workspaces. `packages/perron` is `@mylder/perron` (tokens, styles, icons, logos, components, patterns and locales) and `packages/mcp` is `@mylder/perron-mcp`; the build in `scripts/`, Storybook and the docs stay at the root.
- Tokens: adding, changing, renaming or removing one, or a component needing a value, goes through the `design-tokens` skill.
- Designing or writing for any screen: read the brand in `docs/foundations/README.md` and the voice in `docs/content-design.md` first, then the foundation page for each choice (colour, type, space, icons).
- Library APIs (Base UI, MUI): ask the Perron MCP's `get_reference` first; it reads the docs of the versions pinned here, where hosted docs describe the latest release.
- Penpot: any design work, or a change to a design's read-back in `penpot/`, starts from `penpot/README.md`.
- Icons and logos: a new or changed file follows `docs/foundations/icons.md` or `logos.md` and joins its folder's manifest, `packages/perron/icons/icons.json` or `packages/perron/logos/logos.json`.
- Tables in `docs/foundations/` sit between `<!-- tokens -->`, `<!-- contrast -->` and `<!-- files -->` markers and are rebuilt by `npm run tokens`; edit the prose around them.
- A new page in `docs/`: give it an MDX file in `storybook/pages/` (a spec page's is titled `Specs/<Name>`) and, unless it is a spec page, add it to `PAGES` in `scripts/lib/pages.ts` and to `.storybook/preview.ts`'s sort order; a test checks all three.
- Building or changing a component or pattern: start from the contract, `docs/components/README.md`, and its spec template, `docs/components/TEMPLATE.md`. A new one goes through the loop with `/factory <Name>`.
- Writing or changing React code: follow the `vercel-react-best-practices` skill. Its Next.js, server and data-fetching rules don't apply to a component library, and where it differs from the contract, such as on barrel files, the contract wins.
- Components and patterns: each is an entry in `packages/perron/components.json`; after changing one, run `npm run registry`, which rewrites the barrels, the package exports, and the spec pages and sort order between `// registry:` markers.
- Skills and this file: write them with the `writing-for-agents` skill.
- A change to what `@mylder/perron` or `@mylder/perron-mcp` ships to consumers (code, tokens, styles, icons, logos, dependencies) adds a changeset (`npx changeset`), which the release workflow turns into a version and a changelog line. A docs- or stories-only change takes none, even though it regenerates `data/docs.json`: the pages ride along with the next release.
- Work is done when `npm run check` passes.
