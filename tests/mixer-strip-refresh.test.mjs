import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

test('Light Log follows MIDI faders without cloning the entire output queue', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { project, chain, rack } = await panel(t, 1, 'chain:lightlog')
  const s = project.sequence
  s.editChain(1, { configure: 'lightlog', patch: { page: 1, logSource: 1, show: 2 } })
  s.setStep(1, 1, { note: 60, velocity: 88 })
  const copies = t.mock.method(s, 'messages')
  for (const pan of [41, 85]) {
    s.setChannel(1, { volume: 91, pan })
    await chain.updateComplete
    await rack.updateComplete
    const text = Array.from(chain.shadowRoot.querySelectorAll('.log-row'), el => el.textContent).join(' ')
    assert.match(text, /CC 7\s*91/)
    assert.match(text, new RegExp('CC 10\\s*' + pan))
  }
  assert.equal(copies.mock.callCount(), 0)
})

test('audio strips follow a drag before the live frame without repainting their neighbours', async t => {
  const { desk: { project }, window } = musicDesk(t)
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  const dry = `audioMix${a}Dry`, solo = `audioMix${a}Solo`
  const mixer = window.document.createElement('sound-mixer')
  const edits = []
  let reads = 0
  const labels = (owner, value = -12) => new Map([
    [a, { name: 'One', input: 'Keys' }],
    [b, {
      name: 'Two', input: '',
      status: frame => { reads++; return frame[solo] ? 'Other solo' : 'Empty' },
      sends: [{ id: 'C', label: 'Room', caption: 'Room', value, max: 0, set: db => edits.push([owner, db]) }],
    }],
  ])
  const initial = { ...project.settings, [dry]: -4, [solo]: 0 }
  Object.assign(mixer, {
    preview: true, externalTransport: true, haptics: false,
    base: initial, settings: initial, audioStrips: labels(1),
  })
  window.document.body.append(mixer)
  await mixer.updateComplete
  const [one, two] = mixer.shadowRoot.querySelectorAll('.generators mix-strip')
  const fader = one.shadowRoot.querySelector('audio-fader')
  const send = two.shadowRoot.querySelector('.send-C')
  const paints = []
  for (const strip of [one, two]) strip.addController({ hostUpdated() { paints.push(strip.track) } })
  const settle = async expected => {
    await mixer.updateComplete
    await Promise.all([one.updateComplete, two.updateComplete])
    assert.deepEqual(paints.splice(0), expected)
  }

  mixer.audioStrips = labels(2)
  mixer.base = { ...initial, [dry]: -8 }
  await settle([a])
  assert.equal(fader.saved, -8)
  assert.equal(fader.value, -4)
  send.dispatchEvent(new window.CustomEvent('dial-value', { detail: -10 }))
  assert.deepEqual(edits, [[2, -10]])

  reads = 0
  mixer.settings = mixer.base
  mixer.audioStrips = labels(2)
  await settle([a])
  assert.equal(reads, 1)
  assert.equal(fader.value, -8)
  mixer.audioStrips = labels(2, -10)
  await settle([b])
  assert.equal(send.value, -10)

  mixer.settings = mixer.base = { ...mixer.base, [solo]: 1 }
  mixer.audioStrips = labels(2, -10)
  await settle([a, b])
  assert.equal(two.shadowRoot.querySelector('.status').textContent.trim(), 'Other solo')
  assert.equal(one.shadowRoot.querySelector('audio-fader'), fader)
  mixer.remove()
})

