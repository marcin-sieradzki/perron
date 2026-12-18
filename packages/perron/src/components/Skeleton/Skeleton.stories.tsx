// Skeleton's stories: one line alone with its one prop a control, the three variants side by side
// on the two surfaces a skeleton sits on, and the shape of a detail header while it loads.
import { createRef, type CSSProperties } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'
import { VisuallyHidden } from '../../parts/VisuallyHidden/VisuallyHidden.tsx'
import { Showcase, axis, type Axis } from '../../testing/Showcase.tsx'
import {
  expectNoFocus,
  fill,
  forcedColourSheet,
  heard,
  mounted,
  reducedMotionRules,
  rendered,
  resolve,
  typography,
} from '../../testing/stories.ts'
import { Text } from '../Text/Text.tsx'
import { Skeleton, type SkeletonProps } from './Skeleton.tsx'

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
  args: { variant: 'text' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['text', 'rounded', 'circular'] },
  },
} satisfies Meta<typeof Skeleton>

export default meta

type Story = StoryObj<typeof meta>
type Variant = NonNullable<SkeletonProps['variant']>

const VARIANTS = axis<Variant>(['text', 'rounded', 'circular'])

/** The radius token each variant reads (the spec's Tokens table). */
const RADIUS: Record<Variant, string> = {
  text: 'radius-xs',
  rounded: 'radius-md',
  circular: 'radius-full',
}

/** Every `.pn-Skeleton` root inside `scope`. */
const skeletonsIn = (scope: Element) =>
  Array.from(scope.querySelectorAll<HTMLElement>('.pn-Skeleton'))

/** The one `.pn-Skeleton` root inside `scope`. */
function skeletonIn(scope: Element) {
  const root = scope.querySelector<HTMLElement>('.pn-Skeleton')
  if (!root) throw new Error('no .pn-Skeleton root rendered')
  return root
}

/**
 * The `animation` each top-level `.pn-Skeleton` rule of the loaded sheets declares, as written,
 * so a step can tell which tokens it reads where two tokens share a value.
 */
const declaredAnimations = () =>
  Array.from(document.styleSheets).flatMap((sheet) =>
    Array.from(sheet.cssRules)
      .filter(
        (rule): rule is CSSStyleRule =>
          rule instanceof CSSStyleRule && rule.selectorText === '.pn-Skeleton',
      )
      .map((rule) => rule.style.getPropertyValue('animation'))
      .filter(Boolean),
  )

/**
 * Whether `root` is one line of the typography around it tall: its layout height, which its
 * `scaleY` leaves alone, against the line height it inherits.
 */
const lineTall = (root: HTMLElement) =>
  Math.abs(root.offsetHeight - parseFloat(getComputedStyle(root).lineHeight)) < 1

/**
 * One line alone, on the page surface in the body role, its one prop a control. The test checks it
 * is hidden, empty, one line tall, skipped by Tab, and that its loop stops under reduced motion.
 */
