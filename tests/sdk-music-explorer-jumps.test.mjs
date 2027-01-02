// Open the production desk. Check the control the keyboard and ring reach,
// including the case where two instances have the same field label.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { musicDesk } from './midi/desk-page.mjs'

async function workspace(t, setup = () => {}) {
  const { window, desk, api, errors } = musicDesk(t)
  const { project, shell, desktop } = desk
  const { document } = window
  const frame = () => new Promise(resolve => window.requestAnimationFrame(resolve))
  const active = () => {
    let item = document.activeElement
    while (item?.shadowRoot?.activeElement) item = item.shadowRoot.activeElement
    return item
  }
  const ring = () => document.querySelector('setting-spotlight')?.control
  setup(project, api)
  await desk.launcher.open('explorer')
  const explorer = shell.shadowRoot.querySelector('music-explorer')
  await explorer.updateComplete
  const saved = desk.documents.save()
  async function jump(...args) {
    document.querySelector('setting-spotlight')?.remove()
    explorer.visit(...args)
    for (let i = 0; i < 12 && !ring(); i++) await frame()
    assert.deepEqual(errors.map(e => e.message), [])
    assert.ok(ring()?.isConnected, 'visible jump target for ' + args.join(' / '))
    assert.equal(desk.documents.save(), saved, 'navigation preserves the song')
    return active()
  }
  return { desk, window, explorer, jump, shell, desktop, active, ring, saved, frame }
}

test('Explorer passes the local parameter from its single row link to the chosen device instance', async t => {
  let first, second
  const { window, explorer, frame, shell, desk, ring, active, saved } = await workspace(t, (p, api) => {
    p.addMidiTrack()
    p.addMidiTrack()
    first = api.addDevice(p, 1, 'chain:pitch')
    second = api.addDevice(p, 2, 'chain:pitch')
  })
  const root = explorer.shadowRoot
  const input = root.querySelector('search-field').shadowRoot.querySelector('input')
  input.value = 'MIDI 2 Transpose Pitch'
  input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
  await explorer.updateComplete
  const tree = root.querySelector('tree-view')
  await tree.updateComplete
  const row = await tree.showNode('2/' + second + '#semitones')
  const links = row.querySelectorAll('.action button')
  assert.equal(links.length, 1)
  links[0].click()
  for (let i = 0; i < 12 && !ring(); i++) await frame()
  assert.ok(desk.windows.idOf(2, second))
  assert.equal(desk.windows.idOf(1, first), undefined)
  assert.equal(desk.desktop.isOpen('midi'), false)
  const chain = shell.shadowRoot.querySelector('music-track-chain')
  assert.equal(chain.only, second)
  assert.equal(active(), chain.shadowRoot.querySelector('[data-control="semitones"] input'))
  assert.equal(ring(), active().closest('label'))
  assert.equal(desk.documents.save(), saved)
})

test('MIDI parameters, names and routing select the addressed channel and keyboard target', async t => {
  const { jump, shell, ring } = await workspace(t, p => {
    p.addMidiTrack()
    p.addMidiTrack()
  })
  const midi = () => shell.shadowRoot.querySelector('midi-channel-mixer')
  for (const key of ['volume', 'expression', 'pan', 'program']) {
    const item = await jump(2, undefined, undefined, undefined, key)
    assert.equal(midi().channel, 2)
    assert.equal(midi().parameter, key)
    assert.equal(item.closest('label').dataset.control, key)
    assert.equal(ring().closest('.strip').getAttribute('aria-label'), 'MIDI channel 2')
  }
  assert.equal((await jump(1, undefined, undefined, undefined, 'solo')).getAttribute('aria-label'), 'MIDI channel 1 solo')
  assert.equal((await jump(1, undefined, undefined, undefined, 'name')).type, 'text')
  await jump(1, undefined, undefined, undefined, 'midi-from')
  assert.equal(ring().label, 'MIDI channel 1 MIDI From')
})

