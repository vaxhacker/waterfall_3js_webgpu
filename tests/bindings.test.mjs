import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/controls/devices'
    export { midiSamples } from './src/controls/midi-input'
    export { identify, models, legends } from './src/controls/controllers/catalog'
    export { controllerPresets } from './src/controls/controllers/presets'
    export { editProfile } from './src/controls/profiles'
    export { PadBook } from './src/controls/controllers/profiles'
    export { HapticMix } from './src/sim/haptic-mix'
    export { eqPoints } from './src/sim/equalizer'
    export { triggerReport } from './src/controls/dualsense'
    export { sceneJSON, restoreScene } from './src/sim/config'
    export { Simulation } from './src/sim/dynamics'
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
const { identify, models, legends, controllerPresets, editProfile, PadBook, HapticMix, eqPoints,
  Devices, Router, midiSamples, controllerFrame, navigate, CameraRig, defaults, controls, routes, validTarget, keySource,
  triggerReport, sceneJSON, restoreScene, Simulation,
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

test('raw Sony hat axes pitch in place after release and yield to learned controls', () => {
  const d = new Devices(assert.fail)
  const raw = { ...pad(0, 0, 0, ''), id:'DualSense', axes:[0,0,-1,0,0,-1,0,-1] }
  const motion = new Map()
  const read = y => {
    raw.axes[7] = y
    d.poll([raw])
    d.advance(.05, defaults, motion)
  }
  read(-1)
  assert.equal(d.level('pad:b12'), 0)
  read(0)
  read(-1)
  assert.equal(motion.get('pitchUp'), 1)
  read(0)
  read(1)
  assert.equal(motion.get('pitchDown'), 1)
  read(0)
  d.routes['raw:a7-'] = [route('rise')]
  read(-1)
  assert.equal(d.level('pad:b12'), 0)
  assert.equal(motion.get('rise'), 1)
})

test('raw DualSense sticks arm after neutral and leave learned axes and unknown devices alone', () => {
  for (const [axes, y, trigger] of [
    [[0, 0, 0, 0], 3],
    [[0, 0, 0, -1, -1, 0], 5, 4],
    [[0, 0, -1, 0, 0, -1, 0, 0], 4, 5],
  ]) {
    const d = new Devices(assert.fail)
    const raw = { ...pad(0, 0, 0, ''), id:'Wireless Controller (Vendor: 054c Product: 0ce6)', axes }
    axes[y] = -1
    d.poll([raw])
    assert.equal(d.level('pad:a3-'), 0)
    axes[y] = 0
    d.poll([raw])
    axes[y] = -1
    d.poll([raw])
    assert.equal(d.level('pad:a3-'), 1)
    if (trigger) {
      assert.equal(d.level('pad:b7'), 0)
      axes[trigger] = 1
      d.poll([raw])
      assert.equal(d.level('pad:b7'), 1)
    }
    d.routes[`raw:a${y}-`] = [route('rise')]
    d.poll([raw])
    assert.equal(d.level('pad:a3-'), 0)
    assert.equal(d.level(`raw:a${y}-`), 1)
  }
})

test('DualSense resistance uses only trigger flags, ordered forces and the Bluetooth output checksum', () => {
  const { report, data } = triggerReport(false, 0, 2, 6)
  assert.equal(report, 2)
  assert.equal(data.length, 47)
  assert.equal(data[0], 12)
  assert.ok(data.slice(1, 10).every(v => !v) && data.slice(32).every(v => !v))
  for (const [at, peak] of [[10, 6], [21, 2]]) {
    assert.deepEqual([...data.slice(at, at + 3)], [0x21, 252, 3])
    const bits = new DataView(data.buffer).getUint32(at + 3, true)
    const zones = Array.from({ length:8 }, (_, i) => 1 + ((bits >>> (3 * (i + 2))) & 7))
    assert.equal(zones[0], 1)
    assert.equal(zones.at(-1), peak)
    assert.deepEqual(zones, [...zones].sort())
  }
  const bt = triggerReport(true, 18, 2, 6)
  assert.equal(bt.report, 0x31)
  assert.equal(bt.data.length, 77)
  assert.deepEqual([...bt.data.slice(0, 2)], [0x20, 0x10])
  assert.deepEqual(bt.data.slice(2, 49), data)
  let crc = -1
  for (const byte of [0xa2, 0x31, ...bt.data.slice(0, -4)]) {
    crc ^= byte
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  assert.equal(Buffer.from(bt.data).readUInt32LE(73), ~crc >>> 0)
})

function mockDualSense(t, id = 2) {
  const hid = new EventTarget(), window = new EventTarget(), document = new EventTarget()
  document.hasFocus = () => true
  for (const [key, value] of Object.entries({ navigator:{ hid }, window, document })) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable:true, value })
    t.after(() => prior ? Object.defineProperty(globalThis, key, prior) : Reflect.deleteProperty(globalThis, key))
  }
  const writes = [], calls = []
  const pad = {
    vendorId:0x054c, productId:0x0ce6,
    collections:[{ outputReports:[{ reportId:id }], children:[] }],
    async open() { calls.push('open') },
    async close() { calls.push('close') },
    async sendReport(report, data) { writes.push({ report, data }) },
  }
  hid.requestDevice = async ({ filters }) => {
    calls.push(filters.map(f => [f.vendorId, f.productId]))
    return [pad]
  }
  const d = new Devices(assert.fail)
  return { d, triggers:d.triggers, writes, calls, pad, hid, window, document }
}
const drained = () => new Promise(setImmediate)

