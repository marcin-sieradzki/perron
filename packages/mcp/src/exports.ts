// What @mylder/perron exports besides its registry entries: the parts a component is used with,
// such as SegmentedControl's Segment, and the app's own pieces, such as PerronProvider. Read from
// the installed package's type declarations, so they match the version the project has, with the
// TypeScript parser: the names, what each is for and its props, never by running any code.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import ts from 'typescript'
import { packageDir } from './resolve.ts'

const require = createRequire(import.meta.url)

/** One prop of an export's props type, as get_component gives a component's. */
export interface ExportProp {
  name: string
  type: string
  optional: boolean
  default?: string
  description: string
  deprecated?: string
}

/** A component, hook or function @mylder/perron exports, as get_component answers for one. */
export interface ExportRecord {
  name: string
  kind: 'component' | 'hook' | 'function'
  /** What it is, from its doc comment */
  summary: string
  import: string
  /** The registry entries declared in the same module, which it is used with */
  partOf: string[]
  /** What its props type extends, as written */
  extends: string[]
  props: ExportProp[]
}

/** One entry point: its import path and its file, in the package's declarations or its source. */
const ENTRIES = [
  { from: '@mylder/perron', files: ['dist/index.d.ts', 'src/index.ts'] },
  { from: '@mylder/perron/patterns', files: ['dist/patterns.d.ts', 'src/patterns.ts'] },
]

/** The folder of the project's @mylder/perron, else the server's own. */
function perronDir(cwd: string) {
  // the stylelint config is tokens/generated/stylelint.js in the package
  return (
    packageDir('@mylder/perron', cwd) ??
    resolve(dirname(require.resolve('@mylder/perron/stylelint')), '../..')
  )
}

/** The module a relative re-export names, as a file that exists beside `from`. */
function moduleFile(from: string, specifier: string) {
  const base = resolve(dirname(from), specifier)
  const stem = base.replace(/\.(tsx?|jsx?)$/, '')
  return [`${stem}.d.ts`, `${stem}.tsx`, `${stem}.ts`, base].find((f) => existsSync(f))
}

const sourceOf = (file: string) =>
  ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)

const exported = (node: ts.Node) =>
  ts.canHaveModifiers(node) &&
  !!ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)

/** A node's doc comment, its text and its tags by name. */
function docOf(node: ts.Node) {
  const docs = ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc)
  const doc = docs.at(-1)
  const text = (c: ts.JSDoc['comment']) =>
    (typeof c === 'string' ? c : (c ?? []).map((p) => p.getText()).join('')).replace(/\s+/g, ' ')
  const tags = new Map((doc?.tags ?? []).map((t) => [t.tagName.text, text(t.comment).trim()]))
  return { text: text(doc?.comment).trim(), tags }
}

interface Declared {
  name: string
  file: string
  from: string
  node: ts.Node
}

/** Every value a file declares and exports by name, as written in it. */
function declaredIn(source: ts.SourceFile) {
  const out: { name: string; node: ts.Node }[] = []
  for (const s of source.statements) {
    if (!exported(s)) continue
    if (ts.isFunctionDeclaration(s) && s.name) out.push({ name: s.name.text, node: s })
    if (ts.isVariableStatement(s))
      for (const d of s.declarationList.declarations)
        if (ts.isIdentifier(d.name)) out.push({ name: d.name.text, node: s })
  }
  return out
}

