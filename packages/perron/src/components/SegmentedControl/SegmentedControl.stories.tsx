// SegmentedControl's stories: the control alone with every prop a control, the segment in each state
// it can be left in, a disabled control, long labels and label shapes, then the behaviour tests.
// Hover and focus are play steps, not stories.
import { useState } from 'react'
import type { Decorator, Meta, StoryObj } from '@storybook/react-vite'
import { showcase } from '../../testing/Showcase.tsx'
import { expect, fn, userEvent, within } from 'storybook/test'
import { Button } from '../Button/Button.tsx'
import { colour, onHover, pressedAfterHover, rendered, stateFill } from '../../testing/stories.ts'
import { Segment, SegmentedControl, type SegmentedControlProps } from './SegmentedControl.tsx'

/** The spy every story's control reports to; a play that asserts on it clears it first. */
const onChange = fn()

/** A one-line segment's height: the track's, size.control-height.md, less its space.100 padding. */
const oneLineSegment = () =>
  parseFloat(rendered('size-control-height-md', 'height')) -
  2 * parseFloat(rendered('space-100', 'height'))

/** A stop's departures by mode: four segments, "All" first. */
const modes = (
  <>
    <Segment value="all">All</Segment>
    <Segment value="bus">Bus</Segment>
    <Segment value="s-tog">S-tog</Segment>
    <Segment value="metro">Metro</Segment>
  </>
)

const meta = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl,
  args: { 'aria-label': 'Mode', defaultValue: 'all', children: modes, onChange },
} satisfies Meta<typeof SegmentedControl>

export default meta
type Story = StoryObj<typeof meta>
/** The args a story renders with: the meta's and its own. */
type StoryArgs = Parameters<NonNullable<Story['render']>>[0]

/** Three segments, "All" selected, with the state under test on "Bus". */
const threeModes = (bus: { disabled?: boolean } = {}) => (
  <>
    <Segment value="all">All</Segment>
    <Segment value="bus" {...bus}>
      Bus
    </Segment>
    <Segment value="metro">Metro</Segment>
  </>
)

/**
 * A caller that keeps the value in its own state and sets it from `onChange`, unless the story's
 * `onChange` spy returns `false`, which stands for a caller that turns the change down; and a
 * button outside the control that sets the value too.
 */
function ControlledSegmentedControl(args: SegmentedControlProps) {
  const [value, setValue] = useState('all')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'start', gap: 16 }}>
      <SegmentedControl
        {...args}
        defaultValue={undefined}
        value={value}
        onChange={(event, next, details) => {
          if (onChange(event, next, details) !== false) setValue(next)
        }}
      />
      <Button variant="outline" size="small" onClick={() => setValue('bus')}>
        Show buses
      </Button>
    </div>
  )
}

/** A 320 px wide container, as a phone's narrowest screen gives. */
const narrow: Decorator = (Story) => (
  <div style={{ inlineSize: 320 }}>
    <Story />
  </div>
)

/** A segment at rest, not selected: "Bus", beside the selected "All". */
const segmentDefault = {
  args: { children: threeModes() },
} satisfies Story

/** A segment, hovered by the visual check. */
const segmentHover = {
  args: { children: threeModes() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bus = canvas.getByRole('button', { name: 'Bus' })
    const all = canvas.getByRole('button', { name: 'All' })
    await expect(getComputedStyle(bus).color).toBe(colour('--perron-color-text-secondary'))
    await expect(onHover(bus, 'background-color')).toBe('var(--perron-color-surface-hover)')
    await expect(onHover(bus, 'color')).toBe('var(--perron-color-text-primary)')
    await expect(stateFill(bus, ':active')).toBe('var(--perron-color-surface-selected)')
    await expect(pressedAfterHover(bus)).toBe(true)
    // the selected segment takes no hover layer
    await expect(onHover(all, 'background-color')).toBe('')
    await expect(getComputedStyle(all).backgroundColor).toBe(
      rendered('color-surface-raised', 'background-color'),
    )
  },
} satisfies Story

/** A segment, focused by the visual check. */
const segmentFocus = {
  args: { children: threeModes() },
  play: async ({ canvasElement }) => {
    const bus = within(canvasElement).getByRole('button', { name: 'Bus' })
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    await expect(bus).toHaveFocus()
    await expect(bus.matches(':focus-visible')).toBe(true)
    const ring = getComputedStyle(bus)
    await expect(ring.outlineStyle).toBe('solid')
    await expect(ring.outlineColor).toBe(colour('--perron-color-border-focus'))
    await expect(ring.outlineWidth).toBe(rendered('focus-width', 'outline-width'))
    await expect(ring.outlineOffset).toBe(rendered('focus-offset', 'outline-offset'))
    await userEvent.tab({ shift: true })
    await expect(canvasElement).not.toContainElement(document.activeElement as HTMLElement)
  },
} satisfies Story