export const Default: Story = {
  decorators: [
    (Story) => (
      <div
        style={{
          ...typography('body'),
          inlineSize: 'var(--perron-size-detail-width)',
          padding: 'var(--perron-space-300)',
          background: 'var(--perron-color-surface-default)',
        }}
      >
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const root = skeletonIn(canvasElement)
    await expect(root.tagName).toBe('SPAN')
    await expect(root).toHaveAttribute('aria-hidden', 'true')
    await expect(root).toHaveAttribute('data-variant', 'text')
    await expect(root.textContent).toBe('')
    await expect(root.childNodes).toHaveLength(0)
    await expect(lineTall(root)).toBe(true)
    await expect(heard(canvasElement)).toBe('')
    // CR-4 and CR-6: no tabindex, no role, and variant never reaches the DOM as an attribute
    await expect(root).not.toHaveAttribute('tabindex')
    await expect(root).not.toHaveAttribute('role')
    await expect(root).not.toHaveAttribute('variant')
    await expectNoFocus(canvasElement)
    // CR-3: the caller's props come first, so none of them can make it speak; its class leads
    await mounted(
      canvasElement,
      <Skeleton aria-hidden={false} className="caller" variant="rounded" />,
      async (host) => {
        const own = await waitFor(() => skeletonIn(host))
        await expect(own).toHaveAttribute('aria-hidden', 'true')
        await expect(own.className).toBe('pn-Skeleton caller')
        await expect(own).toHaveAttribute('data-variant', 'rounded')
      },
    )
    // CR-3: swapping the element through render keeps its class, data-variant, aria-hidden and ref
    const ref = createRef<HTMLElement>()
    await mounted(
      canvasElement,
      <Skeleton ref={ref} variant="circular" render={<div className="caller" />} />,
      async (host) => {
        const swapped = await waitFor(() => skeletonIn(host))
        await expect(swapped.tagName).toBe('DIV')
        await expect(swapped.className).toBe('caller pn-Skeleton')
        await expect(swapped).toHaveAttribute('data-variant', 'circular')
        await expect(swapped).toHaveAttribute('aria-hidden', 'true')
        await expect(ref.current).toBe(swapped)
        await expect(heard(host)).toBe('')
      },
    )
    // CR-3: a function render gets the class, data-variant, aria-hidden and ref in its props
    const functionRef = createRef<HTMLElement>()
    await mounted(
      canvasElement,
      <Skeleton ref={functionRef} variant="rounded" render={(props) => <div {...props} />} />,
      async (host) => {
        const swapped = await waitFor(() => skeletonIn(host))
        await expect(swapped.tagName).toBe('DIV')
        await expect(swapped.className).toBe('pn-Skeleton')
        await expect(swapped).toHaveAttribute('data-variant', 'rounded')
        await expect(swapped).toHaveAttribute('aria-hidden', 'true')
        await expect(functionRef.current).toBe(swapped)
        await expect(heard(host)).toBe('')
      },
    )
    // CR-5: a rule for .pn-Skeleton inside (prefers-reduced-motion: reduce) stops the loop
    const stops = reducedMotionRules('.pn-Skeleton')
    await expect(stops.map((rule) => rule.style.getPropertyValue('animation-name'))).toContain(
      'none',
    )
  },
}

const SURFACES: Axis<string>[] = [
  { label: 'On default', value: 'var(--perron-color-surface-default)' },
  { label: 'On raised', value: 'var(--perron-color-surface-raised)' },
]

/** The frame each variant sits in: a size a caller would give it, on one surface. */
const FRAME: Record<Variant, CSSProperties> = {
  text: { inlineSize: 'var(--perron-space-2400)' },
  rounded: { inlineSize: 'var(--perron-space-2400)', blockSize: 'var(--perron-space-1600)' },
  circular: {},
}

/**
 * The three shapes side by side, each in a sized frame on the page surface and on a raised one.
 * The test checks every cell's fill, radius, size and pulse, and its outline under forced colours.
 */
export const Variants: Story = {
  render: (args) => (
    <Showcase
      rows={VARIANTS}
      columns={SURFACES}
      render={(variant, surface) => (
        <div
          style={{
            ...typography('body'),
            padding: 'var(--perron-space-300)',
            background: surface,
            // an edge, so a raised frame reads on a page of the same colour
            border: 'var(--perron-border-width-025) solid var(--perron-color-border-subtle)',
            borderRadius: 'var(--perron-radius-md)',
          }}
        >
          <div style={FRAME[variant]}>
            <Skeleton {...args} variant={variant} />
          </div>
        </div>
      )}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const roots = skeletonsIn(canvasElement)
    await expect(roots).toHaveLength(VARIANTS.length * SURFACES.length)
    const pulse = rendered('duration-skeleton-pulse', 'animation-duration')
    const easing = rendered('easing-standard', 'animation-timing-function')

    await step('each cell draws its variant in the inset fill, at a size', async () => {
      for (const row of VARIANTS)
        for (const column of SURFACES) {
          const cell = canvasElement.querySelector(
            `[data-row='${row.label}'][data-column='${column.label}']`,
          )!
          const root = skeletonIn(cell)
          const style = getComputedStyle(root)
          await expect(root).toHaveAttribute('data-variant', row.value)
          await expect(root).toHaveAttribute('aria-hidden', 'true')
          await expect(style.backgroundColor).toBe(fill('color-surface-inset'))
          await expect(style.borderTopLeftRadius).toBe(
            resolve('borderTopLeftRadius', `var(--perron-${RADIUS[row.value]})`),
          )
          await expect(root.offsetWidth).toBeGreaterThan(0)
          await expect(root.offsetHeight).toBeGreaterThan(0)
          if (row.value === 'circular') await expect(root.offsetWidth).toBe(root.offsetHeight)
          if (row.value === 'text') await expect(lineTall(root)).toBe(true)
          // CR-8: the loop runs over duration.skeleton-pulse with easing.standard
          await expect(style.animationName).toBe('pn-Skeleton-pulse')
          await expect(style.animationDuration).toBe(pulse)
          await expect(style.animationTimingFunction).toBe(easing)
          await expect(style.animationIterationCount).toBe('infinite')
        }
    })

    await step('the pulse reads duration.skeleton-pulse and easing.standard (CR-8)', async () => {
      // 1600ms is also the selection pulse's and ease is the browser's default timing, so the
      // computed values above can't name the tokens: the rule's own text does
      const [declared] = declaredAnimations()
      await expect(declared).toContain('var(--perron-duration-skeleton-pulse)')
      await expect(declared).toContain('var(--perron-easing-standard)')
    })

    await step('each variant renders in a paragraph and in a heading line', async () => {
      for (const { value } of VARIANTS)
        await mounted(
          canvasElement,
          <>
            <p style={typography('body')}>
              <Skeleton variant={value} />
            </p>
            <Text variant="heading-md" render={<div />}>
              <Skeleton variant={value} />
            </Text>
          </>,
          async (host) => {
            await waitFor(() => expect(skeletonsIn(host)).toHaveLength(2))
            for (const root of skeletonsIn(host)) {
              await expect(root.offsetWidth).toBeGreaterThan(0)
              await expect(root.offsetHeight).toBeGreaterThan(0)
            }
          },
        )
    })

    await step('under forced colours each keeps its shape with a GrayText outline', async () => {
      const sheet = forcedColourSheet('pn-Skeleton')
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
      try {
        for (const root of roots) {
          const style = getComputedStyle(root)
          await expect(style.outlineStyle).toBe('solid')
          await expect(style.outlineColor).toBe(resolve('outlineColor', 'GrayText'))
          await expect(style.outlineWidth).toBe(
            resolve('outlineWidth', 'var(--perron-border-width-025)'),
          )
        }
      } finally {
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
      }
    })
  },
}

/**
 * A detail header while it loads: a round mark beside a heading line, then two body lines, the last
 * shorter, in a region marked busy with one polite "Loading". The test checks each line is its
 * role's line tall, and that the ear hears "Loading" and nothing of the Skeletons.
 */
export const InText: Story = {
  render: (args) => (
    <div
      aria-busy="true"
      data-testid="loading-header"
      style={{
        display: 'grid',
        gap: 'var(--perron-space-200)',
        inlineSize: 'var(--perron-size-detail-width)',
        padding: 'var(--perron-space-400)',
        background: 'var(--perron-color-surface-raised)',
        borderRadius: 'var(--perron-radius-lg)',
      }}
    >
      <VisuallyHidden role="status" aria-live="polite">
        Loading
      </VisuallyHidden>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--perron-space-200)' }}>
        <Text variant="heading-md" render={<div />}>
          <Skeleton {...args} variant="circular" />
        </Text>
        <Text variant="heading-md" render={<div />} style={{ flex: 1 }}>
          <Skeleton {...args} variant="text" />
        </Text>
      </div>
      <Text variant="body-sm">
        <Skeleton {...args} variant="text" />
      </Text>
      <Text variant="body-sm">
        <Skeleton {...args} variant="text" style={{ inlineSize: '60%' }} />
      </Text>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByTestId('loading-header')
    await expect(region).toHaveAttribute('aria-busy', 'true')
    await expect(within(region).getByRole('status')).toHaveTextContent('Loading')
    // the ear hears the one status and no Skeleton (CR-3, DD-1)
    await expect(heard(region)).toBe('Loading')
    const lines = skeletonsIn(region).filter((root) => root.dataset.variant === 'text')
    await expect(lines).toHaveLength(3)
    for (const line of lines) await expect(lineTall(line)).toBe(true)
    const [heading, body, last] = lines
    await expect(heading.offsetHeight).toBeGreaterThan(body.offsetHeight)
    await expect(last.offsetWidth).toBeLessThan(body.offsetWidth)
    // the round mark is the heading's line across
    const mark = skeletonsIn(region).find((root) => root.dataset.variant === 'circular')!
    await expect(mark.offsetHeight).toBe(heading.offsetHeight)
    await expect(mark.offsetWidth).toBe(mark.offsetHeight)
  },
}
