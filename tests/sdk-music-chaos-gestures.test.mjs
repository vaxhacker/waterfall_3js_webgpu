import assert from 'node:assert/strict'
import { test } from 'node:test'
import { panel } from './midi/device-panel.mjs'
import { random, rounds, seed } from './music-chaos.mjs'

function input(field, value) {
  field.value = String(value)
  field.dispatchEvent(new field.ownerDocument.defaultView.Event('input', { bubbles: true, composed: true }))
}

function pointer(field, pointerId, type, clientY, shiftKey = false) {
  const { MouseEvent } = field.ownerDocument.defaultView
  field.dispatchEvent(Object.assign(new MouseEvent(type, {
    bubbles: true, composed: true, cancelable: true, clientY, shiftKey,
  }), { pointerId, pointerType: 'touch', isPrimary: pointerId === 1 }))
}

test('two tracks take overlapping One Wave drags and slider bursts without borrowing edits', async t => {
  const { api, project, transport, window, rack, chain, preview } = await panel(t, 1, 'chain:onewave')
  const other = project.addMidiTrack()
  const second = Object.assign(window.document.createElement('music-track-chain'), {
    project, transport, channel: other, only: api.addTo(project, other, 'chain:onewave'),
  })
  window.document.body.append(second)
  await second.updateComplete
  const read = n => project.sequence.chain(n).patches.onewave
  const copies = [rack.querySelector('music-one-wave'), second.shadowRoot.querySelector('music-one-wave')]
  const draw = async () => {
    await Promise.all([chain.updateComplete, second.updateComplete])
    await Promise.all(copies.map(face => face.updateComplete))
  }
  await draw()
  const field = (face, key) => face.shadowRoot.querySelector(`[data-field="${key}"] input`)
  const expected = [1, other].map(n => ({ ...read(n) }))
  const dials = copies.map(face => field(face, 'keyTrack'))
  const captured = []
  for (const dial of dials) {
    let held
    dial.setPointerCapture = id => {
      held = id
      captured.push(id)
    }
    dial.hasPointerCapture = id => held === id
    for (const event of ['pointercancel', 'lostpointercapture'])
      dial.addEventListener(event, e => { if (held === e.pointerId) held = undefined })
  }
  const rng = random('gestures/onewave')
  const sliders = ['root', 'tune', 'transpose', 'fine', 'width', 'glide', 'tracking', 'velocity', 'level', 'pan']
  const check = async step => {
    await draw()
    for (const [i, n] of [1, other].entries()) {
      const where = `track ${n}, seed ${seed}, ${step}`
      assert.deepEqual({ ...read(n) }, expected[i], where)
      for (const key of [...sliders, 'keyTrack'])
        assert.equal(field(copies[i], key).valueAsNumber, expected[i][key], `${where} ${key}`)
    }
  }

  for (let round = 0; round < rounds; round++) {
    pointer(dials[0], 1, 'pointerdown', 100)
    pointer(dials[1], 2, 'pointerdown', 100)
    assert.deepEqual(captured.splice(0), [1, 2])
    // An unrelated finger moving over a grabbed dial cannot turn it.
    pointer(dials[0], 2, 'pointermove', -300)
    pointer(dials[1], 1, 'pointermove', 500)
    await check('foreign pointers')

    for (let step = 0; step < 4; step++) {
      // Two hands go in opposite directions. Send every range before Lit
      // repaints, then compare both entire patches and both sets of thumbs.
      for (const key of sliders) {
        const first = rng() < 0.5 ? 1 : 0
        for (const i of [first, 1 - first]) {
          const el = field(copies[i], key)
          const lo = Number(el.min), hi = Number(el.max)
          const value = step < 2 ? (step === i ? lo : hi) : lo + Math.floor(rng() * (hi - lo + 1))
          input(el, value)
          expected[i][key] = value
        }
      }
      for (const [i, dial] of dials.entries()) {
        const sign = step % 2 === i ? 1 : -1
        pointer(dial, i + 1, 'pointermove', 100 - sign * 300)
        expected[i].keyTrack = sign * 100
      }
      await check(`round ${round}, burst ${step}`)
    }
    pointer(dials[0], 1, 'pointercancel', 400)
    pointer(dials[1], 2, 'lostpointercapture', -200)
    pointer(dials[0], 1, 'pointermove', -500)
    pointer(dials[1], 2, 'pointermove', 600)
    await check('cancel and capture loss')
  }

  // A newly grabbed dial can be adjusted finely after cancellation.
  pointer(dials[0], 1, 'pointerdown', 100)
  pointer(dials[0], 1, 'pointermove', 12, true)
  expected[0].keyTrack = -80
  await check('shift-drag after cancel')
  chain.remove()
  window.document.body.append(chain)
  await draw()
  pointer(dials[0], 1, 'pointermove', -300)
  input(field(preview.querySelector('music-one-wave'), 'pan'), -73)
  await check('reopened window and picker preview')
})

