import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles, metafile } = await build({
  stdin: { resolveDir: process.cwd(), contents: "export * from './packages/waterfall-core/src/ui/toolbar-config'" },
  bundle: true, format: 'esm', write: false, metafile: true,
})
const { ToolbarConfig } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

function storage() {
  const data = new Map()
  return {
    data, count: 0, blocked: false,
    getItem(key) { return data.get(key) ?? null },
    setItem(key, value) {
      this.count++
      if (this.blocked) throw Error('Full')
      data.set(key, value)
    },
  }
}

test('toolbar configuration has no scene, automation or DOM dependencies', () => {
  assert.deepEqual(Object.keys(metafile.inputs).sort(), ['<stdin>', 'packages/waterfall-core/src/config-hive.ts', 'packages/waterfall-core/src/ui/toolbar-config.ts'])
  const source = storage()
  const a = new ToolbarConfig(() => source, 'a'), b = new ToolbarConfig(() => source, 'b')
  assert.equal(a.catalog.scope, 'global')
  a.choose('Tools left')
  a.save('Work')
  assert.equal(a.selected.name, 'Work')
  assert.equal(b.catalog.named('Work'), undefined)
  assert.equal(b.selected.name, 'Original')
  assert.equal(new ToolbarConfig(() => source, 'a').current.bars.tools.edge, 'left')
  assert.equal(new ToolbarConfig(() => source, 'b').current.bars.tools, undefined)
})

test('layout recall writes once and a failed write leaves the last complete layout', () => {
  const source = storage()
  const config = new ToolbarConfig(() => source)
  config.choose('Low bar')
  const before = config.current
  assert.equal(source.count, 1)
  source.blocked = true
  config.choose('Tools left')
  assert.equal(source.count, 2)
  assert.match(config.message, /visit/)
  assert.equal(config.current.bars.tools.edge, 'left')
  assert.deepEqual(new ToolbarConfig(() => source).current, before)
  source.blocked = false
  config.undo()
  assert.deepEqual(config.current, before)
  assert.equal(source.count, 3)
  config.move(config.current)
  assert.equal(source.count, 3, 'cancelled or unchanged positions do not write')
})

test('older placements and presets load without changing old keys, pins, order or shortcuts', () => {
  const source = storage()
  const place = { x: .4, y: .6, edge: 'left' }
  const layout = { orb: 'bottom-right', bars: { 'Interaction tools': place } }
  source.data.set('waterfallsim.dock.Utilities', JSON.stringify(place))
  source.data.set('waterfallsim.orb', 'top-right')
  source.data.set('waterfallsim.toolbar-layouts.v1', JSON.stringify([{ name: 'First', layout }]))
  source.data.set('waterfallsim.app-dock', 'true')
  source.data.set('waterfallsim.app-start.v1', 'unchanged')
  source.data.set('waterfallsim.icons.utilities', '["skip","1","0"]')
  source.data.set('waterfallsim.icons.utilities.hidden', '[2]')
  source.data.set('waterfallsim.bar-apps.v1', '{"Utilities":["skip"]}')
  const before = [...source.data]
  const config = new ToolbarConfig(() => source)
  assert.equal(source.count, 0)
  assert.deepEqual(config.current.bars.utilities, place)
  assert.equal(config.current.orb, 'top-right')
  config.choose('First')
  assert.deepEqual(config.current, { orb: 'bottom-right', bars: { tools: place } })
  assert.deepEqual([...source.data].slice(0, before.length), before)
  const reload = new ToolbarConfig(() => source)
  assert.equal(reload.selected.name, 'First')
  assert.deepEqual(reload.pins('utilities'), ['skip'])
  assert.deepEqual(reload.commands('utilities'), { order: ['skip','1','0'], hidden:[2] })
  assert.equal(reload.docked, true)
  assert.ok(config.save('FIRST'))
  assert.equal(config.save('Second'), undefined)
  config.remove(config.selected)
  assert.equal(config.selected.name, 'First')
})

test('do not overwrite stale, invalid or unreadable workspace data', () => {
  const source = storage()
  const a = new ToolbarConfig(() => source), b = new ToolbarConfig(() => source)
  a.choose('Low bar')
  b.choose('Tools left')
  assert.match(b.message, /another tab/)
  assert.equal(new ToolbarConfig(() => source).selected.name, 'Low bar')
  const [key] = source.data.keys()
  source.data.set(key, '{')
  new ToolbarConfig(() => source).choose('Tools right')
  assert.equal(source.data.get(key), '{')
  const unavailable = new ToolbarConfig(() => { throw Error('Denied') })
  unavailable.choose('Tools left')
  assert.equal(unavailable.selected.name, 'Tools left')
  assert.match(unavailable.message, /visit/)
  assert.deepEqual(a.catalog.read(a.current), a.current)
  for (const value of [{orb:'right', bars:{}}, {bars:{unknown:{x:0,y:0}}}, {bars:{apps:{x:2,y:0}}}, {bars:{tools:{x:0,y:NaN}}}])
    assert.throws(() => a.move(value))
})

test('an invalid command or pin map cannot be erased by the next placement edit', () => {
  const source = storage()
  new ToolbarConfig(() => source).choose('Low bar')
  const [[key, original]] = source.data
  for (const patch of [{ buttons: [] }, { buttons: { tools: false } }, { buttons: { unknown: {} } },
    { pins: { unknown: ['skip'] } }, { pins: { tools: [1] } }]) {
    const raw = JSON.stringify({ ...JSON.parse(original), ...patch })
    source.data.set(key, raw)
    const config = new ToolbarConfig(() => source)
    config.choose('Tools left')
    assert.equal(source.data.get(key), raw)
    assert.match(config.message, /visit/)
  }
})

test('applying and saving a preset leaves each workspace with independent positions', () => {
  const source = storage()
  const a = new ToolbarConfig(() => source, 'first'), b = new ToolbarConfig(() => source, 'second')
  a.choose('Tools left')
  b.choose('Tools left')
  a.save('Work')
  assert.deepEqual(a.current, b.current)
  assert.notEqual(a.current.bars.tools, b.current.bars.tools)
  assert.notEqual(a.current.bars.tools, a.selected.layout.bars.tools)
  a.move({ bars: {} })
  a.choose('Work')
  assert.notEqual(a.current.bars.tools, a.selected.layout.bars.tools)
})

test('position undo preserves later pin, order and visibility edits on the same workspace', () => {
  const source = storage()
  const config = new ToolbarConfig(() => source)
  config.choose('Low bar')
  config.pin({ tools: ['interface', 'skip'] })
  config.order('tools', ['skip', '0', 'interface'], [1])
  config.docked = true
  config.undo()
  const restored = new ToolbarConfig(() => source)
  assert.equal(restored.selected.name, 'Original')
  assert.deepEqual(restored.commands('tools'), {order:['skip','0','interface'], hidden:[1]})
  assert.deepEqual(restored.pins('tools'), ['interface','skip'])
  assert.equal(restored.docked, true)
  restored.reset()
  assert.equal(restored.commands('tools'), undefined)
  assert.deepEqual(restored.pins('tools'), ['interface','skip'])
  assert.equal(restored.docked, true)
})
