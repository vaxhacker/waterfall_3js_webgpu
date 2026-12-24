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
      export { landscapes } from './src/gpu/cache'
      export { TourEditor } from './src/ui/tours'
      export { SceneStudio } from './src/ui/studio'
      export { SceneSharing } from './src/ui/scene-sharing'
      export { GlassMonitor } from './src/gpu/glass-monitor'
      export { SkyMonitor } from './src/gpu/sky-monitor'
      export { VideoMonitor } from './src/gpu/video-monitor'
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
      const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, setTimeout: () => 1 })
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
      const customElements = {define() {}}
      const location = {protocol: 'file:'}
    `,
  },
})
const { CascadeLab, landscapes, TourEditor, SceneStudio, SceneSharing, GlassMonitor, SkyMonitor, VideoMonitor, labDocument, labWindow } = await import(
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
  lab.stage.renderer = { render() {}, clear() {}, prefetch() {}, compileScene() {}, matches: () => true, syncTerrain() {} }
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

test('an unsaved tour is still in the Tour Editor after a reload', (t) => {
  const kept = new Map()
  globalThis.sessionStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, text) => kept.set(key, text),
    removeItem: (key) => kept.delete(key),
  }
  t.after(() => delete globalThis.sessionStorage)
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
    const seen = []
    Object.assign(lab.stage.renderer, {
      matches: (s) => m.fieldKey(s) === area,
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
    lab.settings = { ...lab.settings, basin }
    frame()
    assert.equal(lab.following, undefined)
    await finish()
  }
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
        const label = part.strings.findIndex((text) => text.includes('aria-label="Previous cue"'))
        return label < 0 ? find(part.values) : part.values[label]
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

const windowBox = { left: 10, top: 20, right: 50, bottom: 60 }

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

test('live edits keep the ordinary monitor cadence and glass scissor, resize and paused changes paint immediately', async t => {
  const { lab, glass, sky, video, draws, draw } = displays(t)
  glass.resize(120, 80, windowBox)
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
  assert.deepEqual(glass.painted, { left: 6, top: 16, right: 54, bottom: 64 })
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

for (const name of ['glass', 'video', 'sky']) {
  test(`a paused camera settling between samples updates the ${name} monitor once and goes idle`, async t => {
    const { lab, glass, sky, video, draws, draw } = displays(t)
    if (name === 'glass') {
      glass.resize(120, 80, windowBox)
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

test('a reopened monitor and moving or resized glass refresh independently of other live screens', async t => {
  const { lab, glass, video, draws, draw } = displays(t)
  glass.resize(120, 80, windowBox)
  lab.watchGlass(glass)
  const panel = Object.assign(new EventTarget(), { hasAttribute: () => false })
  const canvas = { isConnected: true, getRootNode: () => null, closest: () => panel }
  const disconnect = lab.watchVideo(canvas)
  canvas.intersect(true)
  const [screen] = lab.videoMonitors
  screen.display.draw = video.display.draw
  draw(0)
  // Resize before the first glass submission has finished.
  assert.ok(glass.resize(130, 80, windowBox))
  draw(1)
  await Promise.resolve()
  draw(50)
  assert.ok(glass.painted)
  canvas.intersect(false)
  assert.equal(glass.resize(130, 80, { ...windowBox, left: 9 }), false)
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
  assert.equal(glass.painted, undefined)
  draw(150)
  assert.equal(glass.painted.left, 5)
  assert.ok(glass.resize(130, 80, { ...windowBox, right: 105 }))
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

test('the last picture and every clock hold while a scene compiles, even if that fails', async (t) => {
  let canceled = 0
  globalThis.cancelAnimationFrame = () => { canceled++ }
  t.after(() => { delete globalThis.cancelAnimationFrame })
  for (const ending of ['resolve', 'reject', 'lost device']) {
    const { lab, shell } = controller()
    const cues = [0, 4].map((index) => ({ scene: m.presets[index].name, mode: 'Cut', hold: 1, out: 0, in: 0 }))
    const draws = []
    const errors = []
    lab.onError = (reason) => errors.push(reason)
    lab.stage.renderer.render = () => draws.push(lab.index)
    let end
    lab.stage.renderer.prefetch = () => new Promise((resolve, reject) => { end = { resolve, reject } })
    lab.animate(20)
    assert.deepEqual(draws, [0])
    shell.load(4)
    shell.tour = new m.TourPlayer({ name: 'Held', loop: false, cues })
    const before = [lab.sim.time, lab.sim.signalTime, shell.tour.position, shell.tour.elapsedHold]
    for (const now of [40, 2000, 9000]) lab.animate(now)
    assert.deepEqual(draws, [0])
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
    assert.deepEqual(draws, [0, 4])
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
    shell.load(4)
    for (const now of [40, 60, 180]) lab.animate(now)
    assert.deepEqual(told, [], 'a short wait passes without a word')
    for (const now of [200, 220, 2000]) lab.animate(now)
    assert.deepEqual(told, [true])
    if (ending === 'lost device') lab.fail('The graphics device was lost.')
    else if (ending === 'menu') lab.obscured = () => true
    else {
      ready()
      await new Promise(setImmediate)
    }
    lab.animate(2020)
    lab.animate(2040)
    assert.deepEqual(told, [true, false], ending)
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
