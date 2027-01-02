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

test('PX19 is a single song window and opening or closing it leaves the desktop transport in place', async t => {
  const { desk, errors } = musicDesk(t)
  const { desktop, project, sequence, shell, transport } = desk
  project.addAudioTrack()
  const find = selector => descendants(shell, selector)
  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise(done => setTimeout(done))
    await shell.updateComplete
  }

  transport.seek(0.375)
  const cue = transport.position
  assert.equal(cue, 0.375)
  await desktop.open('px19')
  await desktop.open('px19')
  await settle()
  assert.ok(desktop.isOpen('px19'))
  assert.equal(desktop.isOpen('midi'), false)
  const windows = find('desktop-window#desktop-px19')
  const [panel] = find('music-px19')
  assert.equal(windows.length, 1)
  assert.ok(panel)
  assert.equal(find('music-px19').length, 1)
  assert.equal(descendants(panel, 'music-toolbar').length, 0)
  const toolbar = find('music-toolbar')
  assert.equal(toolbar.length, 1)
  sequence.setPx19({ on: false, mappings: [] })
  await settle()
  assert.equal(transport.position, cue)
  assert.equal(transport.playing, false)
  desktop.close('px19')
  await settle()
  assert.equal(desktop.isOpen('px19'), false)
  assert.equal(transport.position, cue)
  assert.equal(find('music-toolbar')[0], toolbar[0])
  assert.deepEqual(errors, [])
})
