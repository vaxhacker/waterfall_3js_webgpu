import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, context } from 'esbuild'
import { musicOptions, musicPage, productPlugin } from '@waterfallsuite/core/build'
import { music, musicEntry } from './suite.mjs'
import { publicImports } from './host.mjs'
import { workspace } from './workspace.mjs'
import { litStyles } from './styles.mjs'
import { studioAudio } from './studio-audio.mjs'

const marker = '<script type="module" src="./main.js"></script>'
const options = {
  ...musicOptions(workspace),
  entryPoints: [musicEntry], bundle: true, target: 'es2022',
  plugins: [publicImports, productPlugin(), litStyles],
}

export async function watchMusic(destination, root, { product = music, entry = musicEntry } = {}) {
  const path = root ? '' : 'products/' + product.slug + '/'
  const dir = destination + '/' + path
  await mkdir(dir, { recursive: true })
  let page = await musicPage(product, { alias: workspace })
  if (!root) page = page.replace('<head>', '<head><base href="../../">').replace('./main.js', path + 'main.js')
  await writeFile(dir + 'index.html', page)
  const ctx = await context({ ...options, entryPoints: [entry], outfile: dir + 'main.js' })
  await ctx.watch()
  return ctx
}

export async function buildMusic(offline = false) {
  const { outputFiles } = await build({ ...options, minify: true, write: false })
  if (outputFiles.length !== 1) throw Error('Music requires one script')
  const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const poster = offline ? 'data:image/webp;base64,' + await readFile('packages/waterfall-core/public/preview.webp', 'base64') : 'preview.webp'
  let page = await musicPage(music, { alias: workspace, poster })
  if (!page.includes(marker)) throw Error('Missing Music entry')
  if (offline) {
    const { tag, recordings } = await studioAudio()
    page = page.replace(marker, () => recordings + tag + marker)
  } else page = page.replace('<head>', '<head><base href="../../">')
  const html = page.replace(marker, () => '<script>' + js + '</script>')
  const dir = '.cache/products'
  await mkdir(dir, { recursive: true })
  const path = dir + '/' + music.slug + (offline ? '-offline' : '') + '.html'
  await writeFile(path, html)
  console.log(music.title, path)
  return html
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await buildMusic(process.argv.includes('--offline'))
