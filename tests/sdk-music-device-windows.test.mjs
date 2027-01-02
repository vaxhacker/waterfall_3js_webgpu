import { deferred } from './deferred.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { waveThread } from './transport/wave-worker.mjs'
import { openMenu } from './music-dropdown.mjs'
import { musicDesk } from './midi/desk-page.mjs'

/** What a person sees and presses, by window. */
async function desk(t, tracks = 1, options) {
  const all = musicDesk(t, options)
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
  const travel = (name = 'Undo') => click(deep('history-buttons[editing]')[0], name)
  const uids = () => deep('desktop-window[data-guest] music-track-chain').map(chain => chain.only ?? chain.bus ?? chain.channel)
  return { ...all, music, api, window, project, sequence, windows, desktop, shell, settle, deep, guests, button, click, travel, uids }
}

test('only the solid MIDI mixer skips blur behind its moving meters and playheads', async t => {
  const { desktop, settle, deep } = await desk(t)
  await desktop.open('mixer')
  const frame = id => deep(`desktop-window#desktop-${id}`)[0]
  for (let i = 0; i < 2; i++) {
    await desktop.open('midi')
    await settle()
    assert.ok(frame('midi').hasAttribute('opaque'))
    assert.equal(frame('mixer').hasAttribute('opaque'), false)
    desktop.close('midi')
    await settle()
    assert.equal(frame('midi'), undefined)
    assert.ok(frame('mixer').isConnected)
  }
})

test('From plays the chosen source immediately and No Input restores local playback', async t => {
  const { music, project, sequence, desktop, settle, deep, window } = await desk(t, 2)
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  sequence.setStep(1, 1, { note: 55, velocity: 90 })
  sequence.setStep(2, 1, { note: 67, velocity: 90 })
  await desktop.open('midi')
  await desktop.open('mixer')
  await settle()
  const choose = async (selector, id, point) => {
    const menu = deep('music-route-menu.' + selector)[1]
    assert.ok(menu, selector)
    menu.dispatchEvent(new window.CustomEvent('route-choose', { detail: { id, point } }))
    await settle()
  }
  await choose('midi-from', 'channel:1', 'post')
  await choose('source', a, 'pre')
  const saved = JSON.parse(music.documents.save())
  assert.deepEqual(saved.routing[1].feed, { source: 1, stage: 'channel', onStrip: true })
  assert.deepEqual(saved.stripFeeds[b], { bus: a, stage: 'pre' })
  assert.equal(sequence.tap(2, 'post')[0].note, 55)
  assert.equal(deep('mixer-channel-monitor, .switches .arm').length, 0)
  await choose('midi-from', '')
  await choose('source', '')
  assert.equal(sequence.tap(2, 'post')[0].note, 67)
  assert.equal(project.stripFeeds[b], undefined)
})

test('audio routing menus follow route changes but keep their readers across level edits', async t => {
  const { project, desktop, settle, deep } = await desk(t, 0)
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  project.setSend(a, 'A', -60)
  await desktop.open('mixer')
  await settle()
  const readers = () => deep('music-route-menu.source').map(menu => menu.rows)
  const before = readers()
  assert.ok(before.length >= 2)
  project.tune({ ['audioMix' + a + 'Dry']: -8, ['audioMix' + b + 'Pan']: 10 })
  await settle()
  assert.deepEqual(readers(), before)
  project.setSend(a, 'A', -12)
  await settle()
  const open = readers()
  assert.notEqual(open[0], before[0])
  project.setSend(a, 'A', -6)
  await settle()
  assert.deepEqual(readers(), open)
  project.listenTo(b, a, 'pre')
  await settle()
  const tapped = readers()
  assert.notEqual(tapped[0], open[0])
  project.renameAudio(1, 'Piano')
  await settle()
  assert.notEqual(readers()[0], tapped[0])
})

test('PGM follows WF-33 between tracks on both MIDI strips', async t => {
  const { project, api, desktop, settle, deep } = await desk(t, 2)
  api.addDevice(project, 1, 'chain:glassfin')
  await desktop.open('midi')
  await settle()
  project.sequence.selectChannel(1)
  await settle()
  const dials = () => deep('.knob input[aria-label$=" program" i]')
  assert.equal(dials().length, 0)
  project.receive('Wf33', 1)
  await settle()
  assert.equal(dials().length, 2, dials().map(d => d.getAttribute('aria-label')).join(','))
  project.receive('Wf33', 2)
  await settle()
  assert.equal(dials().length, 1)
  assert.match(dials()[0].getAttribute('aria-label'), /channel 2/)
})

test('a muted playing track keeps its mute key and omits the silence explanation', async t => {
  const { music, sequence, desktop, deep, settle } = await desk(t)
  Object.defineProperty(music.transport, 'playing', { value: true, configurable: true })
  sequence.setChannel(1, { mute: true })
  await desktop.open('midi')
  await settle()
  assert.ok(deep('button[aria-label*="mute" i][aria-pressed=true]').length)
  assert.deepEqual(deep('.rackbar .reason').map(el => el.textContent.trim()).filter(Boolean), [])
})

test('Trillionaire shows the register from either control and freezes only the display', async t => {
  const { window, music, sequence, settle, deep, errors } = await desk(t)
  const panel = window.document.createElement('music-generator')
  Object.assign(panel, { model: 'zillion', transport: music.transport, sequence })
  window.document.body.append(panel)
  sequence.setGenerator(1, { active: 'zillion', patches: {} })
  await settle()
  const original = sequence.generator(1)
  const lcd = deep('.zl-display', panel)[0]
  const toggle = deep('.zl-pull', panel)[0]
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  lcd.click()
  await settle()
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')
  const display = deep('music-bit-display', panel)[0]
  const cells = () => deep('.cell', display)
  assert.equal(cells().length, 32)
  assert.match(deep('.inputs', display)[0].textContent, /C01/)
  const freeze = deep('button', display)[0]
  freeze.click()
  await settle()
  deep('button.mode', panel).find(button => button.getAttribute('aria-label') === 'Theme').click()
  await settle()
  assert.equal(display.frame.field, 'Theme')
  assert.equal(deep('.inputs strong', display)[0].textContent, 'Melody')
  freeze.click()
  await settle()
  assert.equal(deep('.inputs strong', display)[0].textContent, 'Theme')
  assert.deepEqual(cells().flatMap((cell, i) => cell.hasAttribute('data-source') ? [i + 1] : []), [5, 9])
  display.frame = { ...display.frame, word: 0x80000001 }
  await display.updateComplete
  assert.deepEqual(cells().flatMap((cell, i) => cell.dataset.bit === '1' ? [i + 1] : []), [1, 32])
  assert.match(deep('.heading', display)[0].textContent, /80000001/)
  freeze.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }))
  await settle()
  assert.equal(lcd.getAttribute('aria-expanded'), 'false')
  toggle.click()
  await settle()
  assert.equal(lcd.getAttribute('aria-expanded'), 'true')
  toggle.click()
  await settle()
  assert.equal(deep('music-bit-display', panel).length, 0)
  assert.deepEqual(sequence.generator(1), original)
  assert.deepEqual(errors, [])
  panel.remove()
})

test('Trillionaire announces saved values and listens once on its own channel while enabled', async t => {
  const { music, sequence, window, settle, deep, button, click, errors } = await desk(t, 2)
  const panel = window.document.createElement('music-generator')
  Object.assign(panel, { model: 'zillion', channel: 1, transport: music.transport, sequence })
  window.document.body.append(panel)
  sequence.setGenerator(1, { active: 'zillion', patches: {} })
  await settle()
  const keys = music.controls.keys
  const first = () => deep('music-key', panel)[0]
  await click(panel, 'Direction')
  assert.match(first().label, /Direction 1.*Forward/)
  first().click()
  await settle()
  assert.match(first().label, /Direction 1.*Reverse/)
  await click(panel, 'Cycle')
  assert.match(deep('music-key', panel)[3].label, /Slot 4.*16b/)
  await click(panel, 'Root')
  const root = () => sequence.generator(1).patches.zillion.x
  await click(panel, 'Listen')
  keys.setTarget(2)
  keys.press('note:58', 100)()
  assert.equal(root(), 36)
  keys.setTarget(1)
  keys.press('note:61', 100)()
  assert.equal(root(), 61)
  keys.press('note:62', 100)()
  assert.equal(root(), 61)
  sequence.setGenerator(1, { ...sequence.generator(1), active: null })
  await settle()
  assert.equal(button(panel, 'Listen').disabled, true)
  assert.deepEqual(errors, [])
  panel.remove()
})

test('the standalone generator leaves the stored cards when choosing a preset', async t => {
  const { music, sequence, window, settle, deep } = await desk(t)
  const panel = window.document.createElement('music-generator')
  Object.assign(panel, { model: 'lockstep', transport: music.transport, sequence })
  window.document.body.append(panel)
  sequence.setGenerator(1, { active: 'lockstep', patches: {} })
  await settle()
  assert.ok(!deep('button, music-key', panel).some(key => /export|download/i.test(key.textContent)))
  deep('button', panel).find(key => key.textContent.trim() === 'Store').click()
  await settle()
  const card = () => sequence.generator(1).patches.lockstep.card1_0
  const saved = card()
  assert.ok(saved)
  deep('.patches music-key', panel)[1].click()
  await settle()
  assert.equal(card(), saved)
  assert.doesNotMatch(panel.shadowRoot.textContent, /Cards clear/)
})

test('Conduit has a single Send switch with On and Off', async t => {
  const { project, api, windows, settle, deep, guests, sequence } = await desk(t)
  const uid = api.addDevice(project, 1, 'chain:conduit')
  void windows.open(1, uid)
  await settle()
  const view = guests()[0]
  const send = () => deep('music-dropdown', view).find(el => el.label === 'Conduit Send')
  assert.equal(send().text, 'On')
  assert.ok(!deep('button', view).some(b => /Arm send|Send armed/i.test(b.textContent)))
  deep('.field', send())[0].click()
  await settle()
  deep('[role=option]', send())[0].click()
  await settle()
  assert.equal(send().text, 'Off')
  assert.equal(sequence.chain(1).patches.conduit.enabled, 0)
  assert.doesNotMatch(deep('.cd-foot', view)[0].textContent, /Disarmed/)
})

for (const [key, action] of [
  ['generator:springheads', 'Clear bank'],
  ['constellation:spawning', 'New pool'],
  ['constellation:longrapids', 'Copy reel'],
  ['constellation:headwater', 'Print LFO'],
]) test('toolbar Undo and Redo cover ' + action + ' without confirmation', async t => {
  const all = await desk(t)
  const { project, window, api, windows, guests, deep, click, travel, settle } = all
  const uid = api.addDevice(project, 1, key)
  void windows.open(1, uid)
  await settle()
  const view = guests()[0]
  let questions = 0
  window.confirm = () => { questions++; return false }
  const before = song(all)
  if (action === 'Copy reel') {
    const menu = deep('music-dropdown', view).find(el => el.label.startsWith('Copy reel'))
    deep('.field', menu)[0].click()
    await settle()
    deep('[role=option]', menu).find(el => el.dataset.id === 'B').click()
    await settle()
  } else await click(view, action)
  assert.equal(questions, 0)
  const edited = song(all)
  assert.ok(edited !== before, 'The button changed the device')
  await travel()
  assert.ok(song(all) === before, 'Undo restored the whole song')
  await travel('Redo')
  assert.ok(song(all) === edited, 'Redo restored the exact result')
})

test('each WaterfallScript example runs on one click without the keyboard hint', async t => {
  const { desktop, deep, settle } = await desk(t, 0)
  await desktop.open('script')
  await settle()
  const examples = deep('.music-script .examples button')
  assert.equal(examples.length, 6)
  for (const [i, example] of examples.entries()) {
    example.click()
    await settle()
    const results = deep('.music-script article')
    assert.equal(results.length, i + 1)
    assert.equal(results[0].querySelector('code').textContent, example.textContent)
    assert.ok(!results[0].querySelector('pre[data-error]'), example.textContent)
  }
  assert.equal(deep('.music-script > small').length, 0)
})

test('WaterfallScript terminals keep prompt state, scope and panels while sharing the song', async t => {
  const { music, desktop, deep, settle, window, click, errors } = await desk(t)
  const run = source => music.script.run(source)
  const input = () => deep('textarea', deep('command-prompt')[0])[0]
  const type = async text => {
    input().value = text
    input().dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
  }
  const key = async key => {
    input().dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await settle()
  }
  const enter = async code => { await type(code); await key('Enter') }
  const pick = name => click(music.shell, name)
  await desktop.open('script')
  await settle()
  await enter('let own = 128; clock(own).tempo')
  await type('unsent')
  input().setSelectionRange(2, 4)
  await pick('New terminal after Terminal 1')
  assert.equal(input().value, '')
  assert.equal(run('clock().tempo'), '128')
  assert.throws(() => run('own'))
  await enter('let own = 175; clock(own).tempo')
  assert.equal(music.automation.run('own'), '175')
  assert.ok((await music.automation.call('music_run_script', { source: 'own' })).error)
  await type('channe')
  await key('Tab')
  assert.equal(input().value, 'channel')
  await pick('Move tabs to bottom')
  await pick('Terminal appearance')
  await pick('Amber')
  await pick('Terminal appearance')
  await pick('Terminal 1')
  assert.deepEqual([input().value, input().selectionStart, input().selectionEnd], ['unsent', 2, 4])
  assert.equal(run('own'), '128')
  assert.equal(run('clock().tempo'), '175')
  input().setSelectionRange(6, 6)
  await key('ArrowUp')
  assert.match(input().value, /let own/)
  await key('ArrowDown')
  assert.equal(input().value, 'unsent')
  await pick('Close Terminal 2')
  await pick('Reopen Terminal 2')
  assert.equal(input().value, 'channel')
  assert.equal(music.script.terminals.selected.appearance.scheme, 'Amber')
  desktop.close('script')
  await settle()
  await desktop.open('script')
  await settle()
  assert.equal(input().value, 'channel')
  assert.equal(deep('movable-tabs')[0].edge, 'bottom')
  await enter('function raise() {')
  assert.match(input().value, /\n  $/)
  await enter('clock(160); track(0)')
  assert.equal(input().value, 'clock(160); track(0)')
  assert.equal(run('clock().tempo'), '175')
  await enter('tabs(label("First"),button("Center", () => channel(1,{pan:64})))')
  assert.equal(deep('script-panel').length, 1)
  run('channel(1,{pan:12})')
  await type('my draft')
  await pick('Center')
  deep('script-panel')[0].shadowRoot.querySelector('button.action').click()
  await settle()
  assert.equal(run('channel(1).pan'), '64')
  assert.equal(input().value, 'my draft')
  await enter('clear()')
  assert.equal(deep('.music-script article').length, 0)
  assert.equal(run('own'), '175')
  await enter('reset()')
  assert.equal(run('vars()'), '[]')
  await key('ArrowUp')
  assert.equal(input().value, '')
  await pick('Terminal 1')
  assert.equal(run('own'), '128')
  await enter('tabs(slider("audioWf33X"), select("audioWf33Sound"))')
  assert.equal(deep('script-panel').length, 1)
  await pick('Terminal 2')
  const other = JSON.parse(music.documents.save())
  other.tempo = 143
  music.documents.load(JSON.stringify(other))
  await settle()
  await pick('Terminal 1')
  assert.equal(deep('script-panel').length, 0)
  assert.equal(run('clock().tempo'), '143')
  assert.deepEqual(errors, [])
})

test('WaterfallScript completes the published vocabulary and runs bounded desk edits', async t => {
  const { music, project } = await desk(t, 0)
  const script = music.script
  const run = code => script.run(code)
  const complete = line => script.complete(line, line.length)
  assert.equal(complete('set_channel({vol').agreed, 'volume')
  assert.equal(complete('channel(1,{exp').agreed, 'expression')
  assert.equal(complete('step(1,1,{rel').agreed, 'releaseVelocity')
  assert.equal(complete('step(1,1,{"rel').agreed, 'releaseVelocity"')
  assert.equal(complete('set_step({rel').agreed, 'releaseVelocity')
  assert.equal(complete('add_track({kind:"mid').agreed, 'midi"')
  assert.equal(complete('get("audioWf33X').agreed, 'audioWf33X"')
  assert.equal(complete('receive("Wf3').agreed, 'Wf33"')
  assert.equal(complete('help("set_cha').agreed, 'set_channel"')
  assert.ok(!JSON.parse(run('help()')).includes('set_app'))
  assert.ok(!complete('set_ap').options.some(x => x.text === 'set_app'))
  run('let localValue = 19')
  assert.equal(complete('localVa').agreed, 'localValue')
  assert.match(run('source("localValue")'), /19/)
  assert.equal(run('print(localValue); console.log("ok"); localValue+1'), '19\nok\n20')
  assert.throws(() => run('forget("localValue"); clock(141); button("bad", clock(142))'))
  assert.equal(run('localValue'), '19')
  assert.equal(run('clock().tempo'), '120')
  assert.equal(run('select("audioWf33Sound")'), '[select panel]')
  assert.throws(() => run('select("audioWf33X")'))
  assert.throws(() => run('slider("flow")'))
  assert.throws(() => run('slider("audioTempo")'))
  assert.throws(() => run('clock(80); add_track({kind:"midi"})'))
  assert.equal(project.tracks.midi.length, 0)
  assert.equal(run('clock().tempo'), '120')
  const addGlassfin = () => run('add_device({channel:1,key:"chain:glassfin"})')
  assert.throws(addGlassfin, /No such MIDI track/)
  run('add_track({kind:"midi"})')
  await Promise.resolve()
  assert.equal(run('step(1,1,{releaseVelocity:0}).releaseVelocity'), '0')
  assert.equal(run('step(1,1).releaseVelocity'), '0')
  assert.throws(() => run('add_device({channel:1,key:"missing"})'), /Unknown device/)
  addGlassfin()
  await Promise.resolve()
  addGlassfin()
  await Promise.resolve()
  const twins = () => JSON.parse(run('devices({channel:1})')).filter(d => d.key === 'chain:glassfin')
  assert.equal(twins().length, 2)
  const [device, second] = twins()
  assert.notEqual(device.uid, second.uid)
  run('bypass_device({channel:1,uid:"' + device.uid + '",bypassed:true})')
  await Promise.resolve()
  const bypass = () => JSON.parse(run('devices({channel:1})')).find(d => d.uid === device.uid).bypassed
  assert.equal(bypass(), true)
  assert.equal(twins().find(d => d.uid === second.uid).bypassed, false)
  run('undo()')
  assert.equal(bypass(), false)
  run('redo()')
  assert.equal(bypass(), true)
  assert.equal(run('set({audioWf33X: 17}); describe("audioWf33X").value'), '17')
  assert.equal(run('audioWf33X()'), '17')
  assert.throws(() => run('audioWf33X(3); reset(); while(true) {}'))
  assert.equal(run('localValue'), '19')
  assert.equal(run('audioWf33X()'), '17')
  for (let i = 1; i < 10; i++) script.terminals.apply({action: 'add'})
  assert.equal(script.terminals.items.length, 8)
  assert.equal(script.terminals.canAdd, false)
})

test('W/UX follows the page theme and display scale without changing the embedded desk or song', async t => {
  const { shell, api, window, deep } = await desk(t, 0)
  assert.equal(shell.hasAttribute('data-wux'), false)
  const queries = new Set()
  window.matchMedia = media => ({
    addEventListener: (_, fn) => { if (media.startsWith('(resolution:')) queries.add(fn) },
    removeEventListener: (_, fn) => queries.delete(fn),
  })
  const page = api.mountWaterfallMusic(window.document.body, { page: true, initialApp: false })
  const deskFrame = page.shell
  try {
    const song = page.documents.save()
    assert.equal(deskFrame.dataset.wux, 'steel')
    assert.equal(queries.size, 1)
    const art = () => deskFrame.style.getPropertyValue('--wux-bands')
    const initial = art()
    assert.match(initial, /image\/svg\+xml/)
    window.devicePixelRatio = 1.25
    for (const draw of [...queries]) draw()
    assert.notEqual(art(), initial)
    assert.equal(queries.size, 1)
    await page.desktop.open('midi')
    await page.desktop.open('interface')
    await deskFrame.updateComplete
    const mixer = deep('#desktop-midi', deskFrame)[0]
    const tuning = deep('interface-studio', deskFrame)[0]
    const choose = async theme => {
      tuning.dispatchEvent(new window.CustomEvent('tune', { detail: { theme } }))
      await deskFrame.updateComplete
    }
    const width = mixer.style.getPropertyValue('--desktop-width')
    assert.equal(width, '1216px')
    await choose('Mac OS 9 Platinum')
    assert.equal(deskFrame.dataset.wux, 'platinum')
    assert.equal(mixer.style.getPropertyValue('--desktop-width'), width)
    await choose('Windows 95')
    assert.equal(deskFrame.hasAttribute('data-wux'), false)
    assert.equal(queries.size, 0)
    await choose('Mac OS 9 Platinum')
    assert.equal(queries.size, 1)
    assert.equal(page.documents.save(), song)
    assert.equal(shell.hasAttribute('data-wux'), false)
  } finally {
    page.close()
  }
  assert.equal(queries.size, 0)
})

test('About WaterfallMusic opens one local credit window without changing the song', async t => {
  const { shell, desktop, music, click, deep, settle, errors } = await desk(t, 0)
  const before = music.documents.save()
  const about = () => deep('#desktop-about music-about')
  await click(shell, 'About WaterfallMusic')
  assert.equal(desktop.active, 'about')
  assert.equal(about().length, 1)
  const [panel] = about()
  const images = deep('img', panel)
  assert.deepEqual(images.map(img => img.alt), [
    'Waterfall Co.', 'Waterfall Co. Computing Systems Division', 'Waterfall “Casa Verde” Labs',
    'Waterfall Audio Laboratories', 'WATERFALL HEAVY INDUSTRIES LTD.', 'Waterfall Lithography Group',
    'W/UX Graphics System 4.2', 'WaterfallACE',
  ])
  for (const image of images) assert.match(image.src, /^data:image\/svg\+xml,/)
  await click(panel, 'Company history…')
  assert.match(deep('section:not([inert])', panel)[0].textContent,
    /Algorithmic and WASM assistance provided by WaterfallACE,\s+Association of Computing Excellence, Waterfall Co\./)
  await click(panel, 'Release credits')
  await click(panel, 'OK')
  assert.equal(desktop.isOpen('about'), false)
  await music.launcher.open('about')
  await settle()
  assert.equal(about().length, 1)
  await click(shell, 'Close About WaterfallMusic')
  assert.equal(about().length, 0)
  assert.equal(music.documents.save(), before)
  assert.ok(music.project.audio.context == null)
  assert.deepEqual(errors, [])
})

test('SPECTRASCOPE keeps the desktop button without the caption', async t => {
  const { desktop, deep, settle, button } = await desk(t, 0)
  await desktop.open('spectra')
  await settle()
  const [panel] = deep('#desktop-spectra')
  button(panel, 'Show on desktop')
  assert.equal(deep('.patch > small', panel).length, 0)
})

test('SPECTRASCOPE restores the picture it replaced, including Phosphor', async t => {
  const { music, desktop, shell, click, window } = await desk(t, 0, () => ({
    page: true, initialApp: false, pictures: { Ice: 'ice.webp' },
  }))
  const { wallpaper } = music
  // jsdom has no image decoder for the restored toolbar glass.
  window.HTMLImageElement.prototype.decode = async () => {}
  assert.deepEqual([...wallpaper.choices].slice(-2), ['Phosphor', 'SPECTRASCOPE'])
  await desktop.open('spectra')
  wallpaper.show('Ice')
  await click(shell, 'Show on desktop')
  await click(shell, 'Restore desktop picture')
  assert.equal(wallpaper.current, 'Ice')
  wallpaper.show('Phosphor')
  assert.equal(wallpaper.current, 'Phosphor')
  await click(shell, 'Show on desktop')
  assert.equal(wallpaper.current, 'SPECTRASCOPE')
  wallpaper.show('SPECTRASCOPE')
  await click(shell, 'Restore desktop picture')
  assert.equal(wallpaper.current, 'Phosphor')
})

test('Phosphor stays on the desk while the picker closes and never edits the song', async t => {
  const { music, window, desktop, shell, deep, click, settle, errors } = await desk(t, 0, () => ({
    page: true, initialApp: false,
  }))
  const song = music.documents.save()
  await desktop.open('wallpaper')
  await click(shell, 'Phosphor')
  const stage = deep('phosphor-visualizer.backdrop')[0]
  const canvas = deep('canvas', stage)[0]
  assert.ok(canvas.hasAttribute('inert'))
  const menu = deep('.phosphor-controls music-dropdown')[0]
  assert.equal(menu.getRootNode().activeElement, menu)
  const next = (await openMenu(menu)).find(item => item.dataset.id !== menu.value)
  next.click()
  await settle()
  assert.equal(menu.value, next.dataset.id)
  await click(shell, 'Pause motion')
  desktop.close('wallpaper')
  await settle()
  assert.equal(deep('canvas', deep('phosphor-visualizer.backdrop')[0])[0], canvas)
  assert.equal(deep('.phosphor-controls').length, 0)
  assert.deepEqual(JSON.parse(window.localStorage.getItem('waterfallmusic.desktop.v1')).phosphor,
    { look: menu.value, paused: true })
  await desktop.open('wallpaper')
  await click(shell, 'Resume motion')
  await click(shell, 'Waterfall')
  assert.equal(deep('phosphor-visualizer.backdrop, .phosphor-controls').length, 0)
  desktop.close('wallpaper')
  await settle()
  assert.equal(music.documents.save(), song)
  assert.ok(music.project.audio.context == null)
  assert.deepEqual(errors, [])
})

test('SPECTRASCOPE restores a saved Phosphor look and pause state after reopening', async t => {
  const { api, music, window, button } = await desk(t, 0)
  const key = 'waterfallmusic.desktop.v1'
  const phosphor = { look: 'Velvet loop', paused: true }
  const saved = JSON.stringify({ picture: 'SPECTRASCOPE', still: 'Phosphor', phosphor })
  window.localStorage.setItem(key, saved)
  music.wallpaper.show('Phosphor')
  assert.equal(window.localStorage.getItem(key), saved)
  music.wallpaper.show('Waterfall')
  const page = api.mountWaterfallMusic(window.document.body, { page: true, initialApp: false })
  try {
    assert.equal(page.wallpaper.current, 'SPECTRASCOPE')
    await page.desktop.open('spectra')
    button(page.shell, 'Restore desktop picture').click()
    await page.shell.updateComplete
    assert.equal(page.wallpaper.current, 'Phosphor')
    assert.deepEqual(JSON.parse(window.localStorage.getItem(key)).phosphor, phosphor)
  } finally {
    page.close()
  }
})

test('SPECTRASCOPE cannot save itself as the picture to restore', async t => {
  const { api, window, button } = await desk(t, 0)
  window.localStorage.setItem('waterfallmusic.desktop.v1', JSON.stringify({
    picture: 'SPECTRASCOPE', still: 'SPECTRASCOPE',
  }))
  const page = api.mountWaterfallMusic(window.document.body, { page: true, initialApp: false })
  try {
    await page.desktop.open('spectra')
    button(page.shell, 'Restore desktop picture').click()
    await page.shell.updateComplete
    assert.equal(page.wallpaper.current, 'Waterfall')
  } finally {
    page.close()
  }
})

test('duplicate input strip names show the channel in the field and in each option', async t => {
  const { api, project, windows, settle, deep, guests } = await desk(t)
  project.renameAudio(1, 'Keys')
  project.renameAudio(2, 'Keys')
  const uid = api.addDevice(project, 1, 'constellation:headwater')
  void windows.open(1, uid)
  await settle()
  const menu = () => deep('music-dropdown', guests()[0]).find(el => el.label === 'Input strip')
  for (const [id, number] of [['Field', '02'], ['Falls', '01']]) {
    deep('.field', menu())[0].click()
    await settle()
    const option = deep('[role=option]', menu()).find(el => el.dataset.id === id)
    const name = 'Keys · Audio ' + number
    assert.equal(option.getAttribute('aria-label'), name)
    option.click()
    await settle()
    assert.equal(project.constellation.headwater.source, id)
    assert.equal(menu().text, name)
  }
})

test('Escape cancels a Rapids digit edit and keeps its window open', async t => {
  const { project, api, windows, settle, guests, deep, click, window } = await desk(t)
  const uid = api.addDevice(project, 1, 'constellation:longrapids')
  void windows.open(1, uid)
  await settle()
  const [view] = guests()
  await click(view, 'Digits')
  const [first] = deep('input[aria-label="Step 1 value in percent"]', view)
  first.focus()
  const before = first.value
  first.value = '321'
  const event = new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true })
  first.dispatchEvent(event)
  await settle()
  assert.equal(first.value, before)
  assert.ok(event.defaultPrevented)
  assert.equal(guests()[0], view)
})

