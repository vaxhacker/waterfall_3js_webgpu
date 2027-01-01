import assert from 'node:assert/strict'
import {
  MusicHistory, MusicDocuments, MusicProject, MusicTransport, addDevice, addStripDevice, addable, avenueKernel, canMoveTo, createInsert,
  catalog, deviceNames, devicesOn, stripDevices, trackDevices,
  programSource, programsFor, undoOf,
  test,
} from './midi/programs.mjs'

const key = 'strip:Avenue'
const names = ['Default', 'Flat transfer', 'Cobalt lacquer', 'Open windows', 'Night pressing', 'Felt hammer', 'Paper cone', 'Ribbon pair',
  'Warm desk', 'Kick print', 'Vocal edge', 'Low ceiling', 'Pink riot', 'Broken radio', 'Concrete teeth', 'Last fuse',
  'Oil slick', 'Dead air', 'Stolen twice']
function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const docs = new MusicDocuments(project, transport)
  const row = place => devicesOn(project, place).find(d => d.entry.key === key)
  return { project, docs, row }
}

test('Avenue is one effect in the picker, fixed after the movable rack on every strip', t => {
  const { project, row } = desk(t)
  const found = catalog().filter(d => d.title === 'Waterfall Avenue')
  assert.deepEqual(found.map(d => [d.key, d.kind]), [[key, 'effect']])
  assert.equal(deviceNames.get('avenue').at, key)
  assert.ok(found[0].tags.includes('mastering'))
  const one = project.addMidiTrack()
  const uid = addDevice(project, one, key)
  const bus = project.audioTo(one)
  const two = project.addMidiTrack()
  project.routeAudio(two, bus)
  assert.equal(row(two).uid, uid)
  assert.deepEqual(row(one).shared, [two])
  assert.equal(trackDevices(project, one).at(-1).uid, uid)
  for (const place of [one, bus, 'TapeA', 'TapeB', 'Master']) {
    assert.ok(addable(place).includes(found[0]))
    if (place !== one && place !== bus) addStripDevice(project, place, key)
    assert.deepEqual(programsFor(place, key).map(p => p.name), names)
    if (place === one) continue
    const extra = addStripDevice(project, place, key)
    const another = stripDevices(project, place).find(d => d.uid === extra)
    assert.equal(typeof another.moveTo, 'function')
    assert.deepEqual(another.settings.read(), stripDevices(project, place).at(-1).settings.read())
    another.settings.write({ bend: 25 })
    assert.equal(another.settings.read().bend, 25)
    assert.equal(stripDevices(project, place).at(-1).settings.read().bend, 0)
    another.setBypassed(true)
    assert.equal(stripDevices(project, place).at(-1).bypassed, false)
    another.remove()
    for (const id of ['Gate', 'Drive']) addStripDevice(project, place, 'strip:' + id)
    const chain = () => stripDevices(project, place)
    const fixed = chain().at(-1)
    assert.equal(fixed.entry.key, key)
    assert.equal(fixed.index, undefined)
    assert.equal(fixed.moveTo, undefined)
    assert.equal(canMoveTo(fixed, 0), false)
    const drive = chain().at(-2)
    assert.equal(canMoveTo(drive, chain().length - 1), false)
    assert.throws(() => drive.moveTo(chain().length - 1), RangeError)
    drive.moveTo(0)
    assert.equal(chain()[0].uid, drive.uid)
    assert.equal(chain().at(-1).uid, fixed.uid)
    assert.ok(!project.settings.effectChains[place].includes('Avenue'))
  }
})

test('Undo puts Avenue back on its return, and a new return never gets the old one', t => {
  const { project, row, docs } = desk(t)
  project.addReturn()
  project.addReturn()
  for (const id of project.returns.toReversed()) {
    const bus = project.returnChannel(id)
    addStripDevice(project, bus, key)
    const before = docs.save()
    undoOf(t, docs, () => row(bus).remove())()
    assert.ok(docs.save() === before, id + ' lost Avenue')
    project.removeReturn(id)
    assert.equal(project.settings.avenue?.[bus], undefined)
    project.addReturn()
    assert.equal(row(bus), undefined)
  }
})