test('automated pan and sends update the live rack while the bank keeps its saved dials', async t => {
  const { desk: { project, desktop, shell } } = musicDesk(t)
  const ids = Array.from({ length: 16 }, () => project.addAudioTrack())
  await desktop.open('mixer')
  const mixer = shell.shadowRoot.querySelector('sound-mixer')
  await mixer.updateComplete
  const strips = [...mixer.shadowRoot.querySelectorAll('.generators mix-strip')]
  assert.equal(strips.length, ids.length)
  const rack = mixer.shadowRoot.querySelector('.editor mix-strip')
  const pan = rack.shadowRoot.querySelector('audio-fader[mode=Pan]')
  const send = rack.shadowRoot.querySelector('audio-fader[mode=TapeA]')
  const dial = strips[0].shadowRoot.querySelector('.send-A')
  const saved = dial.value
  const paints = []
  for (const strip of strips) strip.addController({ hostUpdated() { paints.push(strip.track) } })
  const settle = async expected => {
    await mixer.updateComplete
    await Promise.all([...strips, rack].map(strip => strip.updateComplete))
    assert.deepEqual(paints.splice(0), expected)
  }

  const frame = { ...mixer.base }
  for (const id of ids) frame[`audioMix${id}Pan`] = -28
  mixer.settings = frame
  await settle([])
  assert.equal(pan.value, -28)
  const wet = { ...frame }
  for (const id of ids) wet[`audioMix${id}TapeA`] = -12
  mixer.settings = wet
  await settle([])
  assert.equal(send.value, -12)
  assert.equal(dial.value, saved)

  mixer.base = { ...mixer.base, [send.key]: -9 }
  await settle([ids[0]])
  assert.equal(dial.value, -9)
  assert.equal(send.saved, -9)
  assert.equal(send.value, -12)
  mixer.settings = { ...wet, [`audioMix${ids[1]}Dry`]: -7 }
  await settle([ids[1]])
  assert.equal(strips[1].shadowRoot.querySelector('audio-fader').value, -7)
})

test('a vertical strip with no separate saved scene follows its live sends', async t => {
  const { desk: { project }, window } = musicDesk(t)
  const strip = window.document.createElement('mix-strip')
  Object.assign(strip, { track: 'Falls', haptics: false, settings: { ...project.settings, audioMixFallsTapeA: -9 } })
  window.document.body.append(strip)
  await strip.updateComplete
  const send = strip.shadowRoot.querySelector('.TapeA')
  assert.equal(send.value, -9)
  strip.settings = { ...strip.settings, audioMixFallsTapeA: -17 }
  await strip.updateComplete
  assert.equal(send.value, -17)
  strip.remove()
})

test('a held fader paints locally, absorbs delayed acknowledgements and releases to automation', async t => {
  const { api, window, errors } = musicDesk(t)
  const fader = Object.assign(window.document.createElement('audio-fader'), {
    strip: api.mixerBuses.find(strip => strip.id === 'Falls'),
    mode: 'Dry', value: -21, saved: -4, scene: {},
  })
  window.document.body.append(fader)
  await fader.updateComplete
  const input = fader.shadowRoot.querySelector('input')
  const readout = fader.shadowRoot.querySelector('precise-value')
  input.hasPointerCapture = () => false
  const pointer = type => input.dispatchEvent(Object.assign(
    new window.MouseEvent(type, { bubbles: true, composed: true }), { pointerId: 7 },
  ))
  const edits = []
  fader.addEventListener('tune', e => edits.push(e.detail[fader.key]))
  const move = value => {
    input.valueAsNumber = value
    input.dispatchEvent(new window.Event('input'))
  }
  pointer('pointerdown')
  await fader.updateComplete
  let draws = 0
  fader.addController({ hostUpdated() { draws++ } })
  move(-12)
  move(-13.5)
  assert.deepEqual(edits, [-12, -13.5], 'publish every edit synchronously')
  await fader.updateComplete
  assert.equal(input.getAttribute('aria-valuetext'), '-13.5 dB')
  assert.equal(readout.text, '-13.5')
  assert.equal(draws, 1)
  fader.saved = -13.5
  fader.value = -27
  await fader.updateComplete
  assert.equal(draws, 1, 'acknowledgement and live tick leave the hand alone')
  assert.equal(input.valueAsNumber, -13.5)
  pointer('pointerup')
  await fader.updateComplete
  assert.equal(readout.live, '-27.0')
  assert.equal(input.getAttribute('aria-valuetext'), '-13.5 dB · Live -27.0 dB')

  // Revert a refused native move and its cancellation in one Lit batch.
  pointer('pointerdown')
  move(-9)
  pointer('pointercancel')
  await fader.updateComplete
  assert.equal(input.valueAsNumber, -13.5)
  assert.equal(input.hasAttribute('data-manual-hold'), false)
  assert.deepEqual(edits, [-12, -13.5, -9])
  assert.deepEqual(errors, [])
  fader.remove()
})

