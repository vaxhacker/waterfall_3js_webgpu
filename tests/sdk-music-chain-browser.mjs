// The chain of a track and its windows, in a real browser with a real desk.
// Give a folder to keep the pictures: node tests/sdk-music-chain-browser.mjs [folder]
import { pickOption } from './music-dropdown.mjs'
import { pianoRollChecks } from './sdk-music-piano-roll-browser.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { mixerPage } from '../build/host.mjs'
import { deskAlias } from './midi/desk-alias.mjs'
import { litStyles } from '../build/styles.mjs'

const folder = process.argv[2]
if (folder) mkdirSync(folder, { recursive: true })
const { outputFiles } = await build({
  stdin: {
    contents: `import './main'
      import { createInsert } from '@waterfallsim/studio/scene/insert'
      window.testInsert = createInsert`,
    resolveDir: resolve('examples/mixer/waterfallmusic'), loader: 'ts',
  },
  alias: deskAlias,
  plugins: [litStyles], bundle: true, write: false, format: 'iife', target: 'es2022', logLevel: 'error', outdir: 'out',
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.svg': 'text' },
})
const script = outputFiles.find(file => file.path.endsWith('.js')).contents
const picture = 'wallpapers/hidden-sanctuary-small.webp'
const page = (await mixerPage('waterfallmusic', picture)).replace('<script type="module"', '<script defer')
const server = createServer((request, response) => {
  const [type, body] = request.url === '/' ? ['text/html', page]
    : request.url === '/main.js' ? ['text/javascript', script]
      : request.url.endsWith('.webp') ? ['image/webp', readFileSync('public/' + picture)] : ['text/plain', '']
  response.writeHead(200, { 'content-type': type })
  response.end(body)
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await launchChrome({
  channel: 'chrome', headless: true,
  args: ['--mute-audio', '--disable-gpu', '--disable-webgl', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []

async function open(width, height, touch = false) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block',
  })
  const tab = await context.newPage()
  tab.setDefaultTimeout(15000)
  tab.on('pageerror', error => errors.push(error.stack))
  // Loading the whole bundle is no part of the check, and a busy machine is slow at it.
  await tab.goto(url, { timeout: 60000 })
  await tab.waitForFunction(() => window.waterfallMusic)
  await tab.evaluate(() => {
    const { project, sequence, desktop } = window.waterfallMusic
    for (let i = 0; i < 3; i++) { project.addMidiTrack(); project.addAudioTrack() }
    sequence.renameChannel(1, 'Bass')
    for (const step of [1, 5, 9, 13]) sequence.setStep(1, step, { note: 48, velocity: 100 })
    sequence.selectChannel(1)
    // Reach through every shadow root, as a screen reader does.
    const all = root => [...root.querySelectorAll('*')].flatMap(el => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])])
    window.find = selector => all(document).filter(el => el.matches(selector))
    return desktop.open('midi')
  })
  const mixer = tab.locator('midi-channel-mixer')
  const chain = mixer.locator('music-track-chain')
  await chain.waitFor()
  const audioStrip = async (number = 1) => {
    const audio = tab.locator('sound-mixer')
    const name = `Audio ${String(number).padStart(2, '0')} signal chain`
    await audio.getByRole('region', { name, exact: true }).waitFor()
    const strip = audio.locator('music-track-chain')
    await strip.waitFor({ state: 'attached' })
    await settle(tab)
    assert.ok(await strip.evaluate((el, n) => el.bus === window.waterfallMusic.project.tracks.audio[n - 1], number))
    return strip
  }
  return {
    tab, mixer, chain, audioStrip,
    async openAudio(number = 1, touch = false) {
      const jump = chain.locator('button[data-open-audio]')
      assert.equal((await jump.textContent()).trim(), 'Open in Audio Mixer')
      if (touch) await jump.tap()
      else await jump.click()
      return audioStrip(number)
    },
    row: id => chain.locator(`rack-device[data-device="${id}"]`),
    region: name => chain.getByRole('region', { name: 'MIDI channel 1 · ' + name, exact: true }),
    guests: () => tab.evaluate(() => window.find('desktop-window[data-guest]').map(el => el.heading)),
    add: (...keys) => chain.evaluate(async (el, keys) => {
      for (const key of keys) await el.add({ key })
    }, keys),
    folded: () => chain.locator('rack-device').evaluateAll(rows => rows.map(row => [row.dataset.uid, row.folded])),
    shot: name => folder && tab.screenshot({ path: resolve(folder, name + '.png') }),
  }
}
const settle = tab => tab.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const button = (host, name) => host.getByRole('button', { name, exact: true })

async function pianoRoll() {
  for (const [width, height, touch] of [[1280, 800, false], [360, 780, true]]) {
    const { tab, shot } = await open(width, height, touch)
    await pianoRollChecks(tab, touch, name => shot(`roll-${width}-${name}`))
    await tab.context().close()
  }
}

async function emptyChain() {
  const { tab, chain, add, shot } = await open(1440, 960)
  assert.equal(await chain.locator('.empty').count(), 0)
  await tab.evaluate(() => window.waterfallMusic.sequence.selectChannel(2))
  await chain.locator('.empty').waitFor()
  assert.equal(await chain.locator('rack-device').count(), 0, 'A new MIDI track has no fixed source')
  assert.equal(await chain.locator('music-add-device').count(), 1, 'One way to add a device')
  await shot('empty')
  await add('wf33')
  assert.equal(await chain.locator('rack-device[data-uid="2:wf33"]').count(), 1)
  // An audio strip has nothing in it until somebody adds an effect.
  await tab.evaluate(() => window.waterfallMusic.windows.open('Birds'))
  const strip = tab.locator('desktop-window[data-guest] music-track-chain')
  await strip.locator('.empty').waitFor()
  assert.equal(await strip.locator('music-add-device').count(), 1, 'One way to add an effect')
  await tab.evaluate(() => window.find('desktop-window[data-guest] music-track-chain, music-track-chain[windowed]')[0].add({ key: 'strip:EQ' }))
  await strip.locator('.empty').waitFor({ state: 'detached' })
  await tab.evaluate(() => window.waterfallMusic.desktop.close(window.waterfallMusic.windows.idOf('Birds')))
  assert.equal(await chain.locator('music-add-device').count(), 1)
  // Without tracks there is no chain, and Undo brings both back.
  await tab.evaluate(() => { const { project } = window.waterfallMusic; for (const n of [...project.tracks.midi]) project.removeMidiTrack(n) })
  await chain.waitFor({ state: 'detached' })
  await tab.evaluate(() => window.waterfallMusic.project.addMidiTrack())
  await chain.waitFor()
  await tab.context().close()
}

/** A long chain stays short: the new device is open and the rest fold, except
 * what a person opened. */
async function foldOnAdd() {
  // A wide stack keeps all editors open.
  const roomy = await open(1440, 960)
  await roomy.add('chain:pitch', 'chain:timing')
  assert.deepEqual(await roomy.folded(), [['1:px', false], ['1:chain:pitch', false], ['1:chain:timing', false]])
  // Leave the wide mixer open while its narrow guest owns the stack.
  await roomy.tab.evaluate(() => window.waterfallMusic.windows.open(1))
  const guest = roomy.tab.locator('desktop-window[data-guest]')
  const stack = guest.locator('music-track-chain')
  await stack.waitFor()
  await settle(roomy.tab)
  assert.ok((await stack.boundingBox()).width < 1160)
  await stack.evaluate(el => el.add({ key: 'chain:glassfin' }))
  await settle(roomy.tab)
  const folds = await stack.locator('rack-device').evaluateAll(rows => rows.map(row => row.folded))
  await guest.evaluate(el => { el.folded = true })
  await settle(roomy.tab)
  await button(roomy.tab, 'Show desktop').click()
  await guest.waitFor({ state: 'hidden' })
  await button(roomy.tab, 'Restore windows').click()
  await guest.waitFor()
  await settle(roomy.tab)
  const foldedGuest = await guest.evaluate(el => el.folded)
  assert.deepEqual({ folds, foldedGuest }, { folds: [true, true, true, false], foldedGuest: true })
  await roomy.tab.context().close()
  const { tab, add, folded } = await open(1100, 960)
  await add('chain:pitch', 'chain:timing', 'chain:glassfin')
  assert.deepEqual(await folded(), [
    ['1:px', true], ['1:chain:pitch', true], ['1:chain:timing', true], ['1:chain:glassfin', false],
  ])
  await tab.locator('midi-channel-mixer rack-device[data-uid="1:chain:pitch"]').getByRole('button', { name: 'Expand Transpose' }).click()
  await add('wf33')
  assert.deepEqual(await folded(), [
    ['1:px', true], ['1:chain:pitch', false], ['1:chain:timing', true], ['1:chain:glassfin', true], ['1:wf33', false],
  ])
  await tab.context().close()
}

/** Every kind of device draws one face, in the chain or in its window, and
 * never in both. */
