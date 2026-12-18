// Turns Perron's DTCG 2025.10 token files into CSS custom properties, a typed TS module and a
// Penpot import file. Pure functions only; scripts/build-tokens.ts does the file I/O.
import { PACKAGE } from './paths.ts'
import { inlinePointers, validateSources } from './spec.ts'

type Json = { [key: string]: unknown }

export interface Token {
  /** Dot path, for example `color.text.primary` */
  name: string
  type: string
  value: unknown
  /**
   * What the token is for. A deprecated token's opens with "Deprecated:" and its `$deprecated`
   * text, so every table, data file and design file that shows the description shows that too.
   */
  description?: string
  /** `$deprecated`: `true`, or what to use instead */
  deprecated?: true | string
  extensions?: Json
}

export interface TokenSources {
  resolver: Json
  /** File contents keyed by the `$ref` used in the resolver */
  files: Record<string, Json>
}

export interface ResolvedTokens {
  /** Tokens from the always-on sets */
  base: Token[]
  /** Tokens from each theme context, keyed by context name */
  themes: Record<string, Token[]>
  defaultTheme: string
  /**
   * Every other modifier, such as motion: contexts that override base tokens. The default context
   * is empty, so base holds the default values.
   */
  overrides: Record<string, { default: string; contexts: Record<string, Token[]> }>
}

/**
 * The media query each override context applies under. CSS cannot switch custom properties on
 * anything else, so a modifier context the build cannot place is an error.
 */
export const MODIFIER_MEDIA: Record<string, Record<string, string>> = {
  motion: { reduced: '(prefers-reduced-motion: reduce)' },
}

const REF = /^\{([^{}]+)\}$/
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A token's description and deprecation, the deprecation leading the description when there is one. */
function described(node: Json): Pick<Token, 'description' | 'deprecated'> {
  const description = node.$description as string | undefined
  const deprecated = node.$deprecated as boolean | string | undefined
  if (!deprecated) return { description }
  const instead = deprecated === true ? '' : deprecated
  return {
    description: ['Deprecated:', instead, description].filter(Boolean).join(' '),
    deprecated: deprecated === true ? true : deprecated,
  }
}

function flatten(tree: Json, inheritedType: string | undefined, path: string[], out: Token[]) {
  const groupType = (tree.$type as string | undefined) ?? inheritedType
  for (const [key, node] of Object.entries(tree)) {
    if (key.startsWith('$') || !isObject(node)) continue
    if (/[.{}]/.test(key))
      throw new Error(`Invalid token or group name "${key}" in ${path.join('.')}`)
    const here = [...path, key]
    if ('$value' in node) {
      const type = (node.$type as string | undefined) ?? groupType
      if (!type) throw new Error(`Token ${here.join('.')} has no $type`)
      out.push({
        name: here.join('.'),
        type,
        value: node.$value,
        ...described(node),
        extensions: node.$extensions as Json | undefined,
      })
    } else flatten(node, groupType, here, out)
  }
  return out
}

function refsOf(ref: { $ref: string }[], files: Record<string, Json>) {
  return ref.flatMap(({ $ref }) => {
    const file = files[$ref]
    if (!file) throw new Error(`Resolver points to missing file ${$ref}`)
    return flatten(inlinePointers(file), undefined, [], [])
  })
}

