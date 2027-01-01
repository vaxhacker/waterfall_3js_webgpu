import { readFile } from 'node:fs/promises'
import { transform } from 'esbuild'
import { importGenerated } from './generated.mjs'

// Use the renderer's own compactor in Node, including on Node 20.
const helper = new URL('./src/gpu/shader-text.ts', import.meta.url)
const { code } = await transform(await readFile(helper, 'utf8'), { loader: 'ts', target: 'es2022' })
export const { compactShader, uncomment } = await importGenerated(code)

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