test('the pan pointer and accessible value follow key repeats before the host repaints', async t => {
  const { api, window } = musicDesk(t)
  const fader = Object.assign(window.document.createElement('audio-fader'), {
    strip: api.mixerBuses[0], mode: 'Pan', saved: 0, value: 0,
  })
  window.document.body.append(fader)
  await fader.updateComplete
  const input = fader.shadowRoot.querySelector('input')
  const turn = () => fader.shadowRoot.querySelector('.rotary').style.getPropertyValue('--turn')
  const center = turn()
  const key = (type, repeat = false) => input.dispatchEvent(new window.KeyboardEvent(type, {
    key: 'ArrowRight', repeat, bubbles: true, composed: true, cancelable: true,
  }))
  input.focus()
  for (const value of [1, 2]) {
    key('keydown', value === 2)
    await fader.updateComplete
    input.valueAsNumber = value
    input.dispatchEvent(new window.Event('input'))
    await fader.updateComplete
    assert.equal(input.getAttribute('aria-valuetext'), value + '% right')
    assert.notEqual(turn(), center)
  }
  fader.saved = 2
  fader.value = -8
  key('keyup')
  await fader.updateComplete
  assert.equal(input.getAttribute('aria-valuetext'), '2% right · Live L 8')
  assert.equal(fader.shadowRoot.activeElement, input)
  fader.remove()
})

test('the toolbar handle, meter and accessible text follow the range before the host listens', async t => {
  const { window } = musicDesk(t)
  const fader = Object.assign(window.document.createElement('stream-fader'), { value: 25, unit: '%' })
  window.document.body.append(fader)
  await fader.updateComplete
  const input = fader.shadowRoot.querySelector('input')
  const meter = fader.shadowRoot.querySelector('twin-meter')
  const visible = () => [
    fader.shadowRoot.querySelector('.carrier').style.transform,
    meter.limit, input.getAttribute('aria-valuetext'), input.valueAsNumber,
  ]
  const start = visible()
  const heard = []
  fader.addEventListener('fader-input', event => heard.push([event.detail, ...visible()]))
  input.value = '75'
  input.dispatchEvent(new window.Event('input'))
  assert.deepEqual(heard, [[75, 'translateX(75%)', .75, '75 %', 75]])
  input.dispatchEvent(new window.Event('pointercancel'))
  await fader.updateComplete
  assert.deepEqual(visible(), start, 'a host that declined the movement remains authoritative')
  fader.value = 0
  await fader.updateComplete
  assert.deepEqual(visible(), ['translateX(0%)', 0, '0 %', 0])
  fader.remove()
})

test('Music Main retains an edit until the live desk catches up, while a scene follows the mix', async t => {
  const { desk: { project }, window } = musicDesk(t)
  const old = { ...project.settings, audioLevel: 40 }
  const mixer = Object.assign(window.document.createElement('sound-mixer'), {
    externalTransport: true, haptics: false, base: old, settings: old, audioStrips: new Map(),
  })
  window.document.body.append(mixer)
  await mixer.updateComplete
  await mixer.selectSource('Master')
  const check = async level => {
    await mixer.updateComplete
    const strips = mixer.shadowRoot.querySelectorAll('mix-strip[track="Master"]')
    assert.equal(strips.length, 2)
    for (const strip of strips) {
      await strip.updateComplete
      const fader = strip.shadowRoot.querySelector('audio-fader')
      await fader.updateComplete
      const input = fader.shadowRoot.querySelector('input')
      assert.equal(input.valueAsNumber, level)
      assert.equal(input.getAttribute('aria-valuetext'), level + '%')
    }
  }
  await check(40)
  mixer.base = { ...old, audioLevel: 65 }
  await check(65)
  mixer.settings = mixer.base
  await check(65)
  mixer.base = old
  await check(40)
  mixer.externalTransport = false
  await check(65)
  mixer.remove()
})

