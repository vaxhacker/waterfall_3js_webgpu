import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

// Both products ship independently of the examples. Duet is a consumer of the
// music package, so it receives only its own launchers and static resources.
export const music = {
  name: '@waterfallmusic/sdk',
  root: 'packages/waterfall-core/music',
  hosts: ['waterfallmusic/main.ts', 'waterfallmusic/cover.svg', 'page.html'],
}
export const mixerHosts = ['main.ts', 'duet.ts', 'index.html', 'desktop.css', 'clips.css']

// A consumer receives the launchers and page resources, never the library source.
function extension(id, name) {
  return { name, root: 'packages/waterfall-core/extensions/' + id, optional: true, hosts: ['main.ts', 'index.html'] }
}

export const libraries = {
  calculator: extension('calculator', '@calculatorsimulator/sdk'),
  phosphor: {
    name: '@phosphor/sdk',
    root: 'packages/waterfall-core/phosphor',
    hosts: ['main.ts', 'index.html', 'afterglow.mp3'],
  },
  cala: { ...extension('cala', '@calastudio/sdk'), slug: 'cala' },
  '4x': extension('4x', '@4xsimulator/sdk'),
  map: extension('map', '@mapsimulator/sdk'),
}

export function libraryModules(id, manifest) {
  return publicModules(libraries[id], manifest)
}

export function publicModules({ name, hosts }, manifest) {
  assert.equal(manifest.name, name)
  const files = []
  for (const [key, file] of Object.entries(manifest.exports)) {
    assert.match(key, /^\.\/[\w-]+(?:\/[\w-]+)*$/)
    assert.match(file, /^\.\/(?:[\w-]+\/)*[\w-]+\.ts$/)
    const path = file.slice(2)
    assert.ok(!hosts.includes(path), 'Cannot export a launcher: ' + path)
    assert.ok(!files.includes(path), 'Duplicate export: ' + path)
    files.push(path)
  }
  assert.ok(files.length > 0)
  return files.sort()
}

export function packExample(id) {
  return pack(resolve(libraries[id].root), libraries[id])
}

export function packMusic() {
  return pack(resolve(music.root), music)
}

async function pack(cwd, library) {
  const manifest = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
  const output = resolve('.cache/sdk')
  const modules = publicModules(library, manifest)
  await mkdir(output, { recursive: true })
  const [packed] = JSON.parse(execFileSync('npm',
    ['pack', '--json', '--ignore-scripts', '--pack-destination', output], { cwd, encoding: 'utf8' }))
  assert.deepEqual(packed.files.filter(f => /\.[cm]?[jt]sx?$/.test(f.path)).map(f => f.path).sort(), modules)
  console.log('Packed', manifest.name, modules.length, 'public modules')
  return { manifest, archive: join(output, packed.filename) }
}
