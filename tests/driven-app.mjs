// The real shell, its stage, its history and its sliders in Node. Only the
// graphics card, the page and the clock are stand-ins, so a run can be repeated
// exactly. `load` takes another checkout to compare two versions.
import { setMaxListeners } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { build } from 'esbuild'

const entry = `
  export { presetURL } from './packages/waterfall-core/src/sim/share'
  export { CascadeLab } from './packages/waterfall-core/src/launch'
  export { landscapes } from './packages/waterfall-core/src/gpu/cache'
  export { fieldKey, plainKey } from './packages/waterfall-core/src/gpu/field'
  export { hasLakeCliff } from './packages/waterfall-core/src/sim/lake-cliff'
  export { FlowSlider } from './packages/waterfall-core/src/ui/fields'
  export { macros } from './packages/waterfall-core/src/sim/macros'
  export { macroKeys, isMacro } from './packages/waterfall-core/src/sim/macro-dials'
  export { macroTour } from './packages/waterfall-core/src/sim/macro-sessions'
  export { assignable, editMapping, modulate } from './packages/waterfall-core/src/sim/modulation'
  export { appearanceKeys } from './packages/waterfall-core/src/sim/appearance'
  export { framingKeys } from './packages/waterfall-core/src/sim/framing'
  export { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
  export { choices, switches } from './packages/waterfall-core/src/ui/catalog'
  export { tours, tourDuration, plainTour, withFollow } from './packages/waterfall-core/src/sim/tours'
  export { difference } from './packages/waterfall-core/src/sim/edit-history'
  export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
  export { withLiquid } from './packages/waterfall-core/src/sim/liquids'
  export { palette } from './packages/waterfall-core/src/sim/setting-options'
  export { baseFocalLength } from './packages/waterfall-core/src/sim/lens-profiles'
  export { isBlend } from './packages/waterfall-core/src/sim/slides'
  export * as slides from './packages/waterfall-core/src/sim/slides'
  export { snap } from './packages/waterfall-core/src/ui/press-drag'
  export { agentTools, runTool } from './packages/waterfall-core/src/webmcp/tools'
`
const page = `
  const $clock = { now: 1e6 }, $frames = new Map
  const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, setTimeout: () => 1 })
  const addEventListener = window.addEventListener.bind(window)
  const performance = { now: () => $clock.now, mark() {}, clearMarks() {} }
  const Date = class extends globalThis.Date { static now() { return $clock.now } }
  const setTimeout = () => 1, clearTimeout = () => {}
  let $frame = 0
  const requestAnimationFrame = f => ($frames.set(++$frame, f), $frame)
  const cancelAnimationFrame = id => $frames.delete(id)
  let $seed = 1
  const $random = () => { $seed = ($seed * 48271) % 2147483647; return $seed / 2147483647 }
  const $stored = new Map
  const localStorage = { getItem: key => $stored.get(key) ?? null, setItem: (key, text) => void $stored.set(key, String(text)), removeItem: key => void $stored.delete(key) }
  const $chance = seed => { $seed = seed }
  // Other app bundles in this process must not see our simulated worker.
  let Worker = globalThis.Worker
  const $fresh = (seed, queued) => {
    location.hash = ''
    $stored.clear()
    $frames.clear()
    $chance(seed)
    Worker = globalThis.Worker ?? (queued ? class {} : undefined)
  }
  const $draw = () => { const due = [...$frames.values()]; $frames.clear(); for (const f of due) f($clock.now) }
  const matchMedia = () => ({ matches: false })
  const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
  class IntersectionObserver { observe() {} unobserve() {} }
  const customElements = { define() {} }
  const location = window.location = { protocol: 'file:', hash: '' }
  class HTMLElement {} class HTMLButtonElement {} class HTMLSelectElement {} class HTMLInputElement {} class HTMLTextAreaElement {}
  export { $clock as clock, window as page, $draw as drawFrame, $fresh as fresh, $chance as chance }
`
const loaded = new Map()
/** One copy of the app per name, since landscapes and clocks are shared inside it. */
export async function load(root = process.cwd(), name = '') {
  const id = root + name
  if (loaded.has(id)) return loaded.get(id)
  const { outputFiles } = await build({
    stdin: { resolveDir: root, contents: entry }, absWorkingDir: root,
    bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent',
    loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
    // Chance is the same in every run and in every copy.
    define: { 'Math.random': '$random' },
    banner: { js: `/* ${name} */${page}` },
  })
  // From a file, so an error names a line and does not print the whole app.
  const folder = await mkdtemp(join(tmpdir(), 'driven-app-'))
  const m = await writeFile(join(folder, 'app.mjs'), outputFiles[0].contents)
    .then(() => import(pathToFileURL(join(folder, 'app.mjs')))).finally(() => rm(folder, { recursive: true }))
  setMaxListeners(0, m.page)
  loaded.set(id, m)
  return m
}

