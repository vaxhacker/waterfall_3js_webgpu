import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { libraries } from '../build/sdk-examples.mjs'
import { examplePages, writeExamplePages } from '../build/example-pages.mjs'

const slugs = ['4xsimulator', 'cala', 'calculatorsimulator', 'controls', 'donut', 'duet', 'input', 'mapsimulator', 'mixer', 'notes', 'phosphor', 'video', 'waterfall', 'waterfallmusic']

test('the examples directory covers every installed app and each independent demo once', async () => {
  assert.deepEqual(examplePages.map(app => app.slug).sort(), slugs)
  const dirs = (await readdir('examples', { withFileTypes: true })).filter(d => d.isDirectory() && d.name !== 'waterfallsim')
  for (const { name } of dirs) {
    const slug = libraries[name]?.slug ?? libraries[name]?.name.split('/')[0].slice(1) ?? name
    assert.ok(slugs.includes(slug), 'Missing example ' + name)
  }
})

test('the example app guide lists each hosted path once', async () => {
  const guide = await readFile('examples/README.md', 'utf8')
  const routes = [...guide.matchAll(/`\/examples\/([a-z0-9-]+)\/`/g)].map(match => match[1])
  assert.deepEqual(routes.sort(), examplePages.map(app => app.slug).sort())
})

test('Pages lists only playable apps, resolves nested assets and leaves private build files behind', async t => {
  const root = await mkdtemp(join(tmpdir(), 'pages-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const inputs = join(root, 'inputs')
  const site = join(root, 'site')
  await mkdir(inputs)
  const worker = 'terrain-123456789abc.js'
  for (const slug of [...slugs, 'private']) {
    const terrain = slug === 'waterfall' ? '<meta name="terrain-worker" content="terrain-dev.js">' : ''
    const base = slug === 'waterfallmusic' ? '<base href="../../">' : ''
    const script = slug === 'donut' ? '<script type="module">' : '<script>'
    await writeFile(join(inputs, slug + '.html'), '<head>' + base + terrain + '<title>' + slug + '</title></head>' + script + 'start()</script>')
  }
  const files = await writeExamplePages(inputs, site, worker)
  assert.deepEqual(files.sort(), ['examples/index.html', ...slugs.map(slug => 'examples/' + slug + '/index.html')].sort())
  const index = await readFile(join(site, 'examples/index.html'), 'utf8')
  for (const slug of slugs) {
    assert.equal(index.split('href="./' + slug + '/"').length, 2)
    const page = await readFile(join(site, 'examples', slug, 'index.html'), 'utf8')
    assert.ok(page.includes('<title>' + slug + '</title>'))
    assert.doesNotMatch(page, /terrain-dev|\.cache\//)
    if (slug === 'waterfall') assert.ok(page.includes(worker))
    if (slug === 'waterfall' || slug === 'waterfallmusic') {
      assert.ok(page.includes('<base href="../../">'))
      assert.equal(new URL('../../', 'https://example.test/project/examples/' + slug + '/').pathname, '/project/')
    }
  }
  assert.ok(!(await readdir(join(site, 'examples'))).includes('private'))

  // The hosted music desk shares only exact copies in this release. Unmatched
  // assets, stale files and the standalone launcher must stay embedded.
  const image = 'assets/image-ABCD1234.webp'
  const mesh = 'assets/field-ABCD1234.bin'
  const stale = 'assets/stale-ABCD1234.webp'
  await mkdir(join(site, 'assets'))
  await writeFile(join(site, image), 'picture')
  await writeFile(join(site, mesh), 'mesh')
  await writeFile(join(site, stale), 'retired')
  const picture = 'data:image/webp;base64,' + Buffer.from('picture').toString('base64')
  const geometry = 'data:application/octet-stream;base64,' + Buffer.from('mesh').toString('base64')
  const retired = 'data:image/webp;base64,' + Buffer.from('retired').toString('base64')
  const launcher = join(inputs, 'waterfallmusic.html')
  const source = (await readFile(launcher, 'utf8')).replace('start()', JSON.stringify([picture, geometry, retired]))
  await writeFile(launcher, source)
  await writeFile(join(inputs, 'duet.html'), source)
  await writeExamplePages(inputs, site, worker, [image, mesh])
  const hosted = await readFile(join(site, 'examples/waterfallmusic/index.html'), 'utf8')
  assert.equal(hosted, source.replace(picture, image).replace(geometry, mesh))
  assert.equal(await readFile(launcher, 'utf8'), source)
  assert.equal(await readFile(join(site, 'examples/duet/index.html'), 'utf8'), source)

  await rm(join(inputs, 'controls.html'))
  await assert.rejects(writeExamplePages(inputs, site, worker), /controls\.html/)
})
