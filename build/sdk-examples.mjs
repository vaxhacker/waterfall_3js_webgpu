import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

// One table drives the source check, package install and host file allowlist.
// A consumer receives the launchers and page resources, never the library source.
export const libraries = {
  calculator: { name: '@calculatorsimulator/sdk', hosts: ['main.ts', 'index.html'] },
  mixer: {
    name: '@waterfallmusic/sdk',
    hosts: [
      'main.ts', 'duet.ts', 'waterfallmusic/main.ts', 'waterfallmusic/start.ts', 'waterfallmusic/cover.svg',
      'index.html', 'desktop.css', 'clips.css',
    ],
  },
  phosphor: { name: '@phosphor/sdk', hosts: ['main.ts', 'index.html', 'afterglow.mp3'] },
  cala: { name: '@calastudio/sdk', slug: 'cala', hosts: ['main.ts', 'index.html'] },
  '4x': { name: '@4xsimulator/sdk', hosts: ['main.ts', 'index.html'] },
  map: { name: '@mapsimulator/sdk', hosts: ['main.ts', 'index.html'] },
}

export function libraryModules(id, manifest) {
  const { name, hosts } = libraries[id]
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

export async function packExample(id) {
  const cwd = resolve('examples', id)
  const manifest = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
  const output = resolve('.cache/sdk')
  const modules = libraryModules(id, manifest)
  const [packed] = JSON.parse(execFileSync('npm',
    ['pack', '--json', '--ignore-scripts', '--pack-destination', output], { cwd, encoding: 'utf8' }))
  assert.deepEqual(packed.files.filter(f => /\.[cm]?[jt]sx?$/.test(f.path)).map(f => f.path).sort(), modules)
  console.log('Packed', manifest.name, modules.length, 'public modules')
  return { manifest, archive: join(output, packed.filename) }
}
