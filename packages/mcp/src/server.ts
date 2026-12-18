// The Perron MCP server: tokens, docs and components from the data @mylder/perron ships, and the API reference
// of the Base UI and MUI versions installed in the project. The data comes from the project's own
// @mylder/perron when it has one, so the answers match what the app ships, else from the server's.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import {
  findComponent,
  listComponents,
  listed,
  nearestNames,
  type ComponentRecord,
} from './components.ts'
import { findUnit, readUnit, searchDocs, unitsOf, type DocHit, type DocPage } from './docs.ts'
import { getReference, LIBRARIES, type Library } from './reference.ts'
import { packageDir } from './resolve.ts'
import { listTokens, type TokenEntry } from './tokens.ts'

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

/**
 * What the server tells an agent at the start, before it has read a tool: with tool search, the
 * only text besides the tool names, so the words an agent would search for come first.
 */
export const INSTRUCTIONS = `Perron is Mylder's design system: design tokens, components and patterns on Base UI with MUI-shaped APIs, and guidelines for colour, type, space, icons, motion, accessibility and wording. Use these tools whenever you write or review UI in a project that uses @mylder/perron, and before you guess a component, prop, token or CSS value.

- A component or pattern you can name: get_component, for its import line, props, rules and the mistakes agents have made with it.
- One you can't name yet: list_components with what it should do, such as "turn a setting on or off", then get_component.
- A colour, space, size, radius, duration or type style: list_tokens with words or a type. Use the CSS custom property it gives, never a raw value.
- How something should look, move, read or behave (foundations, content design, the glossary, the component contract, a spec): search_docs.
- A Base UI or MUI API: get_reference, which reads the version installed in the project, before any hosted docs, which describe the latest release.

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
        "Perron's design tokens: name, type, CSS custom property, value in each theme (light, dark), the token it aliases, reduced-motion overrides and what it is for. Filter by words in the name, CSS property or description, such as `surface warning`, and by type, such as `color`; with no filter it lists the names only.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe('Words that must all appear in the name or description'),
        type: z
          .string()
          .optional()
          .describe('A DTCG type: color, dimension, duration, typography…'),
        dir: dirInput,
      },
      annotations: { readOnlyHint: true },
    },
    ({ query, type, dir }) => {
      const found = listTokens(data<TokenEntry[]>('tokens', dir ?? cwd), query, type)
      // Unfiltered, the whole set is names only: the values of 245 tokens would flood the context.
      if (!query && !type)
        return text(
          `${found.length} tokens. Filter by words or type for their values.\n\n${found.map((t) => `${t.name} (${t.type})`).join('\n')}`,
        )
      if (!found.length)
        return error(
          `No token matches${query ? ` "${query}"` : ''}${type ? ` of type ${type}` : ''}.`,
        )
      return text(found.map((t) => JSON.stringify(t)).join('\n'))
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
          .max(10)
          .optional()
          .describe('Sections to return, 3 by default'),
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
      const { hits, more } = searchDocs(pages, query, limit)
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
        "Perron's components and patterns, one JSON line each: name, layer, category, status, its successor when deprecated, and what it is in one sentence. Filter by words, such as `turn a setting on or off`, which keeps the entries that hold any of them, ranked by how well they match, and by layer and category, such as `Inputs`. Then ask `get_component` for the one to use.",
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
        dir: dirInput,
      },
      annotations: { readOnlyHint: true },
    },
    ({ query, layer, category, dir }) => {
      const records = data<ComponentRecord[]>('components', dir ?? cwd)
      const found = listComponents(records, query, layer, category)
      if (!found.length)
        return error(
          `No ${layer ?? 'component or pattern'}${category ? ` in ${category}` : ''} matches${query ? ` "${query}"` : ''}.`,
        )
      return text(found.map((r) => JSON.stringify(listed(r))).join('\n'))
    },
  )

  server.registerTool(
    'get_component',
    {
      title: 'Get a Perron component',
      description:
        "Everything a caller needs to use a Perron component or pattern, as JSON: what it is, its import line, when to use it and which entries to use instead, its props with their types, defaults, descriptions and deprecations, the rules of its Do and don't, each with an id such as `DD-2`, a level (`must`, or `should`, which a reason may break) and what checks it (`types`, the compiler, or `review`, nothing but you), the mistakes agents have made with it, and its docs page.",
      inputSchema: {
        name: z.string().describe('The component or pattern, such as `Button` or `DepartureRow`'),
        dir: dirInput,
      },
      annotations: { readOnlyHint: true },
    },
    ({ name, dir }) => {
      const records = data<ComponentRecord[]>('components', dir ?? cwd)
      const record = findComponent(records, name)
      if (!record)
        return error(
          `No component or pattern is named "${name}". The nearest: ${nearestNames(records, name).join(', ')}.`,
        )
      return text(JSON.stringify(record, null, 2))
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
