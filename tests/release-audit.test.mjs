import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

// Write the old compact forms directly. Running them through today's writer
// first would strip the retired controls before the reader sees them.
function oldLink(type, value) {
  return `#${type}=1.${deflateSync(JSON.stringify(value)).toString('base64url')}`
}

test('1.1 desktop edits migrate through files, links, A/B slots and tour patches', async () => {
  const name = 'Somebody Left the Maze On'
  const current = 'Somebody Left the Lights On'
  const index = m.sceneIndex(current)
  const base = m.preset(index)
  const target = (key) => ({ key, low: 0, high: 2, at: 50, home: 1, curve: 1 })
  const range = { min: 0, max: 1, scale: 50, curve: 1 }
  const patch = {
    brickMaze: 0.8,
    mazeTime: 0.2,
    mazeWindow: 0.4,
    mazeStride: -1,
    mazeHue: 74,
    mazePolish: 0.3,
    mazeEye: 0.6,
    mazeView: 85,
    mazeBrick: 7,
    mazeBob: 0.01,
    mazeLight: 0.9,
    mystify: 1.5,
    mystCorners: 4,
    mystCopies: 9,
    mystGap: 0.1,
    mystDrag: 0.7,
    mystSeed: 3,
    mystSpeed: 1,
    flow: 6.3,
    routes: { mazeWindow: 2, flow: 1 },
    routeAmounts: { mazeWindow: { 2: 0.7 }, flow: { 1: -0.4 } },
    routeRanges: { mazeWindow: { 2: range }, flow: { 1: range } },
    macroMap: Array.from({ length: 8 }, (_, i) => ({
      label: `Control ${i + 1}`,
      targets: i ? [] : [target('mystSpeed'), target('flow')],
    })),
  }
  const verify = (s) => {
    assert.equal(s.flow, patch.flow)
    assert.deepEqual(s.routes, { flow: 1 })
    assert.deepEqual(s.routeAmounts, { flow: { 1: -0.4 } })
    assert.deepEqual(s.routeRanges, { flow: { 1: range } })
    assert.deepEqual(s.macroMap[0].targets, [target('flow')])
    assert.ok(!('mystSpeed' in s || 'brickMaze' in s))
  }

  const file = JSON.parse(m.sceneJSON(base, new m.CameraRig(), new m.Simulation(), index))
  const settings = { ...base, ...patch }
  const mix = new m.Crossfader({ settings: base, index }, index).serialize()
  mix.a = { preset: name, patch }
  mix.b = { preset: name, patch: { ...patch, flow: 7.6 } }
  const saved = JSON.stringify({ ...file, settings, preset: name, crossfader: mix })
  const compact = [name, patch, file.camera, 0, 0, 0, false, mix]
  for (const text of [saved, await m.readShare(oldLink('scene', compact))]) {
    const restored = m.restoreScene(text, new m.CameraRig(), new m.Simulation())
    assert.equal(restored.index, index)
    verify(restored.settings)
    const player = m.Crossfader.restore(JSON.parse(text).crossfader)
    verify(player.slot('A').settings)
    assert.equal(player.slot('B').settings.flow, 7.6)
    assert.equal(player.serialize().b.preset, current)
  }
  const tour = (edit) => ({
    name: 'Rehearsal',
    loop: false,
    cues: [{ scene: name, hold: 3, mode: 'Fade', out: 1, in: 1, ...edit }],
  })
  const direct = m.parseTour(JSON.stringify(tour({ settings })))
  const linked = await m.readTour(oldLink('tour', tour({ patch })))
  for (const restored of [direct, linked]) {
    assert.equal(restored.cues[0].scene, current)
    verify(restored.cues[0].settings)
  }
  // A real typo next to a retired key must still fail validation.
  const invalid = { ...patch, mazeTypo: 1 }
  await assert.rejects(m.readShare(oldLink('scene', [name, invalid, ...compact.slice(2)])))
  await assert.rejects(m.readTour(oldLink('tour', tour({ patch: invalid }))))
  assert.throws(() => m.Crossfader.restore({ ...mix, b: { preset: name, patch: invalid } }))
})

// Use the actual shell, its Lit template and Lab.animate. Bind the minimal
// host inside this bundle so other suites see no fake browser globals.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { CascadeLab } from './src/main'
      export { inputDispatcher } from './src/controls/input-dispatcher'
      export { landscapes } from './src/gpu/cache'
      export { scenePath } from './src/path-store'
      export { findTour, TourEditor } from './src/ui/tours'
      export { TourLibrary } from './src/ui/tour-library'
      export { tours as library } from './src/sim/tours'
      export { SceneStudio } from './src/ui/studio'
      export { SharePanel } from './src/ui/share-panel'
      export { SceneSharing } from './src/ui/scene-sharing'
      export { GlassMonitor } from './src/gpu/glass-monitor'
      export { SkyMonitor } from './src/gpu/sky-monitor'
      export { VideoMonitor } from './src/gpu/video-monitor'
      export { eventLog } from './src/sim/event-log'
      export { fieldKey } from './src/gpu/field'
      export { seatKey, seatRocks } from './src/sim/rock-seat'
      export { InstrumentMenu } from './src/ui/instrument-menu'
      export { HistoryStore } from './src/ui/history-store'
      export { soundPrograms } from './src/ui/mix-programs'
      export { renderSettings } from './src/sim/modulation'
      export { AudioFader } from './src/ui/audio-fader'
      export { SoundMixer } from './src/ui/mixer'
      export { InstrumentView } from './src/ui/instrument-view'
      export { sceneToken } from './src/ui/loaded-scenes'
      export { StripTone } from './src/ui/strip-tone'
      export { PanFordStudio } from './src/ui/pan-ford'
      export { PhraseGlass } from './src/ui/phrase-glass'
      export { ScriptureStudio } from './src/ui/scripture-studio'
      export { Wf2080Studio } from './src/ui/wf2080-studio'
      export { changedSettings, difference } from './src/sim/edit-history'
      import './src/ui/pathfinder'
      export { SideChain } from './src/ui/sidechain'
      export const labDocument = document
      export const labWindow = window
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  banner: {
    js: `
      const window = Object.assign(new EventTarget(), { elements: new Map(), devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, setTimeout: () => 1 })
      const navigator = window.navigator = { clipboard: { writeText: async () => {} } }
      const requestAnimationFrame = draw => { document.nextFrame = draw; return 1 }
      const matchMedia = () => ({matches: false})
      const document = Object.assign(new EventTarget(), {hidden: false, querySelector: () => null})
      class IntersectionObserver {
        constructor(report) { this.report = report }
        observe(target) {
          target.intersect = showing => this.report([{target, isIntersecting: showing, intersectionRatio: +showing}])
        }
        unobserve(target) { delete target.intersect }
      }
      class ResizeObserver { observe() {} disconnect() {} }
      const addEventListener = window.addEventListener.bind(window)
      const customElements = {define(name, element) { window.elements.set(name, element) }}
      const location = {protocol: 'file:'}
    `,
  },
})
const { CascadeLab, inputDispatcher, landscapes, scenePath, findTour, TourEditor, TourLibrary, library, SceneStudio, SceneSharing, SharePanel, GlassMonitor, SkyMonitor, VideoMonitor, eventLog, fieldKey, seatKey, seatRocks, labDocument, labWindow, InstrumentMenu, soundPrograms, renderSettings, PhraseGlass, ScriptureStudio, PanFordStudio, Wf2080Studio, AudioFader, SoundMixer, InstrumentView, sceneToken, StripTone, HistoryStore, changedSettings, difference, SideChain } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(`${outputFiles[0].text}\n//# sourceURL=cascade-controller.mjs`).toString('base64')
)

function controller() {
  const shell = new CascadeLab()
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  shell.style = { setProperty() {}, getPropertyValue() {} }
  const lab = shell.lab
  shell.canvas = lab.canvas = { width: 1280, height: 720, clientWidth: 1280, clientHeight: 720, style: {} }
  lab.ready = true
  lab.beforeRender = shell.advanceTour
  lab.stage.renderer = { render() {}, clear() {}, prefetch() {}, compileScene() {}, compileAhead() {}, matches: () => true, carries: () => false, syncTerrain() {} }
  lab.device = { limits: { maxTextureDimension2D: 16384 }, queue: { onSubmittedWorkDone: async () => {} } }
  lab.context = { getCurrentTexture: () => ({ width: 1280, height: 720, format: 'bgra8unorm' }) }
  lab.pacer.allow = () => true
  lab.onError = (reason) => assert.fail(reason)
  return { shell, lab }
}

test('planting a new bank goes to the worker, so the page never waits for it', () => {
  const { shell, lab } = controller()
  const sent = []
  lab.prepareSwitch = settings => sent.push([settings.hempForm, settings.plantLayout, settings.foliage])
  const tune = detail => shell.change({ detail })
  const { plantLayout } = lab.settings
  tune({ hemp: 80, hempHeight: 1.4 })
  assert.deepEqual(sent, [])
  tune({ hempForm: 'Indica' })
  tune({ plantLayout: 'Cultivated' })
  tune({ foliage: false })
  tune({ foliage: true })
  assert.deepEqual(sent, [['Indica', plantLayout, true], ['Indica', 'Cultivated', true], ['Indica', 'Cultivated', true]])
  // These move the camera too. The new view must not open on the old place.
  tune({ region: 'Pyramids' })
  tune({ riverEnabled: true })
  assert.equal(sent.length, 5)
})

// A late host timer can look like a graphics stall. Let submitted work finish
// between frames, then advance only by the interval the test asked for.
function frameClock(t) {
  let now = performance.now()
  t.mock.method(performance, 'now', () => now)
  return async (ms) => {
    await new Promise(setImmediate)
    now += ms
  }
}

// A lab whose renderer always has one more effect to compile.
function preparing(pass) {
  const { lab } = controller()
  lab.spatial = { prepare() {}, clear() {} }
  lab.fit = { useGovernor: true, suspend() {}, sample() {} }
  const asked = [], jobs = []
  lab.stage.renderer.compileAhead = (settings) => {
    asked.push(settings.rockSpray > 0 || settings.realLight > 0 || settings.realSurges > 0)
    return new Promise((resolve) => jobs.push(resolve))
  }
  const finish = async () => {
    jobs.at(-1)()
    await new Promise(setImmediate)
  }
  const frames = async (count, ms = 10) => {
    for (let i = 0; i < count; i++) {
      lab.submitted(lab.device, performance.now())
      await pass(ms)
    }
  }
  return { lab, asked, jobs, finish, pass, frames }
}

test('quick effects of other scenes are prepared first, slow ones once frames kept coming', async t => {
  const { lab, asked, finish, frames } = preparing(frameClock(t))
  lab.lookAhead()
  lab.lookAhead()
  assert.deepEqual(asked, [false], 'one at a time')
  await finish()
  lab.lookAhead()
  assert.deepEqual(asked, [false, false], 'an effect that was there at once says nothing')
  await frames(8)
  await finish()
  lab.lookAhead()
  assert.deepEqual(asked, [false, false, true])
})

test('one long gap between otherwise regular frames stops background preparation', async t => {
  const { lab, asked, finish, frames, pass } = preparing(frameClock(t))
  lab.lookAhead()
  await frames(4)
  await pass(400)
  await frames(4)
  await finish()
  lab.lookAhead()
  assert.deepEqual(asked, [false])
})

test('a scene whose land has shaders of its own is prepared with the slow ones', () => {
  const { slow, quick } = m.scenesToPrepare(3), own = (i) => m.landParts(m.preset(i)).join()
  assert.deepEqual([...slow, ...quick].sort((a, b) => a - b), [...m.presets.keys()])
  assert.deepEqual(quick.filter(own).map((i) => m.presets[i].name), [])
  assert.deepEqual([...new Set(slow.map(own))].sort(), ['', 'gorge', 'lake', 'objects'])
  assert.deepEqual(slow.filter(i => own(i) === 'gorge').map(i => m.presets[i].name).sort(), [
    'Closed Until the Thaw', 'Multnomah Falls',
  ])
})

test('a browser that draws nothing while an effect compiles prepares no more of them', async t => {
  const { lab, asked, finish, pass } = preparing(frameClock(t))
  lab.lookAhead()
  // The frame is sent, and comes back only after the effect.
  let release
  lab.device.queue.onSubmittedWorkDone = () => new Promise((resolve) => { release = resolve })
  lab.submitted(lab.device, performance.now())
  await pass(330)
  await finish()
  release()
  await pass(1)
  for (let i = 0; i < 5; i++) lab.lookAhead()
  assert.equal(asked.length, 1)
  // Without a running scene nothing can be said about the browser.
  const paused = preparing(pass)
  paused.lab.lookAhead()
  paused.lab.sim.paused = true
  await paused.pass(330)
  await paused.finish()
  paused.lab.sim.paused = false
  paused.lab.lookAhead()
  assert.equal(paused.asked.length, 2)
})

test('in a tour the stops after the next one are prepared in their order, one effect at a time', async t => {
  const { lab, frames, pass } = preparing(frameClock(t)), jobs = [], asked = [], lacks = [2, 0, 1]
  const scenes = lacks.map((_, i) => ({ ...m.preset(i + 4) }))
  lab.budget.render = (settings) => settings
  lab.comingScenes = () => scenes
  lab.stage.renderer.compileAhead = (settings) => {
    const i = scenes.indexOf(settings)
    if (!lacks[i]) return
    lacks[i]--
    asked.push(i)
    return new Promise((resolve) => jobs.push(resolve))
  }
  lab.lookAhead(true)
  lab.lookAhead(true)
  assert.deepEqual(asked, [0], 'one at a time')
  for (let i = 0; i < 4; i++) {
    await frames(2, 1)
    jobs.shift()?.()
    await new Promise(setImmediate)
    lab.lookAhead(true)
  }
  assert.deepEqual(asked, [0, 0, 2], 'and none of the other scenes')
  // A browser that draws nothing meanwhile is left alone.
  const other = preparing(pass)
  other.lab.comingScenes = () => scenes
  other.lab.lookAhead(true)
  let release
  other.lab.device.queue.onSubmittedWorkDone = () => new Promise((resolve) => { release = resolve })
  other.lab.submitted(other.lab.device, performance.now())
  await pass(330)
  await other.finish()
  release()
  await pass(1)
  other.lab.lookAhead(true)
  assert.equal(other.asked.length, 1)
})

test('no effect is prepared in a recording, a hidden page, a pause, software, on a phone or while a device is measured', () => {
  for (const [name, change] of Object.entries({
    recording: (lab) => { lab.recordSize = { width: 1920, height: 1080 } },
    hidden: () => { labDocument.hidden = true },
    paused: (lab) => { lab.sim.paused = true },
    software: (lab) => { lab.pacer.software = true },
    phone: (lab) => { lab.handheld = true },
    measuring: (lab) => { lab.fit = { useGovernor: false } },
  })) {
    const { lab, asked } = preparing()
    change(lab)
    try {
      lab.lookAhead()
    } finally {
      labDocument.hidden = false
    }
    assert.deepEqual(asked, [], name)
  }
})

test('every scene is looked at once when nothing is missing, and an effect asks its scene again', async t => {
  const { lab, jobs, finish, frames } = preparing(frameClock(t))
  const asked = []
  lab.stage.renderer.compileAhead = () => {
    asked.push(0)
    if (asked.length === 3) return new Promise((resolve) => jobs.push(resolve))
  }
  // Each call spends a millisecond at most, so a slow one looks at fewer scenes.
  const walk = () => { for (let i = 0; i < 2000 && lab.ahead?.quick.length !== 0; i++) lab.lookAhead() }
  walk()
  assert.equal(asked.length, 3)
  await frames(8)
  await finish()
  walk()
  assert.equal(asked.length, m.presets.length + 1)
})

test('a late share link cannot overwrite newer clipboard text or its notice', async t => {
  const writes = []
  t.mock.method(labWindow.navigator.clipboard, 'writeText', async text => { writes.push(text) })
  const panel = new SharePanel()
  for (const fails of [false, true]) {
    let finish
    panel.url = new Promise((resolve, reject) => { finish = fails ? reject : resolve })
    const first = panel.copyLink()
    assert.ok(await panel.copy('later selection'))
    panel.notice = 'Copied the selection.'
    finish('old link')
    await first
    assert.equal(panel.notice, 'Copied the selection.')
  }
  assert.deepEqual(writes, ['later selection', 'later selection'])
  panel.url = Promise.resolve('current link')
  await panel.copyLink()
  assert.equal(writes.at(-1), 'current link')
  assert.equal(panel.notice, 'Link copied.')
})

test('a shared scene keeps its edited speed in both the controls and physics metadata', async () => {
  const edited = { ...m.preset(0), timeScale: 0.375 }
  const scene = m.sceneJSON(edited, new m.CameraRig(), new m.Simulation(), 0)
  const hash = new URL(await m.shareURL(scene, m.playSite)).hash
  const data = JSON.parse(await m.readShare(hash))
  assert.equal(data.settings.timeScale, 0.375)
  assert.equal(data.physics.speed, data.settings.timeScale)
})

test('a camera move includes the fraction of its hold already elapsed on arrival', () => {
  for (const mode of ['Cut', 'Fade']) {
    const { shell, lab } = controller()
    lab.stage.prepare = () => {}
    const shot = { target: 'View', strength: 0, across: 0, push: 0, tilt: 0, yaw: 40, ease: 0, start: 0, finish: 100 }
    const cues = [
      { scene: m.presets[0].name, mode, hold: 1.05, out: 0.12, in: 0.08 },
      { scene: m.presets[1].name, mode: 'Cut', hold: 1, out: 0, in: 0, shot },
    ]
    shell.tour = new m.TourPlayer({ name: 'Early entrance', loop: false, cues })
    for (let i = 0; i < (mode === 'Cut' ? 6 : 7); i++) shell.advanceTour(0.2)
    const baseline = new m.CameraRig()
    baseline.frame(m.preset(1))
    assert.equal(shell.tour.position, 1)
    assert.ok(Math.abs(shell.tour.elapsedHold - 0.15) < 1e-10)
    const degrees = (lab.camera.yaw - baseline.yaw) * 180 / Math.PI
    assert.ok(Math.abs(degrees - 6) < 1e-8, mode + ' moved ' + degrees + ' degrees')
  }
})

test('tour JSON follows cue edits and keeps an in-progress import through loop changes', () => {
  const editor = new TourEditor()
  editor.willUpdate(new Map())
  editor.json = JSON.stringify(editor.draft, null, 2)
  editor.index = m.sceneIndex('Golden Hour')
  editor.settings = { ...m.preset(editor.index), flow: 7.654 }
  editor.add(true)
  editor.edit({ hold: 9.5 })
  const last = JSON.parse(editor.json).cues.at(-1)
  assert.equal(last.scene, 'Golden Hour')
  assert.equal(last.settings.flow, 7.654)
  assert.equal(last.hold, 9.5)
  const pending = '{"name":"In progress"'
  editor.json = pending
  editor.pendingImport = true
  const before = editor.draft.loop
  editor.updateDraft({ loop: !before })
  assert.equal(editor.draft.loop, !before)
  assert.equal(editor.json, pending)
})

test('a scene that has run for weeks can still be kept as a tour stop', (t) => {
  let stored = null
  globalThis.localStorage = { getItem: () => stored, setItem: (_, text) => { stored = text } }
  t.after(() => delete globalThis.localStorage)
  const editor = new TourEditor()
  editor.willUpdate(new Map())
  editor.index = m.sceneIndex('Golden Hour')
  const start = m.preset(editor.index)
  for (const day of [7, 12, 400]) {
    editor.settings = m.retune(start, { ...start, flow: 6 + day / 1000 }, day * 86400)
    assert.equal(editor.settings.lfoClock.time, day * 86400)
    editor.add(true)
  }
  editor.run('save')
  assert.match(editor.message, /^Saved /)
  const { cues } = m.tourShelf(stored).tours[0]
  assert.deepEqual(cues.slice(-3).map(({ settings }) => settings.flow), [6.007, 6.012, 6.4])
  // Every stop starts its clock anew when it plays, so the tour keeps none.
  for (const { settings } of cues.slice(-3)) assert.deepEqual(settings.lfoClock, m.defaults.lfoClock)
})

test('a second new tour does not replace the first when it is saved', (t) => {
  let stored = null
  globalThis.localStorage = { getItem: () => stored, setItem: (_, text) => { stored = text } }
  t.after(() => delete globalThis.localStorage)
  const editor = new TourEditor()
  editor.willUpdate(new Map())
  const create = () => {
    const { strings, values } = editor.render()
    values[strings.findIndex((text) => text.startsWith('>New<')) - 1]()
  }
  const shelf = () => m.tourShelf(stored).tours.map(({ name, cues }) => [name, cues.length])
  create()
  editor.add()
  editor.add()
  editor.run('save')
  assert.deepEqual(shelf(), [['My tour', 3]])
  create()
  editor.run('save')
  assert.deepEqual(shelf(), [['My tour (2)', 1], ['My tour', 3]])
  editor.add()
  editor.run('save')
  assert.deepEqual(shelf(), [['My tour (2)', 2], ['My tour', 3]], 'saving again replaces its own copy')
})

test('a delayed scene file cannot overwrite the more recently selected JSON', async () => {
  const studio = new SceneStudio()
  const field = { value: '' }
  studio.renderRoot = { querySelector: (selector) => selector === 'textarea' ? field : { open: true } }
  const read = (name, text) => studio.read({ name, text, size: 128 })
  let complete
  const first = read('first.json', () => new Promise((resolve) => { complete = resolve }))
  await read('second.json', async () => '{"preset":"Golden Hour"}')
  complete('{"preset":"Hidden Sanctuary"}')
  await first
  assert.equal(JSON.parse(field.value).preset, 'Golden Hour')
  assert.match(studio.status, /second.json/)
})

test('the scene editor discards obsolete links and distinguishes valid oversized edits from invalid JSON', async () => {
  const studio = new SceneStudio()
  const field = { value: m.sceneJSON(m.preset(0), new m.CameraRig(), new m.Simulation(), 0) }
  studio.renderRoot = { querySelector: (selector) => selector === 'textarea' ? field : { open: true } }
  const pending = studio.copyLink()
  studio.edited()
  await pending
  assert.equal(studio.link, '')
  assert.equal(studio.status, '')
  const data = JSON.parse(field.value)
  for (const key of Object.keys(m.controls).filter(m.assignable).slice(0, 1200)) {
    const [, min, max] = m.controls[key]
    data.settings.routes[key] = 1
    data.settings.routeRanges[key] = { 1: { min, max, scale: 1, curve: 1 } }
  }
  field.value = JSON.stringify(data)
  await studio.copyLink()
  assert.match(studio.status, /save a JSON file/i)
  field.value = '{'
  await studio.copyLink()
  assert.match(studio.status, /check the scene JSON/i)
})

test('a macro preset follows the live scene detector during manual and tour playback', () => {
  for (const touring of [false, true]) {
    const { shell, lab } = controller()
    if (touring) shell.tour = new m.TourPlayer(m.tours.find((t) => t.openMacros))
    const s = { ...m.preset(0), routes: { rateA: 16, flow: 1 }, chainLanes: { rateA: 4 } }
    lab.settings = s
    lab.chain.lane = (id) => id === 4 ? 0.25 : 0
    lab.sim.signalTime = 0.504
    shell.change({ detail: { macro2: 83 } })
    const expected = m.modulate(s, lab.sim.signalTime, lab.chain)
    assert.deepEqual(lab.settings.lfoClock.cycles, expected.lfoClock.cycles)
    assert.equal(lab.settings.macro2, 83)
    assert.equal(lab.live.flow, expected.flow)
  }
})

test('a paused theme, speed or camera edit preserves the scene detector’s accumulated phase', () => {
  const { shell, lab } = controller()
  lab.settings = { ...m.preset(0), routes: { rateA: 16, flow: 1 }, chainLanes: { rateA: 4 } }
  lab.sim.paused = true
  lab.sim.signalTime = 1
  lab.chain.lane = () => 0.1
  const before = lab.live
  lab.chain.lane = () => 0
  for (const [label, action] of [
    ['Color theme', () => shell.change({ detail: { theme: 'Amber' } })],
    ['Time scale', () => shell.setEdited({ ...shell.editable, timeScale: 0.25 })],
    ['Recenter', () => shell.home()],
    ['Frozen orbit', () => lab.bullet()],
  ]) {
    action()
    const saved = JSON.parse(lab.json())
    assert.deepEqual(saved.settings.lfoClock.cycles, before.lfoClock.cycles, label)
    assert.equal(lab.live.flow, before.flow, label)
  }
})

test('frozen orbit persists on the active A/B camera when the fader moves', () => {
  const { lab } = controller()
  lab.settings = { ...m.preset(0), path: 'Drift' }
  lab.crossfader = new m.Crossfader({ index: 0, settings: lab.settings })
  lab.bullet()
  assert.equal(lab.settings.path, 'Manual')
  lab.crossfader.seek(0.25)
  assert.equal(lab.crossfader.frame().settings.path, 'Manual')
})

test('a trackpad pinch zooms as far as the fingers spread', () => {
  const zoom = (ctrlKey, deltas) => {
    const { lab } = controller()
    const { radius } = lab.camera
    for (const deltaY of deltas) lab.wheel({ ctrlKey, deltaY, preventDefault() {} })
    for (let i = 0; i < 180; i++) lab.camera.advance(1 / 60, lab.settings, new Set())
    return radius / lab.camera.radius
  }
  // Browsers report a pinch as Ctrl and wheel steps that add up to 100 ln(scale).
  const spread = (scale) => zoom(true, Array(20).fill((-100 * Math.log(scale)) / 20))
  for (const scale of [2, 1.25, 0.8, 0.5]) {
    const zoomed = spread(scale)
    assert.ok(Math.abs(zoomed / scale - 1) < 0.01, `fingers ${scale}x apart zoom ${zoomed.toFixed(2)}x`)
  }
  // One notch is 100 or 120, depending on the system.
  for (const notch of [-100, -120, 120]) assert.equal(zoom(true, [notch]), zoom(false, [notch]), 'Ctrl and a mouse wheel')
})

test('a rejected lens throw cannot take credit for an earlier automatic stone', () => {
  const { lab } = controller()
  const eye = lab.camera.camera.position
  lab.sim.skip(eye, eye.clone().set(0, 0, -1), lab.live)
  const played = []
  lab.onPlay = (action, live, body) => played.push({ action, shape: live.skipShape, body })
  const tap = point => {
    lab.position = () => ({ point })
    lab.pointers.set(1, point)
    lab.drag = { x: 0, y: 0, action: 'Skip', point, lens: true }
    lab.up({ type: 'pointerup', clientX: 0, clientY: 0, pointerId: 1 })
  }
  tap(eye.clone())
  assert.equal(lab.sim.bodies.length, 1)
  assert.deepEqual(played, [])
  lab.settings = { ...lab.settings, skipShape: 'Tile' }
  tap(eye.clone().addScalar(1))
  assert.equal(lab.sim.bodies.length, 2)
  assert.deepEqual(played, [{ action: 'skip', shape: 'Tile', body: lab.sim.bodies[1] }])
  assert.equal(played[0].body.stone.skipShape, 'Tile')
})

function touchTool(lab, tool = 'Drop') {
  lab.tool = tool
  lab.settings = { ...lab.settings, ball: 'Basketball' }
  lab.canvas.setPointerCapture = () => {}
  lab.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 844 })
  lab.position = () => ({ point: lab.camera.target.clone().set(0, 0, 3), lens: false })
  const finger = (type, pointerId) => ({ type, pointerId, pointerType: 'touch', button: 0, clientX: 170, clientY: 420 })
  return {
    down: id => lab.down(finger('pointerdown', id)),
    up: (id, type = 'pointerup') => lab.up(finger(type, id)),
  }
}

test('canvas throws stay with the scene the finger touched', () => {
  for (const replace of [
    ({ shell }) => shell.load(1),
    ({ lab }) => lab.applyScene(m.sceneJSON(m.preset(1), new m.CameraRig(), new m.Simulation(), 1)),
  ]) {
    const app = controller(), { lab } = app
    const hand = touchTool(lab)
    hand.down(1)
    assert.equal(lab.drag.action, 'Drop')
    replace(app)
    assert.equal(lab.index, 1)
    hand.up(1)
    assert.equal(lab.sim.bodies.length, 0)
    hand.down(2)
    hand.up(2)
    assert.equal(lab.sim.bodies.length, 1)
  }
})

test('a held pour stops only when its A/B deck loses the picture', () => {
  const { lab } = controller()
  lab.stage.reversed = false
  lab.stage.scrub = () => {}
  const hand = touchTool(lab, 'Pour')
  hand.down(1)
  const frame = { settings: lab.settings, index: lab.index, incoming: false }
  lab.fade(frame, 'other')
  assert.ok(lab.sim.pourAt)
  lab.fade({ ...frame, incoming: true })
  assert.equal(lab.sim.pourAt, null)
  assert.equal(lab.pointers.size, 0)
  hand.down(2)
  lab.fade(frame, 'active')
  assert.equal(lab.sim.pourAt, null)
})

test('a retired Probe finger cannot finish or cancel a newer throw', () => {
  for (const type of ['pointerup', 'pointercancel']) {
    const { lab } = controller(), hand = touchTool(lab)
    hand.down(1)
    lab.letGo()
    hand.down(2)
    hand.up(1, type)
    assert.equal(lab.sim.bodies.length, 0, type)
    hand.up(2)
    assert.deepEqual(lab.sim.bodies.map(b => b.kind), ['Basketball'])
  }
})

test('the finger left on the screen after a pinch turns the view', () => {
  const touch = () => {
    const { lab } = controller()
    lab.settings = { ...lab.settings, path: 'Manual', intro: 0, breath: 0 }
    lab.canvas.setPointerCapture = () => {}
    lab.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 })
    const finger = (pointerId, clientX) => ({ type: 'pointer', pointerId, clientX, clientY: 400, button: 0 })
    const yaw = lab.camera.yaw
    return {
      lab,
      down: (id, x) => lab.down(finger(id, x)),
      move: (id, x) => lab.move(finger(id, x)),
      up: (id, x, type = 'pointerup') => lab.up({ ...finger(id, x), type }),
      turned() {
        for (let i = 0; i < 120; i++) lab.camera.advance(1 / 60, lab.settings, new Set())
        return lab.camera.yaw - yaw
      },
    }
  }
  const single = touch()
  single.down(1, 500)
  single.move(1, 700)
  const expected = single.turned()
  assert.ok(Math.abs(expected) > 0.5)
  for (const tool of ['Orbit', 'Drop', 'Pour']) {
    for (const [kept, lifted] of [[1, 2], [2, 1]]) {
      const pair = touch()
      pair.lab.tool = tool
      pair.down(1, 500)
      pair.down(2, 500)
      pair.up(lifted, 500)
      pair.move(kept, 700)
      assert.ok(Math.abs(pair.turned() - expected) < 1e-6, `${tool}, finger ${kept} turned ${pair.turned()}`)
      const { length } = pair.lab.sim.bodies
      pair.up(kept, 700)
      assert.equal(pair.lab.sim.bodies.length, length, 'lifting the last finger does not use the tool')
    }
  }
  // Lifting one of three fingers leaves a new pair, a different distance apart.
  const three = touch()
  three.down(1, 500)
  three.down(2, 600)
  three.down(3, 900)
  three.up(1, 500)
  const { radius } = three.lab.camera
  three.move(2, 600)
  assert.equal(three.lab.camera.radius, radius)
})

