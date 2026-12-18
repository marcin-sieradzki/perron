import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  EXAMPLES,
  answerMarkdown,
  answerTokens,
  callTool,
  isJsonAnswer,
  readableAnswer,
  connect,
  connectPerron,
  excerpt,
  inputsOf,
  loadTools,
  parseSetup,
  readSetup,
  readSources,
  readTools,
  segments,
  serverCommand,
  showCall,
} from './mcp.ts'
import { readRepoFile } from './repo.ts'

describe('loadTools', () => {
  it('lists every tool the server registers, in its order', async () => {
    const client = await connectPerron()
    const { tools } = await client.listTools()
    const loaded = await loadTools()
    expect(loaded.map((t) => t.name)).toEqual(tools.map((t) => t.name))
    expect(loaded.length).toBeGreaterThan(0)
  })

  it('shows each answer exactly as the server gives it for the call shown', async () => {
    const client = await connectPerron()
    for (const tool of await loadTools()) {
      if (!tool.example) continue
      const again = await callTool(client, tool.name, tool.example.args)
      expect(tool.example).toEqual(again)
    }
  })

  it('gives every example a tool, and every example an answer that is not an error', async () => {
    const loaded = await loadTools()
    for (const name of Object.keys(EXAMPLES)) {
      const tool = loaded.find((t) => t.name === name)
      expect(tool, `EXAMPLES names ${name}, which the server doesn't register`).toBeDefined()
      expect(tool?.example?.isError, `${name}: ${tool?.example?.text}`).toBe(false)
      expect(tool?.example?.text.length).toBeGreaterThan(0)
    }
  })

  it("reads each tool's name, title, description and inputs from the server", async () => {
    const reference = (await loadTools()).find((t) => t.name === 'get_reference')
    expect(reference?.title).toBeTruthy()
    expect(reference?.description).toMatch(/Base UI/)
    expect(reference?.inputs.find((i) => i.name === 'library')).toEqual({
      name: 'library',
      type: '"base-ui" | "mui"',
      required: true,
    })
  })
})

describe('readTools', () => {
  it('shows a new tool with its schema and no example', async () => {
    const server = new McpServer({ name: 'test', version: '0' })
    server.registerTool(
      'count_lines',
      { description: 'Counts lines.', inputSchema: { text: z.string().describe('The text') } },
      ({ text }) => ({ content: [{ type: 'text', text: String(text.split('\n').length) }] }),
    )
    server.registerTool('echo', { inputSchema: { word: z.string() } }, ({ word }) => ({
      content: [{ type: 'text', text: word }],
    }))
    const tools = await readTools(await connect(server), { echo: { word: 'Nørreport' } })
    expect(tools[0]).toMatchObject({
      name: 'count_lines',
      description: 'Counts lines.',
      inputs: [{ name: 'text', type: 'string', required: true, description: 'The text' }],
      schema: { type: 'object', required: ['text'] },
    })
    expect(tools[0].example).toBeUndefined()
    expect(tools[1].example).toEqual({
      args: { word: 'Nørreport' },
      shown: 'echo({ word: "Nørreport" })',
      text: 'Nørreport',
      isError: false,
    })
  })
})

describe('inputsOf', () => {
  it('writes each type in words, with its range or its choices', () => {
    expect(
      inputsOf({
        type: 'object',
        properties: {
          limit: { type: 'integer', minimum: 1, maximum: 10 },
          from: { type: 'number', minimum: 0 },
          library: { type: 'string', enum: ['base-ui', 'mui'] },
          anything: {},
        },
      }).map((i) => i.type),
    ).toEqual(['integer, 1 to 10', 'number, at least 0', '"base-ui" | "mui"', 'any'])
  })
})

describe('showCall', () => {
  it('writes the input as an object literal', () => {
    expect(showCall('search_docs', { query: 'reduced motion', limit: 1 })).toBe(
      'search_docs({ query: "reduced motion", limit: 1 })',
    )
    expect(showCall('ping', {})).toBe('ping()')
  })
})