test('Factory and User programs belong to a single Avenue insert and never change power or clock', t => {
  const { project, row, docs } = desk(t)
  const one = project.addMidiTrack()
  addDevice(project, one, key)
  addStripDevice(project, 'Master', key)
  const source = programSource(row(one))
  assert.deepEqual(source.list().filter(p => p.bank === 'Factory').map(p => p.name), names)
  const other = row('Master').settings.read()
  const tempo = project.sequence.tempo
  row(one).setBypassed(true)
  for (const name of names) {
    source.load('factory:' + name)
    assert.deepEqual(source.current(), { id: 'factory:' + name, edited: false })
    assert.equal(row(one).bypassed, true)
    assert.ok(!('power' in row(one).settings.read()))
  }
  row(one).settings.write({ Ltrim: -7, audioTempo: 45, power: 1 })
  assert.equal(row(one).bypassed, true)
  assert.equal(project.sequence.tempo, tempo)
  assert.deepEqual(row('Master').settings.read(), other)
  const mine = source.save('Left')
  programSource(row('Master')).load(mine.id)
  assert.equal(row('Master').settings.read().Ltrim, -7)
  assert.equal(row('Master').bypassed, false)
  const before = docs.save()
  assert.throws(() => row(one).settings.write({ Ltrim: 99 }), RangeError)
  assert.equal(docs.save(), before)
  row('Master').settings.write({ Rtrim: -4 })
  const undo = undoOf(t, docs, () => row(one).remove())
  assert.equal(row(one), undefined)
  undo()
  assert.equal(row(one).settings.read().Ltrim, -7)
  assert.equal(row(one).bypassed, true)
  assert.equal(row('Master').settings.read().Rtrim, -4)
  row(one).remove()
  addDevice(project, one, key)
  assert.equal(row(one).settings.read().Ltrim, 0, 'a replacement owns its sound')
})

test('New desks wake the neutral stages while legacy songs keep their switches and a clean circuit', t => {
  const { project, docs, row } = desk(t)
  addStripDevice(project, 'Master', key)
  const master = () => row('Master').settings.read()
  const initial = master()
  assert.deepEqual([initial.InputOn, initial.ToneOn, initial.FilterOn, initial.LimiterOn, initial.bend], [1, 1, 1, 0, 0])
  const source = programSource(row('Master'))
  source.load('factory:Last fuse')
  const bent = docs.save()
  assert.equal(master().bend, 96)
  source.load('factory:Default')
  assert.deepEqual(master(), initial)
  docs.load(bent)
  assert.equal(master().bend, 96)
  source.load('factory:Stolen twice')
  const wild = docs.save()
  source.load('factory:Default')
  docs.load(wild)
  assert.deepEqual([master().bend, master().acid, master().turbo], [86, 93, 1])
  const legacy = JSON.parse(bent)
  const { patch } = legacy.settings.avenue.Master
  delete patch.bend
  delete patch.acid
  delete patch.turbo
  patch.ToneOn = 0
  docs.load(JSON.stringify(legacy))
  assert.equal(master().bend, 0)
  assert.equal(master().ToneOn, 0)
  assert.deepEqual(JSON.parse(docs.save()).settings.avenue.Master.patch, { ...patch, bend: 0, acid: 0, turbo: 0 })
})

test('A song with missing or unknown Avenue fields is refused', t => {
  const { project, docs } = desk(t)
  addStripDevice(project, 'Master', key)
  const opened = desk(t)
  const file = docs.save()
  opened.docs.load(file)
  for (const change of [
    track => { delete track.patch.rounded },
    track => { track.other = 1 },
    track => { track.patch.turbo = 2 },
    track => { track.patch.acid = null },
    track => { track.patch.acid = 101 },
    track => { delete track.patch.bend; track.patch.other = 0 },
    ...[null, -1, 0.5, 101, '0'].map(value => track => { track.patch.bend = value }),
  ]) {
    const broken = JSON.parse(file)
    change(broken.settings.avenue.Master)
    assert.throws(() => opened.docs.load(JSON.stringify(broken)))
  }
})

test('Avenue cannot be parked on a missing strip when a song opens', t => {
  const { project, docs, row } = desk(t)
  const bus = project.addAudioTrack()
  addStripDevice(project, bus, key)
  row(bus).settings.write({ Lfader: -24 })
  const file = JSON.parse(docs.save())
  file.trackLayout.audio = []
  const broken = JSON.stringify(file)
  const opened = desk(t)
  const before = opened.docs.save()
  assert.throws(() => opened.docs.inspect(broken), /Avenue belongs to a missing strip/)
  assert.throws(() => opened.docs.load(broken), /Avenue belongs to a missing strip/)
  assert.equal(opened.docs.save(), before)
})

