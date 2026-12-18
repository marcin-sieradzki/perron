// Theme switching for an app on Perron's tokens. tokens.css follows the system's colour scheme
// until `data-theme` on <html> names one, so a stored choice is all an app keeps: `themeScript`
// applies it before the first paint, `setTheme` changes it, and `onThemeChange` reports the theme
// that renders, whichever of the two decided it. No directive: a server module, such as a Next.js
// layout, reads `themeScript` as a string. The hook on top is in ./useTheme.ts.

/** The two themes the tokens carry. */
export type ResolvedTheme = 'light' | 'dark'

/** What a person chose: a theme, or `'system'` to follow the system's colour scheme. */
export type ThemeChoice = ResolvedTheme | 'system'

/** The localStorage key the choice is kept under. */
export const THEME_STORAGE_KEY = 'perron-theme'

const ATTRIBUTE = 'data-theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

const isTheme = (value: unknown): value is ResolvedTheme => value === 'light' || value === 'dark'

/**
 * A script for the document's `<head>`, ahead of the stylesheets, that sets `data-theme` on
 * `<html>` from the stored choice before the first paint. With no choice it sets nothing, and the
 * tokens follow the system's colour scheme. In Next.js: `<script
 * dangerouslySetInnerHTML={{ __html: themeScript }} />`, with `suppressHydrationWarning` on
 * `<html>`.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute(${JSON.stringify(ATTRIBUTE)},t)}catch(e){}})()`

/** The stored choice, `'system'` when there is none or storage can't be read, as on a server. */
export function themeChoice(): ThemeChoice {
  try {
    const stored = globalThis.localStorage?.getItem(THEME_STORAGE_KEY)
    return isTheme(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

/** The theme that renders: `data-theme` on `<html>`, else the system's; `'light'` on a server. */
export function resolvedTheme(): ResolvedTheme {
  if (typeof document === 'undefined') return 'light'
  const attribute = document.documentElement.getAttribute(ATTRIBUTE)
  if (isTheme(attribute)) return attribute
  return globalThis.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light'
}

const choiceListeners = new Set<() => void>()

/** Sets `data-theme` on `<html>` for a choice: the theme, or none to follow the system. */
function apply(choice: ThemeChoice) {
  if (choice === 'system') document.documentElement.removeAttribute(ATTRIBUTE)
  else document.documentElement.setAttribute(ATTRIBUTE, choice)
}

/** Stores a choice and applies it to `<html>`; `'system'` forgets the stored one. */
export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    // private browsing or a full quota: the choice lasts until the page closes
  }
  apply(choice)
  for (const listener of choiceListeners) listener()
}

/**
 * Calls `listener` whenever the stored choice changes, here or in another tab, which it applies to
 * this page too. Returns what stops it. For `useTheme`; an app reads the theme with `onThemeChange`.
 */
export function onChoiceChange(listener: () => void) {
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return
    apply(themeChoice())
    listener()
  }
  choiceListeners.add(listener)
  globalThis.addEventListener?.('storage', fromOtherTab)
  return () => {
    choiceListeners.delete(listener)
    globalThis.removeEventListener?.('storage', fromOtherTab)
  }
}

/**
 * Calls `callback` with the theme that renders each time it changes: `data-theme` on `<html>`
 * set, changed or removed by anyone, or the system's colour scheme changing while no theme is
 * set. For what CSS can't theme, such as a map style or a canvas. Returns what stops it; on a
 * server it does nothing.
 */
export function onThemeChange(callback: (theme: ResolvedTheme) => void) {
  if (typeof document === 'undefined') return () => {}
  let last = resolvedTheme()
  const check = () => {
    const now = resolvedTheme()
    if (now === last) return
    last = now
    callback(now)
  }
  const observer = new MutationObserver(check)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [ATTRIBUTE] })
  const system = globalThis.matchMedia?.(DARK_QUERY)
  system?.addEventListener('change', check)
  return () => {
    observer.disconnect()
    system?.removeEventListener('change', check)
  }
}
