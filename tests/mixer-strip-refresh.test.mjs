import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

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
