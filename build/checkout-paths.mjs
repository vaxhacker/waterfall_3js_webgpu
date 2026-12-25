// Comparison tools also run against releases from before the source tree moved.
// Resolve named subfolders first. A topic can contain both flat files and a former subfolder.
import { existsSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { folders, layers, place } from './folders.mjs'

export function checkoutPath(dir, file) {
  const layer = file.split('/')[1]
  const old = layers[layer]
  if (!old || !existsSync(resolve(dir, old))) return file
  const present = (path) => existsSync(resolve(dir, path)) || existsSync(resolve(dir, path + '.ts'))
  let former
  for (const [from, to] of Object.entries(folders)) {
    if (!file.startsWith(to + '/')) continue
    const original = from + file.slice(to.length)
    if (present(original)) return original
    former = original
  }
  const name = basename(file)
  if (layer === 'interface') {
    for (const group of ['styles', 'samples']) {
      const original = old + '/' + group + '/' + name
      if (present(original)) return original
    }
  }
  const flat = old + '/' + name
  return former && !present(flat) && place(flat) !== file ? former : flat
}

export function checkoutImports(dir, source) {
  return source.replace(/src\/[\w./-]+/g, (file) => checkoutPath(dir, file))
}
