// Theme switching: the pre-paint script, the stored choice, the theme that renders and the hook, on
// a stand-in document, since unit tests run in node with no DOM.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  onChoiceChange,
  onThemeChange,
  resolvedTheme,
  setTheme,
  THEME_STORAGE_KEY,
  themeChoice,
  themeScript,
} from './theme.ts'
import { useTheme } from './useTheme.ts'

/** A page with `<html>`, localStorage, the system's colour scheme and the observers they feed. */
function page({ stored, systemDark = false }: { stored?: string; systemDark?: boolean } = {}) {
  const attributes = new Map<string, string>()
  const observers = new Set<() => void>()
  const mutate = () => observers.forEach((o) => o())
  const documentElement = {
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => (attributes.set(name, value), mutate()),
    removeAttribute: (name: string) => (attributes.delete(name), mutate()),
  }
  const items = new Map<string, string>(stored ? [[THEME_STORAGE_KEY, stored]] : [])
  const localStorage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
  const schemeListeners = new Set<() => void>()
  const system = {
    get matches() {
      return systemDark
    },
    addEventListener: (_: string, l: () => void) => schemeListeners.add(l),
    removeEventListener: (_: string, l: () => void) => schemeListeners.delete(l),
  }
  const windowListeners = new Map<string, Set<(e: unknown) => void>>()
  vi.stubGlobal('document', { documentElement })
  vi.stubGlobal('localStorage', localStorage)
  vi.stubGlobal('matchMedia', () => system)
  vi.stubGlobal(
    'MutationObserver',
    class {
      callback: () => void
      constructor(callback: () => void) {
        this.callback = callback
      }
      observe() {
        observers.add(this.callback)
      }
      disconnect() {
        observers.delete(this.callback)
      }
    },
  )
  vi.stubGlobal('addEventListener', (type: string, l: (e: unknown) => void) => {
    if (!windowListeners.has(type)) windowListeners.set(type, new Set())
    windowListeners.get(type)!.add(l)
  })
  vi.stubGlobal('removeEventListener', (type: string, l: (e: unknown) => void) =>
    windowListeners.get(type)?.delete(l),
  )
  return {
    theme: () => attributes.get('data-theme'),
    stored: () => items.get(THEME_STORAGE_KEY),
    observing: () => observers.size + schemeListeners.size,
    /** The system switches its colour scheme. */
    scheme(dark: boolean) {
      systemDark = dark
      schemeListeners.forEach((l) => l())
    },
    /** Another tab stores a choice. */
    otherTab(value: string | null) {
      if (value === null) items.delete(THEME_STORAGE_KEY)
      else items.set(THEME_STORAGE_KEY, value)
      windowListeners.get('storage')?.forEach((l) => l({ key: THEME_STORAGE_KEY }))
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('themeScript', () => {
  const run = () => new Function(themeScript)()

  it.each(['light', 'dark'])('sets a stored %s on <html> before paint', (stored) => {
    const p = page({ stored })
    run()
    expect(p.theme()).toBe(stored)
  })

  it.each([[undefined], ['sepia']])('leaves <html> to the system with %s stored', (stored) => {
    const p = page({ stored })
    run()
    expect(p.theme()).toBeUndefined()
  })

  it('throws nothing when storage throws, as in private browsing', () => {
    page()
    vi.stubGlobal('localStorage', {
      getItem() {
        throw new Error('denied')
      },
    })
    expect(run).not.toThrow()
  })
})

describe('setTheme and themeChoice', () => {
  it('stores a theme and sets it on <html>', () => {
    const p = page()
    setTheme('dark')
    expect([p.stored(), p.theme(), themeChoice(), resolvedTheme()]).toEqual([
      'dark',
      'dark',
      'dark',
      'dark',
    ])
  })

  it("forgets the choice on 'system' and follows the system", () => {
    const p = page({ stored: 'light', systemDark: true })
    setTheme('light')
    setTheme('system')
    expect([p.stored(), p.theme(), themeChoice(), resolvedTheme()]).toEqual([
      undefined,
      undefined,
      'system',
      'dark',
    ])
  })

  it("reads 'system' and light with no page, as on a server", () => {
    expect([themeChoice(), resolvedTheme()]).toEqual(['system', 'light'])
  })

  it('tells a choice listener, and applies a choice another tab stores', () => {
    const p = page()
    const listener = vi.fn<() => void>()
    const stop = onChoiceChange(listener)
    setTheme('dark')
    p.otherTab('light')
    expect([listener.mock.calls.length, p.theme()]).toEqual([2, 'light'])
    stop()
    p.otherTab(null)
    expect(listener).toHaveBeenCalledTimes(2)
  })
})

describe('onThemeChange', () => {
  let p: ReturnType<typeof page>
  const seen: string[] = []
  let stop: () => void
  beforeEach(() => {
    p = page()
    seen.length = 0
    stop = onThemeChange((theme) => seen.push(theme))
  })

  it('reports data-theme set by anyone, once per change', () => {
    document.documentElement.setAttribute('data-theme', 'dark')
    document.documentElement.setAttribute('data-theme', 'dark')
    setTheme('light')
    expect(seen).toEqual(['dark', 'light'])
  })

  it('reports the system switching while nothing is chosen, and not while a theme is', () => {
    p.scheme(true)
    setTheme('dark')
    p.scheme(false)
    expect(seen).toEqual(['dark'])
  })

  it('stops', () => {
    stop()
    expect(p.observing()).toBe(0)
    setTheme('dark')
    expect(seen).toEqual([])
  })
})

describe('useTheme', () => {
  function Probe() {
    const { theme, choice } = useTheme()
    return <p>{`${theme} ${choice}`}</p>
  }

  it("renders light and 'system' on a server, whatever the page will hold", () => {
    expect(renderToStaticMarkup(<Probe />)).toBe('<p>light system</p>')
  })

  it('hands over the setter', () => {
    let given: unknown
    function Setter() {
      given = useTheme().setTheme
      return null
    }
    renderToStaticMarkup(<Setter />)
    expect(given).toBe(setTheme)
  })
})