/** Reads the resolver and returns the base tokens plus the tokens of each theme context. */
export function loadTokens({ resolver, files }: TokenSources): ResolvedTokens {
  if (resolver.version !== '2025.10') throw new Error('Resolver version must be 2025.10')
  const sets = resolver.sets as Record<string, { sources: { $ref: string }[] }>
  const modifiers = resolver.modifiers as Record<
    string,
    { contexts: Record<string, { $ref: string }[]>; default: string }
  >
  const order = resolver.resolutionOrder as { $ref: string }[]
  const base: Token[] = []
  let themes: Record<string, Token[]> = {}
  let defaultTheme = ''
  const overrides: ResolvedTokens['overrides'] = {}
  for (const { $ref } of order) {
    const [, kind, name] = $ref.split('/')
    if (kind === 'sets') base.push(...refsOf(sets[name].sources, files))
    else if (kind === 'modifiers') {
      const m = modifiers[name]
      const contexts = Object.fromEntries(
        Object.entries(m.contexts).map(([ctx, refs]) => [ctx, refsOf(refs, files)]),
      )
      if (name === 'theme') {
        themes = contexts
        defaultTheme = m.default
      } else overrides[name] = { default: m.default, contexts }
    } else throw new Error(`Unknown resolutionOrder entry ${$ref}`)
  }
  const seen = new Set<string>()
  for (const t of base) {
    if (seen.has(t.name)) throw new Error(`Duplicate token ${t.name}`)
    seen.add(t.name)
  }
  // A base token that pointed at a theme token would freeze to the root theme inside a nested
  // data-theme element, because custom properties resolve where they are declared.
  const refs = (v: unknown): string[] =>
    typeof v === 'string'
      ? [REF.exec(v)?.[1]].filter((x): x is string => !!x)
      : Array.isArray(v)
        ? v.flatMap(refs)
        : isObject(v)
          ? Object.values(v).flatMap(refs)
          : []
  for (const t of base)
    for (const r of refs(t.value))
      if (!seen.has(r))
        throw new Error(`Base token ${t.name} refers to ${r}, which is not a base token`)
  const names = Object.values(themes).map((ts) =>
    ts
      .map((t) => t.name)
      .sort()
      .join('\n'),
  )
  if (new Set(names).size > 1) throw new Error('Every theme must define the same tokens')
  for (const ts of Object.values(themes))
    for (const t of ts)
      if (seen.has(t.name)) throw new Error(`Theme token ${t.name} also defined in base`)
  const baseByName = new Map(base.map((t) => [t.name, t]))
  for (const [name, m] of Object.entries(overrides))
    for (const [ctx, ts] of Object.entries(m.contexts)) {
      if (ctx === m.default && ts.length)
        throw new Error(`The default ${name} context must be empty: base holds its values`)
      if (ctx !== m.default && !MODIFIER_MEDIA[name]?.[ctx])
        throw new Error(`No media query for the ${name} modifier's ${ctx} context`)
      for (const t of ts)
        if (baseByName.get(t.name)?.type !== t.type)
          throw new Error(`${name} ${ctx} overrides ${t.name}, which is not a base ${t.type} token`)
    }
  return { base, themes, defaultTheme, overrides }
}

/** All tokens visible in one theme (base plus that theme), by name. */
export function tokenMap(tokens: ResolvedTokens, theme: string) {
  return new Map([...tokens.base, ...tokens.themes[theme]].map((t) => [t.name, t]))
}

/** Follows aliases until a literal value; throws on missing targets and cycles. */
export function resolveValue(
  value: unknown,
  map: Map<string, Token>,
  trail: string[] = [],
): unknown {
  if (typeof value === 'string') {
    const m = REF.exec(value)
    if (!m) return value
    const target = map.get(m[1])
    if (!target)
      throw new Error(`Unknown reference {${m[1]}} (from ${trail.join(' → ') || 'value'})`)
    if (trail.includes(m[1])) throw new Error(`Reference cycle: ${[...trail, m[1]].join(' → ')}`)
    return resolveValue(target.value, map, [...trail, m[1]])
  }
  if (Array.isArray(value)) return value.map((v) => resolveValue(v, map, trail))
  if (isObject(value))
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, resolveValue(v, map, trail)]),
    )
  return value
}

export const cssVarName = (name: string) => `--perron-${name.replaceAll('.', '-')}`

interface Dim {
  value: number
  unit: string
}
interface Color {
  colorSpace: string
  components: number[]
  alpha?: number
  hex: string
}

const GENERIC_FAMILIES = new Set([
  'system-ui',
  'sans-serif',
  'serif',
  'monospace',
  'ui-monospace',
  '-apple-system',
])
const dimCss = (d: Dim) => `${d.value}${d.unit}`

