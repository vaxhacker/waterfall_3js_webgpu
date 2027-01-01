import type { FallsLook } from '@waterfallsim/studio/scene/real-falls'
import type { SceneLayouts } from '@waterfallsim/studio/graphics/scene-layouts'
import type { Part, ShaderSource } from '@waterfallsim/studio/graphics/shader-source'
import { DEPTH, FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'

const over: GPUBlendState = {
  color: { operation: 'add', srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
  alpha: { operation: 'add', srcFactor: 'zero', dstFactor: 'one' },
}

// Preserve the scene's alpha channel when adding light. Only the sheet
// that writes depth replaces the alpha for the surface behind it.
const blends = {
  over,
  additive: { ...over, color: { operation: 'add', srcFactor: 'one', dstFactor: 'one' } },
  sheet: { ...over, alpha: { operation: 'add', srcFactor: 'one', dstFactor: 'zero' } },
} satisfies Record<string, GPUBlendState>

/** What the shader of each look of the falls leaves out. */
const fallsWithout: Record<FallsLook, Record<string, number>> = {
  '': { realFalls: 0, surgeKinds: 0 },
  Real: { surges: 0, surgeKinds: 0 },
  Surge: { surgeKinds: 0 },
  Kinds: {},
}

export interface PassOptions {
  frame?: GPUBindGroupLayout
  extra?: GPUBindGroupLayout
  buffers?: GPUVertexBufferLayout[]
  depth?: 'write' | 'read'
  blend?: keyof typeof blends | undefined
  strip?: boolean
  output?: GPUTextureFormat
  /** Parts of the shaders omitted entirely for this pass. */
  without?: readonly Part[]
  drawing?: boolean
  flooding?: boolean
  falls?: FallsLook
}

/** An explicit false removes the unused implementation. An absent flag
 * leaves the source alone, as other entry points can share that family. */
function specialization({ without, drawing, flooding, falls }: PassOptions) {
  const omit = [...(without ?? [])]
  const constants: Record<string, number> = {}
  if (drawing === false) omit.push('drawing')
  if (drawing) constants.drawing = 1
  if (flooding === false) omit.push('flooding')
  if (flooding) constants.flooding = 1
  if (falls !== undefined) {
    if (falls === '') omit.push('realSheet')
    if (falls === '' || falls === 'Real') omit.push('surges')
    Object.assign(constants, fallsWithout[falls])
  }
  return { omit, constants }
}

/** Make the descriptor once for both synchronous draws and asynchronous
 * precompilation. No render state is inferred from an entry point's spelling. */
export function renderDescriptors({ layout, groups }: SceneLayouts) {
  return function descriptor(
    source: ShaderSource,
    vertex: string,
    fragment: string,
    options: PassOptions = {},
  ): GPURenderPipelineDescriptor {
    const { omit, constants } = specialization(options)
    const module = source.without(omit, vertex, fragment)
    const target: GPUColorTargetState = { format: options.output ?? FLOAT }
    if (options.blend) target.blend = blends[options.blend]
    const descriptor: GPURenderPipelineDescriptor = {
      label: fragment,
      layout: layout(options.frame ?? groups.globals, options.extra),
      vertex: { module, entryPoint: vertex, buffers: options.buffers ?? [] },
      fragment: { module, entryPoint: fragment, constants, targets: [target] },
    }
    if (options.strip) descriptor.primitive = { topology: 'triangle-strip' }
    if (options.depth) {
      descriptor.depthStencil = {
        format: DEPTH,
        depthWriteEnabled: options.depth === 'write',
        depthCompare: 'less-equal',
      }
    }
    return descriptor
  }
}
