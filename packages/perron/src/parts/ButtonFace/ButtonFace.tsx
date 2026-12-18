// The ButtonFace shared part: what a Button and a LinkButton draw alike, from one stylesheet, so
// the two can't drift: the box at each size, the label, the icons, and the neutral solid and
// outline colours with their hover and pressed fills. The component renders its own root, a
// <button> or an <a>, with its `pn-<Name>` class; ButtonFace renders what goes inside it.
// Internal: composed by components, never exported.
import type { ReactNode } from 'react'
import { given } from '../../internal/nodes.ts'
import './ButtonFace.css'

export interface ButtonFaceProps {
  /** The root's class, which names the parts inside it: `pn-Button` gives `pn-Button-label`. */
  root: 'pn-Button' | 'pn-LinkButton'
  /** An icon before the label, in reading order. Hidden from screen readers. */
  startIcon?: ReactNode
  /** An icon after the label, in reading order. Hidden from screen readers. */
  endIcon?: ReactNode
  /** The label. */
  children?: ReactNode
}

/**
 * The inside of a button or a link button: its icons, each left out when given nothing, round its
 * label.
 */
export function ButtonFace({ root, startIcon, endIcon, children }: ButtonFaceProps) {
  return (
    <>
      {given(startIcon) && (
        <span className={`${root}-startIcon`} aria-hidden="true">
          {startIcon}
        </span>
      )}
      <span className={`${root}-label`}>{children}</span>
      {given(endIcon) && (
        <span className={`${root}-endIcon`} aria-hidden="true">
          {endIcon}
        </span>
      )}
    </>
  )
}
