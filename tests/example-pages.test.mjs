import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { libraries } from '../build/sdk-examples.mjs'
import { examplePages, writeExamplePages } from '../build/example-pages.mjs'
import { writeProductPages } from '../build/product-pages.mjs'

const slugs = ['4xsimulator', 'cala', 'calculatorsimulator', 'controls', 'donut', 'duet', 'input', 'mapsimulator', 'mixer', 'notes', 'phosphor', 'video', 'waterfall']

test('the examples directory covers each demo once and keeps the two products separate', async () => {
  assert.deepEqual(examplePages.map(example => example.slug).sort(), slugs)
  const dirs = (await readdir('examples', { withFileTypes: true })).filter(d => d.isDirectory() && d.name !== 'waterfallsim')
  for (const { name } of dirs) {
    const slug = libraries[name]?.slug ?? libraries[name]?.name.split('/')[0].slice(1) ?? name
    assert.ok(slugs.includes(slug), 'Missing example ' + name)
  }
})

test('the example guide lists each hosted path once', async () => {
  const guide = await readFile('examples/README.md', 'utf8')
  const routes = [...guide.matchAll(/`\/examples\/([a-z0-9-]+)\/`/g)].map(match => match[1])
  assert.deepEqual(routes.sort(), examplePages.map(example => example.slug).sort())
})

test('suite pages work without the examples build and preserve old links on nested hosts', async t => {
  const root = await mkdtemp(join(tmpdir(), 'products-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const site = join(root, 'site')
  const launcher = '<head><base href="../../"><title>WaterfallMusic</title></head><script>launch()</script>'
  const input = join(root, 'waterfallmusic.html')
  await writeFile(input, launcher)
  const files = await writeProductPages(root, site)
  const music = 'products/waterfallmusic/'
  const redirects = [
    ['products/waterfallsim/', ''],
    ['apps/waterfallsim/', ''],
    ['apps/waterfallmusic/', music],
    ['examples/waterfallmusic/', music],
  ]
  assert.deepEqual(files.sort(), [music, ...redirects.map(([from]) => from)].map(dir => dir + 'index.html').sort())
  assert.equal(await readFile(join(site, music, 'index.html'), 'utf8'), launcher)
  for (const [from, to] of redirects) {
    const alias = await readFile(join(site, from, 'index.html'), 'utf8')
    assert.ok(!alias.includes('launch()'))
    const script = alias.match(/<script>(.*?)<\/script>/)[1]
    for (const base of ['https://example.test/', 'https://example.test/project/']) {
      const targets = []
      const search = '?song=rain%20storm&mode=quiet'
      const hash = '#p=sample'
      runInNewContext(script, { location: { search, hash, replace: url => targets.push(new URL(url, base + from).href) } })
      assert.deepEqual(targets, [base + to + search + hash])
    }
  }
  for (const invalid of [launcher.replace('<base href="../../">', ''), launcher + '<script src="private.js"></script>']) {
    await writeFile(input, invalid)
    await assert.rejects(writeProductPages(root, site), assert.AssertionError)
  }
})

test('Pages lists only playable examples, resolves nested assets and leaves private build files behind', async t => {
  const root = await mkdtemp(join(tmpdir(), 'pages-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const inputs = join(root, 'inputs')
  const site = join(root, 'site')
  await mkdir(inputs)
  const worker = 'terrain-123456789abc.js'
  for (const slug of [...slugs, 'private']) {
    const terrain = slug === 'waterfall' ? '<meta name="terrain-worker" content="terrain-dev.js">' : ''
    const script = slug === 'donut' ? '<script type="module">' : '<script>'
    await writeFile(join(inputs, `${slug}.html`), `<head>${terrain}<title>${slug}</title></head>${script}start()</script>`)
  }
  const files = await writeExamplePages(inputs, site, worker)
  assert.deepEqual(files.sort(), ['examples/index.html', ...slugs.map(slug => 'examples/' + slug + '/index.html')].sort())
  const index = await readFile(join(site, 'examples/index.html'), 'utf8')
  assert.ok(index.includes('<a href="../">WaterfallSim</a>'))
  assert.ok(index.includes('<a href="../products/waterfallmusic/">WaterfallMusic</a>'))
  assert.ok(!index.includes('href="./waterfallmusic/"'))
  for (const slug of slugs) {
    assert.equal(index.split('href="./' + slug + '/"').length, 2)
    const page = await readFile(join(site, 'examples', slug, 'index.html'), 'utf8')
    assert.ok(page.includes('<title>' + slug + '</title>'))
    assert.doesNotMatch(page, /terrain-dev|\.cache\//)
    if (slug === 'waterfall') {
      assert.ok(page.includes(worker))
      assert.ok(page.includes('<base href="../../">'))
      assert.equal(new URL('../../', 'https://example.test/project/examples/' + slug + '/').pathname, '/project/')
    }
  }
  assert.ok(!(await readdir(join(site, 'examples'))).includes('private'))
  await rm(join(inputs, 'controls.html'))
  await assert.rejects(writeExamplePages(inputs, site, worker), /controls\.html/)
})