/** A segment, selected: "Bus", raised with `shadow.thumb`. */
const segmentSelected = {
  args: { defaultValue: 'bus', children: threeModes() },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bus = canvas.getByRole('button', { name: 'Bus' })
    await expect(bus).toHaveAttribute('aria-pressed', 'true')
    await expect(bus).toHaveAttribute('data-pressed')
    const style = getComputedStyle(bus)
    await expect(style.backgroundColor).toBe(rendered('color-surface-raised', 'background-color'))
    await expect(style.boxShadow).toBe(rendered('shadow-thumb', 'box-shadow'))
    await expect(style.color).toBe(colour('--perron-color-text-primary'))
    for (const name of ['All', 'Metro'])
      await expect(canvas.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false')
  },
} satisfies Story

/** A segment, disabled: out of the tab and arrow-key order, and deaf to clicks. */
const segmentDisabled = {
  args: { children: threeModes({ disabled: true }) },
  play: async ({ canvasElement }) => {
    onChange.mockClear()
    const canvas = within(canvasElement)
    const bus = canvas.getByRole('button', { name: 'Bus' })
    await expect(bus).toBeDisabled()
    await expect(bus).toHaveAttribute('data-disabled')
    await expect(getComputedStyle(bus).color).toBe(colour('--perron-color-text-tertiary'))
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'All' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('button', { name: 'Metro' })).toHaveFocus()
    await userEvent.click(bus, { pointerEventsCheck: 0 })
    await expect(bus).toHaveAttribute('aria-pressed', 'false')
    await expect(onChange).not.toHaveBeenCalled()
    await userEvent.tab({ shift: true })
    await expect(canvasElement).not.toContainElement(document.activeElement as HTMLElement)
  },
} satisfies Story

const restingSegment = {
  ...segmentDefault,
  play: async (context: Parameters<NonNullable<Story['play']>>[0]) => {
    await segmentHover.play(context)
    await segmentFocus.play(context)
  },
} satisfies Story

/** The control: four segments, "All" selected. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    onChange.mockClear()
    const canvas = within(canvasElement)
    const segment = (name: string) => canvas.getByRole('button', { name })
    await userEvent.tab()
    await expect(segment('All')).toHaveFocus()
    await expect(segment('All')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.keyboard('{ArrowRight}')
    await expect(segment('Bus')).toHaveFocus()
    await expect(segment('Bus')).toHaveAttribute('aria-pressed', 'false')
    await expect(onChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    await expect(segment('Bus')).toHaveAttribute('aria-pressed', 'true')
    await expect(segment('All')).toHaveAttribute('aria-pressed', 'false')
    await expect(onChange).toHaveBeenCalledTimes(1)
    await expect(onChange).toHaveBeenCalledWith(
      expect.any(Event),
      'bus',
      expect.objectContaining({ reason: 'none' }),
    )
    // pressing the selected segment again keeps it selected, and calls nothing (CR-4)
    await userEvent.keyboard('{Enter}')
    await expect(segment('Bus')).toHaveAttribute('aria-pressed', 'true')
    await expect(onChange).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{End}')
    await expect(segment('Metro')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(segment('All')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(segment('Metro')).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(canvasElement).not.toContainElement(document.activeElement as HTMLElement)
  },
}

/** The segment "Bus" in each state it can be left in: at rest, selected and disabled. */
export const Segments: Story = {
  parameters: {
    // a disabled segment's words are color.text.tertiary, which WCAG 1.4.3 exempts
    // for an inactive control, so axe
    // leaves it out
    a11y: { context: { include: ['body'], exclude: ['[data-row="Disabled"]'] } },
  },
  ...showcase<StoryArgs>(
    [
      { label: 'At rest', story: restingSegment },
      { label: 'Selected', story: segmentSelected },
      { label: 'Disabled', story: segmentDisabled },
    ],
    (args) => <SegmentedControl {...args} />,
  ),
}

