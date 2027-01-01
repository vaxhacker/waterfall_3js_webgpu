// Convert only product entries to code. Other JSON imports remain data.
import { access, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, context, transform } from 'esbuild'
import { launchOptions, parseProduct } from './manifest.mjs'
import { audioAssets, studioAudio } from './audio.mjs'
import { litStyles } from './styles.mjs'
export { litStyles, stylesForEditions } from './styles.mjs'

const inline = source => source.replace(/<\/script/gi, '<\\/script')

export function productPlugin(file, snapshot) {
  if (snapshot !== undefined && !file) throw TypeError('A manifest snapshot requires its entry path')
  return entryPlugin(file, snapshot === undefined ? undefined : parseProduct(snapshot))
}

function entryPlugin(file, snapshot) {
  return {
    name: 'waterfall-core',
    setup(builder) {
      const cwd = builder.initialOptions.absWorkingDir ?? process.cwd()
      const entries = new Set(Object.values(builder.initialOptions.entryPoints ?? {})
        .map(entry => resolve(cwd, typeof entry === 'string' ? entry : entry.in)))
      builder.onLoad({ filter: /[/\\]product\.json$/ }, async ({ path }) => {
        if (!entries.has(path)) return
        const product = snapshot && resolve(file) === path ? snapshot : await readProduct(path)
        const entry = product.engine === 'music' ? '@waterfallmusic/sdk/launch' : '@waterfallsim/studio/app/launch'
        return {
          loader: 'js',
          resolveDir: resource('.'),
          contents: `import { launch } from '${entry}'\nlaunch(${JSON.stringify(launchOptions(product))})`,
        }
      })
    },
  }
}

export function musicOptions(alias = {}) {
  return {
    alias: {
      ...alias,
      '@waterfallsim/studio/ui/instrument-studios': alias['@waterfallmusic/sdk/studio-editors'] ?? '@waterfallmusic/sdk/studio-editors',
    },
    loader: { '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text', '.svg': 'text' },
  }
}

function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export async function simulationPage(value, { brand, version, styles, waterfall, develop = false }) {
  const product = parseProduct(value)
  if (product.engine !== 'simulation') throw new TypeError('Expected a simulation manifest')
  const template = await readFile(new URL('./simulation/page.html', import.meta.url), 'utf8')
  const identity = { ...brand, name: product.title, wordmark: product.options.wordmark ?? product.title, description: product.description }
  const cover = { version: escapeText(version), waterfall }
  const workers = develop
    ? '<meta name="terrain-worker" content="terrain-dev.js"><meta name="designer-worker" content="designer-dev.js">'
    : ''
  return template
    .replace('/* cover.styles */', () => styles)
    .replace('<head>', () => '<head>' + workers + '<meta name="app-version" content="' + cover.version + '">')
    .replaceAll(/\{\{(brand|cover)\.(\w+)\}\}/g, (_, group, key) => {
      const fields = group === 'brand' ? identity : cover
      if (!Object.hasOwn(fields, key)) throw Error('Unknown page field ' + key)
      return group === 'brand' ? escapeText(fields[key]) : fields[key]
    })
}

export async function musicPage(value, { poster = 'preview.webp', publicDir = assets, alias = {} } = {}) {
  const product = parseProduct(value)
  if (product.engine !== 'music') throw new TypeError('Expected a music manifest')
  const { target, pictures, wallpapers } = product.options
  const html = await readFile(new URL('./music/page.html', import.meta.url), 'utf8')
  const { outputFiles } = await build({
    stdin: { contents: "import '@waterfallmusic/sdk/start'", resolveDir: resource('.') },
    alias, bundle: true, minify: true, write: false, target: 'es2022',
  })
  const opening = inline(outputFiles[0].text)
  const url = async file => {
    const path = 'wallpapers/' + file + '.webp'
    if (!poster.startsWith('data:')) {
      await access(resolve(publicDir, path))
      return path
    }
    return 'data:image/webp;base64,' + await readFile(resolve(publicDir, path), 'base64')
  }
  const catalog = {}
  for (const [name, file] of Object.entries(wallpapers))
    catalog[name] = { src: await url(file), preview: await url(file + '-small') }
  const data = JSON.stringify(catalog).replaceAll('<', '\\u003c')
  const title = escapeText(product.title)
  return html
    .replace('./preview.webp', () => encodeURI(poster))
    .replaceAll(/\{\{(title|description)\}\}/g, (_, key) => escapeText(product[key]))
    .replace('<!-- music -->', () =>
      '<noscript>Enable JavaScript to open ' + title + '.</noscript>' +
      '<music-opening style="position:fixed;inset:0" product-title="' + title + '" data-target="' + target + '"></music-opening>' +
      '<script>' + opening + '</script><div id="' + target + '"></div>' +
      '<script id="' + pictures + '" type="application/json">' + data + '</script>')
}

const resource = path => fileURLToPath(new URL(path, import.meta.url))
const assets = resource('./public/')
const read = path => readFile(resource(path), 'utf8')

export async function readProduct(file) {
  if (basename(file) !== 'product.json') throw Error('Choose a manifest named product.json')
  return parseProduct(JSON.parse(await readFile(file, 'utf8')))
}