async function everyFace() {
  const { tab, chain, guests, openAudio } = await open(1440, 960)
  const faces = {
    'px': 'midi-step-editor', 'generator:millrace': 'music-generator', 'chain:glassfin': '[data-model="glassfin"]',
    'wf33': 'wf33-studio', 'constellation:cascade8': '[data-device="cascade8"] .face > *',
    'studio:panford': 'pan-ford-studio', 'strip:Glue': 'master-compressor', 'strip:AUDIOWARMER': 'audiowarmer-device',
    'strip:EQ': 'eq-studio', 'strip:Reverb': 'reverb-device', 'strip:EQ+': 'vintage-panel[inline]',
  }
  let strip
  for (const [key, face] of Object.entries(faces)) {
    const audio = key.startsWith('strip:')
    if (audio && !strip) strip = await openAudio()
    const host = audio ? strip : chain
    if (key !== 'px') await host.evaluate((el, key) => el.add({ key }), key)
    await settle(tab)
    const count = () => tab.evaluate(face => window.find(face).filter(el => !el.closest('app-preview')).length, face)
    const inChain = await count()
    assert.ok(inChain > 0, key + ' shows its panel in the chain')
    if (key === 'strip:AUDIOWARMER') {
      const falls = await host.locator('audiowarmer-device .falls').first().boundingBox()
      assert.ok(falls.height >= 130 && falls.height <= 220, JSON.stringify(falls))
    }
    if (key === 'px') {
      const editor = chain.locator('midi-step-editor')
      await button(editor, 'Step 16').click()
      assert.equal(await editor.locator('.parameters input:visible').count(), 8)
      assert.ok(await editor.getByLabel('Pitch step 16', { exact: true }).isVisible())
      // One page: the notes, then the patterns, the track and the clock of the lanes.
      const parts = [
        editor.locator('article[slot=performance] .steps'), button(editor, 'Follow'), editor.getByLabel('Note patterns'),
        editor.locator('.row .measure'), button(editor, 'Enable automation lanes'),
        editor.getByLabel('Pattern presets'),
      ]
      let above = 0
      for (const [i, part] of parts.entries()) {
        const box = await part.boundingBox()
        assert.ok(box && box.height > 0 && box.y > above, 'part ' + i + ' stands below the one before')
        above = box.y
      }
    }
    const uid = await host.locator('rack-device').evaluateAll((rows, id) => rows.find(row => row.dataset.device === id)?.dataset.uid, key.slice(key.indexOf(':') + 1))
    assert.ok(uid, key)
    const pop = () => host.evaluate((el, uid) => window.waterfallMusic.windows.open(el.bus ?? el.channel, uid), uid)
    await pop()
    await settle(tab)
    assert.equal(await count(), inChain, key + ' shows its panel once while it is in a window')
    if (key === 'px') {
      const full = tab.locator('desktop-window[data-guest] midi-step-editor')
      assert.equal(await full.locator('.parameters input:visible').count(), 16 * 8)
      assert.equal(await button(full, 'Step 16').getAttribute('aria-pressed'), 'true')
    }
    await pop()
    assert.equal((await guests()).length, 1, key + ' opens one window')
    await tab.evaluate(() => window.waterfallMusic.desktop.close(window.find('desktop-window[data-guest]')[0].id.replace('desktop-', '')))
    await settle(tab)
    assert.equal(await count(), inChain, key + ' returns to the chain')
    if (key.startsWith('generator')) await tab.evaluate(() =>
      window.waterfallMusic.sequence.setGenerator(1, { active: null, patches: {} }))
  }
  await tab.context().close()
}

// The compact face is a different view of the same editor. Reach every step,
// use every part, and verify the same values in the detached instrument.
async function pxControls() {
  for (const touch of [false, true]) {
    const { tab, row, shot } = await open(touch ? 360 : 1440, touch ? 844 : 960, touch)
    const px = row('px')
    const editor = px.locator('midi-step-editor')
    const press = async key => {
      if (touch) await key.tap()
      else {
        await key.focus()
        await tab.keyboard.press('Enter')
      }
    }
    const edit = async (field, value) => {
      await field.fill(String(value))
      await field.press('Enter')
      await settle(tab)
      assert.equal(await field.inputValue(), String(value))
    }
    const fields = editor.locator('.row input:visible')
    assert.equal(await fields.count(), 5)
    assert.equal(await editor.locator('.row').getByLabel('Length', { exact: true }).count(), 0)
    const toolbar = tab.locator('music-toolbar')
    await press(button(toolbar, 'Bars, time signature and loop'))
    await pickOption(toolbar.getByRole('combobox', { name: 'Time signature' }), '6/4')
    await tab.keyboard.press('Escape')
    assert.equal(await editor.locator('.row .measure').innerText(), '24 steps · 6/4')
    const velocity = editor.getByRole('slider', { name: 'Velocity step 1', exact: true })
    await velocity.press('ArrowLeft')
    assert.equal(await button(editor, 'Step 24').getAttribute('aria-pressed'), 'true')
    await tab.keyboard.press('End')
    await settle(tab)
    assert.equal(await editor.getByLabel('Vel step 24', { exact: true }).inputValue(), '127')
    const controls = ['Bar', 'Shift', 'Pitch', 'Time', 'N.Dly', 'Vel', 'Lift', 'Gate %']
    const values = [2, 1, 7, 2, 23, 89, 64, 44]
    const labels = editor.locator('.parameters input:visible')
    for (let i = 1; i <= 24; i++) {
      await press(button(editor, 'Step ' + i))
      assert.deepEqual(await labels.evaluateAll(cells => cells.map(el => el.getAttribute('aria-label'))),
        controls.map(name => name + ' step ' + i))
    }
    for (const [index, name] of controls.entries())
      await edit(editor.getByLabel(name + ' step 24', { exact: true }), values[index])
    assert.equal(await editor.locator('.parameters .reset:visible').count(), 8)
    assert.ok(await button(editor, 'Rest').isVisible())
    await shot('px-steps-' + (touch ? 'phone' : 'desktop'))
    const notes = editor.locator('article[slot=performance]')
    const patterns = editor.locator('[aria-label="Note patterns"]')
    assert.equal(await patterns.locator('button:visible').count(), 17)
    await press(button(notes, 'Copy'))
    assert.equal(await button(patterns, 'Pattern 2').getAttribute('aria-pressed'), 'true')
    await press(button(editor, 'Launch 02'))
    await press(button(notes, 'Rotate right'))
    await press(button(notes, 'Rotate left'))
    await press(button(editor, 'Enable automation lanes'))
    const bank = editor.locator('[aria-label="Pattern presets"]')
    assert.equal(await bank.locator('preset-strip button[aria-label$=" preset"]').count(), 8)
    // The last preset sits off the right edge on a phone.
    const last = bank.locator('preset-strip button[aria-label$=" preset"]').last()
    await press(last)
    await press(button(bank, 'Restore pattern'))
    await press(button(editor, 'Sync'))
    assert.ok(await button(editor, 'Reset automation lanes').isEnabled())
    await press(button(editor, 'Reset automation lanes'))
    await press(button(editor, 'Sync'))
    await press(editor.getByRole('button', { name: /^Find lane B/ }))
    assert.ok(await editor.locator('.picker search-field').isVisible())
    await press(button(editor.locator('.picker'), 'Cancel'))
    await press(button(editor, 'Edit lane B'))
    for (const name of ['Invert', 'Random', 'Clear', 'Copy', 'Paste'])
      assert.ok(await button(editor.locator('.commands'), name).isVisible(), name)
    await press(button(editor.locator('.commands'), 'Copy'))
    await press(button(editor, 'Edit lane A'))
    await press(button(editor.locator('.commands'), 'Paste'))
    await shot('px-lanes-' + (touch ? 'phone' : 'desktop'))
    await press(button(px, 'Open PX-24XXL in its own window'))
    const full = tab.locator('desktop-window[data-guest] midi-step-editor')
    await full.waitFor()
    assert.equal(await full.locator('.parameters input:visible').count(), 24 * 8)
    assert.equal(await button(full, 'Step 24').getAttribute('aria-pressed'), 'true')
    for (const [index, name] of controls.entries())
      assert.equal(await full.getByLabel(name + ' step 24', { exact: true }).inputValue(), String(values[index]))
    assert.equal(await button(full, 'Enable automation lanes').getAttribute('aria-pressed'), 'true')
    await tab.context().close()
  }
}

async function pxPresets() {
  for (const touch of [false, true]) {
    const { tab, row, shot } = await open(touch ? 360 : 1440, touch ? 844 : 960, touch)
    const px = row('px')
    const menu = px.locator('program-bar.program')
    const picker = menu.getByRole('combobox', { name: 'Preset of PX-24XXL' })
    const press = el => touch ? el.tap() : el.click()
    const active = () => tab.evaluate(() => window.waterfallMusic.sequence.notePattern(1))
    const before = await active()
    await press(button(px, 'Follow'))
    await press(button(px, 'Pattern 2'))
    await press(picker)
    assert.equal(await menu.getByRole('option').count(), 241)
    assert.equal(await menu.locator('[role=option] svg.levels').count(), 240)
    if (!touch) {
      await picker.pressSequentially('perc')
      assert.ok((await menu.locator('[role=option][data-active]').innerText()).startsWith('Percussion · '))
    }
    for (const part of ['Ambient', 'Beats', 'Arps', 'Lead', 'Percussion', 'Bass']) {
      await press(button(menu, 'Browse ' + part))
      await settle(tab)
      const choice = menu.locator('[role=option][data-active]')
      assert.ok((await choice.innerText()).startsWith(part + ' · '))
      assert.ok(await choice.evaluate(el => {
        const option = el.getBoundingClientRect(), list = el.parentElement.getBoundingClientRect()
        return option.top >= list.top - 1 && option.bottom <= list.bottom + 1
      }), part + ' must be in view')
    }
    assert.equal(await tab.evaluate(() => window.waterfallMusic.sequence.occupied(1, 2)), false)
    await shot('px-presets-' + (touch ? 'phone' : 'desktop'))
    await press(menu.getByRole('option', { name: 'Bass · Keel weight', exact: true }))
    await settle(tab)
    assert.equal((await picker.innerText()).trim(), 'Keel weight')
    assert.deepEqual(await active(), before)
    const prepared = await tab.evaluate(() => window.waterfallMusic.sequence.notePattern(1, 2))
    assert.equal(prepared.baseNote, 36)
    assert.equal(prepared.steps[0].time, 5)
    await press(button(px, 'Launch 02'))
    assert.deepEqual(await active(), prepared)
    await press(button(px, 'Open PX-24XXL in its own window'))
    const full = tab.locator('desktop-window[data-guest] rack-device[data-device=px]')
    await press(button(full, 'Next preset of PX-24XXL'))
    assert.equal((await active()).baseNote, 24)
    assert.equal(await tab.evaluate(() => window.waterfallMusic.transport.playing), false)
    await tab.context().close()
  }
}

