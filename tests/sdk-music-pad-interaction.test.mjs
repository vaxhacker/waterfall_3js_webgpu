import assert from 'node:assert/strict'
import { test } from 'node:test'
import { panel } from './midi/device-panel.mjs'

async function pads(t, preview = false) {
  const desk = await panel(t, 1, 'chain:legowelt')
  const { window, chain, rack, row } = desk
  const face = rack.querySelector('legowelt-drum')
  const flush = async () => {
    await chain.updateComplete
    await rack.updateComplete
    await face.updateComplete
  }
  await flush()
  const root = face.shadowRoot
  const pad = i => root.querySelector('[data-pad="' + i + '"]')
  const field = label => root.querySelector('[aria-label="' + label + '"]')
  const read = name => row().settings.read()[name]
  const set = async (node, value) => {
    node.value = String(value)
    node.dispatchEvent(new window.Event('input', { bubbles: true }))
    await flush()
  }
  const nav = async title => {
    const button = [...root.querySelectorAll('nav button')].find(b => b.textContent.startsWith(title))
    button.click()
    await flush()
  }
  const pointer = async (node, id, x = 20, type = 'pointerdown') => {
    node.setPointerCapture = () => {}
    node.hasPointerCapture = () => true
    node.getBoundingClientRect = () => ({ top: 0, height: 100, left: 0, width: 100 })
    node.dispatchEvent(Object.assign(new window.MouseEvent(type, {
      clientX: x, clientY: 5, button: 0, bubbles: true, cancelable: true, composed: true,
    }), { pointerType: 'touch', pointerId: id }))
    await flush()
  }
  const key = (node, key, options = {}, type = 'keydown') =>
    node.dispatchEvent(new window.KeyboardEvent(type, { key, cancelable: true, bubbles: true, ...options }))
  const events = []
  if (!preview) {
    face.input.down = (_, note, velocity, id) => events.push(['down', id, note, velocity])
    face.input.up = id => events.push(['up', id])
  }
  return { ...desk, root, flush, pad, field, read, set, nav, pointer, key, events }
}

test('tempo and restored Warp settings follow every layer of a held pad', async t => {
  const { window, row, root, pointer, pad, flush } = await pads(t, true)
  const blocks = []
  window.AudioContext = class extends window.EventTarget {
    bufferedInstruments = true
    currentTime = 0
    sampleRate = 48000
    resume = async () => {}
    close = async () => {}
    createBuffer(n, size, rate) {
      const data = Array.from({ length: n }, () => new Float32Array(size))
      return { duration: size / rate, getChannelData: i => data[i] }
    }
    createBufferSource() { return { connect() {}, disconnect() {}, start() { blocks.push(this) } } }
  }
  row().settings.write({
    note1: 36, 'p0.play': 2, 'p1.play': 2, 'p0.warp': 2, 'p1.warp': 2,
    'p0.warpBeats': 1, 'p1.warpBeats': 1,
  })
  await flush()
  await pointer(pad(0), 1)
  const face = root.host
  const voices = face.input.player.active.map(v => v.voice.reader)
  assert.equal(voices.length, 2)
  const tempo = face.face.tempo === 90 ? 120 : 90
  face.face = { ...face.face, tempo }
  await face.updateComplete
  blocks.shift().onended()
  assert.deepEqual(Array.from(voices, v => v.s.tempo), [tempo, tempo])
  face.face = { ...face.face, patch: { ...face.face.patch, 'p1.warpAnchor': 23 } }
  await face.updateComplete
  blocks.shift().onended()
  assert.equal(voices[1].s.patch.warpAnchor, 23)
  window.dispatchEvent(new window.Event('blur'))
})