export async function simulationCover(product, version, develop = false) {
  const { code: styles } = await transform(await read('./src/ui/styles/cover.css'), { loader: 'css', minify: true })
  const html = await simulationPage(product, {
    brand: JSON.parse(await read('./src/brand.json')), version, develop, styles,
    waterfall: await read('./src/ui/waterfall.svg'),
  })
  return { html, cover: styles }
}

// The page and executable always receive the same validated snapshot. Asset
// and module resolution start at the SDK, even when the JSON lives elsewhere.
function bundle(file, product, { alias = {}, plugins = [] }) {
  return {
    entryPoints: product.engine === 'music' ? { main: file } : {
      app: file,
      'terrain-dev': resource('./src/gpu/prepare-worker.ts'),
      'designer-dev': resource('./src/ui/designer-worker.ts'),
    },
    ...(product.engine === 'music' ? musicOptions(alias) : {
      alias, loader: { '.wgsl': 'text', '.webp': 'file', '.inline.webp': 'dataurl', '.bin': 'file' },
      assetNames: 'assets/[name]-[hash]',
    }),
    plugins: [...plugins, entryPlugin(file, product), litStyles],
    bundle: true,
    target: 'es2022',
  }
}

// Standalone products own their assets. Hosted suite editions can share a
// single copy across products. Never copy example sources or Markdown files.
async function copyAssets(product, outdir) {
  const common = ['THIRD-PARTY-NOTICES.txt', 'preview.webp']
  const files = product.engine === 'music'
    ? [...common, ...await audioAssets(), ...new Set(Object.values(product.options.wallpapers)
        .flatMap(name => [`wallpapers/${name}.webp`, `wallpapers/${name}-small.webp`]))]
    : (await readdir(assets)).filter(name => name !== 'README.md')
  await cp(resource('./LICENSE'), join(outdir, 'LICENSE.txt'))
  for (const file of files) {
    await cp(join(assets, file), join(outdir, file), {
      recursive: true, filter: source => basename(source) !== 'README.md',
    })
  }
}

async function productBuild(file, options, watch) {
  const product = await readProduct(file)
  const { alias, outdir, version = 'dev', shared = false, nested = false, minify = !watch } = options
  if (!outdir) throw new TypeError('Choose an output directory')
  if (nested && (!shared || product.engine !== 'music')) throw Error('Only the shared workstation uses a nested page')
  if (!watch && !shared && minify && product.engine === 'simulation') {
    const { buildSimulationEditions } = await import('./editions.mjs')
    const edition = await buildSimulationEditions(file, options)
    return { product: edition.product, index: resolve(outdir, 'index.html') }
  }
  const route = nested ? `products/${product.slug}/` : ''
  const directory = resolve(outdir, route)
  const config = { ...bundle(file, product, options), outdir: directory, minify }
  let html = product.engine === 'music'
    ? await musicPage(product, { alias })
    : (await simulationCover(product, version, true)).html
  if (nested) html = html.replace('<head>', '<head><base href="../../">').replace('src="./main.js"', 'src="' + route + 'main.js"')
  if (!shared) await copyAssets(product, directory)
  await mkdir(directory, { recursive: true })
  const index = join(directory, 'index.html')
  if (!watch) {
    await build(config)
    await writeFile(index, html)
    return { product, index }
  }
  const ctx = await context({ ...config, sourcemap: product.engine === 'simulation' })
  try {
    await writeFile(index, html)
    await ctx.watch()
    return ctx
  } catch (error) {
    await ctx.dispose()
    throw error
  }
}

/** Compile one JSON document into a ready-to-serve directory. */
export function buildProduct(file, options) {
  return productBuild(file, options, false)
}

/** Watch engine code. Restart the host to replace the product snapshot. */
export function watchProduct(file, options) {
  return productBuild(file, options, true)
}

/** The site and the portable music edition use the same inline engine. */
export async function musicDocument(file, { offline = false, base, ...options } = {}) {
  const product = await readProduct(file)
  if (product.engine !== 'music') throw new TypeError('Expected a music manifest')
  const { outputFiles } = await build({ ...bundle(file, product, options), outdir: '.', minify: true, write: false })
  if (outputFiles.length !== 1) throw Error('Music requires one script')
  return inlineMusic(product, outputFiles[0].text, { offline, base, alias: options.alias })
}

export async function inlineMusic(product, script, { offline = false, base, alias = {} } = {}) {
  const poster = offline ? 'data:image/webp;base64,' + await readFile(join(assets, 'preview.webp'), 'base64') : 'preview.webp'
  let page = await musicPage(product, { alias, poster })
  const marker = '<script type="module" src="./main.js"></script>'
  if (!page.includes(marker)) throw Error('Missing Music entry')
  let audio = ''
  if (offline) {
    const { tag, recordings } = await studioAudio(assets)
    audio = recordings + tag
  } else if (base) {
    if (!/^(?:\.\.\/|\.\/|[a-z0-9_-]+\/)+$/i.test(base)) throw TypeError('Expected a relative asset directory')
    page = page.replace('<head>', () => '<head><base href="' + base + '">')
  }
  return page.replace(marker, () => audio + '<script>' + inline(script) + '</script>')
}