test('Avenue survives save, reopen and track undo, and its offline frame drives the Studio kernel', t => {
  const { project, docs, row } = desk(t)
  const bus = project.addAudioTrack()
  assert.equal(JSON.parse(docs.save()).settings.avenue, undefined)
  for (const place of [bus, 'TapeA', 'TapeB', 'Master']) addStripDevice(project, place, key)
  row(bus).settings.write({ InputOn: 1, Lpole: 1, swap: 1 })
  row('TapeB').setBypassed(true)
  programSource(row('TapeA')).load('factory:Cobalt lacquer')
  const file = docs.save()
  const opened = desk(t)
  opened.docs.load(file)
  assert.equal(opened.docs.save(), file)
  assert.equal(opened.row('TapeB').bypassed, true)
  assert.equal(opened.row('TapeA').settings.read().ToneOn, 1)
  const offline = opened.project.frame(0, true, true)
  assert.deepEqual(offline.avenue, opened.project.frame(0, false, true).avenue)
  const unit = avenueKernel(48000, offline.avenue[bus].patch)
  const l = new Float32Array(128).fill(.125), r = new Float32Array(128).fill(.25)
  const outL = new Float32Array(128), outR = new Float32Array(128)
  unit.process(0, l, r, outL, outR)
  assert.deepEqual(outL, r)
  assert.deepEqual(outR, l.map(x => -x))
  row('Master').settings.write({ monitor: 4 })
  const history = new MusicHistory(docs)
  t.after(() => history.close())
  project.removeAudioTrack(bus)
  assert.equal(project.settings.avenue[bus], undefined, 'no effect parked on a vacant track')
  assert.ok(history.undo())
  assert.equal(row(bus).settings.read().Lpole, 1)
  assert.equal(row('Master').settings.read().monitor, 4)
  for (const place of [bus, 'TapeA', 'TapeB', 'Master']) row(place).remove()
  assert.equal(JSON.parse(docs.save()).settings.avenue, undefined)
})

function workletNode(t) {
  const ctx = { currentTime: 0, sampleRate: 48000, state: 'running', audioWorklet: { addModule: async () => {} } }
  const param = () => {
    const set = v => (p.value = v)
    const p = { value: 0, setValueAtTime: set, setTargetAtTime: set, linearRampToValueAtTime: set, cancelScheduledValues() {} }
    return p
  }
  class Node {
    context = ctx
    to = new Set()
    port = { postMessage() {}, close() {} }
    connect(other) { this.to.add(other); return other }
    disconnect(other) { if (other) this.to.delete(other); else this.to.clear() }
  }
  ctx.createGain = () => Object.assign(new Node(), { gain: param() })
  ctx.createDelay = () => Object.assign(new Node(), { delayTime: param() })
  const old = globalThis.AudioWorkletNode
  globalThis.AudioWorkletNode = Node
  t.after(() => { globalThis.AudioWorkletNode = old })
  return Node
}

for (const letter of ['C', 'D']) test('Avenue alone opens return ' + letter, async t => {
  const { project, row } = desk(t)
  const Node = workletNode(t)
  project.addReturn()
  project.addReturn()
  const id = project.returnChannel(letter)
  addStripDevice(project, id, key)
  row(id).settings.write({ InputOn: 1, Ltrim: -6 })
  const insert = createInsert(id, new Node(), new Node())
  t.after(() => insert.close())
  for (let i = 0; i < 2; i++) {
    insert.update(project.frame(0, true, true), 0, true, false)
    if (!i) assert.equal(insert.processing, false, 'waiting for the worklet adds no dry copy')
    await insert.ready
    assert.equal(insert.avenue.processing, true)
  }
  assert.equal(insert.processing, true, 'the mixer can open the return level')
  row(id).setBypassed(true)
  insert.update(project.frame(0, true, true), 0, true, false)
  assert.equal(insert.processing, false, 'bypass closes the return again')
})

// With the echo/room bypassed and no movable effects, a return has to open
// its direct send for Avenue only once the worklet can process the sound.
test('Avenue can be the only effect on a return without leaking a bypassed send', async t => {
  const { project, row } = desk(t)
  const Node = workletNode(t)
  const send = new Node()
  const insert = createInsert('TapeB', new Node(), new Node(), undefined, send)
  t.after(() => insert.close())
  const update = (frame, parallel = true) => insert.update({ ...frame, effectChains: { TapeB: [] } }, 0, true, parallel)
  const direct = () => [...send.to][0].gain.value
  addStripDevice(project, 'TapeB', key)
  row('TapeB').settings.write({ InputOn: 1, Ltrim: -6 })
  update(project.frame(0, true, true))
  assert.equal(direct(), 0)
  await insert.ready
  assert.ok(insert.avenue.processing)
  assert.equal(direct(), 1)
  update(project.frame(0), false)
  assert.equal(direct(), 0, 'a wet return never gets a second copy')
  update(project.settings)
  assert.equal(direct(), 0, 'an ordinary WaterfallSim frame keeps its existing wiring')
  update(project.frame(0))
  assert.equal(direct(), 1)
  row('TapeB').setBypassed(true)
  update(project.frame(0))
  assert.equal(direct(), 0)
})

