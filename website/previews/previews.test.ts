// The previews registry against the real registry: every stable component and pattern has a
// preview, so no card on an index and no spec page draws blank, and every preview names an entry.
// Perron comes from its source, so the test needs no build, and PackageIcon, which reads a file
// through the site's `@/` alias, draws nothing; only the registry's names are under test.
import { describe, expect, it, vi } from 'vitest'
import { readEntries } from '../lib/registry.ts'
import { componentPreviews } from './components.tsx'
import { hasPreview } from './index.ts'
import { patternPreviews } from './patterns.tsx'

vi.mock('@mylder/perron', () => import('../../packages/perron/src/index.ts'))
vi.mock('@mylder/perron/patterns', () => import('../../packages/perron/src/patterns.ts'))
vi.mock('@/components/site/PackageIcon.tsx', () => ({ PackageIcon: () => null }))

describe('previews', () => {
  const entries = readEntries()

  it('gives every stable component and pattern a preview', () => {
    const missing = entries.filter((e) => e.status === 'stable' && !hasPreview(e.name))
    expect(missing.map((e) => `${e.layer} ${e.name}`)).toEqual([])
  })

  it('names only registry entries of its own layer', () => {
    const names = (layer: string) =>
      new Set(entries.filter((e) => e.layer === layer).map((e) => e.name))
    const components = names('component')
    const patterns = names('pattern')
    expect(Object.keys(componentPreviews).filter((n) => !components.has(n))).toEqual([])
    expect(Object.keys(patternPreviews).filter((n) => !patterns.has(n))).toEqual([])
  })
})
