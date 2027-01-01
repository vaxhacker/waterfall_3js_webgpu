import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { test } from 'node:test'
import { sanctuary115 } from './fixtures/sanctuary-115.mjs'
import { basename, dirname, join } from 'node:path'
import { createHash } from 'node:crypto'
import { assetsIn, isAsset } from '../build/assets.mjs'
import { brand } from '../build/identity.mjs'

const read = (file) => readFile(file, 'utf8')
const links = (text) => [
  ...Array.from(text.matchAll(/\]\(([^)\s]+)\)/g), (match) => match[1]),
  ...Array.from(text.matchAll(/(?:src|srcset|href)="([^"]+)"/g), (match) => match[1]),
]

function anchorIndex(text) {
  const names = new Set(
    Array.from(text.matchAll(/^#{1,6}\s+(.+)$/gm), ([, title]) =>
      title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .trim()
        .replace(/\s/g, '-'),
    ),
  )
  for (const [, name] of text.matchAll(/<a\s+(?:id|name)="([^"]+)"/gi)) names.add(name)
  return { names, lineCount: text.replace(/\n$/, '').split('\n').length }
}

function hasAnchor({ names, lineCount }, anchor) {
  const lines = /^L([1-9]\d*)(?:-L([1-9]\d*))?$/.exec(anchor)
  if (!lines) return names.has(anchor)
  const first = Number(lines[1])
  const last = Number(lines[2] ?? lines[1])
  return last >= first && last <= lineCount
}

test('source line references stay within the linked document, alongside named headings', () => {
  const sample = anchorIndex('# A heading\n\nA paragraph.\n<a id="group-04"></a>')
  for (const name of ['a-heading', 'group-04', 'L1', 'L3', 'L1-L3']) assert.ok(hasAnchor(sample, name), name)
  for (const name of ['missing', 'L0', 'L5', 'L3-L1', 'L2-L5']) assert.ok(!hasAnchor(sample, name), name)
  const named = anchorIndex('<a name="section"></a>\n')
  assert.ok(hasAnchor(named, 'section'))
  assert.ok(!hasAnchor(named, 'L2'))
})

test('directory guides stay out of public assets and picture signatures', async () => {
  for (const folder of ['packages/waterfall-core/public', 'packages/waterfall-core/public/audio/field', 'packages/waterfall-core/public/museum', 'packages/waterfall-core/public/minerals', 'packages/waterfall-core/public/gallery']) {
    const files = await readdir(folder)
    assert.equal(isAsset(join(folder, 'README.md')), false)
    assert.deepEqual(await assetsIn(folder), files.filter(name => name !== 'README.md').sort())
  }
})

test('every scene list marks the lightning scenes', async () => {
  for (const file of ['docs/CATALOG.md', 'docs/reviews/MACROS.md', 'docs/reviews/SCENE-FINAL.md'])
    assert.match(await read(file), /\[Jade Monsoon\]\([^)]*\) ⚡/, file)
})

test('no guide leads to the Sound tab, which went away with the Simulation panel', async () => {
  const lost = []
  for (const name of await readdir('docs', { recursive: true })) {
    // One review describes the old tab.
    if (!name.endsWith('.md') || name.endsWith('WORKFLOWS-13.md')) continue
    const text = await read(join('docs', name))
    if (/Sound → |the sound tab|Scene followers & triggers/i.test(text)) lost.push(name)
  }
  assert.deepEqual(lost, [])
})

