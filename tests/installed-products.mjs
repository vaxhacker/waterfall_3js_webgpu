// Run inside a temporary consumer after installing only WaterfallCore, its
// runtime packages and the declared peers. All imports come from that install.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { buildProduct } from '@waterfallsuite/core/build'
import { audioAssets } from '@waterfallsuite/core/audio'

const assets = await audioAssets()
for (const slug of ['waterfallmusic', 'waterfallsim']) {
  const dir = 'products/' + slug
  assert.deepEqual(await readdir(dir), ['product.json'])
  const outdir = 'site/' + slug
  const { product, index } = await buildProduct(dir + '/product.json', { outdir })
  assert.equal(product.slug, slug)
  const html = await readFile(index, 'utf8')
  assert.ok(html.includes('<title>' + product.title))
  assert.ok(!html.includes(process.cwd()))
  assert.ok(!html.includes('{{'))
  const files = await readdir(outdir, { recursive: true })
  for (const path of ['LICENSE.txt', 'THIRD-PARTY-NOTICES.txt', ...assets]) assert.ok(files.includes(path), path)
  assert.ok(!files.some(file => file.endsWith('README.md') || file.endsWith('.ts') || file.includes('examples/')))
  const workstation = product.engine === 'music'
  const scripts = workstation ? ['main.js'] : [
    /^app-[A-Z0-9]+\.js$/, /^terrain-[a-f0-9]{12}\.js$/, /^first-pipelines-[A-Z0-9]+\.js$/,
  ].map(pattern => {
    const matches = files.filter(file => pattern.test(file))
    assert.equal(matches.length, 1, String(pattern))
    return matches[0]
  })
  for (const file of scripts) {
    assert.ok(html.includes(`"${file}"`) || html.includes(`"./${file}"`), file)
    assert.ok((await stat(outdir + '/' + file)).size > 100, file)
  }
  assert.ok(!files.includes('terrain-dev.js') && !files.includes('designer-dev.js'))
  if (!workstation) {
    const release = JSON.parse(await readFile(outdir + '/version.json', 'utf8'))
    assert.match(release, /^[0-9a-f]{16}$/)
    assert.ok(html.includes('content="' + release + '"'))
    assert.ok((await stat(outdir + '/offline.html')).size > (await stat(outdir + '/' + scripts[0])).size)
  }
  assert.equal(files.includes('main.js'), workstation)
  if (workstation) {
    for (const name of Object.values(product.options.wallpapers)) {
      assert.ok(files.includes('wallpapers/' + name + '.webp'))
      assert.ok(files.includes('wallpapers/' + name + '-small.webp'))
    }
  }
  console.log('Built', product.title, 'from one product.json and installed SDK packages, including', assets.length, 'audio assets')
}

// A third product can ship through the installed CLI without registering a
// suite route or editing an engine package.
const custom = JSON.parse(await readFile('products/waterfallmusic/product.json', 'utf8'))
custom.slug = 'river-studio'
custom.title = 'River Studio'
custom.options.restore = false
custom.options.initialApp = false
custom.options.wallpapers = {}
await writeFile('product.json', JSON.stringify(custom))
const cli = process.platform === 'win32' ? 'node_modules/.bin/waterfall-core.cmd' : 'node_modules/.bin/waterfall-core'
execFileSync(cli, ['product.json', 'site/river-studio'], { stdio: 'inherit', shell: process.platform === 'win32' })
const river = await readFile('site/river-studio/index.html', 'utf8')
assert.ok(river.includes('<title>River Studio'))
assert.ok(!river.includes('wallpapers/hidden-sanctuary.webp'))
