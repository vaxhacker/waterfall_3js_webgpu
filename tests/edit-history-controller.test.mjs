import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// The controller with a shell and a disk made of plain objects.
const disk = { sessions: new Map(), last: undefined, wait: undefined }
// Under a name of its own, as other suites share this process.
globalThis.historyPage = Object.assign(new EventTarget(), { setTimeout, disk, location: { hash: '' } })
const storage = {
  name: 'storage',
  setup(b) {
    b.onResolve({ filter: /\/history-store$/ }, () => ({ path: 'history-store', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: `
      const disk = globalThis.historyPage.disk
      let names = 0
      export class HistoryStore {
        constructor(id) { this.id = id; disk.last = id }
        static async open() {
          const kept = disk.sessions.get(disk.last)
          await disk.wait
          return { store: new HistoryStore(disk.last ?? 'tab-' + ++names), kept: kept && structuredClone(kept) }
        }
        async renew() { return new HistoryStore('tab-' + ++names) }
        async save(session, put, drop, whole) {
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
  stdin: {
    contents: `
      export { EditHistoryController } from './src/ui/edit-history-controller'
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
  define: { window: 'historyPage', location: 'historyPage.location' },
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
  save() { this.edits.save() }
}
const loud = (index, level = 95) => ({ ...preset(index), audioLevel: level })
const start = async () => {
  Object.assign(disk, { sessions: new Map(), last: undefined, wait: undefined })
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
