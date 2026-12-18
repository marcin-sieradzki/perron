// SeverityLabel's props type holds the rule of its spec's Do and don't checked by types: each line
// under a `@ts-expect-error DD-<n>` is one the compiler rejects, so `npm run typecheck` fails the
// day SeverityLabelProps accepts it. Spec: docs/components/severity-label.md.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SeverityLabel } from './SeverityLabel.tsx'

describe("SeverityLabel's props type", () => {
  it('rejects a kind of its own invention, which breaks the render at run time (DD-5)', () => {
    const misuses = [
      // @ts-expect-error DD-5: success is no kind of disruption; a line running normally has none
      () => <SeverityLabel kind="success" />,
      // @ts-expect-error DD-5: the five kinds are disruptions and notices, never good news
      () => <SeverityLabel kind="normal" />,
    ]
    for (const misuse of misuses) expect(() => renderToStaticMarkup(misuse())).toThrow(TypeError)
  })
})

describe("SeverityLabel's kind", () => {
  it('takes the deprecated severity as kind, lets kind win, and is a notice with neither', () => {
    const render = (props: Parameters<typeof SeverityLabel>[0]) =>
      renderToStaticMarkup(<SeverityLabel {...props} />)
    expect(render({ severity: 'delay' })).toBe(render({ kind: 'delay' }))
    expect(render({ kind: 'diversion', severity: 'delay' })).toBe(render({ kind: 'diversion' }))
    expect(render({})).toBe(render({ kind: 'notice' }))
    expect(render({ kind: 'planned' })).toMatch(/data-kind="planned"[^>]*data-severity="planned"/)
  })
})