test('Escape gives up what was typed in any field of a device, and the next one closes its window', async t => {
  const { project, api, windows, settle, guests, deep, window } = await desk(t)
  for (const [key, label, text] of [
    ['generator:splitcurrent', 'Transpose A slot 1', '7'],
    ['generator:luckycrate', 'Kit to recall', 'abc'],
    ['strip:EQ+', 'Bass · Lift exact', '6'],
    ['strip:Avenue', 'L Input value', '3'],
    // This one edits the sound with every digit.
    ['chain:onewave', 'Attack', '40'],
    // This one puts its number back by itself and lets the key through.
    ['constellation:threeweirs', 'Reel 2 Length steps value', '5'],
    ['constellation:trailglass', 'Path 1 name', 'Draft'],
  ]) {
    const uid = api.addTo(project, 1, key)
    await settle()
    const device = () => api.devicesOn(project, 1).find(d => d.uid === uid)
    void windows.open(device().bus ?? 1, uid)
    await settle()
    const [view] = guests()
    const fields = deep('input[type=number], input[type=text]', view)
    const field = fields.find(el => el.getAttribute('aria-label') === label)
    assert.ok(field, key + ' has ' + fields.map(el => el.getAttribute('aria-label')).join(', '))
    const before = field.value, patch = JSON.stringify(device().settings.read())
    const send = (type, more) => {
      const event = new window.Event(type, { bubbles: true, composed: true, cancelable: true })
      field.dispatchEvent(Object.assign(event, more))
      return event
    }
    const giveUp = async () => {
      const event = send('keydown', { key: 'Escape' })
      await settle()
      return event.defaultPrevented
    }
    field.focus()
    // What a browser sends for typed text.
    send('beforeinput', { inputType: 'insertText' })
    field.value = text
    send('input')
    await settle()
    assert.ok(await giveUp(), key)
    assert.equal(field.value, before, key)
    assert.equal(JSON.stringify(device().settings.read()), patch, key)
    assert.deepEqual(guests(), [view], key + ' stays open')
    // Enter in an untouched field only announces a change.
    send('beforeinput', { inputType: 'insertLineBreak' })
    await giveUp()
    assert.deepEqual(guests(), [], key + ' closes')
    api.takeOff(device())
    await settle()
  }
})

test('Escape keeps a value that came from elsewhere while a number was typed', async t => {
  const { project, api, windows, settle, guests, deep, window } = await desk(t)
  const uid = api.addTo(project, 1, 'chain:onewave')
  await settle()
  const { settings } = api.devicesOn(project, 1).find(d => d.uid === uid)
  let field
  const open = async () => {
    void windows.open(1, uid)
    await settle()
    field = deep('input[type=number]', guests()[0]).find(el => el.getAttribute('aria-label') === 'Attack')
    field.focus()
  }
  await open()
  const send = (type, more) => field.dispatchEvent(Object.assign(new window.Event(type, { bubbles: true, composed: true, cancelable: true }), more))
  const type = async (text, pause = settle) => {
    send('beforeinput', { inputType: 'insertText' })
    field.value = text
    send('input')
    await pause()
  }
  // Another edit can come before the page has drawn the one that was typed.
  const atOnce = () => Promise.resolve()
  const giveUp = async () => {
    send('keydown', { key: 'Escape' })
    await settle()
    return [field.value, settings.read()[key], guests().length]
  }
  const before = settings.read(), old = field.value
  await type('40')
  const key = Object.keys(before).find(key => settings.read()[key] === 40 && before[key] !== 40)
  // The field writes 7 for 07 by itself, and that is still what was typed.
  await type('07')
  assert.equal(field.value, '7')
  assert.deepEqual(await giveUp(), [old, before[key], 1])
  await type('40')
  settings.write({ [key]: 60 })
  await settle()
  assert.equal(field.value, '60')
  // What is typed after that gives way to 60, not to the number before it.
  await type('80')
  assert.deepEqual(await giveUp(), ['60', 60, 1])
  await type('40', atOnce)
  settings.write({ [key]: 70 })
  await settle()
  await type('80')
  assert.deepEqual(await giveUp(), ['70', 70, 1])
  for (const pause of [settle, atOnce]) for (const value of [60, 70]) {
    await type('40', pause)
    settings.write({ [key]: value })
    await settle()
    // Nothing typed is left, so the window closes as it does over any other field.
    assert.deepEqual(await giveUp(), [String(value), value, 0])
    await open()
  }
})

test('a turn of the wheel is one step of Undo for each control, until it rests', async t => {
  const { music, project, sequence, desktop, settle, deep, window } = await desk(t)
  void desktop.open('midi')
  await settle()
  const { history } = music
  const steps = () => history.trail(history.line.at).length
  const rest = () => new Promise(done => setTimeout(done, 340)) // A little over the 300 ms of the desk.
  const turn = async (el, notches) => {
    el.focus()
    for (let i = 0; i < notches; i++) {
      el.dispatchEvent(new window.WheelEvent('wheel', { deltaY: -100, bubbles: true, composed: true, cancelable: true }))
      await settle()
    }
  }
  const swing = deep('drag-number').find(el => el.label === 'Swing').shadowRoot.querySelector('input')
  const pan = deep('input[type=range]').find(el => el.getAttribute('aria-label') === 'MIDI channel 1 Pan')
  await rest()
  const start = steps(), center = pan.value
  await turn(swing, 5)
  await rest()
  const swung = project.settings.audioSwing
  assert.ok(swung > 0)
  assert.equal(steps(), start + 1, 'Swing')
  // Another control begins a step of its own, without a rest between them.
  await turn(pan, 6)
  const panned = pan.value
  assert.notEqual(panned, center)
  await turn(swing, 2)
  await rest()
  assert.equal(steps(), start + 3, 'Pan, then Swing')
  const undo = async () => {
    history.undo()
    await settle()
    return [project.settings.audioSwing, pan.value]
  }
  assert.deepEqual(await undo(), [swung, panned])
  assert.deepEqual(await undo(), [swung, center])
  assert.deepEqual(await undo(), [0, center])
  // The same dial after a rest is a new edit.
  for (const edits of [1, 2]) {
    await turn(pan, 2)
    await rest()
    assert.equal(steps(), start + edits)
  }
  // A wheel that only scrolls holds back no other edit.
  await turn(deep('desktop-window')[0], 1)
  sequence.clock(99)
  await settle()
  sequence.clock(98)
  await settle()
  assert.equal(steps(), start + 4)
})

/** The numbers of the toolbar, turned with the wheel. Each is the field, how to read the song, and the steps of Undo. */
async function turning(t, label) {
  const { music, project, sequence, desktop, settle, deep, window } = await desk(t)
  void desktop.open('midi')
  await settle()
  const { history } = music
  const el = deep('drag-number').find(el => el.label === label).shadowRoot.querySelector('input')
  const read = () => label === 'Swing' ? project.settings.audioSwing : sequence.tempo
  const from = read()
  const send = async (kind, type, more) => {
    el.dispatchEvent(new window[kind](type, { bubbles: true, composed: true, cancelable: true, ...more }))
    await settle()
  }
  const all = {
    history,
    el,
    from,
    send,
    steps: () => history.trail(history.line.at).length,
    rest: () => new Promise(done => setTimeout(done, 340)), // A little over the 300 ms of the desk.
    /** The song and the field both say so, counted from the number at the start. */
    shows: (value, what) => assert.deepEqual([read() - from, Number(el.value) - from], [value, value], label + ': ' + what),
    notch: async () => {
      el.focus()
      await send('WheelEvent', 'wheel', { deltaY: -100 })
    },
    key: async key => {
      for (const type of ['keydown', 'keyup']) await send('KeyboardEvent', type, { key, code: key })
    },
    undo: async () => {
      history.undo()
      await settle()
    },
  }
  await all.rest()
  return all
}

// Swing changes the song with every notch. The tempo waits for the end of the turn.
for (const label of ['Swing', 'BPM']) test('a key after the wheel is a step of its own in ' + label, async t => {
  const { el, from, send, steps, rest, shows, notch, key, undo } = await turning(t, label)
  const start = steps()
  for (const [name, way] of [['ArrowUp', 1], ['ArrowDown', -1]]) {
    await notch()
    await key(name)
    shows(1 + way, 'a notch, then ' + name)
    await rest()
    assert.equal(steps(), start + 2)
    await undo()
    shows(1, 'without the key')
    await undo()
    shows(0, 'without the notch')
  }
  await notch()
  await send('KeyboardEvent', 'keydown', { key: '4' })
  el.value = String(from + 40)
  await send('Event', 'input')
  await key('Enter')
  shows(40, 'a notch, then a number')
  await undo()
  shows(1, 'without the number')
  await undo()
  // Escape takes the whole turn back. A setting of the studio also moves the clock of
  // the LFOs, and that one step can stay.
  await notch()
  await notch()
  await key('Escape')
  await rest()
  shows(0, 'a turn, then Escape')
  assert.ok(steps() - start <= (label === 'Swing' ? 1 : 0))
})

for (const label of ['Swing', 'BPM']) test('Undo in the middle of a turn of the wheel leaves no number of it in ' + label, async t => {
  const { history, rest, shows, notch, undo } = await turning(t, label)
  await notch()
  await rest()
  shows(1, 'one notch')
  // Undo from a controller takes no focus from the field. Swing has the second notch in
  // the song already, so that goes. The tempo has not, so the first one goes too.
  await notch()
  await undo()
  const left = label === 'Swing' ? 1 : 0
  shows(left, 'Undo')
  await rest()
  shows(left, 'Undo, and a rest')
  await notch()
  await rest()
  shows(left + 1, 'and the next notch')
  await undo()
  // Two notches are a new edit of Swing, with nothing to redo after it. Redo of the tempo
  // gives the one notch back that Undo took.
  await notch()
  await notch()
  history.redo()
  await rest()
  shows(label === 'Swing' ? 3 : 1, 'Redo')
})

test('Undo inside the Add device dialog leaves the song behind it alone', async t => {
  const { music, sequence, desktop, settle, deep, window } = await desk(t)
  void desktop.open('midi')
  await settle()
  const before = sequence.tempo
  sequence.clock(133)
  await settle()
  const press = (el, key = 'z', more) => {
    const event = new window.KeyboardEvent('keydown', {
      key, ctrlKey: true, bubbles: true, composed: true, cancelable: true, ...more,
    })
    el.dispatchEvent(event)
    return event.defaultPrevented
  }
  const [picker] = deep('music-add-device')
  await picker.show()
  await settle()
  const [dialog] = deep('dialog', picker).filter(el => el.open)
  const [row] = deep('[role=treeitem]', dialog), [search] = deep('input[type=search]', dialog)
  // The search field keeps the key for its own text. No other part has a use for it.
  for (const el of [dialog, row, search]) assert.equal(press(el), false, el.localName)
  assert.equal(press(row, 'y'), false)
  assert.equal(press(row, 'Z', { shiftKey: true }), false)
  await settle()
  assert.equal(sequence.tempo, 133)
  assert.ok(dialog.open)
  picker.close()
  await settle()
  assert.equal(press(deep('button', picker)[0]), true)
  await settle()
  assert.equal(sequence.tempo, before)
  assert.ok(music.history.canRedo)
})

test('the − of an empty mixer names what to select first', async t => {
  const { project, desktop, settle, deep } = await desk(t, 0)
  for (const n of [...project.tracks.midi]) project.removeMidiTrack(n)
  for (const bus of [...project.tracks.audio]) project.removeAudioTrack(bus)
  void desktop.open('midi')
  void desktop.open('mixer')
  await settle()
  const tips = [...new Set(deep('button[aria-label^="Remove "]').map(b => b.title))]
  assert.deepEqual(tips.filter(tip => /^Select/.test(tip)).sort(),
    ['Select a MIDI track to remove', 'Select an audio track to remove'])
})

test('the catalog preview names the live input strips and leaves the song untouched', async t => {
  const { music, api, project, window, settle, deep } = await desk(t)
  const box = window.document.createElement('div')
  window.document.body.append(box)
  project.renameAudio(29, 'Lead')
  const before = music.documents.save()
  api.render(api.catalogPreview(music.transport, 1, 'constellation:headwater'), box)
  await settle()
  const input = deep('music-dropdown', box).find(el => el.label === 'Input strip')
  deep('.field', input)[0].click()
  await settle()
  assert.equal(deep('[data-id=Wf33]', input)[0].textContent.trim(), 'Lead')
  assert.equal(music.documents.save(), before)
})

test('only the global toolbar offers WAV export with One Wave and DRUMWELT open', async t => {
  const { api, project, desktop, windows, guests, deep, settle, click } = await desk(t, 2)
  desktop.close('midi')
  for (const [track, id] of [[1, 'onewave'], [2, 'legowelt']]) {
    const uid = api.addDevice(project, track, 'chain:' + id)
    await windows.open(track, uid)
  }
  await settle()
  assert.equal(guests().length, 2)
  assert.equal(deep('music-one-wave').length, 1)
  assert.equal(deep('legowelt-drum').length, 1)
  for (const view of guests()) {
    assert.equal(deep('music-export, [download]', view).length, 0)
    for (const el of deep('button, [role=menuitem], [role=button]', view))
      assert.doesNotMatch(el.getAttribute('aria-label') ?? el.textContent, /export|download/i)
  }
  assert.equal(deep('button[aria-label="Export WAV"]').length, 1)
  await click(deep('music-dock > music-toolbar')[0], 'Export WAV')
  const panels = deep('music-export')
  assert.equal(panels.length, 1)
  assert.equal(panels[0].project, project)
  assert.match(panels[0].shadowRoot.textContent, /Render as loop/)
})

test('an open dropdown drops its desktop minimum width on a phone', async t => {
  const { project, desktop, deep, window, settle } = await desk(t)
  project.addAudioTrack()
  await desktop.open('export')
  await settle()
  const [panel] = deep('music-export')
  deep('summary', panel)[0].click()
  const [menu] = deep('music-dropdown', panel)
  const [field] = deep('.field', menu)
  field.getBoundingClientRect = () => ({ width: 470, left: 8, top: 20, bottom: 60 })
  field.click()
  await settle()
  const [list] = deep('[role=listbox]', menu)
  assert.equal(list.style.minWidth, '470px')
  window.innerWidth = 320
  window.dispatchEvent(new window.Event('resize'))
  await settle()
  assert.ok(list.hasAttribute('data-sheet'))
  assert.equal(list.style.minWidth, '')
})

const hits = (sequence, lane, slot) => sequence.steps(lane, slot).filter(step => step.velocity).length