test('Note range sliders bind each other at either edge and reopen the full keyboard', async t => {
  const { rack, row, chain } = await panel(t, 1, 'chain:range')
  const [low, high] = rack.querySelectorAll('input[type=range]')
  const rng = random('gestures/range')
  const set = async (el, value, lo, hi) => {
    input(el, value)
    await chain.updateComplete
    const { lowNote, highNote } = row().settings.read()
    assert.deepEqual([lowNote, highNote, low.valueAsNumber, high.valueAsNumber, +low.max, +high.min],
      [lo, hi, lo, hi, hi, lo], `seed ${seed}, ${el.getAttribute('aria-label')} to ${value}`)
  }
  for (let i = 0; i < rounds; i++) {
    for (const key of [0, 127, Math.floor(rng() * 128)]) {
      await set(high, key, 0, key)
      await set(low, 127, key, key)
      await set(high, 0, key, key)
      await set(low, 0, 0, key)
      await set(high, 127, 0, 127)
    }
  }
})

test('Falls Forever keeps same-turn edits from both the panel and the track before Lit redraws', async t => {
  const { project, rack, chain, row } = await panel(t, 1, 'constellation:foreverfalls')
  const face = rack.querySelector('music-foreverfalls-studio')
  await face.updateComplete
  const set = (key, value) => input(face.shadowRoot.querySelector(`[data-key="${key}"] input`), value)
  const before = project.constellation.foreverfalls
  set('rate', -20)
  set('pitch', 33)
  assert.equal(project.constellation.foreverfalls.patch.rate, -20)
  row().settings.write({ toneDropoff: 0 })
  set('level', 0)
  set('gain', 5)
  set('rate', before.patch.rate)
  await chain.updateComplete
  await face.updateComplete
  const { patch, level } = project.constellation.foreverfalls
  assert.deepEqual({ ...patch }, { ...before.patch, pitch: 33, toneDropoff: 0, gain: 5 })
  assert.equal(level, 0)
})

async function generatorPanel(t, id) {
  const { project, rack, chain, window } = await panel(t, 1, `generator:${id}`)
  const face = rack.querySelector('music-generator')
  const s = project.sequence
  const paint = async () => { await chain.updateComplete; await face.updateComplete }
  const select = async edits => {
    const state = s.generator(1)
    Object.assign(state.patches[id], edits)
    s.setGenerator(1, state)
    await paint()
  }
  await paint()
  const field = name => face.shadowRoot.querySelector(`[aria-label="${name}"]`)
  const button = name => [...face.shadowRoot.querySelectorAll('button')].find(b => b.textContent.trim() === name)
  const saved = () => s.describe().tracks[0].generator.patches[id]
  return { face, field, button, saved, select, paint, window, sequence: s }
}

