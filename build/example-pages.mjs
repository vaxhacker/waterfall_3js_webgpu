// Publish the reviewed launchers, never the SDK workspace or a cache directory.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { libraries } from './sdk-examples.mjs'

const scope = id => libraries[id].slug ?? libraries[id].name.split('/')[0].slice(1)

export const examplePages = [
  { slug: scope('calculator'), title: 'CalculatorSimulator', detail: 'Plot a curve, trace a point and find the maximum.', art: 'graph' },
  { slug: scope('mixer'), title: 'WaterfallMusic', detail: 'Sequence a pattern and mix instruments on a MIDI workstation.', art: 'music' },
  { slug: scope('phosphor'), title: 'Phosphor', detail: 'Play a track and sculpt the light with music and video.', art: 'phosphor' },
  { slug: scope('map'), title: 'MapSimulator', detail: 'Explore the atlas, design a unit and chart its course.', art: 'map' },
  { slug: scope('4x'), title: '4XSimulator', detail: 'Chart a galaxy, rule an empire and replay your first decade.', art: 'galaxy' },
  { slug: 'donut', title: 'Donut Simulator', detail: 'Morph a torus into a sphere and measure the arc between pins.', art: 'donut' },
  { slug: scope('cala'), title: 'Cala', detail: 'An offline ceramic pattern studio and a TypeScript kit for building your own' },
  { slug: 'waterfall', title: 'Waterfall viewer', detail: 'Browse scenes, step through the flow and save a still.' },
  { slug: 'video', title: 'Signal desk', detail: 'Try video effects and freeze a frame.' },
  { slug: 'duet', title: 'Duet', detail: 'Edit two tracks with a mixer, EQ and history windows.' },
  { slug: 'mixer', title: 'Duet compact', detail: 'Load two clips, pan them and export a stereo WAV.' },
  { slug: 'controls', title: 'Gradient Press', detail: 'Mix two colors and copy the CSS gradient.' },
  { slug: 'input', title: 'Pad Check', detail: 'Compare raw controller input with the adjusted response.' },
  { slug: 'notes', title: 'Daybook', detail: 'Write a note, rewind its history and restore a draft.' },
]

export async function exampleDirectory() {
  const template = await readFile(new URL('./examples.html', import.meta.url), 'utf8')
  const cards = featured => examplePages.filter(app => Boolean(app.art) === featured)
    .map(({ slug, title, detail, art }) => {
      const graphic = art ? `<svg class="cover" viewBox="0 0 300 116" aria-hidden="true"><use href="#${art}"/></svg>` : ''
      return `<a href="./${slug}/">${graphic}<span class="title">${title}</span><span class="detail">${detail}</span></a>`
    }).join('\n')
  return template.replace('<!-- apps -->', cards(true)).replace('<!-- demos -->', cards(false))
}

// WaterfallMusic's standalone bundle embeds the pictures and meshes for every
// panel. The hosted desk can use the same content-addressed files as the site.
// Match whole literals by content, never by name or a previous build's files.
async function shareMusicAssets(html, destination, outputs) {
  const embedded = /"data:(?:image\/webp|application\/octet-stream);base64,([A-Za-z0-9+/]+=*)"/g
  const sizes = new Set(Array.from(html.matchAll(embedded), ([, data]) => Buffer.byteLength(data, 'base64')))
  const shared = new Map()
  for (const path of outputs) {
    if (!/^assets\/[\w.-]+-[A-Z0-9]{8}\.(?:webp|bin)$/.test(path)) continue
    const file = join(destination, path)
    // Skip large textures which aren't in the music bundle.
    if (!sizes.has((await stat(file)).size)) continue
    const type = path.endsWith('.webp') ? 'image/webp' : 'application/octet-stream'
    shared.set(`"data:${type};base64,${await readFile(file, 'base64')}"`, JSON.stringify(path))
  }
  return html.replace(embedded, literal => shared.get(literal) ?? literal)
}

export async function writeExamplePages(inputs, destination, workerName, outputs = []) {
  assert.match(workerName, /^terrain-[a-f0-9]{12}\.js$/)
  const paths = []
  async function save(dir, html) {
    await mkdir(join(destination, dir), { recursive: true })
    const path = dir + '/index.html'
    await writeFile(join(destination, path), html)
    paths.push(path)
  }
  for (const { slug } of examplePages) {
    assert.match(slug, /^[a-z0-9][a-z0-9-]*$/)
    let html = await readFile(join(inputs, slug + '.html'), 'utf8')
    if (slug === 'waterfall') {
      assert.ok(html.includes('content="terrain-dev.js"'))
      html = html.replace('<head>', '<head><base href="../../">')
        .replace('content="terrain-dev.js"', 'content="' + workerName + '"')
    }
    if (slug === 'waterfallmusic' || slug === 'waterfall') assert.ok(html.includes('<base href="../../">'))
    if (slug === 'waterfallmusic' && outputs.length) html = await shareMusicAssets(html, destination, outputs)
    assert.ok(html.includes('<title>') && /<script(?: type="module")?>/.test(html), slug)
    assert.doesNotMatch(html, /<script[^>]+(?:src=|id="(?:cascade-audio|field-|aviary-|scripture-|apollo-))/i, slug)
    assert.ok(!html.includes(process.cwd()), 'Local path in ' + slug)
    await save('examples/' + slug, html)
  }
  await save('examples', await exampleDirectory())
  return paths
}

export async function buildExamplePages(destination, workerName, outputs) {
  execFileSync(process.execPath, ['build/sdk-waterfallsim.mjs', '--hosted'], { stdio: 'inherit' })
  return writeExamplePages('.cache/sdk/hosted', destination, workerName, outputs)
}
