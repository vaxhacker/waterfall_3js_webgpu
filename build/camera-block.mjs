// Globals is the ordered definition. The renderer supplies the meaning of
// each field. Generate fixed float offsets so the render loop has no parser.
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const matrices = new Map([['vp', 'camera.vp'], ['inv', 'camera.inverse'], ['light', 'light']])
const vectors = new Map([['eye', ['camera.camera.position', 'seconds']], ['sun', ['sun', 'exposure']]])

export function cameraBlock(wgsl) {
  // common.wgsl starts with Globals. Never search a block comment or a
  // different declaration for a layout that might no longer be live.
  const globals = wgsl.replace(/\/\/[^\r\n]*/g, '').match(/^\s*struct\s+Globals\s*\{([^}]*)\}/)?.[1]
  const end = globals?.search(/\bfluid\s*:/)
  if (!(end > 0)) throw new Error('Missing the camera block before Globals.fluid')
  const fields = globals.slice(0, end).trim().split(',')
  if (fields.pop() !== '') throw new Error('Expected a comma after the last camera field')
  const offsets = [], writes = []
  const remaining = new Set([...matrices.keys(), ...vectors.keys()])
  let at = 0
  for (const field of fields) {
    const [, name, type] = field.trim().match(/^(\w+)\s*:\s*(\w+)$/) ?? []
    if (!remaining.delete(name)) throw new Error(`Unknown or repeated camera field ${field.trim()}`)
    offsets.push(`${name}: ${at}`)
    if (type === 'mat4x4f' && matrices.has(name)) {
      writes.push(`target.set(${matrices.get(name)}.elements, cameraAt.${name})`)
      at += 16
    } else if (type === 'vec4f' && vectors.has(name)) {
      const [xyz, w] = vectors.get(name)
      writes.push(`${xyz}.toArray(target, cameraAt.${name})`, `target[cameraAt.${name} + 3] = ${w}`)
      at += 4
    } else throw new Error(`Unexpected camera type ${type} for ${name}`)
  }
  if (remaining.size) throw new Error(`Missing camera fields ${[...remaining].join(', ')}`)
  return `// Generated from Globals in common.wgsl by node build/camera-block.mjs.
import type { Matrix4, Vector3 } from 'three'
import type { CameraRig } from '../sim/camera'

/** Float offsets from the beginning of Globals. */
export const cameraAt = { ${offsets.join(', ')} } as const
export const cameraFloats = ${at}

export function writeCamera(
  target: Float32Array, camera: CameraRig, light: Matrix4, seconds: number, sun: Vector3, exposure: number,
) {
  ${writes.join('\n  ')}
}
`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const text = cameraBlock(await readFile('src/gpu/common.wgsl', 'utf8'))
  const output = 'src/gpu/camera-block.ts'
  if (process.argv.includes('--check')) {
    if (await readFile(output, 'utf8') !== text) throw new Error('Run node build/camera-block.mjs')
  } else await writeFile(output, text)
}