// Open each bank in the real track window, and read the saved generator
// after a burst without letting Lit replace any of its handlers.
async function customPanel(t, id) {
  const { face, select, paint, sequence } = await generatorPanel(t, id)
  const read = () => sequence.generator(1).patches[id]
  const draw = random(`face/${id}`)
  return async (settings, keys) => {
    await select(settings)
    const scope = face.shadowRoot.querySelector('.scope')
    const dials = [...scope.querySelectorAll('panel-dial')]
    await Promise.all(dials.map(d => d.updateComplete))
    const inputs = dials.length ? dials.map(d => d.shadowRoot.querySelector('input[type=range]'))
      : [...scope.querySelectorAll('input[type=range]')]
    assert.equal(inputs.length, keys.length, `${id} ${JSON.stringify(settings)}`)
    const fields = Object.fromEntries(keys.map((key, i) => [key, inputs[i]]))
    function burst(edit, extra = {}) {
      for (const [key, value] of Object.entries(edit)) input(fields[key], value)
      const patch = read()
      for (const [key, value] of Object.entries({ ...edit, ...extra }))
        assert.equal(patch[key], value, `${id}/${key} seed ${seed} expected ${value}, got ${patch[key]}`)
    }
    function sweep(extra) {
      for (let i = 0; i < 2 + rounds; i++) {
        const edit = {}
        for (const key of keys.toReversed()) {
          const { min, max } = fields[key]
          edit[key] = i === 0 ? +min : i === 1 ? +max : +min + Math.floor(draw() * (+max - min + 1))
        }
        burst(edit, extra)
      }
    }
    async function thumbs() {
      await paint()
      const patch = read()
      for (const [key, field] of Object.entries(fields)) {
        assert.ok(field.isConnected, `${id}/${key}`)
        assert.equal(field.valueAsNumber, patch[key], `${id}/${key} thumb`)
      }
    }
    return { burst, sweep, thumbs }
  }
}

for (const [id, key, selector] of [
  ['ebb', 'chord', '[aria-label^="Chord tone "]'],
  ['mistcell', 'muted', '[aria-label^="Mute layer "]'],
  ['negspace', 'mask', '[aria-label$="of each beat"]'],
  ['patchcreek', 'bits0', '[aria-label^="T1 step "]'],
]) {
  test(`${id} keeps two button edits to ${key} before repainting`, async t => {
    const { face, saved, select, paint } = await generatorPanel(t, id)
    const [a, b] = face.shadowRoot.querySelectorAll(selector)
    const before = saved()[key]
    a.click()
    b.click()
    assert.equal(saved()[key], before ^ 3)
    await paint()
    for (const [i, cell] of [a, b].entries())
      assert.equal(cell.getAttribute('aria-pressed'), String(!(before & (1 << i))))
    if (id === 'ebb') {
      await select({ chord: 3 })
      a.click()
      b.click()
      assert.equal(saved().chord, 2, 'the last pitch must stay on')
    }
  })
}

test('No Vacancy toggles two gates and two pitch keys in the same pattern', async t => {
  const { field, saved } = await generatorPanel(t, 'negspace')
  const gates = field('Rest gates').querySelectorAll('button')
  const keys = field('Pitch pool').querySelectorAll('button')
  const before = saved()
  gates[0].click()
  gates[1].click()
  assert.equal(saved().open | saved().closed, 3)
  gates[0].click()
  assert.equal(saved().open | saved().closed, 2)
  keys[0].click()
  keys[1].click()
  assert.equal(saved().pool, before.pool ^ 3)
})

test('Patch Creek Junction keeps the final chord pitch through a burst', async t => {
  const { field, saved, select } = await generatorPanel(t, 'patchcreek')
  await select({ tab: 3, chord: 0, chordMask0: 3 })
  field('Chord 1 C').click()
  field('Chord 1 C♯').click()
  assert.equal(saved().chordMask0, 2)
})

