import assert from 'node:assert/strict'
import { checkSourceBindings } from './source-bindings.mjs'
import { checkLinkedPresetUndo } from './octopus-mixer.mjs'
import { checkEQLinks } from './eq-links.mjs'

// The send can change its picture during a drag. Its native range owns
// capture and keyboard focus for the whole gesture, including a reset.
export async function checkSendFaces(app) {
  const result = await app.evaluate(async () => {
    const dial = document.createElement('pad-dial')
    Object.assign(dial, { label: 'Send', unit: ' dB', min: -60, max: 6, initial: -6, step: .1, value: -6 })
    dial.addEventListener('dial-value', e => { dial.value = e.detail })
    document.body.append(dial)
    try {
      await dial.updateComplete
      const root = dial.shadowRoot
      const input = root.querySelector('input')
      const image = async () => {
        await dial.updateComplete
        const picture = root.querySelector('img')
        await picture.decode()
        return picture.src
      }
      const start = await image()
      input.value = '-9.2'
      input.dispatchEvent(new Event('input'))
      await dial.updateComplete
      const changed = root.querySelector('canvas')?.width
      const reading = input.getAttribute('aria-valuetext')
      dial.value = dial.min
      const off = await image()
      dial.warm = true
      const amber = await image()
      dial.warm = false
      input.dispatchEvent(new MouseEvent('dblclick'))
      const reset = await image()
      return { changed, reading, colors: off !== amber, positions: start !== off,
        restored: reset === start, same: input === root.querySelector('input'), value: input.value }
    } finally {
      dial.remove()
    }
  })
  assert.deepEqual(result, { changed: 144, reading: '-9.2 dB', colors: true, positions: true,
    restored: true, same: true, value: '-6' })
}

