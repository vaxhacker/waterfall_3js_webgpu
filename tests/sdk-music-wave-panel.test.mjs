import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const consumer = process.env.WATERFALL_MUSIC_CONSUMER
const { outputFiles, metafile } = await build({
  absWorkingDir: consumer ?? process.cwd(),
  stdin: {
    resolveDir: consumer ?? resolve('examples/mixer'),
    contents: `export { OneWavePanel, registerOneWave, rackPanel } from '@waterfallmusic/sdk/elements'
      export { oneWave } from '@waterfallmusic/sdk/devices/one-wave'
      export { region, settingsFor } from '@waterfallmusic/sdk/devices/one-engine'
      export { waveTones, toneAudio, toneRate } from '@waterfallmusic/sdk/devices/one-tones'
      export { html, nothing, render } from 'lit'`,
  },
  alias: consumer ? {} : Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  platform: 'browser', format: 'iife', globalName: 'wave', bundle: true, write: false, metafile: true,
})

const tag = 'music-one-wave'
const code = new Script(outputFiles[0].text + '\nwave')

function fixture(t) {
  const dom = new JSDOM('<!doctype html><main></main><aside></aside>', { runScripts: 'outside-only' })
  const { window } = dom
  t.after(() => window.close())
  const { document, customElements } = window
  const listeners = []
  for (const host of [window, document]) {
    const add = host.addEventListener.bind(host)
    host.addEventListener = (name, ...args) => {
      if (/^(key|blur|pointer|input|change|wheel|resize|touch)/.test(name)) listeners.push(name)
      add(name, ...args)
    }
  }
  const api = code.runInContext(dom.getInternalVMContext())
  assert.equal(customElements.get(tag), undefined)
  api.registerOneWave()
  api.registerOneWave()
  assert.equal(customElements.get(tag), api.OneWavePanel)
  assert.equal(document.body.innerHTML, '<main></main><aside></aside>')
  assert.deepEqual(listeners, [])

  const mount = async (selector, patch, tempo) => {
    const host = document.querySelector(selector)
    const edits = []
    const change = values => {
      edits.push({ ...values })
      panel.patch = Object.freeze({ ...panel.patch, ...values })
    }
    api.render(api.oneWave.face({ html: api.html, patch, change, tempo }), host)
    const panel = host.querySelector(tag)
    await panel.updateComplete
    const root = panel.shadowRoot
    const find = selector => {
      const element = root.querySelector(selector)
      assert.ok(element, selector)
      return element
    }
    const set = async (label, value) => {
      const field = find(`[aria-label="${label}"]`)
      field.value = String(value)
      field.dispatchEvent(new window.Event(field.type === 'range' ? 'input' : 'change', { bubbles: true }))
      await panel.updateComplete
    }
    const click = async selector => {
      find(selector).click()
      await panel.updateComplete
    }
    return { panel, edits, root, find, set, click, dispose: () => api.render(api.nothing, host) }
  }
  return { api, mount, window, listeners }
}

// jsdom has neither layout nor pointer capture. Give the control a fixed width so
// one pixel moves a marker by 1% and emulate implicit touch capture on contact.
function touchControl(window, control, pointerId = 1) {
  let capture
  control.getBoundingClientRect = () => ({ left: 0, width: 100 })
  control.setPointerCapture = id => { capture = id }
  control.hasPointerCapture = id => capture === id
  return (type, x, target = control) => {
    if (type === 'pointerdown') capture = pointerId
    const event = new window.MouseEvent(type, { bubbles: true, composed: true, clientX: x, cancelable: true })
    Object.assign(event, { pointerType: 'touch', pointerId, isPrimary: true })
    target.dispatchEvent(event)
    if (type === 'pointerup') capture = undefined
    return event.defaultPrevented
  }
}