test('DualSense is opt-in, stiffens the zoom end stops, releases on blur, Test and disable', async t => {
  const { d, triggers, writes, calls, window } = mockDualSense(t)
  d.feedback(37, false)
  d.feedback(10, false)
  assert.deepEqual(calls, [])
  await triggers.connect()
  assert.deepEqual(calls, [[[0x054c, 0x0ce6], [0x054c, 0x0df2]], 'open'])
  assert.equal(triggers.status, 'USB')
  assert.deepEqual(writes, [triggerReport(false, 0, 4, 4)])
  d.feedback(37, false)
  d.feedback(37, false)
  await drained()
  assert.equal(writes.length, 2)
  assert.deepEqual(writes.at(-1), triggerReport(false, 0, 6, 4))
  triggers.setStrength(6)
  d.feedback(.45, false)
  await drained()
  assert.deepEqual(writes.at(-1), triggerReport(false, 0, 6, 8))
  window.dispatchEvent(new Event('blur'))
  await drained()
  assert.deepEqual([writes.at(-1).data[10], writes.at(-1).data[21]], [5, 5])
  window.dispatchEvent(new Event('focus'))
  await drained()
  assert.deepEqual(writes.at(-1), triggerReport(false, 0, 6, 8))
  d.testing = true
  d.feedback(.45, false)
  await drained()
  assert.deepEqual(writes.at(-1), triggerReport(false, 0, 0, 0))
  d.testing = false
  d.routes['pad:b7'] = [route('rise')]
  d.feedback(.45, false)
  await drained()
  assert.deepEqual(writes.at(-1), triggerReport(false, 0, 6, 6))
  d.enabled = false
  d.save()
  await drained()
  assert.equal(triggers.connected, false)
  assert.deepEqual(writes.at(-1), triggerReport(false, 0, 0, 0))
  assert.equal(calls.at(-1), 'close')
})

test('DualSense handles cancellation, a pending Bluetooth write during Off and disconnect', async t => {
  const { triggers, pad, hid, calls, writes } = mockDualSense(t, 0x31)
  const choose = hid.requestDevice
  hid.requestDevice = async () => []
  await triggers.connect()
  assert.equal(triggers.connected, false)
  assert.deepEqual(writes, [])
  hid.requestDevice = choose
  pad.productId = 0x0df2
  await triggers.connect()
  assert.deepEqual(writes[0], triggerReport(true, 0, 4, 4))
  let finish
  const send = pad.sendReport
  pad.sendReport = async (...args) => {
    void send(...args)
    if (!finish) await new Promise(resolve => { finish = resolve })
  }
  triggers.setStrength(2)
  triggers.setStrength(6)
  const off = triggers.disconnect()
  finish()
  await off
  assert.equal(writes.length, 3)
  assert.deepEqual(writes.at(-1), triggerReport(true, 2, 0, 0))
  await triggers.connect()
  hid.dispatchEvent(Object.assign(new Event('disconnect'), { device:pad }))
  await drained()
  assert.equal(triggers.connected, false)
  assert.equal(calls.at(-1), 'close')
  assert.equal(writes.length, 4)
})

test('denied or lost WebHID access leaves normal gamepad input available', async t => {
  const { d, triggers, pad:device, hid, calls } = mockDualSense(t)
  const choose = hid.requestDevice
  hid.requestDevice = async () => { throw new Error('Denied') }
  await triggers.connect()
  assert.equal(triggers.busy || triggers.connected, false)
  assert.deepEqual(calls, [])
  hid.requestDevice = choose
  device.sendReport = async () => { throw new Error('Closed') }
  await triggers.connect()
  await drained()
  assert.equal(triggers.busy || triggers.connected, false)
  assert.equal(calls.at(-1), 'close')
  d.poll([pad(0, 0, 0)])
  d.poll([pad(0, 1, 0)])
  assert.equal(d.level('pad:a0+'), 1)
})