test('the presets in the PX titlebar work on the pattern that is edited', async t => {
  const { api, project, sequence, windows, guests, deep, click, settle } = await desk(t)
  sequence.setGenerator(1, { active: null, patches: {}, px: true })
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

test('PX keeps a pending number edit only while its pattern stays selected', async t => {
  const { api, project, sequence, windows, guests, deep, click, settle, window } = await desk(t)
  sequence.setGenerator(1, { active: null, patches: {}, px: true })
  void windows.open(1, '1:px')
  await settle()
  const [view] = guests()
  const field = name => deep('midi-step-editor', view)[0].shadowRoot.querySelector('input[aria-label="' + name + '"]')
  // No change event yet. Both slots have identical saved values.
  field('Lift step 1').value = '64'
  field('Base note').value = '71'
  field('Dur. ms').value = '150'
  sequence.launch(1, 2)
  await settle()
  assert.equal(field('Lift step 1').value, '-1')
  assert.equal(field('Base note').value, '60')
  assert.equal(field('Dur. ms').value, '0')
  await click(view, 'Follow')
  field('Lift step 1').value = '42'
  sequence.launch(1, 1)
  await settle()
  assert.equal(field('Lift step 1').value, '42')
  field('Lift step 1').dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.equal(sequence.steps(1, 2)[0].releaseVelocity, 42)
  assert.equal(sequence.steps(1, 1)[0].releaseVelocity, undefined)
})

test('the PX editor of a window names its own track', async t => {
  const { api, project, sequence, windows, guests, deep, settle } = await desk(t, 2)
  api.addDevice(project, 1, 'px')
  sequence.renameChannel(1, 'Bass')
  sequence.renameChannel(2, 'Lead')
  sequence.selectChannel(2)
  void windows.open(1, '1:px')
  await settle()
  assert.match(deep('.lite header', guests()[0])[0].textContent, /Bass/)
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

const pointer = (window, type, y) => Object.assign(new window.MouseEvent(type, { clientY: y }), {
  pointerId: 1, isPrimary: true, pointerType: 'mouse',
})

test('Knob Settings changes both MIDI pan dials without putting the preset or test turns in the song', async t => {
  const { music, sequence, desktop, deep, window, settle, errors } = await desk(t)
  await desktop.open('midi')
  await desktop.open('knobs')
  await settle()
  const before = music.documents.save()
  const [panel] = deep('music-knob-settings')
  const pick = async name => {
    deep('button', panel).find(b => b.textContent.trim() === name).click()
    await settle()
  }
  const turn = async (dial, dy) => {
    dial.setPointerCapture = () => {}
    dial.dispatchEvent(pointer(window, 'pointerdown', 100))
    dial.dispatchEvent(pointer(window, 'pointermove', 100 + dy))
    dial.dispatchEvent(pointer(window, 'lostpointercapture', 100 + dy))
    await settle()
  }
  await pick('Lab Custom')
  const [test] = deep('input[aria-label="Test Frequency"]', panel)
  await turn(test, -26)
  assert.equal(test.valueAsNumber, 2394)
  assert.equal(music.documents.save(), before)
  const pans = () => deep('input[data-knob-center="64"]')
  assert.equal(pans().length, 2)
  await turn(pans()[1], 52)
  assert.equal(sequence.channel(1).pan, 39)
  assert.deepEqual(pans().map(el => el.valueAsNumber), [39, 39])
  await pick('Long')
  desktop.close('knobs')
  await settle()
  await turn(pans()[0], -44)
  assert.equal(sequence.channel(1).pan, 52)
  assert.deepEqual(errors, [])
})

test('dragging the last MIDI effect past the instruments cannot send it back to first', async t => {
  const { project, api, desktop, deep, window, settle } = await desk(t)
  for (const key of ['px', 'chain:pitch', 'chain:timing', 'constellation:foreverfalls'])
    api.addDevice(project, 1, key)
  await desktop.open('midi')
  await settle()
  const rows = deep('rack-device', deep('midi-channel-mixer')[0])
  assert.deepEqual(rows.map(row => row.dataset.device), ['px', 'pitch', 'timing', 'foreverfalls'])
  assert.deepEqual(rows.map(row => row.offset), [0, 1, 2, undefined])
  assert.equal(rows[3].shadowRoot.querySelector('.grip'), null)
  rows.forEach((row, i) => {
    row.getBoundingClientRect = () => ({ top: 40 * i, bottom: 40 * (i + 1), left: 0, right: 100 })
  })
  const head = rows[2].shadowRoot.querySelector('header')
  head.setPointerCapture = () => {}
  head.hasPointerCapture = () => false
  head.dispatchEvent(pointer(window, 'pointerdown', 100))
  head.dispatchEvent(pointer(window, 'pointermove', 140))
  head.dispatchEvent(pointer(window, 'pointerup', 140))
  await settle()
  assert.deepEqual(deep('rack-device', deep('midi-channel-mixer')[0]).map(row => row.dataset.device),
    ['px', 'pitch', 'timing', 'foreverfalls'])
  assert.deepEqual([...project.sequence.chain(1).order], ['pitch', 'timing'])
})

test('toolbar Undo restores a whole removed track, return or device in one step', async t => {
  const all = await desk(t, 2)
  const { project, api, sequence, music, desktop, deep, click, settle, travel } = all
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  project.addReturn()
  project.renameReturn('C', 'Space')
  project.setSend(a, 'C', -8)
  project.routeReturn('C', b)
  project.routeAudio(1, a)
  sequence.setRouting(2, all.window.structuredClone({ to: 1 }))
  sequence.setStep(2, 3, { velocity: 95, note: 62 })
  api.addDevice(project, 1, 'chain:timing')
  api.addTo(project, a, 'strip:EQ')
  sequence.selectChannel(1)
  await desktop.open('midi')
  await desktop.open('mixer')
  await settle()
  const [midi] = deep('midi-channel-mixer'), [audio] = deep('sound-mixer')
  const listeners = watchTracks(project)
  const check = async (root, action) => {
    const before = music.documents.save(), at = music.history.line.at
    await click(root, action)
    const removed = music.documents.save()
    assert.ok(removed !== before, action)
    await travel()
    assert.equal(music.history.line.at, at, action)
    assert.ok(music.documents.save() === before, action)
    await travel('Redo')
    assert.ok(music.documents.save() === removed, action)
    await travel()
  }
  await check(midi, 'Remove Timing')
  assert.equal(listeners(), 0)
  await check(midi, 'Remove MIDI track')
  await audio.selectSource(a)
  await settle()
  await check(audio, 'Remove audio track')
  await check(audio, 'Remove return')
})

test('only the toolbar offers undo after routing, removal and reset', async t => {
  const { project, sequence, api, desktop, deep, click, settle } = await desk(t, 2)
  const bus = project.addAudioTrack()
  api.addDevice(project, 1, 'chain:timing')
  sequence.selectChannel(1)
  await desktop.open('midi')
  await desktop.open('mixer')
  await settle()
  const [midi] = deep('midi-channel-mixer'), [audio] = deep('sound-mixer')
  await click(midi, 'Remove Timing')
  project.removeMidiTrack(2)
  project.routeAudio(1, bus)
  project.routeStrip(bus, 'sends')
  project.setSend(bus, 'A', -7)
  await audio.selectSource(bus)
  await settle()
  await click(audio, 'Reset ' + project.audioLabel(bus) + ' strip')
  assert.deepEqual([midi, audio].flatMap(root => deep('button', root))
    .map(b => b.textContent.trim()).filter(text => text.startsWith('Undo')), [])
})

test('Undo remove restores the edited preset name as well as its settings', async t => {
  const { project, api, desktop, deep, click, settle, travel } = await desk(t)
  const uid = api.addDevice(project, 1, 'chain:timing')
  const device = () => api.trackDevices(project, 1).find(d => d.uid === uid)
  device().settings.write({ offsetMs: 20 })
  api.programSource(device()).save('Late')
  device().settings.write({ offsetMs: 21 })
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  const before = plain(api.programSource(device()).current())
  assert.ok(before.edited)
  await click(mixer, 'Remove Timing')
  await travel()
  assert.equal(device().settings.read().offsetMs, 21)
  assert.deepEqual(plain(api.programSource(device()).current()), before)
})

test('Undertow follows a held split on the mixer and the separate device with MIDI Mixer closed', async t => {
  const { project, windows, api, desktop, deep, settle, window, errors } = await desk(t)
  const first = project.addAudioTrack(), second = project.addAudioTrack()
  project.routeAudio(1, first)
  const uid = api.addDevice(project, 1, 'strip:UNDERTOW')
  const key = api.deviceKeys(first).audioTowMid, other = api.deviceKeys(second).audioTowMid
  const clock = project.settings.audioTempo, original = project.settings[other]
  await desktop.open('mixer')
  await settle()
  async function move(host, dx) {
    const [scope] = deep('undertow-scope', host)
    const split = deep('.split', scope)[1]
    const start = Number(split.getAttribute('aria-valuenow'))
    const expected = Math.round(start * 1000 ** (dx / 540))
    scope.getBoundingClientRect = () => ({ width: 540 })
    split.setPointerCapture = () => {}
    split.hasPointerCapture = () => false
    const send = (target, type, clientX) => {
      const event = new window.MouseEvent(type, { bubbles: true, composed: true, clientX, clientY: 95 })
      target.dispatchEvent(Object.assign(event, { pointerId: 11 }))
    }
    send(split.querySelector('.divider'), 'pointerdown', 260)
    send(split, 'pointermove', 260 + dx)
    await scope.updateComplete
    assert.equal(Number(split.getAttribute('aria-valuenow')), expected)
    assert.ok(Math.abs(parseFloat(split.style.left) - 100 * Math.log10(expected / 20) / 3) < .001)
    send(split, 'pointerup', 260 + dx)
    send(split, 'lostpointercapture', 260 + dx)
    await settle()
    assert.equal(project.settings[key], expected)
    assert.equal(project.settings[other], original)
    assert.equal(project.settings.audioTempo, clock)
    assert.equal(deep('midi-channel-mixer').length, 0)
  }
  await move(deep('sound-mixer')[0], 54)
  void windows.open(first, uid)
  await settle()
  await move(deep('desktop-window[data-guest]')[0], -54)
  assert.deepEqual(errors, [])
})

test('undo opens the window of a strip effect again on its own strip', async t => {
  const { project, windows, api, desktop, deep, click, settle, uids, errors, travel } = await desk(t)
  const [first, second] = [project.addAudioTrack(), project.addAudioTrack()]
  project.routeAudio(1, first)
  const uid = api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('mixer')
  void windows.open(first, uid)
  await settle()
  const [mixer] = deep('sound-mixer')
  await click(mixer, 'Remove Equalizer')
  assert.deepEqual(uids(), [])
  project.routeAudio(1, second)
  await settle()
  await travel()
  assert.deepEqual(uids(), [])
  await travel()
  assert.deepEqual(uids(), [uid])
  assert.deepEqual(errors, [])
})

test('all four returns have a chain, and its windows close with the return', async t => {
  const { project, windows, api, settle, uids, errors } = await desk(t)
  project.addReturn()
  project.addReturn()
  assert.deepEqual(plain(project.returns), ['A', 'B', 'C', 'D'])
  for (const id of plain(project.returns)) {
    const place = project.returnChannel(id)
    const uid = api.addTo(project, place, 'strip:EQ')
    void windows.open(place, uid)
    void windows.open(place)
    await settle()
    assert.deepEqual(uids(), [uid, place], id)
    assert.equal(api.placeLabel(project, place), project.returnLabel(id))
    project.removeReturn(id)
    await settle()
    assert.deepEqual(uids(), [], id)
  }
  assert.deepEqual(errors, [])
})

test('the window of a device has one ×, and its chain still takes it off', async t => {
  const { project, windows, api, desktop, deep, guests, settle, errors } = await desk(t)
  const uid = api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('mixer')
  void windows.open(project.destination(1), uid)
  await settle()
  const [mixer] = deep('sound-mixer')
  const keys = (root, start) => deep('button', root).filter(b => b.getAttribute('aria-label')?.startsWith(start + ' Equalizer')).length
  assert.deepEqual([keys(guests()[0], 'Close'), keys(guests()[0], 'Remove'), keys(mixer, 'Remove')], [1, 0, 1])
  assert.deepEqual(errors, [])
})

test('the Apps menu has search and its groups, and nothing to sort or filter them', async t => {
  const { deep, settle, window, errors } = await desk(t)
  const [menu] = deep('instrument-menu')
  // jsdom scrolls nothing.
  window.HTMLElement.prototype.scrollTo = () => {}
  // Another build of this menu may have left its order in this browser.
  window.localStorage.setItem('waterfallsim.app-order.v1', 'A–Z')
  menu.order = 'A–Z'
  // WaterfallSim sorts its own menu by this list. Opening an app here leaves it alone.
  const recent = () => window.localStorage.getItem('waterfallsim.app-recent.v1'), before = recent()
  menu.opened('mixer')
  assert.equal(recent(), before)
  menu.expanded = true
  menu.filter('')
  await settle()
  assert.equal(deep('choice-keys', menu).length + deep('.saved', menu).length + deep('.favorite', menu).length, 0)
  assert.ok(deep('h3', menu).length > 1, 'the groups keep their names')
  assert.equal(deep('input[type=search]', menu).length, 1)
  // Close it again, so that nothing draws after the page is gone.
  menu.expanded = false
  await settle()
  assert.deepEqual(errors, [])
})

test('undo opens nothing when the strip of the effect is gone', async t => {
  const { project, windows, api, desktop, deep, click, settle, uids, errors } = await desk(t)
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  const uid = api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('mixer')
  void windows.open(strip, uid)
  await settle()
  const [mixer] = deep('sound-mixer')
  await click(mixer, 'Remove Equalizer')
  project.removeAudioTrack(strip)
  await settle()
  assert.ok(!deep('button', mixer).some(b => b.textContent === 'Undo remove Equalizer'))
  assert.deepEqual(uids(), [])
  assert.deepEqual(errors, [])
})

test('undo walks back intervening edits before restoring a removed PX pattern', async t => {
  const { project, sequence, api, desktop, deep, click, settle, travel } = await desk(t, 3)
  sequence.setStep(1, 1, { velocity: 100, bar: 5 })
  api.addDevice(project, 1, 'generator:rill')
  await desktop.open('midi')
  sequence.selectChannel(1)
  await settle()
  await click(deep('midi-channel-mixer')[0], 'Remove PX19Lite')
  sequence.setStep(2, 1, { velocity: 90, bar: 4 })
  await settle()
  await travel()
  assert.equal(sequence.pxEnabled(1), false)
  assert.equal(sequence.steps(1)[0].velocity, 100)
  await travel()
  assert.equal(sequence.pxEnabled(1), true)
  assert.equal(sequence.steps(1)[0].bar, 5)
})

// ── One way in by name ───────────────────────────────────────────────────

const command = ({ music }) => (id, args = {}) => music.script.commands.find(({ name }) => name === id).run(args)
const picker = ({ deep }) => {
  const [browser] = deep('music-device-browser')
  return browser && { at: browser.at, chosen: browser.shadowRoot.querySelector('tree-view')?.selected }
}
/** Values from the page have its own Array and Object. */
const plain = value => JSON.parse(JSON.stringify(value))
/** What a song would store, and where it is. */
const song = ({ music }) => JSON.stringify(music.documents.snapshot())

test('the three modulation apps open on an empty desk with their own power and presets', async t => {
  const all = await desk(t, 0)
  const { music, api, project, desktop, deep, click, button, settle, guests, errors, window } = all
  const before = song(all)
  await settle()
  const [menu] = deep('instrument-menu')
  for (const id of ['lfo', 'octopus', 'sensor']) {
    assert.ok(menu.available.has(id))
    assert.ok(!api.deviceNames.has(id))
    music.controls.invoke('@open.' + id)
    await settle()
    assert.equal(desktop.active, id)
    const frame = deep('#desktop-' + id)[0]
    const { heading } = frame
    menu.filter(heading)
    assert.equal(menu.results.ids[menu.current], id)
    const slot = frame.shadowRoot.querySelector('header slot[name=titlebar]')
    const [strip] = slot.assignedElements()
    const bar = strip.querySelector('program-bar')
    assert.equal(deep('program-bar', frame).length, 1)
    assert.ok(bar.options.some(item => item.id === 'factory:Default'))
    assert.equal(song(all), before)
    assert.equal(button(strip, heading + ' power').getAttribute('aria-pressed'), 'true')
    await click(strip, heading + ' power')
    assert.equal(button(strip, heading + ' power').getAttribute('aria-pressed'), 'false')
    assert.equal(api.studioApp(project, id).bypassed, true)
    await click(strip, heading + ' power')
    assert.equal(song(all), before)
    assert.equal(guests().length, 0)
    assert.ok(!desktop.isOpen('midi') && !picker(all))
    desktop.close(id)
    await settle()
  }
  for (const id of ['octopus', 'lfo']) {
    deep('nav button[data-id=' + id + ']')[0].click()
    await settle()
    assert.equal(desktop.active, id)
  }
  const [clock] = deep('.clock', deep('lfo-rack')[0])
  assert.equal(clock.textContent.trim(), project.sequence.tempo + ' BPM')
  assert.equal(clock.querySelector('flow-slider'), null)
  const frame = deep('#desktop-lfo')[0]
  const bar = frame.querySelector('program-bar')
  await click(frame, 'Next preset of ' + frame.heading)
  assert.equal(bar.value, 'factory:Slow tide')
  await click(frame, 'Next preset of ' + frame.heading)
  assert.equal(bar.value, 'factory:Pulse')
  await click(frame, 'Previous preset of ' + frame.heading)
  assert.equal(bar.value, 'factory:Slow tide')
  bar.dispatchEvent(new window.CustomEvent('act', { detail: 'save' }))
  await settle()
  const field = bar.shadowRoot.querySelector('input')
  field.value = 'Tidal'
  field.dispatchEvent(new window.Event('input'))
  await bar.updateComplete
  bar.shadowRoot.querySelector('button[type=submit]').click()
  await settle()
  assert.equal(bar.value, 'user:Tidal')
  desktop.close('lfo')
  await settle()
  await music.openInstrument('lfo')
  await settle()
  assert.equal(deep('#desktop-lfo')[0].querySelector('program-bar').value, 'user:Tidal')
  assert.deepEqual(plain(project.tracks.midi), [])
  assert.deepEqual(errors, [])
})

test('LFO Studio resamples just the affected scopes and keeps the dials connected', async t => {
  const { music, project, deep, errors } = await desk(t, 0)
  await music.openInstrument('lfo')
  const [rack] = deep('lfo-rack')
  const path = () => rack.shadowRoot.querySelector('.scope .trace').getAttribute('d')
  const rate = () => rack.shadowRoot.querySelector('.scope .readout b').textContent
  const depth = () => deep('flow-slider', rack).find(el => el.param === 'depthA')
  const dial = depth()
  const base = project.settings
  const before = path()
  const draw = async (patch, phase = 0) => {
    // Each point samples the oscillator's cycle. A pan edit also replaces the
    // clock arrays, without moving any of the four oscillators.
    const reads = [0, 0, 0, 0]
    const cycles = new Proxy([phase, 0, 0, 0], {
      get(values, key) {
        if (key in reads) reads[key]++
        return values[key]
      },
    })
    const lfoClock = { ...base.lfoClock, cycles }
    rack.settings = rack.live = Object.assign(Object.create(base), patch, { lfoClock })
    await rack.updateComplete
    return reads
  }
  assert.ok((await draw({ audioMixWf33Pan: 42 })).every(count => count < 5))
  assert.equal(path(), before)
  assert.equal(depth(), dial)
  const reads = await draw({ rateA: 0.75 }, 0.25)
  assert.ok(reads[0] > 1 && reads.slice(1).every(count => count < 5))
  assert.equal(rate(), '0.75 Hz')
  const quarter = path()
  assert.notEqual(quarter, before)
  await draw({ rateA: 0.75 }, 0.5)
  assert.notEqual(path(), quarter, 'a feedback clock can move while the settings stay put')
  const points = () => path().split('L').map(pair => pair.split(' ')[1])
  assert.equal(points().length, 193)
  assert.deepEqual(points().slice(0, 97), points().slice(96), 'two identical sine periods')
  await draw({ rateA: 0.75, envelopeA: true, attackA: 2 }, 0.5)
  assert.notDeepEqual(points().slice(0, 97), points().slice(96), 'an envelope changes the next period')
  assert.deepEqual(errors, [])
})

test('Octopus offers only what a song has: no scene sources, no example with rain, no picture controls', async t => {
  const { music, deep, settle, errors, window } = await desk(t, 0)
  // JSDOM has no layout. The pickers ask whether they can be seen.
  window.Element.prototype.checkVisibility = () => true
  await music.openInstrument('octopus')
  await settle()
  const words = (selector, within) => deep(selector, deep('octopus-studio')[0]).flatMap(el => [...el.shadowRoot.querySelectorAll(within)])
  const named = (selector, within = 'button') => words(selector, within).map(el => el.textContent.trim())
  const press = async (selector, name) => {
    words(selector, 'button').find(el => el.textContent.trim() === name).click()
    await settle()
  }
  const offered = async text => {
    const [field] = words('parameter-picker', 'search-field')
    field.dispatchEvent(new window.CustomEvent('search-change', { detail: text }))
    await settle()
    return named('parameter-picker', '.result')
  }
  assert.ok(!named('octopus-mix').some(name => /example/i.test(name)))
  assert.deepEqual(named('signal-mixer', '.empty button'), ['+ Kick', '+ LFO A', '+ Manual'])
  await press('signal-mixer', '+ Kick')
  await press('octopus-mix', '+ Map control')
  assert.deepEqual(named('parameter-picker', '.result'), ['FM depth', 'FM attack'])
  assert.deepEqual(await offered('mist density'), [])
  assert.ok((await offered('belfry')).length)
  await press('octopus-mix', 'Cancel')
  // The older view of the same app, with one input for all arms.
  music.project.tune({ octopus: { source: 'octopusInput', targets: [] } })
  await settle()
  await press('octopus-mix', 'Manual routing')
  const old = [...deep('octopus-studio')[0].shadowRoot.querySelectorAll('button')].map(el => el.textContent.trim())
  assert.ok(!old.some(name => /Mist|Impact|Spray/.test(name)), old.join())
  assert.deepEqual(named('parameter-picker', '.result'), ['Fine spray'])
  assert.deepEqual(errors, [])
})

test('setting jumps and mapping reach the app and the right channel with MIDI Mixer closed', async t => {
  const all = await desk(t, 0)
  const { music, project, desktop, deep, shell, settle, guests, errors, window } = all
  const send = (type, detail) => shell.dispatchEvent(new window.CustomEvent(type, { detail }))
  const channel = () => deep('lfo-rack')[0].channel
  await music.openInstrument({ app: 'lfo', field: 'depthD' })
  assert.equal(desktop.active, 'lfo')
  assert.equal(channel(), 'D')
  send('open-apps', 'octopusInput')
  await settle()
  assert.equal(desktop.active, 'octopus')
  send('map-lfo', { key: 'audioBells', bit: 4 })
  await settle()
  assert.equal(desktop.active, 'octopus', 'Connecting a dial brings no other window to the front')
  assert.equal(channel(), 'D')
  assert.equal(project.settings.routes.audioBells, 4)
  send('map-lfo', { key: 'audioBells', bit: 16 })
  await settle()
  assert.equal(desktop.active, 'sensor')
  assert.equal(project.settings.routes.audioBells, 4)
  assert.equal(deep('.matrix input-targets').length, 1)
  desktop.close('sensor')
  await music.openInput({ matrix: true })
  assert.equal(desktop.active, 'sensor')
  assert.ok(!desktop.isOpen('midi') && !picker(all))
  assert.equal(guests().length, 0)
  assert.deepEqual(errors, [])
})

test('a name opens the device on the selected track, then the only one there is', async t => {
  const all = await desk(t, 3)
  const { music: { launcher }, api, project, sequence, desktop, settle, uids } = all
  api.addDevice(project, 2, 'wf33')
  api.addDevice(project, 1, 'generator:millrace')
  api.addDevice(project, 3, 'generator:millrace')
  sequence.selectChannel(1)
  await launcher.open('generate-millrace')
  assert.deepEqual(uids(), ['1:generator:millrace'])
  await launcher.open('wf33')
  assert.deepEqual(uids(), ['1:generator:millrace', '2:wf33'], 'Track 2 has the only one')
  assert.equal(sequence.selectedChannel, 1, 'The selection stays')
  assert.equal(launcher.active, 'wf33')
  sequence.selectChannel(3)
  assert.ok(launcher.isOpen('generate-millrace'), 'The window this name opened')
  launcher.close('generate-millrace')
  launcher.close('wf33')
  await settle()
  assert.deepEqual(uids(), [])
  assert.ok(!desktop.apps.some(({ id }) => api.deviceNames.has(id)), 'No device has a second window')
})

test('the Headwater picker preview reads the song’s input name without adding a device', async t => {
  const all = await desk(t)
  const { project, music: { launcher }, deep, settle } = all
  project.routeAudio(1, 'Wf33')
  project.renameAudio(29, 'Lead')
  const before = song(all)
  await launcher.open('constellation-headwater')
  await settle()
  assert.equal(picker(all).chosen, 'constellation:headwater')
  // The picker waits for keyboard navigation to settle before drawing a face.
  await new Promise(done => setTimeout(done, 100))
  await settle()
  const [browser] = deep('music-device-browser')
  const input = deep('music-dropdown', browser).find(menu => menu.label === 'Input strip')
  assert.equal(input?.value, 'Wf33')
  assert.equal(input.text, 'Lead')
  assert.equal(song(all), before)
})

test('for a device on no track the picker opens at it and the song stays as it is', async t => {
  const all = await desk(t)
  const { music: { launcher }, desktop, settle, uids } = all
  const before = song(all)
  await launcher.open('wf33')
  await settle()
  assert.deepEqual(picker(all), { at: 'wf33', chosen: 'wf33' })
  assert.equal(desktop.active, 'midi')
  assert.equal(launcher.isOpen('wf33'), false)
  await launcher.open('generate-catchwater')
  await settle()
  assert.equal(picker(all).chosen, 'generator:catchwater')
  assert.equal(song(all), before)
  launcher.close('generate-catchwater')
  await settle()
  assert.equal(picker(all), undefined)
  assert.ok(desktop.isOpen('midi'))
  await launcher.open('midi-effects')
  await settle()
  assert.equal(picker(all).at, 'midi')
  assert.deepEqual(uids(), [])
})

test('closing a launcher request leaves a later picker alone', async t => {
  const all = await desk(t)
  const { music: { launcher }, deep, settle } = all
  await launcher.open('wf33')
  const [key] = deep('music-add-device')
  key.close()
  await settle()
  await key.show('midi')
  launcher.close('wf33')
  await settle()
  assert.equal(picker(all)?.at, 'midi')
})

test('a name finds the only Avenue even on Main with no MIDI track', async t => {
  const { api, project, music: { launcher }, settle, uids } = await desk(t, 0)
  const uid = api.addTo(project, 'Master', 'strip:Avenue')
  await launcher.open('avenue')
  await settle()
  assert.deepEqual(uids(), [uid])
  assert.equal(launcher.active, 'avenue')
  launcher.close('avenue')
  await settle()
  assert.deepEqual(uids(), [])
})

test('a window opened directly on a strip still answers to its catalog name', async t => {
  const { api, project, music: { launcher }, windows, settle } = await desk(t, 0)
  const uid = api.addTo(project, 'Master', 'strip:Avenue')
  await windows.open('Master', uid)
  await settle()
  assert.deepEqual(plain(windows.keys), ['strip:Avenue'])
  assert.equal(launcher.active, 'avenue')
})

test('the picker shows the row of the device it opens at', async t => {
  const all = await desk(t)
  const { music: { launcher }, window, settle } = all
  // A row of a closed dialog has no size, so scrolling to it then does nothing.
  const shown = []
  window.Element.prototype.scrollIntoView = function () {
    if (this.getRootNode().host?.closest('.case')?.getRootNode().host?.closest('dialog')?.open)
      shown.push(this.closest('[role=treeitem]')?.dataset.id)
  }
  await launcher.open('agate')
  await settle()
  assert.equal(picker(all).chosen, 'studio:agate')
  assert.ok(shown.includes('studio:agate'))
})

test('the picker waits when several other tracks have the device', async t => {
  const all = await desk(t, 3)
  const { music: { launcher }, api, project, sequence, settle, uids } = all
  api.addDevice(project, 1, 'generator:millrace')
  api.addDevice(project, 2, 'generator:millrace')
  sequence.selectChannel(3)
  const before = song(all)
  await launcher.open('generate-millrace')
  await settle()
  assert.deepEqual(uids(), [])
  assert.equal(picker(all).chosen, 'generator:millrace')
  assert.equal(song(all), before)
})

test('without a track a name leaves you in the MIDI Mixer', async t => {
  const { music: { launcher }, desktop, settle } = await desk(t, 0)
  await launcher.open('steps')
  await settle()
  assert.equal(desktop.active, 'midi')
})

test('Piano Roll opens only with a device address, even when just one is installed', async t => {
  const all = await desk(t, 2)
  const { music, project, api, shell, window, sequence, desktop, settle, uids, errors } = all
  const run = command(all)
  const uid = api.addDevice(project, 1, 'roll')
  sequence.selectChannel(2)
  const before = song(all)
  assert.equal(music.launcher.find('roll'), undefined)
  assert.ok(!(await run('list_apps')).some(app => app.id === 'roll'))
  assert.equal((await run('find_commands', { search: 'Piano Roll' })).count, 0)
  await assert.rejects(run('set_app', { id: 'roll', open: true }), /Unknown music app/)
  await assert.rejects(music.launcher.open('roll'), /Unknown desktop app/)
  assert.equal(music.controls.describe().commands['@open.roll'], undefined)
  assert.throws(() => music.controls.invoke('@open.roll'), /Unknown music command/)
  const request = detail => shell.dispatchEvent(new window.CustomEvent('open-note-source', {
    detail: { kind: 'notes', title: 'Piano Roll', channel: 1, ...detail },
  }))
  request({})
  request({ channel: 2, uid })
  await settle()
  assert.deepEqual(uids(), [])
  assert.ok(!desktop.isOpen('midi'))
  request({ uid })
  await settle()
  assert.deepEqual(uids(), [uid])
  assert.equal(music.launcher.isOpen('roll'), false)
  assert.equal(sequence.selectedChannel, 2)
  assert.equal(song(all), before)
  sequence.setNotes(1, undefined)
  request({ uid })
  await settle()
  assert.deepEqual(uids(), [])
  await desktop.open('midi')
  await settle()
  const [mixer] = all.deep('midi-channel-mixer')
  await mixer.showSource({ kind: 'notes', channel: 1, uid })
  await mixer.showSource({ kind: 'notes', channel: 1 })
  assert.equal(sequence.selectedChannel, 2)
  desktop.close('midi')
  await settle()
  assert.deepEqual(errors, [])
})

test('mapped steps, set_app, list_apps and openInstrument keep working', async t => {
  const all = await desk(t)
  const { music, api, project, settle, uids } = all
  const run = command(all)
  api.addDevice(project, 1, 'px')
  api.addDevice(project, 1, 'studio:agate')
  music.controls.invoke('@open.steps')
  await settle()
  assert.deepEqual(uids(), ['1:px'])
  const row = async id => (await run('list_apps')).find(app => app.id === id)
  assert.deepEqual(plain(await row('steps')), { id: 'steps', title: 'PX19Lite', open: true, active: true })
  assert.deepEqual(plain(await run('set_app', { id: 'steps', open: false })), { id: 'steps', open: false })
  assert.deepEqual(uids(), [])
  assert.deepEqual(plain(await run('set_app', { id: 'agate', open: true })), { id: 'agate', open: true })
  assert.deepEqual(uids(), ['1:studio:agate'])
  assert.deepEqual(plain(await run('set_app', { id: 'generate-millrace', open: true })), { id: 'generate-millrace', open: false })
  await assert.rejects(run('set_app', { id: 'bogus', open: true }), /Unknown music app/)
  for (const id of ['midi', 'mixer', 'lfo', 'octopus', 'sensor', 'midi-effects', 'documents'])
    assert.ok(await row(id), id)
  const ids = (await run('list_apps')).map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(ids.includes('generate-zillion'))
  assert.deepEqual(['constellation-', 'generate-'].map(bank => ids.filter(id => id.startsWith(bank)).length), [62, 33])
  await music.openInstrument('px24')
  assert.deepEqual(uids(), ['1:studio:agate', '1:px'])
})

test('a setting of a device opens in the window on its track', async t => {
  const { music, api, project, settle, uids, deep, errors } = await desk(t)
  api.addDevice(project, 1, 'studio:agate')
  await music.openInstrument({ app: 'agate', field: 'audioAgateLevel' })
  await settle()
  assert.deepEqual(uids(), ['1:studio:agate'])
  assert.equal(deep('instrument-view').length, 1)
  assert.deepEqual(errors, [])
})

test('a desk can start with an installed PX device', async t => {
  const { settle, uids } = await desk(t, 0, ({ MusicProject, addDevice }) => {
    const project = new MusicProject()
    project.addMidiTrack()
    addDevice(project, 1, 'px')
    return { project, initialApp: 'steps' }
  })
  await settle()
  assert.deepEqual(uids(), ['1:px'])
})
test('a desk refuses to start with a name nobody knows', t => {
  assert.throws(() => musicDesk(t, () => ({ initialApp: 'bogus' })), /Unknown desktop app/)
})

// ── The MIDI Effects rack ────────────────────────────────────────────

test('Note range and MIDI Effects reject crossing thumbs before the next draw', async t => {
  const { api, project, sequence, windows, desktop, deep, settle, window, errors } = await desk(t)
  const uid = api.addDevice(project, 1, 'chain:range')
  sequence.setEffects(1, { curve: 17 })
  await windows.open(1, uid)
  await windows.open(1, '1:midi-effects')
  await settle()
  assert.ok(!desktop.isOpen('midi'))
  const input = (el, value) => {
    el.valueAsNumber = value
    el.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
  }
  for (const [id, read] of [
    [uid, () => sequence.chain(1).values],
    ['1:midi-effects', () => sequence.effects(1)],
  ]) {
    const chain = deep('music-track-chain').find(el => el.only === id)
    assert.ok(chain, id)
    const [low] = deep('input[type=range][aria-label$="Low note"]', chain)
    const [high] = deep('input[type=range][aria-label$="High note"]', chain)
    const check = async (lo, hi) => {
      await settle()
      assert.deepEqual(errors.map(e => e.message), [])
      assert.ok(low.isConnected && high.isConnected)
      const { lowNote, highNote } = read()
      assert.deepEqual([lowNote, highNote, low.valueAsNumber, high.valueAsNumber, +low.max, +high.min],
        [lo, hi, lo, hi, hi, lo], id)
    }
    input(high, 32)
    input(low, 72)
    await check(0, 32)
    input(high, 127)
    await check(0, 127)
    input(low, 96)
    input(high, 95)
    await check(96, 127)
    input(low, 0)
    input(high, 96)
    await check(0, 96)
    input(high, 127)
    await check(0, 127)
  }
})

test('sequence.setEffects puts the MIDI Effects rack at the start of the chain', async t => {
  const all = await desk(t)
  const { music: { launcher }, api, project, sequence, desktop, settle, deep, click, uids } = all
  const keys = () => plain(api.trackDevices(project, 1).map(({ entry }) => entry.key))
  api.addDevice(project, 1, 'px')
  api.addDevice(project, 1, 'chain:glassfin')
  assert.deepEqual(keys(), ['px', 'chain:glassfin'], 'A neutral rack takes no place')
  assert.ok(!api.catalog().some(({ key }) => key === 'midi-effects'), 'Nobody can add one')
  sequence.setEffects(1, { curve: 40, gateScale: 60 })
  assert.deepEqual(keys(), ['px', 'midi-effects', 'chain:glassfin'])
  await desktop.open('midi')
  await launcher.open('midi-effects')
  await settle()
  assert.deepEqual(uids(), ['1:midi-effects'])
  const [view] = deep('midi-effects-panel')
  assert.equal(deep('midi-effects-panel').length, 1)
  assert.ok(!deep('button', view).length, 'The bar around it has the name and the bypass')
  // Both back to the middle, as a dial does on its way through it.
  sequence.setEffects(1, { curve: 0, gateScale: 100 })
  await settle()
  assert.deepEqual(uids(), ['1:midi-effects'])
  sequence.setEffects(1, { curve: -20 })
  const [mixer] = deep('midi-channel-mixer')
  await click(mixer, 'MIDI Effects power')
  assert.equal(sequence.effects(1).bypass, true)
  await click(mixer, 'Remove MIDI Effects')
  assert.deepEqual(keys(), ['px', 'chain:glassfin'])
  assert.deepEqual(uids(), [])
  assert.deepEqual(plain(sequence.effects(1)), { bypass: false, lowNote: 0, highNote: 127, curve: 0, gateScale: 100, offsetMs: 0 })
  await all.travel()
  assert.deepEqual([sequence.effects(1).curve, sequence.effects(1).bypass], [-20, true])
  assert.deepEqual(uids(), ['1:midi-effects'])
})

test('MIDI Effects belong to the pattern they change', async t => {
  const { api, project, sequence, settle } = await desk(t, 2)
  api.addDevice(project, 1, 'px')
  sequence.setStep(2, 1, { note: 60, velocity: 100 })
  sequence.setTrack(2, { channel: 1 })
  sequence.setEffects(2, { lowNote: 40 })
  await settle()
  const rows = api.trackDevices(project, 1).map(({ uid }) => uid)
  assert.deepEqual(plain(rows), ['1:px', '1:px@2', '1:midi-effects@2'])
})

// ── Where notes and sound go ─────────────────────────────────────────────

test('Show Piano Roll reveals the inline note source and × gives the PX pattern back', async t => {
  const { api, project, sequence, desktop, settle, deep, click, uids } = await desk(t, 2)
  api.addDevice(project, 2, 'px')
  sequence.setStep(2, 1, { note: 60, velocity: 100 })
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  sequence.setNotes(2, { length: 16, notes: [{ at: 0, length: 4, note: 72, velocity: 100 }] })
  sequence.selectChannel(2)
  await settle()
  const [row] = deep('rack-device[data-uid="2:roll"]', mixer)
  await click(row, 'Fold ' + row.heading)
  assert.ok(row.folded)
  await click(mixer, 'Show Piano Roll, the note source')
  assert.equal(row.folded, false)
  assert.equal(deep('roll-grid', row)[0].notes[0].note, 72)
  assert.deepEqual(uids(), [])
  assert.equal(desktop.active, 'midi')
  await click(row, 'Remove Piano Roll')
  assert.equal(sequence.routing(2).take, undefined)
  assert.equal(sequence.written(2).notes[0].note, 60, 'The pattern plays again')
  assert.deepEqual(deep('rack-device', mixer).map(row => row.dataset.uid), ['2:px'])
})

test('each of two tracks on a channel reveals and gives up its own Piano Roll', async t => {
  const { project, api, sequence, desktop, settle, deep, button, click, uids } = await desk(t, 2)
  const note = pitch => ({ length: 16, notes: [{ at: 0, length: 4, note: pitch, velocity: 100 }] })
  for (const n of [1, 2]) api.addDevice(project, n, 'roll')
  sequence.setNotes(1, note(60))
  sequence.setNotes(2, note(77))
  sequence.setTrack(2, { channel: 1 })
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  const [first, second] = deep('rack-device', mixer)
  assert.deepEqual([first.dataset.uid, second.dataset.uid], ['1:roll', '1:roll@2'])
  assert.deepEqual([first.heading, second.heading], ['Piano Roll', 'Piano Roll · Lane 02'])
  for (const row of [first, second]) await click(row, 'Fold ' + row.heading)
  await click(mixer, 'Show Piano Roll · Lane 02, the note source')
  assert.deepEqual([first.folded, second.folded], [true, false])
  assert.equal(deep('roll-grid', second)[0].notes[0].note, 77)
  await click(mixer, 'Show Piano Roll, the note source')
  assert.equal(deep('roll-grid', first)[0].notes[0].note, 60)
  assert.deepEqual(uids(), [])
  await click(second, 'Remove ' + second.heading)
  assert.deepEqual([!!sequence.routing(1).take, !!sequence.routing(2).take], [true, false])
  assert.deepEqual(deep('rack-device', mixer).map(row => row.dataset.uid), ['1:roll'])
  await click(first, 'Remove ' + first.heading)
  assert.equal(sequence.routing(1).take, undefined)
  assert.equal(deep('rack-device', mixer).length, 0)
  assert.throws(() => button(mixer, 'Piano Roll'), /No button named Piano Roll/)
})

test('a stale Piano Roll source cannot focus another track or reopen a removed device', async t => {
  const { api, project, windows, sequence, settle, deep, desktop, uids, errors } = await desk(t, 2)
  const uid = api.addDevice(project, 2, 'roll')
  sequence.setNotes(2, { length: 16, notes: [four(0, 66)] })
  sequence.setLayers(2, [1])
  await windows.open(2, uid)
  await windows.open(1)
  await settle()
  assert.equal(windows.idOf(1, uid), undefined)
  assert.throws(() => windows.open(1, uid), /No such device on this track/)
  const chain = deep('music-track-chain').find(row => row.windowed && row.channel === 1)
  const label = deep('button[aria-label="Show Piano Roll · Lane 02, the note source"]', chain)[0]
  assert.ok(label)
  sequence.setNotes(2, undefined)
  label.click()
  await settle()
  assert.deepEqual(uids(), [1])
  assert.equal(desktop.active, windows.idOf(1))
  assert.deepEqual(errors, [])
})

test('a layered Piano Roll opens on its own track and stays with it after unlinking', async t => {
  const { project, api, sequence, desktop, settle, deep, click } = await desk(t, 2)
  const note = pitch => ({ length: 16, notes: [{ at: 0, length: 4, note: pitch, velocity: 100 }] })
  for (const n of [1, 2]) api.addDevice(project, n, 'roll')
  sequence.setNotes(1, note(60))
  sequence.setNotes(2, note(77))
  sequence.setLayers(2, [1])
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  await click(mixer, 'Show Piano Roll · Lane 02, the note source')
  const [grid] = deep('roll-grid', mixer)
  assert.equal(grid.notes[0].note, 77)
  sequence.setLayers(2, [])
  await settle()
  assert.ok(deep('roll-grid', mixer)[0] === grid)
  grid.dispatchEvent(Object.assign(new grid.ownerDocument.defaultView.Event('roll-change'), { detail: { length: 16, notes: [] } }))
  assert.deepEqual([sequence.written(1).notes.length, sequence.written(2).notes.length], [1, 0])
})

async function rolling(t, notes, length = 16) {
  const all = await desk(t, 2)
  const { api, project, window, sequence } = all
  window.Element.prototype.setPointerCapture = () => {}
  api.addDevice(project, 1, 'roll')
  if (notes) sequence.setNotes(1, { length, notes })
  sequence.selectChannel(1)
  return openRoll(all)
}

/** The grid without a layout: 800 by 400, with the keys 48 wide and the ruler 24 high. */
async function openRoll(all, channel = 1) {
  const { api, project, window, sequence, windows, deep, settle } = all
  if (!sequence.routing(channel).take) api.addDevice(project, channel, 'roll')
  await windows.open(channel, channel + ':roll')
  await settle()
  const grid = deep('roll-grid').find(item => item.track === channel)
  await grid.updateComplete
  const surface = grid.renderRoot.firstElementChild
  const at = (time, note) => ({ clientX: 48 + grid.x(time), clientY: 24 + grid.y(note) + grid.row / 2 })
  const send = (type, place, more = {}) => surface.dispatchEvent(Object.assign(
    new window.MouseEvent(type, { bubbles: true, composed: true, button: 0, ...place, ...more }), { pointerId: 1, pointerType: 'mouse' },
  ))
  const key = async (key, more = {}) => {
    surface.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true, ...more }))
    await settle()
  }
  const drag = async (from, to, more) => {
    send('pointerdown', from, more)
    send('pointermove', to, more)
    send('pointerup', to, more)
    await settle()
  }
  const roll = () => Array.from(sequence.written(channel).notes, n => [n.at, n.note, n.length, n.velocity])
  return { ...all, grid, at, send, key, drag, roll, own: () => !!sequence.routing(channel).take?.active }
}
const four = (at, note, velocity = 100) => ({ at, length: 4, note, velocity })

test('dragging the eraser over the piano keys leaves the first beat alone', async t => {
  const { at, drag, roll } = await rolling(t, [four(0, 60), four(8, 60)])
  // Pointer capture still delivers movement over the keys to the note grid.
  await drag(at(9, 60), { ...at(0, 60), clientX: 24 }, { button: 2 })
  assert.deepEqual(roll(), [[0, 60, 4, 100]])
  await drag(at(6, 60), at(2, 60), { button: 2 })
  assert.deepEqual(roll(), [], 'moving over a note in the grid still erases it')
})

test('a click after a delete, or on another track, deletes nothing', async t => {
  const first = await rolling(t, [four(0, 60), four(8, 60)])
  const { at, key, drag, roll, sequence } = first
  await drag(at(1, 60), at(1, 60))
  await key('Delete')
  await drag(at(9, 60), at(9, 60))
  assert.deepEqual(roll(), [[8, 60, 4, 100]])
  sequence.setNotes(2, { length: 16, notes: [four(8, 60)] })
  sequence.selectChannel(2)
  const second = await openRoll(first, 2)
  await second.drag(second.at(9, 60), second.at(9, 60))
  assert.equal(sequence.written(2).notes.length, 1)
  await second.drag(second.at(9, 60), second.at(9, 60))
  assert.equal(sequence.written(2).notes.length, 0, 'Two clicks on one note still delete it')
  assert.deepEqual(roll(), [[8, 60, 4, 100]], 'The first window kept its track')
})

test('the next note is as long and as loud as the last one', async t => {
  const { grid, at, drag, roll, settle } = await rolling(t, [])
  const rows = grid.top
  await drag(at(0.5, 60), at(2.9, 60))
  await drag(at(8.5, 60), at(8.5, 60))
  assert.deepEqual(roll(), [[0, 60, 3, 100], [8, 60, 3, 100]])
  assert.equal(grid.top, rows, 'The rows stay under the pointer')
  const stem = { clientX: 48 + grid.x(8), clientY: 24 + grid.stem(100) }
  await drag(stem, { ...stem, clientY: stem.clientY + 20 })
  const loud = roll()[1][3]
  assert.ok(loud < 90)
  await drag(at(12.5, 60), at(12.5, 60))
  assert.equal(roll()[2][3], loud)
  await settle()
})

test('Piano Roll keys move only the drawn note, even over a matching PX step', async t => {
  const { sequence, settle, at, drag, key, own, roll } = await rolling(t)
  sequence.setStep(1, 1, { note: 60, velocity: 100, gate: 100 })
  await settle()
  assert.deepEqual(roll(), [])
  assert.equal(own(), false)
  await drag(at(0.5, 60), at(0.5, 60))
  assert.equal(own(), true)
  const before = sequence.version
  await key('ArrowLeft')
  assert.equal(sequence.version, before)
  await key('ArrowUp')
  assert.equal(roll()[0][1], 61)
  assert.equal(sequence.steps(1)[0].note, 60)
  // An octave is a whole one or none.
  sequence.setNotes(1, { length: 16, notes: [four(0, 120)] })
  await settle()
  await drag(at(0.5, 120), at(0.5, 120))
  await key('ArrowUp', { shiftKey: true })
  assert.equal(roll()[0][1], 120)
  await key('ArrowDown', { shiftKey: true })
  assert.equal(roll()[0][1], 108)
})

test('a dial that moves elsewhere does not end a drag, and Escape gives it up', async t => {
  const { grid, sequence, settle, at, send, drag, key, roll } = await rolling(t, [four(0, 60), four(8, 64)])
  send('pointerdown', at(4.5, 62))
  send('pointermove', at(7.9, 62))
  sequence.setChannel(2, { pan: 20 })
  await settle()
  send('pointerup', at(7.9, 62))
  await settle()
  assert.deepEqual(roll().at(-1), [4, 62, 4, 100])
  await drag(at(1, 60), at(1, 60))
  const chosen = [...grid.chosen]
  send('pointerdown', at(9, 64))
  send('pointermove', at(9, 68))
  await key('Escape')
  assert.deepEqual([...grid.chosen], chosen, 'What was chosen before is chosen again')
  assert.equal(roll().length, 3)
})

test('a Piano Roll click after × or a cancelled drag deletes nothing, also when the notes look the same', async t => {
  const first = await rolling(t)
  const { sequence, settle, own, roll } = first
  sequence.setStep(1, 1, { note: 60, velocity: 100, gate: 100 })
  const same = { length: 16, notes: [four(0, 60)] }
  sequence.setNotes(1, same)
  await settle()
  await first.drag(first.at(0.5, 60), first.at(0.5, 60))
  sequence.setNotes(1, undefined)
  await settle()
  assert.ok(!first.grid.isConnected)
  const next = await openRoll(first)
  assert.deepEqual([own(), roll().length], [false, 0], 'The new roll starts empty over the same PX step')
  sequence.setNotes(1, same)
  await settle()
  await next.drag(next.at(0.5, 60), next.at(0.5, 60))
  assert.deepEqual(roll(), [[0, 60, 4, 100]])
  // A drag that began on the drawn notes ends with them.
  next.send('pointerdown', next.at(8.5, 64))
  next.send('pointermove', next.at(11.5, 64))
  sequence.setNotes(1, undefined)
  await settle()
  next.send('pointerup', next.at(11.5, 64))
  await settle()
  assert.equal(sequence.routing(1).take, undefined)
  // Click, give up a drag, click.
  sequence.setNotes(1, { length: 16, notes: [four(0, 60), four(8, 64)] })
  const { grid, at, send, drag, key } = await openRoll(first)
  await drag(at(1, 60), at(1, 60))
  send('pointerdown', at(9, 64))
  send('pointermove', at(9, 67))
  send('pointercancel', at(9, 67))
  await drag(at(1, 60), at(1, 60))
  assert.equal(roll().length, 2)
  assert.equal(grid.chosen.size, 1)
  await key('Escape')
})

test('a Piano Roll click or drag never carries over into another song', async t => {
  const first = await rolling(t, [four(0, 60)])
  const { music, settle, roll } = first
  const { documents, history, sequence } = music
  // The same notes on the same track, in a song that is opened and undone again.
  sequence.renameChannel(1, 'Lead')
  const other = documents.save()
  sequence.renameChannel(1, 'Bass')
  history.look()
  documents.load(other)
  history.look(true)
  await settle()
  assert.ok(!first.grid.isConnected)
  const lead = await openRoll(first)
  await lead.drag(lead.at(1, 60), lead.at(1, 60))
  assert.ok(history.undo())
  assert.equal(sequence.channelName(1), 'Bass')
  await settle()
  const bass = await openRoll(first)
  await bass.drag(bass.at(1, 60), bass.at(1, 60))
  assert.equal(roll().length, 1)
  assert.ok(history.redo())
  await settle()
  const { at, send } = await openRoll(first)
  send('pointerdown', at(1, 60))
  send('pointermove', at(1, 64))
  assert.ok(history.undo())
  await settle()
  send('pointerup', at(1, 64))
  await settle()
  assert.deepEqual(roll(), [[0, 60, 4, 100]])
})

test('a Piano Roll window stays with its track through selection and a rename while drawing', async t => {
  const { sequence, settle, at, send, deep, uids } = await rolling(t, [four(0, 60)])
  assert.deepEqual(uids(), ['1:roll'])
  sequence.selectChannel(2)
  await settle()
  const title = () => deep('piano-roll')[0].renderRoot.querySelector('b').textContent
  const before = title()
  send('pointerdown', at(4.5, 62))
  send('pointermove', at(7.9, 62))
  sequence.renameChannel(1, 'Bass')
  await settle()
  assert.notEqual(title(), before)
  send('pointerup', at(7.9, 62))
  await settle()
  assert.deepEqual(Array.from(sequence.written(1).notes, n => n.note), [60, 62])
  assert.equal(sequence.routing(2).take, undefined)
})

test('nothing past sixteen bars is cut by making the roll or a note longer', async t => {
  const long = [four(0, 60), { ...four(143, 60), length: 3 }, four(183, 62), { ...four(191, 64), length: 1 }]
  const { grid, sequence, settle, drag, key, roll } = await rolling(t)
  // Sixteen bars of 12 steps. The song refuses a longer roll, because its end could never play.
  sequence.clock(120, 12)
  assert.throws(() => sequence.setNotes(1, { length: 193, notes: long }), { name: 'RangeError' })
  sequence.setNotes(1, { length: 192, notes: long })
  await settle()
  const before = roll()
  const marker = { clientX: 48 + grid.x(192), clientY: 12 }
  await drag(marker, { ...marker, clientX: marker.clientX + 50 })
  assert.deepEqual([sequence.written(1).length, roll()], [192, before])
  await key('a', { ctrlKey: true })
  await key('ArrowRight', { shiftKey: true })
  for (const [i, note] of roll().entries()) assert.ok(note[2] >= before[i][2], `Note ${i}`)
  assert.equal(sequence.written(1).length, 192)
})

test('the end marker keeps the notes until it goes over a bar line', async t => {
  const { grid, sequence, settle, drag, roll } = await rolling(t, [four(0, 60), { ...four(15, 60), length: 1 }])
  sequence.clock(120, 12)
  await settle()
  const marker = { clientX: 48 + grid.x(16), clientY: 12 }
  await drag(marker, { ...marker, clientY: 17 })
  assert.deepEqual([sequence.written(1).length, roll().length], [16, 2])
  await drag(marker, { ...marker, clientX: marker.clientX + 130 })
  assert.deepEqual([sequence.written(1).length, roll().length], [24, 2], 'On to the next bar line')
})

test('a bent note cut in the Piano Roll stops where it is heard, also with swing', async t => {
  const { project, window, sequence, grid, at, drag, settle } = await rolling(t)
  const bent = { at: 0, length: 32, note: 60, velocity: 100, curves: { bend: [0, 2] } }
  const write = async swing => {
    project.tune({ audioSwing: swing })
    sequence.setNotes(1, window.JSON.parse(JSON.stringify({ length: 32, notes: [bent] })))
    await settle()
  }
  const end = () => sequence.written(1).notes[0].curves.bend.at(-1)
  for (const swing of [0, 50]) {
    await write(swing)
    // A swung step sounds late, and the bend has gone on until then.
    const heard = sequence.stepTime(3) / sequence.stepTime(32)
    assert.equal(heard > 3 / 32, swing > 0)
    grid.choose(new Set())
    await drag(at(3.2, 61), at(3.2, 61))
    await drag(at(3.5, 61), at(3.5, 60))
    assert.deepEqual(Array.from(sequence.written(1).notes, n => [n.at, n.note]), [[0, 60], [3, 60]])
    assert.ok(Math.abs(end() - 2 * heard) < 1e-9, `${end()} semitones, ${2 * heard} are heard at step 4`)
  }
  await write(0)
  // Half of the roll, so half of the bend.
  const marker = { clientX: 48 + grid.x(32), clientY: 12 }
  await drag(marker, { ...marker, clientX: marker.clientX - 120 })
  assert.deepEqual([sequence.written(1).length, sequence.written(1).notes[0].length, end()], [16, 16, 1])
})

test('a full track takes a chord over its own notes, and never half of one', async t => {
  // One less than it holds, and two of them are under the chord.
  const full = Array.from({ length: 4093 }, (_, i) => ({ at: 16 + (i % 512) * 0.125, length: 0.125, note: 20 + Math.floor(i / 512), velocity: 100 }))
  const { grid, deep, at, drag, roll, sequence, settle } = await rolling(t, [], 80)
  // Ten sixteenths in view. All the notes at once take this page minutes to draw.
  grid.look({ x: 0, y: 0 }, { x: 0, y: 0 }, 8, 1)
  sequence.setNotes(1, { length: 80, notes: [...full, four(0, 64), four(0, 67)] })
  deep('piano-roll')[0].chord = 'Triad'
  await settle()
  await drag(at(0.1, 60), at(0.1, 60))
  assert.equal(roll().length, 4096)
  assert.deepEqual(roll().slice(-3).map(([, note]) => note), [60, 64, 67])
  await drag(at(8.5, 60), at(8.5, 60))
  assert.equal(sequence.written(1).notes.length, 4096)
})

test('a queued visibility report must not close a new preset action menu', async t => {
  const { api, project, windows, deep, window, settle } = await desk(t)
  await windows.open(1, api.addDevice(project, 1, 'px'))
  await settle()
  const menu = deep('action-menu', deep('program-bar')[0])[0]
  const key = menu.shadowRoot.querySelector('button')
  const reports = []
  window.IntersectionObserver = class {
    constructor(report) { reports.push(report) }
    observe() {}
    disconnect() {}
  }
  for (let i = 0; i < 3; i++) {
    key.click()
    await menu.updateComplete
  }
  assert.equal(key.getAttribute('aria-expanded'), 'true')
  reports[0]([{ isIntersecting: false }])
  await menu.updateComplete
  assert.equal(key.getAttribute('aria-expanded'), 'true')
})

test('only the latest request reveals its note source', async t => {
  const { api, project, desktop, settle, deep } = await desk(t, 2)
  for (const channel of [1, 2]) api.addDevice(project, channel, 'px')
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  let repeats = 0
  mixer.addEventListener('open-note-source', event => {
    if (++repeats > 1) event.stopPropagation()
  }, true)
  await Promise.all([1, 2].map(channel => mixer.showSource({ channel, uid: channel + ':px', kind: 'px' })))
  await settle()
  assert.deepEqual([repeats, mixer.channel], [0, 2])
})

test('a source removed during selection does not send the mixer back to itself', async t => {
  const { api, project, desktop, sequence, settle, deep } = await desk(t, 2)
  api.addDevice(project, 1, 'px')
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  let repeats = 0
  mixer.addEventListener('open-note-source', event => {
    if (++repeats > 1) event.stopPropagation()
  }, true)
  const selecting = mixer.showSource({ kind: 'px', channel: 1, uid: '1:px', title: 'PX 01' })
  sequence.setGenerator(1, { active: 'millrace', patches: {} })
  await selecting
  await settle()
  assert.equal(repeats, 0)
})

test('a layered source opens where its chain is already drawn', async t => {
  const { sequence, windows, desktop, settle, deep, click } = await desk(t, 2)
  sequence.setStep(1, 1, { note: 60, velocity: 100 })
  sequence.setLayers(1, [2])
  await windows.open(1)
  sequence.selectChannel(2)
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  await click(mixer, 'Show PX 01, the note source')
  assert.equal(desktop.active, windows.idOf(1))
})

test('a second pattern on a track opens itself and not the first one', async t => {
  const { sequence, windows, settle, deep, click, uids, window } = await desk(t, 2)
  for (const lane of [1, 2]) sequence.setStep(lane, 1, { note: 60, velocity: 100 })
  sequence.setTrack(2, { channel: 1 })
  void windows.open(1, '1:px')
  void windows.open(1, '1:px@2')
  void windows.open(1)
  await settle()
  const chain = deep('music-track-chain').find(({ only, windowed }) => windowed && only === undefined)
  const row = deep('rack-device[data-uid="1:px@2"]').find(row => row.brokenOut === undefined)
  row.dispatchEvent(new window.CustomEvent('fold-device', { detail: true }))
  await settle()
  assert.ok(row.folded)
  await click(chain, 'Show PX 02, the note source')
  assert.equal(row.folded, false)
  assert.equal(windows.idOf(1, '1:px@2'), 'chain-1-px-2')
  assert.equal(deep('desktop-window[front]')[0].id, 'desktop-chain-1-px-2')
  assert.deepEqual(uids(), ['1:px', '1:px@2', 1])
})

test('the header of the MIDI Mixer says every name once', async t => {
  const { project, api, sequence, desktop, settle, deep } = await desk(t)
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  api.addDevice(project, 1, 'wf33')
  await desktop.open('midi')
  const [mixer] = deep('midi-channel-mixer')
  const says = async () => {
    await settle()
    return deep('.receivers', mixer)[0].textContent.replace(/\s+/g, ' ').trim()
  }
  assert.equal(await says(), 'CH 01 · WF-33 → Audio FX')
  assert.equal(deep('button', deep('.receivers music-key', mixer)[0])[0].getAttribute('aria-label'), 'WF-33 · Audio FX')
  sequence.renameChannel(1, 'Bass')
  assert.equal(await says(), 'CH 01 · Bass WF-33 → Audio FX', 'The strip is named after the channel')
  project.renameAudio(api.mixerBuses.findIndex(({ id }) => id === strip) + 1, 'Drums')
  assert.equal(await says(), 'CH 01 · Bass WF-33 → Drums · Audio FX')
})

test('Show devices reveals the selected chain, including in its own window', async t => {
  const { desktop, windows, settle, deep, click, window } = await desk(t, 2)
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  const shown = []
  window.Element.prototype.scrollIntoView = function () { shown.push(this) }
  const press = async () => {
    deep('.plays', mixer)[1].click()
    await settle()
    assert.ok(shown.at(-1)?.matches('.rack'))
    assert.equal(shown.at(-1).getRootNode().host.channel, 2)
  }
  await press()
  await click(mixer, 'Open the device chain in its own window')
  await desktop.open('midi')
  await press()
  assert.equal(desktop.active, windows.idOf(2))
  assert.ok(shown.at(-1).getRootNode().host.windowed)
})

test('Audio FX opens the routed strip unless the host handles it', async t => {
  const { project, api, desktop, settle, deep } = await desk(t)
  project.addAudioTrack()
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  api.addDevice(project, 1, 'wf33')
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  const press = () => {
    deep('.receivers music-key', mixer)[0].click()
    return settle()
  }
  const handled = []
  mixer.addEventListener('open-audio-strip', event => {
    handled.push(event.detail)
    event.preventDefault()
  }, { once: true })
  await press()
  assert.deepEqual(handled, [strip])
  assert.equal(desktop.active, 'midi')
  assert.ok(!desktop.isOpen('mixer'))
  await press()
  assert.equal(desktop.active, 'mixer')
  assert.equal(deep('music-track-chain', deep('sound-mixer')[0])[0].bus, strip)
})

test('the MIDI stack keeps its title bars and folds while an effect opens from Audio Mixer', async t => {
  const { project, api, desktop, settle, deep, click } = await desk(t)
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  for (const key of ['px', 'wf33', 'strip:EQ']) api.addDevice(project, 1, key)
  await desktop.open('midi')
  await settle()
  const [chain] = deep('music-track-chain', deep('midi-channel-mixer')[0])
  const [stack] = deep('column-stack', chain)
  const rows = () => [...stack.children].filter(el => el.matches('rack-device'))
  const order = () => rows().map(el => el.dataset.device)
  const devices = ['px', 'wf33']
  assert.deepEqual(order(), devices)
  assert.equal(deep('rack-device[data-device="EQ"]', chain).length, 0)
  assert.equal(stack.shadowRoot.querySelectorAll('slot').length, 1)
  assert.ok([...stack.children].every(el => !el.slot))
  for (const row of rows()) {
    assert.equal(row.shadowRoot.querySelectorAll('header.bar button.out').length, 1, 'One breakout per device')
    assert.ok(!row.folded, row.heading)
  }
  const [first, instrument] = rows()
  await click(first, 'Fold ' + first.heading)
  await click(chain, 'Open in Audio Mixer')
  const [audio] = deep('sound-mixer')
  const [eq] = deep('rack-device[data-device="EQ"]', audio)
  assert.equal(eq.shadowRoot.querySelectorAll('header.bar button.out').length, 1)
  assert.ok(first.folded && !instrument.folded && !eq.folded)
  await click(eq, 'Open ' + eq.heading + ' in its own window')
  assert.ok(eq.brokenOut && eq.folded)
  assert.ok(first.folded && !instrument.folded)
  assert.deepEqual(order(), devices)
  assert.ok(rows().every((row, i) => row === [first, instrument][i]), 'Title bars remain mounted')
  assert.equal(deep('rack-device[data-device="EQ"]', audio)[0], eq)
  await click(first, 'Expand ' + first.heading)
  assert.ok(!first.folded && eq.brokenOut)
})

test('switching tracks keeps one strip per track and restores the folded device', async t => {
  const { project, sequence, api, desktop, settle, deep, click } = await desk(t, 2)
  for (const channel of [1, 2]) api.addDevice(project, channel, 'px')
  api.addDevice(project, 1, 'wf33')
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  const [chain] = deep('music-track-chain', mixer)
  const rows = () => deep('column-stack > rack-device', chain)
  const strips = () => [...mixer.shadowRoot.querySelectorAll('.strips > .strip')]
  const before = strips()
  assert.equal(before.length, 2)
  const first = rows()[0]
  await click(first, 'Fold ' + first.heading)
  sequence.selectChannel(2)
  await settle()
  assert.deepEqual(rows().map(el => el.dataset.uid), ['2:px'])
  assert.ok(!rows()[0].folded)
  assert.ok(!chain.hasAttribute('beside'))
  sequence.selectChannel(1)
  await settle()
  assert.deepEqual(rows().map(el => [el.dataset.uid, el.folded]), [['1:px', true], ['1:wf33', false]])
  assert.ok(strips().length === 2 && strips().every((el, i) => el === before[i]))
  project.removeMidiTrack(1)
  await settle()
  assert.equal(strips().length, 1)
  assert.deepEqual(rows().map(el => el.dataset.uid), ['2:px'])
})

test('faces start with the connected modulation keys only', async t => {
  const { project, api, desktop, settle, deep } = await desk(t)
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('mixer')
  await settle()
  const face = deep('rack-device', deep('sound-mixer')[0]).find(el => el.getAttribute('aria-label').includes('Equalizer'))
  // jsdom draws no sockets, so the test says for the dials that they have some.
  face.dispatchEvent(new face.ownerDocument.defaultView.CustomEvent('routes-available', { bubbles: true, composed: true }))
  await settle()
  // One key in the titlebar of the window counts for every device in it.
  const view = deep('#desktop-mixer')[0]
  const key = () => deep('.used-routes', view)[0]
  assert.equal(key().textContent.trim(), 'Modulation')
  assert.equal(key().getAttribute('aria-pressed'), 'false')
  assert.ok(face.hasAttribute('data-used-only'))
  key().click()
  await settle()
  assert.equal(key().getAttribute('aria-pressed'), 'true')
  assert.ok(!face.hasAttribute('data-used-only'))
})

// ── Audio Mixer ──────────────────────────────────────────────────────────

test('Audio Mixer uses the same chain, picker, titlebar and windows', async t => {
  const { project, api, desktop, windows, settle, deep, click, uids } = await desk(t)
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  api.addDevice(project, 1, 'wf33')
  const uid = api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  const [chain] = deep('music-track-chain', mixer)
  assert.equal(chain.bus, strip)
  assert.equal(deep('music-add-device', mixer).length, 1)
  assert.deepEqual(deep('rack-add', mixer), [])
  assert.deepEqual(deep('.channel-heading', mixer), [])
  assert.deepEqual(deep('eq-studio').length, 1)
  assert.ok(deep('rack-device', mixer).every(row => row.windowed))
  await click(mixer, 'Open Equalizer in its own window')
  assert.deepEqual(uids(), [uid])
  assert.equal(deep('eq-studio').length, 1)
  windows.close()
  await settle()
  assert.equal(deep('eq-studio', mixer).length, 1)
  await click(mixer, 'Remove Equalizer')
  assert.deepEqual(deep('eq-studio'), [])
})

test('a mixer setting shows in the chain, and offers its effect when that is missing', async t => {
  const all = await desk(t)
  const { music, project, api, windows, settle, deep, errors } = all
  const strip = project.addAudioTrack()
  const field = [...api.insertOwners].find(([, { id, device }]) => id === strip && device === 'EQ')[0]
  const before = song(all)
  await music.openMixer(field)
  await settle()
  assert.equal(picker(all).chosen, 'strip:EQ')
  assert.equal(song(all), before)
  deep('music-add-device', deep('sound-mixer')[0])[0].close()
  const uid = api.addTo(project, strip, 'strip:EQ')
  await settle()
  const seen = []
  const { prototype } = deep('eq-studio')[0].constructor
  const { selectBand } = prototype
  prototype.selectBand = function (key) { seen.push([key, this.getRootNode().host.only]); return selectBand.call(this, key) }
  await music.openMixer(field)
  void windows.open(strip, uid)
  await settle()
  await music.openMixer(field)
  await settle()
  assert.deepEqual(seen, [[field, undefined], [field, uid]], 'In the mixer, then in the window that has it')
  assert.deepEqual(errors, [])
})

test('Open in Audio Mixer selects the routed strip from the MIDI rack and its window', async t => {
  const all = await desk(t)
  const { project, api, desktop, settle, deep, click, errors } = all
  const [other, strip] = [project.addAudioTrack(), project.addAudioTrack()]
  project.routeAudio(1, strip)
  api.addDevice(project, 1, 'wf33')
  api.addDevice(project, 1, 'strip:EQ')
  await desktop.open('midi')
  await settle()
  const [midi] = deep('midi-channel-mixer')
  const before = song(all)
  const open = async (chain, expected) => {
    const keys = deep('button[data-open-audio]', chain)
    assert.equal(keys.length, 1)
    assert.equal(keys[0].textContent.trim(), 'Open in Audio Mixer')
    assert.deepEqual(deep('rack-device', chain).map(row => row.dataset.device), ['wf33'])
    keys[0].click()
    await settle()
    assert.equal(desktop.active, 'mixer')
    const mixers = deep('sound-mixer')
    assert.equal(mixers.length, 1)
    assert.equal(deep('music-track-chain', mixers[0])[0].bus, expected)
    assert.equal(deep('button[data-open-audio]', mixers[0]).length, 0)
    assert.equal(deep('eq-studio', chain).length, 0)
    return mixers[0]
  }
  const [chain] = deep('music-track-chain', midi)
  assert.equal(deep('eq-studio').length, 0)
  const audio = await open(chain, strip)
  assert.equal(deep('eq-studio', audio).length, 1)
  await audio.selectSource(other)
  await desktop.open('midi')
  await settle()
  assert.equal(await open(chain, strip), audio)
  assert.equal(deep('eq-studio').length, 1)
  assert.equal(song(all), before)
  desktop.close('mixer')
  await settle()
  assert.equal(deep('eq-studio').length, 0)
  await click(midi, 'Open the device chain in its own window')
  const [windowed] = deep('desktop-window[data-guest] music-track-chain')
  project.routeAudio(1, other)
  await settle()
  await open(windowed, other)
  assert.equal(deep('eq-studio').length, 0)
  desktop.close('mixer')
  await all.windows.open(1)
  await settle()
  // A press in the same turn as disconnecting the output cannot restore it.
  const [link] = deep('button[data-open-audio]', windowed)
  project.routeAudio(1, 'off')
  const off = song(all)
  link.click()
  await settle()
  assert.equal(deep('button[data-open-audio]', windowed).length, 0)
  assert.ok(deep('button', deep('.receivers music-key', midi)[0])[0].disabled)
  assert.equal(desktop.active, all.windows.idOf(1))
  assert.ok(!desktop.isOpen('mixer'))
  assert.equal(song(all), off)
  assert.deepEqual(errors, [])
})

test('adding an effect from a detached MIDI rack reveals it on the routed strip, even in a separate audio window', async t => {
  const { project, api, desktop, windows, window, deep, settle, click, errors } = await desk(t)
  const [other, strip] = [project.addAudioTrack(), project.addAudioTrack()]
  project.routeAudio(1, strip)
  api.addDevice(project, 1, 'wf33')
  api.addTo(project, strip, 'strip:Gate')
  await windows.open(1)
  await settle()
  const [midi] = deep('desktop-window[data-guest] music-track-chain')
  const shown = []
  window.Element.prototype.scrollIntoView = function () {
    if (this.matches('rack-device')) shown.push(this)
  }
  const add = async id => {
    const key = 'strip:' + id
    const [picker] = deep('music-add-device', midi)
    assert.ok(picker.entries.some(entry => entry.key === key))
    shown.length = 0
    picker.dispatchEvent(new window.CustomEvent('add-device', { detail: { key } }))
    await settle()
    // The mixer restores the strip's scroll position on the next frame
    // before the chosen insert, or its detached window, can take focus.
    await new Promise(done => window.requestAnimationFrame(done))
    await settle()
    assert.equal(project.audioTo(1), strip)
    assert.equal(api.stripDevices(project, other).length, 0)
    assert.deepEqual(deep('rack-device', midi).map(row => row.dataset.device), ['wf33'])
    const rows = deep('rack-device').filter(row => row.dataset.uid === 'strip:' + strip + ':' + id)
    assert.equal(rows.length, 1)
    assert.ok(!rows[0].folded && !rows[0].brokenOut)
    assert.ok(shown.includes(rows[0]), 'The newly chosen effect comes into view')
    return rows[0]
  }
  const eq = await add('EQ')
  assert.equal(desktop.active, 'mixer')
  const [audio] = deep('sound-mixer')
  assert.equal(deep('music-track-chain', audio)[0].bus, strip)
  assert.ok(deep('rack-device', audio).includes(eq))
  assert.equal(deep('eq-studio', audio).length, 1)
  // MIDI was detached first. Its window must never claim this strip's effects.
  await windows.open(strip)
  await settle()
  const detached = deep('desktop-window[data-guest] music-track-chain').find(chain => chain.bus === strip)
  await click(detached, 'Fold Equalizer')
  await audio.selectSource(other)
  await windows.open(1)
  await settle()
  const reverb = await add('Reverb')
  assert.equal(desktop.active, windows.idOf(strip))
  assert.equal(deep('music-track-chain', audio)[0].bus, strip)
  assert.ok(deep('rack-device', detached).includes(reverb))
  assert.ok(deep('rack-device[data-device="EQ"]', detached)[0].folded)
  assert.deepEqual(errors, [])
})

test('the fixed devices of the returns and Master have the same bar and stay', async t => {
  const { desktop, settle, deep } = await desk(t)
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  for (const [track, names] of [['TapeA', ['Echo']], ['TapeB', ['Reverb']], ['Master', ['Stereoizer', 'Limiter']]]) {
    await mixer.selectSource(track)
    await settle()
    const rows = deep('rack-device', mixer).filter(row => names.includes(row.heading))
    assert.deepEqual(rows.map(row => [row.heading, row.windowed, row.removable]), names.map(name => [name, true, false]))
    assert.ok(!rows.some(row => row.shadowRoot.querySelector('[aria-label^=Remove]')))
  }
})

test('+ and − in the Audio Mixer work the returns, and hiding them changes nothing', async t => {
  const all = await desk(t)
  const { project, desktop, settle, deep, button, click, errors } = all
  project.addAudioTrack()
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  const letters = () => deep('mix-strip[data-return]', mixer).map(el => el.dataset.return).join('')
  assert.equal(letters(), 'AB')
  await click(mixer, 'Add return')
  await click(mixer, 'Add return')
  assert.equal(letters(), 'ABCD')
  assert.ok(button(mixer, 'Add return').disabled)
  const full = song(all)
  await click(mixer, 'Show returns')
  assert.equal(letters(), '')
  assert.equal(song(all), full)
  await click(mixer, 'Show returns')
  // The last added one is selected and goes first.
  await click(mixer, 'Remove return')
  assert.equal(letters(), 'ABC')
  await all.travel()
  assert.equal(letters(), 'ABCD')
  assert.equal(song(all), full)
  assert.deepEqual(errors, [])
})

test('one Undo brings a reset strip back with its sends to every return', async t => {
  const all = await desk(t)
  const { project, desktop, settle, deep, click, errors } = all
  const strip = project.addAudioTrack()
  project.addReturn()
  project.setSend(strip, 'A', -6)
  project.setSend(strip, 'C', -9)
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  const undo = () => deep('button', mixer).filter(b => b.textContent.trim() === 'Undo change').length
  const levels = () => ['A', 'C'].map(id => project.sendLevel(strip, id))
  await mixer.selectSource(strip)
  await settle()
  const before = song(all)
  const name = project.audioLabel(strip)
  await click(mixer, 'Reset ' + name + ' strip')
  assert.deepEqual(levels(), [-60, -60])
  assert.equal(undo(), 0)
  await click(deep('history-buttons[editing]')[0], 'Undo')
  assert.equal(song(all), before)
  assert.equal(undo(), 0)
  // With nothing but the send to C there are no settings to bring back.
  project.setSend(strip, 'A', -60)
  await settle()
  await click(mixer, 'Reset ' + name + ' strip')
  assert.deepEqual([levels(), undo()], [[-60, -60], 0])
  await click(deep('history-buttons[editing]')[0], 'Undo')
  assert.deepEqual([levels(), undo()], [[-60, -9], 0])
  assert.deepEqual(errors, [])
})

test('Undo change goes back through cleared sends and a reset, and never reaches a new return', async t => {
  const { project, desktop, settle, deep, click, errors } = await desk(t)
  const strip = project.addAudioTrack()
  project.addReturn()
  for (const id of ['A', 'C']) project.setSend(strip, id, -6)
  project.setSend('C', 'A', -12)
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  const undo = () => deep('button', mixer).filter(b => b.textContent.trim() === 'Undo change').length
  const levels = () => [project.sendLevel(strip, 'A'), project.sendLevel(strip, 'C'), project.sendLevel('C', 'A')]
  await mixer.selectSource(project.returnChannel('C'))
  await settle()
  await click(mixer, 'Reset Return C strip')
  assert.deepEqual(levels(), [-6, -6, -60], 'A return sends on to others, and that is its own')
  await click(mixer, 'Clear sends to Return C')
  assert.deepEqual(levels(), [-6, -60, -60])
  await mixer.selectSource('TapeA')
  await settle()
  await click(mixer, 'Clear sends to Return A')
  assert.deepEqual(levels(), [-60, -60, -60])
  for (const back of [[-6, -60, -60], [-6, -6, -60], [-6, -6, -12]]) {
    await click(deep('history-buttons[editing]')[0], 'Undo')
    assert.deepEqual(levels(), back)
  }
  assert.equal(undo(), 0)
  await mixer.selectSource(project.returnChannel('C'))
  await settle()
  await click(mixer, 'Clear sends to Return C')
  assert.equal(undo(), 0)
  project.removeReturn('C')
  await settle()
  assert.equal(undo(), 0)
  project.addReturn()
  await settle()
  assert.equal(undo(), 0, 'A new Return C got the undo of the old one')
  assert.deepEqual(errors, [])
})

test('releasing a held device preview cannot write its old settings into a new song or track', async t => {
  const { project, api, music, window, desktop, deep, settle } = await desk(t)
  const key = 'chain:inkreef'
  const uid = api.addDevice(project, 1, key)
  const settings = () => api.trackDevices(project, 1).find(d => d.uid === uid).settings
  settings().write({ pathMode: 1 })
  const other = music.documents.save()
  await desktop.open('midi')
  for (const replace of [
    () => music.documents.load(other),
    () => {
      project.removeMidiTrack(1)
      project.addMidiTrack()
      api.addDevice(project, 1, key)
      settings().write({ pathMode: 1 })
    },
  ]) {
    settings().write({ pathMode: 2 })
    await settle()
    const [hold] = deep('[aria-label^="Hold to preview"]')
    hold.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))
    assert.equal(settings().read().pathMode, 0)
    replace()
    await settle()
    assert.equal(settings().read().pathMode, 1)
    window.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'Enter' }))
    assert.equal(settings().read().pathMode, 1)
  }
})

