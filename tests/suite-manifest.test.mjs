import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { parseApp } from '@waterfallsuite/core'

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

test('both suite apps point to the public schema and parse as published', async () => {
  const schema = new URL('../packages/waterfall-core/app.schema.json', import.meta.url)
  for (const [slug, engine] of [['waterfallsim', 'simulation'], ['waterfallmusic', 'music']]) {
    const source = new URL(`../apps/${slug}/app.json`, import.meta.url)
    const app = parseApp(JSON.parse(await readFile(source, 'utf8')))
    assert.equal(new URL(app.$schema, source).href, schema.href)
    assert.equal(app.slug, slug)
    assert.equal(app.engine, engine)
  }
})

test('custom hosts choose an engine independently of their name and URL', () => {
  for (const app of [simulation, music]) {
    assert.deepEqual(parseApp(app), app)
    const renamed = { ...app, slug: 'other-app', title: 'Another title' }
    assert.deepEqual(parseApp(renamed), renamed)
  }
})

test('validation returns a stable snapshot without freezing the input', () => {
  const source = structuredClone(music)
  const parsed = parseApp(source)
  source.title = 'Changed'
  source.options.restore = true
  source.options.wallpapers['Late sun'] = '../escape'
  assert.deepEqual(parsed, music)
  for (const value of [parsed, parsed.options, parsed.options.wallpapers]) assert.ok(Object.isFrozen(value))
})

test('the public schema and parser require all manifest and engine fields', async () => {
  const url = new URL('../packages/waterfall-core/app.schema.json', import.meta.url)
  const schema = JSON.parse(await readFile(url, 'utf8'))
  for (const app of [simulation, music]) {
    const withSchema = { ...app, $schema: schema.properties.$schema.const }
    assert.deepEqual(parseApp(withSchema), withSchema)
    assert.deepEqual(schema.required.toSorted(), Object.keys(app).sort())
    for (const key of schema.required) {
      const incomplete = { ...app }
      delete incomplete[key]
      assert.throws(() => parseApp(incomplete), { name: 'TypeError', message: new RegExp(`app\\.${key}`) })
    }
    const fields = schema.$defs[app.engine].required
    assert.deepEqual(fields.toSorted(), Object.keys(app.options).sort())
    for (const key of fields) {
      const options = { ...app.options }
      delete options[key]
      assert.throws(() => parseApp({ ...app, options }), new RegExp(`app\\.options\\.${key}`))
    }
  }
})

test('reject unsupported versions, arbitrary launch code and mismatched engine options', () => {
  for (const patch of [
    { version: 2 }, { version: '1' }, { engine: './custom.js' }, { engine: 'music' },
    { $schema: true }, { title: '' }, { description: '  ' }, { entry: 'run.js' }, { options: [] },
  ]) assert.throws(() => parseApp({ ...simulation, ...patch }), TypeError)
  for (const value of [null, [], new Date(), Object.create(simulation), JSON.stringify(music)])
    assert.throws(() => parseApp(value), TypeError)
  const accessor = { ...music, get title() { return assert.fail('manifest code executed') } }
  assert.throws(() => parseApp(accessor), TypeError)
})

test('scene indexes, playback defaults and element targets retain their types', () => {
  for (const scene of [-1, 1.5, null, '0', Number.NaN, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => parseApp({ ...simulation, options: { ...simulation.options, scene } }), /options\.scene/)
  for (const patch of [{ target: 'script' }, { paused: 0 }, { restore: true }])
    assert.throws(() => parseApp({ ...simulation, options: { ...simulation.options, ...patch } }), /options/)
  for (const patch of [
    { target: '#desk' }, { target: 'a, b' }, { target: 'desk-art' },
    { initialApp: true }, { initialApp: '../code' }, { pictures: 'a" hidden' }, { restore: 'false' }, { wallpapers: [] }, { paused: false },
  ]) assert.throws(() => parseApp({ ...music, options: { ...music.options, ...patch } }), /options/)
})

test('URL and wallpaper paths stay inside one safe segment', () => {
  const withPictures = wallpapers => parseApp({ ...music, options: { ...music.options, wallpapers } })
  for (const slug of ['', '.', '..', 'a/b', '../water', '%2e%2e', 'a\\b', 'a?b', 'a#b', 'a.webp', null]) {
    assert.throws(() => parseApp({ ...music, slug }), /app\.slug/)
    assert.throws(() => withPictures({ Picture: slug }), /options\.wallpapers\.Picture/)
  }
  for (const name of ['__proto__', 'prototype', 'constructor', '  '])
    assert.throws(() => withPictures({ [name]: 'first-snow' }), /options\.wallpapers/)
})