test('relative Main pickup uses an unfinished exact entry without taking a scene hold', async t => {
  const { desk: { desktop, shell }, window, errors } = musicDesk(t)
  window.HTMLElement.prototype.checkVisibility = () => true
  await desktop.open('knobs')
  shell.shadowRoot.querySelector('music-knob-settings').settings.choose('Balanced')
  const fader = Object.assign(window.document.createElement('audio-fader'), {
    mode: 'Dry', value: 40, master: true, horizontal: true, scene: {},
  })
  shell.append(fader)
  await fader.updateComplete
  const input = fader.shadowRoot.querySelector('input')
  input.setPointerCapture = () => {}
  input.hasPointerCapture = () => false
  const editor = fader.shadowRoot.querySelector('precise-value')
  await editor.edit()
  editor.shadowRoot.querySelector('input').value = '65'
  const edits = [], holds = []
  fader.addEventListener('tune', e => edits.push(e.detail.audioLevel))
  fader.addEventListener('hold-setting', e => {
    if (e.composedPath()[0] === fader) holds.push(e.detail.key)
  })
  const pointer = (type, clientX) => input.dispatchEvent(Object.assign(
    new window.MouseEvent(type, { bubbles: true, composed: true, clientX }), { pointerId: 7, isPrimary: true },
  ))
  pointer('pointerdown', 0)
  pointer('pointermove', 32)
  pointer('pointerup', 32)
  assert.deepEqual(errors, [])
  assert.deepEqual(edits, [65, 75])
  assert.deepEqual(holds, [])
  fader.remove()
})

test('same-turn MIDI reversals restore native ranges on both strips without losing focus', async t => {
  const { desk: { project, sequence, transport }, window } = musicDesk(t)
  const channel = project.addMidiTrack()
  const start = { volume: 100, pan: 64, expression: 113 }
  sequence.setChannel(channel, start)
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport })
  const chain = Object.assign(window.document.createElement('music-channel-strip'), { project, channel, transport })
  window.document.body.append(mixer, chain)
  mixer.select(channel)
  const settle = () => Promise.all([mixer.updateComplete, chain.updateComplete])
  await settle()
  const strip = mixer.shadowRoot.querySelector(`[aria-label="MIDI channel ${channel}"]`)
  for (const [key, initial] of Object.entries(start)) {
    const upright = strip.querySelector(`[data-control="${key}"] input`)
    const wide = chain.shadowRoot.querySelector(key === 'volume' ? '.volume input' : `[data-control="${key}"] input`)
    for (const input of [upright, wide]) {
      input.focus()
      input.valueAsNumber = 38
      input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
      assert.equal(sequence.channel(channel)[key], 38)
      sequence.setChannel(channel, { [key]: initial })
      await settle()
      assert.equal(input.getRootNode().activeElement, input)
      assert.deepEqual([upright.valueAsNumber, wide.valueAsNumber], [initial, initial])
    }
  }
  mixer.remove()
  chain.remove()
})

test('MIDI holds keep native controls and readouts in sync while edits change the saved value', async t => {
  const { desk: { project, sequence, transport }, window } = musicDesk(t)
  const channel = project.addMidiTrack()
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport })
  const strip = Object.assign(window.document.createElement('music-channel-strip'), { sequence, project, transport, channel })
  window.document.body.append(mixer, strip)
  const draw = () => Promise.all([mixer.updateComplete, strip.updateComplete])
  const touch = (input, value) => {
    input.valueAsNumber = value
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  }
  for (const field of ['volume', 'pan']) {
    sequence.setChannel(channel, { [field]: 82 })
    sequence.hold([{ channel, field, value: 52 }])
    mixer.select(channel, field, false)
    await draw()
    const bank = mixer.shadowRoot.querySelector(`[aria-label="MIDI channel ${channel}"] [data-control="${field}"] input`)
    const inline = strip.shadowRoot.querySelector(field === 'pan' ? '[data-control="pan"] input' : '.volume input')
    for (const input of [bank, inline, inline, bank]) {
      touch(input, 83)
      await draw()
      assert.equal(sequence.channel(channel, false)[field], 83)
      assert.equal(sequence.channel(channel)[field], 52)
      assert.equal(bank.value, '52')
      assert.equal(inline.value, '52')
      assert.ok(bank.isConnected && inline.isConnected)
    }
    sequence.hold([])
    await draw()
    assert.equal(bank.value, '83')
    assert.equal(inline.value, '83')
    touch(bank, 41)
    sequence.setChannel(channel, { [field]: 83 })
    await draw()
    assert.equal(bank.value, '83')
  }
  mixer.remove()
  strip.remove()
})

