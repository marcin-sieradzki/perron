# @mylder/perron-mcp

## 0.4.1

### Patch Changes

- Updated dependencies [53792a6]
  - @mylder/perron@0.13.0

## 0.4.0

### Minor Changes

- f6d61f8: A new tool, `audit_code`, checks one file's code against Perron's rules. CSS goes through the stylelint config `@mylder/perron` ships, so raw colours, lengths, durations and fonts come back as findings with their lines. TSX and JSX are read for the Perron components and patterns they import: a deprecated one is a finding, with what replaces it, and each entry's `review` rules come back as a checklist with ids such as `Button/DD-4`. The server now depends on `stylelint`.
- 125fdf7: Shorter answers, and data beside them. `list_tokens`, `list_components` and `get_component` send `structuredContent` to an `outputSchema`, and `get_component` answers in compact JSON. `get_component` takes `format: concise` for an entry already chosen: status, import, props without descriptions, `must` rules, the mistakes and the docs page, about half the size. `list_tokens` answers 50 at a time and `list_components` 10 for a query, both with `limit` and `offset` and a last line naming `nextOffset` when there are more. A token query that no token holds whole answers with the tokens that hold at least two of its rarer words, marked partial, and points to `search_docs`.
- 22c1ae8: The server sends instructions when a client connects: what Perron is, which tool answers which question, never to invent a token, prop or component, and to pass `dir` so the answers match the project's installed Perron. With tool search, as in Claude Code, they are what an agent reads before it picks a tool.
- 86e52a5: `search_docs` finds the section about a query before the long specs that mention it, and its answers fit an agent's context. It ranks with BM25 and whole words, reads a long section in parts of at most 4,000 characters, keeps an answer to about 12,000, and names the matches it leaves out. Each hit ends with its section id, and the new `section` and `offset` inputs read a section, or the rest of a cut one, by that id. "focus ring" now answers with Semantic spacing's Focus ring section in about 3,000 characters, where it gave 109,000 characters of Menu's tables.
- c864075: get_component answers for the parts an entry is used with, such as Segment, and for other exports such as PerronProvider, and lists an entry's parts. audit_code reads JSX for missing, deprecated and unknown props and raw values in inline styles, and says to keep a viewport length behind a disable comment instead of pointing at a token that doesn't exist. A `limit` past the maximum is capped rather than refused.

### Patch Changes

- Updated dependencies [a82d5ce]
  - @mylder/perron@0.12.0

## 0.3.0

### Minor Changes

- 374143d: Two tools for components and patterns. `list_components` lists them one JSON line each, with what each is in one sentence, filtered by words, layer and category. `get_component` gives one whole: its import line, when to use it and which entries to use instead, its props with their types, defaults, descriptions and deprecations, its rules with their ids, levels and what checks them, the mistakes agents have made with it, and its docs page; an unknown name answers with the nearest names. Both read the project's own `@mylder/perron` first.

### Patch Changes

- Updated dependencies [f8b0798]
- Updated dependencies [f0b2f5f]
- Updated dependencies [f8a1726]
- Updated dependencies [e1b8d08]
- Updated dependencies [ae5ba51]
- Updated dependencies [374143d]
- Updated dependencies [ed285cd]
- Updated dependencies [a149a22]
- Updated dependencies [68fa9df]
- Updated dependencies [cad0ee1]
- Updated dependencies [e36c9c8]
- Updated dependencies [c1e30b4]
- Updated dependencies [f8b0798]
- Updated dependencies [e4f4bc7]
- Updated dependencies [20d6e05]
- Updated dependencies [b6482c4]
- Updated dependencies [ec650f3]
  - @mylder/perron@0.11.0

## 0.2.7

### Patch Changes

- Updated dependencies [7a98dcb]
- Updated dependencies [d412c06]
- Updated dependencies [aa76ce3]
- Updated dependencies [7c50630]
  - @mylder/perron@0.10.0

## 0.2.6

### Patch Changes

- Updated dependencies [f783b41]
  - @mylder/perron@0.9.0

## 0.2.5

### Patch Changes

- Updated dependencies [8e8336b]
  - @mylder/perron@0.8.0

## 0.2.4

### Patch Changes

- Updated dependencies [52f84e1]
  - @mylder/perron@0.7.0

## 0.2.3

### Patch Changes

- Updated dependencies [7d84b46]
- Updated dependencies [9873522]
- Updated dependencies [7d84b46]
- Updated dependencies [9873522]
  - @mylder/perron@0.6.0

## 0.2.2

### Patch Changes

- Updated dependencies [22f5566]
- Updated dependencies [22f5566]
- Updated dependencies [dfc0d48]
  - @mylder/perron@0.5.0

## 0.2.1

### Patch Changes

- Updated dependencies [3f4aa6a]
- Updated dependencies [87aa012]
- Updated dependencies [ae634c5]
- Updated dependencies [1767b0e]
- Updated dependencies [ccceaf6]
- Updated dependencies [adb74b8]
- Updated dependencies [52a3b9f]
- Updated dependencies [f217972]
  - @mylder/perron@0.4.0

