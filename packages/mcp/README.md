# @mylder/perron-mcp

The Perron MCP server. It answers an agent's questions about Perron's tokens, its docs, its components and patterns, and the API of the Base UI and MUI versions a project installs, so the agent reads exact, small answers instead of the sources.

```sh
npx @mylder/perron-mcp
```

It runs over stdio. In a project's `.mcp.json`:

```json
{ "mcpServers": { "perron": { "command": "npx", "args": ["-y", "@mylder/perron-mcp"] } } }
```

The tokens, docs and components come from the data that `@mylder/perron` ships in `data/`, so they match the installed Perron. The references come from the docs bundled inside `@base-ui/react` and `@mui/material` in the project's `node_modules`.

## Instructions

The server sends instructions when a client connects: what Perron is, which tool answers which question, never to invent a token, prop or component, and to pass `dir`. With tool search, as in Claude Code, they and the tool names are all an agent reads before it picks a tool, so they lead with the words it would search for. They are `INSTRUCTIONS` in `src/server.ts`, and a test holds them under the 4,096 characters Claude Code keeps and to the tools the server has.

## Tools

Each tool takes `dir`, the project folder to read from as an absolute path, such as a git worktree an agent works in while the server runs from another checkout; the server's own project is the default. The data is read again when it changes, so a token rebuilt mid-session shows.

`list_tokens`, `list_components` and `get_component` also send their answer as `structuredContent`, to the `outputSchema` each lists (`src/schemas.ts`), for a client that reads data rather than text. Their text is compact JSON.

### `list_tokens`

Every token's name, type, CSS custom property, value in each theme, the token it aliases, its reduced-motion value and what it is for, one JSON line each. `query` keeps the tokens whose name or description holds all its words (`surface warning`); `type` keeps one DTCG type (`color`); with neither it lists the names only. A query no token holds every word of answers with the tokens that hold at least two of its rarer words, marked partial and with a pointer to `search_docs`; one that matches nothing says to search the docs. It answers 50 at a time, `limit` and `offset` page, and a last line with `nextOffset` says there are more. A `limit` above 300 answers 300.

### `search_docs`

The sections of the foundation pages, content design, the glossary, the component contract and the component and pattern specs that best match `query`, best first. `limit` sets how many, 3 by default. A section matching more of the query's words comes first; among those, BM25 ranks them, so a short section about the words beats a long table that repeats them, and a word in a heading or the words as a phrase count for more. Words match whole, `settings` as `setting`.

Each hit is at most 4,000 characters and the answer at most about 12,000, so it fits an agent's context: a long section comes in parts, and a match that doesn't fit is named at the end. Each hit ends with its `section` id, its page and heading, such as `motion.md#reduced-motion` for Motion's Reduced motion; `section` reads that section instead of searching, and `offset` reads on from where a cut hit stopped.

### `list_components`

Every component and pattern, one JSON line each: its name, layer, category, status, the entry that replaces it when it is deprecated, and what it is in one sentence. `query` keeps the entries that hold any of its words (`turn a setting on or off`), ranked by how well they match: a word few entries hold counts for more than a common one, and a word of the name breaks a tie; `layer` keeps `component` or `pattern`, and `category` one category (`Inputs`). A query answers with the best 10 and no query with every entry; `limit` and `offset` page, and a last line with `nextOffset` says there are more.

### `get_component`

One component or pattern by `name` (`Button`, or `link-button`), as JSON: its summary and import line; when to use it, and the entries to use instead, each with when; its props, each with its type, default, description and `@deprecated` text; its rules, the rows of its spec's Do and don't, each with an id (`DD-2`), a level (`must`, never broken, or `should`, broken only with a reason) and what checks it (`types`, the compiler, or `review`, which nothing catches, so check those yourself); the mistakes agents have made with it; its docs page; and its `parts`, the other components declared with it and used inside it, such as SegmentedControl's `Segment`, each with its import line. A part, or another export of `@mylder/perron` such as `PerronProvider`, answers too, from the installed package's type declarations: what it is, its import line, the entry it is part of (`partOf`), what its props type extends and its props. `format: concise` answers with what using an entry already chosen needs, about half the size: its status, import line, props without descriptions, `must` rules, the mistakes and the docs page. An unknown name answers with the nearest names.

### `audit_code`

One file's code against Perron's rules, for an agent to check its work before it hands it over. `code` is the code itself, at most 200,000 characters, and `language` says how to read it: `css`, or `tsx`, `jsx`, `ts` or `js`.

- CSS goes through the stylelint config the project's `@mylder/perron` ships (`@mylder/perron/stylelint`), the token rules of Perron's own CSS gate: a raw colour, length, duration or font where a `--perron-*` token belongs, a fallback inside `var()`, a token that doesn't exist. A length in the viewport's units, such as a screen's `100dvh`, has no token to read: it comes back as a warning that says to keep it behind a disable comment with its reason. Only that config is read, never the project's own, so no code of the project runs.
- A script is read for the Perron components and patterns it imports by name from `@mylder/perron`, `@mylder/perron/patterns` or an entry's own path. A deprecated one is a finding, with the entry that replaces it. The rules of each entry that its spec marks `review`, which no compiler or test catches, come back as a checklist with ids such as `Button/DD-4`, `must` first, to read the code against. A namespace import (`import * as`) hides the entries, and the answer says so.
- Its JSX is parsed, never run. An element of a Perron component, or of a part such as `Segment`, that lacks a prop its props type requires is a finding, and so is a deprecated prop; a prop it doesn't list, besides `key`, `ref`, `id`, `aria-*`, `data-*` and event handlers, is a warning, since a prop inherited from Base UI may not be listed. An inline `style={{ … }}` goes through the same stylelint config, and a number on a length property, which React writes in pixels, is a raw length.

Each finding has its rule, severity, message, line and column. The answer is also `structuredContent`: `entries`, `findings`, `checklist` and `notes`. Base UI or MUI used where a Perron entry exists, and what a component's props say beyond whether they are given, are not checked yet.

### `get_reference`

The API reference of a component, from the installed package's own docs: `library` is `base-ui` or `mui`, `component` is a name such as `Select` or `TextField`, and `part` (or `Select.Positioner`) narrows it to one part. Base UI gives the page's API reference section; MUI gives its API pages, such as `Select API`. Use it before the hosted docs, which describe the latest release rather than the installed one.