test('MIDI knobs sample the release coordinate exactly once and ignore cancellation', async t => {
  const { desk: { project, sequence, transport }, window } = musicDesk(t)
  const channel = project.addMidiTrack()
  sequence.setChannel(channel, { pan: 64 })
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport })
  window.document.body.append(mixer)
  await mixer.updateComplete
  const input = mixer.shadowRoot.querySelector(`[aria-label="MIDI channel ${channel}"] [data-control="pan"] input`)
  input.setPointerCapture = () => {}
  input.checkVisibility = () => true
  const point = (type, clientX) => input.dispatchEvent(Object.assign(
    new window.MouseEvent(type, { bubbles: true, clientX }), { pointerId: 7 },
  ))
  const changes = []
  input.addEventListener('input', () => changes.push(input.valueAsNumber))
  point('pointerdown', 0)
  point('pointerup', 32)
  assert.ok(sequence.channel(channel).pan > 64)
  await mixer.updateComplete
  point('pointerdown', 32)
  point('pointermove', 0)
  point('pointerup', 32)
  assert.deepEqual(changes, [changes[0], 64, changes[0]])
  point('pointerdown', 32)
  point('pointercancel', 0)
  point('pointerup', 0)
  assert.equal(changes.length, 3)
  mixer.remove()
})

test('two MIDI dial touches mix independently without switching the rack on every move', async t => {
  const { desk: { project, sequence, transport }, window } = musicDesk(t)
  const a = project.addMidiTrack(), b = project.addMidiTrack()
  sequence.setChannel(a, { pan: 64 })
  sequence.setChannel(b, { expression: 65 })
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport })
  window.document.body.append(mixer)
  await mixer.updateComplete
  const dial = (n, key) => {
    const row = mixer.shadowRoot.querySelector(`[aria-label="MIDI channel ${n}"]`)
    row.scrollIntoView = () => assert.fail('a held strip should stay put')
    const input = row.querySelector(`[data-control="${key}"] input`)
    input.setPointerCapture = () => {}
    input.checkVisibility = () => true
    return input
  }
  const pan = dial(a, 'pan'), expression = dial(b, 'expression')
  const touch = (input, type, pointerId, clientX) => input.dispatchEvent(Object.assign(
    new window.MouseEvent('pointer' + type, { bubbles: true, composed: true, cancelable: true, clientX }),
    { pointerId, pointerType: 'touch', isPrimary: pointerId === 7 },
  ))
  touch(pan, 'down', 7, 0)
  touch(pan, 'down', 9, 0)
  touch(pan, 'up', 9, 40)
  assert.equal(sequence.channel(a).pan, 64)
  touch(expression, 'down', 8, 0)
  touch(pan, 'move', 7, 25)
  await mixer.updateComplete
  const middle = sequence.channel(a).pan
  assert.ok(middle > 64)
  assert.equal(mixer.channel, b)
  touch(expression, 'up', 8, 32)
  touch(pan, 'up', 7, 45)
  assert.ok(sequence.channel(b).expression > 65)
  assert.ok(sequence.channel(a).pan > middle)
  assert.equal(mixer.channel, b)
  pan.valueAsNumber = 64
  pan.dispatchEvent(new window.Event('input'))
  assert.equal(mixer.channel, a)
  await mixer.updateComplete
  touch(pan, 'down', 7, 0)
  project.removeMidiTrack(a)
  await mixer.updateComplete
  assert.equal(pan.isConnected, false)
  const before = sequence.channel(b).expression
  touch(expression, 'down', 10, 0)
  touch(expression, 'up', 10, -35)
  assert.ok(sequence.channel(b).expression < before)
  mixer.remove()
})