test('letting go of a pattern preview keeps a preset loaded in the meantime', async t => {
  const { api, project, window, windows, deep, settle } = await desk(t)
  const modes = []
  for (const id of ['inkreef', 'crossferry', 'soundings']) {
    const uid = api.addDevice(project, 1, 'chain:' + id)
    const device = api.trackDevices(project, 1).find(d => d.uid === uid)
    device.settings.write({ pathMode: 1 })
    const named = api.programSource(device).save('Play')
    device.settings.write({ pathMode: 2 })
    await windows.open(1, uid)
    await settle()
    const rack = deep('rack-device').find(el => el.dataset.uid === uid)
    const [hold] = deep('[aria-label^="Hold to preview"]', rack)
    hold.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))
    assert.equal(device.settings.read().pathMode, 0)
    api.programSource(device).load(named.id)
    window.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'Enter' }))
    modes.push(device.settings.read().pathMode)
  }
  assert.deepEqual(modes, [1, 1, 1])
})

test('a pending tempo edit cannot change the next song', async t => {
  const { sequence, music, window, settle, deep } = await desk(t)
  const before = music.documents.save()
  const tempo = sequence.tempo
  sequence.clock(140)
  await settle()
  const bpm = deep('drag-number').find(el => el.label === 'BPM')
  bpm.shadowRoot.querySelector('input').focus()
  bpm.shadowRoot.querySelector('label').dispatchEvent(new window.WheelEvent('wheel', { deltaY: -1, cancelable: true }))
  music.documents.load(before)
  await settle()
  assert.equal(sequence.tempo, tempo)
  await new Promise(done => setTimeout(done, 400))
  assert.equal(sequence.tempo, tempo)
})

