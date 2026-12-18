// search_docs: the sections of Perron's pages (the foundations, content design, the glossary and
// the component contract) that best match a query, from the data @mylder/perron ships. A long
// section is read in parts small enough for an agent's context, each with an id that reads the
// rest of it.
import { sections } from './markdown.ts'

export interface DocPage {
  path: string
  title: string
  group: string
  markdown: string
}

/** One piece of a page that search finds and answers whole: a section, or a part of a long one. */
export interface DocUnit {
  /** `docs/foundations/motion.md#reduced-motion`, with `~2` for the second part of a section */
  id: string
  path: string
  page: string
  /** The headings it sits under, from the page title down, such as `Menu › Props › Slots` */
  heading: string
  /** The markdown it answers with, its heading lines first */
  text: string
  /** Its part and the number of parts, when its section was too long to answer whole */
  part?: { n: number; of: number }
}

export interface DocHit extends DocUnit {
  /** Where the text was cut, and its whole length, when it was longer than a hit may be */
  cut?: { at: number; length: number }
}

/** The longest unit: a section longer than this is read in parts. */
export const UNIT_CHARS = 4000
/** The longest text one hit, or one read of a section, answers with. */
export const HIT_CHARS = 4000
/** The most text one search answers with, all hits together: about 3,000 tokens. */
export const ANSWER_CHARS = 12000

/** Words too common to tell one section from another. */
const STOP = new Set(
  'a an and are as at be by can do does for from how i in is it of on or should the to what when where which who why with'.split(
    ' ',
  ),
)

/** A query's words, in any script, lowercased and without the common ones. */
export const wordsOf = (query: string) =>
  query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w))

/** A word as it is compared: `settings` and `setting` are one word. */
export const stem = (w: string) =>
  w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w

/** The words of a text as they are compared: whole words, stemmed. */
const termsOf = (text: string) => wordsOf(text).map(stem)

/** `Focus ring` → `focus-ring`, as a section id. */
const slug = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')

/**
 * The markdown split into blocks that are never cut inside: paragraphs, lists, fenced code and
 * tables. A table longer than `max` comes as several blocks, each with the table's header rows.
 */
function blocks(markdown: string, max: number): string[] {
  const out: string[] = []
  let current: string[] = []
  let fence = ''
  const flush = () => {
    if (current.length) out.push(current.join('\n'))
    current = []
  }
  for (const line of markdown.split('\n')) {
    const f = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (f && (!fence || f.startsWith(fence))) fence = fence ? '' : f
    if (!fence && !f && line.trim() === '') flush()
    else current.push(line)
  }
  flush()
  return out.flatMap((b) => {
    const lines = b.split('\n')
    const isTable = lines.length > 2 && lines[0].startsWith('|') && /^\|[\s:|-]+\|?$/.test(lines[1])
    if (b.length <= max || !isTable) return [b]
    const header = lines.slice(0, 2)
    const rows: string[][] = [[]]
    for (const row of lines.slice(2)) {
      const last = rows[rows.length - 1]
      const size = [...header, ...last, row].join('\n').length
      if (last.length && size > max) rows.push([row])
      else last.push(row)
    }
    return rows.map((r) => [...header, ...r].join('\n'))
  })
}

/** Blocks gathered into runs of at most `max` characters, a block longer than that alone. */
function gather(parts: string[], max: number): string[] {
  const out: string[] = []
  for (const p of parts) {
    const last = out.length - 1
    if (last >= 0 && out[last].length + 2 + p.length <= max) out[last] += `\n\n${p}`
    else out.push(p)
  }
  return out
}

/** A `##` section as units: whole when it is short, else its `###` sections, else in parts. */
function sectionUnits(page: DocPage, heading: string, text: string, ids: Set<string>): DocUnit[] {
  const base = (() => {
    let id = `${page.path}#${slug(heading)}`
    for (let n = 2; ids.has(id); n++) id = `${page.path}#${slug(heading)}-${n}`
    ids.add(id)
    return id
  })()
  const unit = (id: string, path: string[], body: string, part?: DocUnit['part']): DocUnit => ({
    id,
    path: page.path,
    page: page.title,
    heading: [page.title, ...path].join(' › '),
    text: body,
    ...(part && { part }),
  })
  if (text.length <= UNIT_CHARS) return [unit(base, [heading], text)]

  // Under its heading line, the section's own prose and then its `###` sections, each read alone.
  const headLine = text.split('\n')[0]
  const children = sections(text).filter((s) => s.level === 3)
  const pieces: { path: string[]; head: string; body: string }[] = []
  const firstChild = children[0] ? text.indexOf(children[0].text) : -1
  const intro = (firstChild > 0 ? text.slice(0, firstChild) : children.length ? '' : text)
    .replace(headLine, '')
    .trim()
  if (intro) pieces.push({ path: [heading], head: headLine, body: intro })
  for (const c of children)
    pieces.push({
      path: [heading, c.heading],
      head: `${headLine}\n\n${c.text.split('\n')[0]}`,
      body: c.text.split('\n').slice(1).join('\n').trim(),
    })

  return pieces.flatMap((p, i) => {
    const id = i === 0 && p.path.length === 1 ? base : `${base}/${slug(p.path.at(-1)!)}`
    const room = UNIT_CHARS - p.head.length - 2
    const runs = gather(blocks(p.body, room), room)
    return runs.map((r, n) =>
      unit(
        runs.length > 1 ? `${id}~${n + 1}` : id,
        p.path,
        `${p.head}\n\n${r}`,
        runs.length > 1 ? { n: n + 1, of: runs.length } : undefined,
      ),
    )
  })
}

