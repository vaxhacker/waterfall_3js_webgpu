// Offline developer utility. Set WAT2WASM to the WABT 1.0.39 executable.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const target = new URL('../../packages/waterfall-core/src/audio/cassette-block.ts', import.meta.url)
const original = readFileSync(target, 'utf8')
let updated = original
for (const quality of [4, 8]) {
  const name = 'packet' + quality
  const source = fileURLToPath(new URL(name + '.wat', import.meta.url))
  const bytes = execFileSync(process.env.WAT2WASM || 'wat2wasm', [source, '-o', '-'])
  if (!WebAssembly.validate(bytes)) throw Error('Invalid cassette ' + name)
  const pattern = new RegExp("^const " + name + "Bytes = '[a-zA-Z0-9+/=]*'$", 'gm')
  if (updated.match(pattern)?.length !== 1) throw Error('Expected one embedded ' + name)
  updated = updated.replace(pattern, "const " + name + "Bytes = '" + bytes.toString('base64') + "'")
  console.log('Cassette', name, bytes.length, 'bytes')
}
if (original !== updated) {
  if (process.argv.includes('--check')) throw Error('Run tools/cassette-wasm/generate.mjs to refresh cassette-block.ts')
  writeFileSync(target, updated)
}