// Count real Lit commits on the same mounted faces. A routed value can
// stay fixed while the author changes the underlying knob.
export async function checkMixerRefresh(app) {
  await checkSendFaces(app)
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
      const message = () => hole.shadowRoot.querySelector('.input-state').textContent.trim()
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
      // A change outside the rack can retire an EQ edit even if its
      // moving arm is on a plateau and the audible EQ stays identical.
      const flat = { key: 'audioMixSynthMid', low: 0, high: 0, home: 0, at: 50, curve: 1 }
      await sample({ octopus: { source: 'skyYaw', targets: [flat] }, skyYaw: 0, audioMixSynthMid: 0 })
      const linkedSky = await sample({ skyYaw: 30 })
      const unrelatedSky = await sample({ skyRise: .17 })
      const liveOnly = await sample({}, { skyYaw: 45 })
      return { visual, other, pan, eq, volume, muted, solo, both, dry, underRoute, values, linked, folded,
        linkedSky, unrelatedSky, liveOnly,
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
  assert.deepEqual(changes.linkedSky, ['EQ', 'host'])
  assert.deepEqual(changes.unrelatedSky, [])
  assert.deepEqual(changes.liveOnly, [])
  assert.equal(changes.restored, 9)
  assert.ok(changes.fresh > 0 && changes.fresh !== 43)
  assert.deepEqual(changes.levels, [0, 43, changes.fresh])
  assert.ok(changes.mounted)
  await checkLinkedPresetUndo(app)
  await checkEQLinks(app)
  await checkRackOwnership(app)
  await checkScopeHandoff(app)
  await checkEQControls(app)
  await checkHeaderVisit(app)
  await checkSourceBindings(app)
  await checkIndependentSources(app)
  await checkStereoClock(app)
  await checkBankSelection(app)
}

async function checkEQControls(app) {
  const result = await app.evaluate(async el => {
    const eq = document.createElement('eq-studio')
    eq.style.display = 'none'
    eq.authored = { ...el.lab.settings, audioEqMode: 1, audioEqAType: 0, audioEqAOn: 1 }
    eq.settings = { ...eq.authored, audioEqMode: 2, audioEqAType: 3, audioEqAOn: 0 }
    const edits = []
    eq.addEventListener('tune', event => {
      edits.push(event.detail)
      eq.authored = { ...eq.authored, ...event.detail }
    })
    document.body.append(eq)
    try {
      await eq.updateComplete
      const find = label => eq.shadowRoot.querySelector('[aria-label="' + label + '"]')
      const mute = find('Mute band 1')
      const select = (label, value) => {
        const input = find(label)
        input.value = value
        input.dispatchEvent(new Event('change'))
      }
      const filter = eq.shadowRoot.querySelector('.shape filter-shape')
      const written = [find('EQ mode').value, String(filter.value), mute.checked]
      const point = eq.shadowRoot.querySelector('eq-plot').points[0]
      const playing = [point.type, point.active, eq.shadowRoot.querySelector('.legend span').textContent]
      mute.click()
      filter.dispatchEvent(new CustomEvent('shape-change', { detail: 1 }))
      select('EQ mode', '2')
      await eq.updateComplete
      find('Edit Right').click()
      await eq.updateComplete
      eq.settings = { ...eq.settings, audioEqMode: 0 }
      await eq.updateComplete
      return { written, playing, edits, lane: find('Edit curve').querySelector('[aria-pressed=true]').dataset.lane, solo: !!find('Solo curve') }
    } finally {
      eq.remove()
    }
  })
  assert.deepEqual(result, {
    written: ['1', '0', false], playing: ['notch', false, 'Left'],
    edits: [{ audioEqAOn: 0 }, { audioEqAType: 1 }, { audioEqMode: 2 }], lane: '1', solo: false,
  })
}

async function checkHeaderVisit(app) {
  const result = await app.evaluate(async el => {
    const mixer = document.createElement('sound-mixer')
    mixer.style.display = 'none'
    mixer.preview = true
    mixer.scene = {}
    mixer.base = mixer.settings = { ...el.lab.settings, audioMixSynthMute: 1 }
    mixer.addEventListener('tune', event => { mixer.base = mixer.settings = { ...mixer.base, ...event.detail } })
    document.body.append(mixer)
    try {
      await mixer.updateComplete
      const picker = mixer.shadowRoot.querySelector('header preset-picker')
      await picker.updateComplete
      const select = picker.shadowRoot.querySelector('select')
      const utility = 'Reset strips and returns'
      select.value = utility
      select.dispatchEvent(new Event('change'))
      await mixer.updateComplete
      await picker.updateComplete
      const applied = select.value === utility && mixer.base.audioMixSynthMute === 0
      // Matching strip levels in another scene don't mean this utility was used there.
      mixer.scene = {}
      await mixer.updateComplete
      await picker.updateComplete
      return [applied, select.value === utility]
    } finally {
      mixer.remove()
    }
  })
  assert.deepEqual(result, [true, false])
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
      sampleRate: 48000, monitor: solo => calls.push([name, solo?.band ?? (solo ? 'curve' : 'off')]),
      open: () => ({ read: () => false, close() {} }),
    })
    let current
    const rack = { insert: id => id === 'Synth' && current ? { scope: current } : undefined }
    const peer = document.createElement('eq-studio')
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
      // The same channel is open in another window. Switching ownership
      // clears the old checkbox without briefly restoring the full mix.
      peer.style.cssText = eq.style.cssText
      peer.track = eq.track
      peer.running = true
      peer.settings = peer.authored = eq.settings
      peer.addEventListener('get-rack-audio', event => event.detail(() => rack))
      document.body.append(peer)
      await peer.updateComplete
      const band = peer.shadowRoot.querySelector('[aria-label="Solo band 1"]')
      band.click()
      await Promise.all([peer.updateComplete, eq.updateComplete])
      const handedOff = !solo.checked && band.checked
      solo.click()
      await Promise.all([peer.updateComplete, eq.updateComplete])
      const reclaimed = solo.checked && !band.checked
      peer.remove()
      current = undefined
      await waitForScope()
      return { missing, ready, ignored, listening, handedOff, reclaimed, stopped: solo.disabled && !solo.checked, calls }
    } finally {
      peer.remove()
      eq.remove()
    }
  })
  assert.deepEqual(result, {
    missing: true, ready: true, ignored: true, listening: true, handedOff: true, reclaimed: true, stopped: true,
    calls: [['second', 'curve'], ['second', 0], ['second', 'curve'], ['second', 'off']],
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
      const glue = { state: 'active', input: .4, reduction: name === 'A' ? 3 : 7, match: 0 }
      return {
        insert: () => ({ scope, tape, glue }), readVoice() {}, meterLevels: () => [0, 0],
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
      eq.querySelector('.curve-actions .copy').click()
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
      // Opening A/B can carry a visit to a new physical slot. The rack
      // stays mounted with identical dials. Only the meter should redraw.
      const gauge = face('master-compressor').querySelector('glue-gauge')
      const measure = async deck => {
        view.deck = deck
        await view.updateComplete
        gauge.requestUpdate()
        await gauge.updateComplete
        const dial = gauge.shadowRoot.querySelector('needle-gauge')
        await dial.updateComplete
        return dial.shadowRoot.querySelector('[role=meter]').getAttribute('aria-valuenow')
      }
      const reductions = [await measure(b), await measure(a), await measure(b), gauge.isConnected]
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
        face('blkhole-device').querySelector('.input-state').textContent,
        face('reverb-device').querySelector('.feedback .signal').textContent,
        face('tape-studio').querySelector('tape-meters').status,
      ]
      await frame({ audioFxSynthTapeMix: 35 }, { audioTapeBMute: 1 })
      const muted = reasons()
      await frame({ audioMixSynthDry: 0 }, { audioTapeASolo: 1 })
      const solo = reasons()
      await frame({}, { audioTapeBSolo: 1 })
      return { copy: copy.audioFxSynthEqSideCGain, undo: undo.audioFxSynthEqSideCGain, canRedo, canUndo,
        step, retired, masked, restore, empty, muted, solo, reductions, firstBank, secondBank: observed(), reopened: reasons() }
    } finally {
      view.remove()
    }
  })
  assert.deepEqual([result.copy, result.undo, result.canRedo, result.canUndo, result.retired], [4, -2, true, true, true])
  assert.deepEqual(result.reductions, ['7.0', '3.0', '7.0', true])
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
// Level changes and local tuning edits must reach only their own instrument.
async function checkIndependentSources(app) {
  const changes = await app.evaluate(async el => {
    const hosts = document.createElement('div')
    hosts.style.display = 'none'
    const strips = ['Field', 'Drone', 'Drums', 'Apollo', 'Scripture', 'Brin', 'City', 'Infinity', 'Choir']
    const level = track => track === 'Drone' ? 'audioPad' : track === 'Drums' ? 'audioBeat' : `audio${track}`
    const data = { ...el.lab.settings, audioDrift: 28, audioDetune: 6, audioChoirDrift: 28, audioChoirDetune: 6, audioSwell: 0 }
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
      for (const patch of [{ audioDrift: 49, audioDetune: 19 }, { audioChoirDrift: 55, audioChoirDetune: 14 }, { audioSwell: 100 }]) {
        edits.length = 0
        const settings = { ...studios[0].settings, ...patch }
        for (const studio of studios) studio.settings = settings
        await new Promise(requestAnimationFrame)
        changed.push([...edits])
      }
      return changed
    } finally {
      hosts.remove()
    }
  })
  assert.deepEqual(changes, [
    ['Field'], ['Drone'], ['Drums'], ['Apollo'], ['Scripture'], ['Brin'], ['City'], ['Infinity'], ['Choir'],
    ['Drone'], ['Choir'], [],
  ])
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