test('One Wave loads through its public subpath with explicit registration and isolated editors', async t => {
  for (const path of Object.keys(metafile.inputs)) {
    if (consumer && path !== '<stdin>') assert.ok(path.startsWith('node_modules/'), path)
    assert.doesNotMatch(path, /\/(desktop|workstation|project|sequence|transport|midi-input|one-(state|preview|programs))\.ts$/)
  }
  const { api, mount, window, listeners } = fixture(t)
  const original = Object.freeze({ ...api.oneWave.presets[0].patch, mode: 2, tone: 0, tune: 12 })
  const a = await mount('main', original)
  const b = await mount('aside', original)
  const waveform = view => view.find('[data-wave] path').getAttribute('d')
  assert.equal(waveform(a), waveform(b))
  assert.ok(waveform(a).length > 1000)
  assert.equal(a.root.querySelectorAll('#cycle svg > path').length, 32)
  assert.ok(!a.find('.focus-wave').getAttribute('d').includes('NaN'))
  assert.equal(a.find('[aria-label="Tone"]').options.length, api.waveTones.length)
  assert.equal(a.root.querySelector('audio, input[type=file], [aria-label*="program" i]'), null)
  assert.equal(window.document.querySelector('button'), null)
  assert.deepEqual(a.edits, [])
  const high = api.waveTones.findIndex(tone => tone.root !== original.root)
  assert.ok(high > 0)
  await a.set('Tone', high)
  assert.deepEqual(a.edits, [{ tone: high, root: api.waveTones[high].root, tune: 0 }])
  assert.notEqual(waveform(a), waveform(b))
  await a.set('Volume', 0)
  assert.equal(a.panel.patch.level, 0)
  assert.equal(b.panel.patch, original)
  assert.equal(original.tune, 12)
  await a.click('.perspective')
  assert.equal(a.find('#cycle').getAttribute('aria-orientation'), 'horizontal')
  assert.equal(b.find('#cycle').getAttribute('aria-orientation'), 'vertical')
  a.find('#cycle').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'End' }))
  await a.panel.updateComplete
  assert.equal(a.panel.patch.position, 100)
  assert.equal(a.find('#cycle').getAttribute('aria-valuenow'), '32')
  const old = a.find('[data-mode="0"]')
  const count = a.edits.length
  a.dispose()
  old.click()
  assert.equal(a.edits.length, count)
  assert.deepEqual(b.edits, [])
  await b.click('[data-mode="0"]')
  assert.deepEqual(b.edits, [{ mode: 0 }])
  b.dispose()
  assert.deepEqual(listeners, [])
})

test('Warp, sample loop, envelopes and modulation edit only numeric voice parameters', async t => {
  const { api, mount } = fixture(t)
  const view = await mount('main', { ...api.oneWave.presets[0].patch, mode: 0, warp: 0 })
  const { root, find, panel, click, set } = view
  await click('[data-mode="1"]')
  await set('Start', 12.5)
  await set('Loop start', 16)
  assert.equal(panel.patch.start, 12.5)
  assert.equal(panel.patch.loopStart, 16)
  assert.equal(find('[data-handle="loopStart"]').style.left, '26.5%')
  await set('Warp mode', 2)
  await set('Warp beats', 3.2)
  assert.equal(panel.patch.warpBeats, 3.1875)
  await click('[aria-label="Double beats"]')
  assert.equal(panel.patch.warpBeats, 6.375)
  await set('Source marker', 25)
  await set('Output marker', 75)
  // The marker line runs from the source at 25% to the output at 75% of a 384-wide trace.
  assert.equal(find('.wt-trace path:last-of-type').getAttribute('d'), 'M96 17L288 63')
  await click('[aria-label="Reset markers"]')
  assert.deepEqual(view.edits.at(-1), { warpAnchor: 50, warpTarget: 50 })
  await set('Warp mode', 3)
  assert.equal(root.querySelector('.wt-grains'), null)
  assert.equal(find('[aria-label="Warp beats"]').valueAsNumber, 6.375)
  assert.equal(root.querySelectorAll('[data-env]').length, 4)
  await set('Pitch attack', 25)
  await click('[aria-label="Pitch loop"]')
  assert.equal(panel.patch.pitchAttack, 25)
  assert.equal(panel.patch.pitchLoop, 1)
  await click('[data-section="mod"]')
  assert.equal(root.querySelectorAll('[data-route]').length, 6)
  await set('Route 1 source', 2)
  await set('Route 1 depth', -50)
  assert.equal(panel.patch.route1Source, 2)
  assert.equal(panel.patch.route1Depth, -50)
  assert.equal(root.querySelector('[aria-label*="tempo" i], [aria-label*="BPM" i], [aria-label*="audition" i]'), null)
  for (const patch of view.edits) for (const [key, value] of Object.entries(patch)) {
    assert.ok(api.oneWave.dials.some(dial => dial.key === key), key)
    assert.ok(Number.isFinite(value), key)
  }
  view.dispose()
})