test('Confluence requires a blend when keeping a mix', () => {
  const { shell, lab } = controller()
  lab.crossfader = new m.Crossfader({ index: 0, settings: lab.settings })
  const earned = []
  shell.achievements.did = deed => earned.push(deed)
  for (const position of [0, 1, 0.5]) {
    lab.crossfader.seek(position)
    shell.finishMix('keep')
    assert.deepEqual(earned, position === 0.5 ? ['mix'] : [])
  }
})

test('release recovery preserves a kept mix and the original scene behind Cancel', () => {
  const { shell, lab } = controller()
  lab.settings = { ...m.preset(0), flow: 6.789 }
  lab.sim.paused = true
  lab.camera.yaw = 0.525
  shell.originalScene = lab.json()
  lab.crossfader = new m.Crossfader({ index: 0, settings: lab.settings })
  lab.crossfader.choose('A', 2)
  lab.crossfader.seek(0.75)
  const frame = lab.crossfader.frame()
  lab.settings = frame.settings
  lab.index = frame.index
  shell.finishMix('keep')
  const template = shell.render()
  const snapshot = template.values[template.strings.findIndex((s) => s.endsWith('.snapshot='))]()
  assert.ok(JSON.parse(snapshot).originalScene === shell.originalScene)
  const copy = controller()
  copy.shell.restoreSession(snapshot)
  assert.equal(copy.shell.mixCollapsed, true)
  assert.equal(copy.lab.crossfader.position, 0.75)
  copy.shell.finishMix('cancel')
  assert.equal(copy.lab.index, 0)
  assert.equal(copy.lab.settings.flow, 6.789)
  assert.equal(copy.lab.camera.yaw, 0.525)
  assert.ok(copy.lab.sim.paused)
})

test('release notice watches unsent prompts in background and recently closed terminals', () => {
  const { shell } = controller()
  const template = shell.render()
  const drafts = template.values[template.strings.findIndex(s => s.endsWith('.drafts='))]
  assert.equal(drafts(), false)
  const selected = { draft: '' }, other = { draft: 'const unfinished = ' }
  shell.scriptSession.terminals = { selected, items: [other, selected] }
  assert.equal(drafts(), true)
  shell.scriptSession.terminals = { selected, items: [selected], closed: other }
  assert.equal(drafts(), true)
  other.draft = ''
  assert.equal(drafts(), false)
  selected.draft = 'flow(7)'
  assert.equal(drafts(), true)
  assert.ok(!shell.session().includes(selected.draft), 'unsubmitted code stays in memory')
})

test('release recovery preserves imported Reset targets and the original behind a mix', () => {
  const { shell, lab } = controller()
  lab.settings = { ...m.preset(0), flow: 6.25 }
  shell.applyShared(lab.json())
  assert.equal(shell.loadedScene.flow, 6.25)
  shell.change({ detail: { flow: 9 } })
  const restored = controller()
  restored.shell.restoreSession(shell.session())
  assert.equal(restored.lab.settings.flow, 9)
  assert.equal(restored.shell.loadedScene.flow, 6.25)
  assert.equal(restored.shell.inputScene.shared, true)
  lab.stage.scrub = () => {}
  shell.openMix(1)
  const updated = controller()
  updated.shell.restoreSession(shell.session())
  assert.equal(updated.shell.loadedScene.flow, 6.25)
  updated.shell.finishMix('cancel')
  assert.equal(updated.lab.settings.flow, 9)
  assert.equal(updated.shell.loadedScene.flow, 6.25)
})

test('a session keeps the display settings of its Reset points, also behind an A/B mix', () => {
  const edits = shell => Object.keys(changedSettings(shell.lab.settings, shell.loadedScene)).filter(key => key !== 'lfoClock')
  const { shell, lab } = controller()
  lab.settings = { ...m.preset(0), quality: 'Low', size: '1080p' }
  shell.applyShared(lab.json())
  assert.deepEqual(edits(shell), [])
  const text = shell.session()
  lab.stage.scrub = () => {}
  shell.openMix(1)
  const mixed = controller()
  mixed.shell.restoreSession(shell.session())
  mixed.shell.finishMix('cancel')
  assert.deepEqual([mixed.shell.loadedScene.quality, mixed.shell.loadedScene.size], ['Low', '1080p'])
  assert.deepEqual(edits(mixed.shell), [])
  const again = controller()
  again.shell.restoreSession(text)
  again.shell.change({ detail: { quality: 'High' } })
  const reloaded = controller()
  reloaded.shell.restoreSession(again.shell.session())
  assert.equal(reloaded.lab.settings.quality, 'High')
  assert.equal(reloaded.shell.loadedScene.quality, 'Low', 'Reset still knows the quality it opened with')
})

test('release recovery keeps the position of a new user tour named Showcase', () => {
  const { shell, lab } = controller()
  lab.settings = m.preset(0)
  const tour = m.parseTour(JSON.stringify({
    name: 'Showcase', loop: false,
    cues: [0, 1].map(i => ({ scene: m.presets[i].name, mode: 'Cut', hold: 10, in: 0, out: 0 })),
  }))
  shell.tour = new m.TourPlayer(tour, true)
  shell.tour.seek(0, 3)
  const current = shell.session()
  const previous = JSON.parse(current)
  delete previous.reset
  for (const text of [current, JSON.stringify(previous)]) {
    const updated = controller()
    updated.shell.restoreSession(text)
    assert.equal(updated.shell.tour.tour.name, 'Showcase')
    assert.equal(updated.shell.tour.elapsedHold, 3)
    assert.equal(updated.shell.tour.held, true)
  }
})

/** Path storage that writes nothing until `commit` says how it went. */
function slowPaths(t) {
  let commit
  const had = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open() {
    const open = {}
    queueMicrotask(() => {
      const tx = { objectStore: () => ({ put: () => ({}) }) }
      commit = failed => failed ? tx.onabort() : tx.oncomplete()
      open.result = { transaction: () => tx, close() {} }
      open.onsuccess()
    })
    return open
  } } })
  t.after(() => had ? Object.defineProperty(globalThis, 'indexedDB', had) : delete globalThis.indexedDB)
  return { commit: failed => commit(failed), settle: () => new Promise(resolve => setImmediate(resolve)) }
}

test('an update waits for a flight that is recording or not yet saved', async t => {
  const { commit, settle } = slowPaths(t)
  const { shell, lab } = controller()
  const template = shell.render()
  const busy = template.values[template.strings.findIndex(s => s.endsWith('.busy='))]
  assert.equal(busy(), false)
  lab.pilot = { take: [] }
  assert.equal(busy(), true)
  delete lab.pilot
  const point = { x: 2, y: 4, z: 8, yaw: 0, pitch: 0, roll: 0, fov: 50, t: 0 }
  const track = [point, { ...point, t: 3 }]
  for (const failed of [true, false]) {
    const saved = scenePath('Update guard', track).catch(() => 'refused')
    await settle()
    assert.equal(busy(), true)
    commit(failed)
    assert.equal(await saved, failed ? 'refused' : track)
    await settle()
    assert.equal(busy(), failed, 'only a stored take may be reloaded')
  }
})

test('an update waits for Control automation, which a reload would lose', () => {
  const { shell } = controller()
  const template = shell.render()
  const [busy, drafts] = ['.busy=', '.drafts='].map(name => template.values[template.strings.findIndex(s => s.endsWith(name))])
  const { take } = shell.devices
  assert.deepEqual([busy(), drafts()], [false, false])
  take.record()
  assert.equal(busy(), true, 'not even a click may end a recording')
  take.perform(new Map([['flow', .5]]), new Map(), .5)
  take.stop()
  assert.deepEqual([busy(), drafts()], [false, true], 'a kept take asks first')
  take.clear()
  assert.deepEqual([busy(), drafts()], [false, false])
})

test('an update waits for the frame that collects a flight stopped after five minutes', async t => {
  const { commit, settle } = slowPaths(t)
  const { shell, lab } = controller()
  const template = shell.render()
  const busy = template.values[template.strings.findIndex(s => s.endsWith('.busy='))]
  const view = new (labWindow.elements.get('pathfinder-studio'))()
  view.requestUpdate = () => {}
  view.dispatchEvent = event => {
    if (event.type !== 'pilot-enter') return true
    event.detail.panel = { hasAttribute: () => false, toggleAttribute() {} }
    event.detail.leave = () => {}
    shell.pilotControls = event.detail
    lab.pilot = event.detail.flight
    return true
  }
  Object.assign(view, { scene: 'Update flight', rig: lab.camera })
  const flight = view.enter()
  assert.equal(busy(), false)
  flight.record()
  for (let n = 0; n <= 3000; n++) flight.advance(.1)
  assert.deepEqual([flight.take, flight.track.at(-1).t], [undefined, 300])
  assert.equal(busy(), true, 'the window has not stored it yet')
  view.collect()
  assert.equal(shell.pilotControls.unsaved(), false)
  assert.equal(busy(), true, 'now it is being written')
  await settle()
  commit(false)
  await settle()
  assert.equal(busy(), false)
})

test('an update waits while there is a way back to your own scene', () => {
  const { shell, lab } = controller()
  const sharing = new SceneSharing()
  sharing.host = shell.sharingHost
  const { querySelector } = shell.renderRoot
  shell.renderRoot.querySelector = (selector) => selector === 'scene-sharing' ? sharing : querySelector(selector)
  const template = shell.render()
  const busy = template.values[template.strings.findIndex((s) => s.endsWith('.busy='))]
  lab.settings = { ...m.preset(0), flow: 6.789 }
  assert.equal(busy(), false)
  sharing.open({ title: 'Theirs', scene: m.sceneJSON(m.preset(1), new m.CameraRig(), new m.Simulation(), 1) }, false)
  assert.equal(lab.index, 1)
  assert.equal(busy(), true, 'a reload would lose the way back')
  sharing.goBack()
  assert.equal(lab.settings.flow, 6.789)
  assert.equal(busy(), false)
})

/** What a tab keeps over a reload. */
function keepSession(t) {
  const kept = new Map()
  globalThis.sessionStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, text) => kept.set(key, text),
    removeItem: (key) => kept.delete(key),
  }
  t.after(() => delete globalThis.sessionStorage)
  return kept
}

test('an interrupted stream restores its last working scene once, never the broadcast or its key', (t) => {
  const kept = keepSession(t)
  const { shell, lab } = controller()
  const air = shell.broadcast
  air.key = 'live_test_value'
  air.address = 'https://example.test/whip'
  lab.settings = { ...m.preset(0), flow: 6.789 }
  air.state = 'connecting'
  shell.keepScene()
  assert.equal(kept.size, 0)
  air.state = 'live'
  air.health.flowing = true
  shell.keepScene()
  assert.equal(kept.size, 1)
  assert.doesNotMatch([...kept.values()][0], /live_test_value|example\.test/)
  air.sceneRecovering(true)
  lab.settings = m.preset(2)
  shell.keepScene()
  const next = controller()
  assert.ok(next.shell.resumeScene())
  assert.equal(next.lab.settings.flow, 6.789)
  assert.deepEqual([next.shell.broadcast.active, next.shell.broadcast.remembers], [false, false])
  assert.match(next.shell.broadcast.status, /stream stopped/)
  assert.equal(controller().shell.resumeScene(), false)
  // A deliberate stop clears the checkpoint even if the next tab crashes.
  air.sceneRecovering(false)
  shell.checkpoint.clear()
  shell.keepScene()
  assert.equal(kept.size, 1)
  air.state = 'idle'
  shell.keepScene()
  assert.equal(kept.size, 0)
})

test('a stream checkpoint restores both decks and the video look without going live or holding black', t => {
  const kept = keepSession(t)
  for (const name of ['Zigzag', 'Page peel', 'Chroma key', 'Inset']) {
    for (const position of [0.18, 0.81]) {
      const { shell, lab } = controller()
      lab.settings = { ...m.preset(0), flow: 6.789 }
      lab.sim.paused = true
      shell.originalScene = lab.json()
      const mix = new m.Crossfader({ index: 0, settings: lab.settings }, 4)
      lab.crossfader = mix
      mix.switchTo({ name, border: 22, keyHue: 103 })
      mix.seek(position)
      const frame = mix.frame()
      lab.settings = frame.settings
      lab.index = frame.index
      lab.stage.liveBlackout = 1
      shell.broadcast.state = 'live'
      shell.broadcast.health.flowing = true
      shell.keepScene()
      assert.equal(kept.size, 1)
      const again = controller()
      again.lab.ready = false
      assert.ok(again.shell.resumeScene())
      assert.equal(again.lab.stage.liveBlackout, 0)
      assert.deepEqual([again.shell.broadcast.active, again.shell.broadcast.failed], [false, true])
      const restored = again.lab.crossfader
      assert.equal(restored.position, position)
      assert.deepEqual(restored.switcher, mix.switcher)
      for (const side of ['A', 'B']) assert.equal(restored.slot(side).index, mix.slot(side).index)
      assert.equal(restored.slot('A').settings.flow, 6.789)
      assert.equal(kept.size, 0)
    }
  }
})

test('an unsaved tour is still in the Tour Editor after a reload', (t) => {
  keepSession(t)
  const open = (preview = false) => {
    const editor = new TourEditor()
    Object.assign(editor, { preview, renderRoot: {}, scheduleUpdate() {} })
    editor.connectedCallback()
    editor.willUpdate(new Map())
    return editor
  }
  const reload = () => {
    labWindow.dispatchEvent(new Event('pagehide'))
    return open()
  }
  const first = open()
  first.settings = { ...m.preset(3), flow: 7.654 }
  first.index = 3
  first.updateDraft({ name: 'Two hours of work' })
  first.add(true)
  // Apps shows a picture of the editor, which is an editor too.
  assert.notEqual(open(true).draft.name, 'Two hours of work')
  const second = reload()
  assert.equal(second.draft.name, 'Two hours of work')
  assert.equal(second.draft.cues.length, first.draft.cues.length)
  assert.equal(second.draft.cues.at(-1).settings.flow, 7.654)
  second.updateDraft({ name: ' ' })
  const third = reload()
  assert.equal(third.draft.name, 'Unsaved tour', 'its name was being typed')
  assert.equal(third.draft.cues.length, first.draft.cues.length)
  // Edit on the tour that the editor starts with opens it. Undo brings the draft back.
  third.open(m.tours[0])
  assert.equal(third.draft.name, m.tours[0].name)
  third.history(true)
  assert.equal(third.draft.name, 'Unsaved tour')
})

test('an update preserves unapplied tour JSON even in a closed editor', (t) => {
  keepSession(t)
  const reopen = () => {
    const editor = new TourEditor()
    editor.willUpdate(new Map())
    return editor
  }
  const first = new TourEditor()
  Object.assign(first, { renderRoot: {}, scheduleUpdate() {} })
  first.connectedCallback()
  first.willUpdate(new Map())
  first.disconnectedCallback()
  t.after(() => {
    labWindow.removeEventListener('pagehide', first.keepDraft)
    labDocument.removeEventListener('cascade-before-update', first.keepDraft)
  })
  const prepare = () => labDocument.dispatchEvent(new Event('cascade-before-update', { cancelable: true }))
  const name = first.draft.name
  for (const text of ['', '{"name":"Still typing"', first.text({ ...first.draft, name: 'Not imported' })]) {
    first.json = text
    first.pendingImport = true
    assert.equal(prepare(), true)
    const restored = reopen()
    assert.equal(restored.draft.name, name)
    assert.equal(restored.pendingImport, true)
    assert.equal(restored.json, text)
    restored.closeText()
    restored.keepDraft()
    assert.equal(sessionStorage.getItem('cascade:tour-draft'), null, 'only the text was dirty')
  }
  first.updateDraft({ name: 'Edited draft' })
  labWindow.dispatchEvent(new Event('pagehide'))
  const both = reopen()
  assert.equal(both.draft.name, 'Edited draft')
  assert.equal(both.json, first.json)
  first.closeText()
  sessionStorage.setItem = () => { throw new Error('Full') }
  assert.equal(prepare(), false, 'an ordinary draft must fit before the update')
})

test('updates never re-arm the retired gallery or first-visit player', () => {
  const named = m.tours.find(t => t.name === 'In One Breath')
  assert.ok(named)
  for (const state of [{gallery:true},{welcoming:true},{tour:{...named, name:'Showcase'}},{}]) {
    const {shell, lab} = controller()
    const scene = m.sceneJSON({...m.preset(0), flow:7.23},lab.camera,lab.sim,0)
    shell.restoreSession(JSON.stringify({scene,tour:named,position:0,manual:true,elapsed:1.8,...state}))
    assert.equal(lab.settings.flow,7.23)
    if (Object.keys(state).length) assert.equal(shell.tour,null)
    else {
      assert.equal(shell.tour.tour.name,named.name)
      assert.equal(shell.tour.held,true)
      assert.equal(shell.tour.elapsedHold,1.8)
    }
  }
})

test('cue, edit and play use the same opening and respect the sound switch', () => {
  const {shell,lab} = controller()
  const first=m.tours.find(t=>t.name==='In One Breath')
  const detail=structuredClone(first)
  shell.canvas.focus=()=>{}
  shell.cueTour({detail})
  const held=shell.tour
  const original=lab.settings
  assert.ok(held.held)
  assert.equal(lab.index,0)
  assert.equal(lab.audio.enabled,false)
  assert.notEqual(held.tour,detail)
  lab.camera.yaw=0.49
  shell.startFromLibrary({detail:structuredClone(detail)})
  assert.equal(shell.tour,held)
  assert.equal(lab.settings,original)
  assert.equal(lab.camera.yaw,0.49)
  assert.equal(lab.audio.enabled,false)
  assert.equal(held.held,false)
  assert.equal(lab.sim.paused,false)
  const changed=structuredClone(first)
  changed.cues[0].hold=1.125
  shell.startFromLibrary({detail:changed})
  assert.notEqual(shell.tour,held)
  assert.equal(shell.tour.current.hold,1.125)
  assert.equal(first.cues[0].hold,6)
})

test('an unavailable tour after an update still recovers the edited scene', () => {
  const { shell, lab } = controller()
  const scene = m.sceneJSON({ ...m.preset(1), flow: 8.125 }, lab.camera, lab.sim, 1)
  shell.restoreSession(JSON.stringify({ scene, tour: { cues: [] }, slides: true }))
  assert.equal(lab.index, 1)
  assert.equal(lab.settings.flow, 8.125)
  assert.equal(shell.tour, null)
  assert.equal(shell.slideshow, undefined)
})

// Follow every frame the app would show and report the largest step in one
// interpolated dial, so a cut in the middle of a morph cannot hide.
function watchMorph(shell, lab, key, frames, dt = 1 / 60) {
  const cleared = lab.clear
  let cuts = 0
  let step = 0
  lab.clear = (...args) => { cuts++; return cleared.apply(lab, args) }
  const seen = [lab.index]
  for (let i = 0; i < frames; i++) {
    const before = lab.settings[key]
    shell.advanceTour(dt)
    step = Math.max(step, Math.abs(lab.settings[key] - before))
    if (seen.at(-1) !== lab.index) seen.push(lab.index)
  }
  lab.clear = cleared
  return { cuts, step, seen }
}

test('Next during a tour morph lands it early and flows on without a cut', () => {
  const { shell, lab } = controller()
  lab.stage.transition = lab.stage.prepare = () => {}
  const cues = m.presets.slice(0, 5).map(({ name }) => ({ scene: name, mode: 'Soft morph', hold: 30, out: 4, in: 4 }))
  shell.tour = new m.TourPlayer({ name: 'Rehearsal', loop: false, cues })
  lab.index = 0
  lab.settings = m.preset(0)
  shell.stepCue(1)
  const early = watchMorph(shell, lab, 'flow', 60)
  assert.ok(shell.track.active && !early.cuts)
  // Two more presses pass over the third scene.
  shell.stepCue(1)
  shell.stepCue(1)
  const landing = watchMorph(shell, lab, 'flow', 60)
  assert.equal(landing.cuts, 0, 'the running morph is never thrown away')
  assert.deepEqual(landing.seen, [0, 1], 'it lands on the scene it was heading for')
  assert.equal(shell.tour.next.scene, m.presets[3].name)
  assert.ok(shell.tour.departing)
  const rest = watchMorph(shell, lab, 'flow', 8 * 60 + 5)
  assert.deepEqual([rest.cuts, rest.seen], [0, [1, 3]])
  assert.equal(shell.tour.position, 3)
  assert.equal(shell.tour.departing, false, 'the presses are used up')
  const range = Math.max(...[0, 1, 3].map((i) => m.preset(i).flow)) - Math.min(...[0, 1, 3].map((i) => m.preset(i).flow))
  assert.ok(landing.step <= range * 0.08, `largest step ${landing.step} of ${range}`)
})

test('two presses before the first frame land the requested cue before continuing', () => {
  const { shell, lab } = controller()
  lab.stage.transition = lab.stage.prepare = () => {}
  const cues = m.presets.slice(0, 3).map(({ name }) => ({ scene: name, mode: 'Soft morph', hold: 30, out: 4, in: 4 }))
  shell.tour = new m.TourPlayer({ name: 'Cold start', loop: false, cues })
  lab.index = 0
  lab.settings = m.preset(0)
  shell.stepCue(1)
  shell.waitingForMorph = () => true
  shell.stepCue(1)
  assert.equal(shell.tour.position, 0, 'the first cue is still on screen')
  assert.equal(shell.tour.next.scene, cues[1].scene)
  assert.deepEqual(watchMorph(shell, lab, 'flow', 6).seen, [0])
  shell.waitingForMorph = undefined
  assert.deepEqual(watchMorph(shell, lab, 'flow', 60).seen, [0, 1])
  assert.deepEqual(watchMorph(shell, lab, 'flow', 8 * 60 + 5).seen, [1, 2])
  assert.equal(shell.tour.position, 2)
  assert.equal(shell.tour.departing, false)
})

// A tour whose landscapes are built only when the test says so. The cache is
// the real one, holding a single landscape as on a phone.
function slowTour(t, { scenes = 5, from = 0, loop = false, mode = 'Soft morph' } = {}) {
  const { shell, lab } = controller()
  const { compact, limit } = landscapes
  const { Worker } = globalThis
  const megabytes = (n) => ({ byteLength: n * 1024 ** 2 })
  const landscape = () => ({
    vertices: { buffer: megabytes(32) }, terrain: { heights: megabytes(0) }, field: { values: megabytes(0) },
    architecture: { bounds: megabytes(0) },
  })
  const asked = []
  const names = new Map()
  const { tourSound } = shell
  let finish
  let taken
  let missing = 0
  shell.tourSound = (cue) => {
    const settings = tourSound.call(shell, cue)
    names.set(settings, m.sceneIndex(cue.scene))
    return settings
  }
  lab.stage.prepare = () => {}
  lab.stage.transition = (frame) => {
    // A morph takes its landscape with its first frame, a fade when it swaps.
    if (m.isBlend(frame.mode) ? frame.target === taken : !frame.swap) return
    if (!landscapes.has(frame.target)) missing++
    taken = frame.target
  }
  Object.assign(landscapes, { compact: true, limit: 48 * 1024 ** 2 })
  landscapes.worker.build = (settings) => {
    assert.equal(finish, undefined, 'one landscape at a time')
    asked.push(names.get(settings))
    return new Promise((resolve) => {
      finish = () => { finish = undefined; resolve(landscape()) }
    })
  }
  globalThis.Worker = class {}
  t.after(() => {
    delete landscapes.worker.build
    landscapes.cache.clear()
    landscapes.current = landscapes.next = undefined
    Object.assign(landscapes, { compact, limit, bytes: 0 })
    if (Worker === undefined) delete globalThis.Worker
    else globalThis.Worker = Worker
  })
  const cues = m.presets.slice(0, scenes).map(({ name }) => ({ scene: name, mode, hold: 30, out: 4, in: 4 }))
  shell.tour = new m.TourPlayer({ name: 'Cold start', loop, cues })
  shell.jumpToCue(from)
  return {
    shell, lab, asked,
    get missing() { return missing },
    press: (...steps) => { for (const step of steps) shell.stepCue(step) },
    built: async () => { finish?.(); await new Promise((resolve) => setImmediate(resolve)) },
    /** Play until the tour rests on a scene again. */
    async settle() {
      const seen = [lab.index]
      let cuts = 0
      for (let i = 0; shell.tour.departing; i++) {
        assert.ok(i < 40, 'the tour never comes to rest')
        const run = watchMorph(shell, lab, 'flow', 30)
        seen.push(...run.seen.slice(1))
        cuts += run.cuts
        await this.built()
      }
      return { cuts, seen }
    },
  }
}

test('a landscape slider builds in the worker, shows each landscape that arrives and ends on the last value', async (t) => {
  const { build } = landscapes.worker
  const { Worker } = globalThis
  const empty = { byteLength: 0 }
  t.after(() => {
    landscapes.worker.build = build
    landscapes.cache.clear()
    landscapes.current = landscapes.next = undefined
    if (Worker === undefined) delete globalThis.Worker
    else globalThis.Worker = Worker
  })
  for (const [paused, works] of [[false, true], [true, true], [false, false]]) {
    const { shell, lab } = controller()
    lab.sim.paused = paused
    landscapes.cache.clear()
    const jobs = []
    if (works) globalThis.Worker = class {}
    else delete globalThis.Worker
    landscapes.worker.build = (settings) => new Promise((resolve) => {
      jobs.push([settings.basin, () => resolve({
        vertices: { buffer: empty }, terrain: { heights: empty }, field: { values: empty }, architecture: { bounds: empty },
      })])
    })
    let area = m.fieldKey(lab.settings)
    let onPage = 0
    // The graphics card takes one frame to receive a land.
    let sent
    const seen = []
    Object.assign(lab.stage.renderer, {
      matches: (s) => m.fieldKey(s) === area,
      bring(s) {
        assert.ok(landscapes.has(s), 'only what the worker has built is sent')
        const there = sent === m.fieldKey(s)
        sent = m.fieldKey(s)
        return there
      },
      syncTerrain(s) {
        if (m.fieldKey(s) === area) return
        if (!landscapes.has(s)) onPage++
        area = m.fieldKey(s)
      },
      render(_output, _camera, _sim, s) {
        assert.equal(m.fieldKey(s), area, 'water and rock come from the same settings')
        if (seen.at(-1) !== s.basin) seen.push(s.basin)
      },
    })
    let now = 0
    const frame = () => {
      now += 16
      lab.animate(now)
    }
    const finish = async () => {
      jobs.at(-1)[1]()
      await new Promise(setImmediate)
      const before = seen.length
      frame()
      assert.equal(seen.length, before, 'the old ground stays while the new one is sent')
      frame()
    }
    frame()
    const { basin } = lab.settings
    const drag = (n) => {
      shell.change({ detail: { basin: basin + n } })
      frame()
    }
    for (const n of [1, 2, 3]) drag(n)
    if (!works) {
      assert.deepEqual(seen, [0, 1, 2, 3].map((n) => basin + n))
      assert.equal(onPage, 3)
      continue
    }
    assert.deepEqual(seen, [basin])
    await finish()
    assert.deepEqual(seen, [basin, basin + 1])
    for (const n of [4, 5]) drag(n)
    await finish()
    assert.deepEqual(seen, [basin, basin + 1, basin + 3])
    await finish()
    assert.deepEqual(seen, [basin, basin + 1, basin + 3, basin + 5])
    assert.deepEqual(jobs.map(([value]) => value), [basin + 1, basin + 3, basin + 5])
    assert.equal(onPage, 0)
    // Another scene ends the drag at once.
    drag(6)
    assert.ok(lab.following)
    // A snapshot carries the newest settings, so it shows that landscape.
    const { following } = lab
    lab.capture = { cancel() {} }
    assert.equal(lab.settingsToDraw(), lab.settings)
    Object.assign(lab, { capture: undefined, following })
    lab.settings = { ...lab.settings, basin }
    frame()
    assert.equal(lab.following, undefined)
    await finish()
  }
})

// A worker and a graphics card in slow motion, for edits of the ground.
function groundworks(t, scene = {}) {
  const { build } = landscapes.worker, { Worker } = globalThis
  t.after(() => {
    landscapes.worker.build = build
    landscapes.cache.clear()
    landscapes.current = landscapes.next = undefined
    if (Worker === undefined) delete globalThis.Worker
    else globalThis.Worker = Worker
  })
  landscapes.cache.clear()
  globalThis.Worker = class {}
  const { shell, lab } = controller(), empty = { byteLength: 0 }, jobs = [], { renderer } = lab.stage
  Object.assign(lab.settings, scene)
  landscapes.worker.build = (settings) => new Promise((resolve) => {
    jobs.push([m.fieldKey(settings), () => resolve({
      vertices: { buffer: empty }, terrain: { heights: empty }, field: { values: empty }, architecture: { bounds: empty },
    })])
  })
  // Only the ground of this scene is asked for.
  lab.suggestedScene = () => undefined
  // A frame that throws says why.
  lab.fail = (error) => { throw error }
  const works = { shell, lab, jobs, area: m.fieldKey(lab.settings), drawn: [], onPage: 0, pieces: 2 }
  let sent, pieces, plain = m.plainKey(lab.settings)
  Object.assign(renderer, {
    matches: (s) => m.fieldKey(s) === works.area,
    carries: (s) => m.plainKey(s) === plain,
    bring(s) {
      if (sent !== m.fieldKey(s)) [sent, pieces] = [m.fieldKey(s), works.pieces]
      return pieces-- <= 0
    },
    syncTerrain(s) {
      if (m.fieldKey(s) === works.area || (renderer.keepsLand && renderer.carries(s))) return
      if (!landscapes.has(s)) works.onPage++
      works.area = m.fieldKey(s)
      plain = m.plainKey(s)
    },
    render(_output, _camera, _sim, s) {
      if (!renderer.keepsLand) assert.equal(m.fieldKey(s), works.area, 'water and rock come from the same settings')
      works.drawn.push(s)
    },
  })
  const { observeArea } = lab.chain
  lab.chain.observeArea = function (s, ...rest) {
    if (!renderer.keepsLand) assert.equal(m.fieldKey(s), works.area, 'the echo comes from the ground on screen')
    return observeArea.call(this, s, ...rest)
  }
  let now = 0
  works.frames = (count = 1) => {
    for (let i = 0; i < count; i++) {
      now += 16
      lab.animate(now)
    }
  }
  works.built = async (job = jobs.at(-1)) => {
    job[1]()
    await new Promise(setImmediate)
  }
  works.edit = (detail) => {
    shell.change({ detail })
    works.frames()
  }
  works.frames()
  return works
}

