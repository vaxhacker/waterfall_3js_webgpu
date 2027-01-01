// npm run generate:globals
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { compactShader } from './shader-text.mjs'

const shader = new URL('../packages/waterfall-core/src/gpu/common.wgsl', import.meta.url)
const output = new URL('../packages/waterfall-core/src/gpu/frame/globals.ts', import.meta.url)

/** Only the 16-byte rows used by Globals. Reject a new layout until both
 * the writer and this reader know its alignment and stride. */
export function globalLayout(source) {
  const match = /\bstruct Globals\{([^}]*)\}/.exec(compactShader(source))
  if (!match) throw Error('Missing Globals in common.wgsl')
  const body = match[1].trim()
  const field = /(\w+):(vec4f|mat4x4f|array<vec4f,([1-9]\d*),?>)(?:,|$)/y
  const offsets = new Map()
  let size = 0
  while (field.lastIndex < body.length) {
    const start = field.lastIndex
    const item = field.exec(body)
    if (!item) throw Error(`Unsupported Globals field near ${body.slice(start, start + 48)}`)
    const [, name, type, count] = item
    if (offsets.has(name)) throw Error(`Duplicate Globals field ${name}`)
    offsets.set(name, size)
    size += type === 'mat4x4f' ? 16 : 4 * Number(count ?? 1)
  }
  if (!size || size * Float32Array.BYTES_PER_ELEMENT > 65536)
    throw Error(`Invalid Globals size of ${size} floats`)
  return { offsets, size }
}

export function globalSource(source) {
  const { offsets, size } = globalLayout(source)
  const fields = Array.from(offsets, ([name, offset]) => `  ${name}: ${offset},`)
  return [
    '// Generated from Globals in common.wgsl by npm run generate:globals.',
    '// Offsets and length are in floats, as used by Float32Array.set.',
    'export const globalOffset = {',
    ...fields,
    '} as const',
    '',
    `export const frameRoom = ${size}`,
    '',
  ].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = globalSource(await readFile(shader, 'utf8'))
  if (process.argv.includes('--check')) {
    if (source !== (await readFile(output, 'utf8')))
      throw Error('Run npm run generate:globals after editing Globals')
  } else {
    await writeFile(output, source)
  }
}