test('the picker and the fixed device show the Avenue console inside one titlebar', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, preview, row, rack, chain, project } = await panel(t, 'TapeB', key)
  assert.ok(rack.shadowRoot.querySelector('program-bar'))
  // No handle to drag it by: its place is fixed.
  assert.equal(rack.shadowRoot.querySelector('.grip'), null)
  for (const host of [preview, rack]) {
    const face = host.querySelector('music-avenue')
    await face.updateComplete
    const root = face.shadowRoot
    assert.equal(root.querySelector('input[type=file],program-bar,[aria-label="Avenue strip"],[aria-label="Avenue program"]'), null)
    for (const name of ['Input', 'Tone', 'Filter', 'Limiter', 'Output'])
      assert.ok(root.querySelector('[aria-label="' + name + ' module"]'), name)
    const plate = root.querySelector('.bend-rail .maker')
    assert.ok(plate.querySelector('svg[aria-hidden=true]'))
    assert.equal(plate.querySelector('strong').textContent, 'WATERFALL HEAVY AUDIO INDUSTRIES')
    assert.equal(plate.querySelector('small').textContent, 'A subsidiary of Waterfall Co.')
    if (host === preview) continue
    const input = root.querySelector('[aria-label="L Input value"]')
    input.value = '5'
    input.dispatchEvent(new window.Event('change'))
    await chain.updateComplete
    await face.updateComplete
    assert.equal(row().settings.read().Rtrim, 5, 'linked controls')
    row().settings.write({ Ltrim: 0 })
    project.addAudioTrack()
    await chain.updateComplete
    await face.updateComplete
    assert.equal(input.value, '0', 'the panel follows its device')
  }
})