export function colorCss(c: Color) {
  if (c.colorSpace !== 'srgb')
    throw new Error(`Only srgb colours are supported, got ${c.colorSpace}`)
  if (c.alpha === undefined || c.alpha === 1) return c.hex.toUpperCase()
  const n = parseInt(c.hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${c.alpha})`
}

/**
 * CSS text for a value. `ref` turns an alias into `var(...)`; pass `resolve` to get literals instead.
 */
export function toCss(type: string, value: unknown, ref: (v: unknown) => string | null): string {
  const r = ref(value)
  if (r) return r
  const sub = (t: string, v: unknown) => toCss(t, v, ref)
  switch (type) {
    case 'color':
      return colorCss(value as Color)
    case 'dimension':
    case 'duration':
      return dimCss(value as Dim)
    case 'number':
    case 'fontWeight':
      return String(value)
    case 'fontFamily':
      return (Array.isArray(value) ? value : [value])
        .map((f: string) => (GENERIC_FAMILIES.has(f) ? f : `"${f}"`))
        .join(', ')
    case 'cubicBezier':
      return `cubic-bezier(${(value as number[]).join(', ')})`
    case 'shadow':
      return (Array.isArray(value) ? value : [value])
        .map((s: Json) =>
          [
            s.inset ? 'inset' : '',
            sub('dimension', s.offsetX),
            sub('dimension', s.offsetY),
            sub('dimension', s.blur),
            sub('dimension', s.spread),
            sub('color', s.color),
          ]
            .filter(Boolean)
            .join(' '),
        )
        .join(', ')
    case 'strokeStyle':
      return typeof value === 'string'
        ? value
        : ((value as Json).dashArray as unknown[]).map((d) => sub('dimension', d)).join(' ')
    case 'typography': {
      const t = value as Json
      return `${sub('fontWeight', t.fontWeight)} ${sub('dimension', t.fontSize)}/${sub('number', t.lineHeight)} ${sub('fontFamily', t.fontFamily)}`
    }
    default:
      throw new Error(`Unsupported token type ${type}`)
  }
}

function declarations(list: Token[]) {
  const varRef = (v: unknown) => {
    const m = typeof v === 'string' ? REF.exec(v) : null
    return m ? `var(${cssVarName(m[1])})` : null
  }
  const out: string[] = []
  for (const t of list) {
    out.push(`  ${cssVarName(t.name)}: ${toCss(t.type, t.value, varRef)};`)
    if (t.type === 'typography') {
      const ls = (t.value as Json).letterSpacing
      out.push(`  ${cssVarName(t.name)}-tracking: ${toCss('dimension', ls, varRef)};`)
    }
  }
  return out.join('\n')
}

const HEADER = `Generated by scripts/build-tokens.ts from ${PACKAGE}/tokens/. Do not edit by hand.`

/**
 * Light and dark follow the OS unless an element sets data-theme. Any element can set data-theme,
 * so a page can show both themes side by side.
 */
export function emitCss(tokens: ResolvedTokens, keep: (t: Token) => boolean = () => true) {
  const base = tokens.base.filter(keep)
  const themes = Object.fromEntries(
    Object.entries(tokens.themes).map(([k, list]) => [k, list.filter(keep)]),
  )
  const { defaultTheme } = tokens
  const others = Object.keys(themes).filter((t) => t !== defaultTheme)
  if (others.length !== 1 || others[0] !== 'dark')
    throw new Error('emitCss expects exactly a default theme plus dark')
  const block = (sel: string, theme: string, indent = '') =>
    `${indent}${sel} {\n${indent}  color-scheme: ${theme};\n${declarations(themes[theme])
      .split('\n')
      .map((l) => indent + l)
      .join('\n')}\n${indent}}`
  return `/* ${HEADER} */

:root {
${declarations(base)}
}

${block(`:root,\n[data-theme='${defaultTheme}']`, defaultTheme)}

@media (prefers-color-scheme: dark) {
${block(`:root:not([data-theme='${defaultTheme}'])`, 'dark', '  ')}
}

${block(`[data-theme='dark']`, 'dark')}
${Object.entries(tokens.overrides)
  .flatMap(([name, m]) =>
    Object.entries(m.contexts)
      .map(([ctx, list]) => [ctx, list.filter(keep)] as const)
      .filter(([, list]) => list.length)
      .map(
        ([ctx, list]) =>
          `\n@media ${MODIFIER_MEDIA[name][ctx]} {\n  :root {\n${declarations(list)
            .split('\n')
            .map((l) => '  ' + l)
            .join('\n')}\n  }\n}\n`,
      ),
  )
  .join('')}`
}

const NUMERIC_TYPES = new Set(['dimension', 'duration', 'number', 'fontWeight'])

/** Typed module: literal CSS values per token and theme, numbers for maths, and a cssVar helper. */
export function emitTs(tokens: ResolvedTokens) {
  const lit = (theme: string) => {
    const map = tokenMap(tokens, theme)
    return (t: Token) => toCss(t.type, resolveValue(t.value, map), () => null)
  }
  const obj = (list: Token[], f: (t: Token) => unknown) =>
    `{\n${list.map((t) => `  ${JSON.stringify(t.name)}: ${JSON.stringify(f(t))},`).join('\n')}\n}`
  const baseLit = lit(tokens.defaultTheme)
  const themeNames = Object.keys(tokens.themes)
  const map = tokenMap(tokens, tokens.defaultTheme)
  const num = (t: Token) => {
    const v = resolveValue(t.value, map)
    return typeof v === 'number' ? v : (v as Dim).value
  }
  const numericOf = (list: Token[]) =>
    obj(
      list.filter((t) => NUMERIC_TYPES.has(t.type)),
      num,
    )
  const indent = (s: string, by = 2) => s.replaceAll('\n', '\n' + ' '.repeat(by))
  const modifiers = Object.entries(tokens.overrides).map(([name, m]) => {
    const contexts = Object.entries(m.contexts)
      .filter(([, list]) => list.length)
      .map(
        ([ctx, list]) =>
          `    ${JSON.stringify(ctx)}: {\n      css: ${indent(obj(list, baseLit), 6)},\n      numeric: ${indent(numericOf(list), 6)},\n    },`,
      )
    return `  ${JSON.stringify(name)}: {\n${contexts.join('\n')}\n  },`
  })
  return `// ${HEADER}

/** Theme names. The first one is the default. */
export const themes = ${JSON.stringify([tokens.defaultTheme, ...themeNames.filter((t) => t !== tokens.defaultTheme)])} as const
export type Theme = (typeof themes)[number]

/** Tokens that are the same in every theme, as CSS values. */
export const base = ${obj(tokens.base, baseLit)} as const

/** Theme tokens as CSS values, per theme. Use these where CSS variables cannot reach, such as canvas. */
export const theme = {
${themeNames.map((th) => `  ${th}: ${indent(obj(tokens.themes[th], lit(th)))},`).join('\n')}
} as const

/** Dimension, duration and number tokens as plain numbers (px, ms or unitless). */
export const numeric = ${numericOf(tokens.base)} as const

/**
 * Base tokens a modifier context overrides, such as motion.reduced: CSS values and plain numbers.
 * Script that animates (the map camera) reads these when the context applies.
 */
export const modifiers = {
${modifiers.join('\n')}
} as const

export type BaseToken = keyof typeof base
export type ThemeToken = keyof (typeof theme)['${tokens.defaultTheme}']
export type TokenName = BaseToken | ThemeToken

/** \`var(--perron-...)\` for a token, for inline styles. */
export const cssVar = (name: TokenName) => \`var(--perron-\${name.replaceAll('.', '-')})\`
`
}

