import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { parseProduct } from '@waterfallsuite/core'

const simulation = {
  version: 1, slug: 'mist-2', title: 'Mist', description: 'Explore the river.',
  engine: 'simulation', options: { target: 'cascade-lab', scene: 3, paused: true },
}
const music = {
  version: 1, slug: 'echo', title: 'Écho', description: 'Mix an arrangement.',
  engine: 'music', options: {
    target: 'desk', pictures: 'desk-art', restore: false, initialApp: false, wallpapers: { 'Late sun': 'golden-hour' },
  },
}

test('both suite products point to the public schema and parse as published', async () => {
  const schema = new URL('../packages/waterfall-core/product.schema.json', import.meta.url)
  for (const [slug, engine] of [['waterfallsim', 'simulation'], ['waterfallmusic', 'music']]) {
    const source = new URL(`../products/${slug}/product.json`, import.meta.url)
    const product = parseProduct(JSON.parse(await readFile(source, 'utf8')))
    assert.equal(new URL(product.$schema, source).href, schema.href)
    assert.equal(product.slug, slug)
    assert.equal(product.engine, engine)
  }
})

test('schema locations are portable editor metadata and never select a loader', () => {
  for (const $schema of ['./product.schema.json', '../node_modules/@waterfallsuite/core/product.schema.json']) {
    const source = { ...music, $schema }
    assert.deepEqual(parseProduct(source), source)
  }
  for (const $schema of [null, '', '   ', false, 7, { engine: 'simulation' }])
    assert.throws(() => parseProduct({ ...music, $schema }), /product\.\$schema/)
})

test('simulation wordmarks are optional text, independent of the product title', () => {
  const options = { ...simulation.options, wordmark: 'Open Water' }
  assert.deepEqual(parseProduct({ ...simulation, options }).options, options)
  assert.ok(!Object.hasOwn(parseProduct(simulation).options, 'wordmark'))
  for (const wordmark of ['', ' ', false, 0, undefined, null])
    assert.throws(() => parseProduct({ ...simulation, options: { ...options, wordmark } }), /options\.wordmark/)
  assert.throws(() => parseProduct({ ...music, options: { ...music.options, wordmark: 'Bad' } }), /options\.wordmark/)
})

test('custom hosts choose an engine independently of their name and URL', () => {
  for (const product of [simulation, music]) {
    assert.deepEqual(parseProduct(product), product)
    const renamed = { ...product, slug: 'other-product', title: 'Another title' }
    assert.deepEqual(parseProduct(renamed), renamed)
  }
})

test('validation returns a stable snapshot without freezing the input', () => {
  const source = structuredClone(music)
  const parsed = parseProduct(source)
  source.title = 'Changed'
  source.options.restore = true
  source.options.wallpapers['Late sun'] = '../escape'
  assert.deepEqual(parsed, music)
  for (const value of [parsed, parsed.options, parsed.options.wallpapers]) assert.ok(Object.isFrozen(value))
})

test('the public schema and parser require all manifest and engine fields', async () => {
  const url = new URL('../packages/waterfall-core/product.schema.json', import.meta.url)
  const schema = JSON.parse(await readFile(url, 'utf8'))
  for (const product of [simulation, music]) {
    assert.deepEqual(schema.required.toSorted(), Object.keys(product).sort())
    for (const key of schema.required) {
      const incomplete = { ...product }
      delete incomplete[key]
      assert.throws(() => parseProduct(incomplete), { name: 'TypeError', message: new RegExp(`product\\.${key}`) })
    }
    const fields = schema.$defs[product.engine].required
    assert.deepEqual(fields.toSorted(), Object.keys(product.options).sort())
    for (const key of fields) {
      const options = { ...product.options }
      delete options[key]
      assert.throws(() => parseProduct({ ...product, options }), new RegExp(`product\\.options\\.${key}`))
    }
  }
})

test('reject unsupported versions, arbitrary launch code and mismatched engine options', () => {
  for (const patch of [
    { version: 2 }, { version: '1' }, { engine: './custom.js' }, { engine: 'music' },
    { $schema: true }, { title: '' }, { description: '  ' }, { entry: 'run.js' }, { options: [] },
  ]) assert.throws(() => parseProduct({ ...simulation, ...patch }), TypeError)
  for (const value of [null, [], new Date(), Object.create(simulation), JSON.stringify(music)])
    assert.throws(() => parseProduct(value), TypeError)
  const accessor = { ...music, get title() { return assert.fail('manifest code executed') } }
  assert.throws(() => parseProduct(accessor), TypeError)
})

test('scene indexes, playback defaults and element targets retain their types', () => {
  for (const scene of [-1, 1.5, null, '0', Number.NaN, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => parseProduct({ ...simulation, options: { ...simulation.options, scene } }), /options\.scene/)
  for (const patch of [{ target: 'script' }, { paused: 0 }, { restore: true }])
    assert.throws(() => parseProduct({ ...simulation, options: { ...simulation.options, ...patch } }), /options/)
  for (const patch of [
    { target: '#desk' }, { target: 'a, b' }, { target: 'desk-art' },
    { initialApp: true }, { initialApp: '../code' }, { pictures: 'a" hidden' }, { restore: 'false' }, { wallpapers: [] }, { paused: false },
  ]) assert.throws(() => parseProduct({ ...music, options: { ...music.options, ...patch } }), /options/)
})

test('URL and wallpaper paths stay inside one safe segment', () => {
  const withPictures = wallpapers => parseProduct({ ...music, options: { ...music.options, wallpapers } })
  for (const slug of ['', '.', '..', 'a/b', '../water', '%2e%2e', 'a\\b', 'a?b', 'a#b', 'a.webp', null]) {
    assert.throws(() => parseProduct({ ...music, slug }), /product\.slug/)
    assert.throws(() => withPictures({ Picture: slug }), /options\.wallpapers\.Picture/)
  }
  for (const name of ['__proto__', 'prototype', 'constructor', '  '])
    assert.throws(() => withPictures({ [name]: 'first-snow' }), /options\.wallpapers/)
})

test('the product owns initial windows and a stable order of Music shortcuts', () => {
  for (const product of [simulation, music]) {
    const options = { ...product.options, initialApp: 'mixer' }
    assert.equal(parseProduct({ ...product, options }).options.initialApp, 'mixer')
    assert.throws(() => parseProduct({ ...product, options: { ...options, initialApp: true } }), /initialApp/)
  }
  const options = { ...music.options, shortcuts: ['lfo', 'midi'] }
  const { shortcuts } = parseProduct({ ...music, options }).options
  options.shortcuts.reverse()
  assert.deepEqual(shortcuts, ['lfo', 'midi'])
  assert.ok(Object.isFrozen(shortcuts))
  for (const shortcuts of [null, 'lfo', ['midi', 'midi'], ['../app'], [false]]) {
    assert.throws(() => parseProduct({ ...music, options: { ...options, shortcuts } }), /shortcuts/)
  }
})
