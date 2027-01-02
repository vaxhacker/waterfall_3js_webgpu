import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

function mounted(t) {
  const { api, desk, window, errors } = musicDesk(t)
  const { project: p, sequence: s } = desk
  const add = (place, key) => {
    const uid = api.addTo(p, place, key)
    const device = () => api.devicesOn(p, place).find(d => d.uid === uid)
    const fields = () => api.deviceControls(p, device())
    const field = name => {
      const entry = fields().find(c => c.key === name)
      assert.ok(entry, key + ' ' + name)
      return entry
    }
    return { uid, device, fields, field }
  }
  const mount = c => {
    const host = window.document.createElement('div')
    window.document.body.append(host)
    api.render(c.view(), host)
    return host
  }
  const settle = async () => {
    await new Promise(done => setTimeout(done))
    assert.deepEqual(
      errors.map(error => error.message),
      [],
    )
  }
  return { api, p, s, desk, add, mount, window, settle }
}

test('Explorer stores the authored WF-33 sound separately from a held program and restores one setting', async t => {
  const { p, s, add, desk, settle } = mounted(t)
  const wf = add(p.addMidiTrack(), 'wf33')
  p.tune({ audioWf33Sound: 2, audioWf33Bright: 37 })
  const file = desk.documents.save()
  s.hold([{ channel: 1, field: 'program', value: 1 }])
  const sound = wf.field('audioWf33Sound')
  assert.equal(sound.value, 2)
  assert.equal(sound.live(), 1)
  assert.equal(desk.documents.save(), file)
  const bright = wf.field('audioWf33Bright')
  assert.ok(bright.hint)
  bright.restore(75)
  assert.equal(wf.field('audioWf33Bright').value, 75)
  wf.field('audioWf33Bright').restore(bright.value)
  s.hold([])
  await settle()
  assert.equal(desk.documents.save(), file)
})

test('Explorer exposes custom generator dials, PX cells and MIDI effect defaults on their own tracks', async t => {
  const { p, s, add, settle } = mounted(t)
  const first = p.addMidiTrack()
  const second = p.addMidiTrack()
  const generator = add(first, 'generator:millrace')
  const pitch = add(first, 'chain:pitch')
  const px = add(second, 'px')
  const original = generator.field('density')
  original.restore(70)
  assert.equal(s.generator(first).patches.millrace.density, 70)
  assert.equal(s.generator(second).patches.millrace, undefined)
  generator.field('density').restore(original.value)
  assert.equal(generator.field('density').value, original.value)
  pitch.field('semitones').restore(-7)
  assert.equal(pitch.field('semitones').format(-7), '-7 st')
  assert.equal(pitch.field('semitones').initial, 0)
  s.setStep(second, 1, { durationOffset: 15 })
  const duration = px.field('durationOffset1')
  assert.equal(duration.initial, 0)
  duration.restore(duration.initial)
  assert.equal(px.field('durationOffset1').value, 0)
  for (const item of [generator, pitch, px]) {
    for (const c of item.fields()) {
      assert.notEqual(c.initial, undefined, c.key)
      assert.equal(typeof c.value, typeof c.initial, c.key)
      if (typeof c.initial === 'number') assert.ok(Number.isFinite(c.initial), c.key)
      assert.equal(typeof c.restore, 'function', c.key)
    }
  }
  await settle()
})

test('Explorer exact entry commits valid values, cancels drafts and ignores replaced devices', async t => {
  const { p, s, add, mount, window, settle } = mounted(t)
  const pitch = add(p.addMidiTrack(), 'chain:pitch')
  const old = pitch.field('semitones')
  const host = mount(old)
  const enter = (value, key) => {
    host.querySelector('output').click()
    const input = host.querySelector('input[type=number]')
    assert.ok(input && !input.hidden)
    input.value = String(value)
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }))
  }
  enter(12, 'Escape')
  assert.equal(s.chain(1).values.semitones, 0)
  enter(7, 'Enter')
  assert.equal(s.chain(1).values.semitones, 7)
  p.removeMidiTrack(1)
  const next = add(p.addMidiTrack(), 'chain:pitch')
  old.restore(9)
  assert.equal(next.field('semitones').value, 0)
  await settle()
})

test('Native EQ copies have private values and never advertise the first insert’s modulation sockets', async t => {
  const { p, add, mount, settle } = mounted(t)
  const first = add('Master', 'strip:EQ')
  const second = add('Master', 'strip:EQ')
  const main = first.field('audioEqTrim')
  const copy = second.field('audioEqTrim')
  assert.equal(main.studioKey, 'audioEqTrim')
  assert.equal(copy.studioKey, undefined)
  const host = mount(copy)
  await settle()
  const row = host.querySelector('setting-row')
  assert.ok(row.localDials)
  assert.equal(row.shadowRoot.querySelector('setting-marks'), null)
  copy.restore(6)
  assert.equal(second.field('audioEqTrim').value, 6)
  assert.equal(first.field('audioEqTrim').value, main.value)
  assert.equal(p.settings.audioEqTrim, main.value)
  second.field('audioEqTrim').restore(copy.value)
  assert.equal(second.field('audioEqTrim').value, copy.value)
})