## 0.2.0

### Minor Changes

- 3615c6d: Every tool takes `dir`, the project folder to read from, so an agent in a git worktree gets that worktree's tokens, docs and references rather than the checkout the server runs from; the data is read again when it changes.

### Patch Changes

- Updated dependencies [e4d4c2c]
- Updated dependencies [2d85a5d]
- Updated dependencies [a6ba2d9]
- Updated dependencies [7dc5c92]
- Updated dependencies [5f11855]
- Updated dependencies [6f3e854]
- Updated dependencies [6b89f39]
- Updated dependencies [8baffcb]
- Updated dependencies [4807e9c]
- Updated dependencies [c036ef5]
- Updated dependencies [3693818]
- Updated dependencies [f5394bf]
- Updated dependencies [b9cc9e3]
- Updated dependencies [2095d0b]
- Updated dependencies [ac6e681]
- Updated dependencies [2f9442b]
- Updated dependencies [2137886]
- Updated dependencies [189daf7]
- Updated dependencies [b847d7e]
- Updated dependencies [53e6abf]
- Updated dependencies [44a438e]
- Updated dependencies [81f30fd]
- Updated dependencies [585d0ca]
- Updated dependencies [e19cd28]
- Updated dependencies [94d8216]
- Updated dependencies [edf133e]
- Updated dependencies [2d0db45]
- Updated dependencies [4411634]
- Updated dependencies [5081dbe]
- Updated dependencies [0370fb4]
- Updated dependencies [efff9a4]
- Updated dependencies [7fb2059]
- Updated dependencies [186776e]
- Updated dependencies [980ed79]
- Updated dependencies [a88704f]
- Updated dependencies [31230b3]
- Updated dependencies [60fba34]
- Updated dependencies [0fa05d9]
- Updated dependencies [44c5bf4]
- Updated dependencies [ff94dd3]
- Updated dependencies [cc8abfd]
- Updated dependencies [bcae0a6]
- Updated dependencies [dc849f3]
- Updated dependencies [6ce5385]
- Updated dependencies [d3b3fe7]
- Updated dependencies [3166408]
- Updated dependencies [69f1a33]
- Updated dependencies [0af6b9a]
- Updated dependencies [bce9a1b]
- Updated dependencies [18e6075]
- Updated dependencies [c3a427c]
- Updated dependencies [419c1c1]
- Updated dependencies [4315ba6]
- Updated dependencies [9fd5338]
- Updated dependencies [4599bdd]
- Updated dependencies
- Updated dependencies [7e668f1]
- Updated dependencies [f9d9f29]
- Updated dependencies [d04aea7]
- Updated dependencies [69f5c5f]
- Updated dependencies [c8594d7]
- Updated dependencies [b1ab34c]
- Updated dependencies [a89d3ac]
- Updated dependencies [b46ed1b]
- Updated dependencies [b34be78]
- Updated dependencies [88d933b]
- Updated dependencies [98c3a94]
- Updated dependencies [12f361a]
- Updated dependencies [8f81bbe]
- Updated dependencies [f85228a]
- Updated dependencies [8f3e72a]
- Updated dependencies [3777e47]
- Updated dependencies [259a80b]
- Updated dependencies [e78eb6e]
- Updated dependencies [8ce125f]
- Updated dependencies [37d5edb]
- Updated dependencies [e3568b9]
- Updated dependencies [ea1e4d2]
- Updated dependencies [aab1425]
- Updated dependencies [e468801]
- Updated dependencies [56271c4]
- Updated dependencies [a714940]
- Updated dependencies [8e26504]
- Updated dependencies [6175760]
- Updated dependencies [61586c3]
- Updated dependencies [e0a2b63]
- Updated dependencies [55e3d5e]
- Updated dependencies [d26f979]
- Updated dependencies [3a6f801]
- Updated dependencies [63f81b9]
- Updated dependencies [50df3c7]
- Updated dependencies [db037ab]
- Updated dependencies [5a7e510]
- Updated dependencies [b08320a]
- Updated dependencies [fd6ec35]
- Updated dependencies [4315ba6]
- Updated dependencies [213d4f9]
- Updated dependencies [12834ee]
- Updated dependencies [86707a5]
- Updated dependencies [7247afb]
  - @mylder/perron@0.3.0

## 0.1.1

### Patch Changes

- 84fa566: The docs data now holds the component contract, with the rules its checks and story tests hold every component and pattern to, and the spec template, and `search_docs` finds both.
- Updated dependencies [5d5f868]
- Updated dependencies [84fa566]
- Updated dependencies [a1df949]
- Updated dependencies [d618c3c]
  - @mylder/perron@0.2.0

## 0.1.0

### Minor Changes

- 3d522f8: The first release. `@mylder/perron` ships Perron's foundations: the design tokens as CSS custom properties and TypeScript, the fonts, the icons, the Mylder mark, and the token and docs data the MCP server reads. `@mylder/perron-mcp` is the MCP server, with `list_tokens`, `search_docs` and `get_reference`.

### Patch Changes

- Updated dependencies [3d522f8]
  - @mylder/perron@0.1.0
