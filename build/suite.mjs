import { readFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { parseApp } from '@waterfallsuite/core'

export const simulationEntry = 'apps/waterfallsim/app.json'
export const musicEntry = 'apps/waterfallmusic/app.json'

async function load(path, engine) {
  const app = parseApp(JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8')))
  if (app.engine !== engine || path !== 'apps/' + app.slug + '/app.json')
    throw Error('App directory or engine mismatch in ' + path)
  return app
}

export const simulation = await load(simulationEntry, 'simulation')
export const music = await load(musicEntry, 'music')

// Preview a third host without registering a product or changing site routes.
export async function previewManifest(file) {
  if (basename(file) !== 'app.json') throw Error('Choose a manifest named app.json')
  const entry = resolve(file)
  return { entry, app: parseApp(JSON.parse(await readFile(entry, 'utf8'))) }
}