export const pointer = (type, more = {}) => Object.assign(new Event(type), { pointerId: 1, isPrimary: true, button: 0, buttons: 1, pointerType: 'mouse', clientX: 0, clientY: 0, ...more })

/** The real queue of landscapes, with a worker that takes some seconds for each and does one at a time. `mesh` is
 * the size of one, and the queue has a `limit`. Returns what the app does before and in a picture. */
function queue(m, page, { seconds = 0.4, compact = false, limit = 160e6, mesh = 20e6, broken = false }) {
  const { landscapes, fieldKey } = m
  for (const key of ['has', 'prefetch', 'request']) delete landscapes[key]
  Object.assign(landscapes, { compact, limit, bytes: 0, current: undefined, next: undefined })
  landscapes.cache.clear()
  const built = () => ({
    vertices: { buffer: { byteLength: mesh } }, field: { values: new Float32Array(0) },
    architecture: { bounds: new Float32Array(0) }, terrain: { heights: new Float32Array(0) },
  })
  let time = 0, job
  // biome-ignore lint/suspicious/noThenProperty: a real promise would answer after the frame, and the tests run frame by frame.
  landscapes.worker.build = () => ({ then(done) { job = { at: time + seconds, done } } })
  /** Take one, like a renderer does. */
  const read = (settings) => {
    if (!landscapes.has(settings)) {
      page.push({ time: +time.toFixed(2), settings })
      landscapes.store(fieldKey(settings), built(), true)
    }
    landscapes.read(settings)
  }
  return {
    tick(dt) {
      time += dt
      if (!job || time < job.at - 1e-9) return
      const { done } = job
      job = undefined
      done(broken ? undefined : built())
    },
    read,
    draw(settings, renderer) {
      if (renderer.matches(settings) || (renderer.keepsLand && renderer.carries(settings))) return
      read(settings)
      renderer.show(settings)
    },
  }
}

/** The effects of scenes, compiled in the time that `seconds` gives for each, or in none if it gives nothing.
 * One that is `broken` ends without a result. Each scene is compiled only once. */
function compiler(seconds, broken = () => false) {
  const known = new Map(), asked = [], pictures = []
  let time = 0
  return {
    asked, pictures,
    tick(dt) {
      time += dt
      for (const job of known.values()) if (!job.over && time >= job.at - 1e-9) {
        job.over = true
        for (const f of job.told.splice(0)) f(job.fails)
      }
    },
    effects(settings, blends) {
      if (blends.length) pictures.push(blends)
      const key = JSON.stringify(settings), old = known.get(key)
      let job = old
      if (!job || (job.over && job.fails)) {
        const wait = seconds(settings)
        if (!wait) return
        job = { at: time + wait, over: false, fails: !!broken(settings), told: [] }
        known.set(key, job)
        asked.push(settings)
      }
      // biome-ignore lint/suspicious/noThenProperty: a real promise would answer after the frame, and the tests run frame by frame.
      return job.over ? undefined : { then(done) { job.told.push(done) } }
    },
  }
}

// Tests share one page per bundle. Listeners left there keep whole scenes
// alive and send later drags to the old shells.
const mounted = []
afterEach(() => {
  for (const { sliders, shell } of mounted.splice(0)) {
    for (const slider of sliders) slider.disconnectedCallback()
    shell.edits.hostDisconnected()
  }
  // Let Node finish the turn before the next case builds another set of scenes.
  return setImmediate()
})

