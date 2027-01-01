import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

// Record the exact descriptors from the same code used for ordinary drawing.
// None of these three passes depends on the canvas format or a saved setting.
export async function quickPasses({ alias = {}, plugins = [] } = {}) {
  const { shaderText } = await import('./shader-text.mjs')
  const { outputFiles } = await build({
    alias, plugins: [...plugins, shaderText],
    stdin: {
      resolveDir: fileURLToPath(new URL('.', import.meta.url)),
      contents: "export { scenePasses } from '@waterfallsim/studio/graphics/scene-passes'",
    },
    bundle: true, format: 'esm', target: 'es2022', write: false,
    banner: { js: 'const GPUShaderStage = { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }' },
    loader: { '.wgsl': 'text' },
  })
  const { scenePasses } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  const identity = spec => spec
  const recorder = {
    createBindGroupLayout: identity, createPipelineLayout: identity, createShaderModule: identity,
  }
  const { core } = scenePasses(recorder, 'bgra8unorm', true, true)
  const records = ['pool', 'spray', 'rocks'].map(key => {
    const { vertex, fragment, layout, ...state } = core[key]
    const { module, ...vs } = vertex
    const { module: fsModule, ...fs } = fragment
    if (module !== fsModule || !layout.bindGroupLayouts || fs.targets[0].format !== 'rgba16float')
      throw Error('Unexpected Quick pipeline layout for ' + key)
    return { key, module, groups: layout.bindGroupLayouts, state, vertex: vs, fragment: fs }
  })
  const text = JSON.stringify(records)
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 16)
  return { name: 'quick-' + hash + '.json', text }
}
