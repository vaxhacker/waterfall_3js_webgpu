// A static entry keeps the other engine and its assets out of each bundle.
// Parse the source on every load so esbuild's watch mode sees JSON edits.
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { build } from 'esbuild'
import { parseApp } from './manifest.mjs'

export function appPlugin() {
  return {
    name: 'waterfall-core',
    setup(builder) {
      builder.onLoad({ filter: /[/\\]app\.json$/ }, async ({ path }) => {
        const app = parseApp(JSON.parse(await readFile(path, 'utf8')))
        const entry = app.engine === 'music' ? '@waterfallmusic/sdk/launch' : '@waterfallsim/studio/app/launch'
        return {
          loader: 'js',
          resolveDir: dirname(path),
          contents: `import { launch } from '${entry}'\nlaunch(${JSON.stringify(app.options)})`,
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
  const app = parseApp(value)
  if (app.engine !== 'simulation') throw new TypeError('Expected a simulation manifest')
  const template = await readFile(new URL('./simulation/page.html', import.meta.url), 'utf8')
  const identity = { ...brand, name: app.title, description: app.description }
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

export async function musicPage(value, { poster = 'preview.webp', publicDir = 'public', alias = {} } = {}) {
  const app = parseApp(value)
  if (app.engine !== 'music') throw new TypeError('Expected a music manifest')
  const { target, pictures, wallpapers } = app.options
  const html = await readFile(new URL('./music/page.html', import.meta.url), 'utf8')
  const { outputFiles } = await build({
    stdin: { contents: "import '@waterfallmusic/sdk/start'", resolveDir: resolve('.') },
    alias, bundle: true, minify: true, write: false, target: 'es2022',
  })
  const opening = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const url = async file => {
    const path = 'wallpapers/' + file + '.webp'
    if (!poster.startsWith('data:')) return path
    return 'data:image/webp;base64,' + await readFile(resolve(publicDir, path), 'base64')
  }
  const catalog = {}
  for (const [name, file] of Object.entries(wallpapers))
    catalog[name] = { src: await url(file), preview: await url(file + '-small') }
  const data = JSON.stringify(catalog).replaceAll('<', '\\u003c')
  const title = escapeText(app.title)
  return html
    .replace('./preview.webp', () => encodeURI(poster))
    .replace('{{title}}', () => title)
    .replace('{{description}}', () => escapeText(app.description))
    .replace('<!-- music -->', () =>
      '<noscript>Enable JavaScript to open ' + title + '.</noscript>' +
      '<music-opening style="position:fixed;inset:0" data-target="' + target + '"></music-opening>' +
      '<script>' + opening + '</script><div id="' + target + '"></div>' +
      '<script id="' + pictures + '" type="application/json">' + data + '</script>')
}