// Penpot reads token files in the Tokens Studio flavour of DTCG: one object per set, string
// values, and its own type names. Types Penpot has no equivalent for are left out.
function penpotType(t: Token) {
  const top = t.name.split('.')[0]
  switch (t.type) {
    case 'color':
      return 'color'
    case 'dimension':
      if (top === 'radius') return 'borderRadius'
      if (top === 'space') return 'spacing'
      if (top === 'size') return 'sizing'
      if (t.name.startsWith('font.size')) return 'fontSizes'
      return 'dimension'
    case 'fontFamily':
      return 'fontFamilies'
    case 'fontWeight':
      return 'fontWeights'
    case 'number':
      return top === 'opacity' ? 'opacity' : 'number'
    case 'typography':
      return 'typography'
    case 'shadow':
      return 'boxShadow'
    default:
      return null
  }
}

export function emitPenpot(tokens: ResolvedTokens) {
  const keep = (v: unknown) => (typeof v === 'string' && REF.test(v) ? v : null)
  const value = (t: Token): unknown => {
    const r = keep(t.value)
    if (r) return r
    const sub = (type: string, v: unknown) => keep(v) ?? toCss(type, v, () => null)
    switch (t.type) {
      case 'fontFamily':
        return (Array.isArray(t.value) ? t.value : [t.value])[0]
      case 'typography': {
        const v = t.value as Json
        return {
          fontFamily: sub('fontFamily', v.fontFamily),
          fontWeight: sub('fontWeight', v.fontWeight),
          fontSize: sub('dimension', v.fontSize),
          lineHeight: sub('number', v.lineHeight),
          letterSpacing: sub('dimension', v.letterSpacing),
        }
      }
      case 'shadow':
        return (Array.isArray(t.value) ? t.value : [t.value]).map((s: Json) => ({
          x: sub('dimension', s.offsetX),
          y: sub('dimension', s.offsetY),
          blur: sub('dimension', s.blur),
          spread: sub('dimension', s.spread),
          color: sub('color', s.color),
          type: 'dropShadow',
        }))
      default:
        return toCss(t.type, t.value, () => null)
    }
  }
  const set = (list: Token[]) => {
    const root: Json = {}
    for (const t of list) {
      const type = penpotType(t)
      if (!type) continue
      const path = t.name.split('.')
      let node = root
      for (const p of path.slice(0, -1)) node = (node[p] ??= {}) as Json
      node[path.at(-1)!] = {
        $type: type,
        $value: value(t),
        ...(t.description ? { $description: t.description } : {}),
      }
    }
    return root
  }
  const themeNames = Object.keys(tokens.themes)
  const out: Json = { base: set(tokens.base) }
  for (const th of themeNames) out[th] = set(tokens.themes[th])
  const title = (s: string) => s[0].toUpperCase() + s.slice(1)
  const overrideSets: string[] = []
  const overrideThemes = Object.entries(tokens.overrides).flatMap(([name, m]) =>
    Object.entries(m.contexts).map(([ctx, list]) => {
      const setName = `${name}-${ctx}`
      if (list.length) {
        out[setName] = set(list)
        overrideSets.push(setName)
      }
      return {
        id: setName,
        name: title(ctx),
        group: title(name),
        selectedTokenSets: list.length ? { [setName]: 'enabled' } : {},
      }
    }),
  )
  out.$themes = [
    ...themeNames.map((th) => ({
      id: th,
      name: title(th),
      group: 'Theme',
      selectedTokenSets: { base: 'enabled', [th]: 'enabled' },
    })),
    ...overrideThemes,
  ]
  out.$metadata = { tokenSetOrder: ['base', ...themeNames, ...overrideSets] }
  return JSON.stringify(out, null, 2) + '\n'
}