test('Save does not silently replace a preset that arrived before its storage event', async t => {
  const { api, project, window, windows, deep, settle } = await desk(t)
  const uid = api.addDevice(project, 1, 'chain:timing')
  await windows.open(1, uid)
  await settle()
  const [bar] = deep('program-bar')
  bar.dispatchEvent(new window.CustomEvent('act', { detail: 'save' }))
  await settle()
  const field = bar.shadowRoot.querySelector('input')
  field.value = 'Late'
  field.dispatchEvent(new window.Event('input'))
  await bar.updateComplete
  const action = () => bar.shadowRoot.querySelector('[type=submit]')
  assert.equal(action().textContent.trim(), 'Save')
  const key = 'waterfallmusic.presets.v1.chain:timing'
  const other = JSON.stringify([{ name: 'Late', data: { offsetMs: 20 } }])
  window.localStorage.setItem(key, other)
  action().click()
  await settle()
  assert.equal(window.localStorage.getItem(key), other)
  assert.equal(action().textContent.trim(), 'Replace')
  action().click()
  await settle()
  assert.equal(JSON.parse(window.localStorage.getItem(key))[0].data.offsetMs, 0)
})

test('removing a return mid-drag cannot hand the held dial to the next send', async t => {
  const { project, desktop, settle, window, deep } = await desk(t)
  const bus = project.addAudioTrack()
  await desktop.open('mixer')
  await settle()
  const dial = id => deep('pad-dial.send-' + id).find(item => item.label === project.audioLabel(bus) + ' Send ' + id)
  const held = dial('A').shadowRoot.querySelector('input')
  const other = dial('B')
  const before = project.sendLevel(bus, 'B')
  held.setPointerCapture = () => {}
  held.dispatchEvent(pointer(window, 'pointerdown', 100))
  project.removeReturn('A')
  await settle()
  held.dispatchEvent(pointer(window, 'pointermove', 10))
  held.dispatchEvent(pointer(window, 'pointerup', 10))
  await settle()
  assert.equal(project.sendLevel(bus, 'B'), before)
  assert.equal(held.isConnected, false)
  assert.ok(other && other === dial('B'))
})

test('blocking a send during a drag cannot open a feedback path', async t => {
  const { project, desktop, settle, window, deep } = await desk(t)
  const bus = project.addAudioTrack()
  await desktop.open('mixer')
  await settle()
  const dial = deep('pad-dial.send-A').find(dial => dial.label === project.audioLabel(bus) + ' Send A')
  const control = dial.shadowRoot.querySelector('input')
  control.setPointerCapture = () => {}
  control.dispatchEvent(pointer(window, 'pointerdown', 100))
  project.routeReturn('A', bus)
  await settle()
  assert.ok(control.isConnected && control.disabled)
  control.dispatchEvent(pointer(window, 'pointermove', 10))
  control.dispatchEvent(pointer(window, 'pointerup', 10))
  await settle()
  assert.equal(project.sendLevel(bus, 'A'), -60)
})

async function tapeInputs({ project, desktop, settle, deep, window }) {
  await desktop.open('mixer')
  await settle()
  const menu = bus => {
    const label = (bus === 'Master' ? 'Main' : project.audioLabel(bus)) + ' Tape To'
    const route = deep('music-route-menu').find(item => item.label === label)
    assert.ok(route, label)
    return route
  }
  const choose = async (bus, id) => {
    menu(bus).dispatchEvent(new window.CustomEvent('route-choose', { detail: { id: String(id) } }))
    await settle()
  }
  const blocked = (bus, id) => !!menu(bus).rows().find(row => row.id === String(id)).blocked
  return { menu, choose, blocked }
}

test('Tape To has one strip per input and never reroutes the song or tags a replacement strip', async t => {
  const host = await desk(t, 0)
  const { music, project, desktop, settle } = host
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  project.routeStrip(a, b)
  const before = music.documents.save()
  const { menu, choose, blocked } = await tapeInputs(host)
  assert.equal(menu(a).value, '0')
  assert.equal(menu('Master').value, '0')
  await choose(a, 3)
  assert.equal(blocked(b, 3), true)
  assert.equal(blocked(a, 3), false)
  await choose(b, 4)
  await choose(b, 3) // A stale choice must neither stack nor steal a route.
  assert.deepEqual([menu(a).value, menu(b).value], ['3', '4'])
  assert.equal(project.submix[a], b)
  assert.equal(music.documents.save(), before)
  desktop.close('mixer')
  await settle()
  await desktop.open('mixer')
  await settle()
  assert.equal(menu(a).value, '3')
  await choose(a, 0)
  assert.equal(blocked(b, 3), false)
  project.removeAudioTrack(b)
  assert.equal(project.addAudioTrack(), b)
  await settle()
  assert.equal(menu(b).value, '0')
  assert.equal(blocked(a, 4), false)
})

test('Tape To reserves 1 and 2 together for stereo Main while 3 and 4 stay independent', async t => {
  const host = await desk(t, 0)
  const { project, deep } = host
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  const { menu, choose, blocked } = await tapeInputs(host)
  assert.equal(deep('four-output').length, 0)
  assert.deepEqual(Array.from(menu('Master').rows(), row => row.id), ['0', '1'])
  for (const lane of [1, 2]) {
    await choose(a, lane)
    assert.equal(blocked('Master', 1), true)
    await choose('Master', 1)
    assert.equal(menu('Master').value, '0')
    assert.equal(menu(a).value, String(lane))
  }
  await choose(a, 3)
  await choose(b, 4)
  assert.equal(blocked('Master', 1), false)
  await choose('Master', 1)
  assert.equal(menu('Master').value, '1')
  for (const lane of [1, 2]) {
    assert.equal(blocked(a, lane), true)
    await choose(a, lane)
    assert.equal(menu(a).value, '3')
  }
  assert.equal(menu(b).value, '4')
  await choose('Master', 0)
  assert.equal(blocked(a, 1), false)
  assert.equal(blocked(b, 2), false)
})

test('an open Audio To menu follows changes to the sends and return paths', async t => {
  const { project, desktop, settle, deep } = await desk(t)
  const a = project.addAudioTrack()
  const b = project.addAudioTrack()
  await desktop.open('mixer')
  await settle()
  const blocked = async label => {
    const menu = deep('music-dropdown').find(menu => menu.label === label + ' Audio To')
    const field = menu.shadowRoot.querySelector('.field')
    field.click()
    await settle()
    const row = () => menu.shadowRoot.querySelector('[data-id="' + b + '"]')
    assert.equal(row().ariaDisabled, null)
    return () => {
      const off = row().ariaDisabled
      field.click()
      return off
    }
  }
  const returning = await blocked('Return A')
  project.setSend(b, 'A', -6)
  await settle()
  const first = returning()
  project.setSend(b, 'A', -60)
  project.routeReturn('A', a)
  await settle()
  const going = await blocked(project.audioLabel(a))
  project.setSend(b, 'A', -6)
  await settle()
  assert.deepEqual([first, going()], ['true', 'true'])
})

test('a pending mapping and the mixer undo belong to the open song', async t => {
  const { project, desktop, settle, deep, click, music, shell, window } = await desk(t)
  const strip = project.addAudioTrack()
  const before = music.documents.save()
  project.setSend(strip, 'A', -6)
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  await mixer.selectSource('TapeA')
  await settle()
  await click(mixer, 'Clear sends to Return A')
  const undo = () => deep('button', mixer).some(b => b.textContent.trim() === 'Undo change')
  assert.ok(!undo())
  let pending = false
  shell.dispatchEvent(new window.CustomEvent('map-target', {
    detail: { name: 'Test', feedback: cancel => { pending = !!cancel } },
  }))
  assert.ok(pending)
  music.documents.load(before)
  await settle()
  assert.deepEqual([pending, undo()], [false, false])
})

test('a strip reset takes Avenue and Constellation off this strip only and Undo puts them back', async t => {
  const { project, api, desktop, settle, deep, click } = await desk(t)
  const bus = project.addAudioTrack()
  for (const place of [bus, 'Master']) api.addTo(project, place, 'strip:Avenue')
  api.addTo(project, bus, 'constellation:prismist')
  const rack = plain(project.constellation)
  const before = plain(project.settings.avenue)
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  await mixer.selectSource(bus)
  await settle()
  await click(mixer, 'Reset ' + project.audioLabel(bus) + ' strip')
  assert.deepEqual(Object.keys(project.settings.avenue), ['Master'])
  assert.equal(project.constellation.prismist, undefined)
  await click(deep('history-buttons[editing]')[0], 'Undo')
  assert.deepEqual(plain(project.constellation), rack)
  assert.deepEqual(plain(project.settings.avenue), before)
})

test('without a rack of the host the shared mixer keeps its own', async t => {
  const { window, project, api, desktop, settle, deep } = await desk(t)
  const strip = project.addAudioTrack()
  api.addTo(project, strip, 'strip:EQ')
  await desktop.open('mixer')
  await settle()
  const [hosted] = deep('sound-mixer')
  const plain = window.document.createElement('sound-mixer')
  for (const key of hosted.constructor.elementProperties.keys())
    if (typeof key === 'string' && !['stripRack', 'track'].includes(key) && hosted[key] !== undefined) plain[key] = hosted[key]
  window.document.body.append(plain)
  await plain.selectSource(strip)
  await settle()
  assert.equal(deep('music-track-chain', plain).length, 0)
  assert.equal(deep('.channel-heading', plain).length, 1)
  assert.equal(deep('rack-add', plain).length, 1)
  assert.deepEqual(deep('rack-device', plain).map(row => [row.dataset.device, !!row.windowed]), [['EQ', false]])
  await plain.selectSource('Master')
  await settle()
  const fixed = deep('rack-device', plain).filter(row => ['Stereoizer', 'Limiter'].includes(row.heading))
  assert.deepEqual(fixed.map(row => [!!row.windowed, row.removable, typeof row.number]), [[false, undefined, 'number'], [false, undefined, 'number']])
  plain.remove()
})

test('an empty mixer has one button over its water, and it adds the first track', async t => {
  const { deep, desktop, project, settle } = await desk(t, 0)
  for (const [app, kind] of [['midi', 'midi'], ['mixer', 'audio']]) {
    void desktop.open(app)
    await settle()
    const [button, more] = deep('.empty .first')
    assert.equal(button.textContent.trim(), '+ ' + (kind === 'midi' ? 'MIDI' : 'audio') + ' track')
    assert.equal(more, undefined)
    button.click()
    await settle()
    assert.equal(project.tracks[kind].length, 1)
    assert.equal(deep('.empty .first').length, 0)
  }
})

test('a return names the input of an otherwise empty audio strip', async t => {
  const { project, desktop, settle, deep } = await desk(t, 0)
  const bus = project.addAudioTrack()
  await desktop.open('mixer')
  const strip = () => deep('mix-strip').find(el => el.track === bus)
  const status = () => deep('.status', strip())[0].textContent.trim()
  project.routeReturn('A', bus)
  project.renameReturn('A', 'Echo')
  await settle()
  assert.equal(status(), 'Return A · Echo')
  assert.equal(deep('music-route-menu.source', strip())[0].text, 'Return A · Echo')
  assert.ok(project.routedStrips().includes(bus))
  const other = project.addAudioTrack()
  project.listenTo(bus, other)
  await settle()
  const source = deep('music-route-menu.source', strip())[0]
  assert.equal(source.rows().find(row => row.id === '').label, 'No Input')
  project.listenTo(bus)
  await settle()
  assert.equal(status(), 'Return A · Echo')
  project.routeReturn('A', 'main')
  await settle()
  assert.equal(status(), 'Empty')
})

test('one Audio Mixer bar names the track and offers reset, Add device and the chain window', async t => {
  const { project, window, desktop, settle, deep, button, click, guests } = await desk(t, 0)
  const bus = project.addAudioTrack()
  project.renameAudio(1, 'Piano')
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  const bar = () => mixer.shadowRoot.querySelector('.rack')
  assert.equal(deep('.chain-title', bar())[0].textContent.replace('▾', '').trim(), 'Piano')
  assert.equal(deep('.rackbar', mixer).length, 0)
  button(bar(), 'Reset ' + project.audioLabel(bus) + ' strip')
  const [picker] = deep('music-add-device', bar())
  picker.dispatchEvent(new window.CustomEvent('add-device', { detail: { key: 'strip:EQ' } }))
  await settle()
  assert.ok(deep('rack-device[data-device=EQ]', mixer).length)
  const other = project.addAudioTrack()
  await settle()
  await mixer.selectSource(other)
  await settle()
  assert.ok(!picker.isConnected, 'The picker must not carry its search over to another strip')
  assert.equal(deep('music-add-device', bar()).length, 1)
  await mixer.selectSource(bus)
  await settle()
  await click(bar(), 'Open the device chain in its own window')
  assert.equal(guests().length, 1)
  assert.equal(deep('music-add-device', guests()[0]).length, 1)
})

test('Clear solos and Clear mutes only appear for active switches in Audio Mixer', async t => {
  const { project, desktop, settle, deep, click } = await desk(t, 0)
  const bus = project.addAudioTrack()
  await desktop.open('mixer')
  await settle()
  const [mixer] = deep('sound-mixer')
  const shown = () => deep('header .actions button', mixer).map(b => b.textContent.trim()).filter(s => /^Clear /.test(s))
  assert.deepEqual(shown(), [])
  project.tune({ ['audioMix' + bus + 'Solo']: 1, audioTapeAMute: 1 })
  await settle()
  assert.deepEqual(shown(), ['Clear solos', 'Clear mutes'])
  await click(mixer, 'Clear solos')
  assert.deepEqual(shown(), ['Clear mutes'])
  await click(mixer, 'Clear mutes')
  assert.deepEqual(shown(), [])
})

test('Four pan reads a new release position once and ignores cancelled and foreign touches', async t => {
  const { desktop, settle, deep, window } = await desk(t, 0)
  await desktop.open('four')
  await settle()
  const [tape] = deep('music-four')
  const knob = tape.shadowRoot.querySelector('.rot[data-key="pan"][data-i="0"]')
  knob.setPointerCapture = () => {}
  const send = (type, y, id = 1) => knob['onpointer' + type](Object.assign(
    pointer(window, 'pointer' + type, y), { pointerId: id },
  ))
  const s = tape.bank[0]
  s.pan = 0
  send('down', 100)
  send('up', 50, 2)
  assert.equal(s.pan, 0)
  send('up', 50)
  assert.ok(s.pan > 0)
  send('down', 100)
  send('move', 90)
  s.pan = -.4
  send('up', 90)
  assert.equal(s.pan, -.4)
  send('down', 100)
  send('cancel', 30)
  send('up', 30)
  assert.equal(s.pan, -.4)
})

test('Four keeps six tape dials live and restores the switches and settings with each cassette', async t => {
  const { desktop, settle, deep, window } = await desk(t, 0)
  await desktop.open('four')
  await settle()
  const [tape] = deep('music-four')
  const el = id => tape.shadowRoot.getElementById(id)
  const effects = el('retro')
  const fx = selector => effects.shadowRoot.querySelector(selector)
  const motor = fx('[data-switch=motor]')
  assert.equal(fx('music-dropdown'), null)
  const machine = el('mainTape')
  const picture = () => machine.querySelector('[slot=icon] svg')
  const cassette = picture().innerHTML
  assert.ok(machine.read().every(row => row.preview))
  machine.dispatchEvent(new window.CustomEvent('drop-choose', { detail: '1' }))
  assert.notEqual(picture().innerHTML, cassette)
  machine.dispatchEvent(new window.CustomEvent('drop-choose', { detail: '5' }))
  assert.equal(picture().innerHTML, cassette)
  const stock = el('mainStock')
  const choose = (menu, id) => menu.dispatchEvent(new window.CustomEvent('drop-choose', { detail: String(id) }))
  assert.equal(stock.text, 'Studio')
  assert.ok(stock.read().every(row => row.preview))
  choose(stock, 5)
  assert.equal(stock.text, 'Warm')
  choose(machine, 6)
  assert.equal(stock.text, 'Digital')
  choose(stock, 7)
  assert.equal(tape.bank[6].tape, 6)
  choose(stock, 6)
  assert.equal(stock.text, 'None')
  assert.equal(tape.bank[6].tape, 0)
  choose(stock, 5)
  assert.equal(tape.bank[6].tape, 5)
  assert.equal(el('selstock').text, 'Warm')
  const dials = [...effects.shadowRoot.querySelectorAll('input[type=range]')]
  assert.deepEqual(dials.map(dial => dial.dataset.dial), ['sag', 'rate', 'repeat', 'grind', 'freq', 'res'])
  const [depth, rate, slice, drive, cutoff, resonance] = dials
  const turn = (dial, value) => {
    dial.value = String(value)
    dial.dispatchEvent(new window.Event('input'))
  }
  assert.equal(fx('[data-switch=od]').pressed, false)
  motor.click()
  fx('[data-switch=od]').click()
  await effects.updateComplete
  assert.ok(tape.cfg.od && tape.cfg.motor && motor.pressed)
  depth.focus()
  turn(depth, .2)
  turn(drive, 9.5)
  turn(slice, 120)
  turn(rate, 7.5)
  turn(resonance, .8)
  await effects.updateComplete
  assert.equal(effects.shadowRoot.activeElement, depth)
  assert.deepEqual([tape.cfg.sag, tape.cfg.rate, tape.cfg.repeat, tape.cfg.grind, tape.cfg.res], [.2, 7.5, 120, 9.5, .8])
  assert.deepEqual([depth, rate, slice, drive, resonance].map(n => n.getAttribute('aria-valuetext')),
    ['20%', '7.5 Hz', '120 ms', '+9.5 dB', '80%'])
  assert.ok(!tape.cfg.selector && !tape.cfg.rep && !tape.cfg.ladder)
  slice.dispatchEvent(new window.Event('dblclick'))
  turn(cutoff, 0)
  await effects.updateComplete
  assert.equal(tape.cfg.repeat, 95)
  assert.ok(tape.cfg.motor && tape.cfg.od && tape.cfg.ladder && !tape.cfg.freq)
  assert.equal(fx('output').textContent, 'Muted')
  fx('#bypass').click()
  await effects.updateComplete
  assert.ok(!tape.cfg.mods && tape.cfg.od && tape.cfg.motor)
  assert.equal(fx('output').textContent, 'Bypassed')
  turn(cutoff, .5)
  await effects.updateComplete
  assert.ok(!tape.cfg.mods && tape.cfg.freq === .5)
  turn(cutoff, 0)
  await effects.updateComplete
  assert.equal(fx('[data-switch=motor]'), motor)
  for (const dial of dials) assert.equal(fx('[data-dial=' + dial.dataset.dial + ']'), dial)
  const [one,two] = el('shelf').querySelectorAll('button')
  const levels = () => tape.bank.map((_, i) => el('f' + i).valueAsNumber)
  const defaults = levels()
  for (const i of tape.bank.keys()) turn(el('f' + i), (i + 1) / 10)
  const moved = tape.bank.map(strip => strip.level)
  assert.notDeepEqual(moved, defaults)
  two.click()
  await effects.updateComplete
  assert.deepEqual(levels(), defaults)
  assert.ok(!tape.cfg.motor && !tape.cfg.od && !motor.pressed)
  assert.equal(depth.value, '0.58')
  assert.equal(drive.value, '16')
  tape.receive({ ...tape.meter, t: 1.56, peak: [.6, .5] })
  assert.equal(tape.tape.head, 0, 'a queued reading cannot advance a blank cassette')
  assert.deepEqual([...tape.meter.peak], [0, 0])
  one.click()
  await effects.updateComplete
  assert.deepEqual(levels(), moved)
  assert.equal(el('mainStock').text, 'Warm')
  assert.ok(motor.pressed && !tape.cfg.mods && !tape.cfg.freq)
  assert.equal(depth.value, '0.2')
  assert.equal(drive.value, '9.5')
  fx('[data-switch=rep]').click()
  assert.ok(tape.cfg.rep && tape.cfg.mods)
  el('stop').click()
  await effects.updateComplete
  assert.ok(!tape.cfg.rep && tape.cfg.motor && tape.cfg.od)
  window.Element.prototype.scrollIntoView = () => {}
  assert.equal(el('channel').open,false)
  el('strips').querySelector('.tag').click()
  assert.ok(el('channel').open)
  assert.match(el('channelName').textContent,/Track 1/)
  assert.equal(el('params').querySelectorAll('input:disabled').length,0)
})

function installWaveWorker(window) {
  // jsdom has no worker or Blob URL registry. Run the packed encoder on
  // a real thread and deliver the history in the window's typed-array realm.
  window.Blob = Blob
  window.URL.createObjectURL = URL.createObjectURL
  window.URL.revokeObjectURL = URL.revokeObjectURL
  window.Worker = class {
    constructor(url) {
      this.thread = waveThread(url)
      this.thread.on('message', data => {
        if (data?.result?.state) data.result.state = new window.Float64Array(data.result.state)
        this.onmessage({ data })
      })
      this.thread.on('error', () => this.onerror(new window.Event('error')))
    }
    postMessage(data, transfer) { this.thread.postMessage(data, transfer) }
    terminate() { void this.thread.terminate() }
  }
}