test('One Wave previews two Warp drags, then saves once unless a recall wins', async t => {
  const { api, mount, window } = fixture(t)
  const view = await mount('main', { ...api.oneWave.presets[1].patch, mode: 0, warp: 2 }, 120)
  const { panel, find, set, edits } = view
  const source = touchControl(window, find('[aria-label="Source marker"]'), 3)
  const output = touchControl(window, find('[aria-label="Output marker"]'), 4)
  const path = () => find('.wt-trace path:last-of-type').getAttribute('d')
  const first = path()
  source('pointerdown', 50)
  output('pointerdown', 50)
  for (const value of [40, 25, 10]) {
    await set('Source marker', value)
    await set('Output marker', 100 - value)
  }
  assert.notEqual(path(), first)
  assert.deepEqual(edits, [])
  source('pointerup', 10)
  assert.deepEqual(edits, [])
  output('pointerup', 90)
  await panel.updateComplete
  assert.deepEqual(edits, [{ warpAnchor: 10, warpTarget: 90 }])
  source('pointerdown', 10)
  await set('Source marker', 20)
  panel.patch = { ...panel.patch, warpAnchor: 60 }
  await panel.updateComplete
  await set('Source marker', 35)
  source('pointerup', 35)
  await panel.updateComplete
  assert.equal(edits.length, 1)
  assert.equal(find('[aria-label="Source marker"]').valueAsNumber, 60)
  await set('Source marker', 61)
  assert.equal(panel.patch.warpAnchor, 61)
  view.dispose()
})

test('a Warp style recall just before lift wins before the panel redraws', async t => {
  const { api, mount, window } = fixture(t)
  const view = await mount('main', { ...api.oneWave.presets[1].patch, mode: 0, warp: 2, warpStyle: 0, warpAnchor: 50, warpTarget: 50 }, 120)
  const { panel, find, set } = view
  let latest = panel.patch
  panel.readPatch = () => latest
  panel.change = (values, expected) => {
    if (expected && Object.entries(expected).some(([key, value]) => latest[key] !== value)) return
    latest = { ...latest, ...values }
  }
  const source = touchControl(window, find('[aria-label="Source marker"]'), 3)
  source('pointerdown', 50)
  await set('Source marker', 10)
  latest = { ...latest, warpStyle: 4 }
  source('pointerup', 10)
  await panel.updateComplete
  assert.equal(latest.warpAnchor, 50)
  assert.equal(latest.warpStyle, 4)
  view.dispose()
})

test('a second Warp gesture sees the accepted edit and reset beats a held marker', async t => {
  const { api, mount, window } = fixture(t)
  const view = await mount('main', { ...api.oneWave.presets[1].patch, mode: 0, warp: 2, warpAnchor: 50, warpTarget: 50 }, 120)
  const { panel, find, set, click } = view
  let latest = panel.patch
  const originals = []
  panel.readPatch = () => latest
  panel.change = (edit, expected) => {
    if (expected) originals.push(expected.warpAnchor)
    latest = { ...latest, ...edit }
  }
  const source = touchControl(window, find('[aria-label="Source marker"]'), 3)
  for (const value of [13, 32]) {
    source('pointerdown', 50)
    await set('Source marker', value)
    source('pointerup', value)
    await panel.updateComplete
    assert.equal(find('[aria-label="Source marker"]').valueAsNumber, value)
  }
  assert.deepEqual(originals, [50, 13])
  panel.patch = latest = { ...latest, warpAnchor: 50 }
  await panel.updateComplete
  source('pointerdown', 50)
  await set('Source marker', 10)
  await click('[aria-label="Reset markers"]')
  await set('Source marker', 22)
  source('pointerup', 22)
  await panel.updateComplete
  assert.equal(latest.warpAnchor, 50)
  assert.equal(find('[aria-label="Source marker"]').valueAsNumber, 50)
  view.dispose()
})

