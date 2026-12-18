// audit_code: an app's code against Perron's rules. CSS goes through the stylelint config
// @mylder/perron ships, the token rules of its own CSS gate. TSX and JSX are read for the Perron
// entries they import, which gives the deprecated ones as findings and the `review` rules of the
// rest as a checklist, the checks only a reader can make, and their JSX for what the parser can
// check: props a component needs and lacks, deprecated and unknown props, and inline styles.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { ComponentRecord } from './components.ts'
import { z } from 'zod'
import { findExport } from './exports.ts'
import { readJsx, type StyleDeclaration, type Used } from './jsx.ts'
import { packageDir } from './resolve.ts'

const require = createRequire(import.meta.url)

/** The most code one call audits: a file, not a project. */
export const AUDIT_CHARS = 200_000

export const LANGUAGES = ['css', 'tsx', 'jsx', 'ts', 'js'] as const
export type Language = (typeof LANGUAGES)[number]

export interface Finding {
  /** What found it: the stylelint rule, or `perron/deprecated` */
  rule: string
  severity: 'error' | 'warning'
  message: string
  line?: number
  column?: number
}

export interface Check {
  /** The rule's id with its entry's name, such as `Button/DD-4` */
  id: string
  level: 'must' | 'should'
  do: string
  dont: string
}

export interface Audit {
  /** The Perron entries the code imports, in the order it imports them */
  entries: string[]
  /** What is certainly against a rule */
  findings: Finding[]
  /** The rules of the entries used that nothing but a reader checks: read the code against each */
  checklist: Check[]
  /** What the audit could not read, such as a namespace import */
  notes: string[]
}

/**
 * The stylelint config of the project's own @mylder/perron, so the rules match the tokens it
 * ships, else the server's. Loaded from a file Perron generates, never from the project's own
 * stylelint config, so no code of the project runs.
 */
async function perronConfig(cwd: string) {
  const project = packageDir('@mylder/perron', cwd)
  const own = project && join(project, 'tokens/generated/stylelint.js')
  const file = own && existsSync(own) ? own : require.resolve('@mylder/perron/stylelint')
  const config = (await import(pathToFileURL(file).href)) as { default: object }
  return config.default
}

/** A length in the viewport's units, such as `100dvh`: `vh`, `svh`, `dvw`, `vmin`… */
const VIEWPORT_LENGTH = /^(?:-?[\d.]+)?[sld]?v(?:w|h|i|b|min|max)\b/

/**
 * What to do about a finding: a viewport length has no token to read (docs/other-libraries.md),
 * so it stays, behind a disable comment that gives the reason, where the rule says to read one.
 */
const isViewport = (rule: string, source: string) =>
  rule === 'unit-disallowed-list' && VIEWPORT_LENGTH.test(source)

function adviceOn(rule: string, message: string, source: string) {
  if (!isViewport(rule, source)) return message
  return "No token holds the screen's size: keep this viewport length if the layout needs it, behind `/* stylelint-disable-next-line unit-disallowed-list */` and a comment that says why."
}

/** Line `n` of `code`, from 1. */
const lineOf = (code: string, n: number) => code.split('\n')[n - 1] ?? ''

async function auditCss(code: string, cwd: string): Promise<Finding[]> {
  const { default: stylelint } = await import('stylelint')
  const { results } = await stylelint.lint({ code, config: await perronConfig(cwd) })
  return results.flatMap((r) => [
    ...r.warnings.map((w) => ({
      rule: w.rule,
      // a viewport length may stay: a warning to justify, not an error to fix
      severity: isViewport(w.rule, lineOf(code, w.line).slice(w.column - 1))
        ? ('warning' as const)
        : w.severity,
      // stylelint adds the rule's name in brackets; the finding names it already
      message: adviceOn(
        w.rule,
        w.text.replace(` (${w.rule})`, ''),
        lineOf(code, w.line).slice(w.column - 1),
      ),
      line: w.line,
      column: w.column,
    })),
    ...r.parseErrors.map((e) => ({
      rule: 'CssSyntaxError',
      severity: 'error' as const,
      message: e.text,
      line: e.line,
      column: e.column,
    })),
  ])
}