test('Four retains the Lit keys and read heads through selection, paste, undo and stereo export', async t => {
  const { desktop, settle, deep, window } = await desk(t, 0)
  await desktop.open('four')
  await settle()
  const [tape] = deep('music-four')
  const el = id => tape.shadowRoot.getElementById(id)
  const toolbar = el('edits')
  const key = id => toolbar.shadowRoot.getElementById(id)
  const press = async id => {
    assert.ok(!key(id).disabled, id + ' is enabled')
    key(id).click()
    await toolbar.updateComplete
  }
  const lane = el('jog0')
  const canvas = el('waves')
  const copy = key('copy')
  tape.tape.data = Array.from({ length: 4 }, (_, i) => new Float32Array(48000).fill((i+1) / 8))
  tape.load()
  await toolbar.updateComplete
  await press('select')
  lane.focus()
  lane.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true }))
  await toolbar.updateComplete
  assert.ok(el('jog0') === lane && tape.shadowRoot.activeElement === lane)
  assert.equal(tape.mark.end, 480)
  await press('copy')
  el('jog2').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight' }))
  await toolbar.updateComplete
  await press('paste')
  el('jog2').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true }))
  assert.equal(tape.mark.start, 480)
  assert.equal(tape.mark.end, 1440)
  assert.equal(tape.tape.data[2][479], 3/8)
  // The clip blends into the take on both sides, and is all there in between.
  assert.equal(tape.tape.data[2][480], 3/8)
  assert.equal(tape.tape.data[2][720], 1/8)
  assert.equal(tape.tape.data[2][959], 3/8)
  assert.equal(tape.tape.data[2][960], 3/8)
  await press('undo')
  assert.ok(tape.tape.data[2].every(x => x === 3/8))
  assert.ok(key('copy') === copy && el('waves') === canvas && el('jog0') === lane)
  for (const id of ['back','reverse','print','listen','loop','marks','player','reset']) assert.equal(el(id), null)
  assert.equal(el('save').disabled, false)
  el('save').click()
  await settle()
  const [panel] = deep('music-export')
  assert.equal(panel.shadowRoot.querySelector('input[type=number]'), null)
  assert.match(panel.shadowRoot.textContent, /Four · Tape 1.wav/)
  assert.doesNotMatch(panel.shadowRoot.textContent, /Render as loop/)
  window.AudioBuffer = class {
    constructor(options) {
      Object.assign(this, options)
      this.channels = [new Float32Array(this.length), new Float32Array(this.length)]
    }
    getChannelData(i) { return this.channels[i] }
  }
  installWaveWorker(window)
  const head = tape.tape.head
  const saved = new Promise(resolve => { panel.save = (blob, name) => resolve({ name, size: blob.size }) })
  panel.shadowRoot.querySelector('music-key.export').click()
  const file = await saved
  assert.equal(file.name, 'Tape 1.wav')
  assert.ok(file.size >= 44 + 48000*4)
  assert.equal(tape.tape.head, head)
  await settle()
  panel.shadowRoot.querySelector('[label="Switch to song"]').click()
  await settle()
  assert.ok(panel.shadowRoot.querySelector('input[type=number]'))
})

test('Export takes one bar count and refreshes the duration when the clock changes', async t => {
  const { project, desktop, music, deep, window, settle } = await desk(t)
  project.addAudioTrack()
  project.sequence.clock(120, 16)
  const before = music.documents.save()
  await desktop.open('export')
  await settle()
  const [panel] = deep('music-export')
  const bars = () => deep('input[type=number]', panel)[0]
  const duration = () => deep('output', panel)[0].textContent
  assert.equal(deep('input[type=number]', panel).length, 1)
  assert.equal(deep('music-dropdown', panel).some(m => m.label === 'Track'), false)
  const initial = bars().value
  for (const [value, valid] of [['', false], ['0', false], ['1.5', false], ['301', false], ['17', true]]) {
    bars().value = value
    bars().dispatchEvent(new window.Event('input'))
    await settle()
    assert.equal(bars().checkValidity(), valid, value)
    assert.equal(deep('music-key.export', panel)[0].disabled, !valid, value)
  }
  assert.equal(duration(), '34.00 s')
  project.sequence.clock(60, 16)
  await settle()
  assert.equal(duration(), '68.00 s')
  music.documents.load(before)
  await settle()
  assert.equal(bars().value, initial)
})

test('Export keeps only WAV options with MIDI and audio tracks present', async t => {
  const { project, desktop, deep, settle, window } = await desk(t)
  project.addAudioTrack()
  await desktop.open('export')
  await settle()
  const [panel] = deep('music-export')
  deep('summary', panel)[0].click()
  await settle()
  const fields = deep('music-dropdown', panel)
  assert.deepEqual(fields.map(el => el.label), ['Bit depth', 'Dither'])
  const [depth, dither] = fields
  const choose = async (menu, id) => {
    menu.dispatchEvent(new window.CustomEvent('drop-choose', { detail: String(id) }))
    await settle()
  }
  assert.equal(dither.text, 'Auto')
  await choose(depth, 2)
  assert.equal(dither.text, 'Off')
  assert.equal(dither.disabled, true)
  await choose(depth, 1)
  assert.equal(dither.disabled, false)
  assert.equal(dither.text, 'Auto')
  await choose(dither, 1)
  await choose(depth, 0)
  assert.equal(dither.text, 'Off')
  assert.ok(dither === deep('music-dropdown', panel)[1])
  assert.equal(deep('input[type=number]', panel).length, 1)
  assert.doesNotMatch(panel.shadowRoot.textContent, /MIDI/i)
})

test('a song load retires the previous song’s device windows and folds', async t => {
  const { project, music, api, windows, desktop, settle, uids, deep, window } = await desk(t)
  api.addDevice(project, 1, 'px')
  api.addDevice(project, 1, 'chain:pitch')
  const before = music.documents.save()
  project.sequence.renameChannel(1, 'Lead')
  await desktop.open('midi')
  await windows.open(1, '1:px')
  await settle()
  const row = () => deep('rack-device[data-device=pitch]')[0]
  row().dispatchEvent(new window.CustomEvent('fold-device', { detail: true }))
  await settle()
  assert.ok(row().folded)
  music.documents.load(before)
  await settle()
  assert.deepEqual([uids(), row().folded], [[], false])
})

test('closing and reopening a window keeps only the latest request for a preset name', async t => {
  const { api, project, window, desktop, windows, deep, settle } = await desk(t)
  await windows.open(1, api.addDevice(project, 1, 'px'))
  await settle()
  const bar = () => deep('program-bar')[0]
  bar().dispatchEvent(new window.CustomEvent('act', { detail: 'save' }))
  await settle()
  assert.ok(bar().shadowRoot.querySelector('form'))
  desktop.close(windows.idOf(1, '1:px'))
  await windows.open(1, '1:px')
  await settle()
  assert.ok(!bar().shadowRoot.querySelector('form'))
  // Let the last drawing end before the page goes.
  desktop.close(windows.idOf(1, '1:px'))
  await new Promise(done => setTimeout(done, 60))
})

test('a draft name on the chain stays with the track where it was typed', async t => {
  const { sequence, desktop, deep, settle } = await desk(t, 2)
  await desktop.open('midi')
  await settle()
  const input = () => deep('input', deep('music-channel-strip')[0])[0]
  input().focus()
  input().value = 'Old draft'
  sequence.selectChannel(1)
  await settle()
  input().blur()
  assert.equal(sequence.channelName(1), '')
  assert.equal(input().value, 'MIDI 1')
})

test('the picker can restore bypassed PX steps beside a generator', async t => {
  const { project, api, desktop, deep, settle, sequence } = await desk(t)
  sequence.setStep(1, 1, { velocity: 100 })
  api.addDevice(project, 1, 'generator:rill')
  api.devicesOn(project, 1).find(d => d.uid === '1:px').setBypassed(true)
  assert.ok(api.devicesOn(project, 1).find(d => d.uid === '1:px').bypassed)
  await desktop.open('midi')
  await settle()
  await deep('music-add-device')[0].show('px')
  await settle()
  // The picker's own key. The face it shows can have one of that name too.
  const add = deep('music-device-browser')[0].shadowRoot.querySelector('.add')
  assert.equal(add.disabled, false)
  add.click()
  await settle()
  assert.equal(sequence.pxEnabled(1), true)
})

test('no device has an Undo of its own', async t => {
  const { project, api, windows, desktop, settle, deep, uids } = await desk(t)
  // These had one. Avenue and Phase Well are drawn as devices, the others make notes.
  for (const key of ['strip:Avenue', 'chain:phasewell', 'generator:millrace', 'generator:sunbreak']) {
    const uid = api.addDevice(project, 1, key)
    await windows.open(key.startsWith('strip:') ? project.audioTo(1) : 1, uid)
    await settle()
    assert.ok(uids().includes(uid), key + ' is open')
    const names = deep('desktop-window[data-guest]').flatMap(panel => deep('button, music-key, tool-key', panel))
      .map(key => (key.label ?? key.textContent).trim())
    assert.ok(names.length > 5, key + ' has its keys')
    assert.deepEqual(names.filter(name => /^(undo|redo)/i.test(name)), [], key)
  }
  await settle()
  assert.ok(!desktop.isOpen('midi'))
})

test('a reused track starts empty and its new PX opens unfolded and can be removed', async t => {
  const { api, project, desktop, deep, settle, click } = await desk(t)
  await desktop.open('midi')
  await settle()
  const [mixer] = deep('midi-channel-mixer')
  const rows = () => deep('rack-device', mixer)
  assert.deepEqual(rows(), [])
  api.addDevice(project, 1, 'px')
  await settle()
  await click(rows()[0], 'Fold PX19Lite')
  assert.ok(rows()[0].folded)
  project.removeMidiTrack(1)
  assert.equal(project.addMidiTrack(), 1)
  await settle()
  assert.deepEqual(rows(), [])
  assert.deepEqual(plain(api.trackDevices(project, 1)), [])
  api.addDevice(project, 1, 'px')
  await settle()
  assert.deepEqual(rows().map(row => [row.dataset.uid, row.folded]), [['1:px', false]])
  await click(rows()[0], 'Remove PX19Lite')
  assert.deepEqual(rows(), [])
  assert.deepEqual(plain(api.trackDevices(project, 1)), [])
})

test('a replaced track has its own strip, chain and picker', async t => {
  const { project, music, desktop, deep, settle } = await desk(t)
  const bus = project.addAudioTrack()
  const before = music.documents.save()
  project.sequence.renameChannel(1, 'Keys')
  await desktop.open('midi')
  await desktop.open('mixer')
  await settle()
  const names = () => deep('mixer-channel-name').map(el => el.shadowRoot.querySelector('input'))
  assert.ok(names().length >= 3)
  const old = names()
  await music.launcher.open('wf33')
  assert.equal(deep('music-device-browser').length, 1)
  music.documents.load(before)
  await settle()
  assert.equal(deep('music-device-browser').length, 0)
  assert.ok(old.every(input => !input.isConnected))
  // Returns A and B are still the same ones when only the tracks go.
  const ofReturn = input => !!input.getRootNode().host.getRootNode().host?.dataset.return
  const next = names()
  assert.equal(next.filter(ofReturn).length, 2)
  project.removeMidiTrack(1)
  project.removeAudioTrack(bus)
  project.addMidiTrack()
  project.addAudioTrack()
  await settle()
  assert.ok(next.every(input => input.isConnected === ofReturn(input)))
})

test('a mixer drops the old chain from its size observer when the last track goes', async t => {
  const { desktop, project, window, settle } = await desk(t)
  const bays = new Set()
  window.ResizeObserver = class {
    seen = new Set()
    observe(node) {
      if (node.matches('.bay')) { bays.add(node); this.seen.add(node) }
    }
    unobserve(node) { this.seen.delete(node); bays.delete(node) }
    disconnect() { for (const node of this.seen) this.unobserve(node) }
  }
  await desktop.open('midi')
  await settle()
  assert.equal(bays.size, 1)
  project.removeMidiTrack(1)
  await settle()
  assert.equal(bays.size, 0)
})

test('meter samples do not read layout on every tick of the three MIDI views', async t => {
  const { desktop, deep, settle } = await desk(t)
  await desktop.open('midi')
  await settle()
  const reads = []
  for (const [tag, sample] of [['midi-channel-mixer', 'meters'], ['music-track-chain', 'tick'], ['music-channel-strip', 'meter']]) {
    const [view] = deep(tag)
    Object.defineProperty(view, 'offsetWidth', { get() { reads.push(tag); return 100 } })
    view[sample]()
    const root = view.shadowRoot
    const query = root.querySelectorAll
    root.querySelectorAll = function(selector) {
      if (selector === '.meter' || selector === '[data-tap]') reads.push(selector)
      return query.call(this, selector)
    }
    view[sample]()
    root.querySelectorAll = query
  }
  assert.deepEqual(reads, [])
  assert.ok(deep('.meter[data-reading]').length)
})

test('device taps follow the song and clear on pause without rebuilding the rack on each sample', async t => {
  const { project, api, music, sequence, desktop, settle, deep, window } = await desk(t)
  const { transport } = music
  api.addDevice(project, 1, 'px')
  sequence.setStep(1, 1, { note: 60, velocity: 96 })
  sequence.setStep(1, 9, { note: 62, velocity: 78 })
  let playing = true, position = 0.001
  Object.defineProperties(transport, {
    playing: { configurable: true, get: () => playing },
    elapsed: { configurable: true, get: () => playing ? position : undefined },
  })
  await desktop.open('midi')
  await settle()
  const [chain] = deep('music-track-chain')
  const [meter] = deep('[data-tap]', chain)
  const draw = chain.render.bind(chain)
  let renders = 0
  chain.render = () => { renders++; return draw() }
  for (const [at, expected] of [[0.001, 96], [sequence.seconds / 2 + 0.001, 78], [0.001, 96]]) {
    position = at
    chain.drawn = -Infinity
    chain.tick()
    await chain.updateComplete
    assert.equal(meter.value, expected)
  }
  assert.equal(renders, 0)
  for (playing of [false, true, false]) {
    transport.dispatchEvent(new window.Event('change'))
    await settle()
    if (playing) chain.tick()
    assert.equal(meter.value, playing ? 96 : 0)
  }
})

test('One Wave follows each visible meter pulse without redrawing the rack or its controls', async t => {
  const { project, api, music, windows, settle, deep, window } = await desk(t)
  const uid = api.addDevice(project, 1, 'chain:onewave')
  let playing = true, reads = 0
  Object.defineProperties(music.transport, {
    playing: { configurable: true, get: () => playing },
    position: { configurable: true, get: () => { reads++; return 0.25 } },
  })
  await windows.open(1, uid)
  await settle()
  const [chain] = deep('desktop-window[data-guest] music-track-chain')
  const [row] = deep('rack-device', chain)
  const [panel] = deep('music-one-wave', row)
  const pulse = () => {
    reads = 0
    chain.drawn = Infinity // The ordinary rack faces are still waiting.
    chain.tick()
    return reads
  }
  const render = panel.render.bind(panel)
  let renders = 0
  panel.render = () => { renders++; return render() }
  for (let i = 0; i < 4; i++) assert.equal(pulse(), 1, 'one live position per visible pulse')
  await panel.updateComplete
  assert.equal(renders, 0)
  for (const folded of [true, false]) {
    row.dispatchEvent(new window.CustomEvent('fold-device', { detail: folded }))
    await settle()
    assert.equal(pulse(), folded ? 0 : 1)
  }
  playing = false
  assert.equal(pulse(), 0)
  windows.close()
  await settle()
  playing = true
  assert.equal(pulse(), 0)
})

test('only the open Avenue face follows its reused meter buffer during playback', async t => {
  const { project, api, music, windows, settle, deep, window } = await desk(t, 0)
  const uid = api.addTo(project, 'Master', 'strip:Avenue')
  Object.defineProperty(music.transport, 'playing', { value: true, configurable: true })
  const values = new Float32Array(12)
  let reads = 0
  project.audio.avenueMeter = () => { reads++; return { state: 'active', values } }
  await windows.open('Master', uid)
  await settle()
  const [chain] = deep('desktop-window[data-guest] music-track-chain')
  const [row] = deep('rack-device', chain)
  const [face] = deep('music-avenue', row)
  const peak = () => face.shadowRoot.querySelector('.peak span').textContent
  const sample = async value => {
    values[10] = value
    reads = 0
    chain.drawn = -Infinity
    chain.tick()
    await face.updateComplete
    return reads
  }
  assert.equal(await sample(1), 1)
  reads = 0
  chain.drawn = Infinity
  chain.tick()
  assert.equal(reads, 0, 'the faster cursor does not speed up the other controls')
  assert.equal(peak(), '0.0')
  assert.equal(await sample(0.5), 1)
  assert.equal(peak(), '-6.0')
  row.dispatchEvent(new window.CustomEvent('fold-device', { detail: true }))
  await settle()
  assert.equal(await sample(1), 0)
  row.dispatchEvent(new window.CustomEvent('fold-device', { detail: false }))
  await settle()
  assert.equal(deep('music-avenue', row)[0], face)
  assert.equal(await sample(0.25), 1)
  assert.equal(peak(), '-12.0')
  windows.close()
  await settle()
  assert.ok(!chain.isConnected)
  assert.equal(await sample(1), 0)
})

test('changing transport and detaching in the same turn releases the old project', async t => {
  const { music, window, project } = await desk(t, 0)
  const count = watchTracks(project)
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), {
    sequence: project.sequence, transport: music.transport,
  })
  window.document.body.append(mixer)
  await mixer.updateComplete
  assert.ok(count())
  mixer.transport = mixer.output = undefined
  mixer.remove()
  await mixer.updateComplete
  assert.equal(count(), 0)
})

test('MIDI To lists only internal tracks and ignores stale hardware choices', async t => {
  const { music, desktop, deep, settle, window } = await desk(t, 2)
  let requests = 0
  Object.defineProperty(window.navigator, 'requestMIDIAccess', { configurable: true, value() { requests++ } })
  await desktop.open('midi')
  await settle()
  const mixer = deep('midi-channel-mixer')[0]
  const menu = () => deep('music-route-menu', mixer).find(el => el.label === 'MIDI channel 1 MIDI To')
  assert.deepEqual([...menu().rows()].map(row => row.id), ['0', '2'])
  const choose = async id => {
    menu().dispatchEvent(new window.CustomEvent('route-choose', { detail: { id } }))
    await settle()
  }
  await choose('2')
  await choose('find')
  await choose('port:external')
  assert.equal(music.project.sequence.routing(1).to, 2)
  assert.equal(requests, 0)
  assert.equal('midi' in music.transport, false)
  await choose('0')
  assert.equal(music.project.sequence.routing(1).to, undefined)
})

test('a queued redraw cannot subscribe a detached mixer or Export window', async t => {
  const { music, window, project } = await desk(t)
  const count = watchTracks(project)
  for (const tag of ['music-export', 'midi-channel-mixer']) {
    const panel = Object.assign(window.document.createElement(tag), {
      project, sequence: project.sequence, transport: music.transport,
    })
    window.document.body.append(panel)
    panel.remove()
    await panel.updateComplete
    assert.equal(count(), 0, tag)
  }
})

test('a MIDI fader redraw gives PX only its track pattern over the current song settings', async t => {
  const { api, project, sequence, windows, deep, settle } = await desk(t)
  sequence.setGenerator(1, { active: null, patches: {}, px: true })
  await windows.open(1, '1:px')
  await settle()
  const panel = () => deep('px24-studio')[0]
  const saved = project.settings.px24
  const first = panel().settings
  const check = () => {
    const frame = panel().settings
    assert.deepEqual(Object.keys(frame), ['px24'])
    assert.deepEqual(frame.px24, sequence.pattern(1))
    assert.equal(frame.audioTempo, sequence.tempo)
    assert.equal(frame.audioSwing, project.settings.audioSwing)
    assert.equal(frame.routes, project.settings.routes)
    for (const { key } of frame.px24.lanes) assert.equal(frame[key], project.settings[key])
  }
  check()
  sequence.setChannel(1, { volume: 82, pan: 17 })
  await settle()
  check()
  assert.equal(project.settings.px24, saved)
  sequence.setPattern(1, { ...sequence.pattern(1), on: !first.px24.on })
  sequence.clock(137, 16)
  await settle()
  check()
  assert.notEqual(panel().settings.px24.on, first.px24.on)
  assert.notEqual(panel().settings.audioTempo, first.audioTempo)
})

test('Modulation exposes both PX lanes without starting or rebuilding the pattern', async t => {
  const { api, project, sequence, windows, guests, deep, settle, window } = await desk(t)
  sequence.setGenerator(1, { active: null, patches: {}, px: true })
  sequence.setStep(1, 1, { note: 60, velocity: 100 })
  await windows.open(1, '1:px')
  await settle()
  const [guest] = guests()
  const [device] = deep('rack-device', guest)
  const [face] = deep('px24-studio', guest)
  const [matrix] = deep('.matrix', face)
  let [velocity] = deep('step-values[label=Velocity]', face)
  assert.ok(device.hasAttribute('data-used-only') && matrix.hasAttribute('data-rest'))
  assert.equal(deep('step-values', matrix).length, 2)
  const buttons = deep('button[aria-label^="Modulation ·"]', guest)
  assert.equal(buttons.length, 1)
  buttons[0].click()
  await settle()
  assert.ok(!device.hasAttribute('data-used-only'))
  assert.equal(deep('.matrix', face)[0], matrix)
  assert.equal(deep('.run', face)[0].getAttribute('aria-pressed'), 'false')
  assert.equal(deep('.steps button', guest).length, 16)

  // Paint the last step of the lower row, then cross the boundary without
  // modifying the corresponding step in the first row.
  let bars
  const measure = () => {
    bars = velocity.shadowRoot.querySelector('.bars')
    bars.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 128, bottom: 128 })
    bars.firstElementChild.getBoundingClientRect = () => ({ width: 50, height: 64 })
    bars.setPointerCapture = () => {}
  }
  measure()
  const paint = (type, clientY) => bars.dispatchEvent(Object.assign(
    new window.MouseEvent(type, { clientX: 375, clientY }), { isPrimary: true, pointerId: 1 },
  ))
  paint('pointerdown', 96)
  assert.equal(sequence.steps(1)[15].velocity, 64)
  paint('pointermove', 50)
  assert.equal(sequence.steps(1)[15].velocity, 127)
  assert.equal(sequence.steps(1)[7].velocity, 0)
  bars.dispatchEvent(new window.Event('lostpointercapture'))
  // Blank space after a short second row is not another way to hit its last step.
  sequence.clock(120, 12)
  await settle()
  // Another length is another strip, so that a held stroke ends with the old one.
  const old = velocity
  ;[velocity] = deep('step-values[label=Velocity]', face)
  assert.notEqual(velocity, old)
  assert.equal(velocity.values.length, 12)
  measure()
  let selected
  velocity.addEventListener('step-select', e => { selected = e.detail })
  paint('pointerdown', 96)
  assert.equal(selected, undefined)
})

test('TAPELORD offers Link edits on the first deck of a strip only, and no advice in its window', async t => {
  const { api, project, windows, deep, click, settle } = await desk(t)
  const strip = project.addAudioTrack()
  for (const linked of [true, false]) {
    const uid = api.addTo(project, strip, 'strip:Tape')
    await windows.open(strip, uid)
    await settle()
    const chain = deep('desktop-window[data-guest] music-track-chain').find(row => row.only === uid)
    const [face] = deep('tape-studio', chain)
    const grid = () => face.shadowRoot.querySelector('.service-grid').textContent
    const check = other => {
      assert.ok(grid().includes(other))
      assert.equal(grid().includes('Link edits'), linked)
      assert.equal(face.shadowRoot.querySelector('.service > p'), null)
    }
    face.shadowRoot.querySelector('.service-toggle').click()
    await settle()
    check('Quality')
    await click(face, 'Cassette')
    await click(face, 'Calibrate')
    check('Magnetic rate')
  }
})

test('a setting jump opens the dormant AUDIOWARMER bank without switching models or bands', async t => {
  const all = await desk(t)
  const { api, project, windows, guests, deep, settle } = all
  const key = 'strip:AUDIOWARMER'
  await windows.open(1, api.addDevice(project, 1, key))
  await settle()
  const [chain] = deep('music-track-chain', guests()[0])
  const [face] = deep('audiowarmer-device', chain)
  const before = song(all)
  for (const selector of ['.bands', '.coating', '.valve-controls', '.times']) {
    const [bank] = deep(selector, face)
    const control = [...bank.querySelectorAll('flow-slider')].at(-1)
    assert.ok(bank.hasAttribute('data-rest'), selector)
    assert.ok(await chain.revealSetting(key, control.param))
    assert.ok(control.isConnected && !bank.hasAttribute('data-rest'), selector)
  }
  assert.equal(song(all), before)
})

test('a Constellation effect window follows its effect from an audio strip to a return and Main', async t => {
  const { api, project, music: { launcher }, desktop, windows, settle, deep, uids, errors } = await desk(t)
  api.addDevice(project, 1, 'chain:onewave')
  const uid = api.addDevice(project, 1, 'constellation:bentreed')
  const chain = () => deep('desktop-window[data-guest] music-track-chain').find(row => row.only === uid)
  assert.ok(!desktop.isOpen('midi'))
  await launcher.open('constellation-bentreed')
  await settle()
  const strip = project.audioTo(1)
  const open = windows.idOf(strip, uid)
  assert.ok(open)
  assert.equal(chain().bus, strip)
  for (const bus of ['TapeA', 'Master']) {
    // Reassign the open slot. Adding by model would create a second insert.
    project.setConstellation({
      ...project.constellation,
      bentreed: { ...project.constellation.bentreed, strip: bus, index: 0 },
    })
    await settle()
    assert.deepEqual(uids(), [uid])
    assert.equal(windows.idOf(bus, uid), open)
    assert.equal(chain().bus, bus)
  }
  api.stripDevices(project, 'Master').find(row => row.uid === uid).remove()
  await settle()
  assert.deepEqual(uids(), [])
  assert.ok(!desktop.isOpen('midi'))
  assert.deepEqual(errors, [])
})

test('drag a Constellation insert across other effects and use its rack controls with MIDI Mixer closed', async t => {
  const { api, project, windows, desktop, settle, deep, click, window, errors } = await desk(t, 0)
  const strip = project.addAudioTrack()
  for (const uid of ['strip:Gate', 'constellation:icesieve', 'constellation:bentreed'])
    api.addTo(project, strip, uid)
  await windows.open(strip)
  await settle()
  const rows = () => deep('rack-device').filter(row => row.dataset.group === strip && row.offset !== undefined)
  const bend = () => rows().find(row => row.dataset.uid === 'constellation:bentreed')
  assert.deepEqual(rows().map(row => row.offset), [0, 1, 2])
  rows().forEach((row, i) => {
    row.getBoundingClientRect = () => ({ top: 40 * i, bottom: 40 * (i + 1), left: 0, right: 100 })
  })
  const head = bend().shadowRoot.querySelector('header')
  head.setPointerCapture = () => {}
  head.hasPointerCapture = () => false
  head.dispatchEvent(pointer(window, 'pointerdown', 100))
  head.dispatchEvent(pointer(window, 'pointermove', 10))
  head.dispatchEvent(pointer(window, 'pointerup', 10))
  await settle()
  assert.deepEqual(rows().map(row => row.dataset.device), ['bentreed', 'Gate', 'icesieve'])
  assert.equal(project.constellation.bentreed.index, 0)
  assert.ok(deep('stereo-meter', bend()).some(m => m.stage === 'host:constellation:bentreed' && m.bus === strip))
  const title = bend().heading
  const folded = bend().folded
  await click(bend(), (folded ? 'Expand ' : 'Fold ') + title)
  assert.equal(bend().folded, !folded)
  await click(bend(), 'Next preset of ' + title)
  await click(bend(), 'Next preset of ' + title)
  assert.equal(bend().program.name, 'Soft clip')
  await click(bend(), 'Previous preset of ' + title)
  assert.equal(bend().program.name, 'Brass bend')
  await click(bend(), title + ' power')
  assert.equal(project.constellation.bentreed.on, false)
  await click(bend(), 'Remove ' + title)
  assert.equal(bend(), undefined)
  assert.equal(project.constellation.icesieve.index, 1)
  assert.ok(!desktop.isOpen('midi'))
  assert.deepEqual(errors, [])
})

test('sample instruments open without a session pad switch', async t => {
  const { sequence, windows, guests, deep, settle } = await desk(t)
  sequence.editChain(1, { add: 'cirrusbay' })
  await windows.open(1, '1:chain:cirrusbay')
  await settle()
  const [cirrus] = guests()
  assert.ok(cirrus)
  assert.equal(deep('midi-sampler', cirrus).length, 0)
  assert.ok(!deep('music-key,button', cirrus).some(key => /^(Sampler|Loaded) pads$/.test(key.textContent.trim())))
})

test('Piano Roll and PX keep their own meters and the roll has one remove button', async t => {
  const { api, project, sequence, desktop, settle, deep, music: { documents } } = await desk(t, 2)
  sequence.setStep(1, 1, { note: 60, velocity: 90 })
  api.addDevice(project, 1, 'roll')
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  const [host] = deep('music-track-chain')
  const row = id => host.shadowRoot.querySelector(`rack-device[data-device="${id}"]`)
  const meter = id => row(id).querySelector('music-note-meter')
  assert.ok(meter('px'))
  assert.equal(meter('roll'), null)
  sequence.setNotes(1, { length: 16, notes: [{ at: 0, length: 2, note: 60, velocity: 90 }] })
  await settle()
  assert.ok(meter('px'))
  assert.ok(meter('roll'))
  const before = documents.save()
  const roll = row('roll')
  assert.ok(roll.shadowRoot.querySelector('button[aria-label="Remove Piano Roll"]'))
  if (!roll.folded) {
    roll.shadowRoot.querySelector('button[aria-label="Fold Piano Roll"]').click()
    await settle()
  }
  assert.ok(roll.folded)
  const source = host.shadowRoot.querySelector('.from')
  assert.equal(source.querySelector('.off'), null)
  source.querySelector('button[aria-label="Show Piano Roll, the note source"]').click()
  await settle()
  assert.ok(!roll.folded)
  assert.ok(documents.save() === before)
})