test('two Warp markers retime a held pad locally and make one song edit on release', async t => {
  const { window, row, root, field, set, read, pointer, pad, nav, flush, project } = await pads(t, true)
  const blocks = []
  window.AudioContext = class extends window.EventTarget {
    bufferedInstruments = true
    currentTime = 0
    sampleRate = 48000
    resume = async () => {}
    close = async () => {}
    createBuffer(n, length, rate) {
      const data = Array.from({ length: n }, () => new Float32Array(length))
      return { duration: length / rate, getChannelData: i => data[i] }
    }
    createBufferSource() {
      return { connect() {}, disconnect() {}, start(at) { blocks.push({ at, source: this }) } }
    }
  }
  row().settings.write({ 'p0.play': 2, 'p0.warp': 2, 'p0.warpBeats': 1, 'p0.chop': 3, 'p0.pick': 1 })
  await flush()
  await nav('Warp')
  await pointer(pad(0), 1)
  const input = root.host.input
  const held = input.player.active[0].voice
  const voice = held.reader.voices[0]
  const time = voice.time
  const revision = project.sequence.version
  const path = () => root.querySelector('.wt-trace path:last-of-type').getAttribute('d')
  const first = path()
  const source = field('Source marker'), target = field('Output marker')
  await pointer(source, 2)
  await pointer(target, 3)
  for (const n of [40, 30, 20, 10, 5]) {
    await set(source, n)
    await set(target, 100 - n)
  }
  assert.notEqual(path(), first)
  assert.equal(project.sequence.version, revision)
  assert.equal(held.reader.s.patch.warpAnchor, 50)
  // A delayed end event arrives more than a display frame late.
  const block = blocks.shift()
  input.context.currentTime = block.at + block.source.buffer.duration + 0.02
  block.source.onended()
  assert.equal(blocks.at(-1).at, blocks.at(-2).at + blocks.at(-2).source.buffer.duration)
  assert.equal(held.reader.s.patch.warpAnchor, 5)
  assert.equal(held.reader.s.patch.warpTarget, 95)
  assert.equal(held.reader.voices[0], voice)
  assert.ok(voice.time > time)
  assert.equal(input.turns[0], 1)
  await pointer(source, 2, 20, 'pointerup')
  assert.equal(project.sequence.version, revision)
  await pointer(target, 3, 20, 'pointerup')
  assert.equal(project.sequence.version, revision + 1)
  assert.deepEqual([read('p0.warpAnchor'), read('p0.warpTarget'), read('p1.warpTarget')], [5, 95, 50])
  await pointer(pad(0), 1, 20, 'pointerup')
  window.dispatchEvent(new window.Event('blur'))
})

test('tapping the same pad during Warp uses the draft and keeps the original finger in charge', async t => {
  const { row, root, field, set, read, pointer, pad, nav, flush, project } = await pads(t)
  row().settings.write({ 'p0.warp': 2 })
  await flush()
  await nav('Warp')
  const marker = field('Source marker')
  const edits = project.sequence.version
  const heard = []
  root.host.input.down = face => heard.push(face.patch['p0.warpAnchor'])
  await pointer(marker, 2)
  await set(marker, 30)
  await pointer(pad(0), 3)
  await pointer(pad(0), 3, 20, 'pointerup')
  await set(marker, 10)
  await pointer(pad(0), 4)
  assert.deepEqual(heard, [30, 10])
  assert.equal(project.sequence.version, edits)
  await pointer(marker, 2, 20, 'pointerup')
  assert.equal(project.sequence.version, edits + 1)
  assert.equal(read('p0.warpAnchor'), 10)
})

test('a Warp drag reuses the pad bank and repeated hits update only the readout', async t => {
  const { row, root, field, set, pointer, pad, nav, flush } = await pads(t)
  row().settings.write({ 'p0.warp': 2, note1: 36, 'p1.level': 37, 'p2.level': 42 })
  await flush()
  await nav('Warp')
  const drum = root.host, marker = field('Source marker'), button = pad(0)
  const render = drum.render.bind(drum), bank = drum.pads.bind(drum)
  let panels = 0, banks = 0
  drum.render = () => { panels++; return render() }
  drum.pads = () => { banks++; return bank() }
  marker.focus()
  await pointer(marker, 1)
  await set(marker, 30)
  const before = panels
  const strikes = []
  drum.input.down = ({ patch }, note, velocity, key, light) => {
    strikes.push([note, patch['p0.warpAnchor'], patch['p1.level'], patch['p2.level']])
    light(0, 0)
  }
  for (let id = 2; id < 10; id++) {
    await pointer(button, id)
    await pointer(button, id, 20, 'pointerup')
  }
  assert.deepEqual(strikes, Array.from({ length: 8 }, () => [36, 30, 37, undefined]))
  assert.equal(panels, before)
  assert.match(root.querySelector('header output[data-live]').textContent, /NOTE 36.*VEL 121/)
  assert.equal(root.activeElement, marker)
  await set(marker, 15)
  await pointer(marker, 1, 20, 'pointerup')
  assert.equal(banks, 0)
  assert.equal(field('Source marker'), marker)
  row().settings.write({ note1: 47 })
  await flush()
  assert.equal(pad(1).dataset.note, '47')
  assert.equal(pad(0), button)
  await pointer(pad(1), 10)
  assert.equal(pad(1).getAttribute('aria-pressed'), 'true')
  assert.equal(field('Incoming note').value, '47')
})

