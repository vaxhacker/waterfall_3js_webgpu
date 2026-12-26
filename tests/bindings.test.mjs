import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/controls/devices'
    export { Router, defaults as routes, validTarget } from './src/controls/bindings'
    export { navigate } from './src/controls/navigation'
    export { defaults, controls } from './src/sim/settings'
    export { CameraRig } from './src/sim/camera'` },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  loader: { '.bin': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { Devices, Router, navigate, CameraRig, defaults, controls, routes, validTarget, keySource } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const pad = (index, x, value, mapping = 'standard') => ({
  id: `Pad ${index}`, index, connected: true, mapping, axes: [x], buttons: [{value, pressed:value > .5}],
})

test('dead zone, hotplug, hysteresis and a second controller in sparse slots', () => {
  const actions = [], d = new Devices(action => actions.push(action))
  d.poll([null, pad(1, .12, 1)])
  assert.equal(d.levels.size, 0)
  d.poll([pad(0, 0, 0), pad(1, 0, 0)])
  for (const value of [.6, .4, .8, 0, .9]) d.poll([pad(0, .58, value), pad(1, -.8, 0)])
  assert.deepEqual(actions, ['pause', 'pause'])
  assert.ok(Math.abs(d.levels.get('pad:a0+') - .5) < 1e-6)
  d.poll([null, pad(1, -.8, 0)])
  assert.deepEqual([...d.levels.keys()], ['pad:a0-'])
  d.poll([])
  assert.equal(d.levels.size, 0)
  d.poll([pad(0, .9, 1)])
  assert.equal(d.levels.size, 0)
  d.clear()
  d.poll([pad(0, 0, 1)])
  assert.equal(actions.length, 2)
})

test('nonstandard controls start unbound, learn without firing, and work after release', () => {
  const actions = [], d = new Devices(action => actions.push(action))
  const poll = v => d.poll([pad(0, 0, v, '')])
  poll(0)
  poll(1)
  assert.equal(d.last, 'raw:b0')
  d.learn = source => { d.routes[source] = 'next'; d.learn = undefined; d.clear() }
  poll(0)
  poll(1)
  poll(1)
  assert.deepEqual(actions, [])
  poll(0)
  poll(1)
  assert.deepEqual(actions, ['next'])
})

test('release follows the physical key even when the modifier changes', () => {
  const actions = [], d = new Devices(action => actions.push(action))
  for (const target of Object.values(routes)) assert.ok(validTarget(target))
  for (const id of ['+terrainSeed', '-constructor', 'toString', 'unknown']) assert.equal(validTarget(id), false)
  for (const e of [{key:'Tab'}, {key:'?'}, {key:'v', ctrlKey:true}, {key:'a', isComposing:true}]) assert.equal(keySource(e), undefined)
  const key = {key:'P', code:'KeyP', shiftKey:true}
  d.press(key)
  d.press({...key, repeat:true})
  assert.deepEqual(actions, ['photo'])
  d.release({key:'p', code:'KeyP'})
  assert.equal(d.levels.size, 0)
})

test('analog flight, orbit and zoom work on a held shot, keyboard and pad release independently', () => {
  const d = new Router(() => assert.fail()), motion = new Map(), camera = new CameraRig()
  const {yaw, radius} = camera
  const start = camera.target.clone()
  d.sample('key:d', 1)
  d.sample('pad:a0+', .5)
  d.sample('pad:a2+', 1)
  d.sample('pad:b7', .25)
  d.advance(.1, defaults, motion)
  assert.equal(motion.get('right'), 1)
  d.sample('key:d', 0)
  d.advance(.1, defaults, motion)
  assert.ok(navigate(camera, .1, {...defaults, smoothing:0, macroRatio:0}, motion, true))
  assert.ok(camera.yaw < yaw && camera.radius < radius)
  assert.ok(Math.abs(camera.target.distanceTo(start) - .15) < 1e-6)
  d.clear()
  d.advance(.1, defaults, motion)
  assert.equal(motion.size, 0)
})

test('device-neutral slider routing accumulates small movements, clamps and cancels opposing inputs', () => {
  const d = new Router(() => assert.fail()), motion = new Map()
  const [, min, max, step] = controls.spray
  d.routes = {up:'+spray', down:'-spray'}
  d.sample('up', .5)
  d.sample('down', .5)
  assert.equal(d.advance(.1, defaults, motion), undefined)
  d.sample('down', 0)
  const scene = {...defaults, spray:min}
  for (let i=0; i<360; i++) Object.assign(scene, d.advance(1/120, scene, motion))
  assert.ok(Math.abs(scene.spray - (min + max)/2) <= step)
  scene.spray = max
  assert.equal(d.advance(.1, scene, motion), undefined)
})

test('a diagonal stick keeps its angle and full travel stays inside a unit circle', () => {
  const d = new Devices(() => assert.fail())
  d.poll([pad(0, 0, 0)])
  d.poll([{ ...pad(0, .6, 0), axes: [.6, -.8] }])
  assert.equal(d.levels.get('pad:a0+'), .6)
  assert.ok(Math.abs(d.levels.get('pad:a1-') - .8) < 1e-8)
  d.poll([{ ...pad(0, 1, 0), axes: [1, 1] }])
  assert.ok(Math.abs(Math.hypot(...d.levels.values()) - 1) < 1e-8)
  let source
  d.learn = id => { source = id }
  d.poll([{ ...pad(0, .7, 0), axes: [.7, .9] }])
  assert.equal(source, 'pad:a1+')
})

test('testing displays levels without firing, moving or editing, then waits for neutral', () => {
  const actions = [], d = new Devices(id => actions.push(id)), motion = new Map()
  d.routes['key:8'] = '+spray'
  d.test(true)
  d.poll([pad(0, 0, 0)])
  d.poll([pad(0, .7, 1)])
  d.press({key:'8'})
  assert.equal(d.levels.size, 3)
  assert.equal(d.advance(.1, defaults, motion), undefined)
  assert.equal(motion.size, 0)
  d.test(false)
  d.poll([pad(0, .7, 1)])
  assert.deepEqual(actions, [])
  d.poll([pad(0, 0, 0)])
  d.poll([pad(0, 0, 1)])
  assert.deepEqual(actions, ['pause'])
})

test('one input adapter can never release the channels of another', () => {
  const d = new Devices(() => assert.fail())
  d.routes['another:4'] = 'rise'
  d.sample('another:4', .7)
  d.poll([pad(0, 0, 0)])
  d.poll([pad(0, .6, 0)])
  d.poll([])
  const motion = new Map()
  d.advance(.1, defaults, motion)
  assert.equal(motion.get('rise'), .7)
})

test('fresh keydown recovers a missed release, repeats do not retrigger, and moving a key is atomic', () => {
  const actions = [], d = new Devices(id => actions.push(id))
  const key = {key:'h', code:'KeyH'}
  d.press(key)
  d.press({...key, repeat:true})
  d.press(key)
  assert.deepEqual(actions, ['hide', 'hide'])
  d.bind('key:j', 'hide', 'key:h')
  assert.equal(d.shortcut('hide'), 'J')
  assert.equal(d.hint('json', 'Scene JSON'), 'Scene JSON')
  assert.equal(d.press(key), false)
  d.press({key:'j', code:'KeyJ'})
  assert.equal(actions.length, 3)
  assert.equal(d.saved, false)
  d.reset()
  assert.equal(d.shortcut('hide'), 'H')
})

test('Start opens the routing app, analog triggers zoom, and the D-pad changes scenes', () => {
  const actions = [], d = new Devices(action => actions.push(action)), motion = new Map()
  const controller = pad(0, 0, 0)
  controller.buttons = Array.from({length: 17}, () => ({value:0, pressed:false}))
  d.poll([controller])
  controller.buttons[9].pressed = true
  controller.buttons[6].value = .35
  controller.buttons[7].value = .85
  d.poll([controller])
  d.advance(.05, defaults, motion)
  assert.deepEqual(Object.fromEntries(motion), {farther:.35, closer:.85})
  for (const button of [14,15]) {
    controller.buttons[button].value = 1
    d.poll([controller])
    d.poll([controller])
  }
  assert.deepEqual(actions, ['bindings', 'previous', 'next'])
})

test('a command that opens a dialog releases pending inputs from the same sample', () => {
  const actions = []
  const d = new Devices(action => { actions.push(action); d.clear() })
  const controller = pad(2, 0, 0)
  d.poll([controller])
  controller.buttons = [{value:1, pressed:true}, {value:1, pressed:true}]
  controller.axes[0] = 1
  d.poll([controller])
  d.poll([controller])
  assert.deepEqual(actions, ['pause'])
  assert.equal(d.levels.size, 0)
})

test('a stored layout validates every route before replacing the defaults', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let stored
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value: {
    getItem: () => stored, setItem: (_, value) => { stored = value },
  } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const d = new Devices(() => assert.fail())
  d.poll([pad(5, 0, 0)])
  d.deadZone = .31
  d.enabled = false
  d.bind('raw:a5+', '-spray')
  assert.doesNotMatch(stored, /Pad 5/)
  const restored = new Devices(() => assert.fail())
  restored.restore()
  assert.deepEqual(restored.routes, d.routes)
  assert.equal(restored.deadZone, .31)
  assert.equal(restored.enabled, false)
  for (const bad of [{ 'key:v':'pause', 'pad:b0':'+terrainSeed' }, { 'key:escape':'pause' }, { 'pad:b1':'hasOwnProperty' }]) {
    stored = JSON.stringify({routes:bad})
    const other = new Devices(() => assert.fail())
    other.restore()
    assert.deepEqual(other.routes, routes)
  }
})