test('a drag back over ground that is known shows each land once, and Undo ends on the old one', async (t) => {
  const works = groundworks(t), { lab, frames } = works, { opening } = lab.settings
  const values = () => works.drawn.map((s) => s.opening).filter((v, i, all) => v !== all[i - 1])
  works.edit({ opening: opening + .1 })
  works.edit({ opening: opening + .2 })
  await works.built()
  frames(4)
  assert.deepEqual(values(), [opening, opening + .1])
  // The second is on its way. The hand goes back to the first and on to the start.
  works.edit({ opening: opening + .1 })
  assert.equal(lab.following, undefined, 'it is there')
  await works.built()
  works.edit({ opening })
  await works.built()
  frames(4)
  assert.equal(lab.following, undefined)
  assert.deepEqual(values(), [opening, opening + .1, opening])
  assert.equal(works.area, m.fieldKey(lab.settings))
  assert.equal(works.onPage, 0)
})

test('edited ground that lost its place in the line to another scene is asked for again', async (t) => {
  const works = groundworks(t), { lab, frames, jobs } = works, { opening, terrainSeed } = lab.settings
  const [one, two] = [1, 2].map((more) => ({ ...lab.settings, terrainSeed: terrainSeed + more }))
  // A tour has its next scene built, and then asks for another one in place of the edited ground.
  landscapes.request(one)
  works.edit({ opening: opening + .1 })
  landscapes.request(two)
  await works.built()
  frames(3)
  assert.equal(works.onPage, 0, 'the page does not build it')
  await works.built()
  frames()
  assert.deepEqual(jobs.map(([key]) => key), [one, two, lab.settings].map(m.fieldKey))
  await works.built()
  frames(5)
  assert.deepEqual([works.onPage, works.area, lab.following], [0, m.fieldKey(lab.settings), undefined])
  // A worker that gives nothing is asked once more, and then the page builds it.
  landscapes.worker.build = async () => { jobs.push([]) }
  const { length } = jobs
  works.edit({ opening: opening + .3 })
  for (let i = 0; i < 4; i++) {
    await new Promise(setImmediate)
    frames()
  }
  assert.deepEqual([jobs.length - length, works.onPage, works.area], [2, 1, m.fieldKey(lab.settings)])
})

test('a new color while the ground is being built goes with it, also in a pause', async (t) => {
  const works = groundworks(t), { lab, frames } = works, { opening, exposure } = lab.settings
  lab.sim.paused = true
  works.edit({ opening: opening + .1 })
  works.edit({ exposure: exposure + .1 })
  frames(3)
  assert.equal(works.onPage, 0, 'the page does not build it')
  assert.match(lab.beginPhoto(), /finish loading/, 'Photo would show the old ground')
  await works.built()
  frames(5)
  assert.equal(works.onPage, 0)
  const last = works.drawn.at(-1)
  assert.deepEqual([last.opening, last.exposure], [opening + .1, exposure + .1])
  assert.equal(lab.beginPhoto(), undefined)
  lab.endPhoto()
})

test('an LFO that stops the river of a mud flat gets its loose stones from the worker', async (t) => {
  const works = groundworks(t, { region: 'Mud flats', flow: 6, routes: { flow: 1 }, shapeA: 'Square', depthA: 100, rateA: 1 })
  const { lab, drawn, frames } = works, wet = m.fieldKey({ ...lab.settings, flow: 6 }), dry = m.fieldKey({ ...lab.settings, flow: 0 })
  assert.notEqual(wet, dry)
  frames(130)
  assert.deepEqual([...new Set(drawn.map((s) => s.flow === 0))].sort(), [false, true], 'the river stops and runs')
  assert.equal(works.onPage, 0)
  assert.equal(works.jobs.length, 1, 'asked once')
  // The land that stands is the one nobody has to build.
  const [[asked]] = works.jobs, stood = works.area
  assert.deepEqual([asked, stood].sort(), [wet, dry].sort())
  await works.built()
  const seen = new Set
  for (let i = 0; i < 130; i++) {
    frames()
    seen.add(works.area)
  }
  assert.deepEqual([...seen].sort(), [wet, dry].sort())
  assert.equal(works.onPage, 0)
})

test('another place comes as a whole, with no ground from the drag before it', async (t) => {
  const works = groundworks(t), { lab, jobs, frames } = works, { opening, region } = lab.settings
  works.edit({ opening: opening + .1 })
  const [dragged] = jobs
  works.edit({ region: 'Pyramids' })
  assert.ok(lab.switching)
  const before = works.drawn.length
  await works.built(dragged)
  frames(3)
  assert.equal(works.drawn.length, before, 'the last picture stands')
  await works.built()
  frames(3)
  assert.ok(works.drawn.slice(0, before).every((s) => s.region === region))
  assert.ok(works.drawn.length > before)
  assert.ok(works.drawn.slice(before).every((s) => s.region === 'Pyramids'))
  assert.equal(works.onPage, 0)
})

test('Previous takes back a press of Next that has not begun', async (t) => {
  await t.test('while the first landscape loads', async (t) => {
    const tour = slowTour(t)
    tour.press(1, 1, 1, -1)
    assert.deepEqual(await tour.settle(), { cuts: 0, seen: [0, 1, 2] })
  })
  await t.test('from a scene in the middle', async (t) => {
    const tour = slowTour(t, { from: 2 })
    tour.press(1, 1, -1)
    assert.deepEqual(await tour.settle(), { cuts: 0, seen: [2, 3] })
  })
  await t.test('during a morph', async (t) => {
    const tour = slowTour(t)
    tour.press(1)
    await tour.built()
    watchMorph(tour.shell, tour.lab, 'flow', 60)
    assert.ok(tour.shell.track.active)
    tour.press(1, 1, -1)
    assert.deepEqual(await tour.settle(), { cuts: 0, seen: [0, 1, 2] })
  })
  await t.test('after more presses than there are scenes', async (t) => {
    const tour = slowTour(t, { scenes: 3 })
    tour.press(1, 1, 1, 1, 1, -1)
    assert.deepEqual(await tour.settle(), { cuts: 0, seen: [0, 1] })
  })
})

/** What a template binds to a name, such as '.value' or '@input'. */
const bound = ({ strings, values }, name) => values[strings.findIndex((text) => text.endsWith(`${name}=`))]

test('Previous during a transition returns to the scene it is leaving', async (t) => {
  await t.test('while the landscape loads', (t) => {
    const { shell, lab, press } = slowTour(t, { from: 2 })
    press(1)
    assert.ok(shell.tour.departing)
    press(-1)
    assert.deepEqual([lab.index, shell.tour.position, shell.tour.departing], [2, 2, false])
  })
  await t.test('during a morph', async (t) => {
    const { shell, lab, press, built } = slowTour(t, { from: 2 })
    press(1)
    await built()
    watchMorph(shell, lab, 'flow', 60)
    assert.ok(shell.track.active)
    press(-1)
    assert.deepEqual([lab.index, shell.tour.position, shell.tour.departing], [2, 2, false])
    press(-1)
    assert.equal(shell.tour.position, 1, 'at rest it goes back one')
  })
  await t.test('after taking back a press that was waiting', (t) => {
    const { shell, lab, press } = slowTour(t)
    press(1, 1, -1, -1)
    assert.deepEqual([lab.index, shell.tour.position, shell.tour.departing], [0, 0, false])
  })
  await t.test('while paused', (t) => {
    const { shell, lab, press } = slowTour(t, { from: 2 })
    press(1)
    lab.sim.paused = true
    press(-1)
    assert.deepEqual([lab.index, shell.tour.position, shell.tour.departing], [2, 2, false])
  })
  await t.test('with the button, from the first scene', (t) => {
    const { shell, press } = slowTour(t)
    const disabled = () => {
      const find = (part) => {
        if (Array.isArray(part)) return part.map(find).find((found) => found !== undefined)
        if (!part?.strings) return
        if (bound(part, 'aria-label') === 'Previous cue') return bound(part, '?disabled')
        return find(part.values)
      }
      return find(shell.render())
    }
    assert.equal(disabled(), true)
    press(1)
    assert.equal(disabled(), false)
  })
})

test('a press while paused counts the presses that were waiting', async (t) => {
  for (const [title, options, step, scene] of [
    ['Next goes where they lead', {}, 1, 3],
    ['Previous goes one scene less', {}, -1, 2],
    ['a loop goes on from its first scene', { scenes: 4, from: 2, loop: true }, 1, 1],
  ]) await t.test(title, (t) => {
    const { shell, lab, press } = slowTour(t, options)
    press(1, 1, 1)
    lab.sim.paused = true
    press(step)
    assert.deepEqual([lab.index, shell.tour.position, shell.tour.departing], [scene, scene, false])
  })
})

for (const mode of ['Soft morph', 'Fade']) {
  test(`rapid presses build the last scene while a ${mode} lands the one before it`, async (t) => {
    const tour = slowTour(t, { mode })
    const { shell, lab, asked } = tour
    tour.press(1, 1, 1)
    watchMorph(shell, lab, 'flow', 6)
    assert.deepEqual(asked, [1], 'the worker still builds the first one')
    await tour.built()
    let frames = 0
    while (asked.length < 2) {
      watchMorph(shell, lab, 'flow', 1)
      assert.ok(shell.track.active, 'requested only after landing')
      frames++
    }
    // Finish the last scene as early as it can be. A cache that holds one
    // landscape must not lose the one that is still to be drawn.
    await tour.built()
    assert.equal(frames === 1, m.isBlend(mode))
    assert.deepEqual(await tour.settle(), { cuts: 0, seen: mode === 'Fade' ? [1, 3] : [0, 1, 3] })
    assert.deepEqual([asked, tour.missing], [[1, 3], 0])
  })
}

test('each press during a morph builds the scene it leads to', async (t) => {
  const tour = slowTour(t)
  const { shell, lab, asked } = tour
  tour.press(1)
  await tour.built()
  watchMorph(shell, lab, 'flow', 6)
  for (const [step, scene] of [[1, 2], [1, 3], [-1, 2]]) {
    tour.press(step)
    watchMorph(shell, lab, 'flow', 1)
    assert.equal(asked.at(-1), scene)
    await tour.built()
  }
  assert.deepEqual(await tour.settle(), { cuts: 0, seen: [0, 1, 2] })
})

test('Next at the end of a tour lands on the last scene and stops there', () => {
  const { shell, lab } = controller()
  lab.stage.transition = lab.stage.prepare = () => {}
  const cues = m.presets.slice(0, 2).map(({ name }) => ({ scene: name, mode: 'Soft morph', hold: 30, out: 4, in: 4 }))
  shell.tour = new m.TourPlayer({ name: 'Short', loop: false, cues })
  shell.stepCue(1)
  watchMorph(shell, lab, 'flow', 30)
  for (let i = 0; i < 4; i++) shell.stepCue(1)
  const end = watchMorph(shell, lab, 'flow', 90)
  assert.deepEqual([end.cuts, lab.index, shell.tour.position, shell.tour.departing], [0, 1, 1, false])
})

test('Next during a scene morph continues from where the morph is heading', () => {
  const { shell, lab } = controller()
  lab.stage.transition = lab.stage.prepare = () => {}
  lab.index = 0
  lab.settings = m.preset(0)
  shell.morphTo(6, { mode: 'Soft morph', hold: 0, out: 3, in: 3 })
  watchMorph(shell, lab, 'flow', 45)
  assert.ok(shell.track.active)
  shell.stepScene(1)
  const landing = watchMorph(shell, lab, 'flow', 60)
  assert.deepEqual([landing.cuts, landing.seen], [0, [0, 6]])
  assert.equal(shell.destination, 7)
  const rest = watchMorph(shell, lab, 'flow', 6 * 60 + 5)
  assert.deepEqual([rest.cuts, rest.seen, shell.destination], [0, [6, 7], null])
})

// In these tours every scene rests for a second and every change takes one.
// None of them has lightning.
const calmly = (index) => ({ ...m.preset(index), lightning: 0 })
const briefly = (name, from, to, loop = true) => ({
  name,
  loop,
  cues: m.presets.slice(from, to).map((preset, i) => (
    { scene: preset.name, mode: 'Soft morph', hold: 1, out: 0.5, in: 0.5, settings: calmly(from + i) }
  )),
})
const [short, long] = [briefly('Short', 0, 2), briefly('Long', 4, 7)]
function watching(tour, next) {
  const { shell, lab } = controller()
  lab.stage.transition = lab.stage.prepare = () => {}
  shell.canvas.focus = () => {}
  lab.index = 20
  lab.settings = m.preset(20)
  if (tour) shell.openTour(tour)
  if (next) shell.playNext(next)
  return {
    shell,
    lab,
    run(seconds) {
      const { cuts, seen } = watchMorph(shell, lab, 'flow', Math.round(seconds * 60))
      return cuts ? 'cut' : seen.join(' ')
    },
    get now() { return [shell.tour?.tour.name, shell.tour?.position, shell.tour?.follow?.tour.name] },
  }
}

test('canvas throws stay with their original scene when a tour advances', () => {
  const tour = watching(short), hand = touchTool(tour.lab)
  hand.down(1)
  tour.run(2.1)
  assert.equal(tour.lab.index, 1)
  hand.up(1)
  assert.equal(tour.lab.sim.bodies.length, 0)
})

test('a waiting tour follows the last scene as if both were one tour, with Loop on or off', () => {
  for (const loop of [true, false]) {
    for (const scenes of [1, 3]) {
      for (const dt of [1 / 60, 0.173]) {
        const first = briefly('First', 0, scenes, loop)
        // It ends in another morph, which must not lead in.
        const next = { ...long, cues: long.cues.with(-1, { ...long.cues.at(-1), mode: 'Cascade morph', out: 3, in: 3 }) }
        const both = [watching(first, next), watching({ ...first, loop: true, cues: [...first.cues, ...next.cues] })]
        for (let time = 0; time < 2 * scenes + 4.8; time += dt) {
          const [a, b] = both.map(({ shell, lab }) => {
            shell.advanceTour(dt)
            return [lab.index, lab.settings.flow.toFixed(9), shell.track.active || shell.tour.elapsedHold.toFixed(9)]
          })
          assert.deepEqual(a, b, `${scenes} scenes, Loop ${loop}, ${time.toFixed(2)} s`)
        }
        assert.deepEqual(both[0].now, ['Long', 2, undefined])
      }
    }
  }
})

test('Hold and Back keep a tour waiting, and Next on the last scene lets it in', () => {
  const made = watching(short, long)
  const { shell, run } = made
  shell.holdTour()
  assert.equal(run(9), '0')
  shell.stepCue(1)
  assert.equal(run(9), '0 1')
  shell.stepCue(-1)
  assert.deepEqual([run(9), made.now], ['0', ['Short', 0, 'Long']])
  shell.stepCue(1)
  run(1.1)
  shell.stepCue(1)
  assert.deepEqual(made.now, ['Long', 0, undefined], 'the toolbar names the tour at once')
  assert.deepEqual([run(9), shell.tour.held], ['1 4', true])
})

test('extra presses of Next stop at the first scene of the tour that waited', () => {
  const made = watching(short, long)
  made.run(1.5)
  for (let i = 0; i < 4; i++) made.shell.stepCue(1)
  assert.deepEqual([made.run(2.2), made.now], ['0 1 4', ['Long', 0, undefined]])
  // The next press belongs to the new tour, even while it flows in.
  const other = watching(short, long)
  other.shell.jumpToCue(1)
  other.shell.stepCue(1)
  other.run(0.2)
  other.shell.stepCue(1)
  assert.deepEqual([other.run(2), other.now], ['1 4 5', ['Long', 1, undefined]])
})

test('while paused, Next on the last scene cuts to the tour that waits', () => {
  const made = watching(short, long)
  made.lab.sim.paused = true
  for (const now of [['Short', 1, 'Long'], ['Long', 0, undefined], ['Long', 1, undefined]]) {
    made.shell.stepCue(1)
    assert.deepEqual(made.now, now)
  }
  assert.equal(made.lab.index, 5)
})

test('a tour chosen on the way back to the first scene waits for another round', () => {
  const made = watching(short)
  made.run(3.5)
  made.shell.playNext(long)
  assert.deepEqual([made.run(2), made.now], ['1 0', ['Short', 0, 'Long']])
  assert.equal(made.run(4), '0 1 4')
  const paused = watching(short)
  paused.run(3.5)
  paused.shell.playNext(long)
  paused.lab.sim.paused = true
  paused.shell.stepCue(1)
  assert.deepEqual(paused.now, ['Short', 0, 'Long'])
})

test('while paused on the way back to the first scene, Next cuts to it, whatever follows the tour by now', () => {
  for (const follow of [{ loop: true }, { loop: false }, { loop: false, after: {} }]) {
    const { shell, lab, run } = watching(short)
    run(3.5)
    assert.ok(shell.tour.wrapping)
    shell.followTour({ ...shell.tour.tour, ...follow })
    run(0.1)
    lab.sim.paused = true
    shell.stepCue(1)
    assert.deepEqual([shell.tour.tour.name, shell.tour.position, lab.index, shell.tour.departing], ['Short', 0, 0, false], JSON.stringify(follow))
    shell.stepCue(1)
    assert.equal(lab.index, 1)
  }
})

test('a tour comes in with a morph, whatever ends the one before it', () => {
  for (const mode of Object.keys(m.transitions)) {
    const last = { scene: m.presets[0].name, mode, hold: 1, out: 1, in: 1, punch: 8, flash: 1 }
    const join = m.joinTours(calmly(0), calmly(1), false, { name: mode, loop: true, cues: [last] })
    assert.ok(join.mode.endsWith('morph') && join.out + join.in > 0, mode)
    assert.equal(join.mode === mode && join.out === 1, mode.endsWith('morph'))
  }
})

// A mapping of lightning waits for an oscillator that is off. It stays dark by
// itself, and flashes on the way to a scene that turns the oscillator up.
const dark = { ...calmly(0), routes: {}, depthA: 0 }
const primed = { ...dark, routes: { lightning: 1 } }
const waking = { ...dark, depthA: 80 }
const showing = (name, ...scenes) => ({ name, loop: true, cues: scenes.map((settings) => ({ ...short.cues[0], settings })) })

test('a tour fades in where a morph from the scene on screen would flash', () => {
  const next = showing('Next', waking, dark)
  const enters = (own, start) => {
    const { shell, lab, run } = watching()
    let way
    lab.settings = own
    lab.stage.transition = ({ mode, settings, target }) => {
      if (target.depthA) way ??= mode
      assert.ok(!m.sceneFlashes(settings), 'no frame has lightning')
    }
    start(shell)
    run(9)
    assert.equal(shell.tour.tour.name, 'Next')
    return way
  }
  const after = (...scenes) => (shell) => {
    shell.openTour(showing('Before', ...scenes))
    shell.playNext(next)
  }
  const play = (shell) => shell.playTour(next)
  assert.deepEqual([enters(dark, play), enters(primed, play)], ['Soft morph', 'Fade'])
  assert.deepEqual([enters(dark, after(primed, dark)), enters(dark, after(dark, primed))], ['Soft morph', 'Fade'])
  // Four presses pass over the last two scenes, so the second one leads in.
  assert.equal(enters(dark, (shell) => {
    after(dark, primed, dark, dark)(shell)
    for (let i = 0; i < 4; i++) shell.stepCue(1)
  }), 'Fade')
  // Lightning in either scene counts as well.
  for (const pair of [[dark, waking], [primed, dark]]) assert.equal(m.joinTours(...pair, false).mode, 'Soft morph')
  const storm = { ...dark, lightning: 50 }
  for (const pair of [[storm, dark], [dark, storm]]) assert.equal(m.joinTours(...pair, false), m.defaultSlides)
})

test('only the last tour chosen waits, and none after another choice, Stop or Play', () => {
  const made = watching(short, long)
  const { shell, lab, run } = made
  shell.playNext(briefly('Other', 8, 10))
  assert.deepEqual(made.now, ['Short', 0, 'Other'])
  shell.followTour({ ...shell.tour.tour, loop: true })
  assert.equal(run(7), '0 1 0 1', 'Loop goes on')
  shell.playNext(long)
  shell.jumpToCue(1)
  let dropped = 0
  lab.stage.cancel = () => dropped++
  shell.followTour({ ...shell.tour.tour, loop: false })
  assert.deepEqual([dropped, shell.tour.next], [1, undefined], 'the scene being prepared is let go')
  run(2)
  assert.equal(shell.tour, null, 'the tour ends')
  for (const end of [() => shell.stopTour(), () => shell.playTour(short), () => shell.load(3)]) {
    shell.openTour(short)
    shell.playNext(long)
    end()
    assert.equal(shell.tour?.follow, undefined)
  }
})

test('a tour chosen late is built while the scene on screen runs on', async (t) => {
  const made = slowTour(t, { scenes: 2, from: 1, loop: true })
  const { shell, lab } = made
  shell.tour.seek(1, 29.99)
  shell.playNext(long)
  shell.advanceTour(0.19)
  const waiting = watchMorph(shell, lab, 'flow', 60)
  assert.deepEqual([waiting.cuts, waiting.seen, shell.track.active, made.asked], [0, [1], false, [4]])
  await made.built()
  let cuts = 0
  while (shell.tour.departing) cuts += watchMorph(shell, lab, 'flow', 1).cuts
  assert.deepEqual([cuts, lab.index, made.missing], [0, 4, 0])
  assert.ok(shell.tour.elapsedHold < 0.02, 'all of its first scene is left')
})

/** Saved tours and follow actions, as the browser keeps them. */
function shelf(t, ...saved) {
  const kept = new Map()
  globalThis.localStorage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, text) => { kept.set(key, text) } }
  t.after(() => delete globalThis.localStorage)
  const save = (...tours) => kept.set('cascade.tours.v1', tours.reduce(m.saveTour, null))
  save(...saved)
  return { kept, save }
}
/** A follow action of version 1.5, which could name the tour that follows. */
const leading = (tour, name) => ({ ...tour, loop: false, after: { tour: name, saved: true } })

test('a tour stops, loops or leads to a random one', () => {
  const ends = (follow) => {
    const made = watching({ ...short, ...follow })
    return [made.run(12), made.now[0], made.shell.message]
  }
  assert.deepEqual(ends({ loop: false }), ['0 1', undefined, 'Short'])
  assert.deepEqual(ends({ loop: true }).slice(0, 2), ['0 1 0 1 0 1 0', 'Short'])
  const { shell, lab, run } = watching({ ...short, loop: false, after: {} })
  run(4.5)
  assert.ok(m.tours.some(({ name }) => name === shell.tour.tour.name))
  assert.deepEqual([m.followAction(shell.tour.tour), shell.message], ['Random', shell.tour.tour.name])
  assert.equal(m.presets[lab.index].name, shell.tour.tour.cues[0].scene)
})

test('a tour keeps its follow action where it is kept itself', (t) => {
  const { kept } = shelf(t, short)
  const own = () => m.tourShelf(kept.get('cascade.tours.v1')).tours.find(({ name }) => name === 'Short')
  const [first] = m.tours
  const { shell } = watching(short)
  const morph = { mode: 'Fade', out: 2, in: 2 }
  shell.followTour({ ...short, loop: false, after: { morph } })
  assert.deepEqual([shell.tour.tour.after.morph.mode, own().after.morph.mode, own().loop], ['Fade', 'Fade', false])
  // A built-in one, not on screen.
  shell.followTour({ ...first, loop: false })
  assert.deepEqual([shell.tour.tour.name, first.loop], ['Short', true], 'the library stays')
  assert.deepEqual(JSON.parse(kept.get('cascade.tour-follow.v1'))[first.name], { loop: false })
  // Someone else's, only opened here.
  const now = () => ['cascade.tours.v1', 'cascade.tour-follow.v1'].map((key) => kept.get(key))
  const before = now()
  const theirs = watching({ ...long, shared: true })
  theirs.shell.followTour({ ...long, loop: false })
  assert.deepEqual([theirs.shell.tour.tour.loop, now()], [false, before])
  // One that came at random leads elsewhere this one time.
  const random = watching({ ...short, loop: false, after: {} })
  random.run(4.5)
  random.shell.followTour({ ...random.shell.tour.tour, after: undefined })
  assert.deepEqual([m.followAction(random.shell.tour.tour), now()], ['Stop', before])
  random.shell.advanceTour(0)
  assert.equal(random.shell.tour.follow, undefined)
})

test('a built-in tour started from another window keeps the follow action chosen for it', (t) => {
  shelf(t)
  const macros = library.find((tour) => tour.openMacros)
  const { shell } = watching()
  shell.followTour({ ...macros, loop: false })
  shell.startTour({ detail: macros })
  assert.deepEqual([shell.tour.tour.name, m.followAction(shell.tour.tour)], [macros.name, 'Stop'])
  shell.stopTour()
  // The button in Explorer and Input holds the tour as written, not the one in the list.
  shell.followTour({ ...library.find(({ name }) => name === m.musicTour.name), loop: false, after: {} })
  shell.startTour({ detail: m.musicTour })
  assert.deepEqual([shell.tour.tour.name, m.followAction(shell.tour.tour)], [m.musicTour.name, 'Random'])
})

test('the title belongs to the start of a tour, and goes from one tour to the next', (t) => {
  shelf(t)
  const intro = (text) => ({ ...m.plainLook, text })
  const [first, second] = [m.withIntro(short, intro('One')), m.withIntro(long, intro('Two'))]
  const { shell, lab, run } = watching(first)
  const seen = []
  const look = () => {
    const { start, intro: title } = shell.titles.read()
    if (start !== seen.at(-1)?.start) seen.push({ start, text: title?.text })
    return start
  }
  const began = look()
  assert.ok(began)
  for (const step of [() => run(5), () => shell.jumpToCue(1), () => shell.stepCue(-1), () => shell.holdTour(), () => shell.holdTour()]) {
    step()
    assert.equal(look(), began, 'not at a later stop, nor on another lap')
  }
  shell.playNext(second)
  run(4)
  assert.notEqual(look(), began)
  shell.stopTour()
  look()
  shell.load(3)
  look()
  shell.playTour(first)
  look()
  assert.deepEqual(seen.map(({ text }) => text), ['One', 'Two', undefined, 'One'])
  // From the marker of the editor, a title only at the very beginning.
  const play = (index, offset) => {
    shell.playFromMarker({ detail: { tour: second, index, offset } })
    return !!look()
  }
  assert.deepEqual([play(0, 0), play(0, 0.4), play(1, 0)], [true, false, false])
  // Dragged there while the scene is paused, it waits until the tour runs.
  shell.playFromMarker({ detail: { tour: second, index: 0, offset: 0, paused: true } })
  assert.deepEqual([!!look(), shell.titles.read().paused], [true, true])
  shell.pause()
  assert.equal(shell.titles.read().paused, false)
  seen.length = 0
  // A tour in the middle goes on without one after a reload. One that waits still has its title to come.
  const again = watching()
  again.shell.restoreSession(shell.snapshot())
  assert.deepEqual([again.shell.tour.tour.intro.text, again.shell.titles.read().start], ['Two', undefined])
  shell.stopTour()
  shell.cueTour({ detail: first })
  assert.equal(look(), undefined)
  shell.startFromLibrary({ detail: first })
  assert.ok(look())
  assert.equal(lab.ready, true)
})

test('a built-in tour with another title keeps the follow action chosen for it', (t) => {
  const [first] = m.tours
  const { kept } = shelf(t, first)
  const { shell } = watching(m.withIntro(first, { ...m.plainLook, text: 'Another' }))
  shell.followTour({ ...shell.tour.tour, loop: false })
  assert.deepEqual([shell.tour.tour.loop, shell.tour.tour.intro.text], [false, 'Another'])
  assert.equal(JSON.parse(kept.get('cascade.tour-follow.v1'))[first.name].loop, false)
  const [own] = m.tourShelf(kept.get('cascade.tours.v1')).tours
  assert.deepEqual([own.loop, own.intro], [false, undefined], 'the saved one keeps its own title, which is none')
})

test('a built-in tour saved with another title has a row of its own in Tours', (t) => {
  const [first] = library, own = m.withIntro(first, { ...m.plainLook, text: 'Mine' })
  const { kept } = shelf(t, own)
  const [saved] = m.tourShelf(kept.get('cascade.tours.v1')).tours
  assert.equal(findTour(own).intro.text, 'Mine')
  assert.deepEqual([findTour(own, [saved]), findTour(first, [saved])], [saved, first])
  // With a follow action or title that nobody saved, it is still found.
  assert.equal(findTour({ ...own, loop: false }, [saved]).name, first.name)
  const list = new TourLibrary(), picked = []
  list.dispatchEvent = ({ type, detail }) => picked.push([type, detail.intro?.text])
  list.activeTour = saved
  list.willUpdate(new Map([['activeTour', undefined]]))
  assert.ok(list.saved.includes(list.source), 'the row of the saved one is marked')
  list.select({ detail: first })
  assert.deepEqual([list.source, picked], [first, [['cue-tour', undefined]]], 'and the other one can be picked')
})

test('another title is work of your own until it is saved, and another follow action is not', (t) => {
  const [first] = library, own = m.withIntro(first, { ...m.plainLook, text: 'Mine' })
  const { save } = shelf(t)
  const { shell } = watching()
  const worked = (tour) => {
    shell.tour = new m.TourPlayer(tour)
    return shell.sharingHost.worked()
  }
  assert.deepEqual([worked(first), worked({ ...first, loop: !first.loop }), worked(own), worked({ ...own, shared: true })], [false, false, true, false])
  save(own)
  assert.deepEqual([worked(own), worked({ ...own, loop: !own.loop })], [false, false])
})

test('choosing the title or follow action that is there already is no step', () => {
  const first = m.withIntro(library[0], { ...m.plainLook, text: 'First' }), editor = new TourEditor()
  editor.source = first
  editor.willUpdate(new Map())
  editor.replace(m.withIntro(first, undefined), true)
  editor.follow({ loop: !first.loop })
  editor.history(true)
  const steps = () => [editor.past.length, editor.future.length, editor.draft === editor.source, !!editor.gesture]
  const before = steps()
  assert.equal(before[1], 1, 'there is a step to redo')
  editor.follow({ loop: first.loop, after: undefined })
  assert.deepEqual(steps(), before)
  editor.replace(first, true)
  const opened = steps()
  editor.introduce({ detail: { ...first.intro } })
  editor.introduce({ detail: { place: undefined, ...first.intro } })
  editor.follow({ loop: first.loop })
  assert.deepEqual(steps(), opened)
  const plain = { ...m.plainLook, text: 'Plain' }
  editor.introduce({ detail: plain })
  editor.finish()
  const { length } = editor.past
  editor.introduce({ detail: { ...plain, place: undefined } })
  assert.equal(editor.past.length, length)
  // Morph settings are part of a follow action.
  editor.follow({ loop: false, after: {} })
  editor.follow({ loop: false, after: { morph: undefined } })
  assert.equal(editor.past.length, length + 1)
  editor.follow({ loop: false, after: { morph: { mode: 'Fade', out: 2, in: 2 } } })
  assert.equal(editor.past.length, length + 2)
})