test('a late light redraws a changed playing slice and leaves a repeated one alone', async t => {
  const { row, root, pad, nav, pointer, flush } = await pads(t)
  row().settings.write({ 'p0.chop': 3, 'p0.pick': 1 })
  await flush()
  await nav('Chop')
  const drum = root.host, render = drum.render.bind(drum)
  let panels = 0, light
  drum.render = () => { panels++; return render() }
  drum.input.down = (_, note, velocity, key, ready) => { light = ready }
  for (const id of [1, 2]) {
    await pointer(pad(0), id)
    assert.doesNotMatch(root.querySelector('header output').textContent, /SLICE/)
    light(0, 1)
    await flush()
    assert.match(root.querySelector('header output').textContent, /SLICE 2$/)
    assert.equal(root.querySelector('.slices [aria-pressed="true"]').textContent, '02')
    await pointer(pad(0), id, 20, 'pointerup')
  }
  assert.equal(panels, 1)
})

test('a new strike keeps the committed Warp across meter ticks before the host redraws', async t => {
  const { row, root, pad, pointer, field, set, nav, flush } = await pads(t)
  row().settings.write({ 'p0.warp': 2 })
  await flush()
  await nav('Warp')
  const drum = root.host
  let latest = drum.face.patch
  drum.face = { ...drum.face, readPatch: () => latest, change: values => { latest = { ...latest, ...values } } }
  await flush()
  const heard = [], timings = []
  drum.input.down = face => heard.push(face.patch['p0.warpAnchor'])
  drum.input.warp = (_, p) => timings.push(p.warpAnchor)
  const marker = field('Source marker')
  await pointer(marker, 2)
  await set(marker, 13)
  await pointer(marker, 2, 20, 'pointerup')
  drum.face = { ...drum.face, tick: 1 }
  await pointer(pad(0), 3)
  await pointer(pad(0), 3, 20, 'pointerup')
  drum.face = { ...drum.face, tick: 2 }
  await pointer(pad(0), 4)
  assert.deepEqual(heard, [13, 13])
  assert.deepEqual(timings, [13])
  assert.equal(+field('Source marker').value, 13)
})

test('Chop uses the pad amp controls, and an external marker change supersedes an unfinished drag', async t => {
  const { row, root, field, set, read, pointer, nav, flush } = await pads(t)
  row().settings.write({ 'p0.chop': 4, 'p0.warp': 1 })
  await flush()
  await nav('Chop')
  const amp = field('Slice amp envelope')
  assert.ok(amp.querySelector('.envelope'))
  for (const name of ['Attack', 'Decay', 'Sustain', 'Release']) {
    await set(amp.querySelector(`[aria-label="${name}"]`), 20)
    assert.equal(read(`p0.${name.toLowerCase()}`), 20)
  }
  assert.equal(read('p1.attack'), 1)
  await nav('Warp')
  const marker = field('Output marker')
  await pointer(marker, 4)
  await set(marker, 89)
  row().settings.write({ 'p0.warpTarget': 42 })
  await flush()
  // The same pointer is still down when another window recalls the patch.
  await set(marker, 94)
  await pointer(marker, 4, 20, 'pointercancel')
  assert.equal(read('p0.warpTarget'), 42)
  assert.equal(root.querySelector('[aria-label="Output marker"]').value, '42')
})

test('a second touch finishes the original note draft and cancels the old pad sliders', async t => {
  const { window, row, pad, field, set, read, pointer, nav, flush } = await pads(t)
  const level = field('Level')
  await pointer(level, 1)
  await set(level, 48)
  const original = read('p5.level')
  const note = field('Incoming note')
  note.focus()
  await set(note, 88)
  await pointer(pad(5), 2)
  assert.equal(read('note0'), 88)
  assert.equal(field('Incoming note').value, '41')
  assert.equal(level.isConnected, false)
  note.dispatchEvent(new window.Event('change'))
  await set(level, 17)
  assert.equal(read('note5'), 41)
  assert.equal(read('p0.level'), 48)
  assert.equal(read('p5.level'), original)
  row().settings.write({ 'p0.warp': 2, 'p5.warp': 2 })
  await flush()
  await nav('Warp')
  const marker = field('Source marker')
  await pointer(marker, 3)
  await set(marker, 37)
  await pointer(pad(0), 4)
  await set(marker, 90)
  assert.equal(read('p5.warpAnchor'), 37)
  assert.equal(read('p0.warpAnchor'), 50)
})

