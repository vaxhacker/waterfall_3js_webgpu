// Where files belong.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path/posix'
import { test } from 'node:test'
import { layers, place, topics } from '../build/folders.mjs'

const files = (await readdir('src', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.path, entry.name).replaceAll('\\', '/'))

const isIn = (folders, file) => folders.some((folder) => file.startsWith(folder + '/'))

test('every source file has one place, and nothing shares it', () => {
  const homeless = files.filter((file) => !place(file))
  assert.deepEqual(homeless, [], 'Add a word for them to build/folders.mjs')
  const places = files.map(place)
  const shared = places.filter((path, i) => places.indexOf(path) !== i)
  assert.deepEqual(shared, [])
})

test('every folder of a layer is in the table', () => {
  const known = Object.entries(topics).flatMap(([topic, things]) =>
    Object.keys(things).map((thing) => join(topic, thing)),
  )
  const strays = files.map(place).filter((file) => {
    const [, layer, ...path] = file.split('/')
    const folder = path.slice(0, -1).join('/')
    return layer in layers && folder && !known.includes(folder)
  })
  assert.deepEqual(strays, [], 'Add their folder to build/folders.mjs')
})

test('the simulation imports neither the interface nor the renderer', async () => {
  const [simulation, ...others] = Object.entries(layers).map(([now, old]) => [`src/${now}`, old])
  for (const file of files.filter((name) => isIn(simulation, name) && name.endsWith('.ts'))) {
    const text = await readFile(file, 'utf8')
    for (const [, path] of text.matchAll(/\b(?:from|import)[\s(]*'(\.[^']*)'/g)) {
      const target = join(file, '..', path)
      assert.ok(!isIn(others.flat(), target), `${file} imports ${target}`)
    }
  }
})

test('the page shows the folders as they are in the table', async () => {
  const page = await readFile('docs/architecture/FOLDERS.md', 'utf8')
  const shown = page.slice(page.indexOf('\n## Topics')).match(/^ *[\w-]+\/ {2,}.*$/gm)
  const tree = Object.entries(topics).flatMap(([topic, things]) =>
    Object.entries(things).map(([thing, [about]]) =>
      `${thing === '.' ? topic : `  ${thing}`}/`.padEnd(20).concat(about),
    ),
  )
  assert.deepEqual(shown, tree)
})
