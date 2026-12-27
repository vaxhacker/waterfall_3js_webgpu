import assert from 'node:assert/strict'
import { checkSourceBindings } from './source-bindings.mjs'

// Count real Lit commits on the same mounted faces. A routed value can
// stay fixed while the author changes the underlying knob.
export async function checkMixerRefresh(app) {
  const changes = await app.evaluate(async el => {
    const view = document.createElement('instrument-view')
    view.standalone = view.playing = view.audible = true
    view.app = 'synth'
    view.style.display = 'none'
    const edits = []
    const sample = async (patch, live = {}) => {
      edits.length = 0
      view.base = { ...view.base, ...patch }
      view.settings = { ...view.base, ...live }
      await new Promise(requestAnimationFrame)
      return [...edits].sort()
    }
    view.settings = view.base = {
      ...el.lab.settings, routes: {}, audioLevel: 40, audioSynth: 37, audioMixFallsSolo: 0,
      audioFxSynthHoleBypass: 0, audioFxSynthHoleMix: 28, audioFxSynthHoleDecay: 8,
      effectChains: { Synth: ['EQ', 'Glue', 'Tape', 'BLKH0LE', 'Reverb'] },
    }
    document.body.append(view)
    try {
      await new Promise(requestAnimationFrame)
      const face = name => view.shadowRoot.querySelector(name)
      const hole = face('blkhole-device')
      const voice = face('synth-studio')
      const status = () => voice.shadowRoot.querySelector('.status').textContent.trim()
      const message = () => hole.shadowRoot.querySelector('.notes span').textContent.trim()
      const watch = (node, key) => node.addController({ hostUpdated() { edits.push(key) } })
      watch(view, 'host')
      for (const row of view.shadowRoot.querySelectorAll('rack-device')) watch(row.firstElementChild, row.dataset.device)
      const visual = await sample({ demoScale: 1.357 })
      const other = await sample({ audioMixFallsDry: -11, audioLevel: 60, audioBrin: 31, audioCity: 29, audioApollo: 23 })
      const pan = await sample({ audioMixSynthPan: 29 })
      const eq = await sample({ audioMixSynthBass: 4 })
      const volume = await sample({ audioLevel: 0 })
      const muted = status()
      await sample({ audioLevel: 55, audioMixFallsSolo: 1 })
      const solo = [status(), message()]
      await sample({ audioMixSynthMute: 1 })
      const both = message()
      await sample({ audioMixSynthMute: 0, audioMixFallsSolo: 0, audioMixSynthDry: -60,
        audioMixSynthTapeA: -60, audioMixSynthTapeB: -60 })
      const dry = message()
      const live = { audioFxSynthHoleDecay: 22 }
      await sample({ routes: { audioFxSynthHoleDecay: 1 } }, live)
      const underRoute = await sample({ audioFxSynthHoleDecay: 12 }, live)
      const lens = hole.shadowRoot.querySelector('hole-lens')
      const values = [lens.settings.audioFxSynthHoleDecay, lens.live.audioFxSynthHoleDecay]
      const linked = await sample({ depthA: 37 }, live)
      const equalizer = face('eq-studio')
      const toggle = equalizer.parentNode.shadowRoot.querySelector('header button')
      toggle.click()
      await new Promise(requestAnimationFrame)
      edits.length = 0
      view.settings = { ...view.settings, audioMixSynthBass: 9 }
      await new Promise(requestAnimationFrame)
      const folded = [...edits]
      toggle.click()
      await new Promise(requestAnimationFrame)
      // Simulate reopening a linked strip between gestures. A power-off
      // remembers its value, but a later manual fade to zero must not.
      const power = async () => {
        const strip = document.createElement('mix-strip')
        strip.horizontal = true
        strip.track = 'Steel'
        strip.settings = strip.base = view.base
        let patch
        strip.addEventListener('tune', event => { patch = event.detail })
        document.body.append(strip)
        try {
          await new Promise(requestAnimationFrame)
          strip.shadowRoot.querySelector('device-power').shadowRoot.querySelector('button').click()
          await sample(patch)
          return patch.audioSteel
        } finally {
          strip.remove()
        }
      }
      const restored = equalizer.settings.audioMixSynthBass
      await sample({ audioSteel: 43 })
      const levels = [await power()]
      await sample({ demoScale: 1.12 })
      levels.push(await power())
      await sample({ audioSteel: 0 })
      // A manual zero forgets the parked 43. Power now chooses a level for the current mix.
      const fresh = el.steelLevel(view.base)
      levels.push(await power())
      return { visual, other, pan, eq, volume, muted, solo, both, dry, underRoute, values, linked, folded,
        restored, levels, fresh, mounted: voice.isConnected && hole.isConnected && equalizer.isConnected }
    } finally {
      view.remove()
    }
  })
  assert.deepEqual(changes.visual, [])
  assert.deepEqual(changes.other, [])
  assert.deepEqual(changes.pan, ['host'])
  assert.deepEqual(changes.eq, ['EQ', 'host'])
  assert.deepEqual(changes.volume, ['BLKH0LE', 'Reverb', 'Tape', 'host'])
  assert.equal(changes.muted, 'Master level at zero')
  assert.deepEqual(changes.solo, ['Another strip soloed', 'Other strip soloed'])
  assert.equal(changes.both, 'Strip muted')
  assert.equal(changes.dry, 'Dry and sends off')
  assert.deepEqual(changes.underRoute, ['BLKH0LE', 'host'])
  assert.deepEqual(changes.values, [12, 22])
  assert.deepEqual(changes.linked, ['BLKH0LE', 'EQ', 'Glue', 'Reverb', 'Tape', 'host'])
  assert.deepEqual(changes.folded, ['host'])
  assert.equal(changes.restored, 9)
  assert.ok(changes.fresh > 0 && changes.fresh !== 43)
  assert.deepEqual(changes.levels, [0, 43, changes.fresh])
  assert.ok(changes.mounted)
  await checkLinkedPresetUndo(app)
  await checkRackOwnership(app)
  await checkScopeHandoff(app)
  await checkSourceBindings(app)
  await checkIndependentSources(app)
  await checkStereoClock(app)
}