/** A page as search units: its opening, under the page title, then each `##` section. */
export function unitsOf(page: DocPage): DocUnit[] {
  const all = sections(page.markdown)
  const first = all.find((s) => s.level === 2)
  const opening = (
    first ? page.markdown.slice(0, page.markdown.indexOf(first.text)) : page.markdown
  ).trim()
  const ids = new Set<string>()
  // The opening keeps its `#` title line, so a hit on it reads as the page's own first words.
  const head = opening
    ? sectionUnits(page, page.title, opening, ids).map((u) => ({
        ...u,
        heading: page.title,
        id: u.id.replace(`#${slug(page.title)}`, ''),
      }))
    : []
  return [
    ...head,
    ...all.filter((s) => s.level === 2).flatMap((s) => sectionUnits(page, s.heading, s.text, ids)),
  ]
}

interface Indexed {
  unit: DocUnit
  /** How often each word is in the unit's text */
  tf: Map<string, number>
  /** The unit's words, in order, for phrases */
  words: string[]
  /** The words of the headings it sits under, in order */
  headingWords: string[]
  length: number
}

interface Index {
  units: Indexed[]
  /** How many units hold each word */
  df: Map<string, number>
  averageLength: number
}

// One index per pages array: the server reads the data again when it changes, which makes a new
// array, so a rebuilt page is searched as it is now, and each worktree keeps its own.
const indexes = new WeakMap<DocPage[], Index>()

function indexOf(pages: DocPage[]): Index {
  const cached = indexes.get(pages)
  if (cached) return cached
  const units = pages.flatMap(unitsOf).map((unit) => {
    const words = termsOf(unit.text)
    const tf = new Map<string, number>()
    for (const w of words) tf.set(w, (tf.get(w) ?? 0) + 1)
    return { unit, tf, words, headingWords: termsOf(unit.heading), length: words.length }
  })
  const df = new Map<string, number>()
  for (const u of units) for (const w of u.tf.keys()) df.set(w, (df.get(w) ?? 0) + 1)
  const averageLength = units.reduce((n, u) => n + u.length, 0) / Math.max(units.length, 1)
  const index = { units, df, averageLength }
  indexes.set(pages, index)
  return index
}

/** Whether `phrase` runs, word for word, in `words`. */
const holdsPhrase = (words: string[], phrase: string[]) =>
  ` ${words.join(' ')} `.includes(` ${phrase.join(' ')} `)

/**
 * The units that match the most words of `query`, best first. Within the same number of words,
 * BM25 ranks them, which counts a word's repeats less the more it has and divides by the unit's
 * length, so a long table that names a word often does not beat a short section about it. A word
 * in a heading counts more, and the query's words in a row, as a phrase, more again.
 */
export function rankDocs(pages: DocPage[], query: string): DocUnit[] {
  const terms = [...new Set(termsOf(query))]
  if (!terms.length) return []
  const { units, df, averageLength } = indexOf(pages)
  const idf = (w: string) => {
    const n = df.get(w) ?? 0
    return Math.log(1 + (units.length - n + 0.5) / (n + 0.5))
  }
  const k1 = 1.2
  const b = 0.75
  const phrase = termsOf(query)
  return units
    .map((u) => {
      const heading = new Set(u.headingWords)
      const found = terms.filter((w) => u.tf.has(w) || heading.has(w))
      let score = 0
      for (const w of found) {
        const tf = u.tf.get(w) ?? 0
        score += (idf(w) * (tf * (k1 + 1))) / (tf + k1 * (1 - b + (b * u.length) / averageLength))
        if (heading.has(w)) score += 2 * idf(w)
      }
      if (phrase.length > 1) {
        const weight = phrase.reduce((n, w) => n + idf(w), 0)
        if (holdsPhrase(u.headingWords, phrase)) score += 3 * weight
        else if (holdsPhrase(u.words, phrase)) score += weight
      }
      return { unit: u.unit, found: found.length, score }
    })
    .filter((r) => r.found)
    .sort((a, b) => b.found - a.found || b.score - a.score)
    .map((r) => r.unit)
}

/** The unit's text from `offset`, cut at `max` characters on a line break where one is near. */
export function readUnit(unit: DocUnit, offset = 0, max = HIT_CHARS): DocHit {
  const rest = unit.text.slice(offset)
  if (rest.length <= max) return offset ? { ...unit, text: rest, cut: undefined } : unit
  const lineBreak = rest.lastIndexOf('\n', max)
  const at = lineBreak > max / 2 ? lineBreak : max
  return { ...unit, text: rest.slice(0, at), cut: { at: offset + at, length: unit.text.length } }
}

export interface DocSearch {
  hits: DocHit[]
  /** Matches that were left out to keep the answer short, best first */
  more: DocUnit[]
}

/**
 * The `limit` best units for `query`, each cut at HIT_CHARS, all together no longer than
 * ANSWER_CHARS: a match that would pass that is named in `more`, for the agent to read by its id.
 */
export function searchDocs(pages: DocPage[], query: string, limit = 3): DocSearch {
  const ranked = rankDocs(pages, query).slice(0, limit)
  const hits: DocHit[] = []
  const more: DocUnit[] = []
  let used = 0
  for (const unit of ranked) {
    const hit = readUnit(unit)
    if (hits.length && used + hit.text.length > ANSWER_CHARS) more.push(unit)
    else {
      hits.push(hit)
      used += hit.text.length
    }
  }
  return { hits, more }
}

/** The unit with id `id`, such as `docs/foundations/motion.md#reduced-motion`. */
export function findUnit(pages: DocPage[], id: string): DocUnit | undefined {
  return indexOf(pages).units.find((u) => u.unit.id === id)?.unit
}
