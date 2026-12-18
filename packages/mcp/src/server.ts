// The Perron MCP server: tokens, docs and components from the data @mylder/perron ships, and the API reference
// of the Base UI and MUI versions installed in the project. The data comes from the project's own
// @mylder/perron when it has one, so the answers match what the app ships, else from the server's.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import {
  concise,
  findComponent,
  listComponents,
  listed,
  nearestNames,
  type ComponentRecord,
} from './components.ts'
import { findUnit, readUnit, searchDocs, unitsOf, type DocHit, type DocPage } from './docs.ts'
import { findExport, otherExports, partsOf } from './exports.ts'
import { getReference, LIBRARIES, type Library } from './reference.ts'
import { packageDir } from './resolve.ts'
import { AUDIT_CHARS, auditCode, auditSchema, LANGUAGES, type Audit } from './audit.ts'
import { componentSchema, listedComponentSchema, page, tokenSchema } from './schemas.ts'
import { listTokens, partialTokens, type TokenEntry } from './tokens.ts'

const require = createRequire(import.meta.url)
const read = new Map<string, { mtime: number; value: unknown }>()
/** The project's data file `name`, read again whenever it changes, so a rebuilt token shows. */
function data<T>(name: string, cwd: string): T {
  const project = packageDir('@mylder/perron', cwd)
  const own = project && join(project, 'data', `${name}.json`)
  const file = own && existsSync(own) ? own : require.resolve(`@mylder/perron/data/${name}.json`)
  const mtime = statSync(file).mtimeMs
  const cached = read.get(file)
  if (cached?.mtime === mtime) return cached.value as T
  const value = JSON.parse(readFileSync(file, 'utf8')) as T
  read.set(file, { mtime, value })
  return value
}

/** The input every tool takes: the project to read, for an agent working in another checkout. */
const dirInput = z
  .string()
  .optional()
  .describe(
    "The project folder to read from, as an absolute path, such as the git worktree you work in; the server's own project by default",
  )
const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  .version as string

/** A rule's words ending in a full stop, as one of two in a line. */
const sentence = (t: string) => (/[.!?)]$/.test(t) ? t : `${t}.`)

/** An audit as an agent reads it: findings first, then the checks left to it. */
function showAudit(audit: Audit, language: string) {
  const found = audit.findings.map(
    (f) => `${f.line ? `${f.line}:${f.column} ` : ''}${f.severity} ${f.rule}: ${f.message}`,
  )
  const checks = audit.checklist.map(
    (c) => `- [ ] ${c.id} (${c.level}). Do: ${sentence(c.do)} Don't: ${sentence(c.dont)}`,
  )
  const head =
    language === 'css'
      ? `${audit.findings.length ? `${audit.findings.length} findings` : 'No findings'} against Perron's token rules.`
      : `Uses ${audit.entries.join(', ') || 'no Perron component or pattern'}. ${audit.findings.length ? `${audit.findings.length} findings` : 'No findings'}; ${audit.checklist.length} rules only a reader can check.`
  return [
    head,
    ...(found.length ? ['', ...found] : []),
    ...(checks.length ? ['', 'Read the code against each:', ...checks] : []),
    ...audit.notes.map((n) => `\nNote: ${n}`),
  ].join('\n')
}

/**
 * Items as JSON lines, and, when more matched than are shown, a last line that says how many and
 * where the next page starts.
 */
function lines(items: unknown[], total: number, offset: number, next: number | undefined) {
  const body = items.map((i) => JSON.stringify(i)).join('\n')
  return next === undefined
    ? body
    : `${body}\n${JSON.stringify({ shown: `${offset + 1}-${offset + items.length}`, total, nextOffset: next })}`
}

/**
 * What the server tells an agent at the start, before it has read a tool: with tool search, the
 * only text besides the tool names, so the words an agent would search for come first.
 */