async function pxStroke() {
  const { tab, row } = await open(1440, 960)
  const editor = row('px').locator('midi-step-editor')
  const bar = n => editor.getByRole('slider', { name: 'Velocity step ' + n, exact: true })
  await bar(1).scrollIntoViewIfNeeded()
  const a = await bar(1).boundingBox(), b = await bar(4).boundingBox()
  const y = a.y + a.height / 2
  const move = box => tab.mouse.move(box.x + box.width / 2, y)
  await move(a)
  await tab.mouse.down()
  await tab.evaluate(() => window.waterfallMusic.sequence.launch(1, 2))
  await settle(tab)
  await move(b)
  await tab.mouse.up()
  await settle(tab)
  const read = () => tab.evaluate(() => window.waterfallMusic.sequence.steps(1).map(s => s.velocity))
  assert.ok((await read()).every(v => !v), 'launch cancels a held velocity stroke')
  await move(a)
  await tab.mouse.down()
  await tab.evaluate(() => window.waterfallMusic.sequence.setStep(1, 13, { velocity: 92 }))
  await settle(tab)
  await move(b)
  await tab.mouse.up()
  await settle(tab)
  assert.equal((await read())[12], 92, 'a stroke preserves unrelated edits')
  assert.equal(await button(editor, 'Step 4').getAttribute('aria-pressed'), 'true')
  assert.ok(await button(editor, 'Reset Vel for step 4').isVisible())
  const last = (await read())[3]
  await tab.keyboard.press('ArrowUp')
  await settle(tab)
  assert.ok((await read())[3] > last, 'keyboard continues on the last painted step')

  const lift = editor.getByLabel('Lift step 4', { exact: true })
  await lift.fill('64')
  await tab.evaluate(() => window.waterfallMusic.sequence.launch(1, 1))
  await settle(tab)
  await tab.keyboard.press('Enter')
  assert.equal(await lift.inputValue(), '-1')
  assert.equal(await tab.evaluate(() => window.waterfallMusic.sequence.steps(1, 1)[3].releaseVelocity), undefined)
  await tab.context().close()
}

async function pxTouch() {
  const { tab, row } = await open(360, 844, true)
  const editor = row('px').locator('midi-step-editor')
  const slider = n => editor.getByRole('slider', { name: 'Velocity step ' + n, exact: true })
  await slider(2).scrollIntoViewIfNeeded()
  const a = await slider(2).boundingBox(), b = await slider(4).boundingBox()
  const y = a.y + a.height / 2
  const cdp = await tab.context().newCDPSession(tab)
  const touch = (type, box, delta = 0) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: box ? [{ x: box.x + box.width / 2 + delta, y }] : [],
  })
  await touch('touchStart', a)
  await touch('touchMove', a, 1)
  await touch('touchEnd')
  await settle(tab)
  assert.equal(await button(editor, 'Step 2').getAttribute('aria-pressed'), 'true')
  assert.equal(await slider(2).getAttribute('aria-valuenow'), '0', 'a small movement still selects')
  await touch('touchStart', a)
  await touch('touchMove', b)
  await touch('touchEnd')
  await settle(tab)
  assert.equal(await button(editor, 'Step 4').getAttribute('aria-pressed'), 'true')
  assert.ok(Number(await slider(4).getAttribute('aria-valuenow')) > 0, 'touch paints across steps')
  await tab.context().close()
}

async function pxCycleWarning() {
  const { tab, row } = await open(360, 844, true)
  const editor = row('px').locator('midi-step-editor')
  await tab.evaluate(() => {
    const { sequence } = window.waterfallMusic
    sequence.setStep(1, 1, { velocity: 0, bar: 15 })
    sequence.setStep(1, 5, { velocity: 100, bar: 16 })
  })
  await settle(tab)
  const add = button(editor, 'Add note')
  await add.evaluate(el => el.scrollIntoView({ block: 'center' }))
  await settle(tab)
  await add.tap()
  const warning = editor.locator('.warning[role=alert]')
  assert.match(await warning.innerText(), /combined cycle fits in 16 bars/)
  assert.ok(await warning.evaluate(el => el.clientHeight > 10 && el.scrollWidth <= el.clientWidth))
  assert.equal(await tab.evaluate(() => window.waterfallMusic.sequence.steps(1)[0].velocity), 0)
  await tab.context().close()
}

async function pxLaneWindow() {
  for (const touch of [false, true]) {
    const { tab, row } = await open(touch ? 360 : 1440, touch ? 844 : 960, touch)
    const px = row('px')
    const editor = px.locator('midi-step-editor')
    const press = async key => { if (touch) await key.tap(); else await key.click() }
    const read = () => tab.evaluate(() => window.waterfallMusic.project.sequence.pattern(1).lanes)
    await press(button(editor, 'Enable automation lanes'))
    await press(button(editor, 'Edit lane B'))
    await press(button(editor.locator('.commands'), 'Copy'))
    const lanes = await read()
    await press(editor.locator('preset-strip button[aria-label$=" preset"]').last())
    await press(button(editor, 'Edit lane B'))
    // The notes and the selected lane each have their own rotation.
    assert.equal(await button(editor.locator('article[slot=performance]'), 'Rotate right').count(), 1)
    assert.equal(await button(editor.locator('.commands'), 'Rotate right').count(), 1)
    await press(button(px, 'Open PX-24XXL in its own window'))
    const full = tab.locator('desktop-window[data-guest] midi-step-editor')
    await full.waitFor()
    assert.equal(await button(full, 'Edit lane B').getAttribute('aria-pressed'), 'true')
    await press(button(full, 'Restore pattern'))
    assert.deepEqual(await read(), lanes)
    await press(button(full, 'Edit lane A'))
    await press(button(full.locator('.commands'), 'Clear'))
    await press(button(full.locator('.commands'), 'Paste'))
    assert.deepEqual((await read())[0].values, lanes[1].values)
    await tab.context().close()
  }
}

async function pxResetScope() {
  for (const touch of [false, true]) {
    const { tab, row, shot } = await open(touch ? 360 : 1440, touch ? 844 : 960, touch)
    const px = row('px')
    const editor = px.locator('midi-step-editor')
    await tab.evaluate(() => {
      const { sequence } = window.waterfallMusic
      sequence.setStep(1, 1, { releaseVelocity: 0 })
      sequence.setStep(1, 16, { note: 71, velocity: 89, releaseVelocity: 57 })
    })
    const lift = () => tab.evaluate(() => {
      const steps = window.waterfallMusic.sequence.steps(1)
      return [steps[0].releaseVelocity ?? -1, steps[15].releaseVelocity ?? -1]
    })
    const read = () => tab.evaluate(() => {
      const steps = window.waterfallMusic.sequence.steps(1)
      return [0, 15].map(i => [steps[i].velocity, steps[i].note])
    })
    const press = async key => { if (touch) await key.tap(); else await key.click() }
    await press(button(editor, 'Step 16'))
    const reset = (host, text) => press(host.locator('.parameters').getByText(text, { exact: true }))
    assert.deepEqual(await read(), [[100, 48], [89, 71]])
    assert.deepEqual(await lift(), [0, 57])
    await reset(editor, 'Lift')
    assert.deepEqual(await lift(), [0, -1], 'Lift resets one step and keeps a soft release on the other')
    await reset(editor, 'Vel')
    assert.deepEqual(await read(), [[100, 48], [0, 71]], 'Vel preserves the other notes')
    await reset(editor, 'Pitch')
    assert.deepEqual(await read(), [[100, 48], [0, 60]], 'Pitch preserves the other notes')
    await shot('px-reset-' + (touch ? 'phone' : 'desktop'))
    await press(button(px, 'Open PX-24XXL in its own window'))
    const full = tab.locator('desktop-window[data-guest] midi-step-editor')
    await reset(full, 'Lift')
    assert.deepEqual(await lift(), [-1, -1], 'the full Lift row returns to device fallback')
    await reset(full, 'Vel')
    await reset(full, 'Pitch')
    assert.deepEqual(await read(), [[0, 60], [0, 60]], 'the full editor retains row reset')
    await tab.context().close()
  }
}