test('One Wave accumulates fine wheel motion only on the same dial and scale', async t => {
  const { api, mount, window } = fixture(t)
  const { panel, find, set, dispose } = await mount('main', {
    ...api.oneWave.presets[1].patch, cutoff: 2100, res: 0.71, fmFixed: 0, fmRatio: 2, fmHz: 440,
  })
  const wheel = async (name, deltaY) => {
    const input = find(`[aria-label="${name}"]`)
    input.focus()
    input.dispatchEvent(new window.WheelEvent('wheel', { deltaY, cancelable: true }))
    await panel.updateComplete
  }
  await wheel('Cutoff', -100)
  assert.equal(panel.patch.cutoff, 2490)
  await wheel('Resonance', -100)
  assert.equal(panel.patch.res, 0.86)
  await wheel('Cutoff', -1)
  await wheel('Cutoff', -1)
  assert.equal(panel.patch.cutoff, 2490)
  await wheel('Cutoff', -1)
  assert.equal(panel.patch.cutoff, 2500)
  // A partial step in Hz must never carry over to Ratio.
  await set('FM tuning', 1)
  await wheel('Frequency', -1)
  assert.equal(panel.patch.fmHz, 441)
  await set('FM tuning', 0)
  await wheel('Ratio', -1)
  assert.equal(panel.patch.fmRatio, 2)
  dispose()
})

test('Changing FM tuning retires a held dial and allows a new finger to tune the replacement', async t => {
  const { api, mount, window } = fixture(t)
  const { panel, find, set, edits, dispose } = await mount('main', {
    ...api.oneWave.presets[0].patch, fmFixed: 0, fmRatio: 2, fmHz: 440,
  })
  const original = find('[aria-label="Ratio"]')
  const ratio = touchControl(window, original)
  ratio('pointerdown', 30)
  await set('FM tuning', 1)
  ratio('pointermove', 31)
  await panel.updateComplete
  assert.deepEqual(edits, [{ fmFixed: 1 }])
  assert.equal(original.valueAsNumber, 2)
  const hz = touchControl(window, find('[aria-label="Frequency"]'), 2)
  hz('pointerdown', 30)
  hz('pointermove', 31)
  await panel.updateComplete
  const first = panel.patch.fmHz
  assert.ok(first > 440)
  hz('pointermove', 32)
  await panel.updateComplete
  assert.ok(panel.patch.fmHz > first)
  assert.equal(panel.patch.fmRatio, 2)
  await set('FM tuning', 0)
  hz('pointermove', 33)
  await panel.updateComplete
  assert.equal(panel.patch.fmRatio, 2)
  dispose()
})

test('Changing playback mode retires the held Loop or Wavetable marker', async t => {
  const { api, mount, window } = fixture(t)
  const { panel, find, click, edits, dispose } = await mount('main', {
    ...api.oneWave.presets[0].patch, mode: 1, start: 0, end: 100, linkStart: 1, position: 25,
  })
  const loop = touchControl(window, find('[data-wave]'))
  loop('pointerdown', 0, find('[data-handle="loopStart"]'))
  await click('[data-mode="0"]')
  loop('pointermove', 10)
  loop('pointerup', 15)
  await panel.updateComplete
  assert.deepEqual(edits, [{ mode: 0 }])
  await click('[data-mode="2"]')
  const table = touchControl(window, find('[data-wave]'))
  table('pointerdown', 25, find('[data-handle="position"]'))
  await click('[data-mode="1"]')
  table('pointerup', 30)
  await panel.updateComplete
  assert.deepEqual(edits, [{ mode: 0 }, { mode: 2 }, { mode: 1 }])
  dispose()
})

test('Link start anchors the loop at the trim until its marker actually moves', async t => {
  const { api, mount, window } = fixture(t)
  const { panel, find, set, click, edits, dispose } = await mount('main', {
    ...api.oneWave.presets[0].patch, mode: 1, start: 0, end: 100, reverse: 0,
    loopStart: 98, loopEnd: 100, linkStart: 0,
  })
  await click('[data-setting="linkStart"]')
  const linked = find('[data-handle="loopStart"]')
  assert.equal(linked.style.left, '0%')
  assert.equal(find('[aria-label="Loop end"]').min, '2')
  await set('Loop end', 5)
  assert.deepEqual(edits.at(-1), { loopEnd: 5, loopStart: 3 })
  await click('[data-setting="reverse"]')
  assert.equal(linked.style.left, '100%')
  const touch = touchControl(window, find('[data-wave]'))
  const before = edits.length
  touch('pointerdown', 100, linked)
  touch('pointerup', 100)
  await panel.updateComplete
  assert.equal(edits.length, before)
  assert.equal(panel.patch.linkStart, 1)
  touch('pointerdown', 100, linked)
  touch('pointermove', 97)
  await panel.updateComplete
  touch('pointerup', 97)
  assert.deepEqual(edits.slice(before), [{ loopStart: 3, linkStart: 0 }])
  assert.equal(find('[aria-label="Loop end"]').min, '5')
  assert.equal(find('[aria-label="Loop start"]').valueAsNumber, 3)
  dispose()
})

