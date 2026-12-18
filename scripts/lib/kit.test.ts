// The kit for apps: the breakpoints as @custom-media queries, and the stylelint config that holds
// an app's CSS to the tokens. Stylelint itself isn't installed here, so the config's regexes are
// tried directly, the way stylelint reads a `/…/` string.
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { emitCustomMedia, stylelintConfig } from './kit.ts'
import { readSources } from './token-sources.ts'
import { loadTokens } from './tokens.ts'

const tokens = loadTokens(readSources(join(import.meta.dirname, '../..')))

describe('emitCustomMedia', () => {
  const css = emitCustomMedia(tokens)

  it('puts the width below a breakpoint under it, so the breakpoint itself is above', () => {
    expect(css).toContain('@custom-media --perron-below-phone (max-width: 759.98px);')
    expect(css).toContain('@custom-media --perron-from-phone (min-width: 760px);')
  })

  it('writes two queries for every breakpoint token', () => {
    const breakpoints = tokens.base.filter((t) => t.name.startsWith('breakpoint.'))
    expect(css.match(/^@custom-media/gm)).toHaveLength(breakpoints.length * 2)
  })
})

describe('stylelintConfig', () => {
  const { rules } = stylelintConfig(tokens)
  const [values] = rules['declaration-property-value-disallowed-list'] as unknown as [
    Record<string, string[]>,
  ]
  const asRegExp = (s: string) => new RegExp(s.slice(1, -1))
  const rejects = (property: string, value: string) =>
    Object.entries(values).some(
      ([prop, list]) =>
        (prop === property || (prop.startsWith('/') && asRegExp(prop).test(property))) &&
        list.some((r) => asRegExp(r).test(value)),
    )

  it.each([
    ['padding', 'var(--perron-space-200)'],
    ['font', 'var(--perron-typography-label)'],
    ['letter-spacing', 'var(--perron-typography-label-tracking)'],
    ['inline-size', 'var(--perron-icon-size)'],
    ['font-family', 'var(--perron-font-family-data)'],
    ['font-family', 'inherit'],
  ])('lets %s read %s', (property, value) => {
    expect(rejects(property, value)).toBe(false)
  })

  it.each([
    ['color', 'var(--perron-color-text-primary, black)'],
    ['padding', 'var(--perron-space-201)'],
    ['padding', 'var(--perron-space-200-x)'],
    ['font-family', 'Arial, sans-serif'],
  ])('stops %s reading %s', (property, value) => {
    expect(rejects(property, value)).toBe(true)
  })

  it("bans the gate's raw lengths and durations, but not a line's height", () => {
    const [units] = rules['unit-disallowed-list'] as unknown as [string[]]
    expect(units).toEqual(expect.arrayContaining(['px', 'rem', 'ms', 's']))
    expect(units).not.toContain('lh')
  })
})
