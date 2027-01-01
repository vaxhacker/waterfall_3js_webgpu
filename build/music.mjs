import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { musicDocument } from '@waterfallsuite/core/build'
import { music, musicEntry } from './suite.mjs'
import { publicImports } from './host.mjs'
import { workspace } from './workspace.mjs'

export async function buildMusic(offline = false) {
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  const html = await musicDocument(musicEntry, { version, offline, base: '../../', alias: workspace, plugins: [publicImports] })
  const dir = '.cache/products'
  await mkdir(dir, { recursive: true })
  const path = dir + '/' + music.slug + (offline ? '-offline' : '') + '.html'
  await writeFile(path, html)
  console.log(music.title, path)
  return html
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await buildMusic(process.argv.includes('--offline'))