describe('excerpt', () => {
  it('keeps a short answer whole', () => {
    expect(excerpt('a\nb', 5)).toEqual({ text: 'a\nb', cutLines: 0, cutChars: 0 })
  })

  it('keeps whole lines from the top and counts what it leaves out', () => {
    const text = ['one', 'two', 'three', 'four'].join('\n')
    const cut = excerpt(text, 2)
    expect(cut).toEqual({ text: 'one\ntwo', cutLines: 2, cutChars: '\nthree\nfour'.length })
    expect(text.startsWith(cut.text)).toBe(true)
    expect(cut.text.length + cut.cutChars).toBe(text.length)
  })

  it('stops at a line break before the character limit', () => {
    const cut = excerpt('aaaa\nbbbb\ncccc', 10, 7)
    expect(cut.text).toBe('aaaa')
    expect(cut.cutLines).toBe(2)
  })

  it('splits a single long line at the character limit', () => {
    const cut = excerpt('x'.repeat(30), 10, 10)
    expect(cut).toEqual({ text: 'x'.repeat(10), cutLines: 1, cutChars: 20 })
  })
})

describe('segments', () => {
  it('splits markdown into prose, each run ended by its code', () => {
    const md = 'Install it.\n\n```sh\nnpm i x\n```\n\nThen:\n\n~~~json\n{ "a": 1 }\n~~~\n\nDone.'
    expect(segments(md)).toEqual([
      { prose: 'Install it.', code: { lang: 'sh', text: 'npm i x' } },
      { prose: 'Then:', code: { lang: 'json', text: '{ "a": 1 }' } },
      { prose: 'Done.' },
    ])
  })
})

describe('readSetup', () => {
  it("reads the command and the .mcp.json entry from the server's readme", () => {
    const setup = readSetup()
    expect(setup.intro).toMatch(/^The Perron MCP server/)
    expect(setup.steps.map((s) => s.code?.lang)).toEqual(['sh', 'json'])
    expect(setup.steps[0].code?.text).toBe('npx @mylder/perron-mcp')
    expect(JSON.parse(setup.steps[1].code?.text ?? '')).toHaveProperty('mcpServers.perron')
    expect(setup.notes).toMatch(/@mylder\/perron/)
    expect(setup.toolsIntro).toMatch(/`dir`/)
  })

  it('throws for a readme with no Tools section', () => {
    expect(() => parseSetup('# x\n\nA server.\n\n```sh\nnpx x\n```\n')).toThrow('"Tools"')
  })

  it('keeps every line of the readme it shows', () => {
    const readme = readRepoFile('packages/mcp/README.md')
    const setup = readSetup()
    for (const piece of [setup.intro, setup.notes, ...setup.steps.map((s) => s.code?.text ?? '')])
      expect(readme).toContain(piece)
  })
})

describe('serverCommand', () => {
  it("is the readme's command, as Get started and Agents show it", () => {
    expect(serverCommand()).toBe('npx @mylder/perron-mcp')
    expect(() => serverCommand({ intro: '', steps: [], notes: '', toolsIntro: '' })).toThrow(
      'no shell command',
    )
  })
})

describe('answerTokens', () => {
  it("reads list_tokens' answer as tokens", async () => {
    const tool = (await loadTools()).find((t) => t.name === 'list_tokens')
    const tokens = answerTokens(tool?.example?.text ?? '')
    expect(tokens?.[0]).toMatchObject({
      name: 'color.surface.warning',
      type: 'color',
      cssVar: '--perron-color-surface-warning',
    })
    expect(Object.keys(tokens?.[0].values ?? {})).toEqual(['light', 'dark'])
  })

  it('leaves any other answer alone', () => {
    expect(answerTokens('12 tokens.\n\ncolor.text.primary (color)')).toBeUndefined()
    expect(answerTokens('{"a":1}')).toBeUndefined()
    expect(answerTokens('')).toBeUndefined()
  })
})