test('the roll adds its own source label and meter beside a Note Water Motel pulse', async t => {
  const { api, project, sequence, desktop, settle, deep } = await desk(t, 2)
  const key = 'generator:notemotel'
  api.addDevice(project, 1, key)
  const state = sequence.generator(1)
  state.patches.notemotel.stepSource = 1
  sequence.setGenerator(1, state)
  const device = () => api.trackDevices(project, 1).find(d => d.entry.key === key)
  device().setBypassed(true)
  device().setBypassed(false)
  api.addDevice(project, 1, 'roll')
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  const root = deep('music-track-chain')[0].shadowRoot
  const sources = () => [...root.querySelectorAll('.from button')].map(b => b.textContent.trim())
  const meter = id => root.querySelector(`rack-device[data-uid="1:${id}"] music-note-meter`)
  assert.deepEqual(sources(), ['Note Water Motel'])
  assert.ok(meter(key))
  assert.equal(sequence.written(1).notes.length, 0)
  sequence.setNotes(1, { length: 16, notes: [four(1, 67)] })
  await settle()
  assert.deepEqual(sources(), ['Note Water Motel', 'Piano Roll'])
  assert.ok(meter(key))
  assert.ok(meter('roll'))
  sequence.setNotes(1, undefined)
  await settle()
  assert.deepEqual(sources(), ['Note Water Motel'])
  assert.ok(meter(key))
})

test('a generator beside a monitored input keeps its label and meter through its first switch', async t => {
  const { api, project, sequence, desktop, settle, deep, window } = await desk(t, 2)
  const key = 'generator:millrace'
  api.addDevice(project, 1, key)
  sequence.setStep(2, 1, { note: 60, velocity: 90 })
  sequence.setRouting(1, window.structuredClone({ feed: { source: 2, stage: 'channel' } }))
  api.addDevice(project, 1, 'roll')
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  const root = deep('music-track-chain')[0].shadowRoot
  const sources = () => [...root.querySelectorAll('.from button')].map(b => b.textContent.trim())
  const meter = () => root.querySelector(`rack-device[data-uid="1:${key}"] music-note-meter`)
  const before = sources()
  assert.equal(before.length, 2)
  assert.ok(before.includes('Millrace'))
  assert.ok(meter())
  const device = () => api.trackDevices(project, 1).find(d => d.entry.key === key)
  device().setBypassed(true)
  await settle()
  assert.ok(!sources().includes('Millrace'))
  device().setBypassed(false)
  await settle()
  assert.deepEqual(sources(), before)
  assert.ok(meter())
})

test('Four keeps its Mixer Sync latch when the deck closes and reopens', async t => {
  const { desktop, settle, deep, window } = await desk(t, 0)
  await desktop.open('four')
  await settle()
  const [tape] = deep('music-four')
  const key = () => tape.shadowRoot.getElementById('link')
  const pressed = () => key().getAttribute('aria-pressed')
  assert.equal(pressed(), 'false')
  const clock = Object.assign(new window.EventTarget(), { starting: true, playing: true })
  tape.transport = clock
  tape.tape.data = Array.from({ length: 4 }, () => new Float32Array(480))
  tape.cfg.speed = 1.25
  const commands = []
  tape.play = () => { commands.push('play'); tape.playing = true }
  tape.stop = () => { commands.push('stop'); tape.playing = false }
  const tick = () => clock.dispatchEvent(new window.Event('change'))
  key().click()
  assert.equal(pressed(), 'true')
  desktop.close('four')
  tick()
  assert.deepEqual(commands, [])
  clock.starting = false
  tick()
  tick()
  clock.playing = false
  tick()
  tick()
  clock.playing = true
  tick()
  assert.deepEqual(commands, ['play', 'stop', 'play'])
  await desktop.open('four')
  await settle()
  assert.equal(pressed(), 'true')
  key().click()
  clock.playing = false
  tick()
  assert.equal(pressed(), 'false')
  assert.equal(tape.cfg.speed, 1.25)
  assert.deepEqual(commands, ['play', 'stop', 'play'], 'unlink leaves running tape alone')
})

test('Four LCD faders retain send amounts and expose their calibrated values', async t => {
  const { desktop, settle, deep, window } = await desk(t, 0)
  await desktop.open('four')
  await settle()
  const [tape] = deep('music-four')
  const el = id => tape.shadowRoot.getElementById(id)
  const input = id => el(id).shadowRoot.querySelector('input')
  const set = (id, value) => {
    const slider = input(id)
    slider.value = String(value)
    slider.dispatchEvent(new window.Event('input'))
  }
  const first = input('knb0')
  el('addb0').click()
  await settle()
  assert.equal(first.value, '85')
  set('knb0', 29)
  set('rate', 1.25)
  set('push', 6.5)
  set('decay', 52)
  await settle()
  assert.equal(first.getAttribute('aria-valuetext'), '29%')
  assert.equal(tape.cfg.speed, 1.25)
  assert.equal(tape.bank[5].push, 6.5)
  assert.equal(tape.bank[4].decay, .52)
  el('addb0').click()
  await settle()
  assert.equal(first.value, '0')
  assert.equal(tape.bank[0].b, 0)
  el('addb0').click()
  await settle()
  assert.equal(tape.bank[0].b, .29)
  assert.equal(first, input('knb0'))
  assert.equal(first.value, '29')
})

async function fourDesk(t) {
  const host = await desk(t, 0)
  const { desktop, settle, deep, window } = host
  await desktop.open('four')
  await settle()
  const [deck] = deep('music-four')
  const el = id => deck.shadowRoot.getElementById(id)
  const click = (id, detail = 1) => el(id).dispatchEvent(new window.MouseEvent('click', { detail }))
  const fill = () => {
    deck.tape.data = Array.from({ length: 4 }, () => new Float32Array(48000).fill(.25))
    deck.load()
  }
  return { ...host, deck, el, click, fill }
}

test('Four keeps a failed fader command visible until local Play succeeds', async t => {
  const { deck, el, window, fill, settle } = await fourDesk(t)
  fill()
  const data = deck.tape.data
  const clock = Object.assign(new window.EventTarget(), { starting: false, playing: false })
  deck.transport = clock
  el('link').click()
  let disposed = 0, starts = 0
  deck.audio = {
    send() { deck.failed('Four could not send the tape command. DataCloneError') },
    dispose() { disposed++ },
  }
  deck.playing = true
  const send = value => el('kna0').dispatchEvent(new window.CustomEvent('lcd-input', { detail: value }))
  send(35)
  assert.equal(disposed, 1)
  assert.equal(deck.playing, false)
  assert.match(deck.playbackError, /DataCloneError.*Play/)
  send(57)
  deck.start = async () => { starts++; return starts === 2 }
  deck.wake()
  clock.playing = true
  clock.dispatchEvent(new window.Event('change'))
  await settle()
  assert.equal(starts, 0)
  assert.equal(deck.tape.data, data)
  assert.equal(deck.bank[0].a, .57)
  assert.equal(el('msg').textContent, deck.playbackError)
  el('play').click()
  await settle()
  assert.equal(starts, 1)
  assert.match(el('msg').textContent, /DataCloneError/)
  el('play').click()
  await settle()
  assert.equal(starts, 2)
  assert.equal(deck.playbackError, '')
  assert.equal(deck.playing, true)
})

test('Four sleeps when parked and scrubbing a track clears just that waveform', async t => {
  const { deck, el, window, fill } = await fourDesk(t)
  const frame = () => new Promise(done => window.requestAnimationFrame(done))
  const canvas = el('waves')
  const cleared = []
  const ctx = { setTransform() {}, fillRect() {}, clearRect(...area) { cleared.push(area) } }
  canvas.getContext = () => ctx
  Object.defineProperty(deck, 'clientWidth', { value: 900 })
  Object.defineProperties(canvas, { clientWidth: { value: 160 }, clientHeight: { value: 208 } })
  fill()
  await frame()
  assert.equal(cleared.length, 4)
  assert.equal(deck.animation, 0)
  cleared.length = 0
  const jog = id => el(id).dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight' }))
  jog('jog1')
  jog('jog1')
  await frame()
  assert.deepEqual(cleared, [[0, 52, 160, 52]])
  assert.equal(deck.animation, 0)
  cleared.length = 0
  jog('jog4')
  await frame()
  assert.equal(cleared.length, 4)
  assert.equal(deck.animation, 0)
})

test('Four draws equal peaks together and moves delayed heads over a stationary full tape', async t => {
  const { deck, el } = await fourDesk(t)
  const canvas = el('waves')
  const cleared = [], fills = []
  const ctx = {
    setTransform() {},
    clearRect(...rect) { cleared.push(rect) },
    fillRect(...rect) { fills.push(rect) },
  }
  let width = 600
  Object.defineProperties(canvas, { clientWidth: { get: () => width }, clientHeight: { value: 208 } })
  canvas.getContext = () => ctx
  deck.tape.data = Array.from({ length: 4 }, () => new Float32Array(48000))
  deck.tape.data[0].fill(1, 0, 24000)
  deck.load()
  const draw = head => {
    cleared.length = fills.length = 0
    deck.motion.draw(1000 * head, head, deck.meter)
  }
  draw(0)
  // At 100 pixels per second the half-second take occupies columns 300–349.
  assert.deepEqual(fills.slice(1, 4), [[0, 26, 300, 1], [300, 2, 50, 48], [350, 26, 250, 1]])
  assert.ok(fills.length < 20, 'silence, including the three empty tracks, uses one rectangle per run')
  draw(.01)
  assert.deepEqual(cleared, [[0, 0, 600, 52]], 'only the recorded track scrolls in scrub mode')
  deck.tapeEdit('select')
  draw(0)
  assert.equal(cleared.length, 4)
  const heads = () => [...deck.shadowRoot.querySelectorAll('#heads i')].map(el => el.style.transform)
  deck.meter.lag = [0, 100, 0, 0, 50]
  draw(.25)
  assert.deepEqual(heads(), ['translateX(120px)', 'translateX(60px)', 'translateX(120px)', 'translateX(120px)'])
  assert.deepEqual([cleared, fills], [[], []])
  deck.edit([{ lane: 2, start: 0, samples: Float32Array.of(1) }])
  draw(.5)
  assert.deepEqual(cleared, [[0, 104, 600, 52]])
  assert.ok(fills.some(([, y, , h]) => y === 106 && h === 48))
  width = 300
  draw(.5)
  assert.equal(cleared.length, 4)
  assert.equal(heads()[1], 'translateX(105px)')
  deck.tapeEdit('select')
  draw(.5)
  assert.equal(cleared.length, 4)
  draw(.55)
  assert.deepEqual(cleared, [[0, 0, 300, 52], [0, 104, 300, 52]], 'the new sound scrolls too')
  deck.tapeEdit('undo')
  draw(.55)
  assert.deepEqual(cleared, [[0, 104, 300, 52]], 'erase the last sound once')
  draw(.6)
  assert.deepEqual(cleared, [[0, 0, 300, 52]], 'the silent lane is stationary again')
  deck.bank[2].mute = !deck.bank[2].mute
  draw(.6)
  assert.deepEqual(cleared, [[0, 104, 300, 52]], 'muting a silent lane still updates its colour')
})

test('Four moves each cursor over the waveform overview without repainting the tape', async t => {
  const { deck, el, window, fill } = await fourDesk(t)
  const frame = () => new Promise(done => window.requestAnimationFrame(done))
  const canvas = el('waves')
  let columns = 0
  const cleared = []
  canvas.getContext = () => ({ setTransform() {}, fillRect() { columns++ }, clearRect(...area) { cleared.push(area) } })
  Object.defineProperty(deck, 'clientWidth', { value: 900 })
  Object.defineProperties(canvas, { clientWidth: { value: 1000 }, clientHeight: { value: 208 } })
  fill()
  deck.tapeEdit('select')
  await frame()
  assert.ok(columns > 0)
  columns = cleared.length = 0
  const meter = { ...deck.meter, turn: deck.turn, lag: [0, 100, 200, 300, 50] }
  for (let i = 1; i <= 20; i++) {
    deck.receive({ ...meter, t: i / 40 })
    await frame()
  }
  assert.equal(columns, 0)
  assert.equal(cleared.length, 0)
  for (let i = 0; i < 4; i++) assert.equal(el('heads').children[i].style.transform, 'translateX(' + (450 - 100 * i) + 'px)')
  deck.edit([{ lane: 2, start: 42, samples: new Float32Array(80) }])
  await frame()
  assert.deepEqual(cleared, [[0, 104, 1000, 52]])
  deck.tapeEdit('select')
  await frame()
  assert.equal(cleared.length, 5)
})

test('Four Punch reuses seconds fields, keeps focus targets and blocks unrouted tracks', async t => {
  const host = await fourDesk(t)
  const { deck, el, project, window, fill, settle } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  await choose(bus, 1)
  fill()
  const toolbar = el('edits')
  const key = id => toolbar.shadowRoot.getElementById(id)
  const press = async id => {
    assert.equal(key(id).disabled, false)
    key(id).click()
    await settle()
  }
  const modes = []
  deck.record = mode => modes.push(mode)
  await settle()
  assert.equal(key('punch'), null)
  await press('select')
  const button = key('punch')
  assert.equal(deck.selecting, true)
  assert.equal(button.disabled, true)
  const extend = i => el('jog' + i).dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true }))
  extend(2)
  await settle()
  assert.equal(button.disabled, true)
  assert.match(toolbar.shadowRoot.textContent, /Tape To/)
  extend(0)
  await settle()
  assert.equal(button.disabled, true, 'the routed track must also be armed')
  el('arm0').click()
  await settle()
  assert.equal(button.disabled, false)
  const range = toolbar.shadowRoot.querySelector('music-frame-range')
  const [start,end] = range.shadowRoot.querySelectorAll('input')
  const change = async (input, value) => {
    input.value = value
    input.dispatchEvent(new window.Event('change'))
    await settle()
  }
  await change(end, '.25')
  await change(start, '.5')
  assert.equal(end.value, '0.5')
  assert.equal(button.disabled, true)
  await change(end, '.3')
  assert.equal(start.value, '0.3')
  assert.equal(button.disabled, true)
  await change(end, '.75')
  await change(start, '.123456')
  assert.equal(deck.mark.start, 5926)
  assert.equal(deck.mark.end, 36000)
  await change(end, '1.1')
  assert.equal(deck.mark.end, 36000)
  assert.equal(end.value, '0.75')
  assert.ok(button === key('punch') && start === range.shadowRoot.querySelector('input'))
  await press('punch')
  await press('overdub')
  assert.deepEqual(modes, ['punch', 'overdub'])
  await press('select')
  assert.equal(key('punch'), null)
  assert.equal(toolbar.shadowRoot.querySelector('music-frame-range'), null)
})

test('Four requires a route and an arm even if the song has content', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, settle, sequence } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  sequence.setStep(project.addMidiTrack(), 1, { note: 55, velocity: 100 })
  sequence.setBars(8)
  await settle()
  assert.equal(el('bars'), null)
  assert.equal(el('capture').disabled, true)
  assert.equal(el('capture').textContent.trim(), 'Record')
  for (let n = 0; n < 4; n++) assert.equal(el('arm' + n).disabled, true)
  await choose(bus, 3)
  assert.equal(el('arm2').disabled, false)
  assert.equal(el('capture').disabled, true)
  el('arm2').click()
  await settle()
  assert.equal(el('capture').disabled, false)
  await choose(bus, 4)
  assert.equal(el('arm2').disabled, true)
  assert.equal(el('capture').disabled, true, 'moving a source never arms its new destination')
  assert.equal(deck.tape.data.length, 0)
})

test('Four shows both Main input peaks before arming and scrolls uncommitted input while recording', async t => {
  const host = await fourDesk(t)
  const { deck, el, window, settle } = host
  const { choose } = await tapeInputs(host)
  await choose('Master', 1)
  await settle()
  const patch = el('source').querySelector('music-tape-inputs')
  let reads = 0
  patch.reader = (id, stage) => {
    assert.equal(id, 'Master')
    assert.equal(stage, 'Limiter')
    reads++
    return [.5, .25]
  }
  await patch.updateComplete
  assert.equal(reads, 1)
  assert.deepEqual([...patch.querySelectorAll('small')].map(n => n.textContent), ['-6', '-12', '', ''])
  assert.equal(el('capture').disabled, true)
  el('arm1').click()
  const take = deferred()
  let advance
  deck.transport = Object.assign(new window.EventTarget(), { playing: true, starting: false })
  deck.startRecording = async (_, routes, seconds, signal, progress) => {
    advance = progress
    signal.addEventListener('abort', () => take.resolve([]))
    return { done: take.promise }
  }
  const canvas = el('waves')
  const fills = []
  canvas.getContext = () => ({ setTransform() {}, clearRect() {}, fillRect(...rect) { fills.push(rect) } })
  Object.defineProperties(canvas, { clientWidth: { value: 600 }, clientHeight: { value: 208 } })
  const pending = deck.record()
  await settle()
  const input = [new Float32Array(100).fill(1), new Float32Array(100), undefined, undefined]
  for (const time of [.25, .5]) {
    advance(time, input)
    fills.length = 0
    deck.motion.draw(1000 * time, 0, deck.meter)
    assert.equal(el('state').textContent, 'REC')
    assert.equal(el('lcdpos').getAttribute('aria-label'), '0' + time.toFixed(2) + ' seconds')
    assert.ok(fills.some(([x, , w]) => x === 300 - time * 100 && w === time * 100))
    assert.equal(deck.tape.data.length, 0)
    assert.equal(el('ms0').value, '0')
  }
  el('cancelCapture').click()
  await pending
  deck.motion.draw(600, 0, deck.meter)
  assert.equal(el('state').textContent, 'STOP')
  assert.equal(el('lcdpos').getAttribute('aria-label'), '00.00 seconds')
  assert.equal(deck.tape.data.length, 0)
})

test('Four keeps a cancelled first take visible after losing its armed input', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, settle } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  await choose(bus, 2)
  el('arm1').click()
  el('capture').click()
  await settle()
  assert.ok(deck.pending)
  await choose(bus, 0)
  assert.equal(deck.pending, undefined)
  assert.equal(el('capture').disabled, true)
  project.renameAudio(1, 'Keys')
  assert.match(el('captureState').textContent, /Cancelled.*T2 disconnected.*unchanged/)
  assert.equal(deck.tape.data.length, 0)
})

test('Four can cancel a take waiting for mixer playback without touching existing audio', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, settle, fill } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 1)
  el('arm0').click()
  await settle()
  const old = deck.tape.data
  el('capture').click()
  await settle()
  const pending = deck.pending
  assert.ok(pending && !pending.signal.aborted)
  assert.equal(el('cancelCapture').hidden, false)
  el('cancelCapture').click()
  await settle()
  assert.equal(pending.signal.aborted, true)
  assert.equal(deck.pending, undefined)
  assert.equal(deck.tape.data, old)
  assert.equal(el('capture').disabled, false)
})

// Keep the live recorder's stop/final-data handshake. The mounted desk has no audio device.
function captureSession(deck, lane, level) {
  const take = deferred()
  const data = Array.from({ length: 4 }, (_, i) => new Float32Array(4800).fill(i === lane ? level : 0))
  const taps = []
  deck.startRecording = async (_project, routes, _seconds, _signal, _progress, _cue, captured) => {
    for (const [bus, input] of routes) taps.push([bus, input])
    return { done: take.promise, stop() { captured(); take.resolve(data) } }
  }
  return taps
}

test('Four waits for the mixer cue and takes the current free-running position', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, settle, fill } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 1)
  el('arm0').click()
  const clock = Object.assign(new window.EventTarget(), { starting: false, playing: false })
  deck.transport = clock
  deck.playing = true
  deck.tape.head = .1
  captureSession(deck, 0, .75)
  const record = deck.startRecording
  let cue
  deck.startRecording = (...args) => {
    cue = args[5]
    return record(...args)
  }
  el('capture').click()
  await settle()
  assert.equal(typeof clock.prepareRecording, 'function')
  deck.tape.head = .6
  // The tape is moving at half speed. It rolls another 27.5 ms during
  // the 55 ms between the mixer announcing Play and sending the pulse.
  deck.meter.v = .5
  const context = Object.getOwnPropertyDescriptor(project.audio, 'context')
  Object.defineProperty(project.audio, 'context', { configurable: true, value: { currentTime: 3 } })
  clock.playbackStart = 3.055
  clock.playing = true
  try {
    clock.dispatchEvent(new window.Event('change'))
    await settle()
  } finally {
    if (context) Object.defineProperty(project.audio, 'context', context)
    else delete project.audio.context
  }
  el('stop').click()
  await settle()
  assert.equal(cue, clock.playbackStart)
  assert.equal(clock.prepareRecording, undefined)
  assert.equal(deck.tape.data[0][7200], .25)
  assert.equal(deck.tape.data[0][30119], .25)
  assert.equal(deck.tape.data[0][31200], .75)
  assert.equal(deck.tape.data[0][34560], .75)
  assert.equal(deck.tape.data[0][34920], .25)
})

test('Four cancels a cold input on synced Stop before the recorder is ready', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, fill, settle } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 1)
  const clock = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  deck.transport = clock
  deck.start = async () => true
  el('link').click()
  el('arm0').click()
  const gate = deferred()
  deck.startRecording = async (_project, _routes, _seconds, signal) => {
    await gate.promise
    signal.throwIfAborted()
    return { done: Promise.resolve(Array.from({ length: 4 }, () => new Float32Array(4800).fill(.9))) }
  }
  el('capture').click()
  const loading = deck.pending
  assert.ok(loading && !deck.recorder)
  assert.equal(el('captureState').textContent, 'Opening mixer input')
  clock.playing = false
  clock.dispatchEvent(new window.Event('change'))
  gate.resolve()
  await settle()
  assert.equal(loading.signal.aborted, true)
  assert.equal(deck.pending, undefined)
  assert.equal(deck.tape.data[0][2400], .25)
  assert.match(el('captureState').textContent, /Cancelled/)
})

test('Four cancels a waiting take when the page is cached', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, settle, fill } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 1)
  el('arm0').click()
  el('capture').click()
  await settle()
  const waiting = deck.pending
  window.dispatchEvent(new window.PageTransitionEvent('pagehide', { persisted: true }))
  window.dispatchEvent(new window.PageTransitionEvent('pageshow', { persisted: true }))
  await settle()
  assert.ok(waiting.signal.aborted)
  assert.equal(deck.pending, undefined)
  assert.equal(deck.transport.prepareRecording, undefined)
  assert.match(el('captureState').textContent, /Cancelled/)
})

test('Four Stop writes a partial take at the parked head on only the armed input', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, settle, fill } = host
  const armed = project.addAudioTrack(), unarmed = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(armed, 3)
  await choose(unarmed, 4)
  deck.tape.head = .25
  el('arm2').click()
  const clock = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  deck.transport = clock
  const taps = captureSession(deck, 2, .75)
  el('capture').click()
  await settle()
  assert.deepEqual(taps, [[armed, 3]])
  assert.ok(deck.tape.data[2].every(x => x === .25), 'a pending take leaves the tape alone')
  el('stop').click()
  await settle()
  assert.equal(deck.pending, undefined)
  assert.equal(clock.playing, true)
  for (const i of [0, 1, 3]) assert.ok(deck.tape.data[i].every(x => x === .25))
  const lane = deck.tape.data[2]
  assert.equal(lane.length, 48000)
  assert.ok(lane.subarray(0, 12000).every(x => x === .25))
  assert.equal(lane[14400], .75)
  assert.ok(lane.subarray(16800).every(x => x === .25))
})

test('Four skips silent armed inputs while keeping a hard-panned Main pair together', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, settle, fill } = host
  const a = project.addAudioTrack(), b = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose('Master', 1)
  await choose(a, 3)
  await choose(b, 4)
  el('arm0').click()
  el('arm2').click()
  el('arm3').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  const pan = () => Array.from(deck.tape.banks, bank => [bank[0].pan, bank[1].pan])
  const initial = pan()
  const record = async (lane, level) => {
    const taps = captureSession(deck, lane, level)
    el('capture').click()
    await settle()
    assert.deepEqual(taps, [['Master', 1], [a, 3], [b, 4]])
    el('stop').click()
    await settle()
  }
  await record(2, .75)
  for (const i of [0, 1, 3]) assert.ok(deck.tape.data[i].every(x => x === .25))
  assert.equal(deck.tape.data[2][2400], .75)
  assert.deepEqual(pan(), initial)
  assert.match(el('captureState').textContent, /Recorded · T3 .*No signal on T1 \+ T2 \+ T4/)
  await record(0, .5)
  const samples = () => Array.from(deck.tape.data, lane => lane[2400])
  assert.deepEqual(samples(), [.5, 0, .75, .25])
  assert.deepEqual(pan(), [[-1, 1], [-1, 1]])
  el('edits').shadowRoot.getElementById('undo').click()
  await settle()
  assert.deepEqual(samples(), [.25, .25, .75, .25])
  assert.deepEqual(pan(), initial)
})

test('Four Punch listens only to the marked side of Main and leaves a silent selection intact', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, settle, fill } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose('Master', 1)
  await choose(bus, 3)
  el('arm1').click()
  el('arm2').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  deck.tapeEdit('select')
  deck.selectRange({ lane: 1, start: 12000, end: 16800 })
  const punch = async lane => {
    const taps = captureSession(deck, lane, .75)
    const record = deck.startRecording
    let duration
    deck.startRecording = (...args) => {
      duration = args[2]
      return record(...args)
    }
    el('edits').shadowRoot.getElementById('punch').click()
    await settle()
    assert.deepEqual(taps, [['Master', 1]])
    assert.equal(duration, .1)
    el('stop').click()
    await settle()
  }
  await settle()
  await punch(0)
  assert.match(el('captureState').textContent, /No signal.*unchanged/)
  assert.ok(deck.tape.data.every(lane => lane.every(x => x === .25)))
  await punch(1)
  assert.match(el('captureState').textContent, /Punched · T2/)
  for (const i of [0, 2, 3]) assert.ok(deck.tape.data[i].every(x => x === .25))
  assert.equal(deck.tape.data[1][11999], .25)
  assert.equal(deck.tape.data[1][14400], .75)
  assert.equal(deck.tape.data[1][16800], .25)
})

test('Four appends at the end without wrapping, leaving an unmarked overdub parked', async t => {
  const host = await fourDesk(t)
  const { deck, el, project, window, fill, settle } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 1)
  el('arm0').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  for (const position of [47999 / 48000, 1.25]) {
    deck.tape.head = position
    const taps = captureSession(deck, 0, .5)
    await settle()
    el('edits').shadowRoot.getElementById('overdub').click()
    await settle()
    assert.deepEqual(taps, [], 'an overdub must never wrap to the beginning')
    assert.match(el('captureState').textContent, /end of tape/i)
    el('capture').click()
    await settle()
    el('stop').click()
    await settle()
    const lane = deck.tape.data[0]
    assert.equal(lane.length, 52800)
    // The old end is now an interior splice. Only the final 5 ms of
    // each old lane may change. The armed lane fades in on the other side.
    for (const [i, track] of deck.tape.data.entries()) {
      assert.ok(track.subarray(0, 48000 - 240).every(sample => sample === .25))
      assert.equal(track[47999], 0)
      assert.equal(track[48000], 0)
      for (let j = 48000 - 240; j <= 48000 + 240; j++)
        assert.ok(Math.abs(track[j] - track[j - 1]) < .004, 'discontinuity on lane ' + (i + 1))
      assert.ok(track.subarray(48000 + 240).every(sample => sample === (i ? 0 : .5)))
    }
    assert.equal(lane[50400], .5)
    el('edits').shadowRoot.getElementById('undo').click()
    await settle()
    for (const track of deck.tape.data) {
      assert.equal(track.length, 48000)
      assert.ok(track.every(sample => sample === .25))
    }
  }
})

test('Four rejects a damaged take before changing a cassette, hard pans or Undo', async t => {
  const host = await fourDesk(t)
  const { deck, el, window, fill, settle } = host
  const { choose } = await tapeInputs(host)
  fill()
  await choose('Master', 1)
  el('arm1').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  const before = deck.tape.data
  const pan = () => deck.tape.banks.map(bank => [bank[0].pan, bank[1].pan])
  const pans = pan()
  const undo = deck.tape.undo
  for (const bad of [NaN, Infinity, -Infinity]) {
    const take = Array.from({ length: 4 }, () => new Float32Array(2048).fill(.75))
    take[1][2047] = bad
    deck.startRecording = async () => ({ done: Promise.resolve(take) })
    el('capture').click()
    await settle()
    assert.match(el('captureState').textContent, /Invalid input sample/)
    assert.equal(deck.tape.data, before)
    assert.equal(deck.tape.undo, undo)
    assert.deepEqual(pan(), pans)
    assert.ok(before.every(track => track.every(x => x === .25)))
  }
})

test('Four Undo restores a blank cassette and both pan banks after the first stereo take', async t => {
  const host = await fourDesk(t)
  const { deck, el, window, settle } = host
  const { choose } = await tapeInputs(host)
  await choose('Master', 1)
  el('arm0').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  const pan = () => deck.tape.banks.map(bank => [bank[0].pan, bank[1].pan])
  const initial = pan()
  captureSession(deck, 0, .5)
  el('capture').click()
  await settle()
  el('stop').click()
  await settle()
  assert.equal(deck.tape.data.length, 4)
  const undo = el('edits').shadowRoot.getElementById('undo')
  assert.equal(undo.disabled, false)
  undo.click()
  await settle()
  assert.equal(deck.tape.data.length, 0)
  assert.equal(deck.tape.head, 0)
  assert.deepEqual(pan(), initial)
  assert.equal(undo.disabled, true)
})