async function oneWaveCursor() {
  const { tab, row, add } = await open(1440, 960)
  await add('chain:onewave')
  const wave = row('onewave').locator('music-one-wave')
  await wave.locator('[data-mode="0"]').click()
  await button(wave, 'Fit to tempo').click()
  assert.equal(await wave.getByLabel('Source BPM', { exact: true }).inputValue(), '120')
  const play = async () => {
    await tab.evaluate(() => window.waterfallMusic.transport.play())
    const positions = await wave.evaluate(async face => {
      const values = new Set()
      const started = performance.now()
      while (values.size < 3 && performance.now() - started < 5000) {
        await new Promise(done => requestAnimationFrame(done))
        const pane = face.shadowRoot.querySelector('[data-playing]')
        if (!pane) continue
        const wave = pane.querySelector('.ow-head').style
        const warp = pane.querySelector('.wt-head').style
        for (const [style, key] of [[wave, '--ow-head'], [warp, '--wt-source'], [warp, '--wt-output']])
          if (!Number.isFinite(parseFloat(style.getPropertyValue(key)))) throw Error(key)
        values.add(wave.getPropertyValue('--ow-head'))
      }
      return values.size
    })
    assert.ok(positions >= 3, 'the playhead follows the running transport after Fit to tempo')
    await tab.evaluate(() => window.waterfallMusic.transport.stop())
    await wave.locator('[data-playing]').waitFor({ state: 'detached' })
    assert.ok(await wave.isVisible())
  }
  await play()
  await add('chain:pitch')
  const expand = button(row('onewave'), 'Expand One Wave')
  if (await expand.isVisible()) await expand.click()
  for (const [order, bypassed, note] of [
    [['onewave', 'pitch'], [], 60],
    [['pitch', 'onewave'], [], 60],
    [['onewave', 'pitch'], ['pitch'], 48],
  ]) {
    const key = await tab.evaluate(({ order, bypassed }) => {
      const { sequence } = window.waterfallMusic
      const chain = sequence.chain(1)
      chain.values.semitones = 12
      sequence.setChain(1, { ...chain, order, bypassed })
      return sequence.score(1).notes[0].note
    }, { order, bypassed })
    assert.equal(key, note)
    await settle(tab)
    await play()
  }
  await tab.context().close()
}

async function stackedEffects() {
  for (const [width, height, touch] of [[1440, 960, false], [360, 800, true]]) {
    const { tab, add, openAudio, shot } = await open(width, height, touch)
    await add('wf33')
    const strip = await openAudio(1, touch)
    await strip.evaluate(async el => {
      await el.add({ key: 'strip:EQ' })
      await el.add({ key: 'strip:Glue' })
    })
    await settle(tab)
    const pictureOfChain = async name => {
      const rows = strip.locator('rack-device')
      await rows.evaluateAll(list => {
        for (const row of list.slice(0, -1)) if (!row.folded)
          row.dispatchEvent(new CustomEvent('fold-device', { detail: true }))
      })
      await settle(tab)
      await rows.first().evaluate(row => row.scrollIntoView({ block: 'start', behavior: 'instant' }))
      await settle(tab)
      await shot(name + width)
    }
    await pictureOfChain('before-stacked-eq-')
    await strip.evaluate(el => el.add({ key: 'strip:EQ' }))
    await settle(tab)
    const eqs = strip.locator('rack-device[data-device="EQ"]')
    assert.equal(await eqs.count(), 2)
    const ids = await eqs.evaluateAll(rows => rows.map(el => el.dataset.uid))
    assert.notEqual(ids[0], ids[1])
    const second = eqs.last()
    await second.locator('eq-studio').waitFor({ state: 'attached' })
    await second.evaluate(el => el.reveal())
    await settle(tab)
    const result = await strip.evaluate(el => {
      const eq = el.devices.filter(row => row.entry.key === 'strip:EQ')
      const host = window.find('rack-device[data-device="EQ"]').find(row => row.dataset.uid === eq[1].uid)
      const panel = host.querySelector('eq-studio')
      const key = Object.keys(el.project.copies[eq[1].uid].patch).find(k => k.endsWith('EqTrim'))
      if (!key || !panel) throw Error('Missing second EQ')
      panel.dispatchEvent(new CustomEvent('tune', { bubbles: true, composed: true, detail: { [key]: 6 } }))
      return eq.map(row => row.settings.read().audioEqTrim)
    })
    assert.deepEqual(result, [0, 6])
    await settle(tab)
    await pictureOfChain('stacked-eq-')
    // Measure the whole strip. Both EQs must contribute in series and each
    // bypass must leave just the other EQ, without a parallel dry wire.
    if (!touch) {
      const gains = await strip.evaluate(async el => {
        const project = el.project
        const [first, second] = el.devices.filter(row => row.entry.key === 'strip:EQ')
        el.devices.find(row => row.entry.key === 'strip:Glue').setBypassed(true)
        first.settings.write({ audioEqTrim: -3 })
        const render = async () => {
          const ctx = new OfflineAudioContext(2, 12000, 48000)
          const frame = project.frame(0, true, true)
          const input = ctx.createGain()
          const unit = window.testInsert(el.bus, input, ctx.destination)
          const sine = ctx.createOscillator()
          sine.frequency.value = 1000
          sine.connect(input)
          unit.update(frame)
          await unit.ready
          sine.start()
          const out = await ctx.startRendering()
          unit.close()
          return Math.max(...out.getChannelData(0).subarray(6000))
        }
        const both = await render()
        second.setBypassed(true)
        const original = await render()
        first.setBypassed(true)
        const dry = await render()
        second.setBypassed(false)
        return [both, original, dry, await render()]
      })
      for (const [i, db] of [3, -3, 0, 6].entries())
        assert.ok(Math.abs(gains[i] - 10 ** (db / 20)) < 0.02, JSON.stringify(gains))
    }
    await button(second, 'Open Equalizer in its own window').evaluate(key => key.click())
    await settle(tab)
    const guest = tab.locator('desktop-window[data-guest] music-track-chain')
    assert.equal(await guest.evaluate(el => el.only), ids[1])
    await eqs.first().evaluate(el => el.dispatchEvent(new CustomEvent('remove-device')))
    await settle(tab)
    assert.equal(await eqs.count(), 1)
    assert.equal(await guest.evaluate(el => el.devices.find(d => d.uid === el.only).settings.read().audioEqTrim), 6)
    await tab.context().close()
  }
}

async function musicEQWidth() {
  for (const width of [768, 1440]) {
    const { tab, add, openAudio } = await open(width, 768)
    await add('wf33')
    const strip = await openAudio()
    await strip.evaluate(el => el.add({ key: 'strip:EQ' }))
    const row = strip.locator('rack-device[data-device="EQ"]')
    const check = async host => {
      const eq = host.locator('eq-studio')
      await eq.locator('eq-plot').first().waitFor()
      await settle(tab)
      const box = selector => eq.locator(selector).first().boundingBox()
      const plot = await box('eq-plot')
      const panel = await box('section:has(.analyzer)')
      const edit = await box('.selected:has(.band-dials)')
      assert.ok(plot.width >= panel.width - 26 && edit.y >= plot.y + plot.height - 1,
        'the band controls stay below the full Music EQ graph at ' + width)
      assert.ok(edit.x >= panel.x && edit.x + edit.width <= panel.x + panel.width + 1)
      const expand = button(eq, 'Expand EQ graph')
      if (await expand.isVisible()) {
        await expand.click()
        await settle(tab)
        assert.ok((await box('eq-plot')).height > plot.height, 'Expand makes the Music plot taller')
        await button(eq, 'Compact EQ graph').click()
      }
    }
    await check(row)
    await button(row, 'Open Equalizer in its own window').click()
    await check(tab.locator('desktop-window[data-guest] rack-device'))
    await tab.context().close()
  }
}

async function phoneStepWindow() {
  const { tab, row, shot } = await open(360, 844, true)
  const px = row('px')
  await button(px, 'Step 16').click()
  await button(px, 'Open PX-24XXL in its own window').click()
  const grid = tab.locator('desktop-window[data-guest] midi-step-editor .velocity')
  await grid.waitFor()
  await settle(tab)
  const key = button(grid, 'Step 16')
  assert.equal(await key.getAttribute('aria-pressed'), 'true')
  const box = await grid.boundingBox()
  const hit = await key.boundingBox()
  assert.ok(hit.x >= box.x + 48 && hit.x + hit.width <= box.x + box.width + 1,
    'Step 16 is inside the visible columns when the phone editor opens')
  await shot('px-phone-window')
  await tab.context().close()
}

async function windowsWhilePlaying() {
  const { tab, mixer, chain, add, guests, region, shot } = await open(1440, 960)
  await add('chain:orbitloom', 'chain:glassfin', 'wf33')
  await tab.evaluate(async () => {
    const { transport, project } = window.waterfallMusic
    const { audio } = project
    window.stops = []
    // One clock reads the song against real time, so a hiccup cannot hide.
    transport.addEventListener('change', () => { if (!transport.playing) window.stops.push('stopped') })
    for (const name of ['start', 'close', 'stop', 'suspend']) {
      const real = audio[name]
      if (typeof real === 'function') audio[name] = function (...args) { window.stops.push(name); return real.apply(this, args) }
    }
    await transport.play()
    window.stops = []
    window.began = { wall: performance.now(), position: transport.position }
  })
  const song = () => tab.evaluate(() => JSON.stringify(window.waterfallMusic.documents.save()))
  const before = await song()
  await chain.locator('rack-device[data-uid="1:chain:glassfin"]').evaluate(row => row.dispatchEvent(new CustomEvent('fold-device', { detail: false })))
  await button(region('Glassfin'), 'Open Glassfin in its own window').click()
  assert.deepEqual(await guests(), ['Glassfin · CH 01 · Bass'])
  assert.match(await region('Glassfin').innerText(), /In its own window/)
  const place = () => tab.locator('desktop-window[data-guest]').first().boundingBox()
  const at = await place()
  const dock = await tab.locator('music-dock').boundingBox()
  assert.ok(at.y + at.height <= dock.y, 'The window ends above the transport')
  await shot('window')
  await tab.mouse.move(at.x + at.width / 2, at.y + 14)
  await tab.mouse.down()
  await tab.mouse.move(at.x + at.width / 2 + 60, at.y + 74, { steps: 6 })
  await tab.mouse.up()
  const moved = await place()
  // It stops above the transport.
  assert.ok(Math.abs(moved.x - at.x - 60) < 3 && moved.y > at.y && moved.y + moved.height <= dock.y, JSON.stringify([at, moved]))
  // The mixer goes to another track. The window stays on its own.
  await tab.evaluate(() => window.waterfallMusic.sequence.selectChannel(2))
  await settle(tab)
  assert.deepEqual(await guests(), ['Glassfin · CH 01 · Bass'])
  assert.equal(await tab.evaluate(() => window.find('[data-model="glassfin"]').length), 1)
  await tab.evaluate(() => window.waterfallMusic.sequence.selectChannel(1))
  // The window of Glassfin covers this key, so it takes the keyboard.
  await button(mixer, 'Open the device chain in its own window').press('Enter')
  await settle(tab)
  assert.deepEqual((await guests()).sort(), ['Device chain · CH 01 · Bass', 'Glassfin · CH 01 · Bass'])
  assert.equal(await tab.evaluate(() => window.find('wf33-studio').length), 1, 'The chain is in its window only')
  await shot('chain-window')
  // The chain's window can lie over this key as well.
  await button(mixer, 'Show window').press('Enter')
  await tab.evaluate(() => { for (const el of window.find('desktop-window[data-guest]')) window.waterfallMusic.desktop.close(el.id.replace('desktop-', '')) })
  await settle(tab)
  assert.deepEqual(await guests(), [])
  assert.equal(await tab.evaluate(() => window.find('[data-model="glassfin"]').length), 1, 'Closing a window keeps the device')
  assert.equal(await song(), before, 'Windows are not part of the song')
  const played = await tab.evaluate(() => {
    const { transport } = window.waterfallMusic
    return { stops: window.stops, playing: transport.playing, position: transport.position - window.began.position, wall: (performance.now() - window.began.wall) / 1000 }
  })
  assert.deepEqual(played.stops, [])
  // One bar at 120 BPM repeats every two seconds.
  const late = (played.wall - played.position + 0.25) % 2
  assert.ok(played.playing && late >= 0 && late < 0.5, JSON.stringify(played))
  await tab.context().close()
}