// Exercise a real preset through the shell. One arm moves and one hand
// keeps Mist still, so its changed pivot is absent from the preset itself.
async function checkLinkedPresetUndo(app) {
  const result = await app.evaluate(async shell => {
    const { lab, inputScene, mixerOpen, foreground } = shell
    const original = lab.settings
    const hold = { value: 50, moved: false }
    const tell = () => shell.dispatchEvent(new CustomEvent('hold-setting', { detail: { key: 'mist', hold } }))
    try {
      const source = 'audioMixFallsPan'
      const targets = ['mist', 'audioRoar'].map(key => ({ key, low: 0, home: 50, high: 100, at: 50, curve: 1 }))
      const octopus = { source, targets }
      const macroMap = Array.from({ length: 8 }, (_, i) => ({
        label: 'Dial ' + i, targets: i ? [] : [{ key: source, low: -100, home: -20, high: 40, at: 25, curve: 1 }],
      }))
      shell.inputScene = {}
      lab.settings = { ...original, routes: {}, [source]: 0, mist: 50, audioRoar: 50,
        audioMixFallsMute: 0, octopus, macroMap, macro1: 50 }
      const panel = await shell.showStudio('mixer')
      const desk = panel.querySelector('sound-mixer')
      const settle = async () => { await shell.updateComplete; await desk.updateComplete }
      await settle()
      const picker = desk.shadowRoot.querySelector('header preset-picker')
      const undo = () => [...desk.shadowRoot.querySelectorAll('header button')].find(b => b.textContent === 'Undo change')
      const recall = async () => {
        await picker.updateComplete
        const menu = picker.shadowRoot.querySelector('select')
        menu.value = 'Near bank'
        menu.dispatchEvent(new Event('change'))
        await settle()
      }
      const read = () => {
        const s = lab.settings
        return [s[source], s.mist, s.audioRoar, s.octopus.targets[0].at, s.macroMap[0].targets[0].at, s.audioMixFallsMute]
      }
      tell()
      await recall()
      const applied = read()
      hold.value = undefined
      tell()
      shell.change({ detail: { audioMixFallsMute: 1 } })
      await settle()
      undo().click()
      await settle()
      const restored = read()
      await recall()
      // A different editor changed the same arm. Its edit takes precedence.
      shell.change({ detail: { mist: 19 } })
      await settle()
      const invalidated = !undo()
      shell.change({ detail: { [source]: 0 } })
      await settle()
      await recall()
      const offered = !!undo()
      shell.inputScene = {}
      shell.requestUpdate()
      await settle()
      return { applied, restored, invalidated, offered, cut: !undo() }
    } finally {
      hold.value = undefined
      tell()
      shell.inputScene = inputScene
      shell.mixerOpen = mixerOpen
      shell.foreground = foreground
      lab.settings = original
      shell.requestUpdate()
      await shell.updateComplete
    }
  })
  assert.deepEqual(result.applied.slice(0, 2), [21, 50])
  assert.ok(result.applied[2] > 50 && result.applied[3] > 50)
  assert.equal(result.applied[4], 50)
  assert.deepEqual(result.restored, [0, 50, 50, 50, 25, 1])
  assert.ok(result.invalidated && result.offered && result.cut)
}