/** Every value export of the package's entry points, with the module that declares it. */
function exportsOf(dir: string): Declared[] {
  const out: Declared[] = []
  const seen = new Set<string>()
  for (const entry of ENTRIES) {
    const file = entry.files.map((f) => join(dir, f)).find((f) => existsSync(f))
    if (!file) continue
    for (const s of sourceOf(file).statements) {
      if (!ts.isExportDeclaration(s) || s.isTypeOnly || !s.moduleSpecifier) continue
      const target = moduleFile(file, (s.moduleSpecifier as ts.StringLiteral).text)
      if (!target) continue
      const declared = declaredIn(sourceOf(target))
      const names =
        s.exportClause && ts.isNamedExports(s.exportClause)
          ? s.exportClause.elements.filter((e) => !e.isTypeOnly).map((e) => e.name.text)
          : declared.map((d) => d.name)
      for (const name of names) {
        const node = declared.find((d) => d.name === name)?.node
        if (!node || seen.has(name)) continue
        seen.add(name)
        out.push({ name, file: target, from: entry.from, node })
      }
    }
  }
  return out
}

const cache = new Map<string, { mtime: number; value: Declared[] }>()

/** The package's exports, read again when its entry point changes. */
function exportsCached(cwd: string) {
  const dir = perronDir(cwd)
  const entry = ENTRIES[0].files.map((f) => join(dir, f)).find((f) => existsSync(f))
  if (!entry) return []
  const mtime = statSync(entry).mtimeMs
  const hit = cache.get(dir)
  if (hit?.mtime === mtime) return hit.value
  const value = exportsOf(dir)
  cache.set(dir, { mtime, value })
  return value
}

/** The props of interface `name` in `source`: its members with their types and doc comments. */
function propsOf(source: ts.SourceFile, name: string) {
  const type = source.statements.find(
    (s): s is ts.InterfaceDeclaration => ts.isInterfaceDeclaration(s) && s.name.text === name,
  )
  if (!type) return undefined
  const props = type.members.filter(ts.isPropertySignature).map((m) => {
    const { text, tags } = docOf(m)
    const fallback = tags.get('default')
    const deprecated = tags.get('deprecated')
    return {
      name: m.name.getText(),
      type: m.type?.getText().replace(/\s+/g, ' ') ?? 'unknown',
      optional: !!m.questionToken,
      ...(fallback !== undefined && { default: fallback }),
      description: text,
      ...(deprecated !== undefined && { deprecated }),
    }
  })
  const extended = (type.heritageClauses ?? []).flatMap((h) =>
    h.types.map((t) => t.getText().replace(/\s+/g, ' ')),
  )
  return { props, extends: extended }
}

/** `export` as get_component answers it, with the registry entries declared beside it. */
function recordOf(d: Declared, entries: string[], all: Declared[]): ExportRecord {
  const source = d.node.getSourceFile()
  const props = propsOf(source, `${d.name}Props`)
  const kind = /^use[A-Z]/.test(d.name) ? 'hook' : /^[A-Z]/.test(d.name) ? 'component' : 'function'
  return {
    name: d.name,
    kind,
    summary: docOf(d.node).text,
    import: `import { ${d.name} } from '${d.from}'`,
    partOf: all.filter((o) => o.file === d.file && entries.includes(o.name)).map((o) => o.name),
    extends: props?.extends ?? [],
    props: props?.props ?? [],
  }
}

/** The export named `name`, exactly, when it is not a registry entry; undefined otherwise. */
export function findExport(cwd: string, name: string, entries: string[]) {
  if (entries.includes(name)) return undefined
  const all = exportsCached(cwd)
  const d = all.find((e) => e.name === name)
  return d && recordOf(d, entries, all)
}

/** The other exports declared beside entry `name`, such as SegmentedControl's Segment. */
export function partsOf(cwd: string, name: string, entries: string[]) {
  const all = exportsCached(cwd)
  const own = all.find((e) => e.name === name)
  if (!own) return []
  return all
    .filter((e) => e.file === own.file && e.name !== name && !entries.includes(e.name))
    .map((e) => ({ name: e.name, import: `import { ${e.name} } from '${e.from}'` }))
}

/** Every export that is not a registry entry, by name: for the nearest names of a miss. */
export function otherExports(cwd: string, entries: string[]) {
  return exportsCached(cwd)
    .map((e) => e.name)
    .filter((n) => !entries.includes(n))
}
