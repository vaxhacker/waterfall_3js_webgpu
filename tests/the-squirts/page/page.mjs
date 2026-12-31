// Puts one of TheSquirts' Lit pages and its data into a single HTML file that
// opens from disk. The charts, tables and keys on it are the app's own.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { litStyles } from '../../../build/styles.mjs'
import { studioExports } from './studio.mjs'

const here = name => fileURLToPath(new URL(name, import.meta.url))
// Text that is safe between two script tags, whatever it contains.
const inside = text => text.replaceAll('</', '<\\/').replaceAll('<!--', '<\\!--')

/** `name` is results-page or tour-page, `element` the tag it defines. */
export async function page(name, element, title, data) {
  const { outputFiles } = await build({
    entryPoints: [here(`./${name}.ts`)],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    plugins: [litStyles, studioExports],
    tsconfig: here('../../../tsconfig.json'),
  })
  const theme = await readFile(here('./theme.css'), 'utf8')
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</title>
<style>${theme}</style>
<body>
<script type="application/json" id="data">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
<script>${inside(outputFiles[0].text)}
{
  // Set the data first. An element without it has nothing to draw.
  const view = document.createElement('${element}')
  view.data = JSON.parse(document.getElementById('data').textContent)
  document.body.append(view)
}</script>
</html>
`
}
