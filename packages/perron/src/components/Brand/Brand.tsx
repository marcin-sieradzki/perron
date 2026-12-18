'use client'
// Brand: a mark beside a wordmark. By default the Mylder mark beside "mylder", drawn inline so its
// colours come from the tokens and follow the theme; an app that isn't Mylder gives its own `mark`
// and `name`. Spec: docs/components/brand.md.
import type { CSSProperties, ReactNode, Ref } from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { given } from '../../internal/nodes.ts'
import { VisuallyHidden } from '../../parts/VisuallyHidden/VisuallyHidden.tsx'
import { useOwnedStrings } from '../../PerronProvider.tsx'
import './Brand.css'

export interface BrandProps extends Omit<useRender.ComponentProps<'span'>, 'children' | 'ref'> {
  /**
   * `full` sets the mark beside the wordmark, as the brand appears by default; `mark` shows the
   * mark alone, for where space is tight, with the brand name read to screen readers.
   * @default 'full'
   */
  variant?: 'full' | 'mark'
  /**
   * The brand's mark, drawn before the name and hidden from screen readers, such as an app's own
   * logo as an `<svg>` or `<img alt="">`. Left out, the Mylder mark, in the theme's colours.
   * @default The Mylder mark
   */
  mark?: ReactNode
  /**
   * The brand's name, for an app that isn't Mylder: seen as given in the wordmark with
   * `variant='full'`, and heard alone with `variant='mark'`. Wins over `brandNameLabel`.
   * @default The locale's brand name, shown lowercase
   */
  name?: string
  /**
   * Overrides "Mylder", the brand name seen in the wordmark, shown lowercase, with
   * `variant='full'`, and heard alone with `variant='mark'`. `name` wins over it.
   * @default The locale's
   */
  brandNameLabel?: string
  /** Merged after `pn-Brand` on the root */
  className?: string
  /** Reaches the root */
  style?: CSSProperties
  /** Reaches the root */
  ref?: Ref<HTMLSpanElement>
}

/**
 * The Mylder mark, a bus dot, an S-tog dot and an estimated ring, with no colours of its own: each
 * shape's fill or stroke comes from Brand.css, so the mark follows the theme. Its geometry is
 * packages/perron/logos/mylder-mark.svg's (CR-3), and it is hidden: the brand name beside it, seen
 * or hidden, is the one thing a screen reader hears (CR-4).
 */
const MARK = (
  <svg
    className="pn-Brand-mark"
    width="27"
    height="19"
    viewBox="0 0 27 19"
    aria-hidden="true"
    focusable="false"
  >
    <circle className="pn-Brand-bus" cx="5.5" cy="12.5" r="4.3" />
    <circle className="pn-Brand-sTog" cx="13.5" cy="5.5" r="4.3" />
    <circle className="pn-Brand-ring" cx="21.5" cy="12.5" r="3.6" strokeWidth="1.7" />
  </svg>
)

/**
 * The brand for the brand slot of a top bar or a kiosk bar: the mark and the wordmark, Mylder's
 * unless the caller gives its own `mark` and `name`.
 */
export function Brand({
  variant = 'full',
  mark,
  name,
  brandNameLabel,
  render,
  ref,
  ...rest
}: BrandProps) {
  const strings = useOwnedStrings({ brandName: brandNameLabel })
  // the caller's name as given, or the owned string, shown lowercase as Mylder's wordmark (CR-8)
  const brandName = name ?? strings.brandName

  // the Mylder mark, or the caller's, hidden in a box of its own so the name is heard once (CR-4, CR-8)
  const drawn =
    mark === undefined ? (
      MARK
    ) : given(mark) ? (
      <span className="pn-Brand-mark" aria-hidden="true">
        {mark}
      </span>
    ) : null

  // the mark, then the wordmark, or with the mark alone the name for screen readers only (CR-2)
  const children = (
    <>
      {drawn}
      {variant === 'full' ? (
        <span className="pn-Brand-wordmark" data-name={name === undefined ? undefined : ''}>
          {brandName}
        </span>
      ) : (
        <VisuallyHidden>{brandName}</VisuallyHidden>
      )}
    </>
  )

  // the rest props first, so the class and data-variant win over them; useRender merges a render
  // element's own props after these, as Base UI does (CR-1)
  const own = { className: 'pn-Brand', 'data-variant': variant, children }
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    props: mergeProps<'span'>(rest, own),
  })
}
