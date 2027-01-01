import { resolve } from 'node:path'
import { build } from 'esbuild'

// Distinct URLs give even a self-comparison two independent sets of module caches.
async function source(directory, slot, files) {
  const { outputFiles } = await build({
    stdin: {
      contents: files.map(file => `export * from "./packages/waterfall-core/src/${file}"`).join('\n'),
      resolveDir: resolve(directory),
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'es2022',
    write: false,
    loader: { '.wgsl': 'text', '.bin': 'binary', '.webp': 'empty' },
  })
  const code = Buffer.from(outputFiles[0].contents).toString('base64')
  return import(`data:text/javascript;base64,${code}#${slot}`)
}

export async function comparisonBuilds(base, candidate, files) {
  return [await source(base, 0, files), await source(candidate, 1, files)]
}