test('a new tour does not take the look of the title before it', () => {
  const editor = new TourEditor()
  const large = m.withIntro(short, { text: 'Large', style: 'motel', place: 'Top', size: 'Large', hold: 4 })
  const update = (tour) => {
    const before = editor.draft
    editor.draft = tour
    editor.willUpdate(new Map([['draft', before]]))
  }
  update(large)
  update(m.withIntro(large, undefined))
  update({ ...editor.draft, name: 'Renamed' })
  editor.toggleLeadIn()
  assert.deepEqual(editor.draft.intro, { ...large.intro, text: 'Renamed' })
  update(structuredClone(m.withIntro(long, undefined)))
  editor.toggleLeadIn()
  assert.deepEqual(editor.draft.intro, { ...m.plainLook, text: long.name })
})

test('a built-in tour saved under its own name keeps one follow action for both', (t) => {
  const [first] = m.tours
  const { kept } = shelf(t, briefly('Above', 0, 2), { ...first, loop: false }, briefly('Below', 0, 2))
  const { shell } = watching()
  shell.followTour({ ...first, loop: false, after: {} })
  const names = m.tourShelf(kept.get('cascade.tours.v1')).tours
  assert.deepEqual(names.map((tour) => [tour.name, m.followAction(tour)]), [['Below', 'Loop'], [first.name, 'Random'], ['Above', 'Loop']], 'in its place')
  assert.deepEqual(JSON.parse(kept.get('cascade.tour-follow.v1'))[first.name], { loop: false, after: {} })
})

test('the change into the next tour is what someone set, unless it would flash', () => {
  const morph = { mode: 'Cascade morph', out: 2, in: 3, warp: 11 }
  const join = (set, calm = false, pair = [calmly(0), calmly(1)]) => m.joinTours(...pair, calm, { ...short, loop: false, after: { morph: { ...morph, ...set } } })
  assert.deepEqual(join(), { hold: 0, ...morph })
  assert.equal(join({}, true), m.defaultSlides, 'reduced motion')
  assert.equal(join({}, false, [primed, waking]), m.defaultSlides, 'lightning on the way')
  assert.equal(join({ mode: 'Cut', cutFlash: 60 }), m.defaultSlides)
  assert.equal(join({ mode: 'Fade', fadeLight: 90, out: 0.2, in: 0.2 }), m.defaultSlides)
  for (const mode of Object.keys(m.transitions)) for (const [out, enter] of [[0, 0], [0.5, 0.5]]) {
    const { shell, run } = watching({ ...short, loop: false, after: { morph: { mode, out, in: enter } } })
    run(7)
    assert.notEqual(shell.tour.tour.name, 'Short', `${mode}, ${out} s`)
    assert.ok(!shell.tour.entering)
  }
})

test('sixty random tours in a row: none twice within twenty, none that flashes, the volume untouched', () => {
  const morph = { mode: 'Cascade morph', out: 0.4, in: 0.4 }
  const { shell, lab, run } = watching({ ...short, loop: false, after: { morph } })
  lab.audio.enabled = true
  lab.settings = { ...lab.settings, audioLevel: 23 }
  const names = ['Short']
  for (let i = 0; i < 60; i++) {
    shell.presenting = i % 2 === 1
    shell.jumpToCue(shell.tour.tour.cues.length - 1)
    shell.stepCue(1)
    for (let wait = 0; wait < 60 && (shell.tour.entering || shell.tour.tour.name === names.at(-1)); wait++) assert.notEqual(run(0.1), 'cut')
    const { tour } = shell.tour
    assert.ok(!names.slice(-20).includes(tour.name) && !m.tourFlashes(tour), tour.name)
    assert.deepEqual([tour.after, shell.message, lab.settings.audioLevel], [{ morph }, tour.name, 23])
    names.push(tour.name)
  }
  assert.equal(shell.randomTours.length, 20)
})

test('a follow action travels in links and files, and older ones open as before', async () => {
  const after = { morph: { mode: 'Soft morph', out: 2, in: 1, warp: 12 } }
  const open = async (tour) => m.readTour(new URL(await m.tourURL(tour, 'https://example.com/')).hash)
  for (const follow of [{ loop: true }, { loop: false }, { loop: false, after: {} }, { loop: false, after }]) {
    const tour = { ...short, ...follow }
    for (const read of [await open(tour), m.parseTour(JSON.stringify(tour)), m.readTourEntry(JSON.parse(JSON.stringify(m.tourEntry(tour))))]) {
      assert.ok(m.sameTour(read, tour))
      assert.deepEqual([read.loop, read.after], [follow.loop, follow.after])
    }
  }
  assert.ok(!m.sameTour(short, { ...short, loop: false, after }))
  assert.ok(!('after' in m.parseTour(JSON.stringify(short))))
  const [library] = m.tours
  assert.equal((await open(library)).after, undefined)
  assert.deepEqual((await open({ ...library, loop: false, after: {} })).after, {}, 'a built-in tour with a choice of its own')
  // Version 1.5 could name the tour that follows. Such a tour stops at its end.
  for (const read of [await open(leading(short, 'Long')), m.parseTour(JSON.stringify(leading(short, 'Long')))])
    assert.deepEqual([m.followAction(read), 'after' in read], ['Stop', false])
  for (const wrong of ['x', null, { morph: null }, { morph: { mode: 'None', out: 1, in: 1 } },
    { morph: { mode: 'Fade', out: 11, in: 1 } }, { morph: { mode: 'Soft morph', out: 1, in: 1, warp: 1e9 } }])
    assert.throws(() => m.parseTour(JSON.stringify({ ...short, loop: false, after: wrong })), JSON.stringify(wrong))
})

test('the die opens another scene each time, and Undo brings back the one before it', () => {
  const { shell, lab, run } = watching()
  lab.audio.enabled = true
  lab.settings = { ...lab.settings, audioLevel: 31 }
  shell.edits.look()
  shell.setEdited({ ...lab.settings, flow: 6.789 })
  shell.edits.look()
  const seen = [20]
  for (let i = 0; i < 25; i++) {
    shell.randomScene()
    assert.notEqual(run(1.6), 'cut')
    shell.edits.look()
    assert.ok(!seen.slice(-20).includes(lab.index) && !m.sceneFlashes(m.presetView(lab.index)))
    assert.equal(lab.settings.audioLevel, 31)
    seen.push(lab.index)
  }
  for (let i = 0; i < 25; i++) shell.edits.undo()
  assert.deepEqual([lab.index, lab.settings.flow], [20, 6.789])
  // Pressed again on the way, it still ends in one place.
  shell.randomScene()
  run(1)
  shell.randomScene()
  assert.notEqual(run(5), 'cut')
  assert.equal(shell.destination, null)
  // The next one loads early, until someone goes elsewhere.
  const picks = new m.RandomScenes()
  const first = picks.take(3), next = picks.after(first)
  assert.deepEqual([picks.after(first + 1), picks.take(first)], [undefined, next])
  const night = [next]
  for (let i = 0; i < 2000; i++) night.push(picks.take(night.at(-1)))
  assert.ok(night.every((index, i) => !night.slice(Math.max(0, i - 20), i).includes(index)))
})

/** A shell that looks at the achievements after every step, with the most that counted as work by hand.
 * All shells share their progress, so only the last one made is counted. */
function counting(tour) {
  const it = watching(tour), { shell } = it
  const { patch } = soundPrograms.find(({ name }) => name === 'Sunken orchard')
  const most = { changes: 0, strips: 0 }
  shell.achievements.progress.reach = (feat, value) => { if (feat in most) most[feat] = Math.max(most[feat], value) }
  // As in the page, where each picture notes the scene it shows before the history looks.
  const settle = () => { void shell.loadedScene; shell.edits.look(); shell.achievements.measure() }
  const change = (detail) => { shell.edits.gesture.serial++; shell.change({ detail }); settle() }
  settle()
  return { ...it, most, settle, change, preset: () => change(patch) }
}
test('Undo, Redo and a morph through the history do not count what a sound preset set', () => {
  const { shell, run, most, settle, change, preset } = counting()
  change({ flow: 5.5 })
  preset()
  shell.edits.undo(); settle()
  shell.edits.redo(); settle()
  shell.randomScene()
  run(1.6)
  settle()
  shell.edits.undo(); settle()
  shell.edits.undo(); settle()
  assert.deepEqual(most, { changes: 1, strips: 0 }, 'only the flow was set by hand')
})
test('a sound preset picked during a tour is no work by hand after Undo, or in the next scene', () => {
  const tour = {
    name: 'Two',
    loop: true,
    cues: [20, 12].map((i) => ({ scene: m.presets[i].name, mode: 'Soft morph', hold: 2, out: 1, in: 1 })),
  }
  const until = ({ shell, run }, active) => {
    for (let i = 0; i < 600 && shell.track.active !== active; i++) run(1 / 60)
    assert.equal(shell.track.active, active)
  }
  const held = counting(tour)
  held.run(0.5)
  held.shell.achievements.measure()
  held.preset()
  held.shell.edits.undo(); held.settle()
  assert.deepEqual(held.most, { changes: 0, strips: 0 }, 'Undo takes the preset back')
  held.shell.edits.redo(); held.settle()
  assert.deepEqual(held.most, { changes: 0, strips: 0 }, 'Redo brings it again')
  // Also with an edit by hand after it.
  const more = counting(tour)
  more.run(0.5)
  more.preset()
  more.change({ mist: 44 })
  for (const way of ['undo', 'undo', 'redo', 'redo']) { more.shell.edits[way](); more.settle() }
  assert.deepEqual(more.most, { changes: 1, strips: 0 }, 'only the mist was set by hand')
  for (const byHand of [{}, { mist: 44 }]) {
    const it = counting(tour), { shell, run, most, settle, change, preset } = it
    until(it, true)
    run(0.3)
    preset()
    if (byHand.mist) change(byHand)
    until(it, false)
    assert.equal(shell.tour.position, 1)
    shell.stopTour(); settle()
    assert.deepEqual(most, { changes: Object.keys(byHand).length, strips: 0 }, 'only what a hand set counts')
  }
})
test('Undo and Redo count only what a hand set, also while a scene goes over into the next', () => {
  const tour = { name: 'Two', loop: true, cues: [20, 12].map((i) => ({ scene: m.presets[i].name, mode: 'Soft morph', hold: 2, out: 1, in: 1 })) }
  // Every step is a picture, as in the page.
  const go = ({ run, settle }, seconds) => { for (let i = 0; i < Math.round(60 * seconds); i++) { run(1 / 60); settle() } }
  const until = (it, active) => {
    for (let i = 0; i < 900 && it.shell.track.active !== active; i++) go(it, 1 / 60)
    assert.equal(it.shell.track.active, active)
  }
  const back = ({ shell, settle }, ...ways) => { for (const way of ways) { shell.edits[way](); settle() } }
  const mist = { mist: 44 }
  for (const [name, changes, play, still] of [
    ['a slider at rest, Undo in the blend', 1, (it) => { go(it, .5); it.change(mist); until(it, true); go(it, 1); back(it, 'undo', 'redo') }],
    ['a preset at rest, Undo in the blend', 0, (it) => { go(it, .5); it.preset(); until(it, true); go(it, 1); back(it, 'undo', 'redo') }],
    ['a preset in the blend', 0, (it) => { until(it, true); go(it, .5); it.preset(); back(it, 'undo', 'redo') }],
    ['a preset in the blend, Stop, then Undo', 0, (it) => { until(it, true); go(it, .5); it.preset(); it.shell.stopTour(); it.settle(); back(it, 'undo', 'redo') }],
    ['a preset and a slider in a paused blend', 1, (it) => { until(it, true); go(it, .5); it.shell.lab.sim.paused = true; it.preset(); it.change(mist); back(it, 'undo', 'undo', 'redo', 'redo') }],
    ['a preset in the second scene', 0, (it) => { until(it, true); until(it, false); go(it, .5); it.preset(); back(it, 'undo', 'redo') }],
    ['a preset in a morph without a tour', 0, (it) => { it.shell.morphTo(12, { hold: 0, mode: 'Soft morph', out: 1, in: 1 }); go(it, .7); it.preset(); back(it, 'undo', 'redo') }, true],
  ]) {
    const it = counting(still ? undefined : tour)
    play(it)
    assert.equal(it.most.changes, changes, name)
  }
})
test('Undo while a tour blends keeps the windows of the scene as they are', () => {
  // Windows store what they remember by this owner.
  const { shell, run, settle, change } = counting({ name: 'Two', loop: true, cues: [20, 12].map((i) => ({ scene: m.presets[i].name, mode: 'Soft morph', hold: 2, out: 1, in: 1 })) })
  run(.5); change({ mist: 44 })
  for (let i = 0; i < 900 && !shell.track.active; i++) { run(1 / 60); settle() }
  run(1); settle()
  const owner = shell.sceneOwner
  shell.edits.undo(); settle()
  assert.ok(owner && shell.sceneOwner === owner)
})
test('Cancel of the A/B mix does not count a sound preset that was tried in it', () => {
  // One that was there before the mix stays given. Another scene on side A changes nothing.
  for (const [before, replaced] of [[false, false], [true, false], [false, true]]) {
    const { shell, lab, most, settle, change, preset } = counting()
    lab.stage.scrub = () => {}
    change({ flow: 5.5 })
    if (before) preset()
    shell.openMix(); settle()
    if (before) change({ mist: 44 })
    else preset()
    if (replaced) {
      shell.mixPicker = 'A'
      shell.choosePreset(12); settle()
    }
    const made = most.changes
    shell.finishMix('cancel'); settle()
    assert.deepEqual([made, most], [before ? 2 : 1, { changes: made, strips: 0 }])
    change({ warmth: 3000 })
    assert.equal(most.changes, 2, 'work by hand still counts')
  }
})

test('what a sound preset set stays apart from work by hand after a reload and after an update', async () => {
  const { shell, lab, most, settle, change, preset } = counting()
  // Someone else's scene, far from its own preset.
  const theirs = { ...m.preset(20) }
  const keys = Object.keys(theirs).filter((key) => /^(eq\d|zone)\w*(Shift|Brightness|Saturation|Vibrance)$/.test(key))
  for (const key of keys.slice(0, 60)) theirs[key]++
  shell.applyShared(JSON.stringify({ ...JSON.parse(lab.json()), settings: theirs }))
  settle()
  change({ flow: 5.5 })
  preset()
  change({ mist: 44 })
  assert.deepEqual(most, { changes: 2, strips: 0 })

  const text = shell.session()
  /** Stands for the browser's database. */
  const disk = (session, steps = []) => {
    const rows = new Map(steps.map((step) => [step.id, step]))
    return {
      save: async (saved, put) => { session = structuredClone(saved); for (const step of structuredClone(put)) rows.set(step.id, step) },
      get kept() { return { session, steps: [...rows.values()] } },
    }
  }
  const first = disk()
  shell.edits.store = first
  shell.edits.save()
  const { open } = HistoryStore
  const again = async ({ session, steps }, text) => {
    const { shell, most, settle, change } = counting(), store = disk(session, steps)
    if (text) shell.restoreSession(text)
    HistoryStore.open = async () => ({ store, kept: store.kept })
    await shell.edits.recover((found) => {
      if (text) return
      shell.arrive(found)
      shell.edits.recovered()
    })
    const now = () => { most.changes = most.strips = 0; settle(); return most.changes + most.strips }
    const step = (way) => { shell.edits[way](); return now() }
    const counts = [now(), ...['undo', 'undo', 'undo', 'redo', 'redo', 'redo'].map(step), (change({ warmth: 3000 }), now())]
    shell.edits.save()
    return { counts: counts.join(' '), kept: store.kept }
  }
  try {
    const { kept } = first
    // An earlier version did not say what was done by hand, so nothing was.
    const older = { ...kept, steps: kept.steps.map(({ given, ...step }) => step) }
    const { byHand, ...before } = JSON.parse(text)
    for (const [name, stored, written, counts, later] of [
      ['reload', kept, undefined, '2 1 1 0 1 1 2 3', '3 2 1 1 1 2 3 3'],
      ['update', kept, text, '2 1 1 0 1 1 2 3', '3 2 1 1 1 2 3 3'],
      ['reload from an earlier version', older, undefined, '0 0 0 0 0 0 0 1', '1 0 0 0 0 0 1 1'],
      ['update from an earlier version', older, JSON.stringify(before), '0 0 0 0 0 0 0 1', '1 0 0 0 0 0 1 1'],
    ]) {
      const next = await again(stored, written)
      assert.equal(next.counts, counts, name)
      assert.equal((await again(next.kept)).counts, later, `${name}, and another reload`)
    }
  } finally {
    HistoryStore.open = open
  }
})
test('an open A/B mix keeps apart what presets set through an update and the way back', () => {
  const two = { changes: 2, strips: 0 }
  const made = counting(), { shell } = made
  made.lab.stage.scrub = () => {}
  made.change({ flow: 5.5 })
  made.preset()
  shell.openMix(); made.settle()
  made.change({ mist: 44 })
  made.change(soundPrograms.find(({ group }) => group === 'Channel balances only').patch)
  made.lab.crossfader.seek(1); made.settle()
  made.preset()
  assert.deepEqual(made.most, two)
  const text = shell.session(), back = shell.sharingHost.session()

  shell.sharingHost.openScene(made.lab.json())
  assert.ok(back())
  shell.finishMix('cancel'); made.settle()
  assert.deepEqual(made.most, two, 'the way back, and Cancel')

  const updated = counting()
  updated.lab.stage.scrub = () => {}
  updated.shell.restoreSession(text); updated.settle()
  updated.change({ mist: 50 })
  updated.shell.edits.undo(); updated.settle()
  assert.deepEqual(updated.most, { changes: 1, strips: 0 }, 'side B')
  updated.lab.crossfader.seek(0); updated.settle()
  assert.deepEqual(updated.most, two, 'side A')
  updated.shell.finishMix('cancel'); updated.settle()
  assert.deepEqual(updated.most, two, 'Cancel after an update')
})

/** The shell with its history, which looks at the scene after every press as the page does. */
function recorded(made = watching()) {
  const { shell, lab } = made
  const said = []
  lab.stage.scrub = () => {}
  shell.hint = (text) => said.push(text)
  shell.edits.look()
  const press = (act) => {
    shell.edits.gesture.serial++
    act(shell)
    shell.edits.look()
  }
  return Object.assign(made, {
    said, press,
    tune: (detail) => press(() => shell.change({ detail })),
    undo: () => press(() => shell.edits.undo()),
    fade: (position) => press(() => { lab.crossfader.seek(position); shell.syncMix() }),
    /** The scene on screen, the one that History stands on, and settings of the first. */
    at: (...keys) => [shell.edited.index, shell.edits.history.line.visit.index, ...keys.map((key) => shell.editable[key])],
  })
}
/** A mix of scenes 30 and 31 from someone else. */
const linkedMix = (position) => {
  const { lab, press, fade } = recorded()
  press((shell) => shell.load(30))
  press((shell) => shell.openMix(31))
  fade(position)
  return lab.json()
}
test('Cancel leaves History on the scene that is on screen, also for a mix from a link or an update', () => {
  const { mist, flow } = m.preset(30)
  const opened = (position, before = recorded()) => {
    before.tune({ flow: 9 })
    before.press((shell) => shell.applyShared(linkedMix(position)))
    return before
  }
  for (const position of [0.4, 0.7]) {
    const ways = { 'over a scene': opened(position) }
    // It can be the first thing that a page opens.
    const first = watching()
    first.shell.applyShared(linkedMix(position))
    ways['at the start'] = recorded(first)
    // The page came back with a mix of its own.
    const mine = recorded()
    mine.press((shell) => shell.load(30))
    mine.press((shell) => shell.openMix(31))
    mine.fade(position)
    ways['after an update'] = recorded(returns.update(mine))
    const edited = recorded(returns.update(mine))
    edited.tune({ flow: 5 })
    ways['after an edit and an update'] = recorded(returns.update(edited))
    // Someone else's scene was on top of it for a while.
    const back = mine.shell.sharingHost.session()
    mine.press((shell) => shell.applyShared(loudScene))
    mine.press(back)
    ways.Back = mine
    for (const [way, made] of Object.entries(ways)) {
      made.press((shell) => shell.finishMix('cancel'))
      assert.deepEqual(made.at('mist', 'flow'), [30, 30, mist, flow], way)
      made.tune({ mist: 77 })
      made.undo()
      assert.deepEqual(made.at('mist', 'flow'), [30, 30, mist, flow], `Undo ${way} takes back the slider alone`)
    }
  }
  // Undo right after Cancel goes to the scene before the link, and all of it.
  const made = opened(0.4)
  made.press((shell) => shell.finishMix('cancel'))
  made.undo()
  assert.deepEqual(made.at('flow'), [20, 20, 9])
  assert.equal(difference(made.lab.settings, { ...m.preset(20), flow: 9 }).size, 0)
  // An edit of side A stays, and is undone by itself.
  const edited = opened(0.4)
  edited.tune({ mist: 77 })
  edited.press((shell) => shell.finishMix('cancel'))
  const { size } = edited.shell.edits.history
  assert.deepEqual(edited.at('mist'), [30, 30, 77])
  edited.undo()
  assert.deepEqual([edited.shell.edits.history.size, ...edited.at('mist')], [size, 30, 30, mist])
})
test('Cancel of a mix made here is no step, whatever was tried in it', () => {
  const made = recorded()
  made.tune({ flow: 9 })
  made.press((shell) => shell.openMix(12))
  made.tune({ flow: 11 })
  made.fade(0.8)
  made.tune({ mist: 77 })
  const { history } = made.shell.edits
  const { size } = history
  made.press((shell) => shell.finishMix('cancel'))
  assert.deepEqual([history.size, history.line.at, ...made.at('flow')], [size, 1, 20, 20, 9])
})

test('Undo goes back past an A/B mix that ended with side B in front', () => {
  for (const [way, scene, end] of [
    ['applied', 12, (shell) => shell.finishMix('apply')],
    ['another scene', 7, (shell) => shell.load(7)],
  ]) {
    const made = recorded()
    const { edits } = made.shell
    made.tune({ flow: 9 })
    made.press((shell) => shell.openMix(12))
    made.fade(0.7)
    made.undo()
    assert.equal(made.at()[0], 12, 'never while it is open')
    made.press(end)
    made.tune({ mist: 77 })
    const last = edits.history.line.at
    for (let i = 0; i < 10 && edits.canUndo; i++) made.undo()
    assert.deepEqual([edits.history.line.at, ...made.at('flow')], [0, 20, 20, m.preset(20).flow], way)
    for (let i = 0; i < 10 && edits.canRedo; i++) made.press(() => edits.redo())
    assert.deepEqual([edits.history.line.at, ...made.at('mist')], [last, scene, scene, 77], way)
  }
})

test('a master move and its history reach both decks with independent Octopus arms', () => {
  for (const position of [0.2, 0.8]) {
    const made = recorded()
    const { lab, press, tune, fade, undo } = made
    const arm = (key, low, high, home) => ({
      source: 'octopusInput', targets: [{ key, low, high, home, at: 50, curve: 1 }],
    })
    const a = arm('mist', 0, 120, 60), b = arm('wind', -2, 3, 0)
    tune({ audioLevel: 31, octopus: a, mist: 60 })
    press(shell => shell.openMix(12))
    fade(0.8)
    tune({ audioLevel: 46, octopus: b, wind: 0 })
    const both = key => ['A', 'B'].map(side => lab.crossfader.slot(side).settings[key])
    assert.deepEqual(both('audioLevel'), [31, 46])
    fade(position)
    tune({ audioLevel: 0 })
    assert.deepEqual(both('audioLevel'), [0, 0])
    const { history } = made.shell.edits
    const { size } = history
    undo()
    assert.deepEqual(both('audioLevel'), [31, 46])
    fade(1 - position)
    press(shell => shell.edits.redo())
    assert.deepEqual(both('audioLevel'), [0, 0])
    assert.deepEqual(both('octopus'), [a, b])
    assert.equal(history.size, size)
    // A newer edit on the other side leaves that side's history independent.
    const flow = made.shell.editable.flow === 9 ? 8 : 9
    tune({ flow })
    fade(position)
    undo()
    assert.deepEqual(both('audioLevel'), position < 0.5 ? [31, 0] : [0, 46])
    fade(1 - position)
    assert.equal(made.shell.editable.flow, flow)
    assert.equal(history.step(history.line.at).after.flow, flow)
  }
})

test('Undo on the way to a step brings back the volume as well', () => {
  const made = recorded()
  made.tune({ audioLevel: 80 })
  made.tune({ audioLevel: 10 })
  made.tune({ flow: 9 })
  const leave = () => {
    made.press((shell) => shell.edits.morph(1))
    made.run(0.8)
    assert.ok(made.lab.settings.audioLevel > 15 && made.lab.settings.audioLevel < 75, `${made.lab.settings.audioLevel} on the way`)
  }
  leave()
  made.undo()
  assert.deepEqual(made.at('flow', 'audioLevel'), [20, 20, 9, 10])
  // Another step can be chosen on the way too.
  leave()
  made.press((shell) => shell.edits.go(2))
  assert.deepEqual(made.at('flow', 'audioLevel'), [20, 20, m.preset(20).flow, 10])
})

test('an edit that ends a second morph to a step is what Undo takes back', () => {
  const made = recorded()
  made.tune({ flow: 9 })
  made.tune({ mist: 77 })
  for (const step of [1, 0]) {
    made.press((shell) => shell.edits.morph(step))
    made.run(0.5)
  }
  const { flow } = made.lab.settings
  assert.ok(flow > 9)
  made.tune({ flow: 4 })
  made.undo()
  assert.deepEqual(made.at('flow'), [20, 20, flow])
  made.undo()
  assert.deepEqual(made.at('flow', 'mist'), [20, 20, 9, 77], 'and then the morph')
})

test('an edit made while a slider is held stays in History when a mix is opened and cancelled', () => {
  const made = recorded()
  const { edits } = made.shell
  made.tune({ mist: 77 })
  // The page does not look while a button is down.
  edits.gesture.pointers.add(1)
  made.shell.change({ detail: { flow: 9 } })
  made.shell.openMix(12)
  edits.gesture.pointers.clear()
  edits.look()
  made.press((shell) => shell.finishMix('cancel'))
  const { history } = edits
  assert.deepEqual([history.line.at, history.step(2).kind, history.step(2).after, ...made.at('flow', 'mist')], [2, 'edit', { flow: 9 }, 20, 20, 9, 77])
  made.undo()
  assert.deepEqual(made.at('flow', 'mist'), [20, 20, m.preset(20).flow, 77])
})

/** Moves settings as WaterfallScript does, in pictures of 1/60 s. */
function gliding(t, made = recorded()) {
  const { edits, glides } = made.shell
  let now = 1000
  t.mock.method(performance, 'now', () => now)
  t.mock.method(Date, 'now', () => 1e12 + now)
  labDocument.nextFrame = undefined
  globalThis.cancelAnimationFrame = () => { labDocument.nextFrame = undefined }
  t.after(() => { delete globalThis.cancelAnimationFrame })
  return Object.assign(made, {
    glide(to, seconds) { glides.start(new Map(Object.entries(to).map(([key, value]) => [key, { to: value, seconds }]))) },
    /** Until everything has arrived, or for some seconds. Something can be done before each picture. */
    frames(seconds = Infinity, during = () => {}) {
      for (const end = now + seconds * 1000; now < end && labDocument.nextFrame;) {
        const draw = labDocument.nextFrame
        labDocument.nextFrame = undefined
        now += 1000 / 60
        during(now)
        draw(now)
        // The app looks right after a change, before the next key or click.
        if (!edits.gesture.held) edits.look()
      }
    },
  })
}
test('a glide makes way for a morph or a random scene that is still being built', (t) => {
  for (const [way, go] of Object.entries({ 'Morph to': (shell) => shell.edits.morph(0), Random: (shell) => shell.randomScene() })) {
    const made = gliding(t)
    made.tune({ flow: 9 })
    made.glide({ mist: 90 }, 5)
    made.frames(1)
    made.press(go)
    const { destination } = made.shell
    assert.notEqual(destination, null)
    const { mist } = made.lab.settings
    made.frames(1)
    assert.deepEqual([made.shell.destination, made.lab.settings.mist], [destination, mist], way)
    // A glide that is started on the way takes over, like any other edit.
    made.glide({ mist: 90 }, 1)
    made.frames()
    assert.deepEqual([made.shell.destination, made.lab.settings.mist], [null, 90], way)
    t.mock.restoreAll()
  }
})

test('a slow change is one step, however long it takes and whatever is typed meanwhile', (t) => {
  const type = ({ gesture }, frame) => { if (frame % 12 === 0) gesture.serial++ }
  /** Edits nothing, such as a click or a turn of the camera. */
  const press = (from, pictures) => (edits, frame) => {
    if (frame === from) down(edits)
    if (frame === from + pictures) up(edits)
  }
  const down = ({ gesture }) => {
    gesture.serial++
    gesture.pointers.add(1)
  }
  const up = (edits) => {
    edits.gesture.pointers.clear()
    edits.look()
  }
  const click = press(90, 5)
  for (const [way, to, seconds, during, first = { flow: 9 }] of [
    ['two settings', { flow: 18, mist: 90 }, 4],
    ['a minute', { flow: 18 }, 60],
    ['typing', { flow: 18 }, 10, type],
    ['a macro and typing', { macro1: 90 }, 4, type],
    ['a click', { flow: 18 }, 4, click],
    ['a macro and a click', { macro1: 90 }, 4, click],
    ['a macro and a turn of the camera', { macro1: 90 }, 4, press(60, 90)],
    ['a setting of a macro and a click', { flow: 4 }, 4, click, { macro3: 60 }],
  ]) {
    const made = gliding(t)
    const { history } = made.shell.edits
    made.tune(first)
    const before = made.lab.settings
    made.glide(to, seconds)
    let frame = 0
    made.frames(undefined, () => during?.(made.shell.edits, ++frame))
    for (const [key, value] of Object.entries(to)) assert.equal(made.lab.settings[key], value, way)
    assert.equal(history.size, 2, way)
    made.undo()
    assert.deepEqual(difference(before, made.lab.settings).after, {}, way)
    t.mock.restoreAll()
  }
  // Also if a part of it arrives while a button is down.
  const parts = gliding(t)
  parts.glide({ flow: 18 }, 2)
  parts.glide({ mist: 90 }, 4)
  let picture = 0
  parts.frames(undefined, () => press(90, 60)(parts.shell.edits, ++picture))
  assert.deepEqual([parts.shell.edits.history.size, ...parts.at('flow', 'mist')], [1, 20, 20, 18, 90])
  t.mock.restoreAll()
  // A drag on the way is a step of its own.
  const made = gliding(t)
  const { edits } = made.shell
  const start = made.lab.settings
  made.glide({ flow: 18 }, 10)
  made.frames(3)
  down(edits)
  let mist = 50
  made.frames(2, () => {
    mist += 0.25
    made.shell.change({ detail: { mist } })
  })
  up(edits)
  made.frames()
  const { history } = edits
  const steps = history.trail(history.line.at).slice(0, -1).reverse().map((id) => Object.keys(history.step(id).after))
  assert.deepEqual(steps, [['flow'], ['mist'], ['flow']])
  assert.deepEqual(made.at('flow', 'mist'), [20, 20, 18, mist])
  for (let i = 0; i < 3; i++) made.undo()
  assert.deepEqual(difference(start, made.lab.settings).after, {})
  // Undo on the way takes it back and ends it, also for a setting that has yet to move.
  made.glide({ flow: 18 }, 4)
  made.glide({ mist: 60 }, 60)
  made.frames(0.7)
  made.undo()
  made.frames(5)
  assert.deepEqual(difference(start, made.lab.settings).after, {})
  // So is a drag of the very setting, which takes it over.
  made.glide({ flow: 18 }, 10)
  made.frames(3)
  const { flow } = made.lab.settings
  down(edits)
  made.frames(1)
  made.shell.change({ detail: { flow: 5 } })
  up(edits)
  made.frames()
  assert.equal(made.lab.settings.flow, 5)
  made.undo()
  assert.equal(made.lab.settings.flow, flow)
})