async function removeAndUndo() {
  const { tab, mixer, chain, add, guests, region, openAudio } = await open(1440, 960)
  await add('wf33')
  const audio = await openAudio()
  await audio.evaluate(el => el.add({ key: 'strip:Reverb' }))
  const reverb = audio.locator('rack-device[data-device="Reverb"]')
  await button(reverb, 'Open Reverb in its own window').click()
  // The window covers the chain here, so press the key itself.
  await button(reverb, 'Remove Reverb').evaluate(key => key.click())
  await settle(tab)
  assert.deepEqual(await guests(), [], 'The window goes with its device')
  assert.equal(await reverb.count(), 0)
  const undo = button(tab.locator('history-buttons[editing]'), 'Undo')
  await undo.click()
  await settle(tab)
  assert.equal(await reverb.count(), 1)
  assert.equal(await chain.locator('[data-device="Reverb"]').count(), 0)
  assert.deepEqual(await guests(), ['Reverb · Audio 01 · Bass'], 'Undo brings the window back')
  assert.equal(await button(audio, 'Undo remove Reverb').count(), 0)
  await tab.evaluate(() => window.waterfallMusic.desktop.open('midi'))

  // History first undoes the later notes, then restores PX with all its bars.
  await tab.evaluate(() => window.waterfallMusic.sequence.setStep(1, 1, { bar: 5 }))
  await add('generator:rill')
  await region('PX-24XXL').getByRole('button', { name: 'Remove PX-24XXL', exact: true }).evaluate(key => key.click())
  await tab.evaluate(() => window.waterfallMusic.sequence.setStep(2, 1, { velocity: 90, bar: 4 }))
  await undo.click()
  await settle(tab)
  assert.equal(await region('PX-24XXL').count(), 0)
  await undo.click()
  await settle(tab)
  assert.equal(await tab.evaluate(() => window.waterfallMusic.sequence.steps(1)[0].bar), 5)
  assert.equal(await button(mixer, 'Undo remove PX-24XXL').count(), 0)
  await tab.context().close()
}

/** The picker in the header adds a device to this track. Escape closes the
 * picker and leaves the mixer window open. */
async function addByHand() {
  const { tab, chain, folded, shot } = await open(1440, 960)
  await tab.evaluate(() => window.waterfallMusic.transport.play())
  const opener = button(chain, 'Add device')
  await opener.click()
  const picker = chain.getByRole('dialog', { name: 'Add a device to CH 01 · Bass' })
  const search = picker.getByRole('combobox', { name: 'Search devices' })
  await search.fill('glassfin')
  await picker.locator('app-preview .unit').waitFor()
  await tab.waitForTimeout(300)
  await shot('picker')
  await search.press('Escape')
  await picker.waitFor({ state: 'hidden' })
  assert.equal(await tab.locator('midi-channel-mixer').count(), 1, 'Escape closes the picker only')
  await opener.click()
  await search.fill('glassfin')
  await search.press('Enter')
  await picker.waitFor({ state: 'hidden' })
  assert.deepEqual((await folded()).at(-1), ['1:chain:glassfin', false])
  // The song says no with a sentence, and nothing breaks.
  await tab.evaluate(() => window.find('music-track-chain')[0].add({ key: 'chain:glassfin' }))
  assert.notEqual(await chain.locator('p.reason').innerText(), '')
  assert.ok(await tab.evaluate(() => window.waterfallMusic.transport.playing))
  await tab.context().close()
}

/** Every device that can be added has a picture, and drawing one is silent. */
async function pictures() {
  const { tab } = await open(1440, 960)
  const { blank, song } = await tab.evaluate(async () => {
    const { documents } = window.waterfallMusic
    const [adder] = window.find('midi-channel-mixer music-track-chain, music-track-chain').map(el => el.renderRoot.querySelector('music-add-device'))
    const before = JSON.stringify(documents.save())
    const host = document.createElement('app-preview')
    host.style.cssText = 'position:fixed;inset:0;width:400px;height:300px'
    document.body.append(host)
    const blank = []
    for (const { key } of adder.entries) {
      Object.assign(host, { app: key, preview: () => adder.preview(key) })
      await host.updateComplete
      await new Promise(requestAnimationFrame)
      if (host.shadowRoot.querySelector('.device').offsetHeight < 40) blank.push(key)
    }
    host.remove()
    return { blank, song: before === JSON.stringify(documents.save()) }
  })
  assert.deepEqual(blank, [])
  assert.ok(song, 'A picture changes nothing')
  await tab.context().close()
}

/** Tracks with the same destination open a single set of audio editors. */
async function audioSide() {
  const { tab, chain, add, openAudio, guests, shot } = await open(1440, 960)
  await add('wf33')
  await tab.evaluate(() => {
    const { project } = window.waterfallMusic
    project.routeAudio(1, project.tracks.audio[1])
    project.routeAudio(3, project.tracks.audio[1])
  })
  const strip = await openAudio(2)
  await strip.evaluate(async el => {
    await el.add({ key: 'strip:Glue' })
    await el.add({ key: 'strip:EQ' })
  })
  const row = id => strip.locator(`rack-device[data-device="${id}"]`)
  const order = host => host.locator('column-stack > rack-device').evaluateAll(all => all.map(el => el.dataset.device))
  assert.deepEqual(await order(chain), ['px', 'wf33'])
  assert.deepEqual(await order(strip), ['Glue', 'EQ'])
  assert.equal(await chain.locator('.divider, master-compressor, eq-studio').count(), 0)
  assert.equal(await row('EQ').locator('.state stereo-meter').count(), 1)
  assert.equal(await row('EQ').locator('music-note-meter').count(), 0, 'Audio has no note meter')
  const threshold = () => tab.evaluate(() => {
    const { settings, tracks } = window.waterfallMusic.project
    return Object.entries(settings).filter(([key]) => key.includes(tracks.audio[1]) && /Glue/.test(key)).map(([, value]) => value).join()
  })
  const before = await threshold()
  if (await row('Glue').evaluate(el => el.folded))
    await row('Glue').getByRole('button', { name: /^Expand / }).click()
  await row('EQ').getByRole('button', { name: /^Fold / }).click()
  assert.equal(await row('Glue').getByRole('button', { name: /^Fold / }).count(), 1, 'Folding the next device leaves this one open')
  const dial = strip.locator('master-compressor').getByRole('slider').first()
  await dial.focus()
  await dial.press('ArrowUp')
  await settle(tab)
  assert.notEqual(await threshold(), before, 'An edit in the chain reaches the strip')
  await shot('audio-side')
  // A second MIDI track reaches the same strip and opens the first insert.
  // The remaining folds are the user's own.
  await row('Glue').getByRole('button', { name: /^Fold / }).click()
  await settle(tab)
  assert.ok(await row('Glue').evaluate(el => el.folded))
  await tab.locator('sound-mixer button.chain-title').click()
  await strip.waitFor({ state: 'hidden' })
  await tab.evaluate(async () => {
    const { desktop, sequence } = window.waterfallMusic
    sequence.selectChannel(3)
    await desktop.open('midi')
  })
  await add('chain:onewave')
  await openAudio(2)
  assert.deepEqual(await order(strip), ['Glue', 'EQ'])
  await row('Glue').locator('master-compressor').waitFor()
  assert.equal(await row('Glue').evaluate(el => el.folded), false)
  assert.equal(await row('EQ').evaluate(el => el.folded), true)
  await tab.evaluate(() => window.waterfallMusic.windows.open(1))
  await settle(tab)
  assert.equal(await tab.locator('desktop-window[data-guest] music-track-chain [data-device="Glue"]').count(), 0)
  assert.equal(await tab.evaluate(() => window.find('master-compressor').length), 1)
  await tab.evaluate(() => window.waterfallMusic.windows.open('Master'))
  await settle(tab)
  assert.deepEqual((await guests()).sort(), ['Device chain · CH 01 · Bass', 'Device chain · Main'])
  await tab.context().close()
}

