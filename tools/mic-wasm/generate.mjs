// Runtime builds use the inline bytes. To check or refresh them, run
// WAT2WASM=/path/to/wat2wasm node tools/mic-wasm/generate.mjs [--check]
// WABT 1.0.39 is a developer tool only.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('kernel.wat', import.meta.url))
const target = new URL('../../packages/waterfall-core/src/audio/field/block.ts', import.meta.url)
const bytes = execFileSync(process.env.WAT2WASM || 'wat2wasm', [source, '-o', '-'])
if (!WebAssembly.validate(bytes)) throw Error('Invalid Studio mic kernel')
const text = readFileSync(target, 'utf8')
const pattern = /^const encoded = '[a-zA-Z0-9+/=]*'$/m
if (!pattern.test(text)) throw Error('Missing inline Studio mic kernel')
const updated = text.replace(pattern, "const encoded = '" + bytes.toString('base64') + "'")
if (updated !== text) {
  if (process.argv.includes('--check')) throw Error('Run tools/mic-wasm/generate.mjs to refresh block.ts')
  writeFileSync(target, updated)
}
console.log('Studio microphone block verified, ' + bytes.length + ' bytes')