test('Foam-O-Vision keeps the latest offset inside the edited beam and saves it to memory', async t => {
  const { field, button, saved, paint } = await generatorPanel(t, 'foamreader')
  const offset = field('A Offset'), steps = field('A Steps')
  input(offset, 7)
  input(steps, 12)
  assert.deepEqual([saved().Aoffset, saved().Asteps], [7, 12])
  await paint()
  input(steps, 3)
  assert.equal(saved().Aoffset, 1, 'shortening a beam wraps the existing offset')
  input(offset, 9)
  button('Store I').click()
  await paint()
  assert.deepEqual([saved().Asteps, saved().Aoffset, offset.valueAsNumber, +offset.max], [3, 2, 2, 2])
  input(offset, 1)
  button('Recall I').click()
  await paint()
  assert.deepEqual([saved().Asteps, saved().Aoffset, offset.valueAsNumber], [3, 2, 2])
})

test('Floodgate Fill keeps the moving edge of each range when the edges cross', async t => {
  const { field, button, saved, paint } = await generatorPanel(t, 'floodgate')
  const kick = field('Kick steps').querySelectorAll('button')
  kick[0].click()
  kick[4].click()
  assert.equal(saved().A0off, 17)
  button('Fill').click()
  await paint()
  for (const [column, key] of [['Velocity', 'v'], ['Chance', 'p'], ['Delay', 'd']]) {
    const min = field(column + ' minimum'), max = field(column + ' maximum')
    const check = async v => {
      await paint()
      const p = saved()
      assert.deepEqual([p['low' + key], p['high' + key], min.valueAsNumber, max.valueAsNumber], [v, v, v, v])
    }
    input(min, 95)
    input(max, 60)
    await check(60)
    input(max, 20)
    input(min, 60)
    await check(60)
  }
})

test('Lockstep edits the current pitch and stores the last change on the selected card', async t => {
  const { field, button, saved, paint } = await generatorPanel(t, 'lockstep')
  const pitch = field('Stage 1 pitch')
  const up = field('Stage 1 raise pitch by one semitone')
  const down = field('Stage 1 lower pitch by one semitone')
  input(pitch, 70)
  up.click()
  assert.equal(saved().pitch1, 71)
  input(pitch, 126)
  up.click()
  up.click()
  assert.equal(saved().pitch1, 127)
  input(pitch, 1)
  down.click()
  down.click()
  assert.equal(saved().pitch1, 0)
  await paint()
  input(pitch, 73)
  button('Store').click()
  await paint()
  input(pitch, 39)
  await paint()
  button('Recall').click()
  assert.equal(saved().pitch1, 73)
  input(pitch, 81)
  button('Replace').click()
  input(pitch, 39)
  button('Recall').click()
  await paint()
  assert.deepEqual([saved().pitch1, pitch.valueAsNumber], [81, 81])
})

test('Fish Ladder Express accumulates repeated keys and accepts a return stroke on the same cell', async t => {
  const { field, saved, select, paint, window } = await generatorPanel(t, 'fishladder')
  await select({ edit: 1, gate1: 90 })
  const gate = field('Gate step 1')
  for (let i = 0; i < 2; i++) gate.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp' }))
  assert.equal(saved().gate1, 92)
  await paint()
  assert.equal(gate.getAttribute('aria-valuenow'), '92')
  const strip = gate.parentElement
  let captured
  strip.setPointerCapture = id => { captured = id }
  strip.hasPointerCapture = id => captured === id
  strip.getBoundingClientRect = () => ({ left: 0, bottom: 100, width: 320, height: 100 })
  pointer(strip, 1, 'pointerdown', 100)
  assert.equal(saved().gate1, 0)
  pointer(strip, 1, 'pointermove', 7)
  assert.equal(saved().gate1, 92)
})

test('Fish Ladder Express keeps five independent draw lanes under opposed mapping edits', async t => {
  const bank = await customPanel(t, 'fishladder')
  for (const [i, lane] of [...'abcde'].entries()) {
    const keys = ['Min', 'Max', 'Bend', 'Jitter', 'Smooth'].map(field => lane + field)
    const panel = await bank({ edit: 5 + i }, keys)
    panel.sweep()
  }
})

