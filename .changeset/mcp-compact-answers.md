---
'@mylder/perron-mcp': minor
---

Shorter answers, and data beside them. `list_tokens`, `list_components` and `get_component` send `structuredContent` to an `outputSchema`, and `get_component` answers in compact JSON. `get_component` takes `format: concise` for an entry already chosen: status, import, props without descriptions, `must` rules, the mistakes and the docs page, about half the size. `list_tokens` answers 50 at a time and `list_components` 10 for a query, both with `limit` and `offset` and a last line naming `nextOffset` when there are more. A token query that no token holds whole answers with the tokens that hold at least two of its rarer words, marked partial, and points to `search_docs`.
