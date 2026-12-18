// The last step of the package build: tsc compiles src/ to dist/, and this copies each stylesheet
// in src/ to the same place in dist/, beside the built JS that imports it, inside the
// perron.components cascade layer (styles/perron.css). It leaves out what the build leaves out:
// fixtures and the test helpers in src/testing.
// Usage: node scripts/copy-css.ts (from packages/perron)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..')

/** The stylesheets under `src`, by path from it, that ship. */
function shippedCss(src: string) {
  return readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((rel) => rel.endsWith('.css'))
    .filter((rel) => {
      const dirs = rel.split(sep).slice(0, -1)
      return dirs[0] !== 'testing' && !dirs.includes('fixtures')
    })
}

/**
 * A component's stylesheet as it ships: in the perron.components layer, after the statement that
 * orders it above perron.base, so the order holds whichever stylesheet a page loads first. The
 * source stays unlayered, so Storybook and the gates read it as written.
 */
const layered = (css: string) =>
  `@layer perron.base, perron.components;\n@layer perron.components {\n${css}}\n`

for (const rel of shippedCss(join(pkg, 'src'))) {
  mkdirSync(dirname(join(pkg, 'dist', rel)), { recursive: true })
  writeFileSync(join(pkg, 'dist', rel), layered(readFileSync(join(pkg, 'src', rel), 'utf8')))
}