test('Millrace maps each part to the right sixth dial while the other five are moving', async t => {
  const bank = await customPanel(t, 'millrace')
  for (const [role, motion] of ['strum', 'tones', 'tones', 'reverse'].entries()) {
    const panel = await bank({ role }, ['density', 'offbeat', 'gate', 'level', 'accent', motion])
    panel.sweep()
  }
})

test('Millrace takes retain manual steps and the latest dial values through Hold, Store and Go to', async t => {
  const { face, field, button, saved, paint } = await generatorPanel(t, 'millrace')
  field('Step 1').click()
  field('Step 2').click()
  assert.deepEqual([saved().rest0, saved().add0], [1, 2])
  field('Step 2').click()
  assert.deepEqual([saved().rest0, saved().add0], [3, 0])
  await paint()
  const dial = face.shadowRoot.querySelector('.mr-dials panel-dial')
  await dial.updateComplete
  const density = dial.shadowRoot.querySelector('input[type=range]')
  input(density, 88)
  field('Hold 1').click()
  field('Step 1').click()
  field('Alternate 1').click()
  button('Bass').click()
  assert.deepEqual([saved().rest0, saved().alt0, saved().role], [3, 0, 0])
  button('Store B').click()
  const p = saved()
  assert.deepEqual([p.density0, p['other.density'], p['other.hold0'], p['other.rest0']], [88, 88, 1, 3])
  await paint()
  input(density, 81)
  button('Go to B').click()
  assert.deepEqual([saved().density, saved()['other.density']], [88, 81])
})

test('Barbershop Bay keeps the furthest step touched in a burst when extending a loop', async t => {
  const bank = await customPanel(t, 'braided')
  for (const [row, lane] of ['oct', 'vel', 'gate'].entries()) {
    const size = `${lane}Size`
    const panel = await bank({ row, [size]: 1 }, Array.from({ length: 8 }, (_, i) => lane + i))
    panel.sweep({ [size]: 8 })
  }
})

test('Barbershop Bay edits the current rhythm and keeps an extension before the next paint', async t => {
  const { project, rack, chain } = await panel(t, 1, 'generator:braided')
  const face = rack.querySelector('music-generator')
  const s = project.sequence
  const state = s.generator(1)
  Object.assign(state.patches.braided, { page: 0, size1: 1, mask1: 1 })
  s.setGenerator(1, state)
  await chain.updateComplete
  await face.updateComplete
  const step = n => face.shadowRoot.querySelector(`button[aria-label^="Voice 1 "][aria-label*="step ${n} ·"]`)
  step(8).click()
  step(3).click()
  step(2).click()
  assert.equal(s.generator(1).patches.braided.mask1, 135)
  step(3).click()
  const { size1, mask1 } = s.describe().tracks[0].generator.patches.braided
  assert.deepEqual([size1, mask1], [8, 131])
})

