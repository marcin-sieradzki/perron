'use client'
// Skeleton: a quiet shape that holds the place of one piece of content still loading, drawn where
// that content will appear and in its size. It renders through Base UI's useRender, so `render`
// swaps the element and keeps Perron's class, data attributes and ref (docs/components/skeleton.md).
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import './Skeleton.css'

export interface SkeletonProps
  extends
    Omit<HTMLAttributes<HTMLElement>, 'children' | 'className' | 'style'>,
    Pick<useRender.ComponentProps<'span'>, 'render'> {
  /**
   * The shape it holds the place of: `'text'` a line of the text around it, `'rounded'` a box such
   * as a badge, a chart or a card, `'circular'` a round mark such as a vehicle dot or an icon
   * @default 'text'
   */
  variant?: 'text' | 'rounded' | 'circular'
  /**
   * Joined after `pn-Skeleton` on the root. Sizes it, with the tokens, where its variant's size
   * does not fit
   */
  className?: string
  /** Reaches the root */
  style?: CSSProperties
  /** Reaches the root element, whichever element `render` makes it */
  ref?: Ref<HTMLElement>
}

/** A quiet shape that holds the place of one piece of content still loading. */
export function Skeleton({ variant = 'text', render, ref, ...rest }: SkeletonProps) {
  // variant and render are out of rest, so neither reaches the DOM as an attribute (CR-6)
  const own = {
    className: 'pn-Skeleton',
    'data-variant': variant,
    // merged last, so no prop of the caller's can make it speak (CR-3)
    'aria-hidden': true,
  } as const
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    // the caller's first, so Skeleton's own attributes win and its class comes first
    props: mergeProps<'span'>(rest, own),
  })
}
