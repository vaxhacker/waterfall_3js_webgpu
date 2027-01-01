// Slow counterpart to the catalog patch tests. Each input goes through Lit
// and the real Explorer binding, including the large per-pad banks.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'
import { period, random, rounds, seed } from './music-chaos.mjs'

// Studio parameters have a second shadow root. Listen on the same side of
// the strip's tune handler as the desk. Inserts translate their keys and
// stop propagation, whereas instrument rows send the setting to the host.
async function studioSlider({ window, api }, row, field) {
  await row.updateComplete
  const slider = row.shadowRoot.querySelector('flow-slider')
  if (!slider) return
  await slider.updateComplete
  const el = slider.shadowRoot.querySelector('input[type=range]')
  const [, min, max, step] = api.controls[row.field]
  const logarithmic = min > 0 && el.min === '0'
  const digits = String(step).split('.')[1]?.length ?? 0
  assert.equal(Number(el.max), logarithmic ? 1000 : max, row.field)
  assert.equal(Number(el.min), logarithmic ? 0 : min, row.field)
  assert.equal(Number(el.step), logarithmic ? 1 : step, row.field)
  return {
    key: field, min, max, step,
    set(value) {
      // Log sliders have a thousand physical notches, with the middle
      // notch at the geometric mean. Predict the value for the nearest one.
      const pos = logarithmic ? Math.round(1000 * Math.log(value / min) / Math.log(max / min)) : value
      el.value = String(pos)
      el.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
      return logarithmic ? Number((min * (max / min) ** (pos / 1000)).toFixed(digits)) : value
    },
  }
}

async function sliders(page, project, device, mount, include = () => true) {
  const { window, api } = page
  const rows = []
  const strip = device.entry.key.startsWith('strip:') && api.deviceKeys(device.bus)
  const names = new Map(Object.entries(strip || {}).map(([name, key]) => [key, name]))
  const list = []
  const id = device.entry.key.split(':')[1]
  const model = device.entry.key.startsWith('chain:') && api.deviceBank.get(id)
  const reserved = new Map((model?.dials ?? []).filter(d => d.reserved).map(d => [d.key, d.reserved]))
  for (const control of api.deviceControls(project, device)) {
    if (!include(control.key)) continue
    // A separate Lit root keeps the original handler alive for every
    // finger. No layout or redraw between the events in a burst.
    const host = window.document.createElement('div')
    api.render(control.view(), host)
    const row = host.querySelector('setting-row')
    if (row) {
      mount.append(host)
      rows.push(studioSlider(page, row, names.get(control.key) ?? control.key))
      continue
    }
    const el = host.querySelector('input[type=range]')
    if (!el) continue
    const { key } = control
    assert.ok(el.min && el.max && Number(el.step) > 0, `${device.entry.key}/${key} has no range`)
    list.push({
      key, min: Number(el.min), max: Number(el.max), step: Number(el.step),
      set(value) {
        el.value = String(value)
        el.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
        // Volume, pan and expression are owned by the strip. Selecting
        // their CC numbers must leave a modulation destination unassigned.
        return reserved.get(key)?.includes(value) ? Number(el.min) : value
      },
    })
  }
  return list.concat((await Promise.all(rows)).filter(Boolean))
}

// Each pad starts with a single slice. Render again with all the boundaries
// exposed and leave the slice counts alone for the whole burst.
async function sweepMarkers(page, project, device, mount, send) {
  const rng = random('slider/chain:legowelt/markers')
  const pads = Array.from({ length: 16 }, (_, i) => `p${i}.`)
  device.settings.write(Object.fromEntries(pads.flatMap(p => [[p + 'chop', 16], [p + 'pick', 0]])))
  const list = await sliders(page, project, device, mount, key => /\.(slice|cut\d+)$/.test(key))
  const fields = new Map(list.map(s => [s.key, s]))
  assert.equal(list.length, 16 * 16, 'expected 16 slice ranges and 240 markers')
  const expected = { ...device.settings.read() }
  for (const p of pads) {
    const slice = fields.get(p + 'slice')
    assert.ok(slice, p + 'slice')
    assert.deepEqual([slice.min, slice.max, slice.step], [1, 16, 1], slice.key)
    for (let i = 1; i < 16; i++) {
      const cut = fields.get(p + 'cut' + i)
      assert.ok(cut, p + 'cut' + i)
      assert.deepEqual([cut.min, cut.max, cut.step], [(i - 1) * 6.25 + 1, (i + 1) * 6.25 - 1, 0.01], cut.key)
    }
  }
  for (let pass = 0; pass < rounds + 2; pass++) {
    for (const p of pads) {
      const slice = fields.get(p + 'slice')
      expected[slice.key] = send(slice, pass === 0 ? 1 : pass === 1 ? 16 : 2 + Math.floor(rng() * 15), pass)
      // Move the leading edge first to reach both displayed limits. Random
      // moves must also fit between the latest positions of both neighbors.
      for (let j = 1; j < 16; j++) {
        const i = pass === 1 ? 16 - j : j
        const cut = fields.get(p + 'cut' + i)
        let value = pass === 0 ? cut.min : cut.max
        if (pass >= 2) {
          const lo = Math.max(cut.min, (expected[p + 'cut' + (i - 1)] ?? 0) + 1)
          const hi = Math.min(cut.max, (expected[p + 'cut' + (i + 1)] ?? 100) - 1)
          value = Number((lo + rng() * (hi - lo)).toFixed(2))
        }
        expected[cut.key] = send(cut, value, pass)
      }
    }
    const read = device.settings.read()
    for (const [field, value] of Object.entries(expected))
      assert.equal(read[field], value, `${field} marker pass ${pass}, expected ${value}, got ${read[field]}`)
  }
}

