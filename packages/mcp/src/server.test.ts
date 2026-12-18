// The server through an MCP client, as an agent meets it: its tools, their answers from the data
// @mylder/perron ships, and the references of the Base UI and MUI versions the repo pins.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { describe, expect, it } from 'vitest'
import { componentSchema, tokenSchema } from './schemas.ts'
import { createServer, INSTRUCTIONS, type Options } from './server.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..')

async function connect(options: Options = { cwd: root }) {
  const [a, b] = InMemoryTransport.createLinkedPair()
  await createServer(options).connect(a)
  const client = new Client({ name: 'test', version: '0' })
  await client.connect(b)
  return client
}

async function call(name: string, args: Record<string, unknown>, options?: Options) {
  const result = await (await connect(options)).callTool({ name, arguments: args })
  const [first] = result.content as { text: string }[]
  return {
    text: first.text,
    isError: Boolean(result.isError),
    structured: result.structuredContent as Record<string, unknown> | undefined,
  }
}

/** Every Markdown file an agent reads in the repo, outside node_modules and the roadmap. */
function agentDocs(dir = root): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    if (e.isDirectory())
      return ['node_modules', '.git', 'dist'].includes(e.name) ? [] : agentDocs(path)
    return e.name.endsWith('.md') && e.name !== 'ROADMAP.md' ? [path] : []
  })
}

