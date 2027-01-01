import { readFile } from 'node:fs/promises'
import { transform } from 'esbuild'

// Use the renderer's own compactor in Node, including on Node 20.
const helper = new URL('../packages/waterfall-core/src/gpu/shader-text.ts', import.meta.url)
const { code } = await transform(await readFile(helper, 'utf8'), { loader: 'ts', target: 'es2022' })
export const { compactShader, uncomment } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

/** Compact before bundling so formatted shader sources cost no extra download. */
export const shaderText = {
  name: 'shader-text',
  setup(build) {
    build.onLoad({ filter: /\.wgsl$/ }, async ({ path }) => ({
      contents: compactShader(await readFile(path, 'utf8')),
      loader: 'text',
    }))
  },
}
