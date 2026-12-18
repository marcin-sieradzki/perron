---
'@mylder/perron-mcp': minor
---

`search_docs` finds the section about a query before the long specs that mention it, and its answers fit an agent's context. It ranks with BM25 and whole words, reads a long section in parts of at most 4,000 characters, keeps an answer to about 12,000, and names the matches it leaves out. Each hit ends with its section id, and the new `section` and `offset` inputs read a section, or the rest of a cut one, by that id. "focus ring" now answers with Semantic spacing's Focus ring section in about 3,000 characters, where it gave 109,000 characters of Menu's tables.
