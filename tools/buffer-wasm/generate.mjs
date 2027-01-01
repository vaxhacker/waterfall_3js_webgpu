// Only the developer tool needs WABT 1.0.39. Use stdout so parallel
// --check invocations never race over a scratch file or touch the player.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('kernel.wat', import.meta.url))
const target = new URL('../../packages/waterfall-core/music/waterfallmusic/buffering.ts', import.meta.url)
const bytes = execFileSync(process.env.WAT2WASM || 'wat2wasm', [source, '-o', '-'])
new WebAssembly.Module(bytes)
const text = readFileSync(target, 'utf8')
const pattern = /^(const bufferBytes =\s*)'[A-Za-z0-9+/=]*'$/m
if (!pattern.test(text)) throw Error('Missing inline buffer kernel')
const updated = text.replace(pattern, "$1'" + bytes.toString('base64') + "'")
if (updated !== text) {
  if (process.argv.includes('--check')) throw Error('Run tools/buffer-wasm/generate.mjs to refresh buffering.ts')
  writeFileSync(target, updated)
}
console.log('Music buffering kernel verified, ' + bytes.length + ' bytes')