test('disabling gamepads during the device chooser prevents a late connection', async t => {
  const { d, triggers, pad, hid, calls } = mockDualSense(t)
  let choose
  hid.requestDevice = () => new Promise(resolve => { choose = resolve })
  const opening = triggers.connect()
  d.enabled = false
  d.save()
  choose([pad])
  await opening
  assert.deepEqual(calls, [])
  assert.equal(triggers.busy || triggers.connected, false)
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

test('D-pad pitch turns the lens in place, releases, saves and resets independently of orbit', () => {
  const s = { ...defaults, intro:0, breath:0, path:'Manual', diveEnabled:false, smoothing:0 }
  const sim = new Simulation(), rig = new CameraRig(), motion = new Map(), d = new Devices(assert.fail)
  const gamepad = { ...pad(0, 0, 0), buttons:Array.from({ length:17 }, () => ({ value:0 })) }
  const frame = button => {
    for (const [i, b] of gamepad.buttons.entries()) b.value = Number(i === button)
    d.poll([gamepad])
    d.advance(.1, s, motion)
    navigate(rig, .1, s, motion, true)
    rig.update(1, 55, 0, s)
    return rig.camera.getWorldDirection(rig.target.clone()).y
  }
  const start = frame(), position = rig.camera.position.clone(), orbit = rig.pitch
  const old = sceneJSON(s, rig, sim, 0)
  assert.equal(JSON.parse(old).camera.lookPitch, undefined)
  const up = frame(12)
  assert.ok(up > start)
  assert.equal(frame(), up)
  assert.equal(rig.fork().lookPitch, rig.lookPitch)
  const saved = sceneJSON(s, rig, sim, 0)
  frame(13)
  assert.ok(frame(13) < start)
  assert.ok(rig.camera.position.distanceTo(position) < 1e-8)
  assert.equal(rig.pitch, orbit)
  restoreScene(saved, rig, sim)
  assert.equal(frame(), up)
  restoreScene(old, rig, sim)
  assert.equal(frame(), start)
  rig.lookBy(9)
  assert.equal(rig.lookPitch, Math.PI / 2)
  rig.frame(s)
  assert.equal(rig.lookPitch, 0)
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

test('the simulator consumes MIDI and gamepad bindings through the same scene and focused app paths', () => {
  const fired = []
  const d = new Devices(action => fired.push(action))
  const source = 'midi:1:2:cc74'
  const slider = { mode:'Absolute', amount:100 }
  const [, min, max] = controls.spray
  d.routes = { [source]: [route('+spray', slider)], 'pad:b7': [route('+spray', slider)],
    'midi:1:2:note60': [route('pause')] }
  const frame = () => d.advance(.02, defaults, new Map())
  d.midi.enqueue(1, [0xb1, 74, 127])
  d.pollMidi()
  assert.deepEqual(frame(), { spray:max })
  assert.equal(frame(), undefined)
  d.controllerInput('pad:b7', 1)
  assert.deepEqual(frame(), { spray:max })
  d.midi.enqueue(1, [0xb1, 74, 0])
  d.pollMidi()
  assert.deepEqual(frame(), { spray:min })
  assert.ok(d.state().channels.includes(source))
  assert.ok(d.apps.assign('timeline', 'midi:1:2:note60', 'play'))
  assert.ok(d.apps.hasPad('timeline'))
  d.midi.enqueue(1, [0x91, 60, 127])
  d.midi.enqueue(1, [0x81, 60, 0])
  d.pollMidi({ scope:'timeline', enabled:()=>true, handlers:{ play:()=>fired.push('timeline') } })
  d.midi.enqueue(1, [0x91, 60, 127])
  d.pollMidi()
  assert.deepEqual(fired, ['timeline','pause'])
  d.midi.disconnect()
  assert.ok(!d.state().channels.includes(source))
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
  const old = JSON.parse(stored)
  delete old.pitchLayout
  delete old.routes['pad:b12']
  delete old.routes['pad:b13']
  stored = JSON.stringify(old)
  restored.restore()
  assert.equal(restored.routes['pad:b12'][0].target, 'pitchUp')
  assert.equal(restored.routes['pad:b13'][0].target, 'pitchDown')
  restored.bind('pad:b12', [])
  restored.bind('pad:b13', [])
  restored.restore()
  assert.equal(restored.routes['pad:b12'], undefined)
  old.routes['pad:b13'] = [route('pause')]
  stored = JSON.stringify(old)
  restored.restore()
  assert.equal(restored.routes['pad:b12'], undefined)
  assert.equal(restored.routes['pad:b13'][0].target, 'pause')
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

test('controller descriptors use specific legends and fall back without claiming output support', () => {
  for (const model of models) assert.equal(identify(model.title), model)
  assert.equal(identify('Wireless Controller (Vendor: 054c Product: 0df2)').title, 'DualSense Edge')
  assert.equal(legends(identify('DualSense'), 'RT for spray, LT to reverse'), 'R2 for spray, L2 to reverse')
  assert.equal(identify('Flight stick').title, 'Gamepad')
  assert.equal(identify('Xbox Elite').hid, undefined)
})

test('every controller preset has valid editable routes and survives a save', () => {
  const programs = controllerPresets()
  const book = new PadBook()
  for (const program of programs) {
    assert(!book.saved.has(program.title), program.title)
    book.saved.set(program.title, program)
    if (program.group !== 'Camera') for (const key of ['pad:b6', 'pad:b7'])
      assert(program.routes[key].length, program.title)
  }
  assert(programs.length >= 70)
  const restored = PadBook.read(JSON.parse(JSON.stringify(book)))
  for (const p of programs) {
    const saved = restored.saved.get(p.title)
    assert.deepEqual(saved.routes, p.routes, p.title)
    assert.deepEqual(saved.sense, p.sense)
    assert.deepEqual(saved.tune, p.tune)
  }
})

test('a staged defaults reset clears controller overrides only on commit and keeps named presets', t => {
  const { open } = profileStorage(t)
  const d = open()
  const programs = controllerPresets()
  const shared = programs.find(p => p.title === 'Wildlife photographer')
  const slot = programs.find(p => p.title === 'Dam break')
  d.book.saved.set('My layout', { ...slot, title:'My layout' })
  d.apps.assign('timeline', 'key:h', 'next')
  d.setProgram(undefined, shared)
  d.setProgram(0, slot)
  const revision = d.revision
  const reset = editProfile(d.state(), { action:'reset' })
  assert.throws(() => editProfile(reset, { action:'gamepads', deadZone:99 }))
  assert.equal(d.revision, revision)
  assert.equal(open().program(0).title, slot.title)
  const changed = editProfile(reset, { action:'set', source:'key:-', target:'rise' })
  d.install(editProfile(changed, { action:'gamepads', deadZone:22 }))
  assert.equal(d.revision, revision + 1)
  const restored = open()
  assert.equal(restored.inputId('pad:b7', 0), 'pad:b7')
  assert.equal(restored.program(0).title, 'Classic')
  assert.equal(restored.program(0).tune.trigger, 100)
  assert.equal(restored.program(0).sense.triggers, 'Default')
  assert.equal(restored.program(0).zone, .22)
  assert.equal(restored.book.saved.get('My layout').routes['pad:b7'][0].target, '+flow')
  assert.equal(restored.apps.lookup('timeline', 'key:h'), 'next')
  assert.equal(restored.routes['key:-'][0].target, 'rise')
  const trigger = value => ({ ...pad(0,0,0), buttons:Array.from({length:8}, (_,i) => ({value:i === 7 ? value : 0})) })
  restored.poll([trigger(0)])
  restored.poll([trigger(1)])
  const motion = new Map()
  restored.advance(.1, defaults, motion)
  assert.deepEqual(Object.fromEntries(motion), { closer:1 })
  assert.equal(restored.offsets.size, 0)
})

test('a first controller override cuts a held shared Adjust unless another pad still owns it', t => {
  const { open } = profileStorage(t)
  const d = open(), motion = new Map()
  d.bind('pad:b0', [route('+bloom', { mode:'Adjust', amount:100, release:4000 })])
  const classic = controllerPresets().find(p => p.title === 'Classic')
  for (const second of [false, true]) {
    const pads = value => [pad(0,0,value), second ? pad(1,0,value) : null]
    d.poll(pads(0))
    d.poll(pads(1))
    assert.ok(d.advance(.1, defaults, motion)?.bloom)
    d.setProgram(0, classic)
    d.poll(pads(1)) // Must not fire the new Pause command while held.
    d.poll([null, second ? pad(1,0,1) : null])
    const patch = d.advance(.1, defaults, motion)
    if (second) assert.ok(patch?.bloom)
    else assert.equal(patch, undefined)
    d.poll([])
    assert.equal(d.advance(.1, defaults, motion), undefined)
    d.removeProgram(0)
  }
})

test('independent presets and simultaneous trigger assignments survive edits, disconnects and reload', t => {
  const { open, files, key } = profileStorage(t)
  const d = open(), motion = new Map()
  const programs = controllerPresets()
  const dam = programs.find(p => p.title === 'Dam break')
  const fast = programs.find(p => p.title === 'Low pass')
  const trigger = (port, value) => ({ ...pad(port,0,0), buttons: Array.from({length:8}, (_,i) => ({value: i === 7 ? value : 0})) })
  d.setProgram(0, dam)
  d.setProgram(1, fast)
  d.poll([trigger(0,0),trigger(1,0)])
  d.poll([trigger(0,1),trigger(1,1)])
  d.advance(.2, defaults, motion)
  assert.equal(motion.get('boost'), 1)
  assert.equal(d.offsets.get('flow'), .8)
  d.setProgram(0, fast)
  assert.notEqual(d.links('pad:b7|0')[0], d.links('pad:b7|1')[0])
  d.poll([trigger(0,1),trigger(1,1)])
  assert.equal(d.level('pad:b7|0'), 0)
  assert.equal(d.level('pad:b7|1'), 1)
  d.editProgram(1, program => { program.tune.move = 170 })
  d.bind('pad:b7', [route('rise')], undefined, 0)
  d.poll([null,trigger(1,1)])
  d.advance(.1, defaults, motion)
  assert.equal(motion.get('boost'), 1)
  const restored = open()
  assert.equal(restored.program(1).tune.move, 170)
  assert.equal(restored.program(0).tune.move, fast.tune.move)
  assert.deepEqual(restored.links('pad:b7|0'), [route('rise')])
  assert.deepEqual(restored.links('pad:b7|1'), fast.routes['pad:b7'])
  assert(!files.get(key).includes('Pad 0'))
  restored.removeProgram(0)
  assert.equal(restored.inputId('pad:b7',0), 'pad:b7')
  assert.equal(restored.inputId('pad:b7',1), 'pad:b7|1')
})

test('Learn measures physical stick and trigger travel before preset gain and curve', t => {
  const { open } = profileStorage(t)
  const programs = controllerPresets()
  for (const port of [undefined, 0]) {
    const d = open()
    for (const title of ['Wildlife photographer', 'Cinematic flight', 'Low pass']) {
      const program = programs.find(p => p.title === title)
      d.setProgram(port, program)
      const learned = []
      d.clear() // InputDispatcher.learn starts each session with fresh neutral detection.
      d.learnPort = port
      d.learn = id => learned.push(id)
      const sample = (left = 0, right = 0, rt = 0) => d.poll([{
        ...pad(0,0,0), axes:[left,0,right,0],
        buttons:Array.from({length:8}, (_,i) => ({value:i === 7 ? rt : 0})),
      }])
      sample(1) // A held input still needs to return to neutral.
      sample()
      sample(.5)
      assert.deepEqual(learned, [])
      sample(1)
      sample(0,1)
      sample(0,0,1)
      assert.deepEqual(learned, ['pad:a0+', 'pad:a2+', 'pad:b7'].map(id => d.inputId(id, port)))
      d.learn = undefined
      sample(0,1)
      assert.equal(d.level(d.inputId('pad:a2+', port)), program.tune.look / 100)
    }
  }
})

test('Learn can listen to one unconfigured raw controller while another is playing', t => {
  const d = profileStorage(t).open(), learned = []
  d.learn = id => learned.push(id)
  d.learnPort = 1
  d.poll([pad(0,0,0),pad(1,0,0,'')])
  d.poll([pad(0,1,1),pad(1,0,0,'')])
  assert.deepEqual(learned,[])
  d.poll([pad(0,1,1),pad(1,0,.7,'')])
  assert.deepEqual(learned,['raw:b0'])
})

test('motor capabilities and independent vibration gains select only the available outputs', t => {
  const d = profileStorage(t).open(), calls = []
  const pads = ['dual-rumble','trigger-rumble','pulse','none'].map((type,index) => {
    const p = pad(index,0,0)
    if (type === 'pulse') p.hapticActuators = [{pulse: power => calls.push([type,power]) && Promise.resolve()}]
    else if (type !== 'none') p.vibrationActuator = { effects:[type], async playEffect(mode,o) {
      calls.push([mode,o.strongMagnitude,o.rightTrigger])
    }, async reset() { calls.push(['stop',index]) } }
    return p
  })
  d.poll(pads)
  for (const port of [0,1,2]) d.editProgram(port, p => { p.sense.vibration = 20 + port * 20 })
  const frame = { left:0, right:0, strong:0, weak:0, haptic:.5 }
  d.ports.play(frame,100,d.book,d.sense,false)
  assert.deepEqual(calls,[['dual-rumble',.1,undefined],['trigger-rumble',.2,.2*.55],['pulse',.3]])
  calls.length = 0
  d.ports.hidPort = 0
  d.ports.play(frame,200,d.book,d.sense,true)
  assert.deepEqual(calls.map(row => row[0]),['trigger-rumble','pulse'])
  d.poll([pads[0],null,pads[2],pads[3]])
  assert.deepEqual(calls.at(-1),['stop',1])
})

test('Haptics starts with editable 48 dB/oct cuts and a limiter, then remembers even an empty chain', t => {
  profileStorage(t)
  const mix = new HapticMix(), stale = new HapticMix()
  assert(!mix.hasSends)
  assert.deepEqual(mix.chain,['EQ','Limiter'])
  assert.equal(mix.settings.audioLimiterBypass,0)
  const cuts = eqPoints('audio',mix.settings,0).filter(p => p.active)
  assert.deepEqual(cuts.map(p => [p.type,p.hz,p.passes]),[['highpass',45,4],['lowpass',180,4]])
  const master = defaults.audioEqAHz
  mix.setSend('Falls',-4)
  mix.setLevel(-6)
  mix.setMuted(true)
  mix.setChain([])
  mix.tune({audioEqAHz:90,audioEqBType:9999,audioLevel:1})
  stale.setLevel(3)
  assert.equal(stale.persistent,false)
  const copy = new HapticMix()
  assert.deepEqual(copy.chain,[])
  assert.equal(copy.level,-6)
  assert.equal(copy.send('Falls'),-4)
  assert(copy.muted)
  assert.equal(copy.settings.audioEqAHz,90)
  assert(!('audioLevel' in copy.settings))
  assert.equal(defaults.audioEqAHz,master)
  copy.restore()
  assert.deepEqual(copy.chain,['EQ','Limiter'])
  assert.equal(copy.send('Falls'),-4)
  assert.equal(copy.settings.audioEqAHz,45)
})

function musicHost({ title, tip, touch, move } = {}){
  const command='@play', dial='@level'
  const defaults={'key:j':[route(command)], 'pad:b0':[route(command)]}
  const [classic]=controllerPresets()
  const preset={...classic,routes:{'pad:b0':[route(command)]},zone:.23,title:title??classic.title,tip:tip??classic.tip,
    sense:{...classic.sense,touch:touch??classic.sense.touch},tune:{...classic.tune,move:move??classic.tune.move}}
  let level=30, fired=0, held=0
  const devices=new Devices({namespace:'sequencer',commands:{[command]:'Play'},
    dials:{[dial]:{title:'Level',min:0,max:127,step:1,unit:''}},defaults,presets:[preset],
    read:()=>level,invoke:()=>{fired++},apply(changes,offsets){
      level=changes.get(dial)??level
      held=offsets.get(dial)??0
    }})
  const tick=()=>{devices.pollMidi(); devices.advanceHost(.02)}
  return {devices, tick, level:()=>level, count:()=>fired, held:()=>held}
}

test('a scripted layout reset keeps the recorded automation and the first preset of its host', () => {
  const record = take => {
    take.record()
    take.perform(new Map([['flow', .5]]), new Map(), .5)
    take.stop()
    assert.ok(take.duration > 0)
  }
  const d = new Devices(() => {})
  record(d.take)
  d.editBindings([{ action:'reset' }])
  assert.ok(d.take.duration > 0)
  d.reset()
  assert.equal(d.take.duration, 0, 'the editor asks before its reset')
  const { devices } = musicHost({ title:'Two hands', tip:'A plays', touch:'Off', move:180 })
  const seen = () => { const { title, tip, tune, sense, zone } = devices.program(); return [title, tip, tune.move, sense.touch, zone] }
  const first = ['Two hands', 'A plays', 180, 'Off', .23]
  assert.deepEqual(seen(), first)
  record(devices.take)
  devices.book.base.tune.move = 40
  devices.sense.touch = 'Camera'
  devices.editBindings([{ action:'reset' }])
  assert.deepEqual(seen(), first)
  assert.ok(devices.take.duration > 0)
  devices.editBindings([{ action:'reset' }, { action:'gamepads', deadZone:30 }])
  assert.deepEqual(seen(), first.with(4, .3))
  devices.reset()
  assert.deepEqual(seen(), first)
  assert.equal(devices.take.duration, 0)
})

test('a scripted reset gives every input its own copy of the routes of the host', () => {
  const dial = '@level', link = route('+' + dial, { mode:'Absolute', amount:100 })
  let level = 30
  const defaults = { 'midi:1:1:cc1':[link], 'midi:1:1:cc2':[link] }
  const devices = new Devices({ namespace:'sequencer', commands:{}, dials:{ [dial]:{ title:'Level', min:0, max:127, step:1, unit:'' } },
    defaults, presets:[{ ...controllerPresets()[0], routes:{ 'pad:b0':[link] } }], read:() => level, invoke() {}, apply(changes) { level = changes.get(dial) ?? level } })
  const send = cc => { devices.midi.enqueue(1, [0xb0, cc, 127]); devices.pollMidi(); devices.advanceHost(.02) }
  const move = () => { level = 30; send(1); const first = level; level = 30; send(2); return [first, level] }
  assert.deepEqual(move(), [127, 127])
  devices.midi.disconnect()
  devices.editBindings([{ action:'reset' }])
  assert.deepEqual(devices.routes, defaults, 'the host keeps its own layout')
  assert.notEqual(devices.routes['midi:1:1:cc1'][0], link)
  assert.deepEqual(move(), [127, 127])
})

test('a public controller host uses one atomic, revision-guarded catalog', () => {
  const {devices:d}=musicHost()
  const snapshot=d.describe()
  assert.equal(snapshot.deadZone,.23)
  snapshot.routes['key:j'][0].amount=1
  assert.equal(d.routes['key:j'][0].amount,55)
  for(const source of ['midi:0:1:cc0','midi:1:17:cc1','midi:1:1:cc128','midi:1:1:note01','midi:1:2:start','midi:1:3:sysex']){
    assert.throws(()=>d.editBindings([{action:'set',source,target:'@play'}]))
  }
  const edit={action:'set',source:'midi:1:3:note36',target:'@play'}
  assert.throws(()=>d.editBindings([edit,{...edit,target:'pause'}]))
  assert.deepEqual(d.describe().revision,snapshot.revision)
  assert.equal(d.routes[edit.source],undefined)
  d.editBindings([edit])
  assert.throws(()=>d.editBindings([edit],snapshot.revision),/revision/)
  assert.ok(d.describe().bindingSchema.modes.includes('Absolute'))
  assert.throws(()=>d.setProgram(1,controllerPresets()[0]))
})

test('a held MIDI input cannot cross between the scene and Timeline, even without gamepad polling', () => {
  for (const pads of [true, false]) {
    const d = new Devices(() => {})
    const source = 'midi:1:2:note60'
    d.routes = { [source]: [route('forward')], 'midi:1:2:note61': [route('rise')] }
    assert.ok(d.apps.assign('timeline', source, 'next'))
    const actions = []
    const timeline = { scope: 'timeline', enabled: () => true, handlers: { next: () => actions.push('next') } }
    const motion = new Map()
    function frame(focus, velocity) {
      if (velocity !== undefined) d.midi.enqueue(1, [0x91, 60, velocity])
      if (pads) d.poll([], focus)
      d.pollMidi(focus)
      d.advance(.02, defaults, motion)
      return motion.get('forward') ?? 0
    }
    d.midi.enqueue(1, [0x91, 61, 127])
    assert.equal(frame(undefined, 127), 1)
    assert.equal(frame(timeline, 0), 0)
    assert.equal(frame(), 0)
    assert.deepEqual(actions, [])
    assert.equal(frame(timeline, 127), 0)
    assert.equal(frame(undefined, 117), 0, 'still down when focus left Timeline')
    assert.equal(frame(undefined, 0), 0)
    assert.equal(frame(undefined, 127), 1)
    assert.equal(frame(timeline, 115), 0)
    assert.equal(frame(timeline, 0), 0)
    assert.deepEqual(actions, ['next'])
    assert.equal(motion.get('rise'), 1, 'unrelated input stays held')
    assert.equal(frame(undefined, 127), 1)
    assert.equal(frame(timeline), 0, 'focus alone retires the old route')
    d.midi.disconnect()
    frame()
    assert.equal(motion.size, 0)
  }
})

test('both forms of Note Off release only the matching poly pressure and rearm its command', () => {
  for (const off of [[0x81, 60, 100], [0x91, 60, 0]]) {
    const actions = []
    const d = new Devices(action => actions.push(action))
    const source = 'midi:1:2:poly60'
    d.routes = { [source]: [route('rise'), route('pause')] }
    d.midi.enqueue(1, [0x91, 60, 127])
    d.midi.enqueue(1, [0xa1, 60, 127])
    d.midi.enqueue(1, [0xa1, 61, 127])
    d.midi.enqueue(1, [0xa0, 60, 127])
    d.midi.enqueue(2, [0xa1, 60, 127])
    d.pollMidi()
    const motion = new Map()
    d.advance(.02, defaults, motion)
    assert.equal(motion.get('rise'), 1)
    d.midi.enqueue(1, off)
    d.pollMidi()
    d.advance(.02, defaults, motion)
    assert.equal(motion.size, 0)
    assert.deepEqual([...d.levels.keys()], ['midi:1:2:poly61', 'midi:1:1:poly60', 'midi:2:2:poly60'])
    d.midi.enqueue(1, [0xa1, 60, 127])
    d.pollMidi()
    assert.deepEqual(actions, ['pause', 'pause'])
  }
})

test('an absolute fader at zero writes once and rearms on movement or disconnect', () => {
  const d = new Devices(() => {})
  const source = 'midi:1:2:cc74'
  d.routes = { [source]: [route('+spray', { mode: 'Absolute', amount: 100 })] }
  const [, min, max] = controls.spray
  const frame = value => {
    d.midi.enqueue(1, [0xb1, 74, value])
    d.pollMidi()
    return d.advance(.02, defaults, new Map())
  }
  assert.deepEqual(frame(0), { spray: min })
  assert.equal(frame(0), undefined, 'a mouse edit can stand')
  assert.equal(d.busy, false)
  assert.deepEqual(frame(127), { spray: max })
  assert.equal(frame(127), undefined)
  assert.deepEqual(frame(0), { spray: min })
  d.midi.disconnect()
  assert.deepEqual(frame(0), { spray: min })
  d.clear()
  assert.deepEqual(frame(0), { spray: min })
})

test('a pressure release follows its own absolute route, without writing to untouched keys', () => {
  const { devices: d, tick, level } = musicHost()
  d.editBindings([{ action: 'set', source: 'midi:1:1:poly60', target: '+@level', mode: 'Absolute', amount: 100 }])
  const send = (status, value) => {
    d.midi.enqueue(1, [status, 60, value])
    tick()
    return level()
  }
  assert.equal(send(0x80, 0), 30)
  assert.equal(send(0xa0, 80), 80)
  assert.equal(send(0x80, 0), 0)
})

test('MIDI channel voice, transport, velocity-zero release and malformed packets', () => {
  const decode=(...bytes)=>midiSamples(3,bytes).map(s=>[s.source,s.level])
  assert.deepEqual(decode(0x9f,60,127),[['midi:3:16:note60',1]])
  assert.deepEqual(decode(0x9f,60,0),decode(0x8f,60,30))
  assert.deepEqual(decode(0xa1,10,80),[['midi:3:2:poly10',80/127]])
  assert.deepEqual(decode(0xd5,90),[['midi:3:6:pressure',90/127]])
  assert.deepEqual(decode(0xc1,15),[['midi:3:2:program15',1],['midi:3:2:program15',0]])
  assert.deepEqual(decode(0xe0,0,0).at(-1),['midi:3:1:bend-',1])
  assert.deepEqual(decode(0xe0,127,127).at(-1),['midi:3:1:bend+',1])
  assert.deepEqual(decode(0xe0,0,64).map(s=>s[1]),[0,0])
  for(const [byte,name] of [[250,'start'],[251,'continue'],[252,'stop']])
    assert.deepEqual(decode(byte),[[`midi:3:1:${name}`,1],[`midi:3:1:${name}`,0]])
  for(const bytes of [[],[0xf8],[0xf0,4,0xf7],[0x90,128,4],[0x90,-1,1],[0xb0,64],[0x90,6,NaN]])
    assert.deepEqual(decode(...bytes),[])
})

test('notes, pads and keys share commands, Learn and Test without stuck input', () => {
  const {devices:d,tick,count}=musicHost()
  d.editBindings([{action:'set',source:'midi:1:1:note60',target:'@play'}])
  const note=v=>{d.midi.enqueue(1,[0x90,60,v]);tick()}
  let learned=''
  d.learn=id=>{learned=id}
  note(127)
  assert.equal(learned,'midi:1:1:note60')
  d.learn=undefined
  d.test(true); note(127); note(0); d.test(false)
  assert.equal(count(),0)
  note(120); note(127); note(0); note(100)
  d.controllerInput('pad:b0',1)
  d.press({key:'j'})
  assert.equal(count(),4)
  d.midi.enqueue(1,[0xb0,123,0])
  tick()
  assert.equal(d.level(learned),0)
  assert.equal(d.level('pad:b0'),1)
})

test('MIDI and gamepad share absolute, reverse and hold math, disconnect releases only the lost port', () => {
  const {devices:d,level,held,tick}=musicHost()
  const bind=(source,target,mode)=>({action:'set',source,target,mode,amount:100})
  d.editBindings([bind('midi:1:4:cc74','+@level','Absolute'),bind('pad:b7','+@level','Absolute'),
    bind('midi:2:4:cc74','-@level','Absolute'),bind('midi:3:4:cc74','-@level','Hold')])
  d.midi.enqueue(1,[0xb3,74,63]);tick()
  assert.equal(level(),63)
  d.controllerInput('pad:b7',63/127);tick()
  assert.equal(level(),63)
  d.midi.enqueue(2,[0xb3,74,0]);tick()
  assert.equal(level(),127)
  d.midi.enqueue(3,[0xb3,74,127]);tick()
  assert.equal(held(),-1)
  d.midi.disconnect();tick()
  assert.equal(held(),0)
  assert.equal(level(),127)
  assert.ok(d.level('pad:b7')>0)
  d.controllerInput('pad:b7',0);tick()
  assert.equal(level(),0)
})

test('MIDI cancellation ignores late access and rejection, and never changes gamepad settings', async () => {
  const {devices:d}=musicHost()
  let resolve
  const pending=d.midi.connect(()=>new Promise(r=>{resolve=r}))
  d.midi.disconnect()
  resolve(new EventTarget())
  await pending
  assert.equal(d.midi.connected,false)
  await d.midi.connect(async()=>{throw Error('denied')})
  assert.match(d.midi.status,/unavailable/)
  assert.equal(d.enabled,true)
  assert.equal(d.deadZone,.23)
})