test('Tape Out search reaches the single Main Tape To owner and follows live mixer assignments', async t => {
  const { active, desk, desktop, explorer, frame, jump, ring, saved, shell, window } =
    await workspace(t, p => p.addAudioTrack())
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  const root = explorer.shadowRoot
  const input = root.querySelector('search-field').shadowRoot.querySelector('input')
  input.value = 'Main Tape Out Four'
  input.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
  await explorer.updateComplete
  const tree = root.querySelector('tree-view')
  await tree.updateComplete
  const row = await tree.showNode('Master#tape-to')
  const links = row.querySelectorAll('.action button')
  assert.equal(links.length, 1)
  links[0].click()
  for (let i = 0; i < 12 && !ring(); i++) await frame()
  assert.equal(desktop.active, 'mixer')
  const main = shell.shadowRoot.querySelector('sound-mixer [slot="main-routing"] music-route-menu')
  assert.equal(ring(), main.choice(false))
  assert.equal(ring().label, 'Main Tape To')
  assert.equal(active(), ring().shadowRoot.querySelector('[role=combobox]'))
  assert.equal(desktop.isOpen('four'), false)
  explorer.width = 1100
  await explorer.go('Master#tape-to')
  main.dispatchEvent(new window.CustomEvent('route-choose', { detail: { id: '1' } }))
  await explorer.updateComplete
  const info = root.querySelector('.song-details[data-control="Master#tape-to"]')
  assert.equal(info.querySelector('[data-value="session"]').textContent, 'Tracks 1/2')
  assert.equal(info.querySelector('.restore, [data-value="song"], [data-value="default"], [data-value="origin"]'), null)
  const editor = root.querySelector('.control[data-id="Master#tape-to"] music-dropdown')
  assert.equal(editor.value, '1')
  editor.dispatchEvent(new window.CustomEvent('drop-choose', { detail: '0', bubbles: true, composed: true }))
  await explorer.updateComplete
  assert.equal(main.value, '0')
  assert.ok(!explorer.library.ids('~recent').includes('Master#tape-to'))
  assert.equal(desk.documents.save(), saved)
  const bus = desk.project.tracks.audio[0]
  await jump(bus, undefined, undefined, undefined, 'tape-to')
  assert.equal(ring().label, desk.project.audioLabel(bus) + ' Tape To')
  assert.equal(active(), ring().shadowRoot.querySelector('[role=combobox]'))
  assert.equal(desktop.isOpen('four'), false)
})

test('Audio routing, LFO, Sens0R processor, matrix and power each get their own spotlight', async t => {
  const { jump, shell, desktop, ring } = await workspace(t, p => {
    p.addAudioTrack()
    p.route({ key: 'audioMixFallsPan', bit: 16, lane: 0, amount: .4 })
    p.route({ key: 'audioMixFallsPan', bit: 2, amount: .5 })
  })
  await jump('Falls', undefined, undefined, undefined, 'audio-to')
  assert.equal(desktop.active, 'mixer')
  assert.match(ring().label, /Audio To$/)
  await jump(undefined, undefined, 'depthD', 'lfo')
  assert.equal(desktop.active, 'lfo')
  assert.equal(ring().param, 'depthD')
  await jump(undefined, undefined, 'audioMixFallsPan', 'lfo', undefined, 'modulation/lfo/B/destinations#audioMixFallsPan')
  assert.equal(ring().dataset.lane, 'B')
  await jump(undefined, undefined, 'chainAttack', 'sensor')
  assert.equal(ring().param, 'chainAttack')
  await jump(undefined, undefined, 'audioMixFallsPan', 'sensor')
  assert.equal(ring().dataset.edit, 'audioMixFallsPan')
  await jump(undefined, undefined, undefined, 'octopus', 'lane', 'modulation/octopus/mix/A#lane')
  assert.ok(ring().matches('.add'))
  await jump(undefined, undefined, undefined, 'envelopes', 'release', 'modulation/envelopes/70#release')
  assert.equal(desktop.active, 'envelopes')
  assert.equal(ring().label, 'Follower 3 Release')
  await jump(undefined, undefined, undefined, 'octopus', 'power')
  assert.equal(ring(), shell.shadowRoot.querySelector('#desktop-octopus soft-key[data-power]'))
  assert.equal(desktop.isOpen('midi'), false)
})

