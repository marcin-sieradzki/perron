// search_docs' ranking and reading, on small pages made up for each case.
import { describe, expect, it } from 'vitest'
import {
  ANSWER_CHARS,
  HIT_CHARS,
  UNIT_CHARS,
  findUnit,
  rankDocs,
  readUnit,
  searchDocs,
  unitsOf,
  type DocPage,
} from './docs.ts'

const page = (path: string, title: string, body: string): DocPage => ({
  path,
  title,
  group: 'Test',
  markdown: `# ${title}\n\n${body}`,
})

const row = (n: number) =>
  `| \`color.thing.${n}\` | a string value that mentions focus and ring often, ring ring |`
const longTable = `| Token | Use |\n| --- | --- |\n${Array.from({ length: 200 }, (_, n) => row(n)).join('\n')}`

const pages = [
  page(
    'docs/a.md',
    'Spacing',
    '## Focus ring\n\nThe focus ring is two pixels wide, outside the control.\n\n## Radius\n\nCorners.',
  ),
  page('docs/b.md', 'Menu', `## Tokens\n\n${longTable}`),
  page(
    'docs/c.md',
    'Strings',
    '## Owned strings\n\nEvery string a component shows, such as during loading.',
  ),
]

describe('search_docs', () => {
  it('ranks a short section about the words above a long table that repeats them', () => {
    expect(rankDocs(pages, 'focus ring')[0].id).toBe('docs/a.md#focus-ring')
  })

  it('matches whole words, so "ring" does not find "string" or "during"', () => {
    expect(rankDocs(pages, 'ring').map((u) => u.path)).not.toContain('docs/c.md')
  })

  it('treats a plural as its singular', () => {
    expect(rankDocs(pages, 'corner')[0].id).toBe('docs/a.md#radius')
  })

  it('finds nothing for a query of filler words only', () => {
    expect(rankDocs(pages, 'how should it be')).toEqual([])
  })

  it('splits a long table into parts, each with its header rows', () => {
    const units = unitsOf(pages[1]).filter((u) => u.id.startsWith('docs/b.md#tokens'))
    expect(units.length).toBeGreaterThan(1)
    for (const u of units) {
      expect(u.text.length).toBeLessThanOrEqual(UNIT_CHARS)
      expect(u.text).toMatch(/^## Tokens\n\n\| Token \| Use \|\n\| --- \| --- \|\n/)
      expect(u.part?.of).toBe(units.length)
    }
    // every row is in exactly one part
    const rows = units.flatMap((u) => u.text.split('\n').filter((l) => l.includes('color.thing')))
    expect(rows).toHaveLength(200)
  })

  it('splits a long section at its ### headings, keeping the ## heading on each', () => {
    const long = 'word '.repeat(700)
    const units = unitsOf(
      page('docs/d.md', 'D', `## Props\n\nIntro.\n\n### One\n\n${long}\n\n### Two\n\n${long}`),
    ).slice(1)
    expect(units.map((u) => u.id)).toEqual([
      'docs/d.md#props',
      'docs/d.md#props/one',
      'docs/d.md#props/two',
    ])
    expect(units[1].text).toMatch(/^## Props\n\n### One\n/)
    expect(units[1].heading).toBe('D › Props › One')
  })

  it('does not split inside fenced code', () => {
    const code = '```ts\n' + 'const x = 1\n\n'.repeat(400) + '```'
    const [unit] = unitsOf(page('docs/e.md', 'E', `## Code\n\n${code}`)).filter((u) =>
      u.id.includes('code'),
    )
    expect(unit.text).toContain(code)
  })

  it('gives two sections with the same heading different ids', () => {
    const ids = unitsOf(page('docs/f.md', 'F', '## Notes\n\nOne.\n\n## Notes\n\nTwo.')).map(
      (u) => u.id,
    )
    expect(ids).toEqual(['docs/f.md', 'docs/f.md#notes', 'docs/f.md#notes-2'])
  })

  it('cuts a hit longer than a hit may be, and reads on from where it was cut', () => {
    const unit = { ...unitsOf(pages[0])[1], text: 'line\n'.repeat(2000) }
    const first = readUnit(unit)
    expect(first.text.length).toBeLessThanOrEqual(HIT_CHARS)
    expect(first.cut).toEqual({ at: first.text.length, length: unit.text.length })
    const rest = readUnit(unit, first.cut!.at, unit.text.length)
    expect(first.text + rest.text).toBe(unit.text)
  })

  it('keeps all hits together under the answer limit, naming the rest', () => {
    const many = Array.from({ length: 10 }, (_, n) =>
      page(`docs/m${n}.md`, `M${n}`, `## Focus\n\n${'focus text here. '.repeat(230)}`),
    )
    const { hits, more } = searchDocs(many, 'focus', 10)
    expect(hits.reduce((n, h) => n + h.text.length, 0)).toBeLessThanOrEqual(ANSWER_CHARS)
    expect(hits.length + more.length).toBe(10)
    expect(more.length).toBeGreaterThan(0)
  })

  it('finds a unit by its id, and reads the page again once it changes', () => {
    expect(findUnit(pages, 'docs/a.md#radius')?.text).toBe('## Radius\n\nCorners.')
    const changed = [page('docs/a.md', 'Spacing', '## Radius\n\nRound corners.')]
    expect(findUnit(changed, 'docs/a.md#radius')?.text).toBe('## Radius\n\nRound corners.')
  })
})