test('Expanding an old crossed trim or loop keeps its displayed start', async t => {
  const { api, mount } = fixture(t)
  const { panel, find, set, dispose } = await mount('main', {
    ...api.oneWave.presets[0].patch, mode: 1, start: 80, end: 20, loopStart: 90, loopEnd: 12, linkStart: 0,
  })
  assert.equal(find('[aria-label="Start"]').valueAsNumber, 19)
  assert.equal(find('[aria-label="Loop start"]').valueAsNumber, 10)
  await set('End', 100)
  await set('Loop end', 100)
  assert.equal(panel.patch.start, 19)
  assert.equal(panel.patch.loopStart, 10)
  dispose()
})

test('Zoomed touch swipes can scroll the waveform without moving a trim handle', async t => {
  const { api, mount, window } = fixture(t)
  const { panel, find, set, edits, dispose } = await mount('main', {
    ...api.oneWave.presets[0].patch, mode: 0, start: 0, end: 100,
  })
  await set('Time zoom', 3)
  const plot = find('[data-wave][data-zoomed]')
  assert.equal(plot.style.width, '800%')
  assert.equal(find('.ow-viewport').tabIndex, 0)
  const touch = touchControl(window, plot)
  assert.equal(touch('pointerdown', 0, find('[data-handle="start"]')), true)
  touch('pointermove', 5)
  await panel.updateComplete
  touch('pointerup', 5)
  assert.equal(touch('pointerdown', 10), false)
  assert.equal(touch('pointermove', 2), false)
  touch('pointerup', 2)
  await panel.updateComplete
  assert.deepEqual(edits, [{ start: 5 }])
  dispose()
})

test('Stretch buttons commit the same tenth of a percent the panel displays', async t => {
  const { api, mount } = fixture(t)
  const { panel, find, click, set, edits, dispose } = await mount('main', {
    ...api.oneWave.presets[1].patch, mode: 0, warp: 4,
  })
  await set('Stretch', 100.1)
  await click('[aria-label="Halve stretch"]')
  assert.deepEqual(edits.at(-1), { warpRatio: 50.1 })
  assert.equal(find('[data-field="warpRatio"] b').textContent, '50.1%')
  assert.equal(panel.patch.warpRatio, 50.1)
  await set('Stretch', 30)
  await click('[aria-label="Halve stretch"]')
  assert.equal(panel.patch.warpRatio, 25)
  await set('Stretch', 750)
  await click('[aria-label="Double stretch"]')
  assert.equal(panel.patch.warpRatio, 800)
  dispose()
})

test('the panel preserves the stored bend range without offering an ineffective dial', async t => {
  const { api, mount } = fixture(t)
  const patch = { ...api.oneWave.presets[1].patch, mode: 0, bendRange: 48 }
  const { root, panel, set, dispose } = await mount('main', patch)
  assert.equal(root.querySelector('[aria-label="Bend range"]'), null)
  await set('Transpose', 2)
  assert.equal(panel.patch.bendRange, 48)
  dispose()
})

test('One Wave fits the trim to the host clock without saving or changing tempo', async t => {
  const { api, mount } = fixture(t)
  // Half of a four-second tone at 120 BPM.
  const patch = { ...api.oneWave.presets[1].patch, start: 25, end: 75, warp: 0 }
  const { panel, click, find, set, root, edits, dispose } = await mount('main', patch, 120)
  const status = () => find('.wt-status').textContent
  const fit = '[aria-label="Fit to tempo"]'
  await click(fit)
  assert.deepEqual(edits, [{ warp: 2, warpBeats: 4 }])
  assert.match(status(), /Out 2\.00 s/)
  await set('Source BPM', 60)
  assert.deepEqual(edits.at(-1), { warpBeats: 2 })
  assert.equal(panel.tempo, 120)
  await set('Warp mode', 3)
  assert.match(status(), /Shift \+12\.0 st/)
  const count = edits.length
  panel.tempo = 60
  await panel.updateComplete
  assert.equal(edits.length, count)
  assert.match(status(), /Nominal 2\.00 s/)
  assert.match(status(), /Shift 0\.0 st/)
  await click(fit)
  assert.deepEqual(edits.at(-1), { warp: 3, warpBeats: 2 })
  panel.tempo = 0
  await panel.updateComplete
  assert.equal(root.querySelector(fit), null)
  assert.match(status(), /Nominal 2 beats/)
  dispose()
})