test('a MIDI meter resolves its output only on demand and forgets the last route after an edit', async t => {
  const { desk: { project, sequence, transport }, window } = musicDesk(t)
  const channel = project.addMidiTrack()
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport })
  window.document.body.append(mixer)
  await mixer.updateComplete
  const route = project.audioTo.bind(project)
  const reads = []
  project.audioTo = n => {
    reads.push(n)
    return route(n)
  }
  const sample = () => {
    reads.length = 0
    mixer.meters()
    return reads.includes(channel)
  }
  assert.equal(sample(), true)
  assert.equal(sample(), false)
  project.routeAudio(channel, project.addAudioTrack())
  await mixer.updateComplete
  assert.equal(sample(), true)
  assert.equal(sample(), false)
  mixer.remove()
})

test('the bank and editor agree after opposite fader moves in one turn', async t => {
  const { desk: { project, desktop, shell }, window } = musicDesk(t)
  const id = project.addAudioTrack()
  const key = 'audioMix' + id + 'Dry'
  project.tune({ [key]: 0 })
  await desktop.open('mixer')
  const mixer = shell.shadowRoot.querySelector('sound-mixer')
  await mixer.updateComplete
  await mixer.selectSource(id)
  const fader = section => mixer.shadowRoot.querySelector(section + ' mix-strip[track="' + id + '"]')
    .shadowRoot.querySelector('audio-fader[mode=Dry]')
  const bank = fader('.generators'), editor = fader('.editor')
  const input = fader => fader.shadowRoot.querySelector('input[type=range]')
  const set = (fader, value) => {
    const range = input(fader)
    range.valueAsNumber = value
    range.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    assert.equal(project.settings[key], value)
  }
  for (const [first, last] of [[editor, bank], [bank, editor]]) {
    set(first, -44)
    set(last, 0)
    await mixer.updateComplete
    await Promise.all([editor.updateComplete, bank.updateComplete])
    assert.equal(input(first).valueAsNumber, 0)
    assert.equal(input(last).valueAsNumber, 0)
  }
})

test('a held strip publishes every edit but refreshes the desktop once per frame and at release', async t => {
  const { desk: { project, desktop, shell, history }, window } = musicDesk(t)
  window.HTMLElement.prototype.checkVisibility = () => true
  const id = project.addAudioTrack(), key = 'audioMix' + id + 'Dry'
  project.tune({ [key]: -6 })
  await desktop.open('mixer')
  const mixer = shell.shadowRoot.querySelector('sound-mixer')
  await mixer.updateComplete
  await mixer.selectSource(id)
  const strip = mixer.shadowRoot.querySelector('.generators mix-strip[track="' + id + '"]')
  const fader = strip.shadowRoot.querySelector('audio-fader[mode=Dry]')
  const input = fader.shadowRoot.querySelector('input[type=range]')
  input.setPointerCapture = () => {}
  input.hasPointerCapture = () => false
  const pointer = type => input.dispatchEvent(Object.assign(
    new window.MouseEvent(type, { bubbles: true, composed: true }), { pointerId: 7, isPrimary: true },
  ))
  const settle = async () => {
    await shell.updateComplete
    await mixer.updateComplete
    await fader.updateComplete
  }
  const send = async value => {
    input.valueAsNumber = value
    input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    assert.equal(project.readAuthored(key), value)
    await settle()
    assert.equal(input.valueAsNumber, value)
  }
  pointer('pointerdown')
  await settle()
  assert.ok(history.holding)
  const frames = new Map()
  let next = 50000
  window.requestAnimationFrame = fn => { frames.set(++next, fn); return next }
  window.cancelAnimationFrame = id => frames.delete(id)
  let draws = 0
  shell.addController({ hostUpdated() { draws++ } })
  const edits = []
  project.addEventListener('change', () => edits.push(project.readAuthored(key)))
  for (const value of [-16, -8, -22]) await send(value)
  assert.deepEqual(edits, [-16, -8, -22])
  assert.equal(draws, 0)
  assert.equal(mixer.base[key], -6)
  for (const [id, fn] of [...frames]) if (frames.delete(id)) fn(window.performance.now())
  await settle()
  assert.equal(draws, 1)
  assert.equal(mixer.base[key], -22)
  await send(-15)
  assert.equal(mixer.base[key], -22)
  pointer('pointerup')
  await settle()
  assert.equal(mixer.base[key], -15)
  project.tune({ [key]: -10 })
  await settle()
  assert.equal(mixer.base[key], -10, 'a later external edit still updates immediately')
})