/** The kinds of elements that key handlers ask about. */
function elements(t) {
  const names = ['HTMLElement', 'HTMLTextAreaElement', 'HTMLInputElement', 'HTMLSelectElement', 'MutationObserver', 'ShadowRoot'].filter((name) => !globalThis[name])
  for (const name of names) globalThis[name] = class {}
  t.after(() => { for (const name of names) delete globalThis[name] })
}
const undoKey = (target, more = {}) => ({ key: 'z', ctrlKey: true, composedPath: () => [target], preventDefault() {}, stopPropagation() {}, ...more })
test('a benchmark gives the Mixer back its selected bank even if the picture showed the other side', () => {
  const { shell, lab, press } = recorded()
  press(el => el.openMix(31))
  const prior = lab.crossfader
  shell.editMixerSide({ detail: 'B' })
  const loaded = shell.loadedScenes.of(prior.slot('B'), prior.slot('B').settings)
  shell.scoredMix = prior
  const restored = new m.Crossfader({ index: prior.slot('A').index, settings: prior.active.settings }, 31)
  lab.crossfader = restored
  shell.restoreScoredMix()
  assert.equal(shell.mixerSide, 'B')
  assert.equal(shell.loadedScenes.known(restored.slot('B')), loaded)
  restored.swap()
  assert.equal(shell.mixerSide, 'A')
  assert.equal(shell.scoredMix, undefined)
})

function mixerDesk(mix, side) {
  const deck = mix.slot(side)
  return Object.create(SoundMixer.prototype, {
    side: { value: side }, mix: { value: mix }, deck: { value: deck }, scene: { value: sceneToken(deck) },
  })
}

test('a late Mixer event follows Swap but cannot edit a replacement deck, visit or picture', t => {
  elements(t)
  const { shell, lab, press } = recorded()
  press(el => el.openMix(31))
  const mix = lab.crossfader, a = mix.slot('A'), b = mix.slot('B')
  const desk = mixerDesk(mix, 'B'), pane = shell.appWindow('mixer', null, false)
  const send = (name, detail) => bound(pane, name)({ detail, composedPath: () => [desk] })
  const key = 'audioMixFallsPan', before = a.settings[key]
  b.settings = { ...b.settings, routes: {} }
  mix.swap()
  send('@tune', { [key]: 17 })
  assert.equal(b.settings[key], 17)
  assert.equal(a.settings[key], before)
  const hold = { value: 17, moved: false }
  const touch = () => shell.holdSetting({ detail: { key, hold }, composedPath: () => [desk] })
  touch()
  assert.equal(lab.chain.held(b.settings).get(key).valueIn(b.settings), 17)
  assert.equal(lab.chain.held(a.settings), undefined)
  mix.choose('A', b.index)
  const replacement = mix.slot('A'), loaded = replacement.settings
  touch()
  assert.equal(lab.chain.held(loaded), undefined)
  send('@tune', { [key]: 41 })
  send('@map-lfo', { key, bit: 1 })
  send('@route-amount', { key, bit: 1, amount: .25 })
  shell.edits.undo = () => assert.fail('stale Undo')
  shell.historyKey(undoKey(desk), desk)
  assert.equal(replacement.settings, loaded)
  const returned = mixerDesk(mix, 'A')
  replacement.token = undefined
  bound(pane, '@tune')({ detail: { [key]: 55 }, composedPath: () => [returned] })
  assert.equal(replacement.settings, loaded)
  shell.finishMix('apply')
  const picture = lab.settings
  assert.equal(lab.chain.held(picture), undefined, 'the other bank is still pressed when the mix closes')
  hold.value = undefined
  touch()
  assert.equal(shell.drivers.above('move'), undefined)
  send('@tune', { [key]: -37 })
  assert.equal(lab.settings, picture)
})

test('Mixer shortcuts follow the selected bank and keep Master, the picture and Auto in sync', (t) => {
  elements(t)
  for (const shared of [false, true]) {
    const made = recorded(listening({ scene: false }))
    const { shell, lab, audio, press } = made
    if (shared) press(el => el.applyShared(linkedMix(.37)))
    else {
      press(el => el.openMix(31))
      made.fade(.37)
    }
    const mix = lab.crossfader
    const a = mix.slot('A'), b = mix.slot('B')
    const levels = () => [audio.ceiling, a.settings.audioLevel, b.settings.audioLevel]
    const old = levels()
    const desk = mixerDesk(mix, 'B')
    const tune = bound(shell.appWindow('mixer', null, false), '@tune')
    const edit = detail => press(() => tune({ detail, composedPath: () => [desk] }))
    const back = (shiftKey = false) => press(el => el.historyKey(undoKey(desk, { shiftKey }), desk))
    made.tune({ mist: 77 })
    mix.play()
    const position = mix.position
    const key = 'audioMixFallsMute', before = b.settings[key]
    edit({ [key]: 1 - before })
    assert.equal(b.settings[key], 1 - before)
    back()
    assert.equal(b.settings[key], before)
    assert.equal(a.settings.mist, 77)
    back(true)
    assert.equal(b.settings[key], 1 - before)
    edit({ audioLevel: 0 })
    assert.deepEqual(levels(), [shared ? 0 : undefined, 0, 0])
    back()
    assert.deepEqual(levels(), old)
    back(true)
    assert.deepEqual(levels(), [shared ? 0 : undefined, 0, 0])
    assert.equal(mix.position, position)
    assert.equal(mix.running, true)
    assert.equal(mix.active, a)
    assert.equal(shell.edits.history.line.visit.index, a.index)
  }
})

test('Ctrl+Z works on a color swatch, and is left to a field that takes text', (t) => {
  elements(t)
  const made = recorded()
  for (const [type, undone] of [['text', false], ['number', false], ['color', true], ['range', true]]) {
    made.tune({ mist: 77 })
    const field = Object.assign(new HTMLInputElement(), { type })
    made.press((shell) => shell.historyKey(undoKey(field), field))
    assert.equal(made.lab.settings.mist, undone ? m.preset(20).mist : 77, type)
  }
})
function inputWindow() {
  const made = recorded()
  const { shell, lab } = made
  const side = new SideChain()
  side.chain = lab.chain
  side.tune = (detail) => made.tune(detail)
  return {
    made,
    /** An edit in the window itself. */
    own(patch) {
      side.editor.history.remember('Its own', lab.settings, patch)
      made.tune(patch)
    },
    /** The window looks at the key first, then the page. */
    key(more) {
      let on = true
      const button = {}, event = undoKey(button, { stopPropagation() { on = false }, ...more })
      side.keys(event)
      if (on) made.press(() => shell.historyKey(event, button))
    },
  }
}
test('Ctrl+Z in the Input window undoes in the whole app once nothing of its own is left', (t) => {
  elements(t)
  const { made, own, key } = inputWindow()
  const { lab } = made
  const { mist, flow } = m.preset(20)
  made.tune({ mist: 77 })
  key()
  assert.equal(lab.settings.mist, mist)
  // An edit of its own comes first, whatever was changed elsewhere since.
  own({ flow: 9 })
  made.tune({ mist: 60 })
  key()
  assert.deepEqual(made.at('flow', 'mist'), [20, 20, flow, 60])
  key()
  assert.deepEqual(made.at('flow', 'mist'), [20, 20, flow, 60], 'pressed again it never turns that round')
  key({ shiftKey: true })
  assert.deepEqual(made.at('flow', 'mist'), [20, 20, 9, 60])
  key()
  made.tune({ mist: 50 })
  key()
  assert.deepEqual(made.at('flow', 'mist'), [20, 20, flow, 60], 'and then the newest change elsewhere')
})
test('a stale sidechain undo keeps the newer connection without undoing another edit', (t) => {
  elements(t)
  const { made, own, key } = inputWindow()
  const { lab } = made
  const flow = (lab.settings.routes.flow ?? 0) | 16
  own({ routes: { ...lab.settings.routes, flow }, chainLanes: { ...lab.settings.chainLanes, flow: 5 } })
  made.tune({ chainLanes: { ...lab.settings.chainLanes, flow: 6 } })
  made.tune({ mist: 77 })
  for (const shiftKey of [false, true]) {
    key({ shiftKey })
    assert.equal(lab.settings.mist, 77)
    assert.equal(lab.settings.chainLanes.flow, 6)
    assert.equal(lab.settings.routes.flow, flow)
  }
})
test('Ctrl+Z in the Input window is not used up by an edit that is gone already', (t) => {
  elements(t)
  const start = m.preset(20)
  for (const [way, act, ...then] of [
    ['undone in the toolbar', (made) => made.undo(), [start.flow, start.mist]],
    ['changed elsewhere', (made) => made.tune({ flow: 12 }), [9, 77], [start.flow, 77], [start.flow, start.mist]],
  ]) {
    const { made, own, key } = inputWindow()
    made.tune({ mist: 77 })
    own({ flow: 9 })
    act(made)
    for (const values of then) {
      key()
      assert.deepEqual(made.at('flow', 'mist'), [20, 20, ...values], way)
    }
  }
  // An older edit that is gone doesn't let the key turn round the one just undone here.
  const { made, own, key } = inputWindow()
  own({ flow: 9 })
  made.tune({ flow: 12 })
  own({ mist: 77 })
  for (let i = 0; i < 3; i++) {
    key()
    assert.deepEqual(made.at('flow', 'mist'), [20, 20, 12, start.mist])
  }
})

test('Ctrl+Z in the Input window protects a newer connection but lets a toolbar undo stand', (t) => {
  elements(t)
  for (const toolbar of [true, false]) {
    const { made, own, key } = inputWindow()
    const { lab } = made
    const { mist, routes, chainLanes } = lab.settings
    made.tune({ mist: 77 })
    own({ routes: { ...routes, flow: (routes.flow ?? 0) | 16 }, chainLanes: { ...chainLanes, flow: 5 } })
    if (toolbar) made.undo()
    else made.tune({ chainLanes: { ...chainLanes, flow: 6 } })
    key()
    if (toolbar) {
      assert.equal(lab.settings.mist, mist)
      assert.deepEqual(lab.settings.routes, routes)
      assert.deepEqual(lab.settings.chainLanes, chainLanes)
    } else {
      assert.equal(lab.settings.mist, 77)
      assert.equal(lab.settings.routes.flow & 16, 16)
      assert.equal(lab.settings.chainLanes.flow, 6)
      key({ shiftKey: true })
      assert.equal(lab.settings.chainLanes.flow, 6)
    }
  }
})

for (const kind of ['slider', 'connection']) {
  test(`Redo in Input follows the app after the toolbar undoes a ${kind}`, (t) => {
    elements(t)
    const { made, own, key } = inputWindow()
    const state = () => made.at('mist', 'flow', 'routes', 'chainLanes')
    const start = state()
    made.tune({ mist: 77 })
    const earlier = state()
    const { routes, chainLanes } = made.lab.settings
    own(kind === 'slider' ? { flow: 9 }
      : { routes: { ...routes, flow: (routes.flow ?? 0) | 16 }, chainLanes: { ...chainLanes, flow: 5 } })
    const both = state()
    made.undo()
    assert.deepEqual(state(), earlier)
    key()
    assert.deepEqual(state(), start)
    key({ shiftKey: true })
    assert.deepEqual(state(), earlier, 'redo the app edit first')
    key({ key: 'y' })
    assert.deepEqual(state(), both, 'then redo the Input edit')
  })
}

test('a random tour is any built-in one that never flashes, apart from the ones left out', (t) => {
  // No scene in these has lightning. A cut, a quick white fade and the way back
  // to the first scene flash.
  const [stop] = short.cues
  const flashing = [
    { ...short, name: 'Cut', cues: [{ ...stop, mode: 'Cut', cutFlash: 100, cutRelease: 0.3 }] },
    { ...short, name: 'White', cues: [{ ...stop, mode: 'Fade', out: 0.2, in: 0.2, fadeLight: 100 }] },
    showing('Loop', waking, primed),
  ]
  m.tours.push(...flashing)
  t.after(() => m.tours.splice(-flashing.length))
  const found = new Set()
  for (let i = 0; i < m.tours.length; i++) {
    const { name } = m.randomTour(['Water study', 'One Heat'], () => i / m.tours.length)
    found.add(name)
  }
  const calm = m.tours.filter((tour) => !m.tourFlashes(tour)).map(({ name }) => name)
  assert.ok(calm.length < m.tours.length - flashing.length && found.size > 60)
  assert.ok([...found].every((name) => calm.includes(name) && name !== 'Water study' && name !== 'One Heat'))
})

test('achievements count the end of a tour, and none that comes at random', () => {
  const earned = (loop, wait) => {
    const { shell, run } = watching(briefly('First', 0, 1, loop))
    const found = []
    shell.achievements.did = (deed) => found.push(deed)
    shell.achievements.progress.collect = (_, name) => found.push(name)
    wait(shell)
    run(1.5)
    return found
  }
  const waits = (shell) => shell.playNext(long)
  assert.deepEqual(earned(false, waits), ['tour-end'])
  assert.deepEqual(earned(false, (shell) => { waits(shell); shell.stepCue(1) }), [], 'Next is not the end')
  assert.deepEqual(earned(true, (shell) => shell.followTour({ ...shell.tour.tour, loop: false, after: {} })), ['tour-end'])
})

test('an update from 1.4 keeps the random tour that waited', () => {
  for (const [next, follow] of [[true, [false, {}]], [{ ...long }, [true, undefined]]]) {
    const { shell } = watching()
    shell.restoreSession(JSON.stringify({ ...JSON.parse(watching(short).shell.session()), next }))
    assert.deepEqual([shell.tour.tour.loop, shell.tour.tour.after], follow)
  }
})

// The text kept over an update, and the way back from something opened.
const returns = {
  update({ shell }) {
    const other = watching()
    // A new page restores before it draws. The worker builds the scene on
    // screen first, so nothing else may be asked of it yet.
    const { request } = landscapes
    let early = 0
    landscapes.request = () => { early++ }
    other.lab.ready = false
    other.shell.restoreSession(shell.session())
    other.lab.ready = true
    landscapes.request = request
    assert.equal(early, 0)
    return other
  },
  Back(made) {
    const back = made.shell.sharingHost.session()
    made.shell.sharingHost.openTour(briefly('Opened', 8, 10))
    made.run(1.5)
    assert.ok(back())
    return made
  },
}

for (const [way, restored] of Object.entries(returns)) {
  test(`${way} keeps the follow action and the last random tours`, () => {
    const made = watching({ ...short, loop: false, after: {} })
    made.shell.randomTours = m.tours.map(({ name }) => name).filter((name) => name !== 'Water study')
    const { shell } = restored(made)
    shell.advanceTour(0)
    assert.equal(shell.tour.follow.tour.name, 'Water study', 'the only one left')
  })

  test(`${way} goes on with the tour that another one flowed into`, () => {
    const inside = watching(short, long)
    inside.run(6.4)
    const { elapsedHold } = inside.shell.tour
    const again = restored(inside)
    assert.deepEqual([again.lab.index, again.now, again.shell.tour.elapsedHold], [5, ['Long', 1, undefined], elapsedHold])
    assert.equal(again.run(5), '5 6 4')
    // On the way in, the scene before it is still on screen, or it is a stop
    // that the presses of Next began at. The way in starts over.
    const morphing = watching(short, long)
    morphing.run(3.5)
    const passing = watching(briefly('Four', 0, 4), long)
    passing.run(1.5)
    for (let i = 0; i < 4; i++) passing.shell.stepCue(1)
    for (let i = 0; i < 100 && passing.shell.tour.tour !== long; i++) passing.run(0.1)
    passing.run(0.1)
    for (const made of [morphing, passing]) {
      const { flow } = made.lab.settings
      const again = restored(made)
      assert.deepEqual([again.lab.index, again.lab.settings.flow, again.now], [1, flow, ['Long', 0, undefined]])
      assert.equal(again.run(5.5), '1 4 5')
    }
    // The same while paused. It flows in once the water runs again.
    const paused = watching(short, long)
    paused.run(3.2)
    paused.lab.sim.paused = true
    const { flow } = paused.lab.settings
    const still = restored(paused)
    assert.deepEqual([still.lab.index, still.lab.settings.flow, still.lab.sim.paused, still.now], [1, flow, true, ['Long', 0, undefined]])
    assert.equal(still.run(2), '1')
    still.lab.sim.paused = false
    assert.equal(still.run(5.5), '1 4 5')
    // Past the middle of a fade its first scene is on screen.
    const fading = watching(short)
    fading.shell.calm = { matches: true }
    fading.shell.playNext(long)
    fading.run(3.9)
    assert.ok(fading.shell.track.active)
    const landed = restored(fading)
    assert.deepEqual([landed.lab.index, landed.now, landed.shell.tour.departing], [4, ['Long', 0, undefined], false])
    assert.equal(landed.run(2.5), '4 5')
  })

  test(`${way} on the way in keeps a tour picked in the window, and a first scene that waits`, () => {
    const picked = watching()
    picked.shell.cueTour({ detail: long })
    picked.run(0.5)
    const again = restored(picked)
    assert.deepEqual([again.run(9), again.shell.tour.held, again.shell.tour.cued], ['20 4', true, true])
    const [first, ...rest] = short.cues
    const halting = watching()
    halting.shell.playTour({ ...short, cues: [{ ...first, wait: true }, ...rest] })
    halting.run(0.5)
    const halted = restored(halting)
    assert.deepEqual([halted.run(9), halted.shell.tour.held], ['20 0', true])
  })
}

test('a long edited tour fits the tab checkpoint and resumes with its own settings and follow action', t => {
  const kept = keepSession(t)
  const budget = 5 * 1024 * 1024
  sessionStorage.setItem = (key, text) => {
    if (text.length > budget) throw new DOMException('Full', 'QuotaExceededError')
    kept.set(key, text)
  }
  const selected = library.find(tour => tour.name === 'North Carolina Waterfalls')
  const first = selected.cues[0]
  const edited = { ...first, settings: { ...m.preset(m.sceneIndex(first.scene)), flow: 7.321 } }
  const tour = { ...selected, shared: true, cues: selected.cues.with(0, edited) }
  const { shell } = watching(tour)
  shell.jumpToCue(2, 0.25)
  const initial = shell.session()
  assert.ok(initial.length < budget)
  // A change of Follow replaces the playing tour between two checkpoints.
  shell.tour.setFollow({ loop: false, after: {} })
  shell.keepScene()
  assert.equal(kept.size, 1)
  const restored = watching().shell
  assert.ok(restored.resumeScene())
  assert.equal(restored.tour.position, 2)
  assert.equal(restored.tour.elapsedHold, 0.25)
  assert.equal(restored.tour.tour.shared, true)
  assert.equal(restored.tour.tour.cues[0].settings.flow, 7.321)
  assert.deepEqual(restored.tour.tour.after, {})
  assert.ok(m.sameTour(restored.tour.tour, shell.tour.tour))
  restored.restoreSession(initial)
  assert.ok(m.sameTour(restored.tour.tour, tour))
})

test('a long edited tour named Showcase keeps its place, its edits and the Reset point together', () => {
  const selected = library.find(tour => tour.name === 'North Carolina Waterfalls')
  const first = selected.cues[0]
  const edited = { ...first, settings: { ...m.preset(m.sceneIndex(first.scene)), flow: 7.321 } }
  const { shell } = watching({ ...selected, name: 'Showcase', cues: selected.cues.with(0, edited) })
  shell.jumpToCue(2, 0.25)
  const flow = shell.loadedScene.flow
  const text = shell.session()
  assert.ok(text.length < 5 * 1024 * 1024)
  assert.ok(JSON.parse(text).reset)
  const restored = watching().shell
  restored.restoreSession(text)
  assert.equal(restored.tour.tour.name, 'Showcase')
  assert.equal(restored.tour.position, 2)
  assert.equal(restored.tour.elapsedHold, 0.25)
  assert.equal(restored.tour.tour.cues[0].settings.flow, 7.321)
  assert.equal(restored.loadedScene.flow, flow)
})

test('a tour returns at its saved cue and hold time after a crash, on or off the air', t => {
  keepSession(t)
  for (const streaming of [false, true]) {
    const made = watching(short, long)
    made.run(6.4)
    const { shell, lab } = made, air = shell.broadcast
    if (streaming) {
      air.state = 'live'
      air.health.flowing = true
    }
    shell.keepScene()
    const again = watching()
    again.lab.ready = false
    assert.ok(again.shell.resumeScene())
    again.lab.ready = true
    assert.deepEqual(again.now, ['Long', 1, undefined])
    assert.equal(again.shell.tour.elapsedHold, shell.tour.elapsedHold)
    assert.equal(again.lab.index, lab.index)
    assert.equal(again.shell.broadcast.failed, streaming)
    assert.equal(again.shell.broadcast.active, false)
    assert.equal(again.run(5), '5 6 4')
    assert.equal(watching().shell.resumeScene(), false)
  }
})

test('restoring a video tour respects its fades, second lap and final black frame', t => {
  const kept = keepSession(t)
  // A one-second hold on each scene and a one-second exit between scenes.
  for (const [loop, seconds, expected, ended] of [
    [true, 0.25, 0.5, false],
    [true, 4.25, 0, false],
    [false, 2.75, 0.5, false],
    [false, 3.25, 1, true],
  ]) {
    const tour = { ...briefly('Two scenes', 0, 2, loop), fadeIn: 0.5, fadeOut: 0.5 }
    tour.cues[0].mode = 'Video transition'
    tour.cues[0].video = { name: 'Page peel' }
    const made = watching(tour)
    made.run(seconds)
    assert.ok(Math.abs(made.lab.stage.blackout - expected) < 1e-6, 'before reload at ' + seconds)
    made.shell.keepScene()
    assert.equal(kept.size, 1)
    const again = watching()
    again.lab.ready = false
    assert.ok(again.shell.resumeScene())
    again.lab.ready = true
    assert.equal(again.shell.tour.ended, ended)
    assert.equal(again.shell.tour.tour.cues[0].video.name, 'Page peel')
    again.shell.advanceTour(0)
    assert.ok(Math.abs(again.lab.stage.blackout - expected) < 1e-6, 'after reload at ' + seconds)
    assert.equal(kept.size, 0)
  }
})

test('a held tour stays held after a crash, and leaving a tour clears the checkpoint', t => {
  keepSession(t)
  const made = watching(short)
  made.run(2.4)
  made.shell.holdTour()
  made.shell.keepScene()
  const again = watching()
  assert.ok(again.shell.resumeScene())
  assert.equal(again.run(5), '1')
  assert.ok(again.shell.tour.held)
  again.shell.keepScene()
  again.shell.stopTour()
  assert.equal(watching().shell.resumeScene(), false)
})

test('controls hidden with H stay hidden when the page updates itself', () => {
  const after = (text) => {
    const { shell } = watching()
    shell.restoreSession(text)
    return [shell.hiddenUI, shell.tour?.tour.name]
  }
  for (const tour of [undefined, short]) {
    const { shell } = watching(tour)
    assert.deepEqual(after(shell.session()), [false, tour?.name])
    shell.hide()
    assert.deepEqual(after(shell.session()), [true, tour?.name])
    // An earlier version did not say.
    const { hiddenUI, ...before } = JSON.parse(shell.session())
    assert.deepEqual(after(JSON.stringify(before)), [false, tour?.name])
  }
  // The way back inside the page leaves them as they are.
  const { shell } = watching()
  shell.hide()
  const back = shell.sharingHost.session()
  shell.hide()
  shell.sharingHost.openTour(short)
  assert.ok(back())
  assert.equal(shell.hiddenUI, false)
})

test('Back to your own scene ends a tour that another one flowed into', () => {
  const { shell, lab, run } = watching()
  lab.settings = { ...lab.settings, flow: 3.21 }
  const back = shell.sharingHost.session()
  shell.sharingHost.openTour(short)
  shell.playNext(long)
  assert.equal(run(5), '0 1 4')
  assert.ok(back())
  assert.deepEqual([shell.tour, lab.index, lab.settings.flow, run(9)], [null, 20, 3.21, '20'])
})

// Someone else's scenes and tours play no louder than the listener's slider,
// which stands at 10 here. Everything shared is saved at 100.
const loud = (name, from) => {
  const tour = briefly(name, from, from + 2)
  for (const { settings } of tour.cues) settings.audioLevel = 100
  return tour
}
const loudScene = m.sceneJSON({ ...m.preset(8), audioLevel: 100 }, new m.CameraRig(), new m.Simulation(), 8)
test('the mixer gets the current frame before painting unless a second simulation is still advancing', () => {
  const { lab } = controller()
  const order = []
  let heard, drawn
  lab.audio.enabled = true
  lab.audio.updateScene = (paused, settings, time) => {
    order.push('sound')
    heard = { settings, time, paused }
  }
  lab.paint = (_output, settings) => {
    order.push('paint')
    drawn = settings
  }
  lab.animate(20)
  assert.deepEqual(order, ['sound', 'paint'])
  assert.equal(heard.settings, drawn)
  assert.equal(heard.time, lab.sim.time)
  assert.equal(heard.paused, false)
  // Stage.draw advances the incoming deck. Both sides must be current.
  Object.defineProperty(lab.stage, 'blending', { value: true, configurable: true })
  order.length = 0
  lab.animate(40)
  assert.deepEqual(order, ['paint', 'sound'])
  assert.equal(heard.settings, drawn)
  assert.equal(heard.time, lab.sim.time)
  delete lab.stage.blending
  lab.audio.enabled = false
  order.length = 0
  lab.animate(60)
  assert.deepEqual(order, ['paint'])
  assert.equal(lab.heard, undefined)
})

test('a fault in the sound leaves the picture running and is reported once until the sound is back', () => {
  const { lab } = controller()
  const { audio } = lab
  let now = 20, calls = 0, broken = true
  const run = (frames) => {
    for (const end = now + 20 * frames; now < end; now += 20) lab.animate(now)
  }
  const faults = () => eventLog.events.reduce((sum, { source, count }) => sum + (source === 'Sound' && count), 0)
  audio.enabled = true
  audio.updateScene = () => {
    calls++
    if (broken) throw Error('no sound today')
  }
  eventLog.clear()
  // The controller fails the test when the frame loop reports an error.
  const { time } = lab.sim
  run(50)
  assert.ok(lab.sim.time > time + 0.5, `${lab.sim.time - time} s of water`)
  assert.deepEqual([calls, faults()], [50, 1])
  broken = false
  run(5)
  broken = true
  run(5)
  assert.equal(faults(), 2)
})

function listening({ muted = false, scene = true } = {}) {
  const made = watching()
  const { shell, lab } = made
  const { audio } = lab
  audio.toggle = async () => { audio.enabled = !audio.enabled }
  audio.enabled = !muted
  lab.settings = { ...lab.settings, audioLevel: 10 }
  lab.stage.scrub = () => {}
  if (scene) shell.sharingHost.openScene(loudScene)
  return Object.assign(made, {
    audio,
    /** Runs until the tour is at its first scene. Until then the limit stays. */
    arrive(tour) {
      for (let i = 0; i < 300 && (shell.tour.tour.name !== tour.name || shell.tour.entering); i++) {
        assert.equal(audio.ceiling, 10, `on the way to ${tour.name}`)
        made.run(0.1)
      }
      assert.deepEqual([shell.tour.tour.name, shell.tour.entering], [tour.name, false])
    },
    /** A gallery scene, with the slider back where it was. */
    gallery() {
      shell.load(3)
      shell.change({ detail: { audioLevel: 10 } })
    },
    /** The limit and the slider, once the sound is on. */
    async heard() {
      if (!audio.enabled) await shell.sound()
      return [audio.ceiling, shell.editable.audioLevel]
    },
  })
}
const limited = [10, 10], free = [undefined, 10]

test('an older macro bank can edit a shared scene without taking the listener’s volume', async () => {
  const target = { key: 'audioLevel', low: 0, high: 100, home: 90, at: 50, curve: 1 }
  const macroMap = m.macroKeys.map((label, i) => ({ label, targets: i ? [] : [target] }))
  const scene = { ...m.preset(8), audioLevel: 90, macro1: 50, macroMap }
  const text = m.sceneJSON(scene, new m.CameraRig(), new m.Simulation(), 8)
  const bank = m.unpackMacros(m.packMacros(scene))
  for (const muted of [false, true]) {
    const made = recorded(listening({ muted, scene: false }))
    const { audio, shell, press, tune, undo } = made
    const volume = () => [audio.ceiling, shell.editable.audioLevel]
    const redo = () => press(shell => shell.edits.redo())
    press(shell => shell.applyShared(text))
    assert.deepEqual(volume(), [10, muted ? 90 : 10])
    tune({ macro1: 100 })
    assert.equal(shell.editable.macro1, 100)
    assert.deepEqual(volume(), [10, muted ? 100 : 10])
    tune(bank)
    assert.equal(shell.editable.macro1, 50)
    assert.deepEqual(volume(), [10, muted ? 90 : 10])
    assert.deepEqual(await made.heard(), limited)
    undo()
    assert.equal(shell.editable.macro1, 100)
    assert.deepEqual(volume(), limited)
    redo()
    assert.deepEqual(volume(), limited)
    // The listener can still set a new limit, including silence, and undo it.
    tune({ audioLevel: 17 })
    assert.deepEqual(volume(), [17, 17])
    undo()
    assert.deepEqual(volume(), limited)
    redo()
    assert.deepEqual(volume(), [17, 17])
    tune({ audioLevel: 0 })
    tune({ macro1: 100 })
    tune(bank)
    assert.deepEqual(volume(), [0, 0])
  }
})

test('someone else’s scene keeps its volume limit until a tour of one’s own is there', async () => {
  const mine = loud('Mine', 0)
  for (const muted of [false, true]) {
    const made = listening({ muted })
    made.shell.playTour(mine)
    made.run(0.5)
    // The sound can come on before the tour is there.
    if (muted) assert.deepEqual(await made.heard(), limited)
    made.arrive(mine)
    assert.deepEqual(await made.heard(), free)
  }
  // A cut, as while paused, has no way in.
  for (const cut of [
    ({ shell, run }) => { shell.playTour(mine); run(0.3); shell.jumpToCue(1) },
    ({ shell, lab }) => { lab.sim.paused = true; shell.cueTour({ detail: mine }) },
    ({ shell }) => shell.playFromMarker({ detail: { tour: mine, index: 1, offset: 0 } }),
  ]) {
    const made = listening()
    cut(made)
    assert.deepEqual(await made.heard(), free)
  }
  // Picked in the Tours window first and then presented.
  const picked = listening()
  picked.shell.cueTour({ detail: mine })
  picked.run(0.3)
  picked.shell.playTour(structuredClone(mine), true)
  for (let i = 0; i < 40; i++) picked.run(0.1)
  assert.deepEqual(await picked.heard(), free)
})

