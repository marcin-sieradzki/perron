'use client'
// The theme in React: the theme that renders, the stored choice and its setter, from ./theme.ts.
import { useSyncExternalStore } from 'react'
import {
  onChoiceChange,
  onThemeChange,
  resolvedTheme,
  setTheme,
  themeChoice,
  type ResolvedTheme,
  type ThemeChoice,
} from './theme.ts'

export interface UseThemeResult {
  /** The theme that renders: the choice, or the system's colour scheme while it is `'system'`. */
  theme: ResolvedTheme
  /** What was chosen, `'system'` until something is. */
  choice: ThemeChoice
  /** Stores a choice and applies it to `<html>`; `'system'` follows the system again. */
  setTheme: (choice: ThemeChoice) => void
}

// At module level, so useSyncExternalStore never resubscribes on a render.
const subscribeTheme = (notify: () => void) => onThemeChange(notify)
const serverTheme = (): ResolvedTheme => 'light'
const serverChoice = (): ThemeChoice => 'system'

/**
 * The theme that renders, the stored choice and a setter. It follows the system's colour scheme
 * while nothing is chosen. On a server, and while hydrating, it reads `'light'` and `'system'`,
 * then the page's own values: render what depends on the theme with CSS where it can, since
 * `themeScript` has set `<html>` before the first paint.
 */
export function useTheme(): UseThemeResult {
  const theme = useSyncExternalStore(subscribeTheme, resolvedTheme, serverTheme)
  const choice = useSyncExternalStore(onChoiceChange, themeChoice, serverChoice)
  return { theme, choice, setTheme }
}
