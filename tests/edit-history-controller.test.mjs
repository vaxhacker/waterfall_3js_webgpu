import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// The controller with a shell and a disk made of plain objects.
const disk = { sessions: new Map(), last: undefined, wait: undefined, error: undefined, spare: 0 }
const saves = []
function resetDisk(error) {
  // A previous tab's pending save must not run against the next disk or use up its quota retry.
  for (const timer of saves) clearTimeout(timer)
  saves.length = 0
  Object.assign(disk, { sessions: new Map(), last: undefined, wait: undefined, error, spare: 0 })
}
// Under a name of its own, as other suites share this process.
globalThis.historyPage = Object.assign(new EventTarget(), {
  disk, location: { hash: '' },
  setTimeout(save, delay) {
    const timer = setTimeout(save, delay)
    saves.push(timer)
    return timer
  },
})
const storage = {
  name: 'storage',
  setup(b) {
    // Exercise the PX-24 editor's preset handlers without mounting its child controls.
    b.onResolve({ filter: /\/(preset-strip|step-values|search-field|choice-keys)$/ }, ({ importer }) =>
      importer.endsWith('/px24-studio.ts') ? { path: 'child', namespace: 'child' } : undefined)
    b.onLoad({ filter: /.*/, namespace: 'child' }, () => ({ contents: '' }))
    b.onResolve({ filter: /\/history-store$/ }, () => ({ path: 'history-store', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: `
      const disk = globalThis.historyPage.disk
      let names = 0
      export class HistoryStore {
        constructor(id) { this.id = id; disk.last = id }
        static async open() {
          if (disk.error) throw disk.error
          const kept = disk.sessions.get(disk.last)
          await disk.wait
          return { store: new HistoryStore(disk.last ?? 'tab-' + ++names), kept: kept && structuredClone(kept) }
        }
        async renew() { return new HistoryStore('tab-' + ++names) }
        async list() {
          if (disk.error) throw disk.error
          return [...disk.sessions].filter(([id]) => id !== this.id).map(([id, { steps }]) => ({ id, steps: steps.length }))
        }
        async read(id) {
          if (disk.error) throw disk.error
          return structuredClone(disk.sessions.get(id))
        }
        async remove(id) { return disk.sessions.delete(id) }
        async makeRoom() { return disk.spare-- > 0 }
        async save(session, put, drop, whole) {
          if (disk.error) throw disk.error
          const steps = new Map((whole ? [] : disk.sessions.get(this.id)?.steps ?? []).map((step) => [step.id, step]))
          for (const id of drop) steps.delete(id)
          for (const step of put) steps.set(step.id, structuredClone(step))
          disk.sessions.set(this.id, { session: { ...structuredClone(session), id: this.id }, steps: [...steps.values()] })
        }
      }` }))
  },
}
const { outputFiles } = await build({
  plugins: [storage, litStyles],
  banner: { js: `
    const elements = new Map(), customElements = { define: (tag, editor) => elements.set(tag, editor) }
    class HTMLElement {} class HTMLButtonElement {} class HTMLSelectElement {}
  ` },
  stdin: {
    contents: `
      export { EditHistoryController } from './src/ui/edit-history-controller'
      export { Crossfader } from './src/sim/crossfader'
      export { arrival, arrive, followParkedLevels, levelsTaken, savedSwitch, setSavedSwitch, sourcePower } from './src/sim/arrival'
      export { mixerBuses } from './src/sim/mixer'
      export { initialPattern, position } from './src/sim/px24'
      export { px24Presets } from './src/sim/px24-presets'
      export { retune } from './src/sim/modulation'
      import './src/ui/px24-studio'
      export const Studio = elements.get('px24-studio')
      export { sceneToken } from './src/ui/loaded-scenes'
      export { applyPatch } from './src/sim/recipe'
      export { validateSettings } from './src/sim/config'
      export { AchievementWatch } from './src/achievements/watch'
      export { AchievementProgress } from './src/achievements/progress'
      export { achievementById } from './src/achievements/catalog'
      export { soundPrograms } from './src/ui/mix-programs'
      export { LoadedScenes } from './src/ui/loaded-scenes'
      export { preset, presets } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  define: { window: 'historyPage', location: 'historyPage.location', requestAnimationFrame: 'historyPage.frame' },
  loader: { '.webp': 'dataurl' }, platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
})
const { EditHistoryController, applyPatch, preset, presets, validateSettings, ...m } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

/** Holds the volume as main.ts and lab.ts do. */
class Shell {
  scene = { ready: true, index: 0, settings: preset(0), owner: {}, mix: undefined, moving: undefined, heading: undefined, heldVolume: undefined }
  sound = false
  said = []
  edits = new EditHistoryController(this)
  addController() {}
  requestUpdate() {}
  halt() {}
  given() {}
  say(message) { this.said.push(message) }
  get edited() { return this.scene }
  get level() { return this.scene.settings.audioLevel }
  put(changes) { this.scene = { ...this.scene, ...changes } }
  limit(shared) {
    const { heldVolume: held } = this.scene
    if (shared) this.put({ heldVolume: held ?? this.level })
    else if (held !== undefined) this.put({ heldVolume: undefined, settings: { ...this.scene.settings, audioLevel: Math.min(held, this.level) } })
  }
  hold() {
    const { heldVolume: held, settings } = this.scene
    if (this.sound && held !== undefined) this.put({ settings: { ...settings, audioLevel: held } })
  }
  arrive({ index, settings, loaded, shared }) {
    if (loaded) this.put({ owner: { shared } })
    else if (shared !== undefined) this.scene.owner.shared = shared
    this.limit(this.scene.owner.shared)
    if (!loaded && this.scene.heldVolume !== undefined && settings.audioLevel !== this.level) this.put({ heldVolume: settings.audioLevel })
    this.put({ index, settings })
    if (loaded) this.hold()
  }
  open(index, settings = preset(index), shared = false) {
    this.arrive({ index, settings, loaded: settings, shared })
    this.edits.look()
    return this.edits.history.line.at
  }
  tune(patch) {
    this.edits.gesture.serial++
    const settings = applyPatch(this.scene.settings, patch)
    if (this.scene.heldVolume !== undefined && settings.audioLevel !== this.level) this.put({ heldVolume: settings.audioLevel })
    this.put({ settings })
    this.edits.look()
    return this.edits.history.line.at
  }
  play() {
    this.sound = true
    if (this.scene.heldVolume !== undefined) this.put({ heldVolume: Math.min(this.scene.heldVolume, this.level) })
    this.hold()
    this.edits.look()
  }
  /** The scene on screen as A, something shared as B, and the blend applied. */
  mix(shared = true, blend = { flow: 7, audioLevel: 69 }) {
    const { index, settings, owner } = this.scene
    const a = { index, settings, shared: owner.shared }, b = { index: index + 1, settings: preset(index + 1), shared }
    this.limit(shared || owner.shared)
    this.put({ owner: a, mix: { side: 'A', active: a, slot: (side) => (side === 'A' ? a : b) } })
    this.edits.look()
    this.put({ mix: undefined, owner: { shared: shared || owner.shared, edited: true }, settings: { ...settings, ...blend } })
    this.edits.look()
    return this.edits.history.line.at
  }
  morphInto(arrival) {
    this.goal = arrival
    this.put({ moving: 'morph' })
    this.edits.look()
  }
  /** The morph is over. */
  finish() {
    const { index, settings, shared } = this.goal
    this.put({ moving: undefined, index, settings, owner: { shared } })
    this.edits.arrived()
    this.edits.look()
  }
  save() { this.edits.save() }
}
const loud = (index, level = 95) => ({ ...preset(index), audioLevel: level })
const start = async () => {
  resetDisk()
  const shell = new Shell()
  await shell.edits.recover(() => assert.fail('nothing was stored'))
  shell.edits.look()
  return shell
}
const reload = async (show = (shell, kept) => {
  shell.put({ heldVolume: kept.ceiling })
  shell.arrive(kept)
  shell.edits.recovered()
}) => {
  const shell = new Shell()
  await shell.edits.recover((kept) => show(shell, kept))
  return shell
}

/** Keep the mix open so both lines can be edited between history moves. */
async function mixerHistory() {
  const shell = await start(), { edits } = shell
  shell.tune({ audioLevel: 23, audioMixFallsPan: 0 })
  const mix = new m.Crossfader({ index: 0, settings: shell.scene.settings }, 1)
  const a = mix.slot('A'), b = mix.slot('B')
  b.settings = { ...b.settings, audioLevel: 47, audioMixFallsPan: 0 }
  mix.seek(0.37)
  mix.play()
  const arrivals = []
  const show = () => shell.put({ mix, owner: mix.active, index: mix.active.index, settings: mix.active.settings })
  shell.arrive = ({ index, settings, loaded, otherLevel }, bank) => {
    const slot = bank ?? mix.active
    arrivals.push({ bank, loaded: !!loaded, otherLevel })
    slot.index = index
    slot.settings = { ...settings }
    if (otherLevel !== undefined) {
      const other = slot === mix.slot('A') ? mix.slot('B') : mix.slot('A')
      other.settings = { ...other.settings, audioLevel: otherLevel }
    }
    show()
  }
  const look = () => { show(); edits.look() }
  const pan = (slot, value) => {
    edits.gesture.serial++
    slot.settings = applyPatch(slot.settings, { audioMixFallsPan: value })
    look()
  }
  look()
  return { shell, edits, mix, a, b, look, pan, arrivals }
}

test('two drags and a pagehide between frames keep both finished edits separate', async () => {
  const shell = await start(), { edits } = shell
  const page = globalThis.historyPage, frames = []
  page.frame = done => frames.push(done)
  const pointer = type => page.dispatchEvent(Object.assign(new Event(type), { pointerId: 1, isPrimary: true }))
  const drag = patch => {
    pointer('pointerdown')
    shell.put({ settings: applyPatch(shell.scene.settings, patch) })
    edits.hostUpdated()
    pointer('pointerup')
  }
  edits.hostConnected()
  try {
    const { mist, flow } = shell.scene.settings
    drag({ flow: 7 })
    drag({ mist: 55 })
    assert.equal(edits.history.size, 1, 'the second press settled the first drag')
    frames.shift()()
    assert.equal(edits.history.size, 1, 'the old frame cannot settle a newer drag')
    page.dispatchEvent(new Event('pagehide'))
    const again = await reload()
    assert.equal(again.edits.history.size, 2)
    assert.deepEqual([again.scene.settings.flow, again.scene.settings.mist], [7, 55])
    again.edits.undo()
    assert.deepEqual([again.scene.settings.flow, again.scene.settings.mist], [7, mist])
    again.edits.undo()
    assert.equal(again.scene.settings.flow, flow)
  } finally {
    edits.hostDisconnected()
    delete page.frame
  }
})

test('window blur lets the control roll back before history settles, but keeps a committed adjustment', async () => {
  const shell = await start(), { edits } = shell
  const { gesture, history } = edits
  const visit = m.sceneToken(shell.scene.owner), key = 'audioWf33'
  const state = { level: 61, muted: true }
  shell.tune({ [key]: state.level })
  m.setSavedSwitch(visit, key, state)
  const parked = shell.tune({ [key]: 0 })
  const move = value => {
    shell.put({ settings: applyPatch(shell.scene.settings, { [key]: value }) })
    m.followParkedLevels(visit, shell.scene.settings)
  }
  const page = globalThis.historyPage, frames = []
  page.frame = done => frames.push(done)
  gesture.connect()
  try {
    for (const rollback of [true, false]) {
      gesture.serial++
      gesture.pointers.add(1)
      move(34)
      edits.hostUpdated()
      assert.equal(m.savedSwitch(visit, key), undefined)
      // SceneGesture registers its blur listener after the history controller.
      if (rollback) page.addEventListener('blur', () => move(0), { once: true })
      page.dispatchEvent(new Event('blur'))
      assert.equal(gesture.held, false)
      assert.equal(history.line.at, parked, 'no intermediate step before the control settles')
      assert.equal(frames.length, 1)
      frames.shift()()
      if (rollback) {
        assert.equal(history.line.at, parked)
        assert.deepEqual(m.savedSwitch(visit, key), state)
      } else {
        assert.notEqual(history.line.at, parked)
        assert.equal(m.savedSwitch(visit, key), undefined)
        edits.undo()
        assert.deepEqual(m.savedSwitch(visit, key), state)
        edits.redo()
        assert.equal(m.savedSwitch(visit, key), undefined)
      }
    }
  } finally {
    gesture.disconnect()
    delete page.frame
  }
})

test('a fitted level and a hand-set copy survive branching, Redo and a physical A/B swap', async () => {
  const { edits, mix, a, b, look } = await mixerHistory()
  const set = (slot, patch) => {
    const visit = m.sceneToken(slot)
    edits.gesture.serial++
    m.levelsTaken(patch, visit)
    slot.settings = applyPatch(slot.settings, patch)
    m.followParkedLevels(visit, slot.settings)
    look()
    return edits.history.line.at
  }
  const pick = (slot, sound, audioMetalDepth) =>
    set(slot, m.arrive(slot.settings, 'audioNoise', sound, { audioMetalDepth }, undefined, m.sceneToken(slot)))
  set(a, { audioNoise: 0, audioMixMetalDry: 0 })
  const fitted = pick(a, 'Wire whistle', 1060)
  const level = a.settings.audioNoise
  const next = m.arrival(a.settings, 'audioNoise', 'Sheet brass')
  assert.notEqual(level, next)
  set(b, { audioNoise: level })
  set(a, { audioNoise: level + 2 })
  const hand = set(a, { audioNoise: level })
  set(a, { audioNoise: level + 4 })
  edits.undo(false, a)
  assert.equal(a.settings.audioNoise, level)
  mix.swap()
  look()
  assert.equal(mix.active, a)
  pick(a, 'Sheet brass', 720)
  assert.equal(a.settings.audioNoise, level, 'Undo restored a number set by hand')
  edits.undo(false, a)
  edits.redo(false, a)
  assert.equal(a.settings.audioNoise, level)
  edits.go(fitted)
  pick(a, 'Sheet brass', 720)
  assert.equal(a.settings.audioNoise, next, 'the earlier branch still adapts')
  edits.go(hand)
  pick(a, 'Sheet brass', 720)
  assert.equal(a.settings.audioNoise, level, 'the manual branch stays independent')
  pick(b, 'Sheet brass', 720)
  assert.equal(b.settings.audioNoise, level, 'the other physical deck keeps its level')
})

test('Mixer undo follows the bank through a swap and leaves toolbar history on the picture', async () => {
  const { edits, mix, a, b, pan, look, arrivals } = await mixerHistory()
  pan(a, -12)
  pan(b, 31)
  const { history, next } = edits
  const { line, size } = history, { at } = line
  edits.undo(false, b)
  assert.equal(arrivals[0].bank, b)
  assert.equal(arrivals[0].loaded, false)
  assert.deepEqual([a.settings.audioMixFallsPan, b.settings.audioMixFallsPan], [-12, 0])
  assert.deepEqual([a.settings.audioLevel, b.settings.audioLevel], [23, 47])
  assert.equal(history.line, line)
  assert.deepEqual(edits.next, next)
  edits.undo(false, b)
  assert.equal(arrivals.length, 1, 'undo stops where the second deck began')
  mix.swap()
  edits.redo(false, b)
  look()
  assert.equal(arrivals[1].bank, b)
  assert.equal(b.settings.audioMixFallsPan, 31)
  assert.equal(history.line, line)
  assert.equal(line.at, at)
  assert.equal(history.size, size, 'landing on the other deck made no edit')
  assert.equal(mix.position, 0.63)
  assert.equal(mix.running, true)
  edits.undo()
  assert.equal(arrivals[2].bank, undefined)
  assert.deepEqual([a.settings.audioMixFallsPan, b.settings.audioMixFallsPan], [0, 31])
  edits.redo(false, a)
  assert.equal(arrivals[3].bank, a, 'the active deck can also be requested explicitly')
  assert.equal(a.settings.audioMixFallsPan, -12)
})

test('undo on the other bank follows a paired Master change only while both lines agree', async () => {
  const { edits, mix, a, b, look, pan, arrivals } = await mixerHistory()
  edits.gesture.serial++
  edits.master(60, () => mix.listen({ audioLevel: 60 }))
  look()
  edits.undo(false, b)
  assert.equal(arrivals[0].otherLevel, 23)
  assert.deepEqual([a.settings.audioLevel, b.settings.audioLevel], [23, 47])
  edits.redo(false, b)
  assert.deepEqual([a.settings.audioLevel, b.settings.audioLevel], [60, 60])
  pan(a, 12)
  const { at } = edits.history.line
  edits.undo(false, b)
  look()
  assert.deepEqual([a.settings.audioLevel, b.settings.audioLevel, a.settings.audioMixFallsPan], [60, 47, 12])
  assert.equal(edits.history.line.at, at)
})

test('Master keeps each deck’s parked source through Redo and Undo of the next edit', async () => {
  const { edits, mix, a, b, look, pan } = await mixerHistory()
  const strip = m.mixerBuses.find(row => row.sources.includes('audioWf33'))
  const decks = [[a, 5], [b, 11]]
  for (const [slot, level] of decks) {
    const visit = m.sceneToken(slot)
    slot.settings = { ...slot.settings, audioWf33: level }
    m.followParkedLevels(visit, slot.settings)
    const off = m.sourcePower(slot.settings, strip, false, visit)
    m.levelsTaken(off, visit)
    slot.settings = { ...slot.settings, ...off }
    m.followParkedLevels(visit, slot.settings)
    look()
  }
  edits.master(60, () => mix.listen({ audioLevel: 60 }))
  look()
  for (const [slot, level] of decks) {
    const wake = () => m.sourcePower(slot.settings, strip, true, m.sceneToken(slot)).audioWf33
    edits.undo(false, slot)
    edits.redo(false, slot)
    assert.equal(wake(), level)
    pan(slot, 12)
    edits.undo(false, slot)
    assert.equal(wake(), level)
  }
})

test('Cancel restores the pre-mix source balance while keeping a reversible Master edit', async () => {
  const shell = await start(), { edits } = shell
  const { owner } = shell.scene, visit = m.sceneToken(owner)
  const strip = m.mixerBuses.find(row => row.sources.includes('audioWf33'))
  shell.tune({ audioLevel: 23, audioWf33: 5 })
  const off = m.sourcePower(shell.scene.settings, strip, false, visit)
  m.levelsTaken(off, visit)
  shell.tune(off)
  const { settings } = shell.scene
  const mix = new m.Crossfader({ index: 0, settings }, 1)
  mix.active.token = visit
  shell.put({ mix, owner: mix.active })
  edits.look()
  edits.master(60, () => mix.listen({ audioLevel: 60 }))
  // The same token can since have gained a different parked balance on A.
  m.sourcePower({ ...settings, audioWf33: 16 }, strip, false, visit)
  shell.put({ mix: undefined, owner, settings: { ...settings, audioLevel: 60 } })
  edits.mixCancelled()
  const check = level => {
    assert.equal(shell.level, level)
    assert.equal(m.sourcePower(shell.scene.settings, strip, true, visit).audioWf33, 5)
  }
  check(60)
  edits.undo()
  check(23)
  edits.redo()
  check(60)
})

test('PX-24 restarts on opening a history visit and keeps time on edits within it', async () => {
  const shell = await start()
  const base = { ...preset(1), audioTempo: 90, px24: { ...m.initialPattern(), on: true } }
  const changed = m.retune(base, { ...base, audioTempo: 120 }, 5)
  const step = shell.open(1, changed)
  shell.tune({ mist: 52 })
  shell.edits.undo()
  assert.equal(shell.scene.settings.px24.offset, 30)
  shell.save()
  const restored = await reload()
  assert.equal(restored.scene.settings.px24.offset, 0)
  assert.equal(restored.scene.settings.px24.start, 0)
  shell.open(2)
  shell.edits.go(step)
  const phase = time => m.position(shell.scene.settings.px24, 120, time)
  assert.ok(phase(4.99) < phase(5))
  assert.equal(phase(5), 40)
  shell.tune({ mist: 64 })
  shell.edits.undo()
  assert.equal(phase(5), 40)
  assert.equal(changed.px24.offset, 30)
})

test('PX-24 restarts on inactive deck reload and capture, preserving the playing deck', () => {
  const pattern = { ...m.initialPattern(), on: true, start: 5, offset: 30 }
  const mix = new m.Crossfader({ index: 0, settings: { ...preset(0), px24: pattern } }, 1)
  mix.slot('B').settings = { ...mix.slot('B').settings, px24: pattern }
  for (const [active, other] of [['A', 'B'], ['B', 'A']]) {
    const saved = mix.serialize(10)
    const patch = (other === 'A' ? saved.a : saved.b).patch
    assert.equal(patch.px24.offset, 0)
    patch.px24 = pattern // Older files stored both anchors.
    const copy = m.Crossfader.restore(saved)
    assert.equal(copy.slot(active).settings.px24.offset, 30)
    assert.equal(copy.slot(other).settings.px24.start, 0)
    assert.equal(copy.slot(other).settings.px24.offset, 0)
    copy.capture(other)
    assert.equal(copy.slot(other).settings.px24.offset, 0)
    mix.swap()
  }
  assert.equal(pattern.offset, 30)
})

test('PX-24 Restore pattern belongs to the visit that tried the preset', () => {
  const editor = new m.Studio()
  const actions = () => editor.presets().values.filter(value => typeof value === 'function')
  editor.addEventListener('tune', e => { editor.settings = { ...editor.settings, ...e.detail } })
  const choose = index => actions().at(-1)({ stopPropagation() {}, detail: { px24: m.px24Presets[index] } })
  const open = first => {
    editor.editVisit = {}
    editor.settings = { ...preset(0), px24: m.initialPattern() }
    editor.settings.px24.lanes[0].values[0] = first
  }
  open(19)
  choose(2)
  const lateRestore = actions()[0]
  const a = editor.editVisit
  const first = editor.settings
  open(81)
  actions()[0]()
  lateRestore()
  assert.equal(editor.settings.px24.lanes[0].values[0], 81)
  choose(2)
  choose(3)
  actions()[0]()
  assert.equal(editor.settings.px24.lanes[0].values[0], 81)
  editor.editVisit = a
  editor.settings = first
  actions()[0]()
  assert.equal(editor.settings.px24.lanes[0].values[0], 19)
})

test('a Master drag stays separate from the prior edit on either deck', async () => {
  for (const undoFrom of ['A', 'B']) {
    const { edits, mix, a, b, look } = await mixerHistory()
    edits.gesture.serial++
    b.settings = { ...b.settings, audioLevel: 52, audioMixFallsPan: -7 }
    look()
    const before = edits.history.size
    edits.gesture.serial++
    for (const value of [39, 25, 0]) {
      edits.master(value, () => mix.listen({ audioLevel: value }))
      look()
    }
    assert.equal(edits.history.size, before + 2, 'one Master step per deck')
    const slot = mix.slot(undoFrom)
    edits.undo(false, slot)
    assert.deepEqual([a.settings.audioLevel, b.settings.audioLevel, b.settings.audioMixFallsPan], [23, 52, -7])
    edits.redo(false, slot)
    assert.deepEqual([a.settings.audioLevel, b.settings.audioLevel, b.settings.audioMixFallsPan], [0, 0, -7])
  }
})

test('Mixer history ignores a stale bank and held keys stop before opening scenes', async () => {
  const { shell, edits, mix, a, b, pan, arrivals } = await mixerHistory()
  pan(a, -12)
  pan(b, 31)
  mix.choose('B', 2)
  const replacement = mix.slot('B')
  edits.undo(false, b)
  edits.redo(false, b)
  edits.undo(true, replacement)
  assert.equal(arrivals.length, 0)
  assert.equal(edits.undo(false, replacement), `Back to ${presets[1].name}`)
  assert.equal(arrivals[0].bank, replacement)
  assert.equal(arrivals[0].loaded, true)
  assert.deepEqual([replacement.index, replacement.settings.audioMixFallsPan], [1, 31])
  edits.redo(true, replacement)
  assert.equal(arrivals.length, 1)
  edits.redo(false, replacement)
  assert.equal(replacement.index, 2)
  assert.equal(a.settings.audioMixFallsPan, -12)
  shell.put({ mix: undefined, moving: 'tour' })
  shell.halt = () => assert.fail('a Mixer shortcut must not stop a later tour')
  edits.undo(false, replacement)
  assert.equal(arrivals.length, 2)
})

test('undo in a scene that was opened muted is never louder than the listener had it', async () => {
  const shell = await start()
  shell.tune({ audioLevel: 20 })
  const opened = shell.open(3, loud(3), true)
  assert.deepEqual([shell.level, shell.scene.heldVolume], [95, 20])
  const quieter = shell.tune({ audioLevel: 10 })
  assert.equal(shell.edits.history.step(quieter).before.audioLevel, 20)
  const branch = shell.tune({ flow: 4 })
  shell.play()
  const heard = []
  const note = () => heard.push(shell.level, shell.scene.heldVolume)
  shell.edits.undo(); note()
  shell.edits.undo(); note()
  shell.edits.redo(); note()
  shell.edits.go(opened); note()
  shell.tune({ mist: 44 })
  shell.edits.go(branch); note()
  shell.edits.go(1); shell.edits.go(opened); note()
  assert.ok(heard.every((level) => level <= 20), `${heard}`)
  shell.edits.go(branch)
  shell.save()
  const again = await reload()
  again.play()
  again.edits.undo(); again.edits.undo()
  assert.ok(again.level <= 20 && again.scene.heldVolume <= 20, 'nor after a reload')
})
test('undo while muted also keeps the limit', async () => {
  const shell = await start()
  shell.tune({ audioLevel: 20 })
  shell.open(3, loud(3), true)
  shell.tune({ flow: 4 })
  shell.tune({ audioLevel: 90 })
  shell.edits.undo()
  assert.ok(shell.scene.heldVolume <= 20)
  shell.edits.undo()
  shell.play()
  assert.ok(shell.level <= 20)
})
test('an applied mix with something shared in it stays limited', async () => {
  const shell = await start()
  shell.tune({ audioLevel: 20 })
  const before = shell.edits.history.line.at
  const mixed = shell.mix()
  assert.equal(shell.edits.history.step(mixed).kind, 'mix')
  const later = shell.tune({ mist: 44 })
  const check = (it) => {
    it.open(5, loud(5, 20))
    it.play()
    for (const id of [mixed, later]) {
      it.edits.go(id)
      assert.deepEqual([it.scene.owner.shared, it.scene.heldVolume, it.level], [true, 20, 20], `step ${id}`)
    }
    it.edits.go(before)
    assert.deepEqual([it.scene.owner.shared, it.scene.heldVolume, it.level], [false, undefined, 20], 'the scene before it is the listener\'s own')
    it.edits.redo()
    assert.deepEqual([it.scene.owner.shared, it.level], [true, 20])
  }
  shell.save()
  const stored = structuredClone(disk.sessions)
  check(shell)
  disk.sessions = structuredClone(stored)
  const reloaded = await reload()
  assert.equal(reloaded.scene.owner.shared, true)
  check(reloaded)
  // Stored before the steps said so: nobody knows, so it is held.
  disk.sessions = structuredClone(stored)
  for (const { steps } of disk.sessions.values()) for (const step of steps) delete step.shared
  check(await reload())
  // A mix of the listener's own scenes has no limit.
  const own = await start()
  const free = own.mix(false)
  assert.equal(own.edits.history.shared(free), false)
  own.save()
  const copied = await reload()
  assert.equal(copied.scene.owner.shared, false)
  copied.edits.history.all()
  copied.save()
  assert.equal((await reload()).scene.owner.shared, false, 'nor after it is stored again')
})
test('a shared Match mix can change the listener limit without changing a dial', async () => {
  const shell = await start()
  const before = shell.tune({ audioLevel: 20 })
  const mixed = shell.mix(true, {})
  assert.notEqual(mixed, before)
  shell.save()
  const again = await reload()
  assert.equal(again.scene.owner.shared, true)
  again.edits.undo()
  assert.equal(again.scene.owner.shared, false)
  again.edits.redo()
  assert.equal(again.scene.owner.shared, true)
})

test('a history that is found late never erases the stored one', async () => {
  const first = await start()
  first.tune({ flow: 4 })
  first.tune({ mist: 44 })
  first.save()
  const { last } = disk
  const stored = structuredClone(disk.sessions.get(last))
  const late = async (work) => {
    disk.last = last
    let found
    disk.wait = new Promise((done) => { found = done })
    const shell = new Shell()
    let shown = 0
    const recovery = shell.edits.recover(() => { shown++ })
    shell.edits.look()
    work(shell)
    found()
    await recovery
    shell.edits.look()
    shell.save()
    return { shell, shown }
  }
  const busy = await late((shell) => shell.tune({ flow: 9 }))
  assert.deepEqual([busy.shown, busy.shell.edits.history.size], [0, 1])
  assert.notEqual(disk.last, last)
  assert.deepEqual(disk.sessions.get(last), stored)
  assert.equal(disk.sessions.get(disk.last).steps.length, 1)
  // Another scene is on screen, but nothing is recorded yet. It comes after the old steps.
  const moved = await late((shell) => shell.put({ index: 7, settings: preset(7), owner: {} }))
  const { history } = moved.shell.edits
  assert.deepEqual([moved.shown, history.size, history.line.visit.index], [1, 3, 7])
  moved.shell.edits.undo()
  assert.deepEqual([moved.shell.scene.index, moved.shell.scene.settings.mist], [0, 44])
})
test('a link or file with identical settings starts a visit with its own Reset and sharing state', async () => {
  const shell = await start()
  const original = shell.scene.settings.flow
  shell.tune({ flow: 7 })
  const check = (it, kind, shared, reset) => {
    const { history } = it.edits
    assert.equal(history.step(history.line.at).kind, kind)
    assert.equal(!!it.scene.owner.shared, shared)
    assert.equal(it.scene.settings.flow, 7)
    assert.equal(history.loaded(history.line.visit, it.scene.settings).flow, reset)
  }
  shell.edits.expect = 'link'
  shell.open(0, { ...shell.scene.settings }, true)
  check(shell, 'link', true, 7)
  shell.save()
  const again = await reload()
  check(again, 'link', true, 7)
  again.edits.undo()
  check(again, 'edit', false, original)
  again.edits.redo()
  check(again, 'link', true, 7)
  again.edits.expect = 'import'
  again.open(0, { ...again.scene.settings })
  check(again, 'import', false, 7)
})

test('replacing a deck with the same preset starts a visit, swapping the decks does not', async () => {
  const { edits, mix, look } = await mixerHistory()
  mix.choose('B', 1)
  look()
  const { history } = edits
  const before = history.size
  const token = m.sceneToken(mix.slot('B'))
  mix.choose('B', 1)
  mix.slot('B').token = token
  look()
  assert.equal(history.size, before, 'a score restored this deck with its original token')
  mix.choose('B', 1)
  look()
  assert.equal(history.size, before + 1)
  mix.swap()
  look()
  assert.equal(history.size, before + 1)
})

test('cancelling a linked mix keeps the linked deck when it matches the previous scene', async () => {
  const shell = await start(), { edits } = shell
  shell.tune({ flow: 7 })
  const mix = new m.Crossfader({ index: 0, settings: { ...shell.scene.settings } }, 1)
  const a = mix.slot('A')
  a.shared = true
  edits.expect = 'link'
  shell.put({ mix, owner: a, settings: a.settings, heldVolume: shell.level })
  edits.look()
  const linked = edits.history.line.at
  // Cancel with no local pre-mix snapshot carries A back to the single scene.
  shell.put({ mix: undefined, owner: { shared: true, token: m.sceneToken(a) } })
  edits.mixCancelled()
  assert.equal(edits.history.line.at, linked)
  shell.save()
  assert.equal((await reload()).scene.owner.shared, true)
})

test('following a matching link on startup has a fresh Reset point even after a shared visit', async () => {
  const shell = await start()
  shell.open(1, preset(1), true)
  shell.tune({ flow: 7 })
  shell.save()
  const linked = new Shell()
  linked.put({ ...structuredClone(shell.scene), owner: { shared: true } })
  linked.edits.expect = 'link'
  const recovering = linked.edits.recover(() => {})
  linked.edits.look()
  linked.edits.look()
  await recovering
  linked.edits.look()
  const { history } = linked.edits
  assert.equal(history.step(history.line.at).kind, 'link')
  assert.equal(history.loaded(history.line.visit, linked.scene.settings).flow, 7)
})

test('an update while a loud scene from someone else is open and muted is no step', async () => {
  const shell = await start()
  shell.tune({ audioLevel: 20 })
  shell.open(3, loud(3), true)
  shell.save()
  // The new page has the scene before it finds the history, and keeps it.
  const updated = new Shell()
  updated.put({ ...structuredClone(shell.scene), owner: { shared: true } })
  await updated.edits.recover(() => {})
  updated.edits.look()
  const { history } = updated.edits
  assert.deepEqual([updated.level, updated.scene.heldVolume, history.size, history.line.at], [95, 20, 2, 2])
  updated.edits.undo()
  assert.deepEqual([updated.scene.index, updated.level], [0, 20])
  // Another scene than the stored one is still a step.
  const other = new Shell()
  other.put({ index: 7, settings: loud(7), owner: { shared: true }, heldVolume: 20 })
  await other.edits.recover(() => {})
  other.edits.look()
  assert.equal(other.edits.history.size, 3)
})
test('a damaged stored step is never shown', async () => {
  const first = await start()
  const bad = first.tune({ flow: 5 })
  const theme = first.tune({ theme: 'Polar' })
  const good = first.tune({ mist: 44 })
  first.tune({ flow: 6, theme: preset(0).theme })
  first.save()
  const [{ steps }] = disk.sessions.values()
  steps.find(({ id }) => id === bad).after.flow = 1e9
  steps.find(({ id }) => id === theme).after.theme = 'Gone theme'
  const shell = await reload()
  const { settings } = shell.scene, { at } = shell.edits.history.line
  for (const id of [bad, theme, good]) {
    shell.edits.go(id)
    shell.edits.morph(id)
    assert.ok(shell.scene.settings === settings, `step ${id}`)
    assert.equal(shell.edits.history.line.at, at)
  }
  shell.edits.undo()
  assert.ok(shell.scene.settings === settings, 'undo')
  shell.edits.go(0)
  assert.equal(shell.scene.settings.flow, preset(0).flow)
})
test('checking a step changes nothing in it', () => {
  presets.forEach((_, index) => {
    const scene = preset(index)
    assert.ok(JSON.stringify(validateSettings(scene)) === JSON.stringify(scene), presets[index].name)
  })
})

/** A shell with the achievements, which looks at them after every edit as the app does each second. */
class Studio extends Shell {
  loaded = new m.LoadedScenes(() => true)
  earned = new Map()
  progress = new m.AchievementProgress(() => ({ getItem: (key) => this.earned.get(key) ?? null, setItem: (key, text) => this.earned.set(key, text) }))
  watch = new m.AchievementWatch({ addController() {} }, () => true, () => ({
    now: this.scene.settings, loaded: this.loaded.of(this.scene.owner, this.scene.settings),
    live: { time: 0, input: false, sound: true, works: { active: false } },
  }), this.progress)
  given(owner) {
    const loaded = this.loaded?.known(owner)
    return loaded && this.watch.givenTo(loaded)
  }
  arrive(arrival) {
    const { settings: base } = this.scene
    super.arrive(arrival)
    const { owner, settings } = this.scene
    if (arrival.loaded) this.loaded.set(owner, arrival.loaded)
    const patch = Object.fromEntries(Object.entries(settings).filter(([key, value]) => value !== base[key]))
    this.watch.returned(this.loaded.known(owner), arrival.given, arrival.loaded ? undefined : patch)
    this.watch.measure()
  }
  tune(patch) {
    const { settings: base, owner } = this.scene
    this.watch.tuned(patch, base, this.loaded.known(owner), applyPatch(base, patch))
    const step = super.tune(patch)
    this.watch.measure()
    return step
  }
  get got() { return ['changes-50', 'strips'].filter((id) => this.progress.unlockedAt(m.achievementById.get(id))) }
}
test('going back and forth past a sound preset earns nothing, and work by hand still does', async () => {
  globalThis.document = { hidden: false }
  try {
    const at = presets.findIndex(({ name }) => name === 'Hidden Sanctuary')
    // One that sets the sounds, and one that sets the channels of the mixer.
    const programs = [m.soundPrograms.find(({ name }) => name === 'Sunken orchard'), m.soundPrograms.find(({ group }) => group === 'Channel balances only')]
    for (const { name, patch: recipe } of programs) {
      const shell = new Studio()
      shell.edits.look()
      shell.open(at)
      shell.watch.measure()
      shell.tune({ flow: 4 })
      const given = shell.tune(recipe)
      shell.edits.undo()
      assert.deepEqual(shell.got, [], `${name}, undone`)
      shell.edits.redo()
      assert.deepEqual(shell.got, [], `${name}, redone`)
      shell.open(at + 1)
      shell.edits.undo()
      assert.deepEqual(shell.got, [], `${name}, found again behind another scene`)
      shell.edits.go(0)
      shell.edits.go(given)
      assert.deepEqual(shell.got, [], `${name}, from the history`)
    }
    // A drag while a slow change runs is a step of its own, before that goes on.
    const busy = new Studio()
    busy.edits.look()
    busy.open(at)
    busy.watch.measure()
    busy.tune(programs[0].patch)
    busy.edits.goOn(true, ['mist'])
    busy.tune({ mist: 61 })
    const { gesture } = busy.edits, { settings: from } = busy.scene
    gesture.pointers.add(1)
    gesture.serial++
    busy.edits.goOn(false, ['mist'])
    busy.edits.wentOn(from, { ...from, mist: 62 })
    const last = busy.tune({ mist: 62, flow: 6 })
    gesture.pointers.clear()
    busy.edits.undo()
    assert.deepEqual([busy.scene.settings.flow, busy.scene.settings.mist, busy.edits.history.line.at < last], [6, 61, true])
    assert.deepEqual(busy.got, [], 'undone to a drag in a slow change')
    const shell = new Studio()
    shell.edits.look()
    shell.open(at)
    shell.watch.measure()
    const { settings } = shell.scene
    const keys = Object.keys(settings).filter((key) => /^(eq\d|zone)\w*(Shift|Brightness|Saturation|Vibrance)$/.test(key) && settings[key] === 0)
    assert.ok(keys.length >= 50, `${keys.length} settings to change`)
    // More than four at once would be a recipe.
    for (let i = 0; i < 48; i += 4) shell.tune(Object.fromEntries(keys.slice(i, i + 4).map((key) => [key, 1])))
    shell.tune({ [keys[48]]: 1 })
    shell.tune(programs[0].patch)
    shell.edits.undo()
    assert.deepEqual(shell.got, [])
    shell.tune({ [keys[49]]: 1 })
    assert.deepEqual(shell.got, ['changes-50'])
  } finally {
    delete globalThis.document
  }
})

test('Undo stops a tour that has yet to show its first scene, and keeps the edit before it', () => {
  const shell = new Shell()
  const { edits } = shell
  // As in main.ts, what a tour leaves on screen is recorded when it ends.
  shell.halt = () => { shell.put({ moving: undefined }); edits.look() }
  const edit = (change) => { shell.put({ settings: applyPatch(shell.scene.settings, change) }); edits.look() }
  const start = () => { shell.put({ moving: 'tour' }); edits.look() }
  edits.look()
  edit({ mist: 71 })
  const { at } = edits.history.line
  start()
  assert.equal(edits.undo(), 'Stopped the tour')
  assert.deepEqual([edits.history.line.at, shell.scene.settings.mist, shell.scene.moving], [at, 71, undefined])

  // Once a scene of the tour is there, Undo goes back to the one before.
  start()
  shell.put({ index: 3, settings: preset(3), owner: {} })
  edits.undo()
  assert.deepEqual([edits.history.line.at, shell.scene.index, shell.scene.settings.mist], [at, 0, 71])
})

/** What a tab did before it closed, and a new tab. */
const after = async (work) => {
  const old = await start()
  await work(old)
  old.save()
  const id = disk.last
  disk.last = undefined
  const shell = new Shell()
  await shell.edits.recover(() => assert.fail('a new tab starts with its own scene'))
  shell.edits.look()
  return { old, id, shell, earlier: shell.edits.sessions }
}
const stepsIn = ({ edits: { history } }) => [...history.children().values()].flat()

test('a step of an earlier session opens as a step of this one, and Undo returns', async () => {
  const ids = {}
  const { old, id, shell, earlier } = await after((it) => {
    it.tune({ flow: 9 })
    it.open(4)
    ids.kept = it.tune({ mist: 33 })
    it.edits.undo()
    ids.other = it.tune({ mist: 66 })
  })
  const stored = structuredClone(disk.sessions.get(id))
  assert.deepEqual((await earlier.list()).map((session) => session.id), [id])
  const past = await earlier.open(id)
  assert.deepEqual([past.size, past.line.at], [old.edits.history.size, ids.other])

  shell.tune({ flow: 5 })
  const mine = shell.tune({ mist: 71 }), before = shell.scene.settings, steps = stepsIn(shell)
  shell.edits.reopen(past, ids.kept)
  const { history } = shell.edits
  assert.deepEqual(shell.scene.settings, old.edits.history.state(ids.kept, preset(0)), 'the scene comes back whole')
  assert.equal(shell.scene.index, 4)
  assert.deepEqual([history.size, history.step(history.line.at).kind, history.back()], [steps.length + 1, 'session', mine])
  shell.edits.reopen(past, ids.other)
  shell.edits.reopen(past, 0)
  assert.deepEqual([shell.scene.index, history.size], [0, steps.length + 3])
  assert.deepEqual(steps.map((step) => history.step(step.id)), steps, 'every step from before is still there')
  for (let i = 0; i < 3; i++) shell.edits.undo()
  assert.deepEqual([history.line.at, shell.scene.settings], [mine, before])
  shell.save()
  assert.deepEqual(disk.sessions.get(id), stored, 'the earlier session stays as it was')

  // The step is stored like any other.
  shell.edits.redo()
  shell.save()
  const again = await reload()
  assert.deepEqual([again.scene.index, again.scene.settings.mist, again.edits.history.size], [4, 33, steps.length + 3])
})
test('Redo and reload keep Reset at the start of an earlier session’s visit', async () => {
  let goal
  const { id, shell, earlier } = await after((it) => {
    it.open(4, { ...preset(4), flow: 6 })
    goal = it.tune({ flow: 8.75 })
  })
  const past = await earlier.open(id)
  const stored = structuredClone(disk.sessions.get(id))
  shell.edits.reopen(past, goal)
  const { history } = shell.edits
  const step = history.line.at
  shell.edits.undo()
  assert.equal(shell.scene.index, 0)
  shell.edits.redo()
  const check = (it, flow) => {
    const { line } = it.edits.history
    assert.equal(it.scene.settings.flow, flow)
    assert.equal(it.edits.history.loaded(line.visit, it.scene.settings).flow, 6)
  }
  check(shell, 8.75)
  shell.tune({ flow: 9 })
  shell.save()
  const again = await reload()
  check(again, 9)
  again.edits.go(step)
  check(again, 8.75)
  assert.deepEqual(disk.sessions.get(id), stored)
})

test('reopening the same picture can bring a different Reset value', async () => {
  let goal
  const { id, shell, earlier } = await after((it) => {
    it.open(0, { ...preset(0), flow: 6 })
    goal = it.tune({ flow: preset(0).flow })
  })
  const { history } = shell.edits
  shell.edits.reopen(await earlier.open(id), goal)
  assert.equal(history.step(history.line.at)?.kind, 'session')
  const reset = () => history.loaded(history.line.visit, shell.scene.settings).flow
  assert.equal(reset(), 6)
  shell.edits.undo()
  assert.equal(reset(), preset(0).flow)
  shell.edits.redo()
  assert.equal(reset(), 6)
})

test('a morph into an earlier session is one step, and nothing if it is stopped', async () => {
  let goal
  const { id, shell, earlier } = await after((it) => { it.open(6, { ...preset(6), mist: 27 }); goal = it.tune({ mist: 33 }) })
  const past = await earlier.open(id), mine = shell.tune({ flow: 5 })
  const halt = shell.halt
  shell.edits.reopen(past, goal, true)
  assert.equal(shell.scene.moving, 'morph')
  shell.halt = () => shell.put({ moving: undefined, settings: { ...shell.scene.settings, mist: 50 } })
  shell.edits.undo()
  assert.deepEqual([shell.edits.history.size, shell.edits.history.line.at, shell.scene.settings.flow], [1, mine, 5])
  shell.halt = halt
  shell.edits.reopen(past, goal, true)
  shell.finish()
  const { history } = shell.edits
  assert.deepEqual([history.size, history.step(history.line.at).kind, shell.scene.index, shell.scene.settings.mist], [2, 'session', 6, 33])
  assert.equal(history.loaded(history.line.visit, shell.scene.settings).mist, 27)
  shell.edits.undo()
  assert.deepEqual([history.line.at, shell.scene.index, shell.scene.settings.flow], [mine, 0, 5])
})
test('a shared scene from an earlier session is no louder than this one', async () => {
  let goal
  const { id, shell, earlier } = await after((it) => { goal = it.open(3, loud(3), true) })
  shell.tune({ audioLevel: 20 })
  shell.edits.reopen(await earlier.open(id), goal)
  shell.play()
  assert.deepEqual([shell.scene.index, shell.scene.owner.shared, shell.level], [3, true, 20])
})
test('what cannot be read in an earlier session is left out', async () => {
  const ids = {}
  const { id, shell, earlier } = await after((it) => {
    ids.flow = it.tune({ flow: 9 })
    ids.gone = it.open(4)
    ids.after = it.tune({ mist: 33 })
    it.edits.go(ids.flow)
    ids.fine = it.open(5)
    ids.odd = it.tune({ mist: 44 })
    ids.wild = it.tune({ flow: 3 })
  })
  const { steps, session } = disk.sessions.get(id), stored = (step) => steps.find((other) => other.id === step)
  stored(ids.gone).visit.scene = 'A scene that was taken out'
  stored(ids.odd).at = undefined
  stored(ids.wild).after.flow = 1e9
  const past = await earlier.open(id)
  assert.deepEqual([ids.flow, ids.gone, ids.after, ids.fine, ids.odd, ids.wild].map((step) => !!past.step(step)), [true, false, false, true, false, false])
  assert.equal(past.line.at, ids.fine)
  shell.edits.reopen(past, ids.gone)
  assert.equal(shell.edits.history.size, 0, 'a step that is not there goes nowhere')

  // Without a start there is nothing to show. It is not offered again.
  session.root.scene = 'A scene that was taken out'
  assert.equal(await earlier.open(id), undefined)
  assert.equal(shell.said.at(-1), 'This session could not be opened')
  assert.deepEqual(await earlier.list(), [])
  assert.equal(await earlier.open('nobody'), undefined)
})
test('a session that cannot go on after an update becomes an earlier one', async () => {
  const first = await start()
  first.tune({ flow: 9 })
  first.open(4)
  first.save()
  const id = disk.last, { steps } = disk.sessions.get(id)
  steps.at(-1).visit.scene = 'A scene that was taken out'
  const shell = new Shell()
  await shell.edits.recover(() => assert.fail('its place is gone'))
  shell.edits.look()
  shell.tune({ flow: 2 })
  shell.save()
  assert.notEqual(disk.last, id)
  assert.deepEqual([disk.sessions.get(id).steps.length, disk.sessions.get(disk.last).steps.length], [2, 1])
  assert.equal((await shell.edits.sessions.open(id)).size, 1)
})
test('without a disk there are no earlier sessions, and all else works', async () => {
  resetDisk(Error('denied'))
  const shell = new Shell()
  await shell.edits.recover(() => assert.fail('nothing was stored'))
  const { sessions } = shell.edits
  assert.deepEqual([await sessions.list(), await sessions.remove('any'), await sessions.open('any')], [[], false, undefined])
  shell.edits.look()
  shell.tune({ flow: 5 })
  shell.edits.undo()
  assert.equal(shell.scene.settings.flow, preset(0).flow)
  // It can also go away later.
  const { shell: late, earlier } = await after((it) => it.tune({ flow: 9 }))
  disk.error = Error('closed')
  assert.deepEqual([await earlier.list(), await earlier.open('any')], [[], undefined])
  late.tune({ flow: 5 })
  late.save()
  disk.error = undefined
})
test('a save that failed is made up for as soon as there is room', async t => {
  const shell = await start()
  shell.tune({ flow: 5 })
  shell.tune({ mist: 44 })
  Object.assign(disk, { error: Error('full'), spare: 1 })
  // Capture only the retry. Both real timers could expire before the
  // test regained control on a busy machine, leaving the disk full.
  const retries = []
  t.mock.method(globalThis.historyPage, 'setTimeout', (save, delay) => {
    const timer = { save, delay }
    retries.push(timer)
    return timer
  })
  shell.save()
  await new Promise(done => setImmediate(done))
  assert.equal(disk.spare, 0)
  assert.equal(disk.sessions.has(disk.last), false)
  assert.deepEqual(retries.map(r => r.delay), [250])
  disk.error = undefined
  retries[0].save()
  assert.equal(disk.sessions.get(disk.last).steps.length, 2)
})