export const INSTRUCTIONS = `Perron is Mylder's design system: design tokens, components and patterns on Base UI with MUI-shaped APIs, and guidelines for colour, type, space, icons, motion, accessibility and wording. Use these tools whenever you write or review UI in a project that uses @mylder/perron, and before you guess a component, prop, token or CSS value.

- A component or pattern you can name, a part used with one such as Segment, or PerronProvider: get_component, for its import line, props, rules and the mistakes agents have made with it; format "concise" when you need only the import, props and rules.
- One you can't name yet: list_components with what it should do, such as "turn a setting on or off", then get_component.
- A colour, space, size, radius, duration or type style: list_tokens with words or a type. Use the CSS custom property it gives, never a raw value.
- How something should look, move, read or behave (foundations, content design, the glossary, the component contract, a spec): search_docs.
- Code you wrote or were given to review: audit_code, for CSS against the token rules, deprecated imports, and the rules of each Perron entry it uses to check by reading.
- A Base UI or MUI API: get_reference, which reads the version installed in the project, before any hosted docs, which describe the latest release.

A list that is cut ends with a line giving nextOffset: pass it as offset for the rest.

Never invent a token, prop or component. When nothing fits, say so and name the nearest, rather than writing a value or a component of your own.

Every tool takes dir, the absolute path of the project you work in, such as a git worktree. Pass it: the answers then come from that project's installed @mylder/perron, so they match what it ships; without it they come from the server's own project.`

/** A hit as an agent reads it: where it is from, its text, and how to read the rest of it. */
function showHit(hit: DocHit) {
  const notes = [
    hit.cut &&
      `Cut at ${hit.cut.at} of ${hit.cut.length} characters: read on with search_docs({ section: "${hit.id}", offset: ${hit.cut.at} }).`,
    hit.part &&
      `Part ${hit.part.n} of ${hit.part.of} of ${hit.heading}; the others are sections "${hit.id.replace(/~\d+$/, '')}~1" to "~${hit.part.of}".`,
    !hit.cut && !hit.part && `Section "${hit.id}".`,
  ].filter(Boolean)
  return `From ${hit.page} (${hit.path}):\n\n${hit.text}\n\n(${notes.join(' ')})`
}

const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] })
const error = (t: string) => ({ ...text(t), isError: true })

export interface Options {
  /** Where the project's node_modules are found from */
  cwd?: string
}