test('Source BPM measures snapped samples without moving the trim handles', async t => {
  const { api, mount } = fixture(t)
  for (const reverse of [0, 1]) {
    const patch = { ...api.oneWave.presets[1].patch, start: 12.3, end: 13.3, reverse, snap: 1, warp: 3, warpBeats: 0.25 }
    const audio = api.toneAudio(patch.tone)[0]
    const [a, b] = api.region(audio, api.settingsFor(patch))
    assert.notEqual(b - a, audio.length / 100, 'Snap moved a boundary')
    const { panel, find, edits, dispose } = await mount('main', patch, 120)
    const bpm = Number(find('[aria-label="Source BPM"]').value)
    assert.ok(Math.abs(bpm - 15 * api.toneRate / (b - a)) < .006, String(bpm))
    assert.deepEqual([panel.patch.start, panel.patch.end], [12.3, 13.3])
    assert.equal(edits.length, 0)
    dispose()
  }
})

test('One Wave moves the three cursors without rendering its controls again', async t => {
  const { api, window } = fixture(t)
  const host = window.document.querySelector('main')
  const score = { tempo: 120, channel: 1, length: 4, notes: [], controls: [] }
  const patch = { ...api.oneWave.presets[0].patch, mode: 0, warp: 2, warpAnchor: 25, warpTarget: 50 }
  const edits = []
  const show = (tick, values = {}) => api.render(api.rackPanel(
    api.oneWave, score, { ...patch, ...values }, changes => edits.push([tick, { ...changes }]), { tick },
  ), host)
  show(-1)
  const panel = host.querySelector(tag)
  await panel.updateComplete
  const section = panel.shadowRoot.querySelector('.instrument')
  const wave = () => section.querySelector('.ow-head')
  const warp = () => section.querySelector('.wt-head')
  let renders = 0
  const render = panel.render.bind(panel)
  panel.render = () => { renders++; return render() }
  for (let tick = 0; tick < 120; tick++) {
    show(tick)
    panel.playhead = { waveform: tick % 100, source: 25 }
    await panel.updateComplete
    assert.equal(wave().style.getPropertyValue('--ow-head'), tick % 100 + '%')
    assert.equal(warp().style.getPropertyValue('--wt-source'), '25%')
    assert.equal(warp().style.getPropertyValue('--wt-output'), '50%')
  }
  assert.equal(section.style.getPropertyValue('--ow-head'), '')
  assert.equal(section.style.getPropertyValue('--wt-source'), '')
  assert.equal(section.style.getPropertyValue('--wt-output'), '')
  assert.equal(renders, 0)
  const volume = section.querySelector('[aria-label="Volume"]')
  volume.value = '0'
  volume.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.deepEqual(edits, [[119, { level: 0 }]])
  show(120, { warpTarget: 70 })
  panel.playhead = { waveform: 20, source: 25 }
  await panel.updateComplete
  assert.equal(warp().style.getPropertyValue('--wt-output'), '70%')
  assert.equal(renders, 1)
  panel.playhead = undefined
  await panel.updateComplete
  assert.equal(section.hasAttribute('data-playing'), false)
  assert.equal(wave().style.getPropertyValue('--ow-head'), '')
  assert.equal(warp().style.getPropertyValue('--wt-source'), '')
  assert.equal(warp().style.getPropertyValue('--wt-output'), '')
  assert.equal(renders, 1)

  // The waveform is keyed by mode. Redraw the new nodes at the current
  // position without waiting for the next clock tick.
  const old = wave()
  panel.playhead = { waveform: 13, source: 25 }
  show(121, { mode: 2 })
  await panel.updateComplete
  assert.notEqual(wave(), old)
  assert.equal(warp(), null)
  assert.equal(wave().style.getPropertyValue('--ow-head'), '13%')
  show(122, { mode: 0, warpTarget: 60 })
  await panel.updateComplete
  assert.equal(wave().style.getPropertyValue('--ow-head'), '13%')
  assert.equal(warp().style.getPropertyValue('--wt-output'), '60%')
})