test('a tour that waited or a random one lifts the limit of a shared tour, paused or not', async () => {
  for (const random of [false, true]) for (const paused of [false, true]) for (const next of [false, true]) {
    const made = listening({ scene: false })
    const { shell, lab } = made
    shell.sharingHost.openTour(loud('Theirs', 0))
    shell.playNext(loud('Next', 5), random)
    assert.deepEqual(await made.heard(), limited)
    lab.sim.paused = paused
    if (next || paused) {
      shell.stepCue(1)
      shell.stepCue(1)
    }
    if (!paused) made.arrive({ name: 'Next' })
    assert.equal(shell.tour.tour.name, 'Next')
    assert.deepEqual(await made.heard(), free, JSON.stringify({ random, paused, next }))
  }
})

test('a shared tour is limited however it is started again, and from the first moment', async () => {
  const theirs = loud('Theirs', 0)
  for (const again of [
    ({ shell }) => shell.playTour(shell.tour.tour, true),
    ({ shell }) => shell.playTour(structuredClone(shell.tour.tour), true),
    ({ shell }) => { const { tour } = shell.tour; shell.stopTour(); shell.playTour(tour, true) },
    ({ shell, gallery }) => { const { tour } = shell.tour; gallery(); shell.playTour(tour) },
    ({ shell }) => { shell.tour.setFollow({ loop: false }); shell.playTour(shell.tour.tour) },
  ]) {
    const made = listening({ scene: false })
    made.shell.sharingHost.openTour(theirs)
    again(made)
    made.arrive(theirs)
    made.run(1.3)
    assert.deepEqual(await made.heard(), limited, String(again))
  }
  // Opened while a tour of one's own flows in over a shared scene.
  const between = listening()
  between.shell.playTour(loud('Mine', 3))
  between.run(0.5)
  assert.ok(between.shell.tour.entering)
  between.shell.sharingHost.openTour(theirs)
  for (let i = 0; i < 30; i++) {
    assert.deepEqual(await between.heard(), limited)
    between.run(0.1)
  }
  // Stopped before it is there, nothing of it is on screen. Halfway, it is.
  for (const [seconds, expected] of [[0, free], [0.75, limited]]) {
    const made = listening({ scene: false })
    made.shell.playTour({ ...theirs, shared: true })
    made.run(seconds)
    assert.ok(made.shell.tour.entering && made.shell.track.active === seconds > 0)
    made.shell.stopTour()
    assert.deepEqual(await made.heard(), expected)
  }
})

test('a shared scene opened while muted leaves none of its volume behind', async () => {
  const drive = (made) => { for (let i = 0; i < 60; i++) made.run(0.1) }
  const builtIn = m.tours.find(({ name }) => name === 'Water study')
  const ways = {
    'a built-in tour': (made) => { made.shell.playTour(builtIn); drive(made) },
    'a built-in tour while paused': ({ shell, lab }) => { lab.sim.paused = true; shell.cueTour({ detail: builtIn }) },
    'a morph': (made) => { made.shell.morphTo(12); drive(made) },
    'a remix': ({ shell }) => shell.shuffle({ detail: { seed: 'a', remix: true, wild: false, strength: 0.5, shape: 1, tilt: 0, locks: [], recipe: 'Any scene', motion: 'Scene', includeAudio: false } }),
    'the other side of a mix': ({ shell, lab }) => {
      shell.openMix(12)
      lab.crossfader.seek(1)
      shell.syncMix()
      shell.finishMix('apply')
    },
  }
  for (const [name, leave] of Object.entries(ways)) {
    const made = listening({ muted: true })
    assert.equal(made.lab.settings.audioLevel, 100, 'it arrives as it was saved')
    leave(made)
    assert.deepEqual(await made.heard(), free, name)
  }
})

test('the land and the boulders of a shared scene stand still in a morph under its volume limit', () => {
  const rocks = m.writeRocks([{ shape: 'Round', material: 'Slate', turn: 0 }, { shape: 'Round', material: 'Slate', turn: 0 }])
  for (const [name, settings, place] of [
    ['a lake cliff', m.preset(m.sceneIndex('Please Do Not Pull the Thread')), fieldKey],
    ['boulders', { ...m.preset(8), rocks }, (s) => seatKey(seatRocks(s))],
  ]) {
    const { shell, lab, run } = listening({ scene: false })
    shell.sharingHost.openScene(m.sceneJSON({ ...settings, audioLevel: 100 }, new m.CameraRig(), new m.Simulation(), 8))
    shell.morphTo(12)
    const seen = new Set()
    for (let i = 0; i < 40; i++) {
      run(1 / 60)
      assert.ok(shell.track.active)
      assert.equal(lab.settings.audioLevel, 10)
      seen.add(place(lab.live))
    }
    assert.equal(seen.size, 1, name)
  }
})

test('an A/B mix with a shared scene in it has the limit of what is kept', async () => {
  const other = 12
  for (const muted of [false, true]) for (const [name, act, expected] of [
    ['open', () => {}, limited],
    ['the shared side', ({ shell }) => shell.finishMix('apply'), limited],
    ['the built-in side', ({ shell, to }) => { to(1); shell.finishMix('apply') }, free],
    ['something of both', ({ shell, to }) => { to(0.8); shell.finishMix('apply') }, limited],
    ['a capture of both', ({ lab, shell, to }) => {
      to(0.8)
      lab.crossfader.capture('B')
      shell.syncMix('active')
      shell.finishMix('apply')
    }, limited],
    ['the shared side replaced', ({ shell }) => { shell.mixPicker = 'A'; shell.choosePreset(3) }, free],
    ['the shared side replaced, then Cancel', ({ shell }) => {
      shell.mixPicker = 'A'
      shell.choosePreset(3)
      shell.finishMix('cancel')
    }, limited],
  ]) {
    const made = listening({ muted })
    const { shell, lab } = made
    shell.openMix(other)
    act({ shell, lab, to: (position) => { lab.crossfader.seek(position); shell.syncMix() } })
    assert.deepEqual(await made.heard(), expected, `${name}, ${muted ? 'muted' : 'with sound'}`)
  }
})

/** Two scenes with the same boulders, whose falls seat them differently, mixed at `position`. */
function boulderMix(position) {
  const { shell, lab } = controller()
  lab.stage.scrub = lab.stage.transition = lab.stage.prepare = () => {}
  shell.canvas.focus = () => {}
  lab.settings = { ...m.preset(0), rocks: '2BACAAAAAFAAADA' }
  shell.openMix(m.sceneIndex('Red Maple Pass'))
  const far = lab.crossfader.slot('B')
  far.settings = { ...far.settings, rocks: lab.settings.rocks }
  lab.crossfader.seek(position)
  shell.syncMix()
  return { shell, lab, boulders: () => seatKey(seatRocks(shell.editable)), onScreen: () => seatKey(seatRocks(lab.settings)) }
}

test('an applied A/B mix is what stays on screen at the next edit', () => {
  const ways = {
    'applied': (shell) => shell.finishMix('apply'),
    'mixed with another scene': (shell) => shell.openMix(5),
  }
  for (const position of [0.4, 0.7]) for (const [name, leave] of Object.entries(ways)) {
    const { shell, boulders } = boulderMix(position)
    leave(shell)
    const kept = boulders()
    assert.ok(kept)
    shell.change({ detail: { exposure: shell.editable.exposure + 0.01 } })
    assert.equal(boulders(), kept, `${name} at ${position}`)
  }
})

test('what flows out of an A/B mix starts from what is on screen', () => {
  const ways = {
    'a morph': (shell) => shell.morphTo(5),
    'the die': (shell) => shell.randomScene(),
    'a tour': (shell) => shell.playTour(m.tours.find(({ name }) => name === 'Water study')),
  }
  for (const position of [0.4, 0.7]) for (const [name, leave] of Object.entries(ways)) {
    const { shell, lab, onScreen } = boulderMix(position)
    const seen = onScreen()
    leave(shell)
    assert.ok(!lab.crossfader && (shell.tour || shell.destination !== null))
    assert.equal(onScreen(), seen, `${name} at ${position}`)
  }
})

/** The Tour Editor beside the app, with its events connected as in the page. */
function editing(made, t) {
  const { shell } = made
  globalThis.localStorage = { getItem: () => null, setItem() {} }
  t.after(() => delete globalThis.localStorage)
  const editor = new TourEditor()
  const sync = () => {
    const changes = new Map([['player', editor.player], ['touring', editor.touring], ['draft', editor.seen]])
    editor.player = shell.tour ?? undefined
    editor.touring = shell.tour?.tour
    editor.willUpdate(changes)
    editor.seen = editor.draft
  }
  editor.dispatchEvent = ({ type, detail }) => {
    if (type === 'present-tour') shell.playTour(detail, true)
    if (type === 'play-tour-at') shell.playFromMarker({ detail })
    return true
  }
  sync()
  return {
    editor,
    async start(mode) {
      sync()
      editor.run(mode)
      assert.equal(editor.message, '')
      for (let i = 0; i < 300 && shell.tour.entering; i++) made.run(0.1)
      made.run(0.5)
      const now = [shell.tour.entering, ...await made.heard()]
      sync()
      return now
    },
  }
}

test('a shared tour in the Tour Editor stays someone else’s until it is saved', async (t) => {
  const changes = {
    'left as it is': () => {},
    'a longer hold': (editor) => editor.edit({ hold: 1.5 }),
    'no loop': (editor) => editor.updateDraft({ loop: false }),
    'one stop less, then undone': (editor) => { editor.move(1); editor.history(true) },
    'its JSON imported again': (editor) => {
      editor.json = editor.text(editor.draft)
      assert.ok(!editor.json.includes('shared'))
      importText(editor)
    },
  }
  const importText = (editor) => {
    const button = editor.transfer().values.filter((value) => typeof value === 'function').at(-1)
    button()
  }
  for (const [name, change] of Object.entries(changes)) for (const mode of ['play-tour', 'present-tour']) {
    for (const leave of [({ shell }) => shell.stopTour(), ({ gallery }) => gallery()]) {
      const made = listening({ scene: false })
      made.shell.sharingHost.openTour(loud('Theirs', 0))
      const { editor, start } = editing(made, t)
      leave(made)
      change(editor)
      assert.deepEqual(await start(mode), [false, ...limited], `${name}, ${leave}, ${mode}`)
    }
  }
  // Back to mine leaves it in the editor.
  const made = listening({ scene: false })
  const back = made.shell.sharingHost.session()
  made.shell.sharingHost.openTour(loud('Theirs', 0))
  const { editor, start } = editing(made, t)
  assert.ok(back())
  assert.deepEqual(await made.heard(), free)
  assert.deepEqual(await start('play-tour'), [false, ...limited])
  // Saved, it is one's own from the next start on.
  editor.run('save')
  assert.match(editor.message, /^Saved/)
  assert.deepEqual(await made.heard(), limited, 'nothing changes while it plays')
  editor.message = ''
  assert.deepEqual((await start('present-tour'))[1], undefined)
  // A file is someone else's too. What the person writes is not.
  const other = listening({ scene: false })
  const desk = editing(other, t)
  Object.defineProperty(desk.editor, 'isConnected', { value: true })
  await desk.editor.read({ size: 9, text: async () => JSON.stringify(loud('File', 0)) })
  assert.equal(desk.editor.draft.name, 'File')
  desk.editor.message = ''
  assert.deepEqual(await desk.start('play-tour'), [false, ...limited])
  desk.editor.json = JSON.stringify(loud('Typed', 0))
  desk.editor.pendingImport = true
  importText(desk.editor)
  assert.equal(desk.editor.draft.name, 'Typed')
  assert.equal((await desk.start('play-tour'))[1], undefined)
  // The page reloads for an update, and the edited copy comes back.
  keepSession(t)
  const before = listening({ scene: false })
  before.shell.sharingHost.openTour(loud('Theirs', 0))
  const unsaved = editing(before, t).editor
  unsaved.edit({ hold: 1.5 })
  unsaved.keepDraft()
  const reloaded = editing(listening({ scene: false }), t)
  assert.equal(reloaded.editor.message, 'Restored your unsaved tour.')
  assert.equal(reloaded.editor.draft.cues[0].hold, 1.5)
  reloaded.editor.message = ''
  assert.deepEqual(await reloaded.start('play-tour'), [false, ...limited])
})

test('Scene JSON limits a file and what is shared on screen, never what the person typed', async () => {
  const applied = async (muted, scene, act) => {
    const made = listening({ muted, scene })
    const { shell } = made
    const studio = new SceneStudio()
    const field = { value: '' }
    Object.defineProperty(studio, 'updateComplete', { value: Promise.resolve() })
    studio.renderRoot = { querySelector: (selector) => selector === 'textarea' ? field : { open: true, showModal() {}, close() {} } }
    const { renderRoot } = shell
    shell.renderRoot = { ...renderRoot, querySelector: (selector) => selector === 'scene-studio' ? studio : renderRoot.querySelector(selector) }
    shell.open('json')
    await new Promise(setImmediate)
    await act({
      read: () => studio.read({ name: 'a.json', size: 9, text: async () => loudScene }),
      type(text) {
        field.value = text ?? field.value
        const typed = studio.json().values.find((value) => typeof value === 'function')
        typed.call(studio)
      },
    })
    studio.restore()
    assert.equal(studio.status.replace(/^Loaded.*/, ''), '')
    return made.heard()
  }
  for (const muted of [false, true]) {
    assert.deepEqual(await applied(muted, false, ({ read }) => read()), limited, 'a file')
    assert.deepEqual(await applied(muted, true, () => {}), limited, 'the shared scene as it is')
    assert.deepEqual(await applied(muted, false, () => {}), free, 'one’s own scene as it is')
    assert.deepEqual(await applied(muted, true, ({ type }) => type(loudScene)), [undefined, 100], 'typed')
    assert.deepEqual(await applied(muted, false, async ({ read, type }) => { await read(); type() }), [undefined, 100], 'a file, then edited')
  }
})

test('an update and Back keep whose scene and tour it is', async () => {
  const mine = loud('Mine', 0)
  for (const [way, restored] of Object.entries(returns)) {
    const reopen = async (made) => {
      const again = restored(made)
      const { audio } = again.lab
      audio.toggle = async () => { audio.enabled = !audio.enabled }
      if (!audio.enabled) await again.shell.sound()
      return Object.assign(again, { heard: () => [audio.ceiling, again.shell.editable.audioLevel] })
    }
    // One's own tour is on its way in over a shared scene, muted or not.
    for (const muted of [false, true]) {
      const entering = listening({ muted })
      entering.shell.playTour(mine)
      entering.run(0.5)
      const again = await reopen(entering)
      assert.ok(again.shell.tour.entering)
      assert.deepEqual(again.heard(), limited, way)
      for (let i = 0; i < 40; i++) again.run(0.1)
      assert.deepEqual([again.shell.tour.entering, ...again.heard()], [false, ...free], way)
      // Past the middle of a fade its first scene is on screen already.
      const fading = listening({ muted })
      fading.shell.calm = { matches: true }
      fading.shell.playTour(mine)
      for (let i = 0; i < 300 && !fading.shell.track.arriving; i++) fading.run(0.05)
      assert.ok(fading.shell.track.active && fading.shell.tour.entering)
      const landed = await reopen(fading)
      assert.deepEqual([landed.shell.tour.entering, ...landed.heard()], [false, ...free], way)
    }
    // A shared tour, a shared scene and either side of a mix stay limited.
    const touring = listening({ scene: false })
    touring.shell.sharingHost.openTour(loud('Theirs', 0))
    const tour = await reopen(touring)
    tour.run(3)
    assert.deepEqual(tour.heard(), limited, way)
    assert.deepEqual((await reopen(listening())).heard(), limited, way)
    const mixing = listening()
    mixing.shell.openMix(12)
    const mix = await reopen(mixing)
    mix.shell.mixPicker = 'A'
    mix.shell.choosePreset(3)
    assert.deepEqual(mix.heard(), free, way)
  }
  // Text kept by an earlier version only has the limit.
  const { shell } = listening()
  const { owners, ...before } = JSON.parse(shell.session())
  assert.deepEqual(owners.map(({ shared }) => shared), [true])
  const updated = watching()
  updated.shell.restoreSession(JSON.stringify(before))
  assert.equal(updated.lab.audio.ceiling, 10)
  updated.shell.load(12)
  assert.equal(updated.lab.audio.ceiling, undefined)
})

function controllerStudio(shell, state, resume) {
  const routes = [], warnings = []
  const ctx = Object.assign(new EventTarget(), {
    state, currentTime: 0, resume,
    createConstantSource: () => ({ offset: {}, connect() {}, start() {}, stop() {}, disconnect() {} }),
  })
  shell.lab.audio.studio = {
    ctx, output: {}, levels: { route(level, muted) { routes.push([level, muted]) } },
    beginVoice() {}, cancelTransition() {}, silence() {}, retire() {},
  }
  shell.hint = text => warnings.push(text)
  return { ctx, routes, warnings }
}

test('Turn on pressed twice while the sound starts leaves it on', async () => {
  const { shell, lab: { audio } } = controller()
  let started
  const { ctx, routes, warnings } = controllerStudio(shell, 'suspended', () => new Promise(done => { started = done }))
  const presses = [1, 2].map(() => shell.wakeVoice({ detail: 'PanFord' }))
  assert.equal(audio.state, 'starting')
  ctx.state = 'running'
  started()
  await Promise.all(presses)
  assert.deepEqual([audio.enabled, audio.state], [true, 'running'])
  assert.deepEqual(routes, [[undefined, false]])
  assert.deepEqual(warnings, [])
})

test('a speaker tap mutes only local playback when split, and master power still silences both outputs', async () => {
  for (const relink of [false, true]) {
    const { shell, lab: { audio } } = controller()
    const { routes, warnings } = controllerStudio(shell, 'running')
    const air = shell.broadcast, taps = []
    let stopped = 0, detached = 0
    audio.enabled = true
    audio.capture = stream => {
      taps.push(stream)
      return { track: { readyState: 'live', stop() { stopped++ } }, detach() { detached++ } }
    }
    air.state = 'live'
    air.setStreamLevel(64)
    shell.speakers()
    assert.deepEqual([audio.enabled, air.speakersOn, routes.at(-1)], [true, false, [64, true]])
    shell.speakers()
    assert.deepEqual([audio.enabled, air.speakersOn, routes.at(-1)], [true, true, [64, false]])
    assert.deepEqual([taps, stopped, detached], [[true], 0, 0])
    if (relink) {
      air.setStreamLevel(undefined)
      shell.speakers()
      await new Promise(setImmediate)
    } else await shell.sound()
    assert.deepEqual([audio.enabled, air.speakersOn, air.active], [false, false, true])
    assert.deepEqual([taps, stopped, detached, warnings], [[true], 1, 1, []])
  }
})

test('with its output lost, sound can still be muted, and an instrument leaves it on', async () => {
  const { shell, lab: { audio } } = controller()
  const { warnings } = controllerStudio(shell, 'suspended', () => new Promise(() => {}))
  Object.defineProperty(audio, 'lost', { get: () => audio.enabled })
  audio.enabled = true
  await shell.wakeVoice({ detail: 'PanFord' })
  assert.equal(audio.enabled, true)
  await shell.sound()
  assert.equal(audio.enabled, false)
  assert.deepEqual(warnings, [])
})

test('scene history and validated imports hand off decks, ordinary Undo and rejected imports do not', () => {
  const { shell, lab } = watching()
  const cuts = [], tape = []
  lab.audio.jump = (before, after) => cuts.push([before.audioApollo, after.audioApollo])
  Object.defineProperty(lab.audio, 'jog', { value: { delayed: true, move: command => tape.push(command.type) } })
  const file = lab.json()
  shell.edits.look()
  shell.change({ detail: { audioApollo: 76, effectChains: { Apollo: ['BLKH0LE', 'EQ'] } } })
  shell.edits.look()
  shell.edits.undo()
  shell.edits.redo()
  assert.equal(lab.settings.audioApollo, 76)
  assert.throws(() => shell.applyShared('{"settings":null}'))
  assert.deepEqual([cuts, tape], [[], []])
  shell.load(4)
  shell.edits.look()
  shell.edits.undo()
  assert.equal(lab.settings.audioApollo, 76)
  assert.deepEqual(lab.settings.effectChains.Apollo, ['BLKH0LE', 'EQ'])
  shell.edits.redo()
  shell.edits.undo()
  shell.applyShared(file)
  assert.deepEqual(cuts, [[76, 0], [0, 76], [76, 0], [0, 76], [76, 0]])
  assert.deepEqual(tape, Array(5).fill('scene'))
})

test('a saved A/B mix returns to live speakers without collapsing the two decks', () => {
  const { shell, lab } = watching()
  Object.defineProperty(shell, 'fader', { value: undefined })
  lab.stage.scrub = () => {}
  shell.openMix(5)
  lab.crossfader.seek(0.8)
  shell.syncMix()
  const file = lab.json(), tape = []
  Object.defineProperty(lab.audio, 'jog', { value: { delayed: true, move: command => tape.push(command.type) } })
  lab.audio.jump = () => assert.fail('A/B mix already owns both decks')
  shell.applyShared(file)
  assert.deepEqual(tape, ['scene'])
  assert.equal(lab.crossfader.slot('B').index, 5)
  assert.equal(lab.crossfader.active, lab.crossfader.slot('B'))
})

test('manual and automatic tour changes reset the tape but invalid seeks keep it', () => {
  const { shell, lab, run } = watching(briefly('Four', 0, 4, true))
  const tape = []
  Object.defineProperty(lab.audio, 'jog', { value: { delayed: true, move: command => tape.push(command.type) } })
  run(2.5)
  assert.ok(tape.length > 0 && tape.every(action => action === 'scene'))
  tape.length = 0
  shell.jumpToCue(-1)
  assert.deepEqual(tape, [])
  shell.jumpToCue(0)
  assert.deepEqual(tape, ['scene'])
  shell.stepCue(1)
  assert.deepEqual(tape, ['scene', 'scene'])
})

test('manual scene picks return delayed speakers to live while an instrument edit keeps replay', () => {
  for (const pick of [shell => shell.randomScene(), shell => shell.stepScene(1), shell => shell.load(3)]) {
    const { shell, lab } = watching()
    const moves = []
    const jog = { delayed: true, move: action => moves.push(action) }
    Object.defineProperty(lab.audio, 'jog', { value: jog })
    shell.change({ detail: { audioApollo: 76 } })
    assert.deepEqual(moves, [])
    pick(shell)
    assert.deepEqual(moves, [{ type: 'scene' }])
    // A second selection can immediately follow a backward step. The
    // audio thread has not yet reported that the head is behind.
    jog.delayed = false
    jog.move({ type: 'step', seconds: -1 })
    shell.load(2)
    assert.deepEqual(moves.slice(1), [{ type: 'step', seconds: -1 }, { type: 'scene' }])
  }
})

test('manual scene cuts hand the previous instrument chain to the mixer before replacing the picture', () => {
  for (const move of [shell => shell.stepScene(1), shell => shell.stepScene(-1), shell => shell.load(4),
    shell => shell.shuffle({ detail: { wild: false, strength: 50, tilt: 0, shape: 50, includeDisplay: false } })]) {
    const { shell, lab } = controller()
    lab.settings = { ...lab.settings, audioApollo: 76, effectChains: { Apollo: ['BLKH0LE', 'EQ'] } }
    const old = lab.settings
    let next
    lab.audio.jump = (from, to) => {
      assert.equal(from, old)
      assert.equal(lab.settings, old)
      assert.equal(next, undefined)
      next = to
    }
    move(shell)
    assert.equal(lab.settings, next)
    assert.notEqual(lab.settings, old)
    shell.change({ detail: { audioLevel: 17 } })
  }
})

test('a scene that takes over at once ends the echo of the last one, and an edit keeps it', () => {
  const { shell, lab } = controller()
  const cleared = []
  lab.audio.clearTail = end => { cleared.push(end ?? 'all') }
  const after = act => { cleared.length = 0; act(); return [...cleared] }
  let apply
  Object.defineProperty(shell, 'fader', { value: undefined })
  Object.defineProperty(shell, 'studio', { value: { open: (_mode, _text, done) => { apply = done } } })
  const text = lab.json(), back = shell.sharingHost.session()
  for (const [name, act] of Object.entries({
    gallery: () => shell.load(3),
    'arrow keys': () => shell.stepScene(1),
    'Surprise me': () => shell.shuffle({ detail: { wild: false, strength: 50, tilt: 0, shape: 50, includeDisplay: false } }),
    link: () => shell.applyShared(text),
    JSON: () => { shell.open('json'); apply(text) },
    Back: () => assert.ok(back()),
  })) assert.ok(after(act).includes('all'), name)

  // An A/B mix loses the echo of the side that is replaced. The side left
  // behind loses its deck.
  lab.stage.scrub = () => {}
  shell.openMix(5)
  shell.mixPicker = 'B'
  assert.deepEqual(after(() => shell.choosePreset(6)), ['to'])
  shell.mixPicker = 'A'
  assert.deepEqual(after(() => shell.choosePreset(7)), ['from'])
  assert.deepEqual(after(() => { lab.crossfader.seek(0.8); shell.syncMix() }), [])
  assert.deepEqual(after(() => shell.change({ detail: { audioPanFordSpace: 90 } })), [])
  shell.mixPicker = 'A'
  assert.deepEqual(after(() => shell.choosePreset(8)), ['from'])
  assert.deepEqual(after(() => shell.finishMix('apply')), [])
  assert.deepEqual(after(() => { shell.openMix(5); shell.finishMix('cancel') }), ['all'])

  for (const patch of [{ audioPanFordSpace: 40 }, { audioPanFord: 0 }, { flow: 3 }, { path: 'Drift' }])
    assert.deepEqual(after(() => shell.change({ detail: patch })), [], JSON.stringify(patch))
  assert.deepEqual(after(() => shell.flip()), [])
})

test('Stop on the way in settles only the faders of a macro tour that is on screen', () => {
  const { shell, lab, run } = watching()
  lab.settings = { ...lab.settings, routes: { ...lab.settings.routes, macro1: 1 } }
  const macros = m.tours.find((tour) => tour.openMacros)
  shell.playTour(macros)
  run(0.5)
  shell.stopTour()
  assert.equal(lab.settings.routes.macro1, 1, 'the scene keeps its own')
  shell.openTour(macros)
  shell.playNext(long)
  shell.jumpToCue(macros.cues.length - 1)
  shell.stepCue(1)
  run(0.5)
  assert.deepEqual([shell.tour.tour.name, lab.settings.routes.macro1], ['Long', 4])
  shell.stopTour()
  assert.equal(lab.settings.routes.macro1, undefined)
})

test('looking at another tour leaves the one that plays alone, and a picked one flows in behind the menu', () => {
  const made = watching(short)
  const { shell, run } = made
  shell.cueTour({ detail: long })
  assert.equal(shell.tour.tour, short)
  shell.stopTour()
  shell.popup = 'tours'
  shell.cueTour({ detail: short })
  shell.cueTour({ detail: long })
  assert.deepEqual([run(1), made.now, shell.tour.cued], ['0', ['Long', 0, undefined], true])
  shell.popup = null
  assert.deepEqual([run(9), shell.tour.held], ['0 4', true])
  shell.startFromLibrary({ detail: structuredClone(long) })
  assert.deepEqual([run(1.5), shell.tour.cued], ['4', false])
  // The last one picked counts, also while the first one flows in.
  const again = watching()
  again.shell.cueTour({ detail: short })
  again.run(0.5)
  again.shell.cueTour({ detail: long })
  again.shell.cueTour({ detail: structuredClone(short) })
  assert.deepEqual([again.run(4), again.now[0]], ['20 0', 'Short'])
})

test('Play lets a transition land before the tour flows in, and a link opens at once', () => {
  const { shell, lab, run } = watching()
  shell.morphTo(12)
  run(0.5)
  assert.ok(shell.track.active)
  const { flow } = lab.settings
  shell.playTour(short)
  assert.equal(lab.settings.flow, flow, 'nothing jumps')
  assert.deepEqual([run(4), shell.tour.tour.name], ['20 12 0', 'Short'])
  shell.morphTo(12)
  run(0.5)
  shell.playTour(short)
  shell.stopTour()
  run(2)
  assert.equal(shell.tour, null, 'Stop wins')
  shell.sharingHost.openTour(long)
  assert.deepEqual([lab.index, shell.tour.departing], [4, false])
  run(1.5)
  shell.playTour(short)
  shell.jumpToCue(2)
  assert.deepEqual([run(2.5), shell.tour.tour.name], ['6 4', 'Long'], 'and so does a jump')
})

test('while paused a pick cuts, and Play starts the water and flows in', () => {
  const { shell, lab, run } = watching()
  shell.morphTo(12)
  run(0.5)
  lab.sim.paused = true
  shell.cueTour({ detail: short })
  assert.deepEqual([lab.index, shell.track.active, lab.sim.paused], [0, false, true])
  shell.playTour(long)
  assert.deepEqual([lab.sim.paused, run(3.5), shell.tour.tour.name], [false, '0 4', 'Long'])
  // A transition that was paused on screen lands first.
  shell.morphTo(12)
  run(0.5)
  lab.sim.paused = true
  shell.playTour(short)
  assert.deepEqual([run(4), shell.tour.tour.name], ['4 12 0', 'Short'])
})

test('with reduced motion a tour fades in', () => {
  const { shell, run } = watching(short)
  const calm = { matches: false }
  shell.calm = calm
  shell.playNext(long)
  assert.equal(shell.tour.follow.exit.mode, 'Soft morph')
  calm.matches = true
  assert.equal(shell.tour.follow.exit.mode, 'Fade')
  shell.playTour(long)
  assert.deepEqual([shell.tour.exit.mode, run(2)], ['Fade', '0 4'])
})

test('a release reload waits for a paused fade to finish and saves the arriving cue', () => {
  const { shell, lab } = controller()
  const cues = m.presets
    .slice(0, 2)
    .map(({ name }) => ({ scene: name, mode: 'Fade', hold: 1, out: 0.5, in: 1 }))
  shell.tour = new m.TourPlayer({ name: 'Rehearsal', loop: false, cues })
  const template = shell.render()
  const hook = (property) => template.values[template.strings.findIndex((s) => s.endsWith(`${property}=`))]
  const busy = hook('.busy')
  const snapshot = hook('.snapshot')
  assert.equal(busy(), false)
  shell.destination = 1
  assert.equal(busy(), true, 'a requested manual transition can still be loading its landscape')
  shell.destination = null
  shell.tour.depart()
  assert.equal(busy(), true, 'a presenter can request a transition before the first draw')
  shell.tour.seek(0)
  for (let i = 0; i < 17; i++) shell.advanceTour(0.1)
  assert.equal(lab.index, 1)
  assert.equal(shell.tour.position, 0)
  assert.equal(busy(), true)
  lab.sim.paused = true
  shell.advanceTour(0.1)
  assert.equal(busy(), true)
  lab.sim.paused = false
  for (let i = 0; i < 9; i++) shell.advanceTour(0.1)
  assert.equal(busy(), false)
  const data = JSON.parse(snapshot())
  assert.equal(data.position, 1)
  assert.ok(data.elapsed > 0 && data.elapsed < 1)
  const resumed = new m.TourPlayer(data.tour, data.manual)
  assert.ok(resumed.seek(data.position, data.elapsed))
  assert.equal(resumed.remaining, shell.tour.remaining)
  for (const input of [undefined, -0.25, '0.5', NaN, Infinity]) {
    resumed.seek(1, input)
    assert.equal(resumed.elapsedHold, 0)
  }
  resumed.seek(1, 10)
  assert.equal(resumed.elapsedHold, 1)
  assert.equal(JSON.parse(data.scene).preset, data.tour.cues[data.position].scene)
})

