// Icon's stories: one icon with every prop a control, the three sizes, every icon in the set at its
// own size, and an icon that stands alone with a label.
import { createRef, type CSSProperties } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import manifest from '../../../icons/icons.json' with { type: 'json' }
import { showcase } from '../../testing/Showcase.tsx'
import { rendered, typography } from '../../testing/stories.ts'
import { Icon } from './Icon.tsx'
import type { IconName } from './Icon.tsx'

const meta = {
  title: 'Components/Icon',
  component: Icon,
  args: { name: 'search' },
} satisfies Meta<typeof Icon>

export default meta

type Story = StoryObj<typeof meta>
/** The args a story renders with: the meta's and its own. */
type StoryArgs = Parameters<NonNullable<Story['render']>>[0]

/** The token each size renders at. */
const TOKEN = { small: 'icon-size-325', medium: 'icon-size-400', large: 'icon-size-450' } as const

/** The one `.pn-Icon` a canvas renders. */
const iconIn = (canvasElement: HTMLElement) => {
  const icon = canvasElement.querySelector<SVGSVGElement>('.pn-Icon')
  if (!icon) throw new Error('no .pn-Icon rendered')
  return icon
}

/** The icon renders square at the token of its size. */
async function expectSize(icon: Element, size: keyof typeof TOKEN) {
  await expect(icon).toHaveAttribute('data-size', size)
  const want = parseFloat(rendered(TOKEN[size], 'width'))
  const box = icon.getBoundingClientRect()
  await expect(box.width).toBeCloseTo(want, 1)
  await expect(box.height).toBeCloseTo(want, 1)
}

const defaultRef = createRef<SVGSVGElement>()

/** One icon, decorative, at the size it is drawn for. */
export const Default: Story = {
  render: (args) => <Icon {...args} ref={defaultRef} />,
  play: async ({ canvasElement }) => {
    const icon = iconIn(canvasElement)
    await expect(icon.tagName.toLowerCase()).toBe('svg')
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
    await expect(icon).toHaveAttribute('focusable', 'false')
    await expect(icon).not.toHaveAttribute('role')
    await expect(defaultRef.current).toBe(icon)
    await expectSize(icon, 'medium')
  },
}

/** A size's cell: the icon at that size. */
const sized = (size: keyof typeof TOKEN) =>
  ({
    args: { size },
    play: async ({ canvasElement }: { canvasElement: HTMLElement }) =>
      expectSize(iconIn(canvasElement), size),
  }) satisfies Story

/** The three sizes, each an `icon.size` token. */
export const Sizes: Story = {
  ...showcase<StoryArgs>(
    [
      { label: 'Small', story: sized('small') },
      { label: 'Medium', story: sized('medium') },
      { label: 'Large', story: sized('large') },
    ],
    (args) => <Icon {...args} />,
  ),
}

const caption: CSSProperties = {
  ...typography('caption'),
  color: 'var(--perron-color-text-secondary)',
}
const grid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(10rem, 1fr))',
  gap: 'var(--perron-space-200) var(--perron-space-400)',
  margin: 0,
  padding: 0,
  listStyle: 'none',
}
const item: CSSProperties = {
  ...typography('body-sm'),
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--perron-space-200)',
  color: 'var(--perron-color-text-primary)',
}

/** Every icon in icons.json, by category, each at its own size and named beside it. */
export const AllIcons: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--perron-space-400)' }}>
      {Object.entries(manifest).map(([category, icons]) => (
        <section key={category} style={{ display: 'grid', gap: 'var(--perron-space-200)' }}>
          <h3 style={{ ...caption, margin: 0 }}>{category}</h3>
          <ul style={grid}>
            {Object.keys(icons).map((name) => (
              <li key={name} style={item} data-icon={name}>
                <Icon name={name as IconName} />
                {name}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const names = Object.values(manifest).flatMap((icons) => Object.keys(icons))
    const icons = canvasElement.querySelectorAll('.pn-Icon')
    await expect(icons).toHaveLength(names.length)
    for (const name of names) {
      const row = canvasElement.querySelector(`[data-icon='${name}']`)!
      const icon = row.querySelector('.pn-Icon')!
      await expect(icon).toHaveAttribute('aria-hidden', 'true')
      // drawn in the text's colour
      await expect(getComputedStyle(icon).color).toBe(getComputedStyle(row).color)
      await expect(icon.querySelector('path, circle, rect')).not.toBeNull()
    }
  },
}

/** An icon alone, named by its label, beside one hidden next to the words that say it. */
export const Labelled: Story = {
  args: { name: 'warning' },
  render: (args) => (
    <div style={{ display: 'flex', gap: 'var(--perron-space-400)', alignItems: 'center' }}>
      <Icon {...args} label="Delays" />
      <span style={item}>
        <Icon {...args} />
        Delays
      </span>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const image = canvas.getByRole('img', { name: 'Delays' })
    await expect(image).toHaveClass('pn-Icon')
    await expect(image).not.toHaveAttribute('aria-hidden')
    await expect(canvas.getAllByRole('img')).toHaveLength(1)
    const hidden = canvasElement.querySelectorAll('.pn-Icon[aria-hidden="true"]')
    await expect(hidden).toHaveLength(1)
  },
}
