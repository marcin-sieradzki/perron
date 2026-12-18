// list_tokens: Perron's tokens from the data @mylder/perron ships, filtered by words and type.
import { wordsOf } from './docs.ts'

/** A word as it is compared: `cards` and `card` are one word. */
const stem = (w: string) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)

export interface TokenEntry {
  name: string
  type: string
  cssVar: string
  description?: string
  /** CSS text per theme, and the token it points at, if any */
  values: Record<string, { css: string; alias?: string }>
  /** The value under a context that changes it, such as reduced motion */
  overrides?: Record<string, string>
  /** For a typography role: its CSS class, tracking and capitals */
  typography?: Record<string, string | number>
}

/**
 * The tokens whose name, CSS custom property or description holds every word of `query`, and
 * whose type is `type`, if given. `--perron-color-surface-warning` finds its token too.
 */
export function listTokens(tokens: TokenEntry[], query = '', type?: string) {
  const words = query
    .toLowerCase()
    .replace(/^--perron-/, '')
    .split(/[\s.-]+/)
    .filter(Boolean)
  const kind = type?.toLowerCase().replace(/[\s_-]/g, '')
  return tokens.filter((t) => {
    if (kind && t.type.toLowerCase() !== kind) return false
    const text = `${t.name} ${t.cssVar} ${t.description ?? ''}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
}

/**
 * For a query no token holds every word of: the tokens that hold some of them, most words first,
 * counting only the words fewer than a fifth of the tokens hold, so `gap between cards` is not
 * answered with every token that says "between", and at least two of them when the query has two.
 * Of `type`, if given.
 */
export function partialTokens(tokens: TokenEntry[], query: string, type?: string) {
  const kind = type?.toLowerCase().replace(/[\s_-]/g, '')
  const kept = tokens.filter((t) => !kind || t.type.toLowerCase() === kind)
  const textOf = (t: TokenEntry) => `${t.name} ${t.cssVar} ${t.description ?? ''}`.toLowerCase()
  const words = [...new Set(wordsOf(query).map(stem))].filter(
    (w) =>
      tokens.filter((t) => wordsOf(textOf(t)).map(stem).includes(w)).length < tokens.length / 5,
  )
  return (
    kept
      .map((t, i) => {
        const held = new Set(wordsOf(textOf(t)).map(stem))
        return { t, i, n: words.filter((w) => held.has(w)).length }
      })
      // one word of several is too weak a match to offer
      .filter((x) => x.n >= Math.min(2, words.length))
      .sort((a, b) => b.n - a.n || a.i - b.i)
      .map((x) => x.t)
  )
}