// A dead handler can hide behind its partner when both target the same value.
// Check each input before the next one, then run the main sweep unlinked.
function avenuePairs(device, list, send) {
  const pairs = list.filter(s => s.key.startsWith('L'))
  assert.ok(pairs.length >= 15, 'missing Avenue pairs')
  // In stereo, ratio and recovery would move together even with a broken Link.
  device.settings.write({ LimiterMode: 1 })
  for (const linked of [true, false]) {
    if (!linked) device.settings.write({
      InputLink: 0, ToneLink: 0, FilterLink: 0, LimiterLink: 0, outLink: 0,
    })
    for (const left of pairs) {
      const right = list.find(s => s.key === 'R' + left.key.slice(1))
      assert.ok(right, left.key)
      const { min, max, step } = left
      const read = () => {
        const patch = device.settings.read()
        return [patch[left.key], patch[right.key]]
      }
      const [start, other] = read()
      const first = start === min ? max : min
      const middle = Number((min + Math.round((max - min) / (2 * step)) * step).toFixed(4))
      const second = linked ? (first === min ? max : min) : middle
      const mode = linked ? 'linked' : 'independent'
      send(left, first, mode)
      assert.deepEqual(read(), [first, linked ? first : other], `${left.key} ${mode}`)
      send(right, second, mode)
      assert.deepEqual(read(), [linked ? second : first, second], `${right.key} ${mode}`)
    }
  }
}

// The same burst can narrow a sample and move both loop endpoints.
// Pick valid intervals and move the leading edge first, preserving the
// random order of unrelated fields. Pick and Link override manual edits.
function sampleOrder(list, expected, before) {
  const order = new Map()
  for (const [key, value] of expected) {
    const pair = /^(p\d+\.)?(start|loopStart)$/.exec(key)
    if (pair) {
      const loop = pair[2] === 'loopStart'
      const end = (pair[1] ?? '') + (loop ? 'loopEnd' : 'end')
      const gap = loop ? 2 : 1
      const start = Math.min(value, Number((expected.get(end) - gap).toFixed(2)))
      // Moving a linked start to its displayed zero preserves the saved
      // position. Always move it away from zero to start a new manual edit.
      expected.set(key, key === 'loopStart' && before.linkStart && !start ? 1 : start)
      order.set(start + gap > before[end] ? key : end, 1)
    }
    if (key.endsWith('.slice')) order.set(key, 1)
    if (key.endsWith('.pick') || key === 'linkStart') order.set(key, 2)
  }
  list.sort((a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0))
}

// RIFFLE cells are addresses in a packed pattern. Predict the saved words
// in input order, including channel links, and check the entire patch.
// Send the length and slot last so that every visible cell is exercised.
function patternBurst(api, key, device, list, expected, send, pass, project) {
  const patch = { ...device.settings.read() }
  const order = field => field === 'slot' ? 2 : field === 'steps' ? 1 : 0
  list.sort((a, b) => order(a.key) - order(b.key))
  for (const slider of list) {
    const field = slider.key
    const value = send(slider, expected.get(field), pass)
    const cell = /^(\w+)-step-(\d+)$/.exec(field)
    if (cell) {
      const edits = []
      edits[Number(cell[2]) - 1] = value
      Object.assign(patch, api.editLane(patch, cell[1], edits))
    } else if (field === 'slot') {
      const select = key === 'chain:riffle' ? api.switchSlot : api.selectPattern
      Object.assign(patch, select(patch, value))
    } else if (field === 'slot-level') {
      assert.equal(project.constellation.rifflelive.level, value)
    } else patch[field] = value
  }
  assert.deepEqual({ ...device.settings.read() }, patch, key + ' pass ' + pass)
}