test('One Wave follows the latest sounding note in the rendered pass, including reverse and warp', async t => {
  const { api, window } = fixture(t)
  const host = window.document.querySelector('main')
  const player = new window.EventTarget()
  const patch = { ...api.oneWave.presets[0].patch, mode: 0, reverse: 1, start: 10, end: 20, warp: 4,
    warpRatio: 100, warpAnchor: 25, warpTarget: 50, gate: 1, release: 5 }
  const note = { at: 0, note: 48, velocity: 110, length: 3 }
  const score = { tempo: 120, channel: 1, length: 4, notes: [note, { ...note, at: 0.8, length: 0.4 }], controls: [] }
  const render = (owner, notes = score.notes) => api.oneWave.render(patch, {
    ...score, player: owner, notes, scheduled: true, root: 440, rate: 24000, sources: [],
    left: new Float32Array(12000), right: new Float32Array(12000),
  })
  const show = async (tick, changes) => {
    api.render(api.oneWave.face({
      ...score, patch, player, html: api.html, change: () => assert.fail('playback edited the patch'),
      audition: { events: player, root: 440 }, now: () => tick, ...changes,
    }), host)
    const panel = host.querySelector(tag)
    await panel.updateComplete
    const section = panel.shadowRoot.querySelector('.instrument')
    assert.ok(section.querySelector('.ow-wave .ow-head') && section.querySelector('.wt-trace .wt-head'))
    if (!section.hasAttribute('data-playing')) return
    const wave = section.querySelector('.ow-head').style
    const warp = section.querySelector('.wt-head').style
    return [wave.getPropertyValue('--ow-head'), warp.getPropertyValue('--wt-source'), warp.getPropertyValue('--wt-output')].map(parseFloat)
  }
  const near = (values, expected) => {
    for (const [i, v] of expected.entries()) assert.ok(Math.abs(values[i] - v) < 0.01, values)
  }
  assert.equal(await show(0), undefined)
  render(player)
  // The rack and the rendered score can build the same hit in different orders.
  const reordered = { velocity: 110, length: 3, at: 0, note: 48 }
  near(await show(0, { notes: [reordered] }), [20, 0, 0])
  render(player, [{ ...note, curves: { bend: [0, 0], pressure: [10, 10] } }])
  const copy = { ...reordered, curves: { pressure: [10, 10], bend: [0, 0] } }
  near(await show(0, { notes: [copy] }), [20, 0, 0])
  copy.curves.bend[1] = 2
  assert.equal(await show(0, { notes: [copy] }), undefined)
  copy.curves.bend[1] = 0
  near(await show(0, { notes: [copy] }), [20, 0, 0])
  assert.equal(await show(0, { notes: [{ ...copy, releaseVelocity: 0 }] }), undefined)
  render(player)
  near(await show(0.8), [20, 0, 0]) // A second strike starts 100 ms into the first.
  near(await show(1.6), [17.5, 25, 50]) // Its release is over, revealing the first strike again.
  render(new window.EventTarget(), [])
  near(await show(5.6, { length: 8 }), [17.5, 25, 50]) // A short channel tiles.
  near(await show(0), [20, 0, 0]) // Seek back.
  assert.equal(await show(-1), undefined)
  assert.equal(await show(0, { channel: 2 }), undefined)
  assert.equal(await show(0, { audition: undefined }), undefined)
  assert.equal(await show(0, { notes: [{ ...note, note: 72 }] }), undefined)
  assert.equal(await show(0, { patch: { ...patch, reverse: 0 } }), undefined)
  assert.equal(await show(3.2), undefined)
  render(player, [])
  assert.equal(await show(0), undefined)
  api.render(api.nothing, host)
})

test('the panel rejects foreign or unavailable tone identifiers without changing the patch', async t => {
  const { mount } = fixture(t)
  const { panel, root, edits, dispose } = await mount('main', { tone: -1 })
  for (const patch of [{ tone: -1 }, { tone: 0.5 }, { tone: 0, assetHi: 1, assetLo: 2 }]) {
    panel.patch = Object.freeze(patch)
    await panel.updateComplete
    assert.ok(root.querySelector('[role="alert"]'))
    assert.equal(root.querySelector('[data-wave]'), null)
  }
  panel.patch = { tone: 0, mode: 0 }
  await panel.updateComplete
  assert.ok(root.querySelector('[data-wave]'))
  assert.deepEqual(edits, [])
  dispose()
})