test('manual ticks survive skipped frames, respect the draw budget and never leak into a load', () => {
  const { lab } = controller()
  const steps = []
  lab.stage.renderer.render = (_output, _camera, _sim, _settings, count) => steps.push(count)
  lab.pacer.allow = (now) => now > 10
  for (let i = 0; i < 27; i++) lab.step()
  lab.animate(10)
  assert.equal(lab.sim.time, 0)
  lab.animate(20)
  lab.animate(30)
  assert.deepEqual(steps, [24, 3])
  assert.ok(lab.sim.paused)
  for (const t of [lab.sim.time, lab.sim.signalTime]) assert.ok(Math.abs(t - 27 * m.STEP) < 1e-10)
  const saved = lab.json()
  lab.step()
  lab.applyScene(saved)
  lab.animate(40)
  assert.equal(steps.at(-1), 0)
})

test('both router viewfinders use a compact surface and refresh immediately after reopening', t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  for (const preview of [true,false]) {
    const monitor = new VideoMonitor({ dataset: preview ? {} : { programBus: '' } }, 'wide', preview)
    const frames = []
    monitor.display.draw = (_device, _image, w, h) => frames.push([w,h])
    for (const time of [0,16,42,50]) {
      now = time
      monitor.paint({}, {}, false)
    }
    assert.deepEqual(frames, [[384,216],[384,216]])
    monitor.close()
    assert.ok(monitor.paint({}, {}, false))
  }
})

test('a suspended router viewfinder can recover on return or device replacement', () => {
  const monitor = new VideoMonitor({}, 'wide', true)
  const first = {}, replacement = {}
  let attempts = 0
  monitor.display.draw = () => {
    if (++attempts < 3) throw Error('Canvas unavailable')
  }
  monitor.paint(first, {}, true)
  monitor.paint(first, {}, true)
  assert.equal(attempts,1)
  monitor.close(true)
  monitor.paint(first, {}, true)
  assert.equal(attempts,2)
  assert.ok(monitor.paint(replacement, {}, true))
  monitor.close()
})

test('a tour viewfinder preserves portrait, square and wide frames without a second letterbox', () => {
  const output = []
  const monitor = new VideoMonitor({}, 'source')
  monitor.display.draw = (_device, _image, w, h, reusable) => output.push([w, h, reusable])
  for (const [width, height] of [[720,1280],[1080,1080],[3840,1600],[1920,1080]]) {
    assert.ok(monitor.paint({}, { width, height }, true))
  }
  assert.deepEqual(output, [[360,640,false],[640,640,false],[640,267,false],[640,360,false]])
  monitor.close()
})

// Keep the actual Lab and monitor clocks. Replace only the WebGPU draw.
function displays(t) {
  const { lab } = controller()
  lab.camera.reducedMotion = true
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const draws = { stage: [], glass: [], video: [], sky: [] }
  const glass = new GlassMonitor({}, () => {})
  const video = new VideoMonitor({})
  const sky = new SkyMonitor({}, () => {})
  for (const [name, screen] of Object.entries({ glass, video, sky }))
    screen.display.draw = () => draws[name].push(now)
  const panorama = { width: 512 }, frame = { revision: 0, heading: 0 }
  lab.stage.renderer.render = () => {
    draws.stage.push(now)
    frame.revision++
  }
  lab.stage.renderer.paintSky = (monitor, _camera, force) => {
    if (frame.revision) monitor.paint(lab.device, panorama, frame, force)
  }
  const draw = time => {
    now = time
    lab.animate(time)
  }
  return { lab, glass, video, sky, draws, draw }
}

test('a scene preview draws at the frame limit, not below it', async () => {
  // Screens report each refresh to a tenth of a millisecond, some of them early.
  for (const [hz, fps] of [[60, 60], [60, 30], [120, 60], [120, 24]]) {
    const { lab } = controller()
    const stage = new lab.stage.constructor(lab.budget)
    let drawn = 0
    stage.renderer = lab.stage.renderer
    stage.draw = () => { drawn++ }
    lab.previewStage = stage
    lab.previewPacer.allow = () => true
    lab.setLimits({ ...lab.budget.limits, fps })
    lab.preview({
      dataset: {},
      hasAttribute: () => false,
      getContext: () => ({ configure() {}, getCurrentTexture() {} }),
    }, 0, undefined, undefined, m.preset(0))
    await new Promise((resolve) => setImmediate(resolve))
    const start = performance.now()
    for (let i = 0; i <= 5 * hz; i++) labDocument.nextFrame(start + Math.floor((10_000 * i) / hz) / 10)
    assert.ok(Math.abs(drawn - 5 * fps) <= 1, `${drawn / 5} fps under a limit of ${fps} at ${hz} Hz`)
  }
})

test('live edits keep the ordinary monitor cadence, resize and paused changes paint immediately', async t => {
  const { lab, glass, sky, video, draws, draw } = displays(t)
  glass.resize(120, 80)
  lab.watchGlass(glass)
  lab.watchSky(sky)
  lab.videoMonitors.add(video)
  draw(0)
  await Promise.resolve()
  for (let time = 10; time <= 150; time += 10) {
    if (time <= 100) lab.invalidate()
    draw(time)
  }
  assert.equal(draws.stage.length, 16)
  for (const name of ['glass', 'video', 'sky']) assert.deepEqual(draws[name], [0, 50, 100, 150])
  lab.canvas.clientWidth = 1024
  draw(151)
  lab.sim.paused = true
  lab.invalidate()
  draw(152)
  lab.step()
  draw(153)
  draw(154)
  for (const times of Object.values(draws)) assert.deepEqual(times.slice(-3), [151, 152, 153])
})

test('the shared glass samples the whole stage and never gives way to the CSS filter once it shows', async t => {
  const { lab, draw } = displays(t)
  const reveals = [], areas = []
  const glass = new GlassMonitor({}, shown => reveals.push(shown))
  glass.display.draw = (_device, _picture, width, height, ...rest) => areas.push([width, height, rest.filter(Boolean)])
  glass.resize(120, 80)
  lab.watchGlass(glass)
  for (let now = 0; now <= 200; now += 50) {
    draw(now)
    await Promise.resolve()
    if (now === 100) glass.resize(130, 80)
  }
  assert.deepEqual(reveals, [true])
  assert.deepEqual(areas, [[120, 80, []], [120, 80, []], [120, 80, []], [130, 80, []], [130, 80, []]])
})

test('the canvas is measured after a resize, not before every draw', t => {
  const { lab, draw } = displays(t)
  let reads = 0, width = 1280
  Object.defineProperty(lab.canvas, 'clientWidth', { get: () => { reads++; return width } })
  // The browser reports to this observer. Here the test clears the size as it would.
  lab.watchSize = { disconnect() {} }
  for (let time = 0; time <= 100; time += 10) draw(time)
  assert.equal(reads, 1)
  width = 1024
  lab.shown = undefined
  for (let time = 110; time <= 200; time += 10) draw(time)
  assert.equal(reads, 2)
  lab.invalidate()
  draw(210)
  assert.equal(reads, 3)
})

for (const name of ['glass', 'video', 'sky']) {
  test(`a paused camera settling between samples updates the ${name} monitor once and goes idle`, async t => {
    const { lab, glass, sky, video, draws, draw } = displays(t)
    if (name === 'glass') {
      glass.resize(120, 80)
      lab.watchGlass(glass)
    } else if (name === 'sky') lab.watchSky(sky)
    else lab.videoMonitors.add(video)
    lab.settings.smoothing = 0
    lab.sim.paused = true
    draw(0)
    await Promise.resolve()
    lab.camera.orbitBy(8, 1)
    draw(10)
    draw(20)
    draw(30)
    draw(80)
    // Only the sky can reuse the last source after presentation.
    assert.deepEqual(draws.stage, name === 'sky' ? [0, 10] : [0, 10, 20])
    assert.deepEqual(draws[name], [0, 20])
    assert.equal(lab.sim.time, 0)
  })
}

test('a reopened monitor and resized glass refresh independently of other live screens', async t => {
  const { lab, glass, video, draws, draw } = displays(t)
  glass.resize(120, 80)
  lab.watchGlass(glass)
  const panel = Object.assign(new EventTarget(), { hasAttribute: () => false })
  const canvas = { isConnected: true, getRootNode: () => null, closest: () => panel, hasAttribute: name => {
    assert.equal(name, 'data-preview-bus')
    return false
  } }
  const disconnect = lab.watchVideo(canvas)
  canvas.intersect(true)
  const [screen] = lab.videoMonitors
  screen.display.draw = video.display.draw
  draw(0)
  // Resize before the first glass submission has finished.
  assert.ok(glass.resize(130, 80))
  draw(1)
  await Promise.resolve()
  draw(50)
  canvas.intersect(false)
  assert.equal(glass.resize(130, 80), false)
  draw(51)
  canvas.intersect(true)
  draw(52)
  labDocument.hidden = true
  labDocument.dispatchEvent(new Event('visibilitychange'))
  draw(53)
  labDocument.hidden = false
  labDocument.dispatchEvent(new Event('visibilitychange'))
  draw(54)
  draw(100)
  draw(150)
  assert.ok(glass.resize(140, 80))
  draw(151)
  disconnect()
  lab.sim.paused = true
  draw(152)
  assert.equal(draws.stage.at(-1), 151, 'detaching a deferred monitor leaves a paused scene idle')
  assert.deepEqual(draws.glass, [0, 1, 50, 100, 150, 151])
  assert.deepEqual(draws.video, [0, 50, 52, 54, 100, 150])
})