async function noteSource() {
  const { tab, chain, add, region } = await open(1440, 960)
  assert.match(await chain.locator('.from').innerText(), /Notes from\s*PX 01/)
  const reason = () => chain.locator('p.reason').innerText()
  assert.equal(await reason(), '', 'A stopped song needs no reason')
  await tab.evaluate(() => window.waterfallMusic.transport.play())
  await settle(tab)
  assert.equal(await reason(), '')
  await add('chain:glassfin')
  await settle(tab)
  assert.equal(await reason(), '')
  await button(chain, 'Show PX 01, the note source').click()
  assert.equal(await region('PX-24XXL').getByRole('button', { name: 'Fold PX-24XXL' }).count(), 1, 'It opens the editor of the source')
  await tab.evaluate(() => {
    const { sequence } = window.waterfallMusic
    sequence.setRouting(1, { ...sequence.routing(1), to: 2 })
    sequence.editChain(1, { remove: 'glassfin' })
    sequence.selectChannel(2)
  })
  await button(chain, 'Show CH 01 · Bass, the note source').click()
  assert.equal(await tab.evaluate(() => window.waterfallMusic.sequence.selectedChannel), 1)
  await tab.context().close()
}

// Every title bar owns its open-window key. A folded device keeps both in place.
async function oneStack(chain) {
  const rows = await chain.locator('column-stack > rack-device').evaluateAll(rows => rows.map(row => {
    const { x, width, top, bottom } = row.getBoundingClientRect()
    const bar = row.shadowRoot.querySelector('header.bar')
    const out = bar.querySelector('button.out')?.getBoundingClientRect()
    return { x, width, top, bottom, title: bar.querySelector('h3').innerText, breakout: !!out?.width && out.left >= x - 1 && out.right <= x + width + 1 }
  }))
  assert.ok(rows.length >= 2)
  for (const [i, row] of rows.entries()) {
    assert.ok(row.title && row.breakout && row.bottom > row.top, JSON.stringify(row))
    assert.ok(Math.abs(row.x - rows[0].x) < 1 && Math.abs(row.width - rows[0].width) < 1, JSON.stringify(rows))
    if (i) assert.ok(row.top >= rows[i - 1].bottom, 'Stack in signal order ' + JSON.stringify(rows))
  }
}

async function floatingRoom() {
  for (const [width, height] of [[640, 320], [780, 360]]) {
    const { tab, shot } = await open(width, height, true)
    for (const guest of [false, true]) {
      if (guest) await tab.evaluate(() => window.waterfallMusic.windows.open(1, '1:px'))
      const host = tab.locator(guest ? 'desktop-window[data-guest]' : 'desktop-window#desktop-midi')
      const handle = host.locator('.handle[aria-label^="Move "]').first()
      await handle.press('ArrowRight')
      await settle(tab)
      const bounds = await host.evaluate(el => ({
        floating: el.hasAttribute('floating'),
        bottom: el.shadowRoot.querySelector('section.glass').getBoundingClientRect().bottom,
        dock: window.find('music-dock')[0].getBoundingClientRect().top,
      }))
      await shot('landscape-' + width + (guest ? '-px' : '-midi'))
      assert.ok(bounds.floating && bounds.bottom <= bounds.dock + 1, JSON.stringify({ width, guest, ...bounds }))
    }
    await tab.context().close()
  }
}

async function smallScreens() {
  for (const [width, height, embedded] of [[360, 780, false], [320, 568, false], [780, 360, false], [820, 1180, false], [900, 720, true]]) {
    const name = width + 'x' + height + (embedded ? ' embedded' : '')
    const { tab, chain, add, shot } = await open(width, height, !embedded)
    if (embedded) await tab.evaluate(() => {
      const { shell = window.find('[data-music]')[0] } = window.waterfallMusic
      const box = document.createElement('div')
      box.style.cssText = 'width:700px;height:640px;margin:20px'
      shell.replaceWith(box)
      box.append(shell)
      shell.style.height = '100%'
      shell.toggleAttribute('data-embedded', true)
    })
    await add('chain:timing', 'chain:glassfin', 'wf33')
    await settle(tab)
    await oneStack(chain)
    const wide = await chain.evaluate(el => ({ inner: el.scrollWidth, outer: el.clientWidth }))
    assert.ok(wide.inner <= wide.outer + 1, name + ' ' + JSON.stringify(wide))
    if (width < 600) assert.equal(await tab.locator('midi-channel-mixer column-splitter:visible').count(), 0, name + ' has no room to divide')
    await chain.evaluate(el => el.scrollIntoView({ block: 'start' }))
    await shot('chain-' + name.replace(' ', '-'))
    if (width === 820) {
      const win = tab.locator('#desktop-midi')
      const grip = await win.locator('size-grip').boundingBox()
      const start = await win.boundingBox()
      const x = grip.x + grip.width / 2, y = grip.y + grip.height / 2
      const cdp = await tab.context().newCDPSession(tab)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 90, y: y + 60 }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
      await settle(tab)
      const pulled = await win.boundingBox()
      assert.equal(pulled.width, start.width)
      assert.ok(Math.abs(pulled.height - start.height - 60) <= 1, JSON.stringify({ start, pulled }))
      // A finger reaches the divider from 16 px on either side.
      const reach = await tab.evaluate(() => window.find('column-splitter').map(line => {
        line.scrollIntoView({ block: 'center' })
        const { left, top, width, height } = line.getBoundingClientRect()
        const [x, y] = [left + width / 2, top + height / 2]
        const hits = [-16, 16].map(by => {
          const at = [x, y + by]
          return line.getRootNode().elementFromPoint(...at) === line || { at, found: document.elementsFromPoint(...at).map(el => el.localName + '#' + el.id) }
        })
        return { line: line.id, left, top, width, height, hits }
      }))
      assert.ok(reach.length === 1 && reach.every(({ hits }) => hits.every(hit => hit === true)), JSON.stringify(reach))
    }
    if (embedded) {
      // The two parts share the height of the window at either end of the line.
      const line = tab.getByRole('separator', { name: 'Height of the channel strips' })
      for (const key of ['Home', 'End']) {
        await line.press(key)
        await settle(tab)
        const parts = await tab.evaluate(() => {
          const rect = selector => { const { top, bottom } = window.find(selector).find(el => el.offsetHeight).getBoundingClientRect(); return { top, bottom } }
          return { window: rect('desktop-window'), strips: rect('midi-channel-mixer main, main'), chain: rect('.pane'), scroll: window.find('.pane')[0].scrollHeight > window.find('.pane')[0].clientHeight }
        })
        assert.ok(parts.strips.bottom <= parts.chain.top && parts.chain.bottom <= parts.window.bottom && parts.scroll, key + ' ' + JSON.stringify(parts))
        // Strips keep 150 px and the chain 200. In a window too low for both, the chain gets what the strips leave.
        const [strips, bay] = [parts.strips, parts.chain].map(({ top, bottom }) => bottom - top)
        assert.ok(strips >= 149 && (bay >= 199 || (strips <= 151 && bay >= 100)), key + ' ' + JSON.stringify(parts))
      }
      await shot('split-' + name.replace(' ', '-'))
      await line.dblclick()
    }
    await tab.evaluate(() => { const { windows } = window.waterfallMusic; void windows.open(1, '1:chain:glassfin'); return windows.open(1, '1:wf33') })
    await settle(tab)
    await shot('window-' + name.replace(' ', '-'))
    const box = await tab.evaluate(() => {
      const box = el => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom } }
      return { dock: box(window.find('music-dock')[0]), windows: window.find('desktop-window[data-guest]').map(box), desk: box(window.find('[data-music]')[0]) }
    })
    for (const { left, top, right, bottom } of box.windows)
      assert.ok(left >= box.desk.left && right <= box.desk.right + 1 && top >= box.desk.top && bottom <= box.dock.top + 1, name + ' ' + JSON.stringify(box))
    await tab.context().close()
  }
}

/** A device can be used at once, and the strips above it as well. */
/** What was just added is what a person wants to see, not only its title bar. */
async function addedInView() {
  for (const [width, height] of [[1440, 900], [1920, 1080], [360, 844]]) {
    const { tab, row, add, shot, audioStrip, openAudio } = await open(width, height, width < 500)
    for (const [key, id] of [['wf33', 'wf33'], ['strip:Glue', 'Glue']]) {
      // An audio effect picked from MIDI opens its own mixer, including on a phone.
      await add(key)
      await settle(tab)
      const target = key.startsWith('strip:') ? (await audioStrip()).locator(`rack-device[data-device="${id}"]`) : row(id)
      const seen = await target.evaluate(device => {
        const { top, bottom, height } = device.getBoundingClientRect()
        // Every scrolled area around the device can cut it, and the transport lies over the window.
        let from = 0, to = window.find('music-dock')[0].getBoundingClientRect().top
        for (let at = device.parentNode; at; at = at.assignedSlot ?? at.parentNode ?? at.host)
          if (at instanceof Element && getComputedStyle(at).overflowY !== 'visible') {
            const box = at.getBoundingClientRect()
            from = Math.max(from, box.top)
            to = Math.min(to, box.bottom)
          }
        return { height, room: to - from, shown: Math.min(bottom, to) - Math.max(top, from), above: from - top }
      })
      const at = id + ' at ' + width + ' ' + JSON.stringify(seen)
      assert.ok(seen.shown >= Math.min(seen.height, seen.room) - 12, at)
      assert.ok(seen.above <= 12, 'its title bar is in view: ' + at)
    }
    if (width < 500) {
      await tab.evaluate(() => window.waterfallMusic.desktop.open('midi'))
      const audio = await openAudio(1, true)
      assert.equal(await audio.locator('rack-device[data-device="Glue"]').count(), 1)
      assert.equal(await tab.evaluate(() => window.waterfallMusic.desktop.active), 'mixer')
    }
    await shot('added-' + width)
    await tab.context().close()
  }
}