// Crossfading a deck into the mix can change its processor while its
// rack, selected track, visit and EQ settings all stay in place.
async function checkScopeHandoff(app) {
  const result = await app.evaluate(async el => {
    const eq = document.createElement('eq-studio')
    eq.style.cssText = 'position:fixed;top:0;left:0;width:700px;max-height:90vh;overflow:auto;z-index:9999'
    eq.track = 'Synth'
    eq.running = true
    eq.settings = eq.authored = {
      ...el.lab.settings, audioMixSynthBypass: 0, audioFxSynthEqMode: 2, audioFxSynthEqMix: 70,
    }
    const calls = []
    const scope = name => ({
      sampleRate: 48000, monitor: solo => calls.push([name, !!solo]),
      open: () => ({ read: () => false, close() {} }),
    })
    let current
    const rack = { insert: id => id === 'Synth' && current ? { scope: current } : undefined }
    eq.addEventListener('get-rack-audio', event => event.detail(() => rack))
    document.body.append(eq)
    try {
      await eq.updateComplete
      const plot = eq.shadowRoot.querySelector('eq-plot')
      const solo = eq.shadowRoot.querySelector('[aria-label="Solo curve"]')
      const waitForScope = async () => {
        const end = performance.now() + 3000
        while (plot.scope !== current && performance.now() < end) await new Promise(resolve => setTimeout(resolve, 25))
        if (plot.scope !== current) throw Error('EQ did not follow the deck processor')
      }
      const missing = solo.disabled
      current = scope('first')
      await waitForScope()
      const ready = !solo.disabled
      current = scope('second')
      solo.click() // The last rendered checkbox still points at the first processor.
      await eq.updateComplete
      const ignored = !solo.checked && !calls.length && plot.scope === current
      solo.click()
      await eq.updateComplete
      const listening = solo.checked
      current = undefined
      await waitForScope()
      return { missing, ready, ignored, listening, stopped: solo.disabled && !solo.checked, calls }
    } finally {
      eq.remove()
    }
  })
  assert.deepEqual(result, {
    missing: true, ready: true, ignored: true, listening: true, stopped: true, calls: [['second', true], ['second', false]],
  })
}