test('documentation images, internal anchors and short links point to the current catalog', async () => {
  const catalog = await read('docs/CATALOG.md')
  const direct = new Set(links(catalog))
  const missing = []
  const files = (await readdir('.')).filter((name) => name.endsWith('.md') && /^[A-Z]/.test(name))
  for (const directory of ['docs', 'reports']) {
    for (const name of await readdir(directory, { recursive: true })) {
      if (name.endsWith('.md')) files.push(join(directory, name))
    }
  }
  for (const directory of ['analytics', 'build', 'examples', 'packages', 'renders', 'tests']) {
    for (const name of await readdir(directory, { recursive: true })) {
      if (basename(name) === 'README.md') files.push(join(directory, name))
    }
  }
  const checked = new Set()
  const anchors = new Map()
  for (const doc of files) {
    const text = await read(doc)
    assert.doesNotMatch(text, /^(?:<{7}|>{7})(?: |$)/m, doc)
    for (const link of links(text)) {
      if (/^https?:/.test(link)) {
        if (link.startsWith(brand.homepage) && /^#(?:p|t)=/.test(link.slice(brand.homepage.length)) && !direct.has(link))
          missing.push(`${doc} → ${link}`)
        continue
      }
      const [path, anchor] = link.split('#')
      const file = path ? join(dirname(doc), decodeURIComponent(path)) : doc
      const target = `${file}#${anchor ?? ''}`
      if (checked.has(target)) continue
      checked.add(target)
      try {
        const item = await stat(file)
        if (item.isFile() && item.size === 0) missing.push(`${doc} → ${file}`)
        if (anchor && (file.endsWith('.md') || /^L\d/.test(anchor))) {
          if (!anchors.has(file)) anchors.set(file, anchorIndex(file === doc ? text : await read(file)))
          if (!hasAnchor(anchors.get(file), anchor)) missing.push(`${doc} → ${link}`)
        }
      } catch {
        missing.push(`${doc} → ${link}`)
      }
    }
  }
  assert.deepEqual(missing, [])
})

test('gallery links load complete scenes and workstation comparisons keep the waterfall fixed', async () => {
  const { m } = await import('./gpu-commands.mjs')
  const gallery = 'WORKSTATIONS-30.md'
  // Preview 30 and 31 pictured Hidden Sanctuary before its water was retuned.
  // Keep the spray, lighting and fitted landscape used in those shots.
  const sanctuary = {
    ...m.preset(0),
    hallCut: 1, resortReplace: 0,
    ...sanctuary115, spray: 129, realLight: 0, realAir: 1, realShade: 1, realFootLine: 0, realGlow: 0,
  }
  const themes = new Set()
  const flows = new Set()
  const camera = new m.CameraRig()
  const sim = new m.Simulation()
  for (const file of await readdir('docs/reviews')) {
    if (!file.endsWith('.md')) continue
    const saved = links(await read(join('docs/reviews', file))).filter(link => link.includes('/#scene='))
    for (const link of new Set(saved)) {
      const url = new URL(link)
      const scene = await m.readShare(url.hash)
      const { settings, index } = m.restoreScene(scene, camera, sim)
      if (file === 'MORPHEUS-31.md') {
        assert.equal(index, 0)
        assert.deepEqual(settings, {
          ...sanctuary,
          flow: settings.flow,
          worksEnabled: false,
          hardFloor: false,
          basin: 42,
          opening: 2,
          depth: 3.5,
          bankStart: 1.2,
          plunge: 0.12,
          swell: 0.05,
          current: 0.05,
        })
        flows.add(settings.flow)
      }
      if (file !== gallery) continue
      assert.equal(index, 0)
      assert.deepEqual(settings, { ...sanctuary, ...m.palette(settings.theme) })
      themes.add(settings.theme)
    }
  }
  assert.deepEqual(flows, new Set([0, 13]))
  assert.deepEqual(themes, new Set(['CDE', 'Solaris OpenWindows', 'Sun NeWS', 'OSF/Motif', 'NeXTSTEP', 'SGI IRIX']))
})

test('source and package metadata identify the unmodified AGPL version 3 license', async () => {
  const pkg = JSON.parse(await read('package.json'))
  const lock = JSON.parse(await read('package-lock.json'))
  assert.equal(pkg.license, 'AGPL-3.0-only')
  assert.equal(lock.packages[''].license, pkg.license)
  assert.equal(pkg.version, lock.packages[''].version)
  assert.equal(lock.version, pkg.version)
  const text = (await read('LICENSE')).replaceAll('\r\n', '\n')
  assert.equal(
    createHash('sha256').update(text).digest('hex'),
    '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0',
  )
  assert.match(await read('README.md'), /\]\(LICENSE\)/)
})