/**
 * One class per typography role, `.perron-typography-<role>`, so components and apps can apply a
 * role with a single class. Data roles get tabular figures.
 */
export function emitTypographyCss(tokens: ResolvedTokens) {
  const roles = tokens.base.filter((t) => t.type === 'typography')
  const rules = roles.map((t) => {
    const name = cssVarName(t.name).slice(2)
    const transform = (t.extensions?.['org.perron'] as Json | undefined)?.textTransform
    const family = String((t.value as Json).fontFamily)
    return [
      `.${name} {`,
      `  font: var(--${name});`,
      `  letter-spacing: var(--${name}-tracking);`,
      transform ? `  text-transform: ${transform};` : '',
      family.includes('font.family.data') ? '  font-variant-numeric: tabular-nums;' : '',
      '}',
    ]
      .filter(Boolean)
      .join('\n')
  })
  return `/* ${HEADER} */\n\n${rules.join('\n\n')}\n`
}

// Words a description can hold without saying anything about the token.
const FILLER = new Set(
  'a an and as at by for from in into is it its of on or the this to token value with'.split(' '),
)
const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

/**
 * One line for each token whose description says nothing beyond its own name and value: every word,
 * lowercased and less the filler words, is a segment of the name or a word of the value. A plural
 * counts as its singular, so "Lines" repeats `line`.
 */
function descriptionProblems(tokens: ResolvedTokens) {
  const all = [
    ...tokens.base,
    ...Object.values(tokens.themes).flat(),
    ...Object.values(tokens.overrides).flatMap((m) => Object.values(m.contexts).flat()),
  ]
  const problems = new Set<string>()
  for (const t of all) {
    if (!t.description) continue
    const own = new Set([...words(t.name), ...words(JSON.stringify(t.value))])
    const says = words(t.description).filter(
      (w) => !FILLER.has(w) && !own.has(w) && !own.has(w.replace(/s$/, '')),
    )
    if (!says.length)
      problems.add(
        `${t.name}: the description only repeats the token's name or value. What is the token for?`,
      )
  }
  return [...problems]
}

/** Every generated file, keyed by path relative to the repo root. */
export function buildAll(sources: TokenSources) {
  const problems = validateSources(sources)
  if (problems.length)
    throw new Error(`Token files break the 2025.10 format:\n${problems.join('\n')}`)
  const tokens = loadTokens(sources)
  const vague = descriptionProblems(tokens)
  if (vague.length) throw new Error(`Token descriptions say too little:\n${vague.join('\n')}`)
  return {
    [`${PACKAGE}/tokens/generated/tokens.css`]: emitCss(tokens),
    [`${PACKAGE}/tokens/generated/typography.css`]: emitTypographyCss(tokens),
    [`${PACKAGE}/tokens/generated/tokens.ts`]: emitTs(tokens),
    [`${PACKAGE}/tokens/generated/penpot.tokens.json`]: emitPenpot(tokens),
  }
}