// The rack can edit a different deck from the one the detector follows.
// Keep that deck's authored controls distinct from its moving readouts.
async function checkRackOwnership(app) {
  const result = await app.evaluate(async el => {
    const view = document.createElement('instrument-view')
    view.standalone = view.playing = view.audible = true
    view.app = 'synth'
    const bank = name => {
      const scope = { name, sampleRate: 48000, monitor() {}, open: () => ({ read() {}, close() {} }) }
      const tape = { name }
      return {
        insert: () => ({ scope, tape }), readVoice() {}, meterLevels: () => [0, 0],
        readStep: () => -1, readTick() {},
      }
    }
    const a = bank('A'), b = bank('B')
    view.owner = view.deck = b
    view.audio = { ...a, sampleRate: 48000, forSlot: deck => deck }
    view.style.display = 'none'
    const chain = new EventTarget()
    chain.base = () => ({ ...el.lab.settings, audioMixSynthMid: -11, audioFxSynthEqSideCGain: -8 })
    view.addEventListener('get-chain', e => e.detail(chain))
    const edits = []
    view.addEventListener('tune', e => edits.push(e.detail))
    view.base = {
      ...el.lab.settings, audioLevel: 50, audioMixSynthMute: 0, audioMixSynthDry: -60,
      audioMixSynthTapeA: -60, audioMixSynthTapeB: -9, audioTapeALevel: 0, audioTapeBLevel: 0,
      audioTapeAMute: 0, audioTapeBMute: 0, audioTapeASolo: 0, audioTapeBSolo: 0,
      audioMixSynthMid: 4, audioMixSynthMidHz: 740, audioFxSynthEqMode: 2, audioFxSynthEqCType: 0,
      audioFxSynthEqSideCGain: -2,
      audioFxSynthHoleBypass: 0, audioFxSynthHoleMix: 35, audioFxSynthReverbBypass: 0, audioFxSynthReverbMix: 35,
      audioMixSynthBypass: 0, audioFxSynthEqMix: 35, audioFxSynthGlueBypass: 0, audioFxSynthGlueMix: 35,
      audioFxSynthTapeBypass: 0, audioFxSynthTapeMix: 35,
      effectChains: { Synth: ['EQ', 'Glue', 'Tape', 'BLKH0LE', 'Reverb'] },
    }
    const frame = async (patch = {}, live = {}) => {
      view.base = { ...view.base, ...patch }
      view.settings = { ...view.base, audioMixSynthMid: 9, audioMixSynthMidHz: 1100, ...live }
      await new Promise(requestAnimationFrame)
    }
    view.settings = view.base
    document.body.append(view)
    try {
      await frame()
      const face = name => view.shadowRoot.querySelector(name).shadowRoot
      const eq = face('eq-studio')
      const choose = eq.querySelector('[aria-label="Curve action"]')
      choose.value = 'copy'
      choose.dispatchEvent(new Event('change'))
      const copy = edits.at(-1)
      await frame(copy)
      eq.querySelector('[aria-label="Undo EQ edit"]').click()
      const undo = edits.at(-1)
      await frame(undo)
      const redo = eq.querySelector('[aria-label="Redo EQ edit"]')
      const canRedo = !redo.disabled
      const plot = eq.querySelector('eq-plot')
      const tape = face('tape-studio').querySelector('tape-meters')
      const observed = () => [plot.scope?.name, tape.reader('Tape')?.name]
      const firstBank = observed()
      const point = plot.shadowRoot.querySelectorAll('button')[2]
      const nudge = repeat => point.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', repeat }))
      nudge(false)
      const step = edits.at(-1)
      await frame(step)
      const undoButton = eq.querySelector('[aria-label="Undo EQ edit"]')
      const canUndo = !undoButton.disabled
      const count = edits.length
      view.owner = view.deck = a
      await new Promise(requestAnimationFrame)
      nudge(true)
      const retired = point.isConnected && undoButton.disabled && redo.disabled && edits.length === count
      const power = () => ['eq-studio', 'master-compressor', 'tape-studio', 'blkhole-device', 'reverb-device'].map(name => {
        const root = face(name)
        const controls = root.querySelector('device-strip')?.shadowRoot ?? root
        controls.querySelector('device-power').shadowRoot.querySelector('button').click()
        return edits.at(-1)
      })
      const zero = { audioFxSynthEqMix: 0, audioFxSynthGlueMix: 0, audioFxSynthTapeMix: 0 }
      await frame({}, zero)
      const masked = power()
      const bypass = ['audioMixSynthBypass', 'audioFxSynthGlueBypass', 'audioFxSynthTapeBypass',
        'audioFxSynthHoleBypass', 'audioFxSynthReverbBypass']
      const set = value => Object.fromEntries(bypass.map(key => [key, value]))
      await frame(set(1), set(0))
      const restore = power()
      await frame({ ...zero, ...set(0) })
      const empty = power()
      const reasons = () => [
        face('blkhole-device').querySelector('.notes span').textContent,
        face('reverb-device').querySelector('.feedback .signal').textContent,
        face('tape-studio').querySelector('tape-meters').status,
      ]
      await frame({ audioFxSynthTapeMix: 35 }, { audioTapeBMute: 1 })
      const muted = reasons()
      await frame({ audioMixSynthDry: 0 }, { audioTapeASolo: 1 })
      const solo = reasons()
      await frame({}, { audioTapeBSolo: 1 })
      return { copy: copy.audioFxSynthEqSideCGain, undo: undo.audioFxSynthEqSideCGain, canRedo, canUndo,
        step, retired, masked, restore, empty, muted, solo, firstBank, secondBank: observed(), reopened: reasons() }
    } finally {
      view.remove()
    }
  })
  assert.deepEqual([result.copy, result.undo, result.canRedo, result.canUndo, result.retired], [4, -2, true, true, true])
  assert.deepEqual(result.firstBank, ['B', 'B'])
  assert.deepEqual(result.secondBank, ['A', 'A'])
  assert.equal(result.step.audioMixSynthMid, 5)
  assert.ok(!Object.hasOwn(result.step, 'audioMixSynthMidHz'))
  for (const [i, name] of ['Eq', 'Glue', 'Tape', 'Hole', 'Reverb'].entries()) {
    const bypass = i ? 'audioFxSynth' + name + 'Bypass' : 'audioMixSynthBypass'
    assert.deepEqual(result.masked[i], { [bypass]: 1 }, 'live Mix cannot reverse the switch')
    assert.deepEqual(result.restore[i], { [bypass]: 0 }, 'live bypass cannot reverse the switch')
    if (i < 3) assert.deepEqual(result.empty[i], { [bypass]: 0, ['audioFxSynth' + name + 'Mix']: 100 })
  }
  assert.deepEqual(result.muted, Array(3).fill('Return B off'))
  assert.deepEqual(result.solo, Array(3).fill('Return soloed · A send off'))
  assert.equal(result.reopened[2], '')
  assert.ok(result.reopened.every(reason => !reason.includes('off')))
}

