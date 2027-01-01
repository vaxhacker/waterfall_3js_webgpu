// Publish the reviewed launchers, never the SDK workspace or a cache directory.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { libraries } from './sdk-examples.mjs'
import { checkLauncher, productLinks, writePage } from './product-pages.mjs'

const scope = id => libraries[id].slug ?? libraries[id].name.split('/')[0].slice(1)

export const examplePages = [
  { slug: scope('calculator'), title: 'CalculatorSimulator', detail: 'Plot a curve, trace a point and find the maximum.', art: 'graph' },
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
  const cards = featured => examplePages.filter(example => Boolean(example.art) === featured)
    .map(({ slug, title, detail, art }) => {
      const graphic = art ? `<svg class="cover" viewBox="0 0 300 116" aria-hidden="true"><use href="#${art}"/></svg>` : ''
      return `<a href="./${slug}/">${graphic}<span class="title">${title}</span><span class="detail">${detail}</span></a>`
    }).join('\n')
  return template.replace('<!-- products -->', productLinks)
    .replace('<!-- featured -->', cards(true)).replace('<!-- demos -->', cards(false))
}

export async function writeExamplePages(inputs, destination, workerName) {
  assert.match(workerName, /^terrain-[a-f0-9]{12}\.js$/)
  const paths = []
  for (const { slug } of examplePages) {
    assert.match(slug, /^[a-z0-9][a-z0-9-]*$/)
    let html = await readFile(join(inputs, slug + '.html'), 'utf8')
    if (slug === 'waterfall') {
      assert.ok(html.includes('content="terrain-dev.js"'))
      html = html.replace('<head>', '<head><base href="../../">')
        .replace('content="terrain-dev.js"', 'content="' + workerName + '"')
      assert.ok(html.includes('<base href="../../">'))
    }
    checkLauncher(slug, html)
    paths.push(await writePage(destination, `examples/${slug}`, html))
  }
  paths.push(await writePage(destination, 'examples', await exampleDirectory()))
  return paths
}

export async function buildExamplePages(destination, workerName) {
  execFileSync(process.execPath, ['build/sdk-waterfallsim.mjs', '--hosted'], { stdio: 'inherit' })
  return writeExamplePages('.cache/sdk/hosted', destination, workerName)
}
