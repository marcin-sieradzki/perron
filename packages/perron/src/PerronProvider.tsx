'use client'
// PerronProvider sets the locale for the components inside it, with any dictionaries the app adds
// and its app-wide overrides, useOwnedStrings gives a component its owned strings in that locale,
// with any *Label props laid over them, and useLocale gives it the locale itself, such as for
// formatting a number. It also holds the one Tooltip.Provider of the app,
// so every Perron tooltip inside shares Base UI's delay group (docs/components/tooltip.md, CR-1),
// and the one list of toasts with the region that shows them (docs/components/toast.md, CR-2).
import { Tooltip } from '@base-ui/react/tooltip'
import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import { ToastHost } from './components/Toast/ToastRegion.tsx'
import { dictionaries } from './locale/index.ts'
import type { Locale, OwnedStrings } from './locale/index.ts'

/** The locale the components inside speak, and its owned strings with the app's overrides. */
interface Speech {
  locale: string
  strings: OwnedStrings
}

const LocaleContext = createContext<Speech>({ locale: 'en', strings: dictionaries.en })

/** Every value of `strings` that is not `undefined`, laid over `base`. */
function laidOver(base: OwnedStrings, strings: Partial<OwnedStrings> = {}): OwnedStrings {
  const out = { ...base }
  const given = Object.entries(strings) as [keyof OwnedStrings, string | undefined][]
  for (const [key, value] of given) if (value !== undefined) out[key] = value
  return out
}

export interface PerronProviderProps<Added extends string = never> {
  /**
   * The language of every owned string inside, such as a dialog's close label: one of Perron's
   * four, or one `dictionaries` adds. It also sets how numbers are written, such as a meter's
   * "82 %" in Danish.
   * @default 'en'
   */
  locale?: Locale | NoInfer<Added>
  /**
   * Overrides owned strings app-wide, laid over the locale's dictionary, such as
   * `{ close: 'Close panel' }`. A component's own `*Label` prop still wins on its instance.
   */
  strings?: Partial<OwnedStrings>
  /**
   * More locales, each a dictionary of every owned string keyed by its language tag, such as
   * `{ de: { close: 'Schließen', … } }`, which `locale` can then name. A key Perron already
   * speaks replaces its dictionary. A release that adds an owned string adds it to
   * `OwnedStrings`, so TypeScript names each key to translate; one still missing shows the
   * English.
   */
  dictionaries?: Readonly<Record<Added, OwnedStrings>>
  /**
   * Overrides "Notifications", the name of the region that holds the toasts
   * @default The locale's
   */
  notificationsLabel?: string
  children?: ReactNode
}

/**
 * Sets the locale of the Perron components inside it, groups their tooltips, so once one is open
 * the next opens at once, and renders the one region at the bottom of the screen where their
 * toasts stack. Without a provider, they speak English, each tooltip waits its full delay and each
 * toast brings a region of its own.
 */
export function PerronProvider<Added extends string = never>({
  locale = 'en',
  strings,
  dictionaries: added,
  notificationsLabel,
  children,
}: PerronProviderProps<Added>) {
  const speech = useMemo<Speech>(() => {
    const own = (added as Partial<Record<string, OwnedStrings>> | undefined)?.[locale]
    const builtIn = (dictionaries as Partial<Record<string, OwnedStrings>>)[locale]
    // an added dictionary over the English, so a key it lacks still says something
    const base = own ? laidOver(dictionaries.en, own) : (builtIn ?? dictionaries.en)
    return { locale, strings: laidOver(base, strings) }
  }, [locale, added, strings])
  return (
    <LocaleContext.Provider value={speech}>
      <Tooltip.Provider>
        <ToastHost notificationsLabel={notificationsLabel}>{children}</ToastHost>
      </Tooltip.Provider>
    </LocaleContext.Provider>
  )
}

/**
 * The owned strings in the nearest PerronProvider's locale, with its `strings` laid over them.
 * Pass a component's `*Label` props as `overrides` to replace one string on one instance; an
 * undefined override keeps the provider's.
 *
 * @example const strings = useOwnedStrings({ close: closeLabel })
 */
export function useOwnedStrings(overrides: Partial<OwnedStrings> = {}): OwnedStrings {
  return laidOver(useContext(LocaleContext).strings, overrides)
}

/**
 * The nearest PerronProvider's locale, `'en'` without one: a tag `Intl.NumberFormat` takes, for a
 * component that formats a number in the language of its words. It may be one the app's
 * dictionaries add.
 */
export function useLocale(): string {
  return useContext(LocaleContext).locale
}