test('Chop exposes bounded keyboard adjustments and cancels a removed boundary drag', async t => {
  const { window, root, field, set, read, key, nav, flush, pointer } = await pads(t)
  await nav('Chop')
  await set(field('Slices'), 4)
  const scope = root.querySelector('.scope')
  assert.equal(scope.querySelectorAll('[role=slider]').length, 3)
  const boundary = field('Slice boundary 2')
  assert.equal(boundary.tabIndex, 0)
  assert.equal(boundary.getAttribute('aria-valuenow'), '50')
  for (const [code, expected, shiftKey = false] of [
    ['ArrowRight', 51], ['ArrowDown', 50.99, true], ['Home', 26], ['End', 74], ['ArrowUp', 74],
  ]) {
    assert.equal(key(boundary, code, { shiftKey }), false)
    await flush()
    assert.equal(read('p0.cut2'), expected)
    assert.equal(boundary.getAttribute('aria-valuenow'), String(expected))
  }
  const errors = []
  window.addEventListener('error', e => errors.push(e.message))
  await pointer(scope, 7, 82)
  assert.equal(read('p0.cut3'), 82)
  await set(field('Slices'), 2)
  await pointer(scope, 7, 80, 'pointermove')
  assert.deepEqual(errors, [])
  assert.equal(read('p0.cut3'), 0)
  assert.equal(scope.querySelectorAll('[role=slider]').length, 1)
  await pointer(scope, 8, 19)
  assert.equal(read('p0.cut1'), 19)
  await pointer(scope, 8, 19, 'pointercancel')
  await pointer(scope, 9, 45)
  assert.equal(read('p0.cut1'), 45)
})

test('a pad immediately auditions the pending incoming note and respects cancellation', async t => {
  const { field, set, pad, pointer, read, events, key } = await pads(t)
  const note = field('Incoming note')
  note.focus()
  await set(note, 88)
  await pointer(pad(0), 1)
  assert.equal(read('note0'), 88)
  assert.equal(events.at(-1)[2], 88)
  note.focus()
  await set(note, 67)
  key(note, 'Escape')
  assert.equal(note.value, '88')
  note.focus()
  await set(note, 150)
  await pointer(pad(0), 2)
  assert.equal(note.value, '88')
  assert.equal(events.at(-1)[2], 88)
})

test('the first pad strike uses the Warp length committed by that press', async t => {
  const { window, row, root, field, set, pad, pointer, read, nav, flush } = await pads(t)
  const strikes = []
  root.host.input.down = face => strikes.push(face.patch['p0.warpBeats'])
  row().settings.write({ 'p0.warp': 2, 'p0.warpBeats': 4 })
  await flush()
  await nav('Warp')
  for (const [label, expected] of [['Warp beats', 8], ['Source BPM', 4]]) {
    const input = field(label)
    input.focus()
    await set(input, label === 'Source BPM' ? input.valueAsNumber / 2 : expected)
    // jsdom doesn't synthesize the browser's change event on blur.
    input.addEventListener('blur', () => input.dispatchEvent(new window.Event('change')), { once: true })
    await pointer(pad(0), expected)
    assert.equal(read('p0.warpBeats'), expected, label)
    assert.equal(strikes.at(-1), expected, label)
    await pointer(pad(0), expected, 20, 'pointerup')
  }
})

test('Chop holds the audible neighbors of crossed markers and respects edits before redraw', async t => {
  const { row, field, read, nav, key, flush } = await pads(t)
  row().settings.write({ 'p0.chop': 4, 'p0.cut1': 49, 'p0.cut2': 26 })
  await flush()
  await nav('Chop')
  const marker = i => field(`Slice boundary ${i}`)
  assert.equal(marker(2).getAttribute('aria-valuenow'), '50')
  assert.equal(read('p0.cut2'), 26)
  key(marker(1), 'Home')
  await flush()
  assert.deepEqual([read('p0.cut1'), read('p0.cut2')], [1, 50])
  key(marker(2), 'Home')
  key(marker(1), 'End')
  await flush()
  assert.deepEqual([read('p0.cut1'), read('p0.cut2')], [1, 2])
})

