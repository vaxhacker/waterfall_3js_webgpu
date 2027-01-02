// The window of Envelope Factory on a real desk: one row per envelope, the Map gesture and
// what a row says about the dials it moves.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

function descendants(root, selector) {
  return [
    ...(root.shadowRoot ? descendants(root.shadowRoot, selector) : []),
    ...Array.from(root.children).flatMap(el => [
      ...(el.matches(selector) ? [el] : []),
      ...descendants(el, selector),
    ]),
  ]
}

test('a row maps its envelope to a dial, shows it there, and lets it go again', async t => {
  const { desk, errors } = musicDesk(t)
  const { desktop, project, sequence, shell } = desk
  const pan = `audioMix${project.addAudioTrack()}Pan`
  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise(done => setTimeout(done))
    await shell.updateComplete
  }
  await desktop.open('envelopes')
  await settle()
  const [view] = descendants(shell, 'music-envelopes')
  const rows = () => [...view.shadowRoot.querySelectorAll('.row')]
  const named = (row, name) => row.querySelector(`[aria-label="${name}"]`)
  assert.equal(rows().length, 8)
  assert.equal(new Set(rows().map(row => row.getAttribute('style'))).size, 8, 'Every row has its own color')
  // No row is empty to start with, and none of them explains itself.
  assert.ok(rows().every(row => row.querySelector('music-dropdown').text))

  let map
  shell.addEventListener('map-sidechain', event => { map = event.detail })
  named(rows()[0], 'Map Envelope 1').click()
  assert.deepEqual([map.lane, map.name], [64, 'Envelope 1'])
  map.connect(pan)
  await settle()
  assert.equal(project.settings.chainLanes[pan], 64)
  assert.equal(rows()[0].querySelectorAll('.target').length, 1)
  assert.equal(rows().slice(1).flatMap(row => [...row.querySelectorAll('.target')]).length, 0)
  const edit = rows()[0].querySelector('.target button')
  assert.match(edit.textContent, /→/, 'both ends of its travel')
  edit.click()
  await settle()
  assert.ok(rows()[0].querySelector('sidechain-fields'))

  // Another row can take the same dial over. It then shows up there and nowhere else.
  named(rows()[4], 'Map Follower 1').click()
  map.connect(pan)
  await settle()
  assert.deepEqual(rows().map(row => row.querySelectorAll('.target').length), [0, 0, 0, 0, 1, 0, 0, 0])
  rows()[4].querySelector('.target .remove').click()
  await settle()
  assert.equal((project.settings.routes[pan] ?? 0) & 16, 0)
  assert.equal(view.shadowRoot.querySelectorAll('.target').length, 0)

  named(rows()[1], 'Shape Envelope 2').click()
  await settle()
  const dials = [...rows()[1].querySelectorAll('panel-dial')]
  // Velocity only belongs to notes, and this one starts on the bar.
  assert.deepEqual(dials.map(dial => dial.dataset.key), ['attack', 'hold', 'decay', 'sustain', 'release', 'curve'])
  dials[0].dispatchEvent(new view.ownerDocument.defaultView.CustomEvent('dial-input', { detail: 1000 }))
  await settle()
  assert.equal(sequence.envelopes.shapes[1].attack, 5000)
  desktop.close('envelopes')
  await settle()
  assert.deepEqual(errors, [])
})
