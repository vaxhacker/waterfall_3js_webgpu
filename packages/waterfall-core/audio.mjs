// The hosted site and single-file exports share the same recording inventory.
// Keep the browser's lookup keys, catalog order and script IDs stable.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const waves = ['water', 'church', 'hall', 'reactor', 'forest', 'rivet-kits'].map(name => `audio/${name}.wav`)
const catalogs = [
  ['aviary', 'aviary-recordings.json'],
  ['apollo', 'apollo-tapes.json'],
  ['field', 'field-recordings.json'],
  ['scripture', 'scripture-cuts.json'],
]

async function readCatalog(name) {
  const file = new URL(`./src/sim/${name}`, import.meta.url)
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    // A source checkout shares Studio's catalogs. The package ships its own copy.
    if (error.code !== 'ENOENT' || !import.meta.url.endsWith('/packages/waterfall-core/audio.mjs')) throw error
    return JSON.parse(await readFile(new URL(`../../src/sim/${name}`, import.meta.url), 'utf8'))
  }
}

async function recordings() {
  const collections = await Promise.all(catalogs.map(async ([folder, catalog]) => {
    const entries = await readCatalog(catalog)
    const ids = new Set()
    return entries.map(({ file, format = 'mp3' }) => {
      if (typeof file !== 'string' || !/^[a-z0-9_-]+$/i.test(file) || !['mp3', 'ogg'].includes(format))
        throw Error(`Invalid recording in ${catalog}`)
      if (ids.has(file)) throw Error(`Duplicate recording ${file} in ${catalog}`)
      ids.add(file)
      return { path: `audio/${folder}/${file}.${format}`, id: `${folder}-${file}` }
    })
  }))
  return collections.flat()
}

/** Relative paths to serve on demand. No sample bytes are read. */
export async function audioAssets() {
  return [...waves, ...(await recordings()).map(item => item.path)]
}

/** Embed the same assets for file URLs. Each recording decodes only on request. */
export async function studioAudio(root = 'public') {
  const encode = path => readFile(join(root, path), 'base64')
  const audio = Object.fromEntries(await Promise.all(waves.map(async path =>
    [path, 'data:audio/wav;base64,' + await encode(path)])))
  const archive = await Promise.all((await recordings()).map(async ({ path, id }) => ({
    path,
    tag: `<script type="text/plain" id="${id}">${await encode(path)}</script>`,
  })))
  const audioJSON = JSON.stringify(audio)
  const tag = `<script type="application/json" id="cascade-audio">${audioJSON}</script>`
  return { audio, archive, tag, recordings: archive.map(item => item.tag).join(''), audioJSON }
}