// The five new strips used to route through Field, Drone and Drums.
// Level changes must reach exactly one face. Choir shares Strata's tuning.
async function checkIndependentSources(app) {
  const changes = await app.evaluate(async el => {
    const hosts = document.createElement('div')
    hosts.style.display = 'none'
    const strips = ['Field', 'Drone', 'Drums', 'Apollo', 'Scripture', 'Brin', 'City', 'Infinity', 'Choir']
    const level = track => track === 'Drone' ? 'audioPad' : track === 'Drums' ? 'audioBeat' : `audio${track}`
    const data = { ...el.lab.settings, audioDrift: 28, audioDetune: 6 }
    for (const track of strips) data[level(track)] = 12
    const studios = strips.map(track => {
      const studio = document.createElement('sound-studio')
      studio.track = track
      studio.settings = studio.base = data
      hosts.append(studio)
      return studio
    })
    document.body.append(hosts)
    try {
      await new Promise(requestAnimationFrame)
      const edits = []
      const editors = studios.map(studio => {
        const sources = studio.shadowRoot.querySelectorAll('instrument-view')
        if (sources.length !== 1 || sources[0].app !== studio.track.toLowerCase())
          throw Error(`Unexpected source on ${studio.track}`)
        const editor = sources[0].shadowRoot.firstElementChild
        editor.addController({ hostUpdated() { edits.push(studio.track) } })
        return editor
      })
      const changed = []
      for (const [i, track] of strips.entries()) {
        edits.length = 0
        const key = level(track)
        const settings = { ...studios[0].settings, [key]: 52 }
        for (const studio of studios) studio.settings = settings
        await new Promise(requestAnimationFrame)
        const editor = editors[i]
        if (!editor.isConnected || editor.settings[key] !== 52) throw Error(`Stale source on ${track}`)
        changed.push([...edits])
      }
      const tuning = { ...studios[0].settings, audioDrift: 49, audioDetune: 19 }
      for (const studio of studios) studio.settings = tuning
      await new Promise(requestAnimationFrame)
      const choir = editors.at(-1).shadowRoot.querySelector('.shared').textContent
      return { changed, choir }
    } finally {
      hosts.remove()
    }
  })
  assert.deepEqual(changes.changed, [
    ['Field'], ['Drone'], ['Drums'], ['Apollo'], ['Scripture'], ['Brin'], ['City'], ['Infinity'], ['Choir'],
  ])
  assert.match(changes.choir, /Drift 49 s · Detune 19 ct/)
}

