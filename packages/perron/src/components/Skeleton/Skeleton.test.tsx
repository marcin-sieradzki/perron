// Skeleton renders one empty, hidden span in every variant (CR-3, CR-6), and its type leaves out
// children (DD-8). Spec: docs/components/skeleton.md.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { attribute, heardMarkup, openingTag } from '../../testing/markup.ts'
import { Skeleton } from './Skeleton.tsx'

describe('Skeleton', () => {
  it.each(['text', 'rounded', 'circular'] as const)('renders %s as an empty, hidden span', (v) => {
    const markup = renderToStaticMarkup(<Skeleton variant={v} />)
    const tag = openingTag(markup, 'pn-Skeleton')
    expect(markup).toBe(`${tag}</span>`)
    expect(tag.startsWith('<span')).toBe(true)
    expect(attribute(tag, 'data-variant')).toBe(v)
    expect(attribute(tag, 'aria-hidden')).toBe('true')
    expect(attribute(tag, 'variant')).toBeUndefined()
  })

  it('carries data-variant="text" with no variant given (CR-6)', () => {
    const tag = openingTag(renderToStaticMarkup(<Skeleton />), 'pn-Skeleton')
    expect(attribute(tag, 'data-variant')).toBe('text')
  })

  it('stays hidden whatever aria-hidden the caller gives (CR-3)', () => {
    const tag = openingTag(renderToStaticMarkup(<Skeleton aria-hidden={false} />), 'pn-Skeleton')
    expect(attribute(tag, 'aria-hidden')).toBe('true')
  })

  it('keeps its class, data-variant and aria-hidden when render swaps the element (CR-3)', () => {
    const tag = openingTag(
      renderToStaticMarkup(<Skeleton variant="rounded" render={<div className="caller" />} />),
      // the element's own class comes first, as mergeProps joins classes
      'caller',
    )
    expect(tag.startsWith('<div')).toBe(true)
    expect(attribute(tag, 'class')).toBe('caller pn-Skeleton')
    expect(attribute(tag, 'data-variant')).toBe('rounded')
    expect(attribute(tag, 'aria-hidden')).toBe('true')
  })

  it('hands a function render its class, data-variant and aria-hidden (CR-3)', () => {
    const tag = openingTag(
      renderToStaticMarkup(<Skeleton variant="circular" render={(props) => <i {...props} />} />),
      'pn-Skeleton',
    )
    expect(tag.startsWith('<i')).toBe(true)
    expect(attribute(tag, 'data-variant')).toBe('circular')
    expect(attribute(tag, 'aria-hidden')).toBe('true')
  })

  it('takes no children in its type, and any that slip through are never heard (DD-8)', () => {
    const markup = renderToStaticMarkup(
      // @ts-expect-error DD-8: words inside a placeholder say what the data has not given
      <Skeleton>Nørreport St.</Skeleton>,
    )
    expect(heardMarkup(markup)).toBe('')
  })
})