/** Inline styles' declarations through the same config, each finding where its value is. */
async function auditStyles(styles: StyleDeclaration[], cwd: string): Promise<Finding[]> {
  const css = `x {\n${styles.map((d) => `  ${d.css};`).join('\n')}\n}`
  const found = await auditCss(css, cwd)
  return found
    .filter((f) => f.line && f.line > 1 && f.line <= styles.length + 1)
    .map((f) => {
      const d = styles[f.line! - 2]
      return {
        ...f,
        message: `Inline style \`${d.css}\`: ${f.message}`,
        line: d.line,
        column: d.column,
      }
    })
}

const IMPORT = /import\s+(type\s+)?\{([^}]*)\}\s*from\s*['"](@mylder\/perron(?:\/[\w.-]+)?)['"]/g
const NAMESPACE = /import\s+\*\s+as\s+(\w+)\s+from\s*['"](@mylder\/perron(?:\/[\w.-]+)?)['"]/g

/** The line and column of `index` in `code`, from 1. */
function position(code: string, index: number) {
  const before = code.slice(0, index).split('\n')
  return { line: before.length, column: before.at(-1)!.length + 1 }
}

function auditScript(
  code: string,
  records: ComponentRecord[],
  cwd: string,
): Omit<Audit, 'checklist'> & {
  used: ComponentRecord[]
  locals: Map<string, Used>
} {
  const used: ComponentRecord[] = []
  const locals = new Map<string, Used>()
  const findings: Finding[] = []
  const notes: string[] = []
  const entries = records.map((r) => r.name)
  for (const m of code.matchAll(IMPORT)) {
    if (m[1]) continue // a type import renders nothing
    for (const spec of m[2].split(',')) {
      if (spec.trim().startsWith('type ')) continue
      const [name, local = name] = spec.trim().split(/\s+as\s+/)
      // only an exact name: findComponent's kebab and lower case would turn `select` into Select
      const record = name && records.find((r) => r.name === name)
      if (!record) {
        // a part, such as Segment, is checked against the props it declares
        const part = name && /^[A-Z]/.test(name) ? findExport(cwd, name, entries) : undefined
        if (part && part.kind === 'component') locals.set(local, part)
        continue
      }
      locals.set(local, record)
      if (used.includes(record)) continue
      used.push(record)
      if (record.status === 'deprecated')
        findings.push({
          rule: 'perron/deprecated',
          severity: 'error',
          message: `${record.name} is deprecated${record.replacedBy ? `: use ${record.replacedBy}` : ''}.`,
          ...position(code, m.index),
        })
    }
  }
  for (const m of code.matchAll(NAMESPACE))
    notes.push(
      `\`import * as ${m[1]} from '${m[2]}'\` hides which entries the code uses: import them by name to have their rules checked.`,
    )
  return { entries: used.map((r) => r.name), findings, notes, used, locals }
}

/** The `review` rules of the entries, each once, `must` before `should`. */
function checklistOf(used: ComponentRecord[]): Check[] {
  return used
    .flatMap((r) =>
      r.rules
        .filter((rule) => rule.checkedBy === 'review')
        .map((rule) => ({
          id: `${r.name}/${rule.id}`,
          level: rule.level,
          do: rule.do,
          dont: rule.dont,
        })),
    )
    .sort((a, b) => Number(a.level === 'should') - Number(b.level === 'should'))
}

/** The code checked against Perron's rules for its language. */
export async function auditCode(
  code: string,
  language: Language,
  records: ComponentRecord[],
  cwd: string,
): Promise<Audit> {
  if (language === 'css')
    return { entries: [], findings: await auditCss(code, cwd), checklist: [], notes: [] }
  const { used, locals, ...rest } = auditScript(code, records, cwd)
  const jsx = readJsx(code, language, locals)
  const inline = jsx.styles.length ? await auditStyles(jsx.styles, cwd) : []
  const findings = [...rest.findings, ...jsx.findings, ...inline].sort(
    (a, b) => (a.line ?? 0) - (b.line ?? 0) || (a.column ?? 0) - (b.column ?? 0),
  )
  return { ...rest, findings, checklist: checklistOf(used) }
}

/** What audit_code finds: the entries used, the findings, the checklist and what it could not read. */
export const auditSchema = {
  entries: z.array(z.string()),
  findings: z.array(
    z.object({
      rule: z.string(),
      severity: z.enum(['error', 'warning']),
      message: z.string(),
      line: z.number().int().optional(),
      column: z.number().int().optional(),
    }),
  ),
  checklist: z.array(
    z.object({
      id: z.string(),
      level: z.enum(['must', 'should']),
      do: z.string(),
      dont: z.string(),
    }),
  ),
  notes: z.array(z.string()),
}