test('Four Undo restores both pan banks when a stereo take replaces or extends the tape', async t => {
  const host = await fourDesk(t)
  const { deck, el, window, fill, settle } = host
  const { choose } = await tapeInputs(host)
  fill()
  await choose('Master', 1)
  el('arm0').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  const banks = Array.from(deck.tape.banks)
  const pan = () => banks.map(bank => [bank[0].pan, bank[1].pan])
  const initial = [[-.45, .6], [.15, -.2]]
  banks.forEach((bank, i) => { [bank[0].pan, bank[1].pan] = initial[i] })
  for (const at of [.1, .95]) {
    deck.tape.head = at
    captureSession(deck, 0, .5)
    el('capture').click()
    await settle()
    el('stop').click()
    await settle()
    assert.deepEqual(pan(), [[-1, 1], [-1, 1]])
    el('edits').shadowRoot.getElementById('undo').click()
    await settle()
    assert.deepEqual(pan(), initial)
    assert.ok(deck.tape.data.every(lane => lane.length === 48000 && lane.every(x => x === .25)))
  }
})


test('Four keeps the stopped take if routes change during conversion', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, settle, fill } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 3)
  el('arm2').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  const conversion = deferred()
  deck.startRecording = async () => ({
    done: conversion.promise,
    finishing: false,
    stop() { this.finishing = true },
  })
  el('capture').click()
  await settle()
  el('stop').click()
  await choose(bus, 1)
  assert.equal(deck.pending.signal.aborted, false)
  conversion.resolve(Array.from({ length: 4 }, (_, i) => new Float32Array(4800).fill(i === 2 ? .75 : 0)))
  await settle()
  assert.equal(deck.tape.data[2][2400], .75)
  assert.equal(deck.tape.data[0][2400], .25)
  assert.equal(el('arm0').getAttribute('aria-pressed'), 'false')
  assert.match(el('captureState').textContent, /Recorded.*T3/)
})

test('Four keeps every armed track when a recorded strip is deleted, and cancels on a new patch', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, settle, fill } = host
  const deleted = project.addAudioTrack(), other = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(deleted, 1)
  await choose(other, 3)
  el('arm0').click()
  el('arm2').click()
  deck.transport = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  const middle = () => deck.tape.data.map(lane => lane[2400])
  const pans = () => deck.tape.banks.map(bank => [bank[0].pan, bank[1].pan])
  const before = { pans: pans(), head: deck.tape.head }
  const record = async level => {
    const take = deferred()
    const pcm = Array.from({ length: 4 }, (_, i) => new Float32Array(4800).fill(i % 2 ? 0 : level))
    deck.startRecording = async () => ({
      done: take.promise,
      finishing: false,
      stop() {
        this.finishing = true
        take.resolve(pcm)
      },
    })
    el('capture').click()
    await settle()
    return { signal: deck.pending.signal, finish: () => take.resolve(pcm) }
  }
  const { signal } = await record(.75)
  project.removeAudioTrack(deleted)
  await settle()
  assert.equal(signal.aborted, false)
  assert.equal(deck.pending, undefined)
  assert.match(el('captureState').textContent, /Recorded.*T1 \+ T3/)
  assert.deepEqual(middle(), [.75, .25, .75, .25])
  assert.deepEqual({ pans: pans(), head: deck.tape.head }, before)
  el('edits').shadowRoot.getElementById('undo').click()
  await settle()
  assert.deepEqual(middle(), Array(4).fill(.25), 'one Undo takes the whole take back')

  const repatched = await record(.5)
  await choose(other, 4)
  assert.equal(repatched.signal.reason, 'T3 disconnected')
  repatched.finish()
  await settle()
  assert.match(el('captureState').textContent, /Cancelled.*unchanged/)
  assert.deepEqual(middle(), Array(4).fill(.25))
})

test('Four ignores late readings on a blank tape and leaves circuit bypass latched', async t => {
  const { deck, el, window } = await fourDesk(t)
  deck.receive({ ...deck.meter, turn: deck.turn, t: 5, peak: [.8, .4] })
  assert.equal(deck.tape.head, 0)
  assert.deepEqual([...deck.meter.peak], [0, 0])
  deck.cfg.mods = false
  deck.cfg.ladder = false
  el('retro').turn('freq', .7)
  assert.equal(deck.cfg.mods, false)
  assert.equal(deck.cfg.ladder, false)
})

test('Four restores a removed send without treating the last slider step as its level', async t => {
  const { deck, el, window, click } = await fourDesk(t)
  const send = n => {
    el('kna0').dispatchEvent(new window.CustomEvent('lcd-input', {detail: n}))
  }
  send(45)
  send(1)
  send(0)
  click('adda0')
  assert.equal(deck.bank[0].a, .45)
  send(60)
  click('adda0')
  click('adda0')
  assert.equal(deck.bank[0].a, .60)
})

test('Four stops free playback when the page is cached', async t => {
  const { deck, el, window, fill } = await fourDesk(t)
  fill()
  deck.playing = true
  deck.buttons()
  window.dispatchEvent(new window.PageTransitionEvent('pagehide', { persisted: true }))
  window.dispatchEvent(new window.PageTransitionEvent('pageshow', { persisted: true }))
  assert.equal(el('play').getAttribute('aria-pressed'), 'false')
})

test('Four links its arm keys for stereo Main and releases both when the route disconnects', async t => {
  const host = await fourDesk(t)
  const { el, settle } = host
  const { choose } = await tapeInputs(host)
  const arms = () => [0, 1, 2, 3].map(i => el('arm' + i).getAttribute('aria-pressed'))
  await choose('Master', 1)
  assert.match(el('source').textContent, /Main L.*Main R/s)
  el('arm1').click()
  await settle()
  assert.deepEqual(arms(), ['true', 'true', 'false', 'false'])
  el('arm0').click()
  await settle()
  assert.deepEqual(arms(), ['false', 'false', 'false', 'false'])
  el('arm0').click()
  await choose('Master', 0)
  assert.deepEqual(arms(), ['false', 'false', 'false', 'false'])
  assert.equal(el('capture').disabled, true)
})

async function liveDesk(t) {
  const host = await fourDesk(t)
  const { project, el, fill, settle, window } = host
  const { choose } = await tapeInputs(host)
  fill()
  await choose('Master', 1)
  el('arm0').click()
  await settle()
  const audio = project.audio
  const ctx = Object.assign(new window.EventTarget(), { sampleRate: 48000, currentTime: 0, state: 'running' })
  let context, missing
  const opening = deferred()
  Object.defineProperties(audio, {
    state: { configurable: true, get: () => context ? 'running' : 'off' },
    context: { configurable: true, get: () => context },
    missing: { configurable: true, get: () => context && missing },
  })
  t.mock.method(audio, 'resume', () => {
    context = ctx
    return opening.promise
  })
  t.mock.method(audio, 'updateScene', () => {})
  t.mock.method(audio, 'close', () => { context = undefined })
  return { ...host, audio, opening, ctx, fault: () => { missing = { device: 'Limiter', id: 'Master' } } }
}

for (const shared of [false, true]) {
  test('Four releases a parked live request on Cancel before resume, shared=' + shared, async t => {
    const { deck, el, settle, opening, project, api, audio, ctx } = await liveDesk(t)
    const taps = captureSession(deck, 0, .75)
    el('recordLive').click()
    assert.match(el('captureState').textContent, /Opening live/)
    const controller = shared && api.openLiveMonitor(project)
    el('cancelCapture').click()
    await settle()
    assert.equal(deck.pending, undefined)
    assert.equal(el('recordLive').hidden, false)
    assert.match(el('captureState').textContent, /Cancelled/)
    assert.equal(audio.context, shared ? ctx : undefined)
    opening.resolve()
    if (controller) {
      const monitor = await controller
      assert.equal(monitor.ctx, ctx)
      monitor.close()
    }
    await settle()
    assert.equal(audio.context, undefined)
    assert.deepEqual(taps, [])
    assert.equal(deck.tape.data[0][0], .25)
  })
}

test('a double click on Record live or Cancel counts once, and Stop takes the focus', async t => {
  const { deck, el, settle, opening, window } = await liveDesk(t)
  captureSession(deck, 0, .75)
  // The browser counts the clicks of one place, also when the key under it changes.
  const click = (id, detail) => el(id).dispatchEvent(new window.MouseEvent('click', { detail }))
  el('recordLive').focus()
  click('recordLive', 1)
  const { pending } = deck
  assert.ok(pending)
  assert.equal(el('recordLive').hidden, true)
  assert.equal(deck.root.activeElement, el('capture'))
  click('cancelCapture', 2)
  assert.equal(pending.signal.aborted, false)
  assert.equal(deck.pending, pending)
  click('cancelCapture', 1)
  await settle()
  assert.equal(pending.signal.aborted, true)
  assert.equal(deck.pending, undefined)
  assert.equal(el('recordLive').hidden, false)
  click('recordLive', 2)
  assert.equal(deck.pending, undefined)
  opening.resolve()
  await settle()
  assert.equal(deck.tape.data[0][0], .25)
})

for (const stage of ['opening', 'scene', 'stop']) {
  test('Four preserves the previous live take on a limiter fault at ' + stage, async t => {
    const { deck, el, settle, opening, audio, project, fault, window } = await liveDesk(t)
    const taps = captureSession(deck, 0, .75)
    const pan = () => deck.tape.banks.map(bank => [bank[0].pan, bank[1].pan])
    const before = pan()
    const undo = deck.tape.undo.length
    if (stage === 'opening') fault()
    opening.resolve()
    el('recordLive').click()
    await settle()
    if (stage !== 'opening') {
      assert.equal(taps.length, 1, el('captureState').textContent)
      fault()
      if (stage === 'scene') project.dispatchEvent(new window.Event('change'))
      deck.recorder.stop()
      await settle()
    } else assert.deepEqual(taps, [])
    assert.match(el('captureState').textContent, /Limiter/)
    assert.equal(deck.tape.data[0][0], .25)
    assert.deepEqual(pan(), before)
    assert.equal(deck.tape.undo.length, undo)
    assert.equal(deck.pending, undefined)
    assert.equal(audio.context, undefined)
    assert.equal(audio.resume.mock.callCount(), 1)
  })
}

test('Four keeps a live take when the limiter fails while that take is converted', async t => {
  const { deck, el, settle, opening, audio, project, fault, window } = await liveDesk(t)
  const converted = deferred()
  deck.startRecording = async (...args) => ({ done: converted.promise, stop: () => args[6]?.() })
  opening.resolve()
  el('recordLive').click()
  await settle()
  const { signal } = deck.pending
  deck.recorder.stop()
  fault()
  project.dispatchEvent(new window.Event('change'))
  assert.equal(audio.context, undefined, 'the live desk has closed')
  assert.equal(signal.aborted, false)
  converted.resolve(Array.from({ length: 4 }, (_, i) => new Float32Array(4800).fill(i ? 0 : .75)))
  await settle()
  assert.match(el('captureState').textContent, /^Recorded/)
  assert.equal(deck.tape.data[0][2400], .75)
  assert.equal(deck.pending, undefined)
})

test('a Four scrub that is still held does not move the next cassette', async t => {
  const { deck, el, window, fill } = await fourDesk(t)
  fill()
  const jog = el('jog0')
  jog.setPointerCapture = () => {}
  const send = (type, clientX) => jog['onpointer' + type](Object.assign(
    new window.MouseEvent('pointer' + type, { clientX, clientY: 20 }), { pointerId: 1 },
  ))
  send('down', 100)
  send('move', 101)
  const moved = deck.cfg.delay[0]
  assert.notEqual(moved, 0, 'the drag moves its own track')
  el('shelf').querySelectorAll('button')[1].click()
  assert.equal(deck.cfg.delay[0], 0)
  send('up', 103)
  assert.equal(deck.cfg.delay[0], 0)
  el('shelf').querySelectorAll('button')[0].click()
  assert.equal(deck.cfg.delay[0], moved)
})

test('Four distinguishes a real mixer seek from Stop and immediate Play while opening audio', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, fill, settle } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 1)
  const opening = deferred()
  t.mock.method(project.audio, 'resume', () => opening.promise)
  const transport = deck.transport
  const taps = captureSession(deck, 0, .5)
  el('arm0').click()
  await settle()
  el('edits').shadowRoot.getElementById('overdub').click()
  await settle()
  const take = deck.pending
  assert.ok(take)
  const first = transport.play()
  transport.seek(0)
  await settle()
  assert.equal(transport.starting, true)
  assert.equal(deck.pending, take)
  assert.equal(take.signal.aborted, false)
  transport.stop()
  const next = transport.play()
  await settle()
  assert.equal(transport.starting, true)
  assert.equal(deck.pending, undefined)
  assert.equal(take.signal.aborted, true)
  assert.equal(transport.prepareRecording, undefined)
  assert.deepEqual(taps, [])
  assert.equal(deck.tape.data[0][2400], .25)
  transport.stop()
  opening.resolve()
  await Promise.all([first, next])
})

test('Four follows Mixer Sync stop during an overdub without losing the recording', async t => {
  const host = await fourDesk(t)
  const { deck, project, el, window, fill, settle } = host
  const bus = project.addAudioTrack()
  const { choose } = await tapeInputs(host)
  fill()
  await choose(bus, 1)
  const clock = Object.assign(new window.EventTarget(), { starting: false, playing: false })
  let state = 'stopped'
  clock.describe = () => ({ state })
  deck.transport = clock
  deck.start = async () => true
  const taps = captureSession(deck, 0, .5)
  el('link').click()
  el('arm0').click()
  await settle()
  const overdub = el('edits').shadowRoot.getElementById('overdub')
  assert.equal(overdub.disabled, false)
  overdub.click()
  await settle()
  assert.match(el('captureState').textContent, /Waiting for mixer Play/)
  assert.deepEqual(taps, [])
  // A cancelled Play must not leave a take armed for an unrelated restart.
  clock.starting = true
  clock.dispatchEvent(new window.Event('change'))
  clock.starting = false
  clock.dispatchEvent(new window.Event('change'))
  await settle()
  assert.equal(deck.pending, undefined)
  assert.equal(deck.tape.data[0][2400], .25)
  assert.match(el('captureState').textContent, /Cancelled/)
  assert.deepEqual(taps, [])
  overdub.click()
  await settle()
  // An explicit Stop and a new Play can also occur in the same turn.
  // The new Play must not inherit the pending overdub.
  for (const starting of [true, false, true]) {
    clock.starting = starting
    clock.dispatchEvent(new window.Event('change'))
  }
  await settle()
  assert.equal(deck.pending, undefined)
  assert.match(el('captureState').textContent, /Cancelled/)
  clock.starting = false
  clock.playing = true
  clock.dispatchEvent(new window.Event('change'))
  await settle()
  assert.deepEqual(taps, [])
  assert.equal(deck.tape.data[0][2400], .25)
  clock.playing = false
  clock.dispatchEvent(new window.Event('change'))
  state = 'paused'
  overdub.click()
  await settle()
  // Rewind halts a start and begins the next one at once. The take goes on waiting for it.
  for (const starting of [true, false, true]) {
    clock.starting = starting
    clock.dispatchEvent(new window.Event('change'))
  }
  await settle()
  assert.match(el('captureState').textContent, /Waiting for mixer Play/)
  clock.starting = false
  clock.playing = true
  clock.dispatchEvent(new window.Event('change'))
  await settle()
  assert.deepEqual(taps, [[bus, 1]])
  clock.playing = false
  clock.dispatchEvent(new window.Event('change'))
  await settle()
  assert.equal(deck.playing, false)
  assert.equal(deck.pending, undefined)
  assert.equal(deck.tape.data[0][2400], .75)
  assert.equal(deck.tape.data[0][4800], .25)
})

test('Four parks on Stop and only the local stopped key rewinds, even with Mixer Sync', async t => {
  const { deck, el, window, click, fill } = await fourDesk(t)
  fill()
  const clock = Object.assign(new window.EventTarget(), { starting: false, playing: true })
  deck.transport = clock
  const commands = []
  deck.audio = { send: m => commands.push(m), dispose() {} }
  deck.start = async () => true
  deck.tape.head = .625
  deck.cfg.delay[2] = 140
  deck.selecting = true
  deck.selectRange({ lane: 2, start: 1200, end: 6000 })
  const mark = deck.mark
  await deck.play()
  deck.monitor.toggleSync()
  const key = el('stop')
  const native = key.shadowRoot.querySelector('button')
  const play = el('play')
  const save = el('save')
  native.focus()
  click('stop')
  assert.equal(clock.playing, true)
  assert.equal(deck.playing, false)
  assert.equal(commands.at(-1).run, false)
  assert.equal(commands.at(-1).seek, undefined)
  assert.equal(deck.tape.head, .625)
  assert.match(key.textContent, /→ 0/)
  await deck.play()
  assert.equal(commands.at(-1).seek, undefined)
  assert.ok(!key.textContent.includes('→'))
  clock.playing = false
  clock.dispatchEvent(new window.Event('change'))
  assert.equal(deck.playing, false)
  window.dispatchEvent(new window.PageTransitionEvent('pagehide', { persisted: true }))
  assert.ok(commands.every(m => !('seek' in m)))
  assert.equal(deck.tape.head, .625)
  const parked = commands.at(-1)
  click('stop')
  assert.equal(commands.at(-1).seek, 0)
  assert.equal(commands.at(-1).run, false)
  deck.receive({ ...deck.meter, t: .65, turn: parked.turn })
  deck.receive({ end: true, turn: parked.turn, t: 1 - 1 / 48000 })
  assert.equal(deck.tape.head, 0)
  assert.equal(deck.cfg.delay[2], 140)
  assert.equal(deck.mark, mark)
  assert.equal(deck.monitor.synced, true)
  assert.equal(clock.playing, false)
  assert.ok(key === el('stop') && !key.textContent.includes('→'))
  assert.ok(native === key.shadowRoot.querySelector('button'))
  assert.ok(play === el('play') && save === el('save'))
  deck.monitor.toggleSync()
})

test('Four Stop cancels a pending Play before it can rewind or restart the tape', async t => {
  const { deck, click, fill } = await fourDesk(t)
  fill()
  const commands = []
  deck.audio = { send: m => commands.push(m), dispose() {} }
  deck.tape.head = .3
  deck.start = async () => true
  const starting = deck.play()
  click('stop')
  await starting
  assert.equal(deck.tape.head, .3)
  assert.equal(deck.playing, false)
  assert.ok(commands.every(m => m.seek === undefined && !m.run))
  click('stop')
  assert.equal(deck.tape.head, 0)
  assert.equal(commands.at(-1).seek, 0)
  const { turn } = commands.at(-1)
  fill()
  deck.receive({ ...deck.meter, turn, t: .6 })
  assert.equal(deck.tape.head, 0, 'an old reading must not land on a newly recorded tape')
})

test('Four restarts Play on the last frame even at fractional durations', async t => {
  const { deck, fill } = await fourDesk(t)
  fill()
  deck.start = async () => true
  const commands = []
  deck.audio = { send: m => commands.push(m), stopListening() {}, dispose() {} }
  for (const frames of [160000, 104728, 100174]) {
    deck.tape.data = Array.from({ length: 4 }, () => new Float32Array(frames))
    deck.tape.head = (frames - 1) / 48000
    commands.length = 0
    await deck.play()
    assert.equal(commands[0].seek, 0)
    assert.equal(commands.at(-1).run, true)
    deck.stop()
  }
})

test('Four owns the sole Listen choice and keeps it independent of Tape To and Mixer Sync', async t => {
  const host = await fourDesk(t)
  const { deck, music, project, desktop, settle, deep, el } = host
  const bus = project.addAudioTrack()
  const before = music.documents.save()
  const monitor = []
  project.audio.muteMonitor = muted => { monitor.push(muted) }
  const { menu, choose } = await tapeInputs(host)
  await choose(bus, 3)
  assert.equal(deep('four-output').length, 0)
  assert.equal(deep('[data-listen]').length, 3)
  const key = id => deck.shadowRoot.querySelector('[data-listen="' + id + '"]')
  const check = selected => {
    const keys = [...deck.shadowRoot.querySelectorAll('[data-listen]')]
    assert.deepEqual(keys.map(b => b.dataset.listen), ['song', 'both', 'tape'])
    assert.deepEqual(keys.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.listen), [selected])
    assert.equal(el('link').getAttribute('aria-pressed'), 'false')
    assert.equal(menu(bus).value, '3')
  }
  check('both')
  const song = key('song')
  song.focus()
  song.click()
  await settle()
  check('song')
  assert.equal(deck.shadowRoot.activeElement, song)
  assert.equal(deck.monitor.gain, 0)
  assert.deepEqual(monitor, [])
  const tape = key('tape')
  tape.focus()
  tape.click()
  await settle()
  check('tape')
  assert.equal(deck.shadowRoot.activeElement, tape)
  assert.equal(deck.monitor.gain, 1)
  assert.equal(el('outLevel').textContent, 'Blank tape')
  tape.click()
  await settle()
  check('tape')
  assert.deepEqual(monitor, [true])
  key('both').click()
  await settle()
  check('both')
  assert.deepEqual(monitor, [true, false])
  desktop.close('four')
  desktop.close('mixer')
  await settle()
  assert.equal(music.documents.save(), before)
})

test('duplicate generators tap their own outputs and link to their own editors', async t => {
  const { project, api, sequence, desktop, deep, settle } = await desk(t)
  const first = api.addDevice(project, 1, 'chain:orbitloom')
  const second = api.addDevice(project, 1, 'chain:orbitloom')
  const row = uid => api.trackDevices(project, 1).find(d => d.uid === uid)
  for (const uid of [first, second]) sequence.editChain(1, { layer: row(uid).chainId, on: true })
  await desktop.open('midi')
  await settle()
  const [chain] = deep('music-track-chain')
  const after = uid => chain.shadowRoot.querySelector('rack-device[data-uid="' + uid + '"] [data-tap]').tap.before
  const opened = []
  chain.openSource = source => opened.push(source.uid)
  const check = (a, b) => {
    assert.equal(after(a), row(b).chainId)
    assert.equal(after(b), undefined)
    const buttons = [...chain.shadowRoot.querySelectorAll('.rackbar .from button')]
    for (const button of buttons) button.click()
    assert.deepEqual(opened.splice(0), [a, b])
    assert.equal(new Set(buttons.map(button => button.getAttribute('aria-label'))).size, 2)
  }
  check(first, second)
  row(second).moveTo(0)
  await settle()
  check(second, first)
})

test('Cancel releases Export even if the tape never answers and late progress cannot alter a retry', async t => {
  const { desktop, deep, settle } = await desk(t, 1)
  await desktop.open('export')
  await settle()
  const [panel] = deep('music-export')
  const ui = panel.shadowRoot
  const saved = []
  panel.save = (_, name) => saved.push(name)
  const first = Promise.withResolvers()
  let oldProgress
  await panel.source({
    name: 'First.wav',
    render: (_, progress) => {
      oldProgress = progress
      return first.promise
    },
  })
  const old = panel.export()
  await settle()
  ui.querySelector('music-key[label="Cancel"]').click()
  await settle()
  assert.equal(ui.querySelector('progress'), null)
  assert.match(ui.querySelector('p').textContent, /Cancelled/)
  await old

  const second = Promise.withResolvers()
  await panel.source({ name: 'Second.wav', render: () => second.promise })
  const current = panel.export()
  await settle()
  oldProgress(1)
  first.reject(Error('Late tape failure'))
  await settle()
  assert.equal(ui.querySelector('progress').value, 0)
  assert.doesNotMatch(ui.querySelector('p').textContent, /Late tape failure/)
  second.reject(null)
  await current
  await settle()
  assert.match(ui.querySelector('[role=alert]').textContent, /export failed/i)
  assert.equal(ui.querySelector('music-key.export').disabled, false)
  assert.deepEqual(saved, [])
})

test('changing songs cancels a Four export while the worker is encoding', async t => {
  const saved = []
  const { window, music, project, sequence, settle, deep } = await desk(t, 1, () => ({
    save: (_, name) => saved.push(name),
  }))
  const before = music.documents.save()
  sequence.renameChannel(1, 'New take')
  const origin = project.scene
  await music.desktop.open('export')
  await settle()
  const [panel] = deep('music-export')
  window.URL.createObjectURL = () => 'blob:test'
  window.URL.revokeObjectURL = () => {}
  const pending = Promise.withResolvers()
  let terminated = 0
  window.Worker = class {
    postMessage() { pending.resolve() }
    terminate() { terminated++ }
  }
  const audio = new window.Float32Array(100).fill(.25)
  await panel.source({
    name: 'Old song tape.wav',
    render: async () => ({ length: audio.length, sampleRate: 48000, getChannelData: () => audio }),
  })
  panel.shadowRoot.querySelector('music-key.export').click()
  await pending.promise
  await music.documents.load(before)
  await settle()
  assert.notEqual(project.scene, origin)
  assert.equal(terminated, 1)
  assert.deepEqual(saved, [])
  assert.ok(panel.shadowRoot.querySelector('input[type=number]'))
  assert.equal(panel.shadowRoot.querySelector('p').textContent.trim(), '')
})

test('Four and Song share custom dither profiles, controls, float bypass and saved choices', async t => {
  const { desktop, settle, deep, window } = await desk(t, 0)
  await desktop.open('four')
  await settle()
  const [four] = deep('music-four')
  four.tape.data = Array.from({length:4}, () => new Float32Array(4096))
  four.load()
  await settle()
  const open = async () => {
    four.shadowRoot.getElementById('save').click()
    await settle()
    assert.equal(deep('music-export').length, 1)
  }
  await open()
  const [panel] = deep('music-export')
  const format = deep('music-wave-format', panel)[0]
  const menu = label => deep('music-dropdown', panel).find(el => el.label === label)
  const choose = async (label, n) => {
    menu(label).dispatchEvent(new window.CustomEvent('drop-choose', { detail: String(n) }))
    await settle()
  }
  const key = async label => {
    deep('music-key', format).find(el => el.label === label).click()
    await settle()
  }
  await choose('Bit depth', 1)
  await choose('Dither', 2)
  await choose('Noise shaping', 6)
  await choose('Precision', 4)
  await key('Copy A to B')
  await key('Profile B')
  await choose('Dither shape', 0)
  await key('Undo dither change')
  assert.equal(menu('Dither shape').text, 'Flat')
  await key('Redo dither change')
  assert.equal(menu('Dither shape').text, 'Low')
  panel.shadowRoot.querySelector('[label="Switch to song"]').click()
  await settle()
  assert.ok(panel.shadowRoot.querySelector('input[type=number]'))
  assert.ok(deep('music-wave-format', panel)[0] === format)
  assert.equal(menu('Precision').text, '20 bit')
  assert.equal(menu('Noise shaping').text, 'Focus C')
  await key('Profile A')
  assert.equal(menu('Dither shape').text, 'Flat')
  await choose('Bit depth', 2)
  assert.equal(menu('Dither').text, 'Off')
  assert.equal(menu('Dither').disabled, true)
  assert.equal(menu('Noise shaping'), undefined)
  await open()
  await choose('Bit depth', 1)
  assert.equal(menu('Dither').text, 'Custom')
  assert.equal(menu('Noise shaping').text, 'Focus C')
  assert.equal(menu('Precision').text, '20 bit')
  await key('Profile B')
  assert.equal(menu('Dither shape').text, 'Low')
  const prefs = JSON.parse(window.localStorage.getItem('waterfallmusic.export.v1'))
  assert.equal(prefs.profiles.B.color, 'Low')
  assert.equal(prefs.profiles.A.color, 'Flat')
  assert.equal(prefs.dither.precision, 20)
  for (const toggle of format.shadowRoot.querySelectorAll('input[type=checkbox]')) {
    assert.equal(toggle.checked, true)
    toggle.click()
    await settle()
  }
  await choose('Preset', 1)
  const next = JSON.parse(window.localStorage.getItem('waterfallmusic.export.v1')).dither
  assert.equal(next.curve, 'Tilt A')
  assert.equal(next.autoBlack, false)
  assert.equal(next.clip, false)
  assert.equal(menu('Preset').text, 'Gentle tilt')
  installWaveWorker(window)
  const audio = new window.Float32Array([.5, NaN, -.25])
  await panel.source({
    name: 'Stereo.wav',
    render: async () => ({ length: audio.length, sampleRate: 48000, getChannelData: () => audio }),
  })
  let saved
  panel.save = (_, name) => { saved = name }
  await panel.export()
  await settle()
  assert.equal(saved, undefined)
  assert.match(panel.shadowRoot.querySelector('p[role=alert]').textContent, /Invalid WAV sample.*No file was saved/)
  // Retry explicitly with valid samples and the same dither profile.
  audio[1] = .125
  await panel.export()
  await settle()
  const notice = panel.shadowRoot.querySelector('p[role=status]').textContent
  assert.equal(saved, 'Stereo.wav', notice)
  assert.match(notice, /L \+ R input/)
  assert.doesNotMatch(notice, /Auto Black engaged/)
})

test('a quick Pebble Pop sweep paints through the release instead of toggling one cell', async t => {
  const { music, sequence, window, settle, deep } = await desk(t)
  const panel = window.document.createElement('music-generator')
  Object.assign(panel, { model: 'pebblegrid', transport: music.transport, sequence })
  window.document.body.append(panel)
  sequence.setGenerator(1, { active: 'pebblegrid', patches: {} })
  await settle()
  const first = deep('button[title*=" · step 1 · "]', panel)[0]
  first.setPointerCapture = () => {}
  first.parentElement.getBoundingClientRect = () => ({ left: 0, width: 80 })
  for (const [type, clientX] of [['pointerdown', 5], ['pointerup', 75]]) {
    first.dispatchEvent(Object.assign(new window.MouseEvent(type, {
      clientX, clientY: 10, bubbles: true, composed: true,
    }), { pointerId: 1, isPrimary: true }))
  }
  await settle()
  assert.equal(sequence.generator(1).patches.pebblegrid.cursor, 7 * 4)
  panel.remove()
})
