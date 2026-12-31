import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

/** What a person sees and presses, by window. */
async function desk(t, tracks = 1) {
  const all = musicDesk(t)
  const { desk: music, api, window } = all
  const { project, sequence, windows, desktop, shell } = music
  for (let i = 0; i < tracks; i++) project.addMidiTrack()
  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise(done => setTimeout(done))
    await shell.updateComplete
  }
  const deep = (selector, root = shell) => [
    ...(root.shadowRoot ? deep(selector, root.shadowRoot) : []),
    ...[...root.children].flatMap(el => [...(el.matches(selector) ? [el] : []), ...deep(selector, el)]),
  ]
  const guests = () => deep('desktop-window[data-guest]')
  const button = (root, name) => {
    const found = deep('button', root).find(b => (b.getAttribute('aria-label') ?? b.textContent).trim() === name)
    assert.ok(found, 'No button named ' + name)
    return found
  }
  const click = async (root, name) => {
    button(root, name).click()
    await settle()
  }
  const uids = () => deep('desktop-window[data-guest] music-track-chain').map(chain => chain.only ?? chain.bus ?? chain.channel)
  return { ...all, music, api, window, project, sequence, windows, desktop, shell, settle, deep, guests, button, click, uids }
}
const hits = (sequence, lane, slot) => sequence.steps(lane, slot).filter(step => step.velocity).length

test('the presets in the PX titlebar work on the pattern that is edited', async t => {
  const { sequence, windows, guests, deep, click, settle } = await desk(t)
  sequence.setStep(1, 1, { note: 60, velocity: 100 }, 1)
  sequence.setStep(1, 3, { note: 64, velocity: 90 }, 2)
  void windows.open(1, '1:px')
  await settle()
  const [view] = guests()
  const bar = () => deep('program-bar', view)[0]
  await click(view, 'Follow')
  await click(view, 'Pattern 2')
  assert.equal(sequence.playingSlot(1), 1)
  bar().dispatchEvent(new (view.ownerDocument.defaultView.CustomEvent)('choose', { detail: 'factory:Default' }))
  await settle()
  assert.equal(hits(sequence, 1, 1), 1, 'The pattern that plays stays as it is')
  assert.equal(hits(sequence, 1, 2), 0, 'The edited pattern got the preset')
})

test('the PX editor of a window names its own track', async t => {
  const { sequence, windows, guests, deep, settle } = await desk(t, 2)
  sequence.renameChannel(1, 'Bass')
  sequence.renameChannel(2, 'Lead')
  sequence.selectChannel(2)
  void windows.open(1, '1:px')
  await settle()
  assert.match(deep('px24-studio', guests()[0])[0].subtitle, /Bass/)
})

test('a window closes when its device goes with the last note of a pattern that does not play', async t => {
  const { sequence, windows, api, project, uids, settle } = await desk(t)
  sequence.setStep(1, 1, { note: 60, velocity: 100 }, 2)
  sequence.setGenerator(1, { active: 'millrace', patches: {} })
  assert.ok(api.trackDevices(project, 1).some(({ uid }) => uid === '1:px'))
  void windows.open(1, '1:px')
  await settle()
  assert.deepEqual(uids(), ['1:px'])
  sequence.setStep(1, 1, { velocity: 0 }, 2)
  await settle()
  assert.ok(!api.trackDevices(project, 1).some(({ uid }) => uid === '1:px'))
  assert.deepEqual(uids(), [])
})

/** The listeners that wait for a change of the tracks now. */
function watchTracks(project) {
  const live = new Set()
  const { addEventListener, removeEventListener } = project
  project.addEventListener = function (type, fn, options) {
    const one = { type, fn, signal: options?.signal }
    if (type === 'tracks' && !options?.signal?.aborted) live.add(one)
    return addEventListener.call(this, type, fn, options)
  }
  project.removeEventListener = function (type, fn, options) {
    for (const one of live) if (one.type === type && one.fn === fn) live.delete(one)
    return removeEventListener.call(this, type, fn, options)
  }
  return () => [...live].filter(({ signal }) => !signal?.aborted).length
}

test('taking devices off again and again leaves one record and one listener', async t => {
  const { project, api, desktop, deep, click, settle } = await desk(t)
  api.addDevice(project, 1, 'chain:pitch')
  api.addDevice(project, 1, 'chain:timing')
  await desktop.open('midi')
  await settle()
  const listening = watchTracks(project)
  const [mixer] = deep('midi-channel-mixer')
  for (let i = 0; i < 4; i++) {
    await click(mixer, 'Remove Transpose')
    await click(mixer, 'Remove Timing')
    assert.equal(listening(), 1)
    await click(mixer, 'Undo remove Timing')
    assert.equal(listening(), 0)
    api.addDevice(project, 1, 'chain:pitch')
    await settle()
  }
})

test('undo opens the window of a strip effect again on its own strip', async t => {
  const { project, windows, api, desktop, deep, click, settle, uids, errors } = await desk(t)
  const [first, second] = [project.addAudioTrack(), project.addAudioTrack()]
  project.routeAudio(1, first)
  const uid = api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('midi')
  void windows.open(1, uid)
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  await click(mixer, 'Remove Equalizer')
  assert.deepEqual(uids(), [])
  project.routeAudio(1, second)
  await settle()
  await click(mixer, 'Undo remove Equalizer')
  assert.deepEqual(uids(), [uid])
  assert.deepEqual(errors, [])
})

test('undo opens nothing when the strip of the effect is gone', async t => {
  const { project, windows, api, desktop, deep, click, settle, uids, errors } = await desk(t)
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  const uid = api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('midi')
  void windows.open(1, uid)
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  await click(mixer, 'Remove Equalizer')
  project.removeAudioTrack(strip)
  await settle()
  assert.ok(!deep('button', mixer).some(b => b.textContent === 'Undo remove Equalizer'))
  assert.deepEqual(uids(), [])
  assert.deepEqual(errors, [])
})