test('A PX step and a DRUMWELT pad jump address the selected step and pad without audition', async t => {
  let px, drum
  const { jump, shell } = await workspace(t, (p, api) => {
    p.addMidiTrack()
    p.sequence.setGenerator(1, { active: null, patches: {}, px: true })
    px = '1:px'
    drum = api.addDevice(p, 1, 'chain:legowelt')
  })
  const velocity = await jump(1, px, undefined, undefined, 'velocity4')
  assert.equal(velocity.closest('.cell').dataset.control, 'velocity4')
  const value = await jump(1, px, undefined, undefined, 'laneB-step7')
  const dial = value.getRootNode().host
  assert.equal(dial.label, 'Value %')
  assert.equal(dial.getRootNode().querySelector('.lane[data-selected]').getAttribute('aria-label'), 'Lane B')
  assert.equal(dial.getRootNode().querySelectorAll('.tools .fields panel-dial')[3].value, 7)
  const pad = await jump(1, drum, undefined, undefined, 'p7.cutoff')
  assert.equal(pad.closest('label').dataset.control, 'cutoff')
  const chain = [...shell.shadowRoot.querySelectorAll('music-track-chain')].find(c => c.only === drum)
  const face = chain.shadowRoot.querySelector('legowelt-drum').shadowRoot
  assert.equal(face.querySelector('[data-pad][aria-pressed=true]').dataset.pad, '7')
  assert.equal(face.querySelector('nav button[aria-pressed=true]').textContent.split(' ')[0], 'Filter')
  assert.ok(!face.querySelector('header [data-live]'))
})

test('A RIFFLE cell can be reached without switching the pattern’s saved lane', async t => {
  let uid
  const { jump, ring, desk } = await workspace(t, (project, api) => {
    project.addMidiTrack()
    uid = api.addDevice(project, 1, 'chain:riffle')
  })
  const pitch = await jump(1, uid, undefined, undefined, 'pitch-step-2')
  assert.equal(pitch.getAttribute('aria-label'), 'Pitch · Step 2')
  assert.equal(ring().dataset.control, 'pitch-step-2')
  const order = await jump(1, uid, undefined, undefined, 'left-step-1')
  assert.equal(order.getAttribute('aria-label'), 'Left order step 1')
  assert.equal(desk.desktop.isOpen('midi'), false)
})

test('Octopus goes to the second input’s envelope and the assigned arm’s amount without replacing the mix', async t => {
  const { jump } = await workspace(t, project => {
    project.addAudioTrack()
    const targets = [{ key: 'audioMixFallsPan', low: -50, high: 50, at: 50, home: 0, curve: 1.5 }]
    const sources = ['A', 'Manual'].map((lane, i) => ({
      lane, weight: 75, mute: false, attack: 50 * i, release: 0, manual: 50,
    }))
    const mix = { mode: 'Mix', solo: -1, bypass: false, sources }
    project.tune({ octopus: { source: 'octopusInput', targets, mix } })
  })
  const visit = (where, key) => jump(undefined, undefined, undefined, 'octopus', key, 'modulation/octopus/' + where + '#' + key)
  const attack = await visit('mix/B', 'attack')
  assert.equal(attack.getAttribute('aria-description'), 'Attack (ms)')
  assert.equal(attack.valueAsNumber, 50)
  assert.equal((await visit('arm1', 'curve')).valueAsNumber, 1.5)
  assert.equal((await visit('arm1', 'high')).valueAsNumber, 50)
})

test('A rotary switch, a menu and a filter dial beside its own switch can each be reached', async t => {
  let eq, avenue, mangrove
  const { jump, ring } = await workspace(t, (project, api) => {
    project.addMidiTrack()
    eq = api.addTo(project, 'Master', 'strip:EQ+')
    avenue = api.addTo(project, 'Master', 'strip:Avenue')
    mangrove = api.addDevice(project, 1, 'constellation:mangrove')
  })
  const tap = await jump('Master', eq, undefined, undefined, 'bass')
  assert.equal(tap.getAttribute('role'), 'combobox')
  assert.equal(ring().dataset.key, 'bass')
  const hz = await jump('Master', avenue, undefined, undefined, 'Lhp')
  assert.equal(hz.getAttribute('role'), 'slider')
  assert.equal(hz.getAttribute('aria-label'), 'L SC high pass')
  const on = await jump('Master', avenue, undefined, undefined, 'LhpOn')
  assert.equal(on.localName, 'button')
  const target = await jump(1, mangrove, undefined, undefined, 'to1')
  assert.equal(target.getAttribute('role'), 'combobox')
  assert.equal(ring().dataset.control, 'to1')
})
