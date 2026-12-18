'use client'
// Icon: one of Perron's icons, a file in packages/perron/icons/, drawn inline in currentColor at an
// icon.size token. Decorative unless it has a label. Its drawings are icons.ts, which Icon.test.tsx
// generates from the files and icons.json. Spec: docs/components/icon.md.
import { createElement, type CSSProperties, type Ref } from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { ICONS, type IconName } from './icons.ts'
import './Icon.css'

export type { IconName } from './icons.ts'

export interface IconProps extends Omit<useRender.ComponentProps<'svg'>, 'children' | 'ref'> {
  /** Which icon to draw: the name of its file in `icons/`, as `icons.json` lists it */
  // perron-allow(props): the name picks one of the icon files, a union of their names that no form submits
  name: IconName
  /**
   * The icon's size, an `icon.size` token: `small` (13 px) beside label and caption text, `medium`
   * (16 px) inside controls, `large` (18 px) in top bar buttons. Left out, the size the icon is
   * drawn for, as `icons.json` gives it.
   * @default The icon's own, from icons.json
   */
  size?: 'small' | 'medium' | 'large'
  /**
   * What the icon says when it stands alone and nothing beside it says it. Given, the icon is an
   * image named by it; left out, the icon is decorative and hidden from screen readers.
   */
  label?: string
  /** Merged after `pn-Icon` on the root */
  className?: string
  /** Reaches the root */
  style?: CSSProperties
  /** Reaches the root */
  ref?: Ref<SVGSVGElement>
}

/** One of Perron's icons, in the colour of the text around it, decorative unless it has a `label`. */
export function Icon({ name, size, label, render, ref, ...rest }: IconProps) {
  const icon = ICONS[name] as (typeof ICONS)[IconName] | undefined
  const named = Boolean(label)
  // the caller's props first, so the class, size, drawing and its name or hiding win (CR-5)
  const own = {
    className: 'pn-Icon',
    'data-size': size ?? icon?.size,
    viewBox: icon ? `0 0 ${icon.grid} ${icon.grid}` : undefined,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: icon?.strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    focusable: 'false' as const,
    // decorative, or an image named by its label (CR-3)
    'aria-hidden': named ? undefined : true,
    role: named ? 'img' : undefined,
    'aria-label': named ? label : undefined,
    children: icon?.shapes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs })),
  }
  const element = useRender({
    defaultTagName: 'svg',
    render,
    ref,
    props: mergeProps<'svg'>(rest, own),
  })
  // a name no file has draws nothing, rather than an empty box (DD-2)
  return icon ? element : null
}
