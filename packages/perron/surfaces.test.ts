// The surface classes match Surface's variants: each class's declarations, its shared rule's
// included, are the declarations Surface.css gives its root and that variant.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const pkg = import.meta.dirname
const parse = (file: string) => postcss.parse(readFileSync(join(pkg, file), 'utf8'))

/** The declarations every rule naming `selector` gives it, in order, by property. */
function declarations(root: postcss.Root, selector: string) {
  const out: Record<string, string> = {}
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector))
      rule.walkDecls((d) => {
        out[d.prop] = d.value.replace(/\s+/g, ' ')
      })
  })
  return out
}

const surface = parse('src/components/Surface/Surface.css')
const classes = parse('styles/surfaces.css')

describe('the surface classes', () => {
  it.each(['raised', 'inset', 'glass', 'opaque'])('.perron-surface-%s is Surface %s', (variant) => {
    const own = declarations(classes, `.perron-surface-${variant}`)
    const want = {
      ...declarations(surface, '.pn-Surface'),
      ...declarations(surface, `.pn-Surface[data-variant='${variant}']`),
    }
    expect(Object.keys(want).length).toBeGreaterThan(3)
    expect(own).toEqual(want)
  })
})