test('reusing a bus ends the previous track’s held rack edit without replacing it on ordinary moves', async t => {
  const { desk: { project, desktop, shell }, window } = musicDesk(t)
  window.HTMLElement.prototype.checkVisibility = () => true
  const id = project.addAudioTrack(), owner = project.trackId(id)
  await desktop.open('mixer')
  const mixer = shell.shadowRoot.querySelector('sound-mixer')
  await mixer.updateComplete
  await mixer.selectSource(id)
  const editor = () => mixer.shadowRoot.querySelector('.editor mix-strip')
  const original = editor()
  assert.ok(original)
  const pan = () => editor().shadowRoot.querySelector('audio-fader[mode=Pan]').shadowRoot.querySelector('input[type=range]')
  const input = pan()
  project.tune({ ['audioMix' + id + 'Dry']: -17 })
  await shell.updateComplete
  await mixer.updateComplete
  assert.equal(input, pan())
  input.setPointerCapture = () => {}
  input.hasPointerCapture = () => false
  const pointer = (type, clientX) => Object.assign(
    new window.MouseEvent(type, { bubbles: true, composed: true, clientX }), { pointerId: 7, isPrimary: true },
  )
  input.dispatchEvent(pointer('pointerdown', 0))
  project.removeAudioTrack(id)
  assert.equal(project.addAudioTrack(), id)
  assert.notEqual(project.trackId(id), owner)
  await shell.updateComplete
  await mixer.updateComplete
  await editor().updateComplete
  assert.equal(original.isConnected, false)
  assert.notEqual(input, pan())
  const key = 'audioMix' + id + 'Pan', before = project.settings[key]
  window.dispatchEvent(pointer('pointerup', 50))
  assert.equal(project.settings[key], before)
})

test('compact sends and full faders agree after a reversal and retain the other focused send', async t => {
  const { desk: { project, desktop, shell }, window } = musicDesk(t)
  const id = project.addAudioTrack()
  const key = 'audioMix' + id + 'TapeA'
  project.tune({ [key]: -12 })
  await desktop.open('mixer')
  const mixer = shell.shadowRoot.querySelector('sound-mixer')
  await mixer.updateComplete
  await mixer.selectSource(id)
  const strip = section => mixer.shadowRoot.querySelector(section + ' mix-strip[track="' + id + '"]')
  const editor = strip('.editor')
  const compact = strip('.generators').shadowRoot.querySelector('.send-A')
  const full = editor.shadowRoot.querySelector('audio-fader[mode=TapeA]')
  const range = el => el.shadowRoot.querySelector('input[type=range]')
  const set = (el, value) => {
    range(el).valueAsNumber = value
    range(el).dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    assert.equal(project.settings[key], value)
  }
  for (const [first, last] of [[compact, full], [full, compact]]) {
    set(first, -30)
    set(last, -12)
    await mixer.updateComplete
    await Promise.all([compact.updateComplete, full.updateComplete])
    assert.equal(range(first).valueAsNumber, -12)
    assert.equal(range(last).valueAsNumber, -12)
  }
  const other = () => editor.shadowRoot.querySelector('audio-fader[mode=TapeB]')
  const b = other()
  range(b).focus()
  project.removeReturn('A')
  await mixer.updateComplete
  await editor.updateComplete
  assert.equal(other(), b)
  assert.equal(b.shadowRoot.activeElement, range(b))
})
