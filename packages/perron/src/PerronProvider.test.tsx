// PerronProvider picks the locale a component's owned strings come from, and a *Label prop
// overrides one of them on one instance.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PerronProvider, useLocale, useOwnedStrings } from './PerronProvider.tsx'
import { dictionaries } from './locale/index.ts'
import type { Locale } from './locale/index.ts'

function CloseButton({ closeLabel }: { closeLabel?: string }) {
  const strings = useOwnedStrings({ close: closeLabel })
  return <button aria-label={strings.close}>×</button>
}

function ClearButton() {
  return <button aria-label={useOwnedStrings().clear}>×</button>
}

const render = (locale?: Locale, closeLabel?: string) =>
  renderToStaticMarkup(
    locale ? (
      <PerronProvider locale={locale}>
        <CloseButton closeLabel={closeLabel} />
      </PerronProvider>
    ) : (
      <CloseButton closeLabel={closeLabel} />
    ),
  )

describe('PerronProvider', () => {
  it.each([
    ['en', 'Close'],
    ['da', 'Luk'],
    ['sv', 'Stäng'],
    ['nb', 'Lukk'],
  ] as const)('gives the %s close label', (locale, label) => {
    expect(render(locale)).toBe(`<button aria-label="${label}">×</button>`)
  })

  it('reads English without a provider', () => {
    expect(render()).toBe('<button aria-label="Close">×</button>')
  })

  it('lets a *Label prop override one string on one instance', () => {
    expect(render('da', 'Luk kortet')).toBe('<button aria-label="Luk kortet">×</button>')
  })
})

describe("PerronProvider's own strings and dictionaries", () => {
  /** A German dictionary an app adds: every owned string, here the English with its own close. */
  const de = { ...dictionaries.en, close: 'Schließen' }

  function LocaleTag() {
    return <span>{useLocale()}</span>
  }

  it('overrides an owned string app-wide with strings, over the locale it speaks', () => {
    const markup = renderToStaticMarkup(
      <PerronProvider locale="da" strings={{ close: 'Luk vinduet' }}>
        <CloseButton />
      </PerronProvider>,
    )
    expect(markup).toBe('<button aria-label="Luk vinduet">×</button>')
  })

  it('lets a *Label prop win over strings, and keeps the dictionary where strings is undefined', () => {
    const markup = (closeLabel?: string) =>
      renderToStaticMarkup(
        <PerronProvider locale="sv" strings={{ close: 'Stäng rutan', clear: undefined }}>
          <CloseButton closeLabel={closeLabel} />
        </PerronProvider>,
      )
    expect(markup('Stäng kortet')).toBe('<button aria-label="Stäng kortet">×</button>')
    expect(markup()).toBe('<button aria-label="Stäng rutan">×</button>')
  })

  it('speaks a locale its dictionaries add, and gives that locale to number formatting', () => {
    const markup = renderToStaticMarkup(
      <PerronProvider locale="de" dictionaries={{ de }}>
        <CloseButton />
        <LocaleTag />
      </PerronProvider>,
    )
    expect(markup).toBe('<button aria-label="Schließen">×</button><span>de</span>')
  })

  it("replaces one of Perron's own dictionaries given under its key", () => {
    const markup = renderToStaticMarkup(
      <PerronProvider locale="da" dictionaries={{ da: { ...dictionaries.da, close: 'Luk den' } }}>
        <CloseButton />
      </PerronProvider>,
    )
    expect(markup).toBe('<button aria-label="Luk den">×</button>')
  })

  it('shows the English for a key an added dictionary lacks, and for a locale it has no dictionary of', () => {
    const partial = { close: 'Fermer' } as typeof de
    const markup = (locale: string, extra: Record<string, typeof de>) =>
      renderToStaticMarkup(
        <PerronProvider locale={locale} dictionaries={extra}>
          <CloseButton />
          <ClearButton />
        </PerronProvider>,
      )
    expect(markup('fr', { fr: partial })).toBe(
      '<button aria-label="Fermer">×</button><button aria-label="Clear">×</button>',
    )
    expect(markup('fi', {})).toBe(
      '<button aria-label="Close">×</button><button aria-label="Clear">×</button>',
    )
  })

  it('takes only a locale Perron speaks or one its dictionaries add', () => {
    const misuses = [
      // @ts-expect-error a locale with no dictionary
      <PerronProvider locale="de" />,
      // @ts-expect-error a locale its dictionaries don't add
      <PerronProvider locale="fr" dictionaries={{ de }} />,
      // @ts-expect-error an added dictionary must give every owned string
      <PerronProvider locale="de" dictionaries={{ de: { close: 'Schließen' } }} />,
    ]
    expect(misuses).toHaveLength(3)
  })
})
