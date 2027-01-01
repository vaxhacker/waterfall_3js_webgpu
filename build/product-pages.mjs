// Product launchers and bookmarks also ship when the example gallery is omitted.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { music, simulation } from './suite.mjs'

const musicDir = `products/${music.slug}`

function escapeTitle(title) {
  return title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function productLinks() {
  return `<a href="../">${escapeTitle(simulation.title)}</a><a href="../${musicDir}/">${escapeTitle(music.title)}</a>`
}

export function checkLauncher(slug, html) {
  assert.ok(html.includes('<title>') && /<script(?: type="module")?>/.test(html), slug)
  assert.doesNotMatch(html, /<script[^>]+(?:src=|id="(?:cascade-audio|field-|aviary-|scripture-|apollo-))/i, slug)
  assert.ok(!html.includes(process.cwd()), `Local path in ${slug}`)
}

export async function writePage(destination, dir, html) {
  await mkdir(join(destination, dir), { recursive: true })
  const path = `${dir}/index.html`
  await writeFile(join(destination, path), html)
  return path
}

// Each alias is two directories below the site root. Relative links preserve
// the hosting prefix, even when the site is mounted under a project path.
function redirect(target, title) {
  return `<!doctype html><meta charset="utf-8"><title>${escapeTitle(title)}</title>
<script>location.replace("${target}" + location.search + location.hash)</script>
<a href="${target}">${escapeTitle(title)}</a>
`
}

export async function writeProductPages(inputs, destination) {
  const html = await readFile(join(inputs, `${music.slug}.html`), 'utf8')
  checkLauncher(music.slug, html)
  assert.ok(Buffer.byteLength(html) < 24 * 1024 * 1024, 'Unexpectedly large hosted Music page')
  assert.ok(html.includes('<base href="../../">'))
  const toMusic = redirect(`../../${musicDir}/`, music.title)
  const toSimulation = redirect('../../', simulation.title)
  return [
    await writePage(destination, musicDir, html),
    await writePage(destination, `products/${simulation.slug}`, toSimulation),
    await writePage(destination, 'apps/waterfallsim', toSimulation),
    await writePage(destination, 'apps/waterfallmusic', toMusic),
    await writePage(destination, 'examples/waterfallmusic', toMusic),
  ]
}
