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

async function sliders(page, project, device, mount) {
  const { window, api } = page
  const rows = []
  mount.addEventListener('tune', e => project.tune(e.detail))
  const strip = device.entry.key.startsWith('strip:') && api.deviceKeys(device.bus)
  const names = new Map(Object.entries(strip || {}).map(([name, key]) => [key, name]))
  const list = []
  const id = device.entry.key.split(':')[1]
  const model = device.entry.key.startsWith('chain:') && api.deviceBank.get(id)
  const reserved = new Map((model?.dials ?? []).filter(d => d.reserved).map(d => [d.key, d.reserved]))
  for (const control of api.deviceControls(project, device)) {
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

async function storm(page, project, key, mount) {
  const { api, errors } = page
  const rng = random(`slider/${key}`)
  const n = project.addMidiTrack()
  const devices = () => api.trackDevices(project, n)
  const uid = devices().find(d => d.entry.key === key)?.uid ?? api.addDevice(project, n, key)
  const find = () => devices().find(d => d.uid === uid)
  const list = await sliders(page, project, find(), mount)
  if (!list.length) return 0
  assert.equal(new Set(list.map(s => s.key)).size, list.length, `${key} repeated a range key`)
  const initial = find().settings.read()
  for (let pass = 0; pass < rounds + 2; pass++) {
    const expected = new Map()
    for (const { key: field, min, max, step } of list) {
      const tick = Math.round(rng() * (max - min) / step)
      const value = pass === 0 ? min : pass === 1 ? max : Math.min(max, Number((min + tick * step).toFixed(9)))
      expected.set(field, key === 'px' && pass >= 2 && /^bar\d+$/.test(field) ? period(rng) : value)
    }
    // Linked left and right faders move as a pair from their factory position.
    if (key === 'strip:Avenue') {
      for (const field of expected.keys()) {
        const left = `L${field.slice(1)}`
        if (field.startsWith('R') && expected.has(left)) expected.set(field, expected.get(left))
      }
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
    if (key === 'chain:onewave' || key === 'chain:legowelt')
      sampleOrder(list, expected, find().settings.read())
    for (const slider of list) {
      expected.set(slider.key, slider.set(expected.get(slider.key)))
      if (errors.length) throw Error(`${key}/${slider.key} pass ${pass}: ${errors[0].message}`)
    }
    const read = find().settings.read()
    for (const [field, value] of expected) {
      const actual = field === 'slot-level' ? project.constellation[key.split(':')[1]].level : read[field]
      assert.equal(actual, value, `${key}/${field} pass ${pass}, expected ${value}, got ${actual}`)
    }
    for (const [field, value] of Object.entries(initial))
      if (!expected.has(field)) assert.deepEqual(read[field], value, `${key} changed ${field}`)
  }
  return list.length
}

test(`Explorer accepts every range input before the next paint · seed ${seed}, rounds ${rounds}`, async t => {
  const page = musicDesk(t)
  const only = process.env.MUSIC_CHAOS_DEVICE
  const rows = page.api.catalog().filter(row => !only || row.key === only)
  if (only) assert.equal(rows.length, 1, `Unknown picker key ${only}`)
  const failures = []
  let inputs = 0, devices = 0
  for (const { key } of rows) {
    const project = new page.api.MusicProject()
    const mount = page.window.document.createElement('div')
    page.window.document.body.append(mount)
    try {
      const count = await storm(page, project, key, mount)
      assert.deepEqual(page.errors.map(e => e.message), [])
      if (count) devices++
      inputs += count
    } catch (error) {
      failures.push(`${key} · ${error.message}`)
      page.errors.length = 0
    } finally {
      mount.remove()
      project.close()
    }
  }
  t.diagnostic(`${rows.length} entries, ${devices} with range inputs, ${inputs} sliders, ${inputs * (rounds + 2)} events`)
  assert.deepEqual(failures, [])
  if (only) assert.ok(inputs, `${only} has no native range inputs in Explorer`)
  else {
    // Four generators use instrument-only sliders. Their custom panels
    // run in sdk-music-chaos-gestures alongside the track gestures.
    assert.ok(devices >= 245, 'missing devices with sliders')
    assert.ok(inputs >= 10667, 'missing Explorer sliders')
  }
})
