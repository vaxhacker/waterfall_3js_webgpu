import { build } from 'esbuild'
import { publicImports } from './host.mjs'

// Keep the drawing worker available in the single-file player as well.
// The development server watches its own entry point instead.
export async function designerWorker() {
  const { outputFiles } = await build({
    entryPoints: ['packages/waterfall-core/src/ui/designer-worker.ts'],
    plugins: [publicImports],
    bundle: true,
    target: 'es2022',
    minify: true,
    write: false,
  })
  return { DESIGNER_WORKER_SOURCE: JSON.stringify(outputFiles[0].text) }
}