test('a held pad outlives its preceding click and respects the transport shortcut', async t => {
  const { window, pad, key, events } = await pads(t)
  const button = pad(5)
  assert.equal(key(button, ' ', { shiftKey: true }), false)
  key(button, ' ', {}, 'keyup')
  const claimed = new window.KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
  claimed.preventDefault()
  button.dispatchEvent(claimed)
  assert.deepEqual(events, [])
  button.click()
  key(button, 'Enter')
  key(button, 'Enter', { repeat: true })
  await new Promise(resolve => setTimeout(resolve, 250))
  assert.deepEqual(events.map(e => e[0]), ['down', 'up', 'down'])
  assert.equal(events[0][1], events[1][1])
  assert.notEqual(events[0][1], events[2][1])
  key(button, 'Enter', {}, 'keyup')
  assert.deepEqual(events.at(-1), ['up', events[2][1]])
  key(button, ' ')
  key(button, ' ', {}, 'keyup')
  assert.deepEqual(events.slice(4).map(e => e[0]), ['down', 'up'])
})

test('Warp draws the selected slice and envelope curves and pitch repeat affect the display', async t => {
  const { row, root, field, set, nav, flush } = await pads(t)
  const envelope = () => root.querySelector('.envelope path').getAttribute('d')
  const attack = field('Attack')
  const pitch = [...root.querySelectorAll('.tools button')].find(b => b.textContent.trim() === 'Pitch')
  pitch.click()
  await flush()
  assert.equal(attack.isConnected, false)
  await set(attack, 1000)
  assert.equal(field('Attack').value, '0')
  const once = envelope()
  field('Repeat envelope').click()
  await flush()
  assert.notEqual(envelope(), once)
  await nav('Filter')
  await set(field('Curve'), -100)
  const early = envelope()
  await set(field('Curve'), 100)
  assert.notEqual(envelope(), early)
  row().settings.write({ 'p0.warp': 2, 'p0.chop': 2, 'p0.slice': 1 })
  await flush()
  await nav('Warp')
  const traces = () => [...root.querySelectorAll('.wt-trace path')].slice(0, 2).map(p => p.getAttribute('d'))
  const first = traces()
  assert.equal(first.length, 2)
  assert.ok(first.every(d => d && !d.includes('NaN')))
  row().settings.write({ 'p0.slice': 2 })
  await flush()
  assert.notDeepEqual(traces(), first)
})

test('pad lights follow final transposition and each layer’s velocity gate', async t => {
  const { api, project, transport, row, chain, root, nav, field, flush } = await pads(t)
  const score = project.sequence
  score.clock(120, 16)
  score.setStep(1, 1, { note: 36, velocity: 110, gate: 100 })
  api.addTo(project, 1, 'chain:pitch')
  api.devicesOn(project, 1).find(x => x.entry.key === 'chain:pitch').settings.write({ semitones: 1 })
  assert.equal(score.score(1).notes[0].note, 37)
  const velocity = score.score(1).notes[0].velocity
  row().settings.write({ note2: 37, 'p1.sensitivity': velocity, 'p2.sensitivity': velocity + 1, 'p0.pick': 1 })
  Object.defineProperty(transport, 'playing', { get: () => true })
  Object.defineProperty(transport, 'position', { get: () => 0.005 })
  chain.requestUpdate()
  await flush()
  const lit = () => [...root.querySelectorAll('[data-hit]')].map(el => el.dataset.pad).sort()
  assert.deepEqual(lit(), ['1'])
  row().settings.write({ 'p2.sensitivity': velocity })
  await flush()
  assert.deepEqual(lit(), ['1', '2'])
  await nav('Chop')
  assert.ok(field('Velocity gate'))
})

test('pad flashes seek within a long score without rescanning it or moving the buttons', async t => {
  const { root, pad } = await pads(t)
  const drum = root.host
  const button = pad(0)
  let time = 0
  let reads = 0
  const notes = Object.freeze(Array.from({ length: 4096 }, (_, i) => ({
    get at() { reads++; return 4095 - i },
    note: 36 + (i % 2), velocity: 105, length: 1,
  })))
  drum.face = { ...drum.face, notes, now: () => time }
  await drum.updateComplete
  const lit = () => [...root.querySelectorAll('[data-hit]')].map(node => Number(node.dataset.pad))
  const seek = async value => {
    time = value
    drum.face = { ...drum.face, tick: value }
    await 0
    return lit()
  }
  assert.deepEqual(lit(), [1])
  reads = 0
  assert.deepEqual(await seek(4095), [0])
  assert.deepEqual(await seek(0.65), [])
  assert.deepEqual(await seek(1), [0])
  assert.deepEqual(await seek(-1), [])
  assert.ok(reads < 64, 'a seek only reads a binary search path and nearby hits')
  assert.equal(pad(0), button)
  assert.equal(notes[0].at, 4095)
})