// Open the second meter later, as when scrolling the strip bank. The
// surviving meter keeps sampling until its own reader is removed.
async function checkStereoClock(app) {
  const result = await app.evaluate(async el => {
    const start = window.setInterval
    const stop = window.clearInterval
    const active = new Set()
    const reads = [0, 0]
    const strip = document.createElement('mix-strip')
    const meters = reads.map((_, i) => {
      const meter = document.createElement('stereo-meter')
      meter.style.cssText = `position:fixed;left:5px;top:${i * 25 + 10}px;width:180px`
      meter.bus = meter.label = i ? 'Master' : 'Falls'
      meter.reader = () => { reads[i]++; return [.5, .25] }
      return meter
    })
    const wait = async check => {
      const end = performance.now() + 2500
      while (!check() && performance.now() < end) await new Promise(requestAnimationFrame)
      if (!check()) throw Error('Meter failed to start')
    }
    try {
      window.setInterval = (callback, delay, ...args) => {
        const id = start(callback, delay, ...args)
        if (delay === 33) active.add(id)
        return id
      }
      window.clearInterval = id => { active.delete(id); stop(id) }
      for (const [i, meter] of meters.entries()) {
        document.body.append(meter)
        await wait(() => reads[i] > 0)
      }
      const counts = [active.size]
      const peaks = [...meters[1].shadowRoot.querySelectorAll('[role=meter]')]
        .map(rail => rail.getAttribute('aria-valuetext'))
      const layers = [getComputedStyle(meters[1]).willChange]
      meters[0].style.display = 'none'
      await wait(() => !meters[0].hasAttribute('data-active'))
      layers.push(getComputedStyle(meters[0]).willChange)
      meters[0].remove()
      const before = [...reads]
      await wait(() => reads[1] > before[1])
      counts.push(active.size)
      meters[1].reader = undefined
      await meters[1].updateComplete
      counts.push(active.size)
      layers.push(getComputedStyle(meters[1]).willChange)
      // Pausing keeps the audio context running. Neither the console nor
      // linked source editors should keep polling the silent dry tap.
      strip.settings = strip.base = el.lab.settings
      strip.track = 'Brin'
      strip.playback = true
      strip.style.cssText = 'position:fixed;top:10px;left:8px;width:120px'
      let calls = 0
      strip.reader = () => { calls++; return [.5, .25] }
      document.body.append(strip)
      await wait(() => calls > 0)
      const meter = strip.shadowRoot.querySelector('stereo-meter')
      const rail = meter.shadowRoot.querySelector('[role=meter]')
      const trace = () => [active.size, rail.getAttribute('aria-valuetext')]
      const transport = [trace()]
      strip.paused = true
      await strip.updateComplete
      await meter.updateComplete
      transport.push(trace())
      const paused = calls
      strip.paused = false
      await wait(() => calls > paused)
      transport.push(trace())
      return { counts, peaks, layers, transport, retired: reads[0] === before[0] }
    } finally {
      strip.remove()
      for (const meter of meters) meter.remove()
      window.setInterval = start
      window.clearInterval = stop
    }
  })
  assert.deepEqual(result.counts, [1, 1, 0])
  assert.deepEqual(result.peaks, ['-6.0 dBFS', '-12.0 dBFS'])
  assert.deepEqual(result.layers, ['transform', 'auto', 'auto'])
  assert.deepEqual(result.transport, [[1, '-6.0 dBFS'], [0, 'Silent'], [1, '-6.0 dBFS']])
  assert.ok(result.retired)
}
