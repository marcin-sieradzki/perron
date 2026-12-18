// audit_code's reading of JSX: each element of a Perron component or part against the props it
// declares (one it needs and lacks, one deprecated, one it doesn't have), and every inline `style`
// for raw values, through the same stylelint config as the app's CSS. Parsed with the TypeScript
// parser, never run.
import ts from 'typescript'
import type { Finding, Language } from './audit.ts'

/** A prop as the audit reads it, from a registry record or a part's declarations. */
export interface PropOf {
  name: string
  optional: boolean
  deprecated?: string
}

/** A Perron component the code uses, under the name it renders it by. */
export interface Used {
  name: string
  props: PropOf[]
}

const KIND: Record<string, ts.ScriptKind> = {
  tsx: ts.ScriptKind.TSX,
  jsx: ts.ScriptKind.JSX,
  ts: ts.ScriptKind.TS,
  js: ts.ScriptKind.JS,
}

/** Attributes every element takes, which no props type of Perron's lists. */
const ANY_ELEMENT = /^(?:key|ref|id|title|role|tabIndex|hidden|lang|dir|aria-.*|data-.*|on[A-Z].*)$/

/** CSS properties React writes without a unit, so a number there is not a length. */
const UNITLESS = new Set([
  'opacity',
  'zIndex',
  'flex',
  'flexGrow',
  'flexShrink',
  'order',
  'fontWeight',
  'lineHeight',
  'zoom',
  'aspectRatio',
  'gridRow',
  'gridColumn',
  'gridRowStart',
  'gridRowEnd',
  'gridColumnStart',
  'gridColumnEnd',
  'columnCount',
  'widows',
  'orphans',
])

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

/** One `property: value` of an inline style, as CSS, where it is in the code. */
export interface StyleDeclaration {
  css: string
  line: number
  column: number
}

/**
 * The findings of the JSX in `code`, and its inline styles as CSS declarations for stylelint: a
 * number on a length property, which React writes in pixels, is a finding here already.
 */
export function readJsx(code: string, language: Language, used: Map<string, Used>) {
  const source = ts.createSourceFile('code', code, ts.ScriptTarget.Latest, true, KIND[language])
  const findings: Finding[] = []
  const styles: StyleDeclaration[] = []
  const at = (node: ts.Node) => {
    const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source))
    return { line: line + 1, column: character + 1 }
  }

  function element(node: ts.JsxOpeningElement | ts.JsxSelfClosingElement, children: boolean) {
    const attributes = node.attributes.properties
    for (const a of attributes) if (ts.isJsxAttribute(a)) style(a)
    const entry = used.get(node.tagName.getText(source))
    if (!entry || !entry.props.length) return
    const spread = attributes.some(ts.isJsxSpreadAttribute)
    const given = new Set(attributes.filter(ts.isJsxAttribute).map((a) => a.name.getText(source)))
    if (children) given.add('children')
    for (const p of entry.props) {
      if (!p.optional && !given.has(p.name) && !spread && p.name !== 'ref')
        findings.push({
          rule: 'perron/required-prop',
          severity: 'error',
          message: `${entry.name} needs \`${p.name}\`.`,
          ...at(node),
        })
    }
    const known = new Map(entry.props.map((p) => [p.name, p]))
    for (const a of attributes.filter(ts.isJsxAttribute)) {
      const name = a.name.getText(source)
      const prop = known.get(name)
      if (prop?.deprecated !== undefined)
        findings.push({
          rule: 'perron/deprecated-prop',
          severity: 'error',
          message: `${entry.name}'s \`${name}\` is deprecated: ${prop.deprecated}`,
          ...at(a),
        })
      else if (!prop && !ANY_ELEMENT.test(name))
        findings.push({
          rule: 'perron/unknown-prop',
          severity: 'warning',
          message: `${entry.name} lists no \`${name}\` prop: check get_component("${entry.name}"), or the Base UI part it inherits from with get_reference.`,
          ...at(a),
        })
    }
  }

  /** An inline `style={{ … }}`'s literal values. */
  function style(a: ts.JsxAttribute) {
    if (a.name.getText(source) !== 'style') return
    const value = a.initializer
    if (!value || !ts.isJsxExpression(value) || !value.expression) return
    if (!ts.isObjectLiteralExpression(value.expression)) return
    for (const p of value.expression.properties) {
      if (!ts.isPropertyAssignment(p)) continue
      const property = p.name.getText(source).replace(/^['"]|['"]$/g, '')
      const v = p.initializer
      if (ts.isStringLiteralLike(v)) styles.push({ css: `${kebab(property)}: ${v.text}`, ...at(v) })
      else if (ts.isNumericLiteral(v) && Number(v.text) !== 0 && !UNITLESS.has(property))
        findings.push({
          rule: 'perron/raw-length',
          severity: 'error',
          message: `\`${property}: ${v.text}\` is ${v.text}px: read a space, size, radius or border.width token in CSS, or as var(--perron-…) here.`,
          ...at(v),
        })
    }
  }

  function visit(node: ts.Node) {
    if (ts.isJsxSelfClosingElement(node)) element(node, false)
    if (ts.isJsxElement(node))
      element(
        node.openingElement,
        node.children.some((c) => !ts.isJsxText(c) || c.text.trim() !== ''),
      )
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { findings, styles }
}
