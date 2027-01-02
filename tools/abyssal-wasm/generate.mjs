// Assembles the kernel of Abyssal Engine and puts it into its host, together
// with the layout of its structs. kernel.txt holds the formulas.
//
// Only this generator needs WABT. Run from the project root with Node 20+
//   npm exec --package=wabt@1.0.39 -- node tools/abyssal-wasm/generate.mjs --check
// Drop --check to refresh the bytes, or set WAT2WASM to a local executable.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { translate } from './formulas.mjs'

const args = process.argv.slice(2)
if (args.length && (args.length !== 1 || args[0] !== '--check'))
  throw Error('Usage: node tools/abyssal-wasm/generate.mjs [--check]')

const target = new URL('../../examples/mixer/waterfallmusic/devices/abyssal-kernel.ts', import.meta.url)
const { wat, layout } = translate(readFileSync(new URL('kernel.txt', import.meta.url), 'utf8'))

/** One line for each struct, in the format of the sources around it. */
const rows = Object.entries(layout).map(([name, fields]) => {
  const inside = Object.entries(fields).map(([key, at]) =>
    `${key}: ${Array.isArray(at) ? `['${at[0]}', ${at[1]}]` : at}`)
  const line = `  ${name}: { ${inside.join(', ')} },`
  return line.length <= 110 ? line : `  ${name}: {\n${inside.map(x => `    ${x},`).join('\n')}\n  },`
})

const dir = mkdtempSync(join(tmpdir(), 'waterfall-abyssal-'))
try {
  const text = join(dir, 'kernel.wat'), binary = join(dir, 'kernel.wasm')
  writeFileSync(text, wat)
  execFileSync(process.env.WAT2WASM || 'wat2wasm', [text, '-o', binary], { stdio: 'inherit' })
  const bytes = readFileSync(binary)
  if (!WebAssembly.validate(bytes)) throw Error('Invalid Wasm or unavailable SIMD support')
  const source = readFileSync(target, 'utf8')
  let updated = source
  for (const [pattern, text] of [
    [/^const abyssalBytes =\n? *'[A-Za-z0-9+/=]*'$/gm, `const abyssalBytes =\n  '${bytes.toString('base64')}'`],
    [/^const layout = \{\n[\s\S]*?\n\} as const$/gm, `const layout = {\n${rows.join('\n')}\n} as const`],
  ]) {
    if (updated.match(pattern)?.length !== 1) throw Error(`Expected one match of ${pattern} in abyssal-kernel.ts`)
    updated = updated.replace(pattern, () => text)
  }
  if (source !== updated) {
    if (args.length) throw Error('Wasm bytes out of date. Run tools/abyssal-wasm/generate.mjs without --check.')
    writeFileSync(target, updated)
  }
  console.log(`abyssal-kernel.ts matches kernel.txt (${bytes.length} bytes)`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
