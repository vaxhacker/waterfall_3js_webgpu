import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/controls/devices'
    export { controllerFrame } from './src/achievements/controller'
    export { Router, defaults as routes, validTarget, route, response } from './src/controls/bindings'
    export { ControlFrame, shifted } from './src/controls/control-frame'
    export { makeTarget } from './src/sim/macros'
    export { materializeFrame } from './src/sim/frames'
    export { navigate } from './src/controls/navigation'
    export { defaults, controls } from './src/sim/settings'
    export { CameraRig } from './src/sim/camera'` },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  loader: { '.bin': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { Devices, Router, controllerFrame, navigate, CameraRig, defaults, controls, routes, validTarget, keySource,
  ControlFrame, makeTarget, shifted, materializeFrame, route, response } =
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

test('a held stick must center before any of its directions arm on connection or refocus', () => {
  const actions = [], d = new Devices(action => actions.push(action))
  const poll = (axes, mapping = 'standard') => d.poll([{ ...pad(0, 0, 0, mapping), axes }])
  d.routes['pad:a1+'] = [route('pause'), route('+mist', { mode:'Adjust' })]
  for (let i = 0; i < 2; i++) {
    poll([1, 0, 0, 0])
    poll([.6, .8, 0, 1])
    assert.equal(d.physical.get('pad:a1+'), .8)
    assert.deepEqual([...d.levels.keys()], ['pad:a3+'])
    poll([-.8, 0, 0, 0])
    assert.equal(d.levels.size, 0)
    assert.equal(actions.length, i)
    poll([.1, .1])
    poll([0, 1])
    assert.equal(actions.length, i + 1)
    d.clear()
  }
  poll([1, 0], '')
  poll([-1, .7], '')
  assert.deepEqual([...d.levels.keys()], ['raw:a1+'])
  poll([0, 0], '')
  poll([-1, 0], '')
  assert.deepEqual([...d.levels.keys()], ['raw:a0-'])
})

test('nonstandard controls start unbound, learn without firing, and work after release', () => {
  const actions = [], d = new Devices(action => actions.push(action))
  const poll = v => d.poll([pad(0, 0, v, '')])
  poll(0)
  poll(1)
  assert.equal(d.last, 'raw:b0')
  d.learn = source => { d.routes[source] = [route('next')]; d.learn = undefined; d.clear() }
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
  for (const {target} of Object.values(routes).flat()) assert.ok(validTarget(target))
  for (const id of ['+terrainSeed', '-constructor', 'toString', 'unknown']) assert.equal(validTarget(id), false)
  for (const e of [{key:'Tab'}, {key:'?'}, {key:'v', ctrlKey:true}, {key:'a', isComposing:true}]) assert.equal(keySource(e), undefined)
  const key = {key:'P', code:'KeyP', shiftKey:true}
  d.press(key)
  d.press({...key, repeat:true})
  assert.deepEqual(actions, ['photo'])
  d.release({key:'p', code:'KeyP'})
  assert.equal(d.levels.size, 0)
})

test('M and L toggle Mixer, Shift+M opens Live math and / keeps the A/B crossfader', () => {
  const actions = [], d = new Devices(action => actions.push(action))
  for (const key of [{key:'m', code:'KeyM'}, {key:'l'}, {key:'M', code:'KeyM', shiftKey:true}, {key:'/'}]) {
    assert.ok(d.press(key))
    d.press({...key, repeat:true})
    d.release(key)
  }
  assert.deepEqual(actions, ['mixer', 'mixer', 'math', 'mix'])
  assert.equal(d.shortcut('mixer'), 'M')
  assert.equal(d.shortcut('math'), 'Shift+M')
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

test('full analog flight matches the original keyboard rig through close-ups, boosts and settling', () => {
  for (const macroRatio of [0, 1]) for (const boosted of [false, true]) for (const held of [false, true]) {
    const analog = new CameraRig(), keyboard = new CameraRig()
    const s = {...defaults, macroRatio, settle:3}
    const keys = new Set(['w','a','e']), motion = new Map([['forward',1],['left',1],['rise',1]])
    if (boosted) { keys.add('shift'); motion.set('boost',1) }
    for (const camera of [analog, keyboard]) {
      camera.frame(s)
      camera.camera.rotation.y = .6
      camera.camera.position.set(1, 2, 3)
    }
    for (const dt of [1/120, 1/60, .1]) {
      assert.equal(navigate(analog,dt,s,motion,held), keyboard.advance(dt,s,keys,held))
      assert.deepEqual(analog.target.toArray(), keyboard.target.toArray())
      assert.equal(analog.arrival, keyboard.arrival)
    }
  }
})

test('device-neutral slider routing accumulates small movements, clamps and cancels opposing inputs', () => {
  const d = new Router(() => assert.fail()), motion = new Map()
  const [, min, max, step] = controls.spray
  const options = {mode:'Adjust', amount:100}
  d.routes = {up:[route('+spray', options)], down:[route('-spray', options)]}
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
  d.routes['key:8'] = [route('+spray', {mode:'Adjust'})]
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
  d.routes['another:4'] = [route('rise')]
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
  d.bind('key:j', [route('hide')], 'key:h')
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
  let stored, legacy
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value: {
    getItem: key => key.endsWith('.v1') ? legacy : stored, setItem: (_, value) => { stored = value },
  } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const d = new Devices(() => assert.fail())
  d.restore()
  assert.equal(d.saveState, 'defaults')
  assert.equal(d.saved, false)
  d.poll([pad(5, 0, 0)])
  d.deadZone = .31
  d.apps.assign('timeline', 'key:h', 'next')
  d.enabled = false
  d.bind('key:m', [route('pause')])
  d.bind('raw:a5+', [route('-spray', {shape:'Late', amount:45, attack:40, release:140}), route('forward')])
  assert.doesNotMatch(stored, /Pad 5/)
  const restored = new Devices(() => assert.fail())
  restored.restore()
  assert.equal(restored.saved, true)
  assert.deepEqual(restored.routes, d.routes)
  assert.equal(restored.shortcut('mixer'), 'L')
  assert.equal(restored.shortcut('math'), 'Shift+M')
  assert.equal(restored.apps.lookup('timeline', 'key:h'), 'next')
  assert.equal(restored.deadZone, .31)
  assert.equal(restored.enabled, false)
  stored = undefined
  legacy = JSON.stringify({routes:{'key:r':'home', 'pad:b7':'-mist'}, deadZone:.23})
  const migrated = new Devices(() => assert.fail())
  migrated.restore()
  assert.deepEqual(migrated.routes, {'key:r':[route('home')], 'pad:b7':[route('-mist', {mode:'Adjust', amount:100})]})
  assert.equal(migrated.deadZone, .23)
  migrated.save()
  assert.match(stored, /Adjust/)
  for (const bad of [
    { 'key:v':[route('pause')], 'pad:b0':[route('+terrainSeed')] },
    { 'key:escape':[route('pause')] }, { 'pad:b1':[route('hasOwnProperty')] },
    ...[[], 'pause', [route('pause'),route('pause')], [route('pause',{amount:0})],
      ...[{amount:101}, {amount:-1}, {amount:null}, {attack:5000}, {release:-5},
        {shape:'unknown'}, {mode:'bad'}].map(options=>[route('+spray',options)])]
      .map(links=>({'key:h':links})),
  ]) {
    stored = JSON.stringify({routes:bad})
    const other = new Devices(() => assert.fail())
    other.restore()
    assert.deepEqual(other.routes, routes)
    assert.equal(other.saved, false)
    assert.equal(other.saveState, 'unreadable')
  }
  for (const broken of ['{', '', '{"routes":false}']) {
    stored = broken
    const device = new Devices(() => assert.fail())
    device.restore()
    device.bind('key:j', [route('hide')])
    assert.equal(device.routes['key:j'][0].target, 'hide')
    assert.equal(device.saved, false)
    assert.equal(stored, broken)
    device.reset()
    assert.deepEqual(JSON.parse(stored).routes, routes)
    assert.equal(device.saved, true)
  }
})

function profileStorage(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const files = new Map()
  const store = {
    getItem(key) {
      if (this.blocked) throw Error('unavailable')
      return files.get(key) ?? null
    },
    setItem(key, value) {
      if (this.full) throw Error('full')
      files.set(key, value)
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const open = () => {
    const device = new Devices(() => assert.fail())
    device.restore()
    return device
  }
  return { open, store, files, key: 'waterfallsim.bindings.v2', legacy: 'waterfallsim.bindings.v1' }
}

test('profile migration checks the saved legacy layout before writing', t => {
  const { files, open, key, legacy } = profileStorage(t)
  files.set(legacy, JSON.stringify({ routes: { 'key:j': 'home' } }))
  const obsolete = open()
  files.set(legacy, JSON.stringify({ routes: { 'key:j': 'hide' } }))
  obsolete.save()
  assert.equal(files.has(key), false, 'do not migrate an outdated v1 profile')
})

test('a stale tab keeps its edits playable without overwriting new keyboard and app assignments', t => {
  const { files, open, key } = profileStorage(t)
  const here = open()
  here.save()
  const stale = open()
  here.apps.assign('timeline', 'key:h', 'next')
  here.bind('key:j', [route('pause')])
  const saved = files.get(key)
  assert.equal(here.saved, true)
  stale.bind('key:1', [route('home')])
  assert.equal(files.get(key), saved)
  assert.equal(stale.routes['key:1'][0].target, 'home')
  assert.equal(stale.saveState, 'changed')
  stale.reset()
  assert.equal(stale.saved, false, 'even reset must check the previous profile')
  assert.equal(open().apps.lookup('timeline', 'key:h'), 'next')
  stale.restore()
  assert.equal(stale.routes['key:j'][0].target, 'pause')
  stale.bind('key:1', [route('home')])
  assert.equal(stale.saved, true)
})

test('a failed startup read protects existing profiles and failed writes retry against the last save', t => {
  const { files, open, key, store } = profileStorage(t)
  open().bind('key:j', [route('pause')])
  const saved = files.get(key)
  store.blocked = true
  const missed = open()
  assert.equal(missed.saveState, 'unavailable')
  store.blocked = false
  missed.bind('key:1', [route('home')])
  assert.equal(files.get(key), saved)
  assert.equal(missed.saved, false)
  missed.restore()
  assert.equal(missed.routes['key:j'][0].target, 'pause')
  store.full = true
  missed.bind('key:1', [route('home')])
  assert.equal(missed.saved, false)
  store.full = false
  missed.save()
  assert.equal(missed.saved, true)
  assert.equal(open().routes['key:1'][0].target, 'home')
})

test('an analog source can fire two thresholds, turn, hold a value and edit a different one', () => {
  const actions = [], d = new Router(id => actions.push(id)), motion = new Map()
  const mix = [
    route('pause', {amount:20}), route('home', {amount:80}),
    route('west', {shape:'Late', amount:80}), route('-mist', {shape:'Early', amount:40}),
    route('+spray', {mode:'Adjust', amount:75}),
  ]
  d.routes.trigger = mix
  d.sample('trigger', .5)
  const patch = d.advance(.3, {...defaults, spray:controls.spray[1]}, motion)
  assert.deepEqual(actions, ['pause'])
  assert.equal(motion.get('west'), .2)
  assert.equal(d.offsets.get('mist'), -.3)
  assert.equal(d.signal(mix[3]), .3)
  assert.ok(patch.spray > controls.spray[1])
  assert.deepEqual(Object.keys(patch), ['spray'])
  for (const value of [.8, .77, .83, .4, .9, .1, .25]) d.sample('trigger', value)
  assert.deepEqual(actions, ['pause', 'home', 'home', 'pause'])
  d.sample('trigger', 0)
  d.advance(.1, defaults, motion)
  assert.equal(d.busy, false)
  assert.equal(d.offsets.size, 0)
  assert.equal(motion.size, 0)
  assert.ok(mix.every(link => !d.signal(link)))
})

test('shape functions are monotone with full travel and independent of the destination', () => {
  for (const [shape, mid] of Object.entries({Linear:.5, Early:.75, Late:.25, 'S-curve':.5, Gate:1})) {
    assert.equal(response(shape, 0), 0)
    assert.equal(response(shape, .5), mid)
    assert.equal(response(shape, 1), 1)
    for (let i=0; i<100; i++) assert.ok(response(shape, i/100) <= response(shape, (i+1)/100))
  }
})

test('R3 attacks and releases three independent routes at the same speed at 60 and 120 Hz', () => {
  const levels = hz => {
    const d = new Router(() => assert.fail()), motion = new Map()
    const held = 'pad:b11'
    const tick = seconds => {
      for (let i=0; i<hz*seconds; i++) assert.equal(d.advance(1/hz, defaults, motion), undefined)
      return routes[held].map(link => d.signal(link).toFixed(5))
    }
    d.sample(held, 1)
    const attack = tick(.1)
    assert.equal(d.offsets.size, 3)
    assert.equal(+attack[0], .35)
    assert.ok(+attack[1] > 0 && +attack[1] < .2)
    assert.ok(+attack[2] > 0 && +attack[2] < .12)
    assert.deepEqual(tick(.3).map(Number), [.35, .2, .12])
    d.sample(held, 0)
    const tail = tick(.5)
    assert.deepEqual([...d.offsets.keys()], ['mist','bloom'])
    assert.equal(d.busy, true)
    tick(1)
    assert.equal(d.busy, false)
    assert.equal(d.offsets.size, 0)
    return [attack, tail]
  }
  assert.deepEqual(levels(60), levels(120))
})

test('Hold adds to a moving baseline and a moving macro, without editing the underlying scene', () => {
  const frame = new ControlFrame()
  const [, min, max] = controls.spray
  const base = {...defaults, spray:(min+max)/2, macro1:50}
  base.macroMap = [{label:'Foam', targets:[makeTarget(base, 'macro1', 'spray', .2)]}]
  assert.equal(frame.sample(base), base)
  assert.equal(frame.update(new Map([['spray',.15], ['macro1',.5]])), true)
  assert.equal(frame.update(new Map([['macro1',.5], ['spray',.15]])), false)
  const view = materializeFrame(frame.sample(base))
  assert.equal(view.macro1, 100)
  assert.ok(Math.abs(view.spray - (min + (max-min)*.85)) < 1e-6)
  assert.equal(view.mist, base.mist)
  assert.equal(frame.sample(base).spray, view.spray)
  assert.equal(base.macro1, 50)
  assert.equal(base.spray, (min+max)/2)
  frame.update(new Map([['spray',1]]))
  assert.equal(frame.sample(base).spray, max)
  frame.update(new Map([['spray',-.1]]))
  assert.equal(frame.sample({...base,spray:min}).spray, min)
  frame.update(new Map())
  assert.equal(frame.sample(base), base)
  const [, low, high] = controls.viscosity
  assert.ok(Math.abs(shifted('viscosity', low, .5) - Math.sqrt(low*high)) < 1e-7)
})

test('mirror audition is silent, sums with physical controls and clears on test exit', () => {
  const d = new Devices(() => assert.fail()), motion = new Map()
  d.routes['pad:b0'] = [route('pause'), route('closer'), route('+bloom',{release:500}), route('-mist',{mode:'Adjust'})]
  d.tryInput('pad:b0', 1)
  assert.equal(d.busy, false)
  d.test(true)
  d.poll([pad(0, 0, 1)])
  assert.equal(d.physical.get('pad:b0'), 1)
  assert.equal(d.level('pad:b0'), 0)
  d.poll([pad(0, 0, 0)])
  d.tryInput('pad:b0', .7)
  d.poll([pad(0, .6, .2)])
  assert.equal(d.level('pad:b0'), .7)
  assert.equal(d.advance(.1, defaults, motion), undefined)
  assert.deepEqual(d.routes['pad:b0'].map(link => d.signal(link)), [1, .7, .175, .175])
  d.tryInput('', 0)
  assert.equal(d.level('pad:b0'), .2)
  d.poll([])
  d.advance(.1, defaults, motion)
  assert.equal(d.physical.size, 0)
  assert.equal(d.offsets.size, 0)
  assert.equal(motion.size, 0)
  assert.equal(d.busy, false)
  d.test(false)
  assert.equal(d.busy, false)
  assert.ok(d.routes['pad:b0'].every(link => !d.signal(link)))
})

test('repeating a mixed key only repeats step, reassigning clears held channels and shortcuts', () => {
  const actions = [], d = new Devices(id => actions.push(id))
  d.bind('key:h', [route('hide'),route('step'),route('+mist')])
  const key = {key:'h',code:'KeyH'}
  d.press(key)
  d.press({...key, repeat:true})
  d.advance(.1, defaults, new Map())
  assert.deepEqual(actions, ['hide', 'step', 'step'])
  assert.equal(d.offsets.get('mist'), .25)
  d.bind('key:z', d.routes['key:h'], 'key:h')
  assert.equal(d.shortcut('hide'), 'Z')
  assert.equal(d.offsets.size, 0)
  assert.equal(d.busy, false)
  d.press({...key, repeat:true})
  assert.equal(actions.length, 3)
})

test('the on-screen trigger and a physical button share one threshold and release latch in Test', () => {
  const d = new Router(() => assert.fail())
  const threshold = route('pause', {amount:80})
  d.routes.button = [threshold]
  d.test(true)
  d.sample('button', .6)
  assert.equal(d.signal(threshold), 0)
  d.tryInput('button', .9)
  assert.equal(d.signal(threshold), 1)
  d.tryInput('other', 1)
  assert.equal(d.signal(threshold), 1)
  d.sample('button', .3)
  assert.equal(d.signal(threshold), 0)
  d.tryInput('button', .6)
  assert.equal(d.signal(threshold), 0)
  d.tryInput('button', 1)
  d.sample('button', 0)
  assert.equal(d.signal(threshold), 1)
  d.tryInput('', 0)
  assert.equal(d.signal(threshold), 0)
})

test('equal and opposite Hold inputs leave no temporary value, removing one restores the other', () => {
  const d = new Devices(() => assert.fail()), motion = new Map()
  d.routes['pad:b0'] = [route('-macro1')]
  d.routes['key:w'] = [route('+macro1')]
  d.poll([pad(0, 0, 0)])
  d.poll([pad(0, 0, 1)])
  d.press({key:'w'})
  d.advance(.05, defaults, motion)
  assert.equal(d.offsets.size, 0)
  d.poll([])
  d.advance(.05, defaults, motion)
  assert.equal(d.offsets.get('macro1'), .25)
  d.clear()
  assert.equal(d.offsets.size, 0)
  assert.equal(d.busy, false)
})

test('a trigger fires exactly on every selectable integer percentage', () => {
  const actions = [], d = new Router(id => actions.push(id))
  for (let amount=1; amount<=100; amount++) {
    d.routes.trigger = [route('pause',{amount})]
    d.sample('trigger', (amount-.1)/100)
    assert.equal(actions.length, amount-1)
    d.sample('trigger', amount/100)
    assert.equal(actions.length, amount)
    d.sample('trigger', 0)
  }
})

test('physical triggers can fire and rearm at the lowest selectable thresholds', () => {
  for (const amount of [1, 2]) {
    const actions = [], d = new Devices(action => actions.push(action))
    d.routes['pad:b0'] = [route('pause', { amount })]
    for (const value of [0, .9, 1, .6, 1, .5, 1]) d.poll([pad(0, 0, value * amount / 100)])
    assert.deepEqual(actions, ['pause', 'pause'])
  }
})

test('unplug cuts a long Adjust tail, retaining a second pad and a held key', () => {
  const d = new Devices(() => assert.fail()), motion = new Map()
  const options = {mode:'Adjust', release:4000, amount:100}
  d.routes['pad:b0'] = [route('+spray',options),route('rise',{release:4000})]
  d.poll([pad(0,0,0),pad(1,0,0)])
  d.poll([pad(0,0,1),pad(1,0,.65)])
  d.press({key:'w'})
  assert.ok(d.advance(.1, defaults, motion)?.spray)
  d.poll([null,pad(1,0,.65)])
  assert.ok(d.advance(.1, defaults, motion)?.spray)
  assert.ok(motion.get('rise') >= .65)
  d.poll([])
  assert.equal(d.advance(.1, defaults, motion), undefined)
  assert.deepEqual(Object.fromEntries(motion), {forward:1})
  d.poll([pad(1,0,1)])
  assert.equal(d.advance(.1, defaults, motion), undefined)
  d.poll([pad(1,0,0)])
  d.poll([pad(1,0,1)])
  d.advance(.1, defaults, motion)
  d.poll([pad(1,0,0)])
  assert.ok(d.advance(.1, defaults, motion)?.spray, 'normal release keeps the envelope')
})

test('playtests use accepted pad activity, not focus, test, learning, or unplug events', () => {
  const d = new Devices(() => {})
  const best = {}
  const progress = { reach(key, n) { best[key] = Math.max(best[key] ?? 0, n) } }
  const frame = (buttons, axes, mapping = 'standard') => {
    const motion = new Map()
    d.poll(buttons && axes ? [{ ...pad(0, 0, 0, mapping), axes, buttons: buttons.map(value => ({ value })) }] : [])
    const patch = d.advance(.1, defaults, motion)
    controllerFrame(progress, d, motion, patch)
  }
  const r3 = [...new Array(11).fill(0), 1]
  frame(r3, [0, -1, 1])
  frame([], [])
  frame([], [.1, .1, .1])
  d.learn = () => {}
  frame(r3, [0, -1, 1])
  d.learn = undefined
  d.test(true)
  frame([], [])
  frame([], [0, -1, 1])
  assert.deepEqual(best, {})
  d.tryInput('pad:b11', 1)
  frame([], [])
  assert.deepEqual(best, { padTest: 3 })
  d.test(false)
  frame([], [])
  d.press({ key:'w' })
  frame([], [0, 0, 1])
  frame(r3, [])
  frame()
  assert.deepEqual(best, { padTest: 3 }, 'Keyboard, test and disconnect do not count')
  d.clear()
  frame([], [])
  frame([], [0, -1, 1])
  frame(r3, [])
  assert.equal(best.padFly, 1)
  assert.equal(best.padReturn, undefined)
  frame([], [])
  assert.equal(best.padReturn, 3)
  d.clear()
  d.routes['raw:b0'] = [route('+spray', { mode:'Adjust', amount:100 })]
  frame([], [], '')
  frame([1], [], '')
  assert.equal(best.padAdjust, 1)
})

test('test and live slider achievements count distinct outputs on a single input', () => {
  const d = new Devices(() => {})
  const read = []
  const progress = { reach(key, n) { read.push([key, n]) } }
  const link = name => route(name, { release: 1000 })
  d.routes['pad:b1'] = [link('+spray'), link('-spray'), link('+mist')]
  d.routes['pad:b2'] = [link('+bloom')]
  d.test(true)
  d.sample('pad:b1', 1)
  d.sample('pad:b2', 1)
  d.advance(.1, defaults, new Map())
  controllerFrame(progress, d, new Map())
  assert.deepEqual(read, [['padTest', 2], ['padTest', 1]])
})

test('Explorer bindings use the device save and reset path without stealing canvas commands', () => {
  let stored
  const previous = globalThis.localStorage
  try {
    globalThis.localStorage = { getItem: () => stored, setItem: (_, s) => { stored = s } }
    const d = new Devices(() => assert.fail())
    assert.equal(d.explorer.lookup('Ctrl+Shift+N'), 'create')
    assert.equal(d.explorer.lookup('Shift+Enter'), 'jump')
    d.explorer.restore({ rename: 'Shift+Enter', window: 'F7' })
    assert.equal(d.explorer.lookup('Shift+Enter'), 'rename')
    assert.equal(d.explorer.lookup('F7'), 'window')
    assert.equal(d.explorer.layout.jump, '')
    d.explorer.reset()
    assert.equal(d.explorer.assign('jump', 'Ctrl+F7'), '')
    assert.match(d.explorer.assign('cancel', 'A'), /typing/)
    d.explorer.restore({ accept: 'Shift+1', cancel: 'Q' })
    assert.equal(d.explorer.lookup('Enter'), 'accept')
    assert.equal(d.explorer.lookup('Escape'), 'cancel')
    assert.match(d.explorer.assign('rename', 'Ctrl+C'), /Already used/)
    assert.equal(d.explorer.assign('rename', 'F4'), '')
    assert.equal(d.explorer.assign('remove', ''), '')
    d.save()
    const fresh = new Devices(() => assert.fail())
    fresh.restore()
    assert.equal(fresh.explorer.lookup('F4'), 'rename')
    assert.equal(fresh.explorer.lookup('Ctrl+F7'), 'jump')
    assert.equal(fresh.explorer.lookup('Shift+Enter'), undefined)
    assert.equal(fresh.explorer.lookup('F2'), undefined)
    assert.equal(fresh.explorer.lookup('Delete'), undefined)
    fresh.reset()
    assert.equal(fresh.explorer.lookup('F2'), 'rename')
    assert.equal(fresh.explorer.lookup('Shift+Enter'), 'jump')
    assert.equal(fresh.explorer.lookup('Delete'), 'remove')
  } finally { globalThis.localStorage = previous }
})