async function storm(page, project, key, mount, coverage) {
  const { api, errors } = page
  const rng = random(`slider/${key}`)
  const n = project.addMidiTrack()
  const devices = () => api.trackDevices(project, n)
  const uid = devices().find(d => d.entry.key === key)?.uid ?? api.addDevice(project, n, key)
  const find = () => devices().find(d => d.uid === uid)
  const device = find()
  const circuit = key.startsWith('strip:EQ+:')
  assert.equal(device.entry.key, circuit ? 'strip:EQ+' : key)
  if (circuit) assert.equal(device.settings.read().model, key.slice('strip:EQ+:'.length), key)
  mount.addEventListener('tune', e => project.tune(e.detail))
  let list = await sliders(page, project, device, mount)
  function send(slider, target, pass) {
    const value = slider.set(target)
    coverage.fields.add(slider.key)
    coverage.events++
    if (errors.length) throw Error(`${key}/${slider.key} pass ${pass}: ${errors[0].message}`)
    return value
  }
  if (!list.length) return
  assert.equal(new Set(list.map(s => s.key)).size, list.length, `${key} repeated a range key`)
  if (key === 'strip:Avenue') avenuePairs(device, list, send)
  // A generator preset can omit controls such as the second Millrace
  // take. Check the actual sequence patch, including all non-preset values.
  const readPatch = () => key.startsWith('generator:')
    ? project.sequence.generator(api.laneOf(find())).patches[key.slice('generator:'.length)]
    : find().settings.read()
  const pattern = key === 'chain:riffle' || key === 'constellation:rifflelive'
  const initial = readPatch()
  for (let pass = 0; pass < rounds + 2; pass++) {
    if (pattern && pass) list = await sliders(page, project, find(), mount)
    const expected = new Map()
    for (const { key: field, min, max, step } of list) {
      const tick = Math.round(rng() * (max - min) / step)
      const value = pass === 0 ? min : pass === 1 ? max : Math.min(max, Number((min + tick * step).toFixed(9)))
      expected.set(field, key === 'px' && pass >= 2 && /^bar\d+$/.test(field) ? period(rng) : value)
    }
    if (key === 'chain:range') {
      // Collapse to a single key. Expand the leading edge before the other
      // thumb follows it, even when the first input has not redrawn yet.
      const target = expected.get('lowNote')
      expected.set('highNote', target)
      const first = target > find().settings.read().highNote ? 'highNote' : 'lowNote'
      list.sort((a, b) => Number(b.key === first) - Number(a.key === first))
    } else {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1))
        const swap = list[j]
        list[j] = list[i]
        list[i] = swap
      }
    }
    if (pattern) {
      patternBurst(api, key, find(), list, expected, send, pass, project)
      continue
    }
    if (key === 'chain:onewave' || key === 'chain:legowelt')
      sampleOrder(list, expected, find().settings.read())
    for (const slider of list)
      expected.set(slider.key, send(slider, expected.get(slider.key), pass))
    const read = readPatch()
    for (const [field, value] of expected) {
      const actual = field === 'slot-level' ? project.constellation[key.split(':')[1]].level : read[field]
      assert.equal(actual, value, `${key}/${field} pass ${pass}, expected ${value}, got ${actual}`)
    }
    for (const [field, value] of Object.entries(initial))
      if (!expected.has(field)) assert.deepEqual(read[field], value, `${key} changed ${field}`)
  }
  if (key === 'chain:legowelt') await sweepMarkers(page, project, find(), mount, send)
}

test(`Explorer accepts every range input before the next paint · seed ${seed}, rounds ${rounds}`, async t => {
  const page = musicDesk(t)
  const only = process.env.MUSIC_CHAOS_DEVICE
  const rows = page.api.catalog().filter(row => !only || row.key === only)
  if (only) assert.equal(rows.length, 1, `Unknown picker key ${only}`)
  const failures = []
  let inputs = 0, devices = 0, events = 0
  for (const { key } of rows) {
    const project = new page.api.MusicProject()
    const mount = page.window.document.createElement('div')
    const coverage = { fields: new Set(), events: 0 }
    page.window.document.body.append(mount)
    try {
      await storm(page, project, key, mount, coverage)
      assert.deepEqual(page.errors.map(e => e.message), [])
    } catch (error) {
      failures.push(`${key} · ${error.message}`)
      page.errors.length = 0
    } finally {
      if (coverage.fields.size) devices++
      inputs += coverage.fields.size
      events += coverage.events
      mount.remove()
      project.close()
    }
  }
  t.diagnostic(`${rows.length} entries, ${devices} with range inputs, ${inputs} distinct sliders, ${events} events`)
  assert.deepEqual(failures, [])
  if (only) assert.ok(inputs, `${only} has no native range inputs in Explorer`)
  else {
    // Custom generator faces also expose their authored dials in Explorer.
    assert.ok(rows.length >= 244 && devices >= rows.length - 1, 'missing devices with sliders')
    assert.ok(inputs >= 10731 + 240, 'missing Explorer sliders')
  }
})
