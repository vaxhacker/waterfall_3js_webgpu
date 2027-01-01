import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { feedbackKeys } from './packages/waterfall-core/src/sim/controller-feedback'
    export { assignable, editMapping, modulate } from './packages/waterfall-core/src/sim/modulation'
    export { mixFeedback } from './packages/waterfall-core/src/controls/controllers/outputs'
    export { tuning } from './packages/waterfall-core/src/controls/controllers/profiles'
    export { presetPatch, restorePatch, validateSettings } from './packages/waterfall-core/src/sim/config'
    export { SenseController, TriggerActions } from './packages/waterfall-core/src/controls/sense-controller'
    export { SenseFeedback, dominantColor, triggerFeel } from './packages/waterfall-core/src/controls/sense-feedback'
    export { sensePreferences } from './packages/waterfall-core/src/controls/sense-types'
    export { Devices } from './packages/waterfall-core/src/controls/devices'
    export { choosePlayback } from './packages/waterfall-core/src/sim/audio-output'
    export { Sidechain } from './packages/waterfall-core/src/sim/sidechain'
    export { CameraRig } from './packages/waterfall-core/src/sim/camera'
    export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
    export { defaults, presets, preset } from './packages/waterfall-core/src/sim/settings'` },
  bundle:true, write:false, platform:'node', format:'esm', target:'es2022',
  loader:{ '.bin':'empty', '.wgsl':'empty', '.webp':'empty' },
})
const { feedbackKeys, assignable, editMapping, modulate, mixFeedback, tuning, presetPatch, restorePatch,
  validateSettings, SenseController, TriggerActions, SenseFeedback, dominantColor, triggerFeel, sensePreferences,
  Devices, choosePlayback, Sidechain, CameraRig, Simulation, defaults, presets, preset } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const idle = { pitch:0, yaw:0, roll:0, bank:0, left:0, right:0 }

function setup() {
  const camera = new CameraRig(), sim = new Simulation(), chain = new Sidechain()
  const settings = { ...defaults, path:'Manual', lightning:0, flow:10, current:0, freeze:0, intro:0, breath:0 }
  camera.update(1, 55, 0, settings)
  const actions = [], lab = { camera, sim, chain, settings, glance:settings, cameraReady:true, switching:false,
    audio:{ readTick:() => 0 }, keys:new Map(), tool:'Orbit', invalidate() {}, releasePath() {}, onPlay() {},
    photoControls:'frame', beginPhoto() { actions.push('hold') }, endPhoto() { actions.push('release') },
    snapshot(clipboard, controls) { actions.push([clipboard, controls]) }, onNotice(message) { actions.push(message) } }
  const d = new Devices(assert.fail), sense = new SenseController(), outputs = []
  const pad = { connected:true, input:idle, setStrength(value) { this.strength = value }, output(value) { outputs.push(value) }, update(suspended) { this.paused = suspended } }
  d.triggers = pad
  const frame = (values, now = 0) => {
    pad.input = { ...idle, ...values }
    sense.advance(lab, d, .05, now, false, tool => { lab.tool = tool; actions.push(tool) })
    return sense.offsets(d)
  }
  return { lab, actions, d, sense, frame, pad, outputs }
}

test('the shutter holds and cancels, saves once through Quick PNG, and releases on disconnect', () => {
  const { lab, actions, d, frame, pad } = setup()
  d.sense.triggers = 'Photo'
  for (const right of [1, 0, .4, .5, 0, .95, 1, .92, .6, 0, .7]) frame({ right })
  assert.deepEqual(actions, ['hold', 'release', 'hold', 'release', [false,'frame'], 'hold'])
  pad.connected = false
  frame({})
  assert.equal(actions.at(-1), 'release')
  pad.connected = true
  lab.beginPhoto = () => 'Capture busy'
  frame({})
  frame({ right:1 })
  frame({ right:1 })
  assert.equal(actions.at(-1), 'Capture busy')
  assert.equal(actions.filter(value => Array.isArray(value)).length, 1)
})

test('a twist or stick bump on the shutter frame cannot reframe the held shot', () => {
  const { lab, d, frame } = setup()
  d.sense.triggers = 'Photo'
  d.sense.motion = true
  frame({})
  frame({ right:.5 })
  lab.keys.set('forward', 1)
  frame({ right:.95, pitch:25, yaw:12 })
  assert.equal(lab.keys.size, 0)
  assert.equal(lab.camera.lookPitch, 0)
  assert.equal(lab.camera.lookYaw, 0)
})

test('through the detent changes tools once per pull and speed scales only current movement', () => {
  const { lab, actions, d, frame } = setup()
  d.sense.triggers = 'Tools'
  frame({})
  for (const right of [.2,.54,.55,.92,.5,.7,0]) frame({ right })
  frame({ left:.8 })
  assert.deepEqual(actions, ['Pour', 'Orbit'])
  d.sense.triggers = 'Speed'
  frame({})
  lab.keys.set('forward', 1)
  frame({ left:.8 })
  assert.equal(lab.keys.get('forward'), .22)
  frame({ right:.9 })
  assert.equal(lab.keys.get('boost'), 1)
  assert.equal(new TriggerActions().apply(lab,'Photo',{ ...idle,right:1 },assert.fail), undefined)
})

test('a specialized R2 no longer zooms and leaves other pads alone', () => {
  const { d } = setup()
  d.sense.triggers = 'Pour'
  const pad = { index:0, id:'DualSense', connected:true, mapping:'standard', axes:[],
    buttons:Array.from({length:16}, () => ({ value:0, pressed:false })) }
  d.poll([pad])
  pad.buttons[7].value = 1
  d.poll([pad])
  assert.equal(d.level('pad:b7'), 0)
  const other = { ...pad, index:1, id:'Wireless Controller (Vendor: 054c Product: 09cc)', buttons:pad.buttons.map(() => ({ value:0 })) }
  d.poll([pad, other])
  other.buttons[7].value = .7
  d.poll([pad, other])
  assert.equal(d.level('pad:b7'), .7)
})

test('special triggers guard numbered routes until release even if motion reports stop', () => {
  const { d, pad:hid } = setup()
  d.sense.triggers = 'Photo'
  const pad = { index:0, id:'DualSense', connected:true, mapping:'', axes:[0,0,0,-1,-1,0],
    buttons:Array.from({length:16}, () => ({value:0})) }
  d.poll([pad])
  pad.buttons[7].value = 1
  pad.axes[4] = 1
  d.poll([pad])
  assert.equal(d.level('raw:b7'), 0)
  assert.equal(d.level('raw:a4+'), 0)
  hid.input = undefined
  d.poll([pad])
  assert.equal(d.level('raw:b7'), 0)
  assert.equal(d.level('raw:a4+'), 0)
  pad.buttons[7].value = 0
  pad.axes[4] = 0
  d.poll([pad])
  pad.buttons[7].value = 1
  pad.axes[4] = 1
  d.poll([pad])
  assert.equal(d.level('raw:b7'), 1)
  assert.equal(d.level('raw:a4+'), 1)
})

test('detents, water, pressure and the off switch are independent of flight controls', () => {
  const s = sensePreferences()
  assert.deepEqual(triggerFeel(s, idle, false, -1, 0, 1), { left:6, right:5 })
  s.triggers = 'Photo'
  assert.equal(triggerFeel(s, idle, false, 0, 0, 0).rightStop, 4)
  s.triggers = 'Tools'
  assert.deepEqual(triggerFeel(s, idle, false, 0, 0, 0), { left:4, right:4, leftStop:5, rightStop:5 })
  s.triggers = 'Speed'
  assert.equal(triggerFeel(s, idle, false, 0, 0, 0).leftStop, 7)
  s.triggers = 'Pour'
  assert.equal(triggerFeel(s, {right:1}, false, 0, 0, 0).right, 7)
  assert.equal(triggerFeel(s, {right:1}, true, 0, 0, 0).right, 4)
  s.resistance = 0
  assert.deepEqual(triggerFeel(s, {right:1}, false, 1, 2, 2), { left:0, right:0 })
})

test('the light follows real pixels, load transitions, lightning and recording in order', () => {
  const { lab, d } = setup(), feedback = new SenseFeedback()
  const show = (time, rec = false) => feedback.frame(lab, time, d.sense, idle, 0, rec).light
  const pixels = Uint8Array.of(0,124,198,255, 1,125,197,255, 250,0,0,255)
  show(0)
  lab.onColors(pixels)
  assert.deepEqual(dominantColor(pixels), [16,112,208])
  assert.deepEqual(show(50), [16,112,208])
  lab.switching = true
  assert.deepEqual(show(60), [255,117,8])
  lab.switching = false
  assert.deepEqual(show(70), [14,202,75])
  lab.glance.lightning = 100
  assert.deepEqual(show(700), [240,242,255])
  assert.deepEqual(show(740,true), [236,14,12])
  lab.camera.reducedMotion = true
  assert.deepEqual(show(800), [16,112,208])
  d.sense.lights = false
  assert.equal(show(900), undefined)
  assert.equal(lab.onColors, undefined)
})

test('water feedback uses stone contacts, the audio clock, flight position, current and the dive boundary', () => {
  const { lab, d } = setup(), feedback = new SenseFeedback()
  d.sense.vibration = 100
  d.sense.beat = true
  const read = now => feedback.frame(lab, now, d.sense, idle, 0, false)
  read(0)
  lab.chain.syncWater(lab.sim, lab.settings)
  assert.equal(lab.sim.waterInput, lab.chain)
  lab.sim.waterInput.impact(lab.settings, 'senseStone', .72, 0, 0)
  assert.equal(read(10).strong, .72)
  assert.equal(read(50).strong, 0)
  lab.audio.readTick = () => 4
  assert.equal(read(100).strong, .55)
  assert.equal(read(150).strong, 0)
  lab.camera.camera.position.set(-.72,6.4,-3.14)
  assert.ok(read(200).weak > 0)
  lab.camera.camera.position.set(0,.1,4)
  lab.camera.camera.rotation.set(0,0,0)
  lab.camera.camera.updateMatrixWorld()
  lab.settings.current = 4
  assert.ok(read(250).right > 4)
  Object.assign(lab.camera.dive, { active:true, surface:0 })
  assert.ok(read(300).left > 4)
  lab.sim.paused = true
  assert.equal(read(350).weak, undefined)
  feedback.reset(lab)
  lab.chain.syncWater(lab.sim, lab.settings)
  assert.equal(lab.sim.waterInput, undefined)
})

test('controller motion, effects and feedback follow the loaded settings independently of scene identity', () => {
  const index = presets.findIndex(card => card.name === 'Through the Spokes')
  assert.ok(index >= 0)
  const settings = preset(index)
  const take = (index, settings) => {
    const { lab, d, frame, outputs } = setup()
    Object.assign(lab, { index, settings, glance:settings })
    Object.assign(d.sense, { motion:true, touch:'Effects', beat:true })
    lab.camera.frame(settings)
    frame({}, 0)
    lab.chain.syncWater(lab.sim, settings)
    lab.sim.waterInput.impact(settings, 'senseStone', .72, 0, 0)
    const offsets = frame({ pitch:7, yaw:-3, touch:{ id:0, x:.7, y:.1 } }, 50)
    assert.ok(outputs.at(-1).strong > 0 && offsets.size && lab.camera.lookPitch > 0)
    return [outputs, [...offsets], lab.camera.lookPitch, lab.camera.lookYaw]
  }
  assert.deepEqual(take(index, settings), take(-1, structuredClone(settings)))
})

test('automation overlays real controls, stops on Test and replays without hardware', () => {
  const { d, frame, sense, lab, pad } = setup()
  d.sense.touch = 'Effects'
  d.effects.record()
  assert.equal(frame({ touch:{id:0,x:1,y:0} }).get('audioTapeALevel'), .12)
  d.effects.stop()
  pad.connected = false
  assert.equal(frame({}).size, 0)
  d.effects.play()
  assert.equal(frame({}).get('audioToneMasterHigh'), .54)
  assert.equal(frame({}).size, 0)
  d.testing = true
  d.effects.record()
  frame({})
  assert.equal(d.effects.recording, false)
  assert.equal(sense.offsets(d).size, 0)
  assert.equal(lab.onColors, undefined)
})

test('controller preferences round-trip independently of access and validate bad fields', t => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let value
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    setItem(_key, v) { value = v }, getItem() { return value },
  } })
  t.after(() => old ? Object.defineProperty(globalThis, 'localStorage', old) : Reflect.deleteProperty(globalThis, 'localStorage'))
  const first = new Devices(assert.fail)
  first.sense = { ...first.sense, lights:false, resistance:0, touch:'Effects', triggers:'Speed', gyroEffect:'Reverb', bank:true }
  first.save()
  const next = new Devices(assert.fail)
  next.restore()
  assert.deepEqual(next.sense, first.sense)
  assert.equal(next.triggers.connected, false)
  assert.equal(next.triggers.strength, 0)
  assert.deepEqual(sensePreferences({ sensitivity:Infinity, motion:'on', triggers:'other', resistance:-1 }), sensePreferences())
  next.reset()
  assert.deepEqual(next.sense, sensePreferences())
})

test('optional speaker output uses the current audio context and never asks for a microphone', async t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const devices = { getUserMedia:assert.fail, selectAudioOutput:async () => ({deviceId:'pad',label:'Wireless Controller'}) }
  Object.defineProperty(globalThis, 'navigator', { configurable:true, value:{mediaDevices:devices} })
  t.after(() => prior ? Object.defineProperty(globalThis,'navigator',prior) : Reflect.deleteProperty(globalThis,'navigator'))
  const ids = [], ctx = { state:'running', async setSinkId(id) { ids.push(id) } }
  assert.match(await choosePlayback(undefined,false), /Turn on/)
  assert.match(await choosePlayback(ctx,false), /Wireless Controller/)
  assert.match(await choosePlayback(ctx,true), /default/)
  delete devices.selectAudioOutput
  devices.enumerateDevices = async () => [{deviceId:'input',kind:'audioinput',label:'DualSense'},
    {deviceId:'usb',kind:'audiooutput',label:'DualSense'}]
  await choosePlayback(ctx,false)
  devices.selectAudioOutput = async () => { throw {name:'NotAllowedError'} }
  assert.match(await choosePlayback(ctx,false), /cancelled/)
  assert.deepEqual(ids, ['pad','','usb'])
})

test('speaker fallback requires one unambiguous controller and never probes a microphone', async t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const calls = []
  const devices = {
    async getUserMedia() { calls.push('microphone') },
    async enumerateDevices() { calls.push('enumerate'); return available },
  }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: devices } })
  t.after(() => prior ? Object.defineProperty(globalThis, 'navigator', prior) : Reflect.deleteProperty(globalThis, 'navigator'))
  const ctx = { state: 'running', async setSinkId(id) { calls.push(['switch', id]) } }
  const speaker = deviceId => ({ kind: 'audiooutput', label: 'DualSense', deviceId })
  const available = [
    ...['default', 'communications', ''].map(speaker),
    { ...speaker('input'), kind: 'audioinput' },
    { ...speaker('desk'), label: 'Desktop speakers' },
  ]
  await choosePlayback({ ...ctx, state: 'closed' }, false)
  await choosePlayback({ state: 'running' }, false)
  assert.deepEqual(calls, [])
  await choosePlayback(ctx, false)
  available.push(speaker('one'), speaker('two'))
  await choosePlayback(ctx, false)
  assert.deepEqual(calls.splice(0), ['enumerate', 'enumerate'])
  available.pop()
  await choosePlayback(ctx, false)
  await choosePlayback(ctx, true)
  assert.deepEqual(calls, ['enumerate', ['switch', 'one'], ['switch', '']])
})

test('controller dials mix SC and each oscillator on the real feedback path without audio', () => {
  for (const [i, name] of [...'ABCD'].entries()) {
    const { lab, d, frame, outputs } = setup()
    d.sense.vibration = 50
    const key = 'padRumble'
    const base = { ...lab.settings, padRumble: 10, ['depth' + name]: 20, ['phase' + name]: 0,
      ['shape' + name]: 'Square', ['envelope' + name]: false }
    const lfo = { ...base, ...editMapping(base, { key, bit: 1 << i, amount: 1 }) }
    const wired = { ...lfo, ...editMapping(lfo, { key, bit: 16, amount: .6, lane: 12 }) }
    assert.equal(wired.routes[key], 16 | (1 << i))
    const sample = hit => modulate(wired, 0, { value: 0, lane: id => id === 12 ? hit : 0 })
    lab.glance = sample(0)
    frame({}, 0)
    assert.equal(outputs.at(-1).strong, .15, name)
    lab.glance = sample(.5)
    frame({}, 50)
    assert.equal(outputs.at(-1).strong, .3, name)
    assert.equal(wired.padRumble, 10)
  }
})

test('a fresh Sens0R impact can drive Rumble with sound and automatic impacts off', () => {
  const { lab, d, frame, outputs } = setup()
  const { sim, chain } = lab
  const base = { ...lab.settings, flow: 0, sceneDepth: 100, sceneDecay: 100, sceneCooldown: 100 }
  const scene = { ...base, ...editMapping(base, { key: 'padRumble', bit: 16, amount: .8, lane: 12 }) }
  d.book.base.tune.impact = 0
  const read = now => {
    sim.tick(scene)
    lab.glance = modulate(scene, sim.signalTime, chain)
    frame({}, now)
    return outputs.at(-1).strong
  }
  chain.syncWater(sim, scene)
  assert.equal(read(0), 0)
  chain.impact(scene, 'senseSplash', 1, 0, 0)
  assert.ok(read(50) > 0)
  for (let i = 0; i < 75; i++) sim.tick(scene)
  assert.equal(read(700), 0)
})

test('controller feedback preserves the scene, actuator and speaker boundaries at each port', () => {
  const { lab, d, frame, outputs } = setup()
  const calls = []
  const motor = { effects: ['dual-rumble'], async playEffect(_, data) { calls.push(data) } }
  const controller = { connected: true, buttons: [], axes: [], mapping: 'standard' }
  d.poll([{ ...controller, index: 0, id: 'Xbox', vibrationActuator: motor },
    { ...controller, index: 1, id: 'DualSense Wireless Controller' }])
  d.ports.hidPort = 1
  d.sense.vibration = 50
  d.editProgram(0, p => { p.sense.vibration = 25 })
  Object.assign(lab.glance, { padRumble: 80, padFine: 40, padLeftForce: 0, padRightForce: 50,
    padHue: 120, padLight: 50, padCue: 95 })
  frame({}, 0)
  const output = outputs.at(-1)
  assert.deepEqual([output.strong, output.weak, output.cue], [.4, .2, 0])
  assert.deepEqual([output.left, output.right], [0, 2])
  assert.deepEqual(output.light, [0, 128, 0])
  assert.deepEqual([calls[0].strongMagnitude, calls[0].weakMagnitude], [.2, .1])
  d.sense.vibration = 0
  d.sense.resistance = 0
  d.sense.lights = false
  frame({}, 60)
  const off = outputs.at(-1)
  assert.deepEqual([off.left, off.right, off.strong, off.weak, off.light], [0, 0, undefined, undefined, undefined])
  lab.sim.paused = true
  frame({}, 120)
  assert.equal(calls.length, 2)
})

test('the mixer and direct motors share the larger intensity, never the cue destination', () => {
  const input = { left: 0, right: 0, strong: 0, weak: 0, haptic: .8, rumble: .6, fine: .4, cue: .9 }
  const local = sensePreferences({ vibration: 50 }), tune = tuning({ speaker: 20 })
  const motors = mixFeedback(input, local, tune)
  assert.deepEqual([motors.strong, motors.weak, motors.haptic, motors.cue], [.4, .2, .4, 0])
  const cues = mixFeedback(input, local, tune, 'speaker')
  assert.deepEqual([cues.strong, cues.weak, cues.haptic, cues.cue], [0, 0, 0, .18])
  assert.equal(mixFeedback(input, local, tuning({ speaker: 0 }), 'speaker').cue, undefined)
})

test('controller dials and their SC routes travel in a scene while old patches stay unchanged', () => {
  assert.equal(feedbackKeys.length, 7)
  const old = presetPatch(0, preset(0))
  for (const key of feedbackKeys) {
    assert(assignable(key), key)
    assert(!Object.hasOwn(old, key), key)
  }
  const base = validateSettings(restorePatch(0, old, () => Error('bad scene')))
  assert.deepEqual(feedbackKeys.map(k => base[k]), [0, 0, 100, 100, 0, 100, 0])
  const key = 'padFine'
  const edited = { ...base, padFine: 35, ...editMapping(base, { key, bit: 16, amount: .75, lane: 6 }) }
  const saved = JSON.parse(JSON.stringify(presetPatch(0, edited)))
  const next = validateSettings(restorePatch(0, saved, () => Error('bad scene')))
  assert.deepEqual([next.padFine, next.routes[key], next.chainLanes[key], next.routeAmounts[key][16]], [35, 16, 6, .75])
})
