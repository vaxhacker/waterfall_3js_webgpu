import { readFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { parseProduct } from '@waterfallsuite/core'

export const simulationEntry = 'products/waterfallsim/product.json'
export const musicEntry = 'products/waterfallmusic/product.json'

async function load(path, engine) {
  const product = parseProduct(JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8')))
  if (product.engine !== engine || path !== 'products/' + product.slug + '/product.json')
    throw Error('Product directory or engine mismatch in ' + path)
  return product
}

export const simulation = await load(simulationEntry, 'simulation')
export const music = await load(musicEntry, 'music')

// Preview a third host without registering a product or changing site routes.
export async function previewManifest(file) {
  if (basename(file) !== 'product.json') throw Error('Choose a manifest named product.json')
  const entry = resolve(file)
  return { entry, product: parseProduct(JSON.parse(await readFile(entry, 'utf8'))) }
}