test('Forklight Fiesta keeps edits through layer changes, repeated wheel keys and pattern storage', async t => {
  const { project, rack, chain, window, transport } = await panel(t, 1, 'generator:forklight')
  const face = rack.querySelector('music-generator')
  const draw = async () => { await chain.updateComplete; await face.updateComplete }
  await draw()
  const state = () => project.sequence.generator(1)
  const patch = () => state().patches.forklight
  const button = name => [...face.shadowRoot.querySelectorAll('button')].find(b => b.textContent.trim() === name)
  const field = name => face.shadowRoot.querySelector(`[aria-label="${name}"]`)
  const layer = !!state().layer
  input(field('A Note'), 99)
  button('Layer steps').click()
  assert.equal(state().layer, !layer)
  assert.equal(patch().note0, 99)
  button('Layer steps').click()
  assert.equal(state().layer, layer)
  const wheel = face.shadowRoot.querySelector('button[aria-label^="Wheel A,"]')
  for (let i = 0; i < 2; i++) wheel.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp' }))
  assert.equal(patch().note0, 101)
  for (const [label, key] of [['Mute wheel A', 'on0'], ['Retrigger every event on wheel A', 'roll0']]) {
    const before = patch()[key]
    field(label).click()
    assert.equal(patch()[key], 1 - before)
    field(label).click()
    assert.equal(patch()[key], before)
  }

  button('Global').click()
  await draw()
  button('Store pattern').click()
  await draw()
  input(field('Transpose'), 12)
  field('Store in slot 1').click()
  await draw()
  button('Store pattern').click()
  await draw()
  input(field('Transpose'), -7)
  field('Store in slot 2').click()
  // Store disarms immediately. A second click must recall, never overwrite.
  field('Replace slot 1').click()
  assert.equal(patch().transpose, 12)
  await draw()
  field('Recall slot 2').click()
  assert.equal(patch().transpose, -7)

  const standalone = Object.assign(window.document.createElement('music-generator'), {
    model: 'forklight', sequence: project.sequence, transport, track: 1, channel: 1,
  })
  window.document.body.append(standalone)
  await standalone.updateComplete
  const power = standalone.shadowRoot.querySelector('[aria-label="Generator"]')
  input(field('Transpose'), 4)
  power.click()
  assert.equal(state().active, null)
  button('Layer steps').click()
  assert.equal(state().active, null)
  power.click()
  assert.equal(state().active, 'forklight')
  assert.equal(patch().transpose, 4)
})

test('Forklight Fiesta keeps new events, rotation and both Jam limits when the controls move together', async t => {
  const bank = await customPanel(t, 'forklight')
  // The accepted values return to their previous render, but the thumbs were moved.
  const limits = await bank({ tab: 1 }, ['low0', 'high0', 'velocity0', 'vary0'])
  limits.burst({ high0: 20, low0: 53 }, { high0: 53 })
  await limits.thumbs()
  const steps = await bank({ tab: 0 }, ['note0', 'steps0', 'events0', 'rotate0', 'gate0', 'extra0'])
  steps.burst({ steps0: 4, events0: 12 }, { events0: 4 })
  steps.burst({ steps0: 16 })
  await steps.thumbs()
  for (const wheel of [0, 1, 2, 3]) {
    const keys = names => names.map(key => key + wheel)
    const edit = values => Object.fromEntries(Object.entries(values).map(([key, v]) => [key + wheel, v]))
    const rhythm = await bank({ wheel, tab: 0, ...edit({ steps: 24 }) },
      keys(['note', 'steps', 'events', 'rotate', 'gate', 'extra']))
    rhythm.burst(edit({ note: 127, events: 8, rotate: 9, gate: 200, extra: 99, steps: 12 }))
    rhythm.burst(edit({ steps: 3 }), edit({ events: 3, rotate: 0 }))
    // The sliders are still drawn for 24 steps. The new wheel has only three.
    rhythm.burst(edit({ events: 20, rotate: 18 }), edit({ events: 3, rotate: 2 }))
    await rhythm.thumbs()
    const jam = await bank({ wheel, tab: 1 }, keys(['low', 'high', 'velocity', 'vary']))
    jam.burst(edit({ low: 1, velocity: 1, high: 126, vary: 63 }))
    jam.burst(edit({ high: 0 }), edit({ low: 0 }))
    jam.burst(edit({ low: 127 }), edit({ high: 127 }))
    await jam.thumbs()
  }
  const global = await bank({ tab: 2 }, ['transpose', 'seed', 'window'])
  global.sweep()
})

