// Resolve the same public exports that a consumer receives after npm install.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const studio = createRequire(resolve('src/package.json'))
export const studioExports = {
  name: 'guitar-studio-exports',
  setup(builder) {
    builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({
      path: studio.resolve(path),
    }))
  },
}
export async function guitarSource(extra = '') {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve('examples/mixer'),
      contents: "export * from '@waterfallmusic/sdk/guitar'\n" + extra,
    },
    bundle: true,
    write: false,
    plugins: [studioExports],
    platform: 'node',
    format: 'esm',
    target: 'es2022',
    minify: true,
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}