export function launch(m, { tour, slow = 0, worker, mouse = true, chance = 1, effects, broken } = {}) {
  m.fresh(chance, !!worker)
  // Landscapes take this many seconds to build. None by default.
  const built = new Map()
  let stopwatch = 0
  const { landscapes, fieldKey } = m
  const prefetch = (s) => { const key = fieldKey(s); if (!built.has(key)) built.set(key, stopwatch + slow) }
  const has = (s) => (built.get(fieldKey(s)) ?? Infinity) <= stopwatch
  Object.assign(landscapes, {
    has, prefetch, compact: false,
    request(s) { prefetch(s); return has(s) ? undefined : () => !has(s) },
  })
  const shaders = compiler(effects ?? (() => 0), broken)
  /** Landscapes that nobody had built when they were drawn. The page stands still for each. */
  const page = [], real = worker && queue(m, page, worker)
  if (!worker) delete landscapes.worker.build
  const card = (settings, terrain) => {
    let key, plain
    const stand = (s) => { key = fieldKey(s); plain = m.plainKey(s) }
    if (settings) stand(settings)
    return {
      terrain, growing: false, budget: undefined,
      matches: (s) => fieldKey(s) === key,
      // A slide can come and go on the land that stands.
      carries: (s) => !m.hasLakeCliff(s) && m.plainKey(s) === plain,
      sync(s) { if (has(s) || landscapes.has(s)) stand(s) },
      show: stand,
      bring: () => true,
      partner(s) { real?.read(s); return card(s, terrain) },
      clear() {}, prefetch: (s, _compile, blends) => blends && shaders.effects(s, blends), compileScene() {}, warm() {}, stageUpload() {}, growAhead() {}, prepareWaterReveal() {},
      takeTargets() {}, takeVideoEffects() {}, destroy() {}, releaseTargets() {},
    }
  }
  const shell = new m.CascadeLab()
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  shell.style = { setProperty() {}, getPropertyValue() {} }
  shell.requestUpdate = () => {}
  const { lab } = shell
  shell.canvas = lab.canvas = { width: 1280, height: 720, clientWidth: 1280, clientHeight: 720, style: {}, focus() {} }
  lab.ready = true
  lab.stage.attach(card(lab.settings, lab.sim.terrain))
  shell.edits.hostConnected()
  shell.edits.look()
  // What the page asks for in firstUpdated.
  lab.beforeRender = shell.advanceTour
  lab.holdsCamera = shell.holdsCamera
  const sliders = []
  mounted.push({ sliders, shell })
  const app = {
    m, shell, lab, sliders, page,
    /** The scenes whose effects were asked for. */
    compiled: shaders.asked,
    /** What the blends on the way to a scene draw. */
    blends: shaders.pictures,
    get history() { return shell.edits.history },
    get base() { return shell.editable },
    get live() { return lab.live },
    get tour() { return shell.tour },
    get track() { return shell.track },
    get coming() { return lab.stage.blend?.target },
    /** What the page does before a picture. Glides take their steps here. */
    tick(dt) {
      stopwatch += dt
      real?.tick(dt)
      shaders.tick(dt)
      m.clock.now += dt * 1000
      m.drawFrame()
    },
    frame(dt = 0.05) {
      app.tick(dt)
      app.picture(dt)
    },
    /** One picture: the tour first, then the water and its clock, then the windows. */
    picture(dt) {
      if (lab.waitingForScene?.()) return
      // Older versions have no `replan`.
      if (lab.waitingForScene) lab.stage.replan?.(lab.settings)
      lab.waitingForScene = undefined
      shell.advanceTour(dt)
      lab.stage.warmHidden?.()
      const drawn = lab.settingsToDraw(), { stage } = lab
      if (real) {
        real.draw(drawn, stage.renderer)
        if (stage.blend && stage.incoming) real.draw(stage.blend.target, stage.incoming.renderer)
      } else stage.renderer?.sync?.(drawn)
      if (!lab.sim.paused) {
        lab.sim.signalTime += Math.min(0.1, dt)
        const { blend, incoming } = lab.stage
        if (blend && incoming && lab.stage.blending) incoming.sim.signalTime += Math.min(0.1, dt)
      }
      app.update()
    },
    /** What an update of the page does with what it shows. */
    update() {
      const live = lab.live
      // Drawing the page asks which scene Reset all goes back to.
      void shell.loadedScene
      for (const slider of sliders) slider.show(live)
      shell.edits.hostUpdated()
    },
    run(seconds, dt = 0.05) { for (let i = 0; i < Math.round(seconds / dt); i++) app.frame(dt) },
    click() { m.page.dispatchEvent(pointer('pointerdown')); m.page.dispatchEvent(pointer('pointerup', { buttons: 0 })) },
    tune(patch, input = 'mouse') {
      if (mouse && input === 'mouse') app.click()
      shell.change({ detail: patch })
      app.update()
    },
    /** A slider on the page, with the code of the real one. */
    slider(param, id = 1) {
      const it = new m.FlowSlider()
      // A direct call has no currentTarget. Give the shared gesture a
      // range to listen to for capture loss, just as the browser does.
      const range = Object.assign(new EventTarget(), { hasPointerCapture: () => false })
      range.addEventListener('pointerdown', e => it.hand.press(e, it.hand.value ?? it.value))
      it.requestUpdate = () => {}
      it.renderRoot = { querySelector: () => null }
      const live = lab.live
      it.param = param; it.value = live[param]; it.sources = live
      it.addEventListener('hold-setting', (e) => shell.dispatchEvent(new CustomEvent('hold-setting', { detail: e.detail })))
      it.show = (now) => {
        const changed = new Map
        if (now[param] !== it.value) changed.set('value', it.value)
        if (now !== it.sources) changed.set('sources', it.sources)
        it.value = now[param]; it.sources = now
        if (changed.size) it.willUpdate(changed)
      }
      sliders.push(it)
      return {
        it, param,
        get held() { return it.hand.value !== undefined },
        /** What the slider itself shows. */
        get shows() { return it.hand.value ?? it.value },
        press() {
          m.page.dispatchEvent(pointer('pointerdown', { pointerId: id, isPrimary: id === 1 }))
          range.dispatchEvent(pointer('pointerdown', { pointerId: id, isPrimary: id === 1 }))
          if (!this.held) throw Error(`Slider ${param} missed pointer ${id}`)
          return this
        },
        move(value) {
          it.hand.move(value)
          shell.change({ detail: { [param]: value } })
          app.update()
          return this
        },
        release() { m.page.dispatchEvent(pointer('pointerup', { pointerId: id, isPrimary: id === 1, buttons: 0 })); return this },
        lose() { m.page.dispatchEvent(new Event('blur')); return this },
        remove() { it.disconnectedCallback(); sliders.splice(sliders.indexOf(it), 1) },
      }
    },
    grab: (param, id) => app.slider(param, id).press(),
    undo: () => { shell.edits.undo(); app.update() },
    redo: () => { shell.edits.redo(); app.update() },
  }
  if (tour) shell.openTour(tour)
  app.update()
  return app
}
class CustomEvent extends Event {
  constructor(name, { detail }) { super(name); this.detail = detail }
}

/** A tour whose stops differ in what the test looks at. The oscillators rest unless `more` routes them. */
export function trial(m, { mode = 'Soft morph', hold = 4, out = 2, back = 2, loop = true, more = {}, scenes = [0, 1, 2], own = {} } = {}) {
  const bare = { lfoClock: m.preset(0).lfoClock, routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
  return {
    name: 'Trial', loop,
    cues: scenes.map((index, i) => ({
      scene: m.presets[index].name,
      settings: { ...m.preset(index), ...bare, mist: [20, 80, 40][i % 3], flow: [2, 6, 4][i % 3], ...more,
        ...Object.fromEntries(Object.entries(own).map(([key, values]) => [key, values[i % values.length]])) },
      mode: Array.isArray(mode) ? mode[i % mode.length] : mode, hold: Array.isArray(hold) ? hold[i % hold.length] : hold, out, in: back,
    })),
  }
}
