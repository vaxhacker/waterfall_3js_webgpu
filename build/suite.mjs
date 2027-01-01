import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readProduct } from '@waterfallsuite/core/build'

export const simulationEntry = 'products/waterfallsim/product.json'
export const musicEntry = 'products/waterfallmusic/product.json'

async function load(path, engine) {
  const product = await readProduct(fileURLToPath(new URL('../' + path, import.meta.url)))
  if (product.engine !== engine || path !== 'products/' + product.slug + '/product.json')
    throw Error('Product directory or engine mismatch in ' + path)
  return product
}

export const simulation = await load(simulationEntry, 'simulation')
export const music = await load(musicEntry, 'music')

// Preview a third host without registering a product or changing site routes.
export async function previewManifest(file) {
  const entry = resolve(file)
  return { entry, product: await readProduct(entry) }
}