test('the first automatic launch after a cut uses the arriving collision terrain', async () => {
  const from = m.sceneIndex('Through the Ferns')
  const to = m.sceneIndex('Soft Reset')
  const { lab, shell } = controller()
  const { device, renderer, output, maps } = setup(m.preset(to))
  try {
    lab.stage.attach(renderer)
    lab.context.getCurrentTexture = () => output
    const first = async (time) => {
      shell.load(to)
      await new Promise(setImmediate) // its effects compile first
      lab.animate(time)
      const stone = lab.sim.bodies.find((b) => b.kind === 'stone')
      assert.ok(stone)
      return [lab.sim.time, ...stone.p.toArray(), ...stone.v.toArray()]
    }
    const fresh = await first(20)
    shell.load(from)
    lab.animate(40)
    assert.deepEqual(await first(60), fresh)
  } finally {
    lab.stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('the last scene plays on and every clock of the next one holds while it compiles, even if that fails', async (t) => {
  let canceled = 0
  globalThis.cancelAnimationFrame = () => { canceled++ }
  t.after(() => { delete globalThis.cancelAnimationFrame })
  for (const ending of ['resolve', 'reject', 'lost device']) {
    const { lab, shell } = controller()
    const cues = [0, 4].map((index) => ({ scene: m.presets[index].name, mode: 'Cut', hold: 1, out: 0, in: 0 }))
    const draws = []
    const errors = []
    lab.onError = (reason) => errors.push(reason)
    const names = new Map([0, 4].map((index) => [m.preset(index).flow, index]))
    assert.equal(names.size, 2)
    lab.stage.renderer.render = (_output, _camera, _sim, { flow }) => draws.push(names.get(flow))
    let end
    lab.stage.renderer.prefetch = () => new Promise((resolve, reject) => { end = { resolve, reject } })
    lab.animate(20)
    assert.deepEqual(draws, [0])
    shell.load(4)
    shell.tour = new m.TourPlayer({ name: 'Held', loop: false, cues })
    const before = [lab.sim.time, lab.sim.signalTime, shell.tour.position, shell.tour.elapsedHold]
    for (const now of [40, 2000, 9000]) lab.animate(now)
    assert.deepEqual(draws, [0, 0, 0, 0])
    assert.deepEqual([lab.sim.time, lab.sim.signalTime, shell.tour.position, shell.tour.elapsedHold], before)
    assert.match(lab.beginPhoto(), /finish loading/)
    if (ending === 'lost device') {
      lab.fail('The graphics device was lost.')
      end.reject(Error('Lost'))
      assert.deepEqual(errors, ['The graphics device was lost.'])
      assert.equal(canceled, 1)
      continue
    }
    end[ending](Error('Compile'))
    await new Promise(setImmediate)
    lab.animate(9016)
    assert.deepEqual(draws, [0, 0, 0, 0, 4])
    // The wait itself is not added to the cue or the water.
    assert.ok(shell.tour.elapsedHold < 0.1 && lab.sim.time < 0.1)
    assert.deepEqual(errors, [])
  }
})

test('a scene that keeps the last picture for a while says so until it is over', async (t) => {
  globalThis.cancelAnimationFrame = () => {}
  t.after(() => { delete globalThis.cancelAnimationFrame })
  for (const ending of ['ready', 'menu', 'lost device']) {
    const { lab, shell } = controller()
    const told = []
    lab.onWait = (waiting) => told.push(waiting)
    lab.onError = () => {}
    let ready
    lab.stage.renderer.prefetch = () => new Promise((resolve) => { ready = resolve })
    lab.animate(20)
    assert.equal(shell.agentHost.loading, false)
    shell.load(4)
    assert.equal(shell.agentHost.loading, true, 'an agent hears of it at once')
    for (const now of [40, 60, 180]) lab.animate(now)
    assert.equal(shell.agentHost.loading, true)
    assert.deepEqual(told, [], 'a short wait passes without a word')
    for (const now of [200, 220, 2000]) lab.animate(now)
    assert.deepEqual(told, [true])
    // A wait is not a slow frame, so it must not lower the resolution.
    assert.deepEqual([lab.frames, lab.report], [0, 2000])
    if (ending === 'lost device') lab.fail('The graphics device was lost.')
    else if (ending === 'menu') lab.obscured = () => true
    else {
      ready()
      await new Promise(setImmediate)
    }
    lab.animate(2020)
    lab.animate(2040)
    assert.deepEqual(told, [true, false], ending)
    if (ending === 'ready') assert.equal(shell.agentHost.loading, false)
  }
})

for (const [scene, patch] of [['the last scene', {}], ['a last scene with an LFO', { routes: { wind: 1 } }]])
test(`a pause and the volume reach ${scene} while its picture waits for the next one`, async () => {
  const { lab, shell } = controller()
  const heard = []
  const edits = []
  lab.audio.enabled = true
  // The cut of a tour is for the next scene, so the sound has to know which one this is.
  lab.audio.updateScene = (paused, settings, _time, _area, _mix, waiting) => {
    if (waiting) edits.push(settings)
    heard.push([paused, settings.flow, settings.audioLevel, settings.audioTempo, !!waiting])
  }
  lab.audio.holdFrame = () => heard.push('held')
  shell.change({ detail: { flow: 3.21, audioLevel: 40, audioTempo: 97, ...patch } })
  lab.animate(20)
  const [, flow, level] = heard.at(-1)
  assert.deepEqual(heard.at(-1), [false, 3.21, 40, 97, false])
  // The outgoing frame can have tens of thousands of settings. A volume
  // move should only override the level and leave the frame intact.
  const last = lab.heard.settings
  let ready
  lab.stage.renderer.prefetch = () => new Promise((resolve) => { ready = resolve })
  shell.load(4)
  heard.length = 0
  const frames = (...times) => { for (const now of times) lab.animate(now) }
  // The volume and flow of the next scene do not reach the old one.
  frames(40, 60)
  assert.deepEqual(heard, [])
  shell.change({ detail: { audioLevel: 12 } })
  frames(80, 100)
  assert.deepEqual(heard, [[false, flow, 12, 97, true]])
  lab.sim.paused = true
  frames(120)
  assert.equal(heard.at(-1), 'held')
  heard.length = 0
  lab.sim.paused = false
  frames(140, 160)
  assert.deepEqual(heard, [[false, flow, 12, 97, true]])
  for (const edit of edits) {
    assert.deepEqual(Object.keys(edit), ['audioLevel'])
    assert.equal(Object.getPrototypeOf(edit), last)
  }
  assert.equal(last.audioLevel, level)
  ready()
  await new Promise(setImmediate)
  heard.length = 0
  frames(180)
  assert.deepEqual(heard, [[false, lab.settings.flow, 12, lab.settings.audioTempo, false]])
  assert.notEqual(lab.settings.flow, flow)
})

// A lab that notes each picture, and compiles an effect only when the test says so.
function waitingLab(index = 0, change = {}) {
  const { lab, shell } = controller(), pictures = [], clears = [], state = { now: 0, compiles: false }
  lab.index = index
  lab.settings = { ...m.preset(index), ...change }
  lab.camera.frame(lab.settings)
  Object.assign(lab.stage.renderer, {
    render(_output, camera, sim, live) {
      if (state.breaks) throw Error('Nothing to draw with')
      pictures.push({ sim, camera, time: sim.time, live, view: camera.vp.elements.map((x) => +x.toFixed(9)).join(), bodies: sim.bodies.map((b) => b.p.toArray().join()).join(' ') })
    },
    clear: () => clears.push(pictures.length),
    prefetch: () => state.compiles ? new Promise((resolve) => { state.ready = async () => { resolve(); await new Promise(setImmediate) } }) : undefined,
  })
  const play = (frames) => { for (let i = 0; i < frames; i++) { state.now += 16; lab.animate(state.now) } }
  return { lab, shell, pictures, clears, state, play }
}

test('a scene that was left plays on just as it would have, until the next one can be drawn', async () => {
  // Drops fall, the camera drifts and an oscillator swings.
  const change = { path: 'Orbit', routes: { mist: 1 }, rateA: 0.5, depthA: 20 }
  const stays = waitingLab(0, change), goes = waitingLab(0, change)
  stays.play(150)
  goes.play(100)
  goes.state.compiles = true
  const { lab } = goes, { sim, camera } = lab, before = goes.clears.length
  goes.shell.load(4)
  goes.play(50)
  const seen = ({ time, view, bodies, live: { mist, flow } }) => ({ time, view, bodies, mist, flow })
  assert.deepEqual(goes.pictures.map(seen), stays.pictures.map(seen))
  assert.ok(new Set(goes.pictures.slice(-50).map(({ view }) => view)).size > 40, 'the camera moves')
  assert.equal(goes.clears.length, before, 'its waves stay')
  // The next scene has not begun meanwhile.
  assert.deepEqual([lab.sim, lab.camera, lab.sim.time, lab.sim.bodies.length], [sim, camera, 0, 0])
  goes.state.compiles = false
  await goes.state.ready()
  goes.play(1)
  assert.equal(goes.clears.length, before + 1)
  const first = goes.pictures.at(-1)
  assert.deepEqual([first.sim, first.live.flow, goes.pictures.length], [sim, m.preset(4).flow, 151])
  assert.ok(first.time < 0.1)
})

test('a pause holds the scene that was left, and Play goes on from there', async () => {
  const { lab, shell, pictures, state, play } = waitingLab()
  play(10)
  state.compiles = true
  shell.load(4)
  play(5)
  lab.sim.paused = true
  play(100)
  assert.equal(pictures.length, 15)
  lab.sim.paused = false
  play(5)
  assert.equal(pictures.length, 20)
  assert.ok(pictures.at(-1).time - pictures[14].time < 0.15, 'the pause is not made up for')
})

test('of two scenes picked in a row only the second one comes', async () => {
  const { shell, pictures, state, play } = waitingLab()
  play(10)
  state.compiles = true
  shell.load(4)
  play(5)
  const { ready } = state
  shell.load(6)
  play(5)
  await ready()
  play(5)
  assert.ok(pictures.every(({ live }) => live.flow === m.preset(0).flow))
  state.compiles = false
  await state.ready()
  play(5)
  assert.deepEqual([...new Set(pictures.map(({ live }) => live.flow))], [m.preset(0).flow, m.preset(6).flow])
  assert.notEqual(m.preset(4).flow, m.preset(6).flow)
})

test('a scene picked in the middle of a morph keeps the last picture, and one that is there at once copies nothing', async () => {
  const { lab, shell, pictures, state, play } = waitingLab()
  play(10)
  let copies = 0
  const { sim } = lab, fork = sim.forkForPhoto
  sim.forkForPhoto = function () { copies++; return fork.call(this) }
  shell.load(2)
  play(3)
  assert.deepEqual([copies, pictures.length], [0, 13])
  lab.stage.draw = () => {}
  Object.defineProperty(lab.stage, 'single', { get: () => false })
  play(2)
  state.compiles = true
  shell.load(4)
  play(5)
  assert.deepEqual([copies, pictures.length], [0, 13])
})

test('a scene that cannot play on leaves its last picture, and the next one comes all the same', async () => {
  const { shell, pictures, state, play } = waitingLab()
  play(10)
  state.compiles = true
  shell.load(4)
  state.breaks = true
  play(5)
  state.breaks = state.compiles = false
  await state.ready()
  play(2)
  assert.deepEqual(pictures.map(({ live }) => live.flow).slice(9), [m.preset(0).flow, m.preset(4).flow, m.preset(4).flow])
})

test('a scene from a file waits like a pick', async () => {
  const { lab, shell, pictures, state, play } = waitingLab(), text = m.sceneJSON(m.preset(4), new m.CameraRig(), new m.Simulation(), 4)
  play(10)
  state.compiles = true
  lab.applyScene(text)
  play(5)
  assert.deepEqual([pictures.length, pictures.at(-1).live.flow, shell.lab.index], [15, m.preset(0).flow, 4])
  assert.ok(pictures.at(-1).time > pictures[9].time)
  state.compiles = false
  await state.ready()
  play(1)
  assert.equal(pictures.at(-1).live.flow, m.preset(4).flow)
})

test('the puddle of RiPPLEZ reads the water on screen after a blend and across an A/B mix', () => {
  const { lab } = controller()
  const { stage } = lab, screen = {}
  const world = (depth) => ({
    terrain: { at: () => depth }, matches: () => true, partner: () => world(-depth),
    takeTargets() {}, destroy() {},
    takeVideoEffects(previous) { this.videoFrom = previous },
  })
  Object.assign(stage.renderer, { paintPool() {}, takeTargets() {}, destroy() {} })
  lab.watchPool(screen)
  const reads = (sim) => {
    sim.time = 7
    sim.touchPool(0.3, 1.1, lab.settings)
    assert.equal(lab.sim, sim)
    assert.equal(screen.scene.rings, sim.rings)
    assert.deepEqual([screen.scene.time, screen.scene.wet(0, 1)], [7, sim.terrain.at() < 0])
  }
  const frame = { settings: m.preset(12), target: m.preset(12), index: 12, visibility: 1, mode: 'Soft morph' }
  for (const depth of [-1, 1]) {
    const next = new stage.constructor(lab.budget)
    const previous = stage.renderer
    next.attach(world(depth))
    stage.incoming = next
    stage.transition({ ...frame, progress: 1, complete: true, swap: true, incoming: true })
    assert.equal(stage.renderer.videoFrom, previous, 'the blend hands off its video history')
    reads(next.sim)
  }
  const cross = (incoming) => stage.scrub({ ...frame, progress: 0.5, complete: false, swap: false, incoming })
  const first = lab.sim
  cross(false)
  const second = stage.incoming.sim
  for (const sim of [first, second, first]) {
    cross(sim === second)
    reads(sim)
  }
})

test('Auto fit keeps the full picture on a slow screen while the GPU is idle', async () => {
  for (const [hz, gpuMs] of [[24, 4], [30, 4], [50, 4], [30, 30]]) {
    const { lab } = controller()
    lab.adapterLabel = 'nvidia'
    lab.spatial = { prepare() {}, clear() {} }
    lab.recheck()
    const { level } = lab.fit
    const start = performance.now()
    for (let frame = 0; frame < 30 * hz; frame++) {
      lab.pacer.measure(gpuMs)
      lab.animate(start + (1000 * frame) / hz)
      await undefined
    }
    if (gpuMs === 4) assert.deepEqual([lab.fit.level, lab.governor.scale], [level, 1], `${hz} Hz`)
    else assert.ok(lab.fit.level < level, 'a busy GPU still gets a lighter picture')
  }
})

test('slow frames beside an effect being prepared leave the picture alone, and a struggling scene prepares none', async () => {
  const { lab } = controller()
  lab.adapterLabel = 'nvidia'
  lab.spatial = { prepare() {}, clear() {} }
  const jobs = []
  lab.stage.renderer.compileAhead = () => new Promise((resolve) => jobs.push(resolve))
  lab.recheck()
  let now = performance.now()
  const play = async (hz, seconds) => {
    for (let frame = 0; frame < seconds * hz; frame++) {
      lab.pacer.measure(1000 / hz)
      now += 1000 / hz
      lab.animate(now)
      await undefined
    }
  }
  const size = () => [lab.fit.level, lab.governor.scale]
  await play(60, 20)
  assert.equal(jobs.length, 1)
  const before = size()
  for (const hz of [40, 20, 12]) await play(hz, 4)
  assert.deepEqual(size(), before)
  assert.equal(jobs.length, 1, 'one at a time')
  jobs[0]()
  await play(30, 0.7)
  assert.deepEqual(size(), before, 'the end of the effect is not held against the scene')
  await play(30, 5)
  assert.notDeepEqual(size(), before, 'a scene that is slow by itself still gets a lighter picture')
  assert.equal(jobs.length, 1)
  await play(60, 30)
  assert.equal(jobs.length, 2)
  // Another scene is measured whatever compiles.
  const other = size()
  lab.index = 1
  await play(30, 5)
  assert.notDeepEqual(size(), other)
})

test('slow frames while the next scene compiles leave the picture alone', async () => {
  const { lab } = controller(), { beforeRender } = lab
  lab.adapterLabel = 'nvidia'
  lab.spatial = { prepare() {}, clear() {} }
  let waits = true, now = performance.now()
  lab.beforeRender = (elapsed) => { lab.stage.awaited = waits; return beforeRender(elapsed) }
  lab.recheck()
  const play = async (hz, seconds) => {
    for (let frame = 0; frame < seconds * hz; frame++) {
      lab.pacer.measure(1000 / hz)
      now += 1000 / hz
      lab.animate(now)
      await undefined
    }
  }
  const size = () => [lab.fit.level, lab.governor.scale]
  await play(60, 5)
  const before = size()
  for (const hz of [40, 20, 12]) await play(hz, 4)
  assert.deepEqual(size(), before)
  waits = false
  await play(30, 8)
  assert.notDeepEqual(size(), before, 'a scene that is slow by itself still gets a lighter picture')
})

test('a routed speed uses the same clock through uneven callbacks and pause', () => {
  const { lab } = controller()
  lab.settings = m.validateSettings({
    ...m.defaults,
    timeScale: 1,
    routes: { timeScale: 1 },
    rateA: 10,
    shapeA: 'Square',
    depthA: 40,
    phaseA: 30,
  })
  let now = 0
  for (let n = 0; n < 20; n++) {
    if (n === 8) {
      lab.sim.paused = true
      now += 800
      lab.animate(now)
      lab.sim.paused = false
    }
    for (const elapsed of [3, 21, 17, 6, 53]) {
      now += elapsed
      lab.animate(now)
    }
  }
  assert.ok(Math.abs(lab.sim.signalTime - 2) < 1e-9)
  assert.ok(Math.abs(lab.sim.time - 2) < 1e-9)
})

test('a reverse cutoff drains from below and a zero delay closes instantly', () => {
  const wet = {
    ...m.preset(0),
    riverEnabled: false,
    flow: 10.5,
    fallDirection: -1,
    fallDelay: 1,
    fallSmoothing: 0,
  }
  const dry = { ...wet, flow: 0 }
  const sim = new m.Simulation()
  sim.time = 86
  sim.tick(wet)
  assert.ok(Math.abs(sim.transit.seconds + 86 + m.STEP) < 1e-9)
  sim.tick(dry)
  assert.equal(sim.transit.profile[15], 0)
  assert.equal(sim.transit.profile[0], wet.flow)
  assert.equal(sim.transit.flowing(dry, 0), true)
  assert.equal(sim.transit.flowing({ ...dry, fallDelay: 0 }, 0), false)
  const stopped = { ...dry, fallDirection: 0 }
  const held = sim.transit.snapshot()
  sim.tick(stopped)
  assert.deepEqual(sim.transit.snapshot(), held)
  for (let i = 0; i < 800; i++) sim.tick(dry)
  assert.equal(sim.transit.flowing(dry, 0), false)
})

test('a late probe cannot label a paused replacement scene or block its first reading', async () => {
  const { shell, lab } = controller()
  const readings = []
  lab.onReading = (reading) => readings.push(reading)
  lab.sim.paused = true
  lab.camera.reducedMotion = true
  lab.probe = { x: 0.51, y: 0.44 }
  let finish
  lab.stage.renderer.inspect = () =>
    new Promise((resolve) => {
      finish = resolve
    })
  lab.animate(500)
  // PixelProbe allows only one outstanding map on the command device.
  lab.stage.renderer.inspect = () => undefined
  shell.load(m.sceneIndex('Golden Hour'))
  lab.animate(520)
  finish({ ...lab.probe, label: 'Previous' })
  await Promise.resolve()
  assert.deepEqual(readings, [])
  const current = { ...lab.probe, label: 'Current' }
  lab.stage.renderer.inspect = async () => current
  lab.animate(1200)
  await Promise.resolve()
  assert.deepEqual(readings, [current])
})

test('A slow map cannot commit an earlier hover, trigger redraws while pending or outlive a canceled ramp', async () => {
  const { shell, lab } = controller()
  const readings = [], pending = []
  let draws = 0
  lab.onReading = (r) => readings.push(r)
  lab.sim.paused = true
  lab.camera.reducedMotion = true
  lab.stage.renderer.render = () => draws++
  lab.stage.renderer.inspect = (point) => new Promise((done) => pending.push(() => done(point)))
  const cursor = { x: 0.25, y: 0.37 }
  lab.probe = cursor
  lab.animate(500)
  assert.equal(pending.length, 1)
  const first = draws
  for (let t = 510; t < 780; t += 10) {
    lab.probe = { x: 0.77, y: 0.53 }
    lab.animate(t)
  }
  assert.equal(pending.length, 1)
  assert.equal(draws, first)
  const ramp = { ...cursor, from: { x: 0.77, y: 0.53 }, commit: true }
  lab.probe = ramp
  pending.shift()()
  await Promise.resolve()
  assert.deepEqual(readings, [])
  lab.animate(781)
  pending.shift()()
  await Promise.resolve()
  assert.deepEqual(readings, [ramp])
  lab.probe = undefined
  lab.animate(1100)
  assert.equal(pending.length, 0)
  lab.probe = ramp
  lab.animate(1250)
  shell.load(m.sceneIndex('Golden Hour'))
  pending.shift()()
  await Promise.resolve()
  assert.deepEqual(lab.probe, cursor)
  assert.deepEqual(readings, [ramp])
  lab.animate(1300)
  lab.probe = undefined
  pending.shift()()
  await Promise.resolve()
  assert.deepEqual(readings, [ramp])
})

test('a hidden window gets a new scene all at once, when it is seen again', () => {
  const { shell, lab } = controller()
  shell.apps = new Set(['sensor'])
  /** What the page hands to the window. */
  const find = (part) => {
    if (Array.isArray(part)) return part.map(find).find(Boolean)
    if (part?.values?.[0] === shell.apps && !part.strings) return find([...shell.apps].map(part.values[2]))
    if (!part?.strings) return
    if (!part.strings.some((text) => text.includes('<instrument-view'))) return find(part.values)
    return ['.owner=', '.sceneName=', '.base='].map((name) => part.values[part.strings.findIndex((text) => text.endsWith(name))])
  }
  const given = () => find(shell.render())
  const first = given()
  assert.deepEqual([first[0], first[1]], [shell.sceneOwner, m.presets[lab.index].name])
  shell.hiddenUI = true
  given()
  shell.load(4)
  const hidden = given()
  assert.ok(hidden.every((value, i) => value === first[i]), 'a part of the new scene came early')
  shell.hiddenUI = false
  const shown = given()
  assert.deepEqual(shown, [shell.sceneOwner, m.presets[4].name, shell.editable])
  assert.ok(shown.every((value, i) => value !== first[i]))
})

test('move_camera claims a recorded PATHFINDER visit even before its track arrives', () => {
  const point = { x: 2, y: 4, z: 8, yaw: 0, pitch: 0, roll: 0, fov: 50, t: 0 }
  const track = [point, { ...point, t: 3 }]
  for (const playing of [true, false]) {
    const { shell, lab } = controller()
    const { paths, camera } = lab
    lab.settings = { ...m.preset(4), path: 'Manual', breath: 0, intro: 0, diveEnabled: false, macroRatio: 0 }
    camera.frame(lab.settings)
    if (playing) paths.update(shell.inputScene, track, 0)
    shell.agentHost.moveCamera({ azimuth: 90, elevation: 0, distance: 10, target: [0, 2, 0] })
    paths.update(shell.inputScene, track, 1 / 60)
    camera.update(1, 50, 0, lab.live, undefined, undefined, paths.current?.eye)
    assert.equal(paths.current, undefined)
    assert.equal(shell.agentHost.view.azimuth, 90)
    assert.ok(Math.abs(camera.camera.position.x - 10) < 1e-6)
    paths.update({}, track, 0)
    assert.equal(paths.current.eye.x, point.x, 'the next visit can still use the recording')
  }
})

test('move_camera keeps the pitch, roll and zoom of a recorded view that it was not asked to change', () => {
  const point = { x: 2, y: 4, z: 8, yaw: 0, pitch: 1.1, roll: .5, fov: 16, t: 0 }
  const track = [point, { ...point, t: 3 }]
  for (const path of ['Manual', 'Orbit']) for (const change of [{ azimuth: 90 }, { distance: 5 }]) {
    const { shell, lab } = controller()
    const { paths, camera } = lab
    lab.settings = { ...m.preset(4), path, breath: 0, intro: 0, diveEnabled: false, macroRatio: 0 }
    camera.frame(lab.settings)
    paths.update(shell.inputScene, track, 0)
    shell.agentHost.moveCamera(change)
    const label = path + ' ' + JSON.stringify(change)
    assert.equal(paths.current, undefined, label)
    assert.equal(lab.settings.path, 'Manual', label)
    assert.ok(Math.abs(camera.pitch + 1.1) < 1e-9, label)
    assert.equal(shell.agentHost.view.elevation, -63.03, label)
    assert.deepEqual(camera.manualLens, { roll: .5, fov: 16 }, label)
    camera.update(1, 50, 0, { ...lab.live, bankGuard: 0 })
    assert.ok(Math.abs(camera.camera.fov - 16) < 1e-6, label)
  }
})

test('an agent reads the camera where its path has taken it, and takes over from there', () => {
  const { shell, lab } = controller()
  const { camera } = lab, { agentHost } = shell
  const onScreen = () => {
    const s = { ...lab.live, zoomRise: 0, bankGuard: 0 }
    camera.update(16 / 9, s.fov, 0, s)
    return camera.camera.position.toArray()
  }
  const near = (a, b, what) => assert.ok(a.every((n, i) => Math.abs(n - b[i]) < 0.01), `${what}: ${a} and ${b}`)
  for (const path of ['Manual', 'Drift', 'Dolly', 'Crane', 'Orbit']) {
    lab.settings = { ...m.preset(4), path, breath: 0, intro: 0, drift: 0.3, macroRatio: 0, diveEnabled: false }
    camera.frame(lab.settings)
    for (let i = 0; i < 250; i++) camera.advance(0.1, lab.settings, new Set())
    const before = onScreen(), seen = agentHost.view
    const [x, y, z] = before.map((n, i) => n - seen.target[i])
    assert.ok(Math.abs(seen.distance - Math.hypot(x, y, z)) < 0.01, `${path} is ${seen.distance} m away`)
    assert.ok(Math.abs(seen.azimuth) <= 360)
    // Whatever is left out stays as it is.
    agentHost.moveCamera({ azimuth: seen.azimuth })
    assert.equal(lab.settings.path, 'Manual')
    near(onScreen(), before, path)
    assert.deepEqual(agentHost.view, seen, path)
  }
})

test('Escape brings hidden controls back and leaves the Loupe window open', (t) => {
  const elements = ['HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLTextAreaElement']
  for (const name of elements) globalThis[name] = class {}
  t.after(() => { for (const name of elements) delete globalThis[name] })
  const { shell } = controller()
  shell.renderRoot.querySelector = selector => selector === 'instrument-menu[expanded]' ? null : {}
  const press = () => {
    inputDispatcher.dispatch(shell.inputs, { key: 'Escape', composedPath: () => [{}], preventDefault() {} })
    return [shell.apps.has('loupe'), shell.hiddenUI, shell.presenting]
  }
  shell.apps = new Set(['loupe'])
  shell.foreground = 'loupe'
  shell.hide()
  assert.deepEqual(press(), [true, false, false])
  shell.presenting = true
  assert.deepEqual(press(), [true, false, false])
  assert.deepEqual(press(), [false, false, false], 'in sight it still closes')
})

test('closing an app discards a second request queued behind its editor', async () => {
  const { shell } = controller()
  Object.defineProperty(shell, 'updateComplete', { value: Promise.resolve(true) })
  let release
  const held = new Promise(resolve => { release = resolve })
  const editor = { expand: () => held, querySelector: () => null }
  shell.renderRoot.querySelector = name => name === '#orrery' ? editor : null
  const first = shell.openInstrument('orrery')
  await new Promise(setImmediate)
  const second = shell.openInstrument('orrery')
  shell.toggleStudio('orrery', false)
  release()
  await Promise.all([first, second])
  assert.equal(shell.apps.has('orrery'), false)
})

test('an app closed while its editor loads opens again before that is over', async () => {
  const { shell } = controller()
  Object.defineProperty(shell, 'updateComplete', { value: Promise.resolve(true) })
  // The editor never arrives.
  const view = { updateComplete: new Promise(() => {}) }
  shell.renderRoot.querySelector = (name) => (name === '#orrery' ? { async expand() {}, querySelector: () => view } : null)
  const soon = () => new Promise(setImmediate)
  void shell.openInstrument('orrery', 'orreryTilt')
  await soon()
  assert.deepEqual([...shell.apps], ['orrery'])
  shell.toggleStudio('orrery', false)
  shell.openApp({ detail: 'orrery' })
  await soon()
  assert.deepEqual([...shell.apps], ['orrery'])
})

test('an agent brings an app that is already open to the front', () => {
  const { shell } = controller()
  shell.apps = new Set(['campfire', 'orrery'])
  Object.assign(shell, { foreground: 'orrery', hiddenUI: true })
  shell.agentHost.setApp('campfire', true)
  assert.deepEqual([[...shell.apps], shell.foreground, shell.hiddenUI], [['campfire', 'orrery'], 'campfire', false])
  shell.agentHost.setApp('campfire', false)
  shell.agentHost.setApp('campfire', false)
  assert.deepEqual([...shell.apps], ['orrery'])
})

test('Sensor and Achievements commands belong to the visit that requested them', async () => {
  for (const [id, request, expected] of [
    ['sensor', shell => shell.openInput({ picture: 3 }), ['picture', 3]],
    ['sensor', shell => shell.openInput({ matrix: true }), ['matrix']],
    ['achievements', shell => shell.showAchievement('first'), ['achievement', 'first']],
  ]) {
    const { shell } = controller()
    Object.defineProperty(shell, 'updateComplete', { value: Promise.resolve(true) })
    const calls = []
    const editor = {
      openPicture: lane => calls.push(['picture', lane]),
      openTarget: () => calls.push(['matrix']),
      reveal: key => calls.push(['achievement', key]),
    }
    let ready
    const view = {
      isConnected: true, shadowRoot: { querySelector: () => editor },
      updateComplete: new Promise(resolve => { ready = resolve }),
    }
    const panel = { async expand() {}, querySelector: () => view }
    shell.renderRoot.querySelector = selector => selector === `#${id}` ? panel
      : selector === `#${id} instrument-view` ? view : null
    shell.toggleStudio('explorer', false)
    const pending = request(shell)
    await new Promise(setImmediate)
    assert.equal(shell.foreground, id)
    shell.raiseStudio({ type: 'pointerdown', currentTarget: { id: 'explorer' } })
    ready()
    await pending
    assert.deepEqual(calls, [], 'a late editor cannot take over')
    await request(shell)
    assert.deepEqual(calls, [expected], 'a fresh request works')
  }
})

test('a scene loaded and changed in one line still knows its own values', () => {
  const { shell } = controller()
  const { flow, elevation } = m.preset(4)
  shell.visitScene({ detail: { index: 4 } })
  shell.change({ detail: { flow: flow / 2 } })
  assert.deepEqual([shell.editable.flow, shell.loadedScene.flow], [flow / 2, flow])
  // The sun that the book asks for belongs to the scene as it opens.
  shell.visitScene({ detail: { index: 4, elevation: elevation + 1 } })
  assert.equal(shell.loadedScene.elevation, elevation + 1)
})

test('Apps marks the performance Widget as open while it is', () => {
  const { shell } = controller()
  const panel = { monitor: false }
  shell.renderRoot.querySelector = (name) => (name === 'score-panel' ? panel : { focus() {} })
  const said = () => {
    const menu = new InstrumentMenu(), { strings, values } = shell.appMenu(shell.lab.settings)
    strings.forEach((text, i) => {
      const [, name] = /\.(\w+)=$/.exec(text) ?? []
      if (name) menu[name] = values[i]
    })
    return menu.row('widget').values.find((value) => /^(Open|Bring) /.test(value))
  }
  assert.match(said(), /^Open /)
  panel.monitor = true
  assert.match(said(), /^Bring .* forward/)
})

test('Live math drags the side of an A/B mix that takes the edit', () => {
  const { shell, lab } = controller()
  shell.math = true
  lab.crossfader = new m.Crossfader({ index: 0, settings: { ...m.preset(0), warmth: 1200 } })
  lab.crossfader.choose('B', 2)
  const far = lab.crossfader.slot('B')
  far.settings = { ...far.settings, warmth: 3000 }
  lab.crossfader.seek(0.3)
  lab.settings = lab.crossfader.frame().settings
  const find = (part) => {
    if (Array.isArray(part)) return part.map(find).find(Boolean)
    if (!part?.strings) return
    const at = part.strings.findIndex((text) => text.endsWith('.base='))
    return part.strings[0].includes('<live-math') ? part.values[at] : find(part.values)
  }
  const base = find(shell.render())
  assert.equal(base, lab.crossfader.active.settings)
  assert.notEqual(base.warmth, lab.settings.warmth)
})

test('SCRIPTURE lets go of the chosen word when another reading is on show', () => {
  const studio = new ScriptureStudio()
  const long = { ...m.preset(3), audioScripture: 60, audioScriptureTiming: 1, audioScriptureCut: 40, audioScriptureCollection: 0, audioScriptureMode: 0 }
  const show = (patch) => {
    const before = studio.settings
    studio.settings = { ...before, ...patch }
    studio.willUpdate(new Map([['settings', before]]))
    return studio.word
  }
  for (const running of [false, true]) {
    Object.assign(studio, { settings: long, running, frame: running ? { cut: 40, status: 'speaking' } : undefined })
    studio.pick({ detail: 20 })
    assert.equal(show({ audioScripturePan: 3 }), 20, 'another setting keeps it')
    assert.equal(show({ audioScriptureCut: 15 }), -1)
  }
  // On cue picks the next reading while this one is still on show.
  Object.assign(studio, { settings: { ...long, audioScriptureMode: 2 }, frame: { cut: 40, status: 'speaking' } })
  studio.pick({ detail: 20 })
  assert.equal(show({ audioScriptureCut: 15 }), 20)
  studio.frame = { cut: 40, status: 'waiting' }
  assert.equal(show({}), -1)
})

test('a PAN•FORD preset starts its phrase once and a pitch edit in a gap stays silent', async (t) => {
  const { setTimeout: never } = labWindow
  labWindow.setTimeout = setTimeout
  t.after(() => { labWindow.setTimeout = never })
  const studio = new PanFordStudio(), sent = []
  Object.defineProperty(studio, 'isConnected', { value: true })
  studio.settings = studio.base = { ...m.preset(0), audioLevel: 60, audioPanFord: 60 }
  Object.assign(studio, { running: true, readVoice: () => ({ time: 1, sounding: false }) })
  for (const name of ['begin-voice', 'instrument-note']) studio.addEventListener(name, () => sent.push(name))
  const later = () => new Promise((resolve) => { setTimeout(resolve, 80) })
  studio.load({ detail: 'Far bank' })
  await later()
  assert.deepEqual(sent, ['begin-voice'])
  const edits = []
  studio.addEventListener('tune', event => edits.push(event.detail))
  studio.choose('audioPanFordRoot', 7)
  await later()
  assert.deepEqual(edits, [{ audioPanFordRoot: 7 }])
  assert.deepEqual(sent, ['begin-voice'])
})

test('the off switch of PAN•FORD and WF-2080 holds while an LFO moves the volume', () => {
  for (const [Studio, id, press] of [
    [PanFordStudio, 'PanFord', (studio) => studio.power()],
    [Wf2080Studio, 'Wf2080', (studio) => { studio.startedAt = -Infinity; studio.press(studio.settings.audioWf2080Sound) }],
  ]) for (const routes of [{ [`audio${id}`]: 1 }, { macro1: 1 }, {}]) {
    const studio = new Studio(), volume = `audio${id}`, mute = `audioMix${id}Mute`
    const macroMap = Array.from({ length: 8 }, (_, i) => ({ label: `Control ${i + 1}`, targets: i ? [] : [m.makeTarget(m.preset(0), 'macro1', volume)] }))
    let base = { ...m.preset(0), audioLevel: 60, [volume]: 40, routes, macroMap }
    const loudest = () => Math.max(...Array.from({ length: 200 }, (_, i) => {
      const s = m.modulate(base, i / 10)
      return s[mute] >= 0.5 ? 0 : s[volume]
    }))
    const show = () => {
      Object.assign(studio, { running: true, base, settings: m.modulate(base, 3) })
      studio.willUpdate(new Map())
    }
    studio.addEventListener('tune', ({ detail }) => { base = { ...base, ...detail }; show() })
    show()
    const moves = Object.keys(routes).length > 0, name = `${id} ${JSON.stringify(routes)}`
    press(studio)
    assert.deepEqual([base[volume], base[mute], loudest()], [0, 0, 0], `${name} off without changing mixer mute`)
    assert.equal(!!base.stoppedVoices?.includes(volume), moves, `${name} suspend routed level`)
    assert.deepEqual(base.routes, routes)
    press(studio)
    assert.deepEqual([base[volume], base[mute]], [40, 0], `${name} on`)
    assert.equal(!!base.stoppedVoices?.includes(volume), false)
    assert.deepEqual(base.routes, routes)
    press(studio)
    studio.tune({ [volume]: 25 })
    assert.deepEqual([base[volume], base[mute]], [25, 0], `${name} raised by hand`)
    // Undo and Redo, or a saved scene, bring back an instrument that is off.
    const on = base
    press(studio)
    const off = base
    for (const scene of [on, off]) { base = scene; show() }
    studio.tune({ [volume]: 30 })
    assert.deepEqual([base[volume], base[mute]], [30, 0], `${name} raised by hand after Redo`)
    // Off, then the LFO taken away.
    press(studio)
    base = { ...base, routes: {} }
    show()
    studio.tune({ [volume]: 35 })
    assert.deepEqual([base[volume], base[mute]], [35, 0], `${name} raised by hand without the LFO`)
    // A mute set by hand is nobody else's to take away.
    base = { ...base, [volume]: 0, [mute]: 1 }
    show()
    studio.tune({ [volume]: 45 })
    assert.deepEqual([base[volume], base[mute]], [45, 1], `${name} muted by hand`)
  }
  // The LFO has it at zero when another sound is chosen. The scene keeps its own volume.
  const studio = new Wf2080Studio(), base = { ...m.preset(0), audioLevel: 60, audioWf2080: 10, audioWf2080Sound: 0, routes: { audioWf2080: 1 } }, sent = []
  Object.assign(studio, { running: true, base, settings: { ...base, audioWf2080: 0 } })
  studio.addEventListener('tune', ({ detail }) => sent.push(detail))
  studio.press(1)
  assert.deepEqual([sent.length, sent[0].audioWf2080Sound, sent[0].audioWf2080], [1, 1, undefined])
})

test('a volume of zero that an LFO lifts stays zero in PAN•FORD and WF-2080', () => {
  const presses = {
    Wf2080: { flip: (studio) => { studio.startedAt = -Infinity; studio.press(studio.settings.audioWf2080Sound) }, pick: (studio) => studio.press(1) },
    PanFord: { flip: (studio) => studio.power(), pick: (studio) => studio.load({ detail: 'Long wait' }) },
  }
  for (const [Studio, id] of [[Wf2080Studio, 'Wf2080'], [PanFordStudio, 'PanFord']]) for (const routes of [{ [`audio${id}`]: 1 }, { macro1: 1 }]) {
    const volume = `audio${id}`, mute = `audioMix${id}Mute`, { flip, pick } = presses[id], name = `${id} ${JSON.stringify(routes)}`
    const macroMap = Array.from({ length: 8 }, (_, i) => ({ label: `Control ${i + 1}`, targets: i ? [] : [m.makeTarget(m.preset(0), 'macro1', volume)] }))
    const scene = { ...m.preset(0), audioLevel: 60, audioWf2080Sound: 0, [volume]: 0, routes, macroMap }
    const times = Array.from({ length: 400 }, (_, i) => i / 20)
    const high = times.find((t) => m.modulate(scene, t)[volume] > 5), low = times.find((t) => !m.modulate(scene, t)[volume])
    assert.ok(high !== undefined && low !== undefined, `${name} swells from zero`)
    const open = (running = true) => {
      const studio = new Studio()
      let base = scene, at = high
      const show = () => {
        Object.assign(studio, { running, base, settings: m.modulate(base, at) })
        studio.willUpdate(new Map())
      }
      studio.addEventListener('tune', ({ detail }) => { base = { ...base, ...detail }; show() })
      show()
      return { studio, state: () => [base[volume], base[mute], !!base.stoppedVoices?.includes(volume)], go: (time) => { at = time; show() } }
    }
    const playing = open()
    pick(playing.studio)
    assert.deepEqual(playing.state(), [0, 0, false], `${name}: another sound`)
    for (const back of [high, low]) {
      flip(playing.studio)
      assert.deepEqual(playing.state(), [0, 0, true], `${name} off`)
      playing.go(back)
      flip(playing.studio)
      assert.deepEqual(playing.state(), [0, 0, false], `${name} on again at ${back} s`)
      playing.go(high)
    }
    flip(playing.studio)
    pick(playing.studio)
    assert.deepEqual(playing.state(), [0, 0, false], `${name}: another sound while it is off`)
    const silent = open(false)
    flip(silent.studio)
    assert.deepEqual(silent.state(), [0, 0, false], `${name}: begun with the sound off`)
  }
})

function editorTemplates(shell) {
  shell.apps = new Set(['waterfallscript', 'events'])
  shell.mixerOpen = true
  // Replay mounts after the shell first renders.
  const { querySelector } = shell.renderRoot
  shell.renderRoot.querySelector = selector => selector === 'instant-replay' ? null : querySelector(selector)
  const template = shell.render()
  const repeat = template.values.find(part => part?.values?.[0] === shell.apps)
  const windowFor = repeat.values[2]
  const content = pane => pane.values.at(-1)
  const listener = windowFor('waterfallscript')
  const host = bound(content(listener), '.scriptHost')
  const mixer = template.values.find(part => part?.strings?.[0].includes('<studio-window') && bound(part, 'id') === 'mixer')
  return { windowFor, listener, host, mixer, content }
}

test('WaterfallScript and native windows share the editor and scene, with one edit handler per window', () => {
  const { shell } = controller()
  const { windowFor, listener, host, mixer, content } = editorTemplates(shell)
  assert.ok(host.session)
  assert.equal(editorTemplates(shell).host.session, host.session, 'a render keeps the terminal session')
  assert.notEqual(editorTemplates(controller().shell).host.session, host.session, 'each simulator owns its terminals')
  for (const [id, pane] of [['mixer', mixer], ['events', windowFor('events')]]) {
    const editor = content(pane)
    const inline = host.render(id)
    assert.equal(inline.strings, editor.strings)
    assert.equal(bound(inline, '.base'), shell.editable)
    assert.equal(bound(inline, '.settings'), bound(editor, '.settings'))
    assert.equal(bound(inline, '@tune'), undefined)
    assert.equal(bound(pane, '@tune'), shell.change)
    assert.equal(bound(listener, '@tune'), shell.changeByScript)
  }
  assert.equal(bound(shell.previewInstrument('mixer'), '?preview'), true)
  assert.equal(bound(host.render('mixer'), '?preview'), false)
})

function mixerElements(t) {
  elements(t)
  // These detached test inputs have no stylesheet and use the default travel.
  if (!globalThis.getComputedStyle) {
    globalThis.getComputedStyle = () => ({ touchAction: 'auto', getPropertyValue: () => '' })
    t.after(() => delete globalThis.getComputedStyle)
  }
}

function pressMixer() {
  const currentTarget = Object.assign(new EventTarget(), {
    isConnected: true, ownerDocument: { hidden: false }, getRootNode: () => null,
    checkVisibility: () => true, matches: () => false,
    focus() {}, setPointerCapture(id) { this.pointer = id }, hasPointerCapture(id) { return this.pointer === id },
    releasePointerCapture() { delete this.pointer },
  })
  return { currentTarget, type: 'pointerdown', button: 0, pointerId: 7, clientX: 0, clientY: 0, preventDefault() {} }
}

test('a rotary press from a detached or covered Mixer cannot take a new hold', t => {
  elements(t)
  const fader = Object.assign(new AudioFader(), { strip: { id: 'Falls' }, mode: 'Pan', value: -20 })
  for (const unavailable of [{ isConnected: false }, { checkVisibility: () => false }, { matches: () => true }]) {
    const press = pressMixer()
    Object.assign(press.currentTarget, unavailable)
    fader.value = -20
    bound(fader.render(), '@pointerdown')(press)
    fader.value = -11
    assert.equal(Number(bound(fader.render(), '.value')), -11)
    assert.equal(press.currentTarget.hasPointerCapture(7), false)
  }
})

test('a fader of the Mixer stays under the hand while an LFO moves it', t => {
  mixerElements(t)
  const strip = { id: 'Falls' }
  for (const kind of [{ master: true, mode: 'Dry' }, { strip, mode: 'Dry' }, { strip, mode: 'Dry', horizontal: true }, { strip, mode: 'Pan' }]) {
    const fader = Object.assign(new AudioFader(), kind, { value: -20 }), tuned = [], name = JSON.stringify(kind)
    fader.addEventListener('tune', ({ detail }) => tuned.push(detail[fader.key]))
    const input = (key) => bound(fader.render(), key), held = () => Number(input('.value'))
    input('@pointerdown')(pressMixer())
    fader.value = -11
    assert.equal(held(), -20, `${name} runs away`)
    input('@input')({ currentTarget: { valueAsNumber: -18 } })
    fader.value = -9
    assert.deepEqual([held(), tuned], [-18, [-18]], name)
    labWindow.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 7 }))
    assert.equal(held(), -9, `${name} follows again`)
    input('@keydown')({ key: 'ArrowUp' })
    fader.value = -3
    assert.equal(held(), -9, `${name} with a key down`)
    fader.willUpdate(new Map([['mode', 'Pan']]))
    assert.equal(held(), -3, `${name} on another strip`)
  }
})

test('a tone knob of the Mixer stays under the hand while an LFO moves it', t => {
  mixerElements(t)
  const tone = Object.assign(new StripTone(), { track: 'Falls', low: 0, mid: 0, hz: 1000, high: 0 }), tuned = []
  tone.addEventListener('tune', ({ detail }) => tuned.push(detail))
  const knobs = { Low: 'low', Mid: 'mid', Hz: 'hz', High: 'high' }
  const input = (name, key) => bound(tone.dial(name, tone[knobs[name]]), key)
  const shown = (name) => [input(name, 'style'), Number(input(name, '.value')), input(name, 'aria-valuetext')]
  for (const [name, field] of Object.entries(knobs)) {
    const [start, away, set, slider] = name === 'Hz' ? [1000, 3000, 2000, 1000 * Math.log(2000 / 120) / Math.log(8000 / 120)] : [0, 6, -4, -4]
    tone[field] = start
    const still = shown(name), others = Object.keys(knobs).filter((other) => other !== name).map(shown)
    input(name, '@pointerdown')(pressMixer())
    tone[field] = away
    assert.deepEqual(shown(name), still, `${name} runs away`)
    assert.deepEqual(Object.keys(knobs).filter((other) => other !== name).map(shown), others, `${name} moves another knob`)
    input(name, '@input')({ currentTarget: { valueAsNumber: slider } })
    const mine = shown(name)
    assert.equal(Object.values(tuned.at(-1))[0], set, `${name} is set`)
    labWindow.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 7 }))
    assert.notDeepEqual(shown(name), mine, `${name} follows again`)
    tone[field] = set
    assert.deepEqual(shown(name), mine, `${name} showed what was set`)
    input(name, '@keydown')({ key: 'ArrowUp' })
    tone[field] = away
    assert.deepEqual(shown(name), mine, `${name} with a key down`)
    tone.willUpdate(new Map([['track', 'Birds']]))
    assert.notDeepEqual(shown(name), mine, `${name} of another strip`)
  }
})

test('the glass of PAN•FORD marks long Spring repeats where they are heard', () => {
  const s = { ...m.preset(0), audioTempo: 96, audioPanFordTail: 1, audioPanFordSync: 1, audioPanFordBeats: 16, audioPanFordTailDecay: 30, audioPanFordSpace: 50 }
  const marks = [], pen = { save() {}, restore() {}, fillRect(x, _y, width) { if (width === 1.5) marks.push(Math.round(x + 0.75)) } }
  PhraseGlass.prototype.tailLine.call({ settings: s }, pen, 0, 60, (share) => 60 * share, 100)
  // A repeat never takes longer than eight seconds.
  assert.deepEqual(marks, [8, 16, 24])
})

test('Mixer and sound apps take the audible phase of the active bank while picture apps keep the morph phase', () => {
  const { shell, lab } = listening({ scene: false }), { sim } = lab
  shell.openMix(31)
  const mix = lab.crossfader, a = mix.slot('A'), b = mix.slot('B')
  const key = 'audioMixFallsPan'
  const side = rateA => ({ ...m.preset(0), [key]: 0, routes: { [key]: 1 }, routeAmounts: {}, routeRanges: {},
    syncA: false, envelopeA: false, rateA, shapeA: 'Saw', depthA: 50, phaseA: 0 })
  a.settings = side(1)
  b.settings = side(3)
  mix.mode = 'Soft morph'
  mix.seek(.35)
  const picture = mix.frame().settings
  lab.settings = picture
  sim.signalTime = 0
  renderSettings(picture, sim, lab.chain)
  lab.audio.sample(a.settings, false, true)
  sim.signalTime = .25
  const seen = renderSettings(picture, sim, lab.chain)[key]
  const heard = lab.audio.sample(a.settings, false, true).settings[key]
  assert.notEqual(heard, seen)
  const { mixer, content, host } = editorTemplates(shell)
  const view = app => {
    const template = host.render(app)
    return Object.create(InstrumentView.prototype, {
      app: { value: app }, standalone: { value: true }, deck: { value: bound(template, '.deck') },
      editVisit: { value: bound(template, '.editVisit') }, settings: { value: bound(template, '.settings') },
    })
  }
  const sound = view('falls'), pictureApp = view('lfo')
  assert.equal(bound(content(mixer), '.settings'), sound.settings)
  assert.equal(sound.settings[key], heard)
  assert.equal(pictureApp.settings[key], seen)
  for (const [editor, value] of [[mixerDesk(mix, 'A'), heard], [sound, heard], [pictureApp, seen]]) {
    const hold = { value, moved: false }
    const touch = () => shell.holdSetting({ detail: { key, hold }, composedPath: () => [editor] })
    touch()
    assert.equal(lab.chain.held(a.settings).get(key).valueIn(a.settings), value)
    assert.equal(lab.chain.held(b.settings), undefined)
    hold.value = undefined
    touch()
  }
  mix.seek(.8)
  shell.holdSetting({ detail: { key, hold: { value: heard, moved: false } }, composedPath: () => [sound] })
  assert.equal(lab.chain.held(b.settings), undefined, 'old standalone sound window cannot take the next scene')
})

test('the sound of a side of a parked A/B mix moves at the speed of its own LFO', () => {
  const { shell, lab } = listening({ scene: false }), { sim } = lab
  const side = (index, rateA) => ({ ...m.preset(index), routes: { wind: 1 }, routeAmounts: {}, routeRanges: {}, macroMap: [], syncA: false, rateA })
  shell.openMix(12)
  const { crossfader: mix } = lab, a = side(0, 0.05)
  mix.slot('A').settings = a
  mix.slot('B').settings = side(12, 0.25)
  mix.seek(0.4)
  const { settings: picture } = mix.frame()
  const rounds = () => {
    renderSettings(picture, sim)
    return lab.audio.sample(a, false, true).settings.lfoClock.cycles[0]
  }
  sim.signalTime = 100
  const start = rounds()
  for (let i = 0; i < 40; i++) {
    // The picture is on its way between two readings of the sound.
    renderSettings(picture, sim)
    sim.signalTime += 0.1
    rounds()
  }
  assert.ok(Math.abs(rounds() - start - 0.05 * 4) < 1e-6, `${rounds() - start} rounds in 4 s`)
})