test('Every Avenue rotary control, both sidechain banks and both output faders reach their own setting', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, rack, chain, row } = await panel(t, 'Master', key)
  const face = rack.querySelector('music-avenue')
  const ready = async () => {
    await chain.updateComplete
    await face.updateComplete
  }
  await ready()
  const root = face.shadowRoot
  const click = async label => {
    const button = root.querySelector('button[aria-label="' + label + '"]')
    assert.ok(button, label)
    button.click()
    await ready()
  }
  const read = () => row().settings.read()
  const before = read()
  await click('Turbo')
  assert.equal(root.querySelector('.turbo').getAttribute('aria-pressed'), 'true')
  assert.deepEqual({ ...read() }, { ...before, turbo: 1 })
  await click('Turbo')
  const turbo = root.querySelector('.turbo')
  turbo.click()
  turbo.click()
  await ready()
  assert.deepEqual({ ...read() }, { ...before })
  await click('Rounded Tone')
  assert.deepEqual({ ...read() }, { ...before, rounded: 1 })
  await click('Rounded Tone')
  assert.deepEqual({ ...read() }, { ...before })
  const seen = new Set()
  const check = async (name, selector) => {
    const element = root.querySelector(selector)
    assert.ok(element, name)
    const start = read()
    const field = element.closest('.knob')?.querySelector('select, input') ?? element
    const options = field.tagName === 'SELECT'
    const max = options ? field.options.length - 1 : Number(field.max)
    const min = options ? 0 : Number(field.min)
    const send = async value => {
      field.value = String(value)
      field.dispatchEvent(new window.Event(field.type === 'range' ? 'input' : 'change'))
      await ready()
      const actual = read()
      assert.equal(actual[name], value, name)
      assert.deepEqual({ ...actual }, { ...start, [name]: value }, name + ' moved another control')
      if (field !== element) assert.equal(Number(element.getAttribute('aria-valuenow')), value, name)
    }
    await send(max)
    await send(min)
    await send(start[name])
    seen.add(name)
  }
  row().settings.write({ InputLink: 0, ToneLink: 0, LimiterLink: 0, FilterLink: 0, outLink: 0, LimiterMode: 1 })
  await ready()
  const knob = (name, label) => check(name, '[role="slider"][aria-label="' + label + '"]')
  for (const [name, label] of Object.entries({ balance: 'Balance', phase: 'Phase', style: 'Type', spread: 'Spreader', bend: 'Bend', acid: 'Acid' }))
    await knob(name, label)
  for (const side of ['L', 'R']) {
    for (const stage of ['Input', 'Tone', 'Limiter', 'Filter']) await click(stage + ' ' + side)
    const one = (name, label) => knob(side + name, side + ' ' + label)
    const controls = { trim: 'Input', tape: 'Tape EQ', recovery: 'Recovery', make: 'Make up', ratio: 'Ratio',
      mix: 'Mix', lowPass: 'Low pass', highPass: 'High pass', presence: 'Presence', lift: 'Presence gain' }
    for (const [name, label] of Object.entries(controls)) await one(name, label)
    for (let i = 0; i < 4; i++) {
      for (const [name, label] of [['hz', 'frequency'], ['gain', 'gain'], ['shape', 'shape']])
        await one(name + i, 'Band ' + (i + 1) + ' ' + label)
    }
    await click('Sidechain')
    for (const [name, label] of Object.entries({ hp: 'high pass', lp: 'low pass', bell: 'centre', boost: 'gain' }))
      await one(name, 'SC ' + label)
    await click('Sidechain')
    await check(side + 'fader', 'input[aria-label="' + side + ' output"]')
  }
  assert.equal(seen.size, 60)
  // A typed value may round to the existing step. The number, knob and
  // underlying control must agree even when that edit has no effect.
  const type = async (label, key, text, expected) => {
    const field = root.querySelector(`input[aria-label="${label} value"]`)
    field.value = text
    field.dispatchEvent(new window.Event('change'))
    await ready()
    assert.equal(read()[key], expected)
    assert.equal(field.valueAsNumber, expected)
    assert.equal(Number(field.closest('.knob').querySelector('.rotor').getAttribute('aria-valuenow')), expected)
  }
  await type('R Band 1 gain', 'Rgain0', '0.02', 0)
  await type('R Input', 'Rtrim', '0.18', 0.2)
  await type('R Input', 'Rtrim', '0.19', 0.2)
  await type('R Input', 'Rtrim', '', 0.2)
  row().settings.write({ LimiterMode: 0, Lratio: 50, Rratio: 85 })
  await ready()
  await type('R Ratio', 'Lratio', '50.1', 50)
  row().settings.write({ ToneMode: 2, Lsolo0: 1, Rsolo2: 1, Llisten: 1, Rlisten: 1, Rgain2: 4 })
  await ready()
  const clear = root.querySelector('button.auditions')
  assert.match(clear.textContent, /Solo Mid 1/)
  assert.match(clear.textContent, /Solo Side 3/)
  assert.match(clear.textContent, /SC Listen L/)
  assert.match(clear.textContent, /SC Listen R/)
  const previous = read()
  const rounded = root.querySelector('button[aria-label="Rounded Tone"]')
  clear.click()
  // Neither click waits for the clear or the preceding button press to paint.
  rounded.click()
  assert.deepEqual({ ...read() }, { ...previous, rounded: 1, Lsolo0: 0, Rsolo2: 0, Llisten: 0, Rlisten: 0 })
  rounded.click()
  await ready()
  assert.deepEqual({ ...read() }, { ...previous, Lsolo0: 0, Rsolo2: 0, Llisten: 0, Rlisten: 0 })
  assert.equal(root.querySelector('button.auditions'), null)
  face.levels = Float32Array.from({ length: 12 }, (_, i) => i === 10 ? 4 : 0.5)
  await face.updateComplete
  assert.equal(root.querySelector('.peak .over').textContent, '+12.0')
  const left = root.querySelector('[role="meter"][aria-label="L output peak"]')
  assert.equal(left.getAttribute('aria-valuenow'), '6')
  assert.equal(left.getAttribute('aria-valuetext'), '+12.0 dBFS')
  assert.equal(root.querySelector('[aria-label="R output peak"] span').textContent, '-6.0')
  const peak = name => Number(root.querySelector('[aria-label="' + name + ' peak"]').getAttribute('aria-valuenow'))
  assert.equal(peak('OUT'), 6)
  assert.ok(Math.abs(peak('IN') + 6.02) < .01)
  // The port keeps the buffer and just changes its values each tick.
  const values = face.levels
  values[1] = 1
  face.levels = values
  await face.updateComplete
  assert.equal(peak('IN'), 0)
  values[10] = Infinity
  face.levels = values
  await face.updateComplete
  assert.equal(left.getAttribute('aria-valuetext'), 'No signal')
  assert.equal(left.querySelector('span').textContent, '—')
  assert.equal(root.querySelector('.peak .over'), null)
  face.levels = undefined
  await face.updateComplete
  assert.equal(peak('OUT'), -60)
})