for (const live of [false, true]) {
  const key = live ? 'constellation:rifflelive' : 'chain:riffle'
  test(`${key} keeps button bursts, packed steps and slider edits between paints`, async t => {
    const { project, rack, chain, row, window } = await panel(t, 1, key)
    const face = live ? rack.querySelector('music-rifflelive-studio') : rack
    const paint = async () => { await chain.updateComplete; await face.updateComplete }
    await paint()
    const root = live ? face.shadowRoot : rack.querySelector('.riffle')
    const read = () => row().settings.read()
    const button = title => [...root.querySelectorAll('button')].find(el => el.textContent.trim() === title)
    const twice = el => { el.click(); el.click() }
    const before = read()
    twice(button('Freeze'))
    twice(button(live ? 'FX' : 'Freeze FX'))
    twice(root.querySelector(live ? '.rf-link' : '.rf-grid button'))
    twice(root.querySelector('.rf-roll'))
    if (live) {
      twice(button('Hold'))
      button('Scope').click()
      button('Waveform').click()
    }
    await paint()
    for (const field of ['freeze', 'freezeFx', 'link', ...(live ? ['lock'] : [])])
      assert.equal(read()[field], before[field], field)
    assert.equal(read().seed, (before.seed + 2) % 1024)

    if (live) {
      assert.equal(read().scope, before.scope ^ 3)
      // Both direction cells are stored in the same number.
      const cells = () => [...root.querySelectorAll('.rf-dir button')].slice(0, 2)
      const expected = cells().map(el => (+el.dataset.dir + 1) % 3)
      assert.equal(expected.length, 2)
      for (const el of cells()) el.click()
      await paint()
      assert.deepEqual(cells().map(el => +el.dataset.dir), expected)

      // A fader in another view can write just before a pattern change.
      row().settings.write({ gain: -11 })
      root.querySelector('[aria-label="Pattern 2"]').click()
      await paint()
      root.querySelector('[aria-label="Pattern 1"]').click()
      await paint()
      assert.equal(read().gain, -11)
    }

    // Two keys on one cell, followed by another cell in the same turn.
    const lane = root.querySelector('music-step-lane')
    await lane.updateComplete
    const grid = lane.shadowRoot.querySelector('[role=group]')
    for (const key of ['Home', 'ArrowUp', 'ArrowUp', 'ArrowRight', 'End'])
      grid.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await paint()
    await lane.updateComplete
    assert.deepEqual([...lane.values.slice(0, 2)], [lane.min + 2 * lane.step, lane.max])

    if (live) {
      button('Rules').click()
      await paint()
      const rules = root.querySelector('music-step-rules')
      await rules.updateComplete
      const choices = rules.shadowRoot.querySelectorAll('button')
      choices[0].click()
      choices[1].click()
      await paint()
      await rules.updateComplete
      assert.deepEqual([...rules.masks.slice(0, 2)], Array(2).fill(2 ** (rules.rows - 1)))
      button('Rules').click()
      await paint()
    }

    const rng = random('gestures/' + key)
    const seen = new Set()
    for (const tab of live ? root.querySelectorAll('.rf-pick') : [null]) {
      tab?.click()
      await paint()
      const ranges = [...root.querySelectorAll('input[type=range]')]
      for (let pass = 0; pass < 2 + rounds; pass++) {
        const expected = new Map()
        for (const [i, slider] of ranges.entries()) {
          const field = live ? slider.closest('[data-key]').dataset.key : ['smooth', 'wet', 'gain'][i]
          const lo = +slider.min, hi = +slider.max, step = +slider.step
          const tick = Math.floor(rng() * (1 + Math.round((hi - lo) / step)))
          const value = pass === 0 ? lo : pass === 1 ? hi : Number((lo + step * tick).toFixed(8))
          input(slider, value)
          seen.add(field)
          expected.set(field, value)
        }
        const actual = read()
        for (const [field, value] of expected)
          assert.equal(field === 'level' ? project.constellation.rifflelive.level : actual[field], value,
            `${key}, seed ${seed}, pass ${pass}, ${field}`)
        await paint()
      }
    }
    assert.equal(seen.size, live ? 20 : 3)
  })
}