test('Constellation output controls retain concurrent assignments, reject collisions and disconnect after recall', async t => {
  const { p, add, desk, settle } = mounted(t)
  const n = p.addMidiTrack()
  const sender = add(n, 'constellation:headwater')
  const other = add(n, 'constellation:cascade8')
  add('Master', 'constellation:bentreed')
  const target = 'bentreed/drive'
  const existing = other.field('output-1')
  const output = sender.field('output-1')
  sender.field('input-strip').restore('Drone')
  output.restore(target)
  existing.restore(target)
  assert.equal(p.constellation.headwater.source, 'Drone')
  assert.equal(p.constellation.headwater.destinations[0], target)
  assert.equal(p.constellation.cascade8.destinations[0], '')
  assert.match(output.format(target), /Drive/i)
  desk.documents.load(desk.documents.save())
  assert.equal(sender.field('output-1').value, target)
  sender.field('output-1').restore('')
  assert.equal(p.constellation.headwater.destinations[0], '')
  assert.equal(p.constellation.headwater.source, 'Drone')
  assert.ok(!desk.desktop.isOpen('midi'))
  await settle()
})

test('Explorer keeps packed generator memories out of the scalar editors', async t => {
  const { p, add, settle } = mounted(t)
  for (const [id, packed, exposed] of [
    ['lockstep', /^card\d+_/, 'edit'],
    ['forklight', /^slot\d+_/, 'wheel'],
    ['ricochet', /^(path|pos|vel)\d+_/, 'motion'],
  ]) {
    const unit = add(p.addMidiTrack(), 'generator:' + id)
    const fields = unit.fields()
    assert.ok(fields.some(c => c.key === exposed), id)
    assert.ok(!fields.some(c => packed.test(c.key)), id)
  }
  await settle()
})

test('RIFFLE edits only the addressed decoded cells and guards pattern changes', async t => {
  const { p, add, settle } = mounted(t)
  for (const [place, id] of [
    [p.addMidiTrack(), 'chain:riffle'],
    ['Master', 'constellation:rifflelive'],
  ]) {
    const unit = add(place, id)
    assert.equal(
      unit.fields().some(c => /^(left0|s1w0|bank1x0|rule0x0)$/.test(c.key)),
      false,
    )
    const first = unit.field('pitch-step-1')
    const second = unit.field('pitch-step-2')
    first.restore(5)
    second.restore(-3)
    assert.equal(unit.field('pitch-step-1').value, 5)
    assert.equal(unit.field('pitch-step-2').value, -3)
    unit.field('slot').restore(2)
    const other = unit.field('pitch-step-1').value
    first.restore(-6)
    assert.equal(unit.field('pitch-step-1').value, other)
    unit.field('slot').restore(1)
    assert.equal(unit.field('pitch-step-1').value, 5)
    assert.equal(unit.field('pitch-step-2').value, -3)
  }
  await settle()
})

test('Every control in a device has a name of its own', async t => {
  const { api, p, add, settle } = mounted(t)
  const n = p.addMidiTrack()
  const devices = ['generator:hexaflow', 'generator:sunbreak', 'chain:abyssal', 'chain:frostmill', 'constellation:mangrove']
    .map(key => [key, add(n, key)])
  devices.push(...['strip:EQ', 'strip:Avenue', 'strip:EQ+'].map(key => [key, add('Master', key)]))
  const names = (key, device) => {
    const labels = device.fields().map(c => c.label)
    assert.equal(labels.filter((label, i) => labels.indexOf(label) !== i).join(), '', key)
    return labels
  }
  for (const [key, device] of devices) names(key, device)
  const find = key => devices.find(row => row[0] === key)[1]
  const eq = names('strip:EQ', find('strip:EQ'))
  assert.ok(eq.includes('Bass gain') && eq.includes('Side · Bass gain'))
  assert.equal(find('generator:hexaflow').field('rate0').label, 'Division · 1')
  const avenue = find('strip:Avenue')
  assert.equal(avenue.field('LhpOn').label, 'L · SC high pass enabled')
  assert.equal(avenue.field('InputOn').label, 'Input power')
  const vintage = find('strip:EQ+')
  const models = api.catalog().flatMap(({ key }) => (key.startsWith('strip:EQ+:') ? [key.slice(10)] : []))
  assert.ok(models.length > 5)
  for (const model of models) {
    vintage.field('model').restore(model)
    assert.equal(vintage.field('model').value, model)
    names('EQ+ ' + model, vintage)
  }
  await settle()
})

test('Explorer recalls a complete EQ+ model while a copied rack module keeps its own rhythm', async t => {
  const { p, add, settle } = mounted(t)
  const eq = add('Master', 'strip:EQ+:classic')
  const model = eq.field('model')
  const before = model.snapshot()
  model.restore('tilt')
  assert.equal(eq.field('model').value, 'tilt')
  eq.field('model').restore(model.value, before)
  assert.deepEqual(eq.device().settings.read(), before)
  const original = add('Master', 'constellation:bentreed')
  const duplicate = add('Master', 'constellation:bentreed')
  duplicate.field('slot-rhythm').restore(2)
  assert.equal(duplicate.field('slot-rhythm').value, 2)
  assert.equal(original.field('slot-rhythm').value, 0)
  duplicate.field('slot-rhythm').restore(0)
  assert.equal(Object.hasOwn(p.copies[duplicate.uid], 'rhythm'), false)
  await settle()
})