async function roomForDevice() {
  for (const [width, height] of [[1440, 900], [1440, 960], [1920, 1080]]) {
    const at = width + 'x' + height
    const { tab, mixer, chain, add, shot } = await open(width, height)
    await add('chain:timing', 'chain:glassfin', 'wf33')
    await settle(tab)
    const seen = await tab.evaluate(() => {
      const [mixer] = window.find('midi-channel-mixer')
      const root = mixer.shadowRoot
      const frame = root.querySelector('article').getBoundingClientRect()
      const main = root.querySelector('main').getBoundingClientRect()
      const bay = root.querySelector('.bay').getBoundingClientRect()
      const floor = Math.min(frame.bottom, innerHeight)
      const keys = [...root.querySelector('.strip').querySelectorAll('button, input')].map(key => {
        const { top, bottom, height } = key.getBoundingClientRect()
        return { name: key.getAttribute('aria-label'), height, hidden: height > 0 && (top < main.top - 1 || bottom > main.bottom + 1) }
      })
      return { chain: Math.min(bay.bottom, floor) - bay.top, main: main.height, hidden: keys.filter(key => key.hidden).map(key => key.name) }
    })
    assert.ok(seen.chain >= 299, at + ' leaves ' + Math.round(seen.chain) + ' px for the chain')
    assert.deepEqual(seen.hidden, [], at + ' shows every key of a strip')
    await shot('room-' + at)
    // A height that somebody chose stays.
    if (at === '1440x900') {
      const line = mixer.getByRole('separator', { name: 'Height of the channel strips' })
      const strips = () => mixer.locator('main').evaluate(el => Math.round(el.getBoundingClientRect().height))
      for (let i = 0; i < 4; i++) await line.press('ArrowDown')
      const chosen = await strips()
      assert.ok(chosen > seen.main, 'The strips can take more')
      await tab.evaluate(async () => { window.waterfallMusic.desktop.close('midi'); await window.waterfallMusic.desktop.open('midi') })
      await chain.waitFor()
      await settle(tab)
      assert.equal(await strips(), chosen)
    }
    await tab.context().close()
  }
  // A small laptop: the strips scroll, and Mute and Solo stay on top of them.
  const { tab, add, shot } = await open(1280, 720)
  await add('chain:glassfin', 'wf33')
  await settle(tab)
  const reach = await tab.evaluate(() => {
    const [mixer] = window.find('midi-channel-mixer')
    return [...mixer.shadowRoot.querySelectorAll('.strip .switches button')].slice(0, 2).map(key => {
      const { left, top, width, height } = key.getBoundingClientRect()
      return key.contains(mixer.shadowRoot.elementFromPoint(left + width / 2, top + height - 3))
    })
  })
  assert.deepEqual(reach, [true, true], '1280x720 hides Mute or Solo')
  await shot('room-1280x720')
  await tab.context().close()
}

/** Dragging a mixer down reveals devices. Even a diagonal pull leaves its width alone. */
async function mixerHeights() {
  const { tab, add, shot } = await open(1200, 1220)
  await add('chain:timing', 'chain:glassfin', 'wf33')
  const key = 'cascade.window-sizes.v1'
  const reopen = async id => {
    await tab.evaluate(async id => {
      const { desktop } = window.waterfallMusic
      desktop.close(id)
      await new Promise(requestAnimationFrame)
      await desktop.open(id)
    }, id)
    await settle(tab)
  }
  for (const id of ['midi', 'mixer']) {
    if (id === 'mixer') {
      await tab.evaluate(async () => {
        const { desktop } = window.waterfallMusic
        desktop.close('midi')
        await desktop.open('mixer')
      })
      await tab.locator('sound-mixer music-track-chain').evaluate(el => el.add({ key: 'strip:EQ' }))
    }
    await settle(tab)
    const win = tab.locator(`#desktop-${id}`)
    const grip = win.locator('size-grip')
    const measure = () => win.evaluate(el => {
      const { left, width, height, bottom } = el.getBoundingClientRect()
      const view = el.shadowRoot.getElementById('content').getBoundingClientRect()
      const chain = el.querySelector('midi-channel-mixer, sound-mixer').shadowRoot.querySelector('.pane, .editor').getBoundingClientRect()
      const visible = Math.min(chain.bottom, view.bottom) - Math.max(chain.top, view.top)
      return { left, width, height, visible, aboveDock: bottom <= window.find('music-dock')[0].getBoundingClientRect().top + 1 }
    })
    const usual = await measure()
    assert.ok(usual.width >= 1179, JSON.stringify(usual))
    assert.match(await grip.evaluate(el => getComputedStyle(el).cursor), /ns-resize$/)
    await grip.press('ArrowLeft')
    await grip.press('ArrowRight')
    assert.equal(await win.getAttribute('sized'), null)
    const handle = await grip.boundingBox()
    const x = handle.x + handle.width / 2, y = handle.y + handle.height / 2
    await tab.mouse.move(x, y)
    await tab.mouse.down()
    await tab.mouse.move(x - 175, y)
    await settle(tab)
    assert.deepEqual(await measure(), usual)
    await tab.mouse.move(x + 130, y + 120, { steps: 8 })
    await tab.mouse.up()
    await settle(tab)
    const pulled = await measure()
    assert.equal(pulled.left, usual.left)
    assert.equal(pulled.width, usual.width)
    assert.ok(Math.abs(pulled.height - usual.height - 120) <= 1 && pulled.aboveDock, JSON.stringify(pulled))
    assert.ok(pulled.visible >= usual.visible + 115, JSON.stringify({ usual, pulled }))
    await shot(`${id}-extended`)
    await grip.press('Shift+ArrowUp')
    await reopen(id)
    const kept = await measure()
    assert.equal(Math.round(pulled.height - kept.height), 48)
    assert.equal(kept.width, usual.width)
    await grip.press('Home')
    await settle(tab)
    assert.equal((await measure()).height, usual.height)
    // Starting below the usual height should also give the space to devices.
    await grip.press('Shift+ArrowUp')
    await settle(tab)
    const shorter = await measure()
    await grip.press('Shift+ArrowDown')
    await settle(tab)
    assert.ok((await measure()).visible >= shorter.visible + 45, JSON.stringify(shorter))
    // A legacy narrow width is ignored. Leave the original pair for other desktops.
    await tab.evaluate(({ key, id }) => localStorage.setItem(key, JSON.stringify({ [`desktop-${id}`]: [360, 660] })), { key, id })
    await reopen(id)
    const restored = await measure()
    assert.equal(restored.width, usual.width)
    assert.equal(restored.height, 660)
    await grip.dblclick()
    await reopen(id)
    assert.equal((await measure()).height, usual.height)
    assert.deepEqual(await tab.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key))[`desktop-${id}`], { key, id }), [360, 660])
    await tab.setViewportSize({ width: 390, height: 844 })
    await settle(tab)
    const phone = await measure()
    assert.ok(phone.width <= 390 && phone.aboveDock, JSON.stringify(phone))
    await tab.setViewportSize({ width: 1200, height: 1220 })
    await settle(tab)
    assert.equal((await measure()).width, usual.width)
  }
  await tab.context().close()
}