describe('the Perron MCP server', () => {
  it('registers exactly the tools its readme documents', async () => {
    const { tools } = await (await connect()).listTools()
    const readme = readFileSync(join(root, 'packages/mcp/README.md'), 'utf8')
    const documented = [...readme.matchAll(/^### `(\w+)`/gm)].map((m) => m[1])
    expect(tools.map((t) => t.name).sort()).toEqual(documented.sort())
  })

  it('tells an agent when to use it, in words that fit before any tool is read', async () => {
    const client = await connect()
    expect(client.getInstructions()).toBe(INSTRUCTIONS)
    // Claude Code cuts server instructions past 4,096 characters
    expect(INSTRUCTIONS.length).toBeLessThan(4096)
    expect(INSTRUCTIONS.slice(0, 200)).toMatch(/design system.*tokens.*components/s)
  })

  it('names in its instructions only tools it has, and every one of them', async () => {
    const { tools } = await (await connect()).listTools()
    const named = new Set(INSTRUCTIONS.match(/\b(?:list|search|get|audit)_[a-z_]+/g))
    expect([...named].sort()).toEqual(tools.map((t) => t.name).sort())
  })

  it('is the only source of the Perron tool names the docs mention', async () => {
    const { tools } = await (await connect()).listTools()
    const names = new Set(tools.map((t) => t.name))
    const mentioned = agentDocs().flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(/`((?:list|search|get|audit)_[a-z_]+)/g)].map(
        (m) => m[1],
      ),
    )
    expect(mentioned.length).toBeGreaterThan(0)
    expect(mentioned.filter((n) => !names.has(n))).toEqual([])
  })

  it('answers which token is the warning surface in dark', async () => {
    const { text } = await call('list_tokens', { query: 'surface warning' })
    const [token] = text.split('\n').map((l) => JSON.parse(l))
    expect(token).toMatchObject({
      name: 'color.surface.warning',
      cssVar: '--perron-color-surface-warning',
      values: { dark: { css: '#3F280A', alias: 'palette.orange.900' } },
    })
  })

  it('filters tokens by type, with their reduced-motion values', async () => {
    const found = (await call('list_tokens', { type: 'duration' })).text
      .split('\n')
      .map((l) => JSON.parse(l))
    expect(found.every((t: { type: string }) => t.type === 'duration')).toBe(true)
    expect(found).toContainEqual(
      expect.objectContaining({
        name: 'duration.sheet',
        overrides: { 'Reduced motion': '0.01ms' },
      }),
    )
  })

  it('finds a token by its CSS custom property', async () => {
    const { text } = await call('list_tokens', { query: '--perron-color-surface-warning' })
    expect(text.split('\n').map((l) => JSON.parse(l).name)).toEqual(['color.surface.warning'])
  })

  it('lists only the names when nothing filters them', async () => {
    const { text } = await call('list_tokens', {})
    expect(text).toMatch(/^\d+ tokens\./)
    expect(text).toContain('\ncolor.surface.warning (color)\n')
    expect(text).not.toContain('#3F280A')
  })

  it("gives a type role's class and capitals", async () => {
    const [overline] = (await call('list_tokens', { query: 'typography.overline' })).text
      .split('\n')
      .map((l) => JSON.parse(l))
    expect(overline.typography).toMatchObject({
      className: 'perron-typography-overline',
      textTransform: 'uppercase',
    })
  })

  it('says so when no token matches', async () => {
    expect(await call('list_tokens', { query: 'no such token' })).toMatchObject({ isError: true })
  })

  it('offers the tokens that hold some of the words when none holds them all', async () => {
    const { text, isError, structured } = await call('list_tokens', { query: 'gap between cards' })
    expect(isError).toBe(false)
    expect(text).toMatch(/^No token holds every word of "gap between cards"\..*search_docs/)
    expect(structured).toMatchObject({ match: 'partial' })
    expect(structured?.items).toContainEqual(expect.objectContaining({ name: 'space.500' }))
  })

  it('points to the docs when no token holds enough of the words', async () => {
    const { text } = await call('list_tokens', { query: 'hovercraft' })
    expect(text).toContain('search_docs')
  })

  it('pages tokens, with a last line that says where the next page starts', async () => {
    const first = await call('list_tokens', { type: 'color', limit: 5 })
    const rows = first.text.split('\n').map((l) => JSON.parse(l))
    expect(rows).toHaveLength(6)
    expect(rows[5]).toMatchObject({ shown: '1-5', nextOffset: 5 })
    expect(first.structured).toMatchObject({ offset: 0, nextOffset: 5 })
    const second = await call('list_tokens', { type: 'color', limit: 5, offset: 5 })
    const six = await call('list_tokens', { type: 'color', limit: 6 })
    expect(JSON.parse(second.text.split('\n')[0]).name).toBe(
      JSON.parse(six.text.split('\n')[5]).name,
    )
  })

  it('sends tokens and components as structured content that matches its schema', async () => {
    const tokens = await call('list_tokens', { query: 'surface' })
    for (const t of (tokens.structured?.items ?? []) as unknown[]) tokenSchema.parse(t)
    const components = JSON.parse(
      readFileSync(join(root, 'packages/perron/data/components.json'), 'utf8'),
    ) as { name: string }[]
    for (const c of components) {
      const { structured } = await call('get_component', { name: c.name })
      expect(componentSchema.parse(structured?.component)).toMatchObject({ name: c.name })
    }
  })

  it('finds the rule in the docs', async () => {
    const { text } = await call('search_docs', { query: 'reduced motion', limit: 1 })
    expect(text).toMatch(/^From Motion \(docs\/foundations\/motion\.md\):\n\n## /)
  })

  it('searches content design, which has no sections, in Danish too', async () => {
    const { text } = await call('search_docs', { query: 'Forsinkelser', limit: 1 })
    expect(text).toMatch(/^From Content design \(docs\/content-design\.md\)/)
  })

  it('ignores the filler words of a question', async () => {
    const { text } = await call('search_docs', { query: 'how should I word a delay', limit: 1 })
    expect(text).toMatch(/delay/i)
    expect(text).not.toMatch(/^From Accessibility/)
  })

  it('finds the foundation section on a subject before the long specs that mention it', async () => {
    const { text } = await call('search_docs', { query: 'focus ring' })
    expect(text).toMatch(
      /^From Semantic spacing \(docs\/foundations\/semantic-spacing\.md\):\n\n## Focus ring\n/,
    )
  })

  it('keeps every answer short enough to read, whatever the query', async () => {
    for (const query of ['focus ring', 'keyboard navigation', 'props', 'tokens', 'menu props'])
      for (const limit of [3, 10]) {
        const { text } = await call('search_docs', { query, limit })
        // about 4,000 tokens: well under the 10,000 at which Claude Code warns
        expect(text.length, `${query}, ${limit}`).toBeLessThan(16000)
      }
  })

  it('reads a long section in parts, by the ids its hits give', async () => {
    const { text } = await call('search_docs', { query: 'menu keyboard aria', limit: 1 })
    const [, id] = /sections "([^"]+)~1"/.exec(text) ?? []
    expect(id).toBe('docs/components/menu.md#keyboard-and-aria')
    const parts = []
    for (let n = 1; ; n++) {
      const part = await call('search_docs', { section: `${id}~${n}` })
      if (part.isError) break
      parts.push(part.text)
    }
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.every((p) => p.includes('## Keyboard and ARIA'))).toBe(true)
  })

  it('names the sections of the page when a section id is wrong', async () => {
    const { text, isError } = await call('search_docs', {
      section: 'docs/foundations/motion.md#no-such-section',
    })
    expect(isError).toBe(true)
    expect(text).toContain('docs/foundations/motion.md#reduced-motion')
  })

  it('asks for a query or a section when given neither', async () => {
    expect(await call('search_docs', {})).toMatchObject({ isError: true })
  })

  it("answers what props Base UI's Select.Positioner takes, and only that", async () => {
    const { text } = await call('get_reference', {
      library: 'base-ui',
      component: 'Select',
      part: 'Positioner',
    })
    expect(text).toMatch(
      /^@base-ui\/react 1\.9\.0, docs\/react\/components\/select\.md\n\n### Positioner\n/,
    )
    expect(text).toContain('**Positioner Props:**')
    expect(text).toContain('### Positioner.State')
    expect(text).not.toMatch(/^### Popup$/m)
    expect(text).not.toContain('## Demo')
  })

  it('finds a component named with an acronym', async () => {
    const { isError } = await call('get_reference', { library: 'base-ui', component: 'OTPField' })
    expect(isError).toBe(false)
  })

  it('takes a part written into the component name', async () => {
    const dotted = await call('get_reference', {
      library: 'base-ui',
      component: 'Select.Positioner',
    })
    expect(dotted.text).toMatch(/\n\n### Positioner\n/)
  })

  it("gives MUI's API pages for a component, or the one part named", async () => {
    const all = await call('get_reference', { library: 'mui', component: 'Select' })
    expect(all.text).toMatch(/^@mui\/material 9\.5\.0, docs\/material-ui\/react-select\.md\n/)
    expect(all.text).toContain('# NativeSelect API')
    expect(all.text).toContain('# Select API')
    expect(all.text).not.toContain('## Grouping')
    const one = await call('get_reference', { library: 'mui', component: 'Select', part: 'Select' })
    expect(one.text).not.toContain('# NativeSelect API')
  })

  it('names the parts that exist when asked for one that does not', async () => {
    const { text, isError } = await call('get_reference', {
      library: 'base-ui',
      component: 'Select',
      part: 'Nope',
    })
    expect(isError).toBe(true)
    expect(text).toContain('Positioner')
  })

  it('lists the components of one layer and category whose words match, one JSON line each', async () => {
    const { text } = await call('list_components', {
      query: 'setting',
      layer: 'component',
      category: 'inputs',
    })
    const found = text.split('\n').map((l) => JSON.parse(l))
    expect(found.map((c: { name: string }) => c.name)).toEqual(
      expect.arrayContaining(['Checkbox', 'Switch']),
    )
    for (const c of found) {
      expect(Object.keys(c)).toEqual(['name', 'layer', 'category', 'status', 'summary'])
      expect(c).toMatchObject({ layer: 'component', category: 'Inputs' })
    }
    expect(found.find((c: { name: string }) => c.name === 'Switch').summary).toMatch(
      /^A two-state control that turns one setting on or off/,
    )
  })

  it('answers a question in words with the entries that fit it', async () => {
    const { text } = await call('list_components', {
      query: 'something to turn a setting on or off',
    })
    const names = text.split('\n').map((l) => JSON.parse(l).name)
    expect(names).toEqual(expect.arrayContaining(['Checkbox', 'Switch']))
  })

  it('lists every component and pattern when nothing filters them', async () => {
    const names = (await call('list_components', {})).text
      .split('\n')
      .map((l) => JSON.parse(l).name)
    expect(names).toEqual(expect.arrayContaining(['Button', 'DepartureRow', 'StopTimeline']))
  })

  it('says so when no component matches', async () => {
    const { text, isError } = await call('list_components', { query: 'hovercraft' })
    expect(isError).toBe(true)
    expect(text).toMatch(/hovercraft/)
  })

  it("gives Button's record: what to use instead, its props and its rules with their levels", async () => {
    const { text, isError } = await call('get_component', { name: 'Button' })
    expect(isError).toBe(false)
    const button = JSON.parse(text)
    expect(button).toMatchObject({
      name: 'Button',
      import: "import { Button } from '@mylder/perron'",
      docs: expect.stringMatching(/\/components\/button\/$/),
    })
    expect(button.alternatives).toContainEqual(expect.objectContaining({ name: 'LinkButton' }))
    expect(button.props).toContainEqual(
      expect.objectContaining({ name: 'variant', default: "'solid'" }),
    )
    expect(button.rules).toContainEqual(
      expect.objectContaining({ id: 'DD-4', level: 'should', checkedBy: 'review' }),
    )
    expect(button.rules).toContainEqual(
      expect.objectContaining({ id: 'DD-5', level: 'must', checkedBy: 'types' }),
    )
  })

  it('gives a concise record of what using a chosen component needs', async () => {
    const { text, structured } = await call('get_component', { name: 'Button', format: 'concise' })
    const button = JSON.parse(text)
    expect(structured?.component).toEqual(button)
    expect(button).toMatchObject({ name: 'Button', status: 'stable', import: expect.any(String) })
    expect(button).not.toHaveProperty('whenToUse')
    expect(button.rules.every((r: { level: string }) => r.level === 'must')).toBe(true)
    expect(button.props.every((p: object) => !('description' in p))).toBe(true)
    expect(text.length).toBeLessThan(
      ((await call('get_component', { name: 'Button' })).text.length * 2) / 3,
    )
  })

  it('answers a query with the best 10 entries, and says where the rest start', async () => {
    const { text, structured } = await call('list_components', { query: 'show a list' })
    const rows = text.split('\n').map((l) => JSON.parse(l))
    expect(rows.filter((r) => r.name)).toHaveLength(10)
    expect(rows.at(-1)).toMatchObject({ nextOffset: 10 })
    expect(structured).toMatchObject({ offset: 0, nextOffset: 10 })
  })

  it('finds a component named in kebab case or lower case', async () => {
    expect(JSON.parse((await call('get_component', { name: 'link-button' })).text).name).toBe(
      'LinkButton',
    )
  })

  it('names the nearest components when asked for one that does not exist', async () => {
    const { text, isError } = await call('get_component', { name: 'IconButon' })
    expect(isError).toBe(true)
    // Icon comes first: a name the asked one holds ranks before one a single edit away
    expect(text).toMatch(
      /^No component, pattern or other export of @mylder\/perron is named "IconButon"\. The nearest: Icon, IconButton, /,
    )
  })

  it("reads the project's own components, and names a deprecated one's successor in the list", async () => {
    const dir = mkdtempSync(join(tmpdir(), 'perron-mcp-'))
    const data = join(dir, 'node_modules/@mylder/perron/data')
    mkdirSync(data, { recursive: true })
    writeFileSync(join(dir, 'node_modules/@mylder/perron/package.json'), '{}')
    const own = JSON.parse(readFileSync(join(root, 'packages/perron/data/components.json'), 'utf8'))
    const chip = {
      ...own.find((c: { name: string }) => c.name === 'Tag'),
      name: 'Chip',
      status: 'deprecated',
      replacedBy: 'Tag',
    }
    writeFileSync(join(data, 'components.json'), JSON.stringify([...own, chip]))
    expect((await call('get_component', { name: 'Chip' })).isError).toBe(true)
    const { text } = await call('list_components', { query: 'chip', dir })
    expect(text.split('\n').map((l) => JSON.parse(l))).toContainEqual(
      expect.objectContaining({ name: 'Chip', status: 'deprecated', replacedBy: 'Tag' }),
    )
  })

  it('reads the tokens of the project `dir` names, such as a worktree, over its own', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'perron-mcp-'))
    const data = join(dir, 'node_modules/@mylder/perron/data')
    mkdirSync(data, { recursive: true })
    writeFileSync(join(dir, 'node_modules/@mylder/perron/package.json'), '{}')
    const own = JSON.parse(readFileSync(join(root, 'packages/perron/data/tokens.json'), 'utf8'))
    const added = { ...own[0], name: 'size.worktree-only', description: 'Only in the worktree' }
    writeFileSync(join(data, 'tokens.json'), JSON.stringify([...own, added]))
    writeFileSync(join(data, 'docs.json'), '[]')
    expect((await call('list_tokens', { query: 'worktree-only' })).isError).toBe(true)
    const { text } = await call('list_tokens', { query: 'worktree-only', dir })
    expect(JSON.parse(text).name).toBe('size.worktree-only')
  })

  it('finds raw values in CSS with the stylelint config Perron ships', async () => {
    const code = '.card {\n  padding: 12px;\n  color: #333;\n  gap: var(--perron-space-100);\n}'
    const { text, structured } = await call('audit_code', { code, language: 'css' })
    expect(text).toMatch(/^2 findings against Perron's token rules\./)
    expect(structured?.findings).toHaveLength(2)
    expect(structured?.findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: 'unit-disallowed-list', line: 2 }),
        expect.objectContaining({ rule: 'color-no-hex', line: 3, column: 10 }),
      ]),
    )
  })

  it('passes CSS that reads tokens', async () => {
    const code =
      '.card { padding: var(--perron-space-300); color: var(--perron-color-text-primary); }'
    expect((await call('audit_code', { code, language: 'css' })).structured?.findings).toEqual([])
  })

  it('lists the review rules of the entries a script imports, each named by its entry', async () => {
    const code = [
      "import { Button, Select as Picker, type SelectItem } from '@mylder/perron'",
      "import { DepartureRow } from '@mylder/perron/patterns'",
      "import type { Tag } from '@mylder/perron'",
    ].join('\n')
    const { structured } = await call('audit_code', { code, language: 'tsx' })
    expect(structured?.entries).toEqual(['Button', 'Select', 'DepartureRow'])
    const checks = structured?.checklist as { id: string; level: string }[]
    expect(checks).toContainEqual(expect.objectContaining({ id: 'Button/DD-4', level: 'should' }))
    // a rule the compiler checks is not the reader's
    expect(checks.map((c) => c.id)).not.toContain('Button/DD-5')
    expect(checks.findIndex((c) => c.level === 'should')).toBeGreaterThan(
      checks.findLastIndex((c) => c.level === 'must'),
    )
  })

  it('finds a deprecated entry, with what replaces it', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'perron-mcp-'))
    const data = join(dir, 'node_modules/@mylder/perron/data')
    mkdirSync(data, { recursive: true })
    writeFileSync(join(dir, 'node_modules/@mylder/perron/package.json'), '{}')
    const own = JSON.parse(readFileSync(join(root, 'packages/perron/data/components.json'), 'utf8'))
    const chip = {
      ...own.find((c: { name: string }) => c.name === 'Tag'),
      name: 'Chip',
      status: 'deprecated',
      replacedBy: 'Tag',
    }
    writeFileSync(join(data, 'components.json'), JSON.stringify([...own, chip]))
    const code = "const a = 1\nimport { Chip } from '@mylder/perron'"
    const { structured } = await call('audit_code', { code, language: 'tsx', dir })
    expect(structured?.findings).toEqual([
      {
        rule: 'perron/deprecated',
        severity: 'error',
        message: 'Chip is deprecated: use Tag.',
        line: 2,
        column: 1,
      },
    ])
  })

  it('says when a namespace import hides the entries used', async () => {
    const code = "import * as Perron from '@mylder/perron'"
    const { text } = await call('audit_code', { code, language: 'tsx' })
    expect(text).toMatch(/Note: `import \* as Perron/)
  })

  it('answers for a part used with an entry, and lists the parts with the entry', async () => {
    const segment = await call('get_component', { name: 'Segment' })
    expect(segment.isError).toBe(false)
    expect(JSON.parse(segment.text)).toMatchObject({
      name: 'Segment',
      import: "import { Segment } from '@mylder/perron'",
      partOf: ['SegmentedControl'],
      props: expect.arrayContaining([expect.objectContaining({ name: 'value', optional: false })]),
    })
    expect(componentSchema.safeParse(segment.structured?.component).success).toBe(true)
    const control = JSON.parse((await call('get_component', { name: 'SegmentedControl' })).text)
    expect(control.parts).toEqual([
      { name: 'Segment', import: "import { Segment } from '@mylder/perron'" },
    ])
  })

  it('answers for PerronProvider, and names other exports among the nearest', async () => {
    const provider = JSON.parse((await call('get_component', { name: 'PerronProvider' })).text)
    expect(provider).toMatchObject({ kind: 'component', partOf: [] })
    expect(provider.summary).toMatch(/toast/i)
    expect(provider.props.map((p: { name: string }) => p.name)).toContain('locale')
    const miss = await call('get_component', { name: 'PerronProvidr' })
    expect(miss).toMatchObject({ isError: true })
    expect(miss.text).toMatch(/nearest: PerronProvider/)
  })

  it('caps a limit past the most a list answers, rather than refusing it', async () => {
    const tokens = await call('list_tokens', { type: 'color', limit: 1000 })
    expect(tokens.isError).toBe(false)
    expect(((tokens.structured?.items ?? []) as unknown[]).length).toBeLessThanOrEqual(300)
    expect((await call('list_components', { limit: 500 })).isError).toBe(false)
    expect((await call('search_docs', { query: 'focus ring', limit: 50 })).isError).toBe(false)
  })

  it('says to keep a viewport length behind a reason, as no token holds it', async () => {
    const code = '.screen {\n  min-height: 100dvh;\n  padding: 12px;\n}'
    const findings = (await call('audit_code', { code, language: 'css' })).structured?.findings as {
      severity: string
      message: string
      line: number
    }[]
    expect(findings).toEqual([
      expect.objectContaining({
        line: 2,
        severity: 'warning',
        message: expect.stringMatching(/stylelint-disable-next-line/),
      }),
      expect.objectContaining({
        line: 3,
        severity: 'error',
        message: expect.stringMatching(/Raw length/),
      }),
    ])
  })

  it('reads JSX for missing, deprecated and unknown props, and raw inline styles', async () => {
    const code = [
      "import { SegmentedControl, Segment } from '@mylder/perron'",
      'export const Mode = () => (',
      '  <SegmentedControl aria-label="Mode" frobnicate style={{ padding: 12, color: \'#fff\', opacity: 0.5 }}>',
      '    <Segment>Metro</Segment>',
      '    <Segment value="bus" {...{}}>Bus</Segment>',
      '  </SegmentedControl>',
      ')',
    ].join('\n')
    const findings = (await call('audit_code', { code, language: 'tsx' })).structured?.findings as {
      rule: string
      severity: string
      line: number
    }[]
    expect(findings.map((f) => [f.rule, f.severity, f.line])).toEqual([
      ['perron/unknown-prop', 'warning', 3],
      ['perron/raw-length', 'error', 3],
      ['color-no-hex', 'error', 3],
      ['perron/required-prop', 'error', 4],
    ])
  })

  it('refuses more code than one file', async () => {
    const code = 'a'.repeat(200_001)
    expect(await call('audit_code', { code, language: 'css' })).toMatchObject({ isError: true })
  })

  it('says to install a library it cannot find', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'perron-mcp-'))
    const { text, isError } = await call(
      'get_reference',
      { library: 'mui', component: 'Select' },
      { cwd },
    )
    expect(isError).toBe(true)
    expect(text).toMatch(/@mui\/material is not installed/)
  })
})