async function checkBankSelection(app) {
  const result = await app.evaluate(async el => {
    const mixer = document.createElement('sound-mixer')
    mixer.style.display = 'none'
    mixer.preview = true
    mixer.base = mixer.settings = el.lab.settings
    mixer.side = 'A'
    const banks = { A: { index: 0 }, B: { index: 1 } }
    mixer.mix = { slot: side => banks[side] }
    const selected = []
    mixer.addEventListener('edit-mix-side', event => selected.push(event.detail))
    const media = window.matchMedia
    document.body.append(mixer)
    try {
      await mixer.updateComplete
      const [a, b] = mixer.shadowRoot.querySelectorAll('.banks button')
      const turns = []
      // Deliver even a cancelled animation's already queued finish event.
      mixer.shadowRoot.querySelector('.console').animate = () => {
        const turn = { cancel() { this.cancelled = true } }
        turns.push(turn)
        return turn
      }
      window.matchMedia = query => query === '(prefers-reduced-motion: reduce)' ? { matches: false } : media.call(window, query)
      a.click() // Explicitly pin the bank that is already following the picture.
      b.click()
      const first = turns.at(-1)
      a.click()
      first.onfinish()
      b.click()
      const replaced = turns.at(-1)
      banks.B = { index: 2 }
      replaced.onfinish()
      b.click()
      turns.at(-1).onfinish()
      return { selected, cancelled: first.cancelled, count: turns.length }
    } finally {
      window.matchMedia = media
      mixer.remove()
    }
  })
  assert.deepEqual(result, { selected: ['A', 'A', 'B'], cancelled: true, count: 4 })
}