/** The divider above the chain, by pointer and by key, while a song plays. */
async function resizing() {
  const { tab, mixer, chain, add, shot } = await open(1440, 960)
  await add('chain:timing', 'chain:glassfin', 'wf33', 'chain:onewave')
  await tab.evaluate(async () => {
    window.editors = window.find('midi-step-editor, wf33-studio, [data-model="glassfin"]')
    await window.waterfallMusic.transport.play()
  })
  const song = () => tab.evaluate(() => JSON.stringify(window.waterfallMusic.documents.save()))
  const before = await song()
  assert.equal(await mixer.getByRole('separator', { name: 'Width of the device chain' }).count(), 0)
  const height = mixer.getByRole('separator', { name: 'Height of the channel strips' })
  const main = mixer.locator('main')
  const box = async host => { const { x, y, width, height } = await host.boundingBox(); return { x, y, width, height } }
  const drag = async (line, dx, dy) => {
    await line.scrollIntoViewIfNeeded()
    const at = await box(line)
    const x = at.x + at.width / 2, y = Math.max(at.y, 140) + 4
    await tab.mouse.move(x, y)
    await tab.mouse.down()
    await tab.mouse.move(x + dx, y + dy, { steps: 9 })
    const now = await box(line)
    await tab.mouse.up()
    await settle(tab)
    return { x: now.x - at.x, y: now.y - at.y }
  }
  const full = await box(chain)
  await oneStack(chain)
  assert.ok(full.width >= (await box(main)).width - 32, 'The chain initially fills the space below the strips')
  const down = await drag(height, -120, -120)
  assert.ok(Math.abs(down.y + 120) <= 2, 'The line follows the pointer ' + JSON.stringify(down))
  await oneStack(chain)
  assert.equal((await box(chain)).width, full.width)
  await shot('resized')
  // Strips scroll inside their part, and every key can still be reached.
  await mixer.getByRole('button', { name: 'MIDI channel 1 mute', exact: true }).click()
  assert.equal(await tab.evaluate(() => window.waterfallMusic.sequence.channel(1).mute), true)
  await mixer.getByRole('button', { name: 'MIDI channel 1 mute', exact: true }).click()
  const strips = (await box(main)).height
  await height.press('ArrowUp')
  assert.equal(Math.round((await box(main)).height - strips), -16)
  const kept = await tab.evaluate(() => localStorage.getItem('waterfallmusic.chain-size.v1'))
  assert.ok(!('width' in JSON.parse(kept)))
  assert.match(kept, /"strips":\d+/)
  assert.ok(await tab.evaluate(() => window.editors.length > 2 && window.editors.every(el => el.isConnected)), 'No editor was mounted again')
  // The divider position survives a reopen, even with a width from an older layout.
  await tab.evaluate(kept => localStorage.setItem('waterfallmusic.chain-size.v1', JSON.stringify({ ...JSON.parse(kept), width: 360 })), kept)
  await tab.evaluate(async () => { window.waterfallMusic.desktop.close('midi'); await document.querySelector('desktop-window')?.updateComplete; await new Promise(requestAnimationFrame); await window.waterfallMusic.desktop.open('midi') })
  await settle(tab)
  assert.equal(Math.round((await box(main)).height), JSON.parse(kept).strips)
  assert.equal((await box(chain)).width, full.width)
  await height.dblclick()
  await settle(tab)
  assert.equal(Math.round((await box(chain)).width), Math.round(full.width))
  assert.equal(await tab.evaluate(() => localStorage.getItem('waterfallmusic.chain-size.v1')), '{}')
  // Its own window has the corner grip and the same stack.
  await tab.evaluate(() => window.waterfallMusic.windows.open(1))
  await settle(tab)
  const guest = tab.locator('desktop-window[data-guest]')
  await oneStack(guest.locator('music-track-chain'))
  const small = await box(guest)
  const grip = await box(guest.locator('size-grip'))
  await tab.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await tab.mouse.down()
  await tab.mouse.move(small.x + 1220, grip.y - 90, { steps: 9 })
  await tab.mouse.up()
  await settle(tab)
  const large = await box(guest)
  assert.ok(large.width > small.width + 200 && large.height < small.height - 40, JSON.stringify([small, large]))
  await oneStack(guest.locator('music-track-chain'))
  await shot('chain-window-wide')
  await tab.evaluate(() => window.waterfallMusic.desktop.close('chain-1'))
  await settle(tab)
  assert.equal(await song(), before, 'The size is not part of the song')
  assert.ok(await tab.evaluate(() => window.waterfallMusic.transport.playing))
  await tab.context().close()
}

/** Moving the note source changes the signal, with the instrument fixed below it. */
async function sourceDrag() {
  const { tab, chain, add, row, shot } = await open(1440, 960)
  await add('chain:jetsteps', 'chain:glassfin')
  await chain.evaluate(async el => {
    for (const device of el.renderRoot.querySelectorAll('rack-device'))
      device.dispatchEvent(new CustomEvent('fold-device', { detail: true }))
    await el.updateComplete
  })
  const order = () => chain.locator('rack-device').evaluateAll(rows => rows.map(d => d.dataset.device))
  const input = () => tab.evaluate(() => window.waterfallMusic.sequence.score(1, 'jetsteps').notes.length)
  const first = ['px', 'jetsteps', 'glassfin']
  const second = ['jetsteps', 'px', 'glassfin']
  const dragUp = async (id, target) => {
    await row(id).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await settle(tab)
    const a = await row(id).locator('.grip').boundingBox()
    const b = await row(target).boundingBox()
    await tab.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await tab.mouse.down()
    await tab.mouse.move(b.x + b.width / 3, b.y + b.height / 4, { steps: 10 })
    await tab.mouse.up()
    await settle(tab)
  }
  await settle(tab)
  assert.deepEqual(await order(), first)
  assert.equal(await input(), 4)
  assert.equal(await row('glassfin').locator('.grip').count(), 0)
  await dragUp('jetsteps', 'px')
  assert.deepEqual(await order(), second)
  assert.equal(await input(), 0)
  await shot('steps-before-px')
  await dragUp('px', 'jetsteps')
  assert.deepEqual(await order(), first)
  assert.equal(await input(), 4)
  await row('px').locator('.grip').press('End')
  await settle(tab)
  assert.deepEqual(await order(), second)
  await add('chain:amp', 'chain:cabinet')
  await row('cabinet').locator('.grip').press('Home')
  await settle(tab)
  assert.deepEqual(await order(), [...second, 'cabinet', 'amp'])
  assert.equal(await row('cabinet').locator('.grip').getAttribute('aria-valuemin'), '4')
  assert.equal(await row('glassfin').locator('.grip').count(), 0)
  await tab.context().close()
}

/** A simultaneous edit must never transfer the drop to a different row. */
async function liveDrag() {
  const { tab, chain, add, row } = await open(1440, 960)
  await add('chain:jetsteps', 'chain:pitch', 'chain:length', 'chain:glassfin')
  await chain.evaluate(async el => {
    for (const device of el.renderRoot.querySelectorAll('rack-device'))
      device.dispatchEvent(new CustomEvent('fold-device', { detail: true }))
    await el.updateComplete
  })
  await settle(tab)
  const a = await row('jetsteps').locator('.grip').boundingBox()
  const b = await row('pitch').boundingBox()
  await tab.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await tab.mouse.down()
  await tab.mouse.move(b.x + b.width / 3, b.y + b.height / 4, { steps: 10 })
  assert.equal(await row('pitch').getAttribute('data-placement'), 'after')
  await row('px').evaluate(el => el.dispatchEvent(new CustomEvent('remove-device', { detail: el.heading })))
  await settle(tab)
  await tab.mouse.up()
  await settle(tab)
  assert.deepEqual(await chain.locator('rack-device').evaluateAll(rows => rows.map(d => d.dataset.device)),
    ['pitch', 'jetsteps', 'length', 'glassfin'])
  await tab.context().close()
}

/** Drag a folded device past a neighbour without leaving the stack. */
async function dragAcross() {
  const { tab, chain, add } = await open(1440, 960)
  await add('chain:pitch', 'chain:timing', 'chain:velocity', 'chain:length')
  await chain.evaluate(async el => {
    for (const row of el.renderRoot.querySelectorAll('rack-device')) row.dispatchEvent(new CustomEvent('fold-device', { detail: true }))
    await el.updateComplete
  })
  const row = id => chain.locator(`rack-device[data-uid="1:chain:${id}"]`)
  await settle(tab)
  await oneStack(chain)
  const order = () => tab.evaluate(() => window.waterfallMusic.sequence.chain(1).order)
  assert.deepEqual(await order(), ['pitch', 'timing', 'velocity', 'length'])
  // Keep the grip and drop target away from the pane's scrolling edges.
  await row('timing').evaluate(el => el.scrollIntoView({ block: 'center' }))
  await settle(tab)
  const bar = await row('pitch').locator('.grip').boundingBox(), onto = await row('velocity').boundingBox()
  await tab.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2)
  await tab.mouse.down()
  await tab.mouse.move(onto.x + onto.width / 3, onto.y + onto.height * 0.75, { steps: 8 })
  assert.equal(await row('velocity').getAttribute('data-placement'), 'after')
  await tab.mouse.up()
  await settle(tab)
  assert.deepEqual(await order(), ['timing', 'velocity', 'pitch', 'length'])
  await oneStack(chain)
  assert.deepEqual(await chain.locator('column-stack > rack-device').evaluateAll(rows => rows.map(row => row.dataset.device)),
    ['px', 'timing', 'velocity', 'pitch', 'length'])
  await tab.context().close()
}

// A form-associated key receives its own disabled attribute back from Chrome
// while Lit is drawing. A disabled fieldset is an independent reason to stay off.
async function reenableControls() {
  const { tab } = await open(1440, 960)
  const failures = await tab.evaluate(async () => {
    const group = document.body.appendChild(document.createElement('fieldset'))
    const errors = []
    try {
      for (const tag of ['music-dropdown', 'music-key']) {
        const host = group.appendChild(document.createElement(tag))
        await host.updateComplete
        for (const [own, parent] of [[true, false], [false, false], [true, true], [false, true], [false, false]]) {
          group.disabled = parent
          host.disabled = own
          await host.updateComplete
          const field = host.shadowRoot.querySelector('button')
          if (host.matches(':disabled') !== (own || parent) || field.disabled !== (own || parent))
            errors.push({ tag, own, parent, button: field.disabled })
        }
      }
    } finally {
      group.remove()
    }
    return errors
  })
  assert.deepEqual(failures, [])
  await tab.context().close()
}

const only = process.env.CHECKS?.split(',')
let failed = 0
try {
  for (const check of [stackedEffects, reenableControls, emptyChain, addByHand, pictures, foldOnAdd, everyFace, pianoRoll, pxControls, pxPresets, pxStroke, pxTouch, pxCycleWarning, pxLaneWindow, pxResetScope, oneWaveCursor, musicEQWidth, phoneStepWindow, windowsWhilePlaying, removeAndUndo, audioSide, noteSource, addedInView, roomForDevice, mixerHeights, resizing, sourceDrag, liveDrag, dragAcross, floatingRoom, smallScreens]) {
    if (only && !only.includes(check.name)) continue
    try {
      await check()
      assert.deepEqual(errors, [])
      console.log('Passed ' + check.name)
    } catch (error) {
      failed++
      console.log('FAILED ' + check.name + '\n' + (error.stack ?? error))
      errors.length = 0
      for (const context of browser.contexts()) await context.close()
    }
  }
} finally {
  await browser.close()
  server.close()
}
if (failed) process.exit(1)