describe('readableAnswer', () => {
  it('indents a JSON value the server sent on one line', () => {
    expect(readableAnswer('{"name":"Button","props":[]}')).toBe(
      '{\n  "name": "Button",\n  "props": []\n}',
    )
  })

  it('leaves JSON lines, prose and plain values as they are', () => {
    for (const text of ['{"a":1}\n{"b":2}', 'From Motion', '42'])
      expect(readableAnswer(text)).toBe(text)
  })
})

describe('isJsonAnswer', () => {
  it("reads the component tools' answers as JSON, one value or one a line", async () => {
    const tools = await loadTools()
    const json = (name: string) =>
      isJsonAnswer(tools.find((t) => t.name === name)?.example?.text ?? '')
    expect({ list: json('list_components'), get: json('get_component') }).toEqual({
      list: true,
      get: true,
    })
  })

  it('reads prose, and a line that is not JSON, as no JSON', () => {
    expect(isJsonAnswer('From Motion (docs/foundations/motion.md):\n\n## Durations')).toBe(false)
    expect(isJsonAnswer('{"name":"Button"}\nNo more.')).toBe(false)
    expect(isJsonAnswer('')).toBe(false)
  })
})

describe('answerMarkdown', () => {
  it('decodes references, lowers headings and unlinks relative links', () => {
    expect(answerMarkdown('| a | pixels.&#xA;Also &#38; more |')).toBe(
      '| a | pixels. Also & more |',
    )
    expect(answerMarkdown('## Reduced motion\n### Positioner')).toBe(
      '#### Reduced motion\n#### Positioner',
    )
    expect(answerMarkdown('[Popover](./popover.md) and [MDN](https://developer.mozilla.org)')).toBe(
      'Popover and [MDN](https://developer.mozilla.org)',
    )
  })

  it('leaves a fenced code block as it is', () => {
    const code = '```sh\n# install it\nnpm i [x](./x.md)\n```'
    expect(answerMarkdown(`## Use\n${code}\n# After`)).toBe(`#### Use\n${code}\n#### After`)
    // a shorter or other fence inside does not close it
    const nested = '````md\n```\n# still code\n```\n````'
    expect(answerMarkdown(nested)).toBe(nested)
    expect(answerMarkdown('~~~\n## code\n~~~\n## Prose')).toBe('~~~\n## code\n~~~\n#### Prose')
  })

  it('reads a backtick line with a backtick in its info string as inline code, not a fence', () => {
    expect(answerMarkdown('```js``` is inline\n## Heading\n[x](./x.md)')).toBe(
      '```js``` is inline\n#### Heading\nx',
    )
  })

  it('reduces a relative link whose words wrap onto the next line', () => {
    expect(answerMarkdown('See [the\ndocs](./x.md).')).toBe('See the\ndocs.')
  })

  it('never reads a link across a bracket or a blank line', () => {
    expect(answerMarkdown('Range [0, 1) is half-open.\n\nSee [docs](./x.md).')).toBe(
      'Range [0, 1) is half-open.\n\nSee docs.',
    )
    expect(answerMarkdown('[a\n\nb](./x.md)')).toBe('[a\n\nb](./x.md)')
  })
})

describe('readSources', () => {
  it('names the data and each library the server reads, at their installed versions', async () => {
    const [data, ...libraries] = await readSources()
    expect(data.files).toEqual(
      expect.arrayContaining(['tokens.json', 'docs.json', 'components.json']),
    )
    expect(data.version).toMatch(/^\d+\.\d+\.\d+/)
    expect(libraries.map((l) => l.name)).toEqual(['@base-ui/react', '@mui/material'])
    for (const l of libraries) expect(l.version).toMatch(/^\d+\.\d+\.\d+/)
  })
})