export function createServer({ cwd = process.cwd() }: Options = {}) {
  // read once now, so a project without the data fails at start rather than at the first call
  data<TokenEntry[]>('tokens', cwd)
  data<DocPage[]>('docs', cwd)
  data<ComponentRecord[]>('components', cwd)
  const server = new McpServer({ name: 'perron', version }, { instructions: INSTRUCTIONS })

  server.registerTool(
    'list_tokens',
    {
      title: 'List Perron tokens',
      description:
        "Perron's design tokens: name, type, CSS custom property, value in each theme (light, dark), the token it aliases, reduced-motion overrides and what it is for. Filter by words in the name, CSS property or description, such as `surface warning`, and by type, such as `color`; with no filter it lists the names only. A query no token holds every word of answers with the tokens that hold some, marked partial. One JSON line per token, 50 at a time: a last line with `nextOffset` says there are more.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe('Words that must all appear in the name or description'),
        type: z
          .string()
          .optional()
          .describe('A DTCG type: color, dimension, duration, typography…'),
        limit: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe('Tokens to return, 50 by default and 300 at most'),
        offset: z.number().int().min(0).optional().describe('Tokens to skip, for the next page'),
        dir: dirInput,
      },
      outputSchema: page(tokenSchema),
      annotations: { readOnlyHint: true },
    },
    ({ query, type, limit = 50, offset = 0, dir }) => {
      const tokens = data<TokenEntry[]>('tokens', dir ?? cwd)
      const found = listTokens(tokens, query, type)
      // Unfiltered, the whole set is names only: the values of every token would flood the context.
      if (!query && !type)
        return {
          ...text(
            `${found.length} tokens. Filter by words or type for their values.\n\n${found.map((t) => `${t.name} (${t.type})`).join('\n')}`,
          ),
          structuredContent: { items: [], total: found.length, offset: 0 },
        }
      const partial = !found.length && query ? partialTokens(tokens, query, type).slice(0, 10) : []
      const matched = found.length ? found : partial
      if (!matched.length)
        return error(
          `No token matches${query ? ` "${query}"` : ''}${type ? ` of type ${type}` : ''}. For which token a use takes, search_docs${query ? `({ query: "${query}" })` : ''} reads the foundation pages.`,
        )
      const shown = matched.slice(offset, offset + Math.min(limit, 300))
      const next = offset + shown.length < matched.length ? offset + shown.length : undefined
      const match = partial.length ? ('partial' as const) : ('all' as const)
      const lead = partial.length
        ? `No token holds every word of "${query}". These hold some of them: check their descriptions, and search_docs({ query: "${query}" }) for the rule on which to use.\n`
        : ''
      return {
        ...text(lead + lines(shown, matched.length, offset, next)),
        structuredContent: {
          items: shown,
          total: matched.length,
          offset,
          ...(next !== undefined && { nextOffset: next }),
          match,
        },
      }
    },
  )

  server.registerTool(
    'search_docs',
    {
      title: 'Search Perron docs',
      description:
        "Search Perron's foundation pages (colour, type, space, icons, motion, data states, the map…), content design (the words Mylder shows), the glossary, the component contract and spec template, and the component and pattern specs. Returns the best matching sections, best first, each at most 4,000 characters; a longer section comes in parts. Each hit ends with the `section` id that reads the rest of it.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe('What to look for, such as `reduced motion` or `delay wording`'),
        limit: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe('Sections to return, 3 by default and 10 at most'),
        section: z
          .string()
          .optional()
          .describe(
            'Instead of a query, read one section by the id a hit gave, such as `docs/foundations/motion.md#reduced-motion`',
          ),
        offset: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe('With `section`: the character to read on from, which a cut hit names'),
        dir: dirInput,
      },
      annotations: { readOnlyHint: true },
    },
    ({ query, limit, section, offset, dir }) => {
      const pages = data<DocPage[]>('docs', dir ?? cwd)
      if (section) {
        const unit = findUnit(pages, section)
        if (!unit) {
          const page = section.split('#')[0]
          const onPage = pages.find((p) => p.path === page)
          return error(
            onPage
              ? `No section of ${page} has the id "${section}". Its sections: ${unitsOf(onPage)
                  .map((u) => u.id)
                  .join(', ')}.`
              : `No page is at "${page}". Search with \`query\` to find a section's id.`,
          )
        }
        if ((offset ?? 0) >= unit.text.length)
          return error(
            `Section "${section}" is ${unit.text.length} characters long; offset ${offset} is past its end.`,
          )
        return text(showHit(readUnit(unit, offset ?? 0)))
      }
      if (!query?.trim()) return error('Give a `query` to search, or a `section` id to read.')
      const { hits, more } = searchDocs(pages, query, limit && Math.min(limit, 10))
      if (!hits.length) return error(`No section matches "${query}".`)
      const tail = more.length
        ? `\n\n---\n\nMore matches, left out to keep this answer short:\n${more.map((u) => `- ${u.heading}: section "${u.id}"`).join('\n')}`
        : ''
      return text(hits.map(showHit).join('\n\n---\n\n') + tail)
    },
  )

  server.registerTool(
    'list_components',
    {
      title: 'List Perron components',
      description:
        "Perron's components and patterns, one JSON line each: name, layer, category, status, its successor when deprecated, and what it is in one sentence. Filter by words, such as `turn a setting on or off`, which keeps the entries that hold any of them, ranked by how well they match, and by layer and category, such as `Inputs`. A query answers with the best 10, every entry without one; a last line with `nextOffset` says there are more. Then ask `get_component` for the one to use.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe('Words to look for in the name, the category, the summary and when to use it'),
        layer: z.enum(['component', 'pattern']).optional(),
        category: z
          .string()
          .optional()
          .describe('A category, such as Actions, Inputs or Overlays for a component'),
        limit: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe('Entries to return: 10 with a query, all of them without; 200 at most'),
        offset: z.number().int().min(0).optional().describe('Entries to skip, for the next page'),
        dir: dirInput,
      },
      outputSchema: page(listedComponentSchema),
      annotations: { readOnlyHint: true },
    },
    ({ query, layer, category, limit, offset = 0, dir }) => {
      const records = data<ComponentRecord[]>('components', dir ?? cwd)
      const found = listComponents(records, query, layer, category)
      if (!found.length)
        return error(
          `No ${layer ?? 'component or pattern'}${category ? ` in ${category}` : ''} matches${query ? ` "${query}"` : ''}.`,
        )
      const count = Math.min(limit ?? (query ? 10 : found.length), 200)
      const shown = found.slice(offset, offset + count).map(listed)
      const next = offset + shown.length < found.length ? offset + shown.length : undefined
      return {
        ...text(lines(shown, found.length, offset, next)),
        structuredContent: {
          items: shown,
          total: found.length,
          offset,
          ...(next !== undefined && { nextOffset: next }),
        },
      }
    },
  )

  server.registerTool(
    'get_component',
    {
      title: 'Get a Perron component',
      description:
        "Everything a caller needs to use a Perron component or pattern, as JSON: what it is, its import line, when to use it and which entries to use instead, its props with their types, defaults, descriptions and deprecations, the rules of its Do and don't, each with an id such as `DD-2`, a level (`must`, or `should`, which a reason may break) and what checks it (`types`, the compiler, or `review`, nothing but you), the mistakes agents have made with it, its docs page, and the parts it is used with, such as SegmentedControl's `Segment`, with their import lines. It also answers for a part or another export of @mylder/perron, such as `Segment` or `PerronProvider`: what it is, its import line, the entry it is part of and its props. `format: concise` gives only what using one already chosen needs: status, import, props without descriptions, `must` rules, the mistakes and the docs page.",
      inputSchema: {
        name: z.string().describe('The component or pattern, such as `Button` or `DepartureRow`'),
        format: z
          .enum(['full', 'concise'])
          .optional()
          .describe(
            '`full` by default; `concise` for status, import, props, `must` rules and notes',
          ),
        dir: dirInput,
      },
      outputSchema: { component: componentSchema },
      annotations: { readOnlyHint: true },
    },
    ({ name, format = 'full', dir }) => {
      const records = data<ComponentRecord[]>('components', dir ?? cwd)
      const project = dir ?? cwd
      const entries = records.map((r) => r.name)
      const record = findComponent(records, name)
      if (!record) {
        // a part used with an entry, such as Segment, or the app's own, such as PerronProvider
        const other = findExport(project, name.trim(), entries)
        if (other) {
          const answer =
            format === 'concise'
              ? {
                  ...other,
                  props: other.props.map((p) => ({ ...p, description: undefined })),
                }
              : other
          return { ...text(JSON.stringify(answer)), structuredContent: { component: answer } }
        }
        const nearest = nearestNames(
          [
            ...records,
            ...otherExports(project, entries).map((n) => ({ name: n }) as ComponentRecord),
          ],
          name,
        )
        return error(
          `No component, pattern or other export of @mylder/perron is named "${name}". The nearest: ${nearest.join(', ')}.`,
        )
      }
      const parts = partsOf(project, record.name, entries)
      const answer = {
        ...(format === 'concise' ? concise(record) : record),
        ...(parts.length && { parts }),
      }
      return { ...text(JSON.stringify(answer)), structuredContent: { component: answer } }
    },
  )

  server.registerTool(
    'audit_code',
    {
      title: 'Audit code against Perron',
      description:
        "Check one file's code against Perron's rules before you hand it over. CSS goes through the stylelint config @mylder/perron ships: raw colours, lengths, durations and fonts where a --perron-* token belongs, and token rules such as no fallback in var(). TSX and JSX are read for the Perron components and patterns they import: a deprecated one is a finding, with what replaces it; so is a prop a component or part needs and lacks, a deprecated prop, and a raw value in an inline `style`, and a prop a component doesn't list is a warning. The rules of each that only a reader can check come back as a checklist, ids such as `Button/DD-4`, to read the code against. Pass the code itself, at most 200,000 characters.",
      inputSchema: {
        code: z.string().describe("The file's code"),
        language: z
          .enum(LANGUAGES)
          .describe(
            '`css` for a stylesheet or CSS module; `tsx`, `jsx`, `ts` or `js` for a script',
          ),
        dir: dirInput,
      },
      outputSchema: auditSchema,
      annotations: { readOnlyHint: true },
    },
    async ({ code, language, dir }) => {
      if (code.length > AUDIT_CHARS)
        return error(
          `The code is ${code.length} characters; audit_code takes at most ${AUDIT_CHARS}, one file. Audit it in parts.`,
        )
      const records = data<ComponentRecord[]>('components', dir ?? cwd)
      const audit = await auditCode(code, language, records, dir ?? cwd)
      return { ...text(showAudit(audit, language)), structuredContent: { ...audit } }
    },
  )

  server.registerTool(
    'get_reference',
    {
      title: 'Get a Base UI or MUI API reference',
      description:
        'The API reference of a Base UI or MUI component, from the docs bundled in the version installed in this project: props, data attributes, state and types. Name a part, such as `Positioner` for Base UI or `NativeSelect` for MUI, to get only that part.',
      inputSchema: {
        library: z.enum(Object.keys(LIBRARIES) as [Library, ...Library[]]),
        component: z.string().describe('The component, such as `Select` or `TextField`'),
        part: z.string().optional().describe('One part, such as `Positioner`'),
        dir: dirInput,
      },
      annotations: { readOnlyHint: true },
    },
    ({ library, component, part, dir }) => {
      const result = getReference(dir ?? cwd, library, component, part)
      return 'error' in result ? error(result.error) : text(result.text)
    },
  )

  return server
}
