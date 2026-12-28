// The development server and the standalone SDK consumer use the same host.
import { readFile } from 'node:fs/promises'
import { transform } from 'esbuild'
import { brandPage } from './identity.mjs'

export const entries = {
  app: 'src/main.ts',
  'terrain-dev': 'src/gpu/prepare-worker.ts',
  'designer-dev': 'src/ui/designer-worker.ts',
}

export const startup = { opening: 'src/opening.ts', 'first-pipelines': 'src/first-pipelines.ts' }

export function development(outdir, litStyles) {
  return {
    entryPoints: entries,
    plugins: [litStyles],
    bundle: true,
    target: 'es2022',
    loader: { '.wgsl': 'text', '.webp': 'file', '.inline.webp': 'dataurl', '.bin': 'file' },
    assetNames: 'assets/[name]-[hash]',
    outdir,
  }
}

// Inline the opening artwork before Lit takes over the status.
export async function page(version, develop) {
  const cover = await transform(await readFile('src/ui/styles/cover.css', 'utf8'), { loader: 'css', minify: true })
  const html = brandPage(await readFile('public/index.html', 'utf8'))
    .replace('{{cover.styles}}', cover.code)
    .replace('{{cover.version}}', version)
    .replace('{{cover.waterfall}}', await readFile('src/ui/waterfall.svg', 'utf8'))
    .replace('<head>', `<head><meta name="app-version" content="${version}">`)
  return develop ? html.replace('<head>',
    '<head><meta name="terrain-worker" content="terrain-dev.js"><meta name="designer-worker" content="designer-dev.js">') : html
}
