// Package each public surface once. The suite SDK uses the same installed
// Studio, controls and instrument modules as independent consumers.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { packSDK } from './sdk.mjs'
import { packStudio } from './sdk-studio.mjs'
import { packExample, packMusic } from './sdk-examples.mjs'

export async function packCore() {
  const cwd = resolve('packages/waterfall-core')
  const manifest = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
  const output = resolve('.cache/sdk')
  await mkdir(output, { recursive: true })
  const [packed] = JSON.parse(execFileSync('npm',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', output], { cwd, encoding: 'utf8' }))
  const files = new Set(packed.files.map(file => file.path))
  for (const file of manifest.files) if (!files.has(file) && ![...files].some(path => path.startsWith(file + '/'))) throw Error('Missing WaterfallCore file ' + file)
  console.log('Packed', manifest.name, packed.filename)
  return { manifest, archive: join(output, packed.filename) }
}

export async function packEngines() {
  return [await packSDK(), await packStudio(), await packCore(), await packMusic(), await packExample('phosphor')]
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await packEngines()
