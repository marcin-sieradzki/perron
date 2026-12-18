// Brand's inline mark keeps the logo file's geometry exactly, so the two never drift apart, and
// leaves its colours to Brand.css (CR-3). Spec: docs/components/brand.md.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { attribute } from '../../testing/markup.ts'
import { Brand } from './Brand.tsx'

const logo = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../logos/mylder-mark.svg'),
  'utf8',
)

/** The svg's box: its viewBox, width and height. */
const box = (markup: string) => {
  const svg = markup.match(/<svg\b[^>]*>/)![0]
  return {
    viewBox: attribute(svg, 'viewBox'),
    width: attribute(svg, 'width'),
    height: attribute(svg, 'height'),
  }
}

/** Each circle's geometry, in order. */
const circles = (markup: string) =>
  (markup.match(/<circle\b[^>]*>/g) ?? []).map((tag) => ({
    cx: attribute(tag, 'cx'),
    cy: attribute(tag, 'cy'),
    r: attribute(tag, 'r'),
    strokeWidth: attribute(tag, 'stroke-width'),
  }))

describe('Brand', () => {
  const markup = renderToStaticMarkup(<Brand />)

  it("draws the mark in the logo file's box (CR-3)", () => {
    expect(box(markup)).toEqual(box(logo))
  })

  it("draws the logo file's three circles, at its places and sizes (CR-3)", () => {
    expect(circles(markup)).toEqual(circles(logo))
    expect(circles(markup)).toHaveLength(3)
  })

  it('keeps every colour out of the markup, for Brand.css to set from the tokens (CR-3)', () => {
    for (const tag of markup.match(/<circle\b[^>]*>/g) ?? []) {
      expect(attribute(tag, 'fill')).toBeUndefined()
      expect(attribute(tag, 'stroke')).toBeUndefined()
    }
  })

  it('hides the mark, with no title, so the brand name is heard once (CR-4)', () => {
    expect(markup).toMatch(/<svg\b[^>]*\saria-hidden="true"/)
    expect(markup).toMatch(/<svg\b[^>]*\sfocusable="false"/)
    expect(markup).not.toContain('<title')
  })

  it('lays brandNameLabel over the brand name in both variants (CR-2)', () => {
    expect(renderToStaticMarkup(<Brand brandNameLabel="Perron" />)).toContain(
      '<span class="pn-Brand-wordmark">Perron</span>',
    )
    const mark = renderToStaticMarkup(<Brand variant="mark" brandNameLabel="Perron" />)
    expect(mark).not.toContain('pn-Brand-wordmark')
    expect(mark).toMatch(/<\/svg><span [^>]*>Perron<\/span><\/span>$/)
  })

  it("draws a caller's mark in place of Mylder's, hidden in the mark's box (CR-8)", () => {
    const own = renderToStaticMarkup(
      <Brand mark={<img src="/acme.svg" alt="" width={24} height={24} />} name="Acme" />,
    )
    expect(own).not.toContain('<circle')
    expect(own).toMatch(
      /<span class="pn-Brand" data-variant="full"><span class="pn-Brand-mark" aria-hidden="true"><img /,
    )
  })

  it("shows a caller's name as given, marked so it keeps its case, over brandNameLabel (CR-8)", () => {
    expect(renderToStaticMarkup(<Brand name="Acme" brandNameLabel="Perron" />)).toContain(
      '<span class="pn-Brand-wordmark" data-name="">Acme</span>',
    )
    const mark = renderToStaticMarkup(<Brand variant="mark" name="Acme" />)
    expect(mark).toMatch(/<\/svg><span [^>]*>Acme<\/span><\/span>$/)
  })

  it('draws no mark when the caller gives one that renders nothing (CR-8)', () => {
    const none = renderToStaticMarkup(<Brand mark={null} name="Acme" />)
    expect(none).not.toContain('pn-Brand-mark')
    expect(none).toContain('>Acme</span>')
  })
})