/** The whole control disabled: "All" still raised, every label tertiary. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const segments = canvas.getAllByRole('button')
    for (const segment of segments) {
      await expect(segment).toBeDisabled()
      await expect(getComputedStyle(segment).color).toBe(colour('--perron-color-text-tertiary'))
    }
    await userEvent.tab()
    await expect(canvasElement).not.toContainElement(document.activeElement as HTMLElement)
    const all = canvas.getByRole('button', { name: 'All' })
    await expect(all).toHaveAttribute('aria-pressed', 'true')
    await expect(getComputedStyle(all).backgroundColor).toBe(
      rendered('color-surface-raised', 'background-color'),
    )
    ;(document.activeElement as HTMLElement | null)?.blur()
  },
}

/**
 * Three long labels in a 320 px wide container: they wrap inside their segments, and nothing
 * scrolls.
 */
export const LongLabels: Story = {
  args: {
    defaultValue: 'planned-works',
    children: (
      <>
        <Segment value="planned-works">Planned works</Segment>
        <Segment value="data-feed">Data feed problems</Segment>
        <Segment value="diversions">Omkørsler</Segment>
      </>
    ),
  },
  decorators: [narrow],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const control = canvas.getByRole('group', { name: 'Mode' })
    const container = control.parentElement!
    await expect(control.getBoundingClientRect().width).toBeLessThanOrEqual(
      container.getBoundingClientRect().width,
    )
    await expect(container.scrollWidth).toBe(container.clientWidth)
    await expect(control.scrollWidth).toBe(control.clientWidth)
    const longest = canvas.getByRole('button', { name: 'Data feed problems' })
    await expect(longest.getBoundingClientRect().height).toBeGreaterThan(oneLineSegment())
  },
}

/**
 * A label given as a string, as an element and as a list, text then an element, in a 320 px wide
 * container: each renders as one label, and the list wraps as one run of text.
 */
export const LabelShapes: Story = {
  args: {
    defaultValue: 'planned-works',
    children: (
      <>
        <Segment value="planned-works">Planned works</Segment>
        <Segment value="diversions">
          <span>Diversions</span>
        </Segment>
        <Segment value="data-feed">
          Data feed <span>problems</span>
        </Segment>
      </>
    ),
  },
  decorators: [narrow],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const name of ['Planned works', 'Diversions', 'Data feed problems']) {
      const segment = canvas.getByRole('button', { name })
      // one label, the segment's only flex item, whatever shape it was given in
      await expect(segment.children).toHaveLength(1)
      await expect(segment.firstElementChild).toHaveClass('pn-Segment-label')
      await expect(segment.firstElementChild!.getBoundingClientRect().width).toBeLessThanOrEqual(
        segment.getBoundingClientRect().width,
      )
    }
    const list = canvas.getByRole('button', { name: 'Data feed problems' })
    await expect(list.getBoundingClientRect().height).toBeGreaterThan(oneLineSegment())
    // the element wraps with the text before it, whole, on a line below that text's first line: its
    // one box starts at or below the bottom of the box the text's first line gives
    const element = within(list).getByText('problems')
    const before = document.createRange()
    before.selectNodeContents(element.previousSibling!)
    const firstLine = before.getClientRects()[0]
    await expect(element.getClientRects()).toHaveLength(1)
    await expect(element.getClientRects()[0].top).toBeGreaterThanOrEqual(firstLine.bottom)
  },
}

/** A control given `value` and `onChange` from the story's state. */
export const Controlled: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <ControlledSegmentedControl {...args} />,
  play: async ({ canvasElement }) => {
    onChange.mockClear()
    const canvas = within(canvasElement)
    const segment = (name: string) => canvas.getByRole('button', { name })
    onChange.mockReturnValueOnce(false)
    await userEvent.click(segment('Metro'))
    await expect(onChange).toHaveBeenCalledWith(
      expect.any(Event),
      'metro',
      expect.objectContaining({ reason: 'none' }),
    )
    // the change turned down: the value, and so the raised fill, stays
    await expect(segment('Metro')).toHaveAttribute('aria-pressed', 'false')
    await expect(segment('All')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(segment('Metro'))
    await expect(segment('Metro')).toHaveAttribute('aria-pressed', 'true')
    await expect(segment('All')).toHaveAttribute('aria-pressed', 'false')
    const show = segment('Show buses')
    await userEvent.click(show)
    await expect(segment('Bus')).toHaveAttribute('aria-pressed', 'true')
    await expect(segment('Metro')).toHaveAttribute('aria-pressed', 'false')
    await expect(getComputedStyle(segment('Bus')).backgroundColor).toBe(
      rendered('color-surface-raised', 'background-color'),
    )
    show.blur()
    await expect(canvasElement).not.toContainElement(document.activeElement as HTMLElement)
  },
}
