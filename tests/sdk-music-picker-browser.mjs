// The device picker in a real desk, in muted Chrome, with the real catalog.
// Give a folder to keep the pictures: node tests/sdk-music-picker-browser.mjs [folder]
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { mixerPage } from '../build/host.mjs'
import { deskAlias } from './midi/desk-alias.mjs'
import { litStyles } from '../build/styles.mjs'
import { launchChrome } from './launch-chrome.mjs'

const folder = process.argv[2]
if (folder) mkdirSync(folder, { recursive: true })
const { outputFiles } = await build({
  stdin: {
    contents: `import './main'
      import { programSource } from '@waterfallmusic/sdk/programs'
      import { addableDevices, addDevice, catalog, trackDevices } from '@waterfallmusic/sdk/track-devices'
      Object.assign(window, { programSource, addableDevices, addDevice, catalog, trackDevices })`,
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
const reed = { key: 'chain:driftbank', name: 'Reed current', id: 'factory:Reed current' }

async function open(width, height, touch = false, more = {}) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, serviceWorkers: 'block', ...more,
  })
  const tab = await context.newPage()
  tab.setDefaultTimeout(12000)
  tab.on('pageerror', error => errors.push(error.stack))
  await tab.goto(url)
  await tab.waitForFunction(() => window.waterfallMusic)
  await tab.evaluate(() => {
    const { project, sequence, desktop } = window.waterfallMusic
    for (let i = 0; i < 3; i++) { project.addMidiTrack(); project.addAudioTrack() }
    sequence.renameChannel(1, 'Bass')
    sequence.selectChannel(1)
    const all = root => [...root.querySelectorAll('*')].flatMap(el => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])])
    window.find = selector => all(document).filter(el => el.matches(selector))
    return desktop.open('midi')
  })
  const chain = tab.locator('midi-channel-mixer music-track-chain')
  const opener = chain.getByRole('button', { name: 'Add device', exact: true })
  const picker = chain.getByRole('dialog', { name: 'Add a device to CH 01 · Bass' })
  const search = picker.getByRole('combobox', { name: 'Search devices' })
  await opener.waitFor()
  const settle = (ms = 250) => tab.waitForTimeout(ms)
  return {
    tab, chain, opener, picker, search, settle,
    preset: name => picker.locator('program-bar').getByRole('button', { name }),
    item: name => picker.getByRole('treeitem', { name, exact: true }),
    add: picker.locator('.case > footer > button.add'),
    notes: () => tab.evaluate(() => { for (const step of [1, 5, 9, 13]) window.waterfallMusic.sequence.setStep(1, step, { note: 48, velocity: 100 }) }),
    show: async (text) => {
      if (!(await picker.isVisible())) await opener.click()
      if (text !== undefined) await search.fill(text)
      await settle(450)
    },
    shot: async name => {
      // Nothing may stick out of the window, at any size.
      const out = await tab.evaluate(() => {
        const [view] = window.find('music-device-browser')
        if (!view) return []
        const box = view.getBoundingClientRect()
        // The row of tags scrolls on a phone. Everything else is held to the window.
        const all = root => [...root.querySelectorAll('*')].flatMap(el => [el, ...(el.shadowRoot && !el.matches('tag-chips, app-preview') ? all(el.shadowRoot) : [])])
        return all(view.shadowRoot).filter(el => {
          const { width, left, right } = el.getBoundingClientRect()
          return width && (right > box.right + 1 || left < box.left - 1)
        }).map(el => el.className || el.localName)
      })
      assert.deepEqual(out, [], name)
      // Keep both the keyboard and the transport clear at every size.
      const { width, height } = tab.viewportSize()
      const [bottom, bar] = await tab.evaluate(() => ['dialog[open]', 'music-dock'].map(name => window.find(name)[0]?.getBoundingClientRect())
        .map((box, i) => i ? box.top : box?.bottom))
      const gap = width <= 640 || height <= 480 ? 5 : 11
      if (bottom) assert.ok(bottom <= bar - gap, `${name}: the picker ends at ${bottom} and the bar starts at ${bar}`)
      if (folder) await tab.screenshot({ path: resolve(folder, `icons-${name}-${tab.viewportSize().width}.png`) })
    },
  }
}

/** Drift Bank plays as soon as it is added, and a preset of it waits for notes.
 * Icons say so. The preset is the same one in the chain. */
async function presets() {
  const { tab, chain, picker, preset, add, show, shot, item, search, settle } = await open(1440, 960)
  // Nothing is written on the card about it. The names are tooltips.
  const icons = () => picker.locator('article music-device-facts li').evaluateAll(all => all.map(li => {
    const { width, height } = li.querySelector('span').getBoundingClientRect()
    return width * height > 1 ? 'written out: ' + li.title : li.title
  }))
  await show()
  await shot('open')
  await item('Grains and samples').click()
  await item('Cirrus Bay').click()
  await settle(450)
  assert.equal(await item('Cirrus Bay').locator('.count').count(), 0, 'only folders say how much is in them')
  await shot('folder')
  // The track starts empty. Both PX and Piano Roll can write notes here.
  const expected = await tab.evaluate(() => window.addableDevices('track').map(d => d.key))
  const offered = await picker.locator('music-device-browser').evaluate(el => el.entries.map(d => d.key))
  assert.deepEqual(offered, expected)
  assert.equal(await picker.locator('[role=status]').innerText(), expected.length + ' devices')
  assert.ok(await picker.locator('tag-chips button[value=drums]').isVisible(), 'tags of the real catalog')
  await show('drift bank')
  assert.deepEqual(await icons(), ['Plays by itself', 'Makes sound'])
  assert.equal(await item('Drift Bank').locator('.row').getAttribute('title'), null, 'it is not grey')
  assert.equal(await picker.locator('program-bar h4').textContent(), 'Presets')
  assert.equal(await picker.locator('program-bar').getByRole('button').count(), 6)
  await shot('driftbank')
  assert.equal(await preset(/Reed current/).innerText(), 'Reed current')
  assert.equal(await preset(/Reed current/).getByRole('img', { name: 'Needs notes' }).count(), 1)
  await preset(/Reed current/).click()
  await tab.waitForTimeout(300)
  assert.deepEqual(await icons(), ['Needs notes', 'Makes sound'])
  assert.equal(await item('Drift Bank').locator('.row').getAttribute('title'), 'Needs notes')
  assert.equal((await add.innerText()).replace(/\s+/g, ' '), 'Add Drift Bank to CH 01 · Bass with Reed current')
  await shot('driftbank-reed')
  await add.click()
  await picker.waitFor({ state: 'hidden' })
  assert.ok(await tab.evaluate(() => document.activeElement !== document.body), 'the keyboard is still in the desk')
  const source = () => tab.evaluate(key => {
    const device = window.trackDevices(window.waterfallMusic.project, 1).find(({ entry }) => entry.key === key)
    return window.programSource(device).current()
  }, reed.key)
  assert.deepEqual(await source(), { id: reed.id, edited: false }, 'one preset source')
  const row = chain.locator('rack-device[data-device="driftbank"]')
  assert.equal(await row.evaluate(el => el.program.name), reed.name)
  await shot('chain-open')
  await row.evaluate(el => el.dispatchEvent(new CustomEvent('fold-device', { detail: true })))
  await tab.waitForTimeout(200)
  assert.ok(await row.evaluate(el => el.folded))
  const named = await row.getByText(reed.name, { exact: true }).evaluateAll(all => all.some(el => el.getClientRects().length))
  assert.ok(named, 'the folded row names it too')
  await shot('chain-folded')
  await row.evaluate(el => el.dispatchEvent(new CustomEvent('step-program', { detail: 1 })))
  assert.notEqual((await source()).id, reed.id)
  // Another song has the same device with other settings, and no memory of these.
  await tab.evaluate(async key => {
    const { documents, project } = window.waterfallMusic
    const device = () => window.trackDevices(project, 1).find(({ entry }) => entry.key === key)
    window.programSource(device()).load('factory:Default')
    const song = documents.save()
    window.programSource(device()).load('factory:Reed current')
    documents.load(song)
  }, reed.key)
  assert.deepEqual(await source(), { id: 'factory:Default', edited: false })
  // The same instrument remains available through both saved programs and model search.
  await tab.evaluate(key => {
    const device = window.trackDevices(window.waterfallMusic.project, 1).find(({ entry }) => entry.key === key)
    window.programSource(device).save('Night bus')
  }, reed.key)
  await show('night bus')
  assert.equal(await item('Drift Bank').count(), 1)
  assert.equal(await picker.getByRole('group', { name: 'User presets' }).count(), 1)
  await show('drift bank')
  assert.equal(await item('Drift Bank').count(), 1)
  await shot('on-this-track')
  await preset(/Reed current/).click()
  await add.click()
  await picker.waitFor({ state: 'hidden' })
  const pair = await tab.evaluate(key => window.trackDevices(window.waterfallMusic.project, 1)
    .filter(d => d.entry.key === key).map(d => [d.uid, window.programSource(d).current().id]), reed.key)
  assert.equal(pair.length, 2)
  assert.notEqual(pair[0][0], pair[1][0])
  assert.equal(pair[1][1], reed.id)
  assert.notEqual(pair[0][1], reed.id)
  await show('drift bank')
  await search.press('Escape')
  await picker.waitFor({ state: 'hidden' })
  assert.equal(await tab.locator('midi-channel-mixer').count(), 1, 'Escape closes the picker only')
}

/** What is greyed follows the track while the picker is open. */
async function greyed() {
  const { tab, picker, show, shot, notes, item, search, settle } = await open(1440, 960)
  const unfold = async () => {
    await search.fill('')
    await tab.evaluate(() => {
      const [view] = window.find('music-device-browser')
      view.expanded = new Set(['instrument', 'effect', ...view.nodes.flatMap(({ children = [] }) => children.map(({ id }) => id)).filter(id => /^(instrument|effect)/.test(id))])
    })
    await settle()
  }
  // The tree draws long branches while they scroll, so read what it was given.
  const dim = name => tab.evaluate(name => {
    const all = nodes => nodes.flatMap(node => node.children ? all(node.children) : [node])
    const row = all(window.find('music-device-browser')[0].nodes).find(({ label }) => label === name)
    return row ? row.dim : 'absent'
  }, name)
  await show()
  await unfold()
  assert.deepEqual([await dim('Talus'), await dim('Pedal'), await dim('Drift Bank'), await dim('Phase Well')], ['soft', 'soft', undefined, undefined])
  assert.deepEqual([await dim('Glue compressor'), await dim('Belfry')], ['soft', 'soft'])
  await shot('track-empty')
  await notes()
  await unfold()
  assert.deepEqual([await dim('Talus'), await dim('Pedal')], [undefined, 'soft'])
  await shot('track-px')
  await tab.evaluate(() => window.waterfallMusic.sequence.editChain(1, { add: 'glassfin' }))
  await settle()
  assert.ok(await picker.isVisible(), 'the picker stays open when a device arrives')
  assert.deepEqual([await dim('Glassfin'), await dim('Pedal')], [undefined, undefined])
  await item('Drift Bank').scrollIntoViewIfNeeded()
  await settle()
  await shot('track-instrument')
  assert.equal(await dim('Orbit Loom'), undefined)
  await tab.evaluate(() => window.waterfallMusic.sequence.editChain(1, { add: 'orbitloom' }))
  await settle()
  assert.equal(await dim('Orbit Loom'), undefined, 'the picker offers a second generator')
  await tab.evaluate(() => window.waterfallMusic.sequence.editChain(1, { remove: 'orbitloom' }))
  await settle()
  assert.equal(await dim('Orbit Loom'), undefined, 'removing the first generator keeps it available')
}

/** Every device has a picture, and drawing it leaves the song alone. */
async function pictures() {
  const { tab, show, shot, picker, notes, item, add } = await open(1440, 960)
  await notes()
  // A song has one Agate. The row names the track that has it, and nothing explains it.
  await tab.evaluate(() => {
    const { project, sequence } = window.waterfallMusic
    sequence.renameChannel(2, 'Rings')
    window.addDevice(project, 2, 'studio:agate')
    sequence.selectChannel(1)
  })
  await show('agate')
  assert.equal(await item('Agate').locator('.row small:not(.count)').innerText(), 'CH 02 · Rings')
  assert.equal((await add.innerText()).trim(), 'Move Agate to CH 01 · Bass')
  const written = await picker.locator('article p').evaluateAll(all => all.map(el => el.className))
  assert.deepEqual(written, ['', 'words', 'lore'], 'one line about it, its tags and its story')
  await shot('elsewhere')
  const before = await tab.evaluate(() => window.waterfallMusic.documents.save())
  for (const [name, text] of [['overtone', 'overtone mill'], ['pulseforge', 'pulse forge'], ['effect', 'pedal'], ['pattern', 'orbit loom'],
    ['drumwelt', 'drumwelt'], ['waterfall-effect', 're-201'], ['compressor', '1176'], ['circuit', 'albion ex'], ['avenue', 'avenue'], ['modulator', 'cascade'], ['studio', 'belfry'],
    ['search-tag', 'reverb'], ['search-preset', 'coal'], ['typo', 'pulze'], ['none', 'zzqq']]) {
    await show(text)
    await shot(name)
  }
  const report = await tab.evaluate(async () => {
    const [view] = window.find('music-device-browser')
    const blank = []
    const times = []
    view.look = { query: '', tags: new Set(), place: 'all' }
    await view.updateComplete
    for (const { key } of view.entries) {
      const start = performance.now()
      view.active = key
      await view.updateComplete
      view.draw(key)
      await view.updateComplete
      times.push(performance.now() - start)
      await new Promise(done => requestAnimationFrame(done))
      const card = view.shadowRoot.querySelector('music-device-card')
      await card.updateComplete
      const face = card.shadowRoot.querySelector('app-preview')?.shadowRoot.querySelector('.device')
      if (!face?.firstElementChild || face.offsetHeight < 40) blank.push(key)
    }
    times.sort((a, b) => a - b)
    // A preset of a Studio sound is in its picture as well.
    const look = async (key, program) => {
      view.active = key
      await view.updateComplete
      view.program = program
      view.draw(key)
      await view.updateComplete
      const card = view.shadowRoot.querySelector('music-device-card')
      await card.updateComplete
      const panel = card.shadowRoot.querySelector('app-preview').shadowRoot.querySelector('instrument-view')
      return JSON.stringify(panel.base)
    }
    const bells = view.programs('studio:bells')
    const levels = new Set([await look('studio:bells', bells[0].id), await look('studio:bells', bells.at(-1).id)])
    return { blank, drawn: times.length, bells: levels.size, middle: times[times.length >> 1], worst: times.at(-1) }
  })
  assert.deepEqual(report.blank, [])
  assert.ok(report.drawn > 180, report.drawn + ' devices')
  assert.equal(report.bells, 2, 'two presets, two pictures')
  console.log(`One device: ${report.middle.toFixed(0)} ms, the slowest ${report.worst.toFixed(0)} ms`)
  assert.equal(await tab.evaluate(() => window.waterfallMusic.documents.save()), before, 'the song is the same')
  assert.ok(await picker.isVisible())
  for (const [width, height] of [[1440, 900], [1024, 600]]) {
    await tab.setViewportSize({ width, height })
    await show('agate')
    await shot('size-' + height)
  }
}

/** The first device of an empty track, from here or from somewhere else. */
async function emptyTrack() {
  const { tab, chain, opener, shot, settle } = await open(1440, 960)
  await tab.evaluate(() => {
    const { sequence } = window.waterfallMusic
    sequence.selectChannel(2)
    sequence.renameChannel(2, 'Keys')
    // Its steps play on the next track, so not even they are left here.
    sequence.setTrack(2, { channel: 3 })
  })
  await chain.locator('.empty').waitFor()
  const [key, falls] = [await opener.boundingBox(), await chain.locator('.empty').boundingBox()]
  assert.ok(Math.abs(key.x + key.width / 2 - falls.x - falls.width / 2) < 2, 'the key is in the middle of the falls')
  assert.ok(Math.abs(key.y + key.height / 2 - falls.y - falls.height / 2) < 2)
  await shot('empty-track')
  await opener.click()
  const picker = chain.getByRole('dialog', { name: 'Add a device to CH 02 · Keys' })
  await picker.waitFor()
  const options = () => picker.locator('music-device-browser').evaluate(el => el.entries.map(({ key }) => key))
  assert.ok(!(await options()).some(key => key === 'px' || key === 'roll' || key.startsWith('generator:')))
  assert.ok((await options()).includes('chain:glassfin'))
  const search = picker.getByRole('combobox', { name: 'Search devices' })
  await search.fill('glass')
  await settle(450)
  await tab.evaluate(() => window.waterfallMusic.sequence.editChain(2, { add: 'glassfin' }))
  await chain.locator('.empty').waitFor({ state: 'detached' })
  await settle()
  assert.ok(await picker.isVisible(), 'the picker stays open')
  assert.equal(await search.inputValue(), 'glass')
  assert.equal(await tab.evaluate(() => window.trackDevices(window.waterfallMusic.project, 2)
    .filter(({ entry }) => entry.key === 'chain:glassfin').length), 1)
  assert.ok((await options()).includes('chain:glassfin'), 'the chain accepts another copy')
  await shot('first-device-arrived')
  // Only one Agate belongs to the song. Its row disappears when added here.
  await search.fill('agate')
  await settle(450)
  assert.ok((await options()).includes('studio:agate'))
  await tab.evaluate(() => window.addDevice(window.waterfallMusic.project, 2, 'studio:agate'))
  await settle()
  assert.equal(await search.inputValue(), 'agate')
  assert.ok(!(await options()).includes('studio:agate'))
  await tab.keyboard.press('Escape')
  await picker.waitFor({ state: 'hidden' })
  assert.equal(await opener.evaluate(el => el.getRootNode().activeElement === el), true)
  await shot('first-device')
}

/** By keyboard alone, and nothing typed here plays or stops the song. */
async function keyboard() {
  const { tab, picker, show, search, opener, item, settle } = await open(1440, 960)
  await opener.focus()
  await tab.keyboard.press('Enter')
  await picker.waitFor()
  await settle()
  await tab.keyboard.type('pulse forge ')
  await settle()
  assert.equal(await tab.evaluate(() => window.waterfallMusic.transport.playing), false, 'space stays in the picker')
  const focused = () => tab.evaluate(() => { let el = document.activeElement; while (el.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el.value || el.dataset.id || el.className || el.localName })
  const seen = []
  for (let i = 0; i < 9; i++) { await tab.keyboard.press('Tab'); seen.push(await focused()) }
  assert.ok(seen.includes('chain:pulseforge') && seen.some(id => id.startsWith('factory:')) && seen.includes('add'), seen.join(' | '))
  // Into the tree, down a row, and the details follow.
  await show('')
  await tab.evaluate(() => window.find('tree-view[id=devices]')[0].focus())
  const first = await focused()
  await tab.keyboard.press('ArrowDown')
  await settle()
  const next = await focused()
  assert.notEqual(next, first)
  assert.equal(await picker.locator('article h3').first().innerText(), await tab.evaluate(id => window.catalog().find(({ key }) => key === id).title, next))
  await tab.keyboard.press('Enter')
  await picker.waitFor({ state: 'hidden' })
  assert.ok(await tab.evaluate(key => window.trackDevices(window.waterfallMusic.project, 1).some(({ entry }) => entry.key === key), next))
  assert.equal(await focused().then(name => typeof name), 'string')
  assert.equal(await item('Pulse Forge').count(), 0)
  await search.waitFor({ state: 'detached' })
}

/** One step at a time on a phone, with keys that a finger can hit. */
async function phones() {
  for (const [width, height] of [[360, 780], [320, 640], [780, 360]]) {
    const { tab, picker, show, shot, item, add, preset, settle } = await open(width, height, true)
    await show()
    await shot('phone-open')
    await show('drift bank')
    await item('Drift Bank').tap()
    await settle()
    if (width < 600) assert.equal(await picker.locator('.library').isVisible(), false)
    await shot('phone-driftbank')
    await preset(/Suspended rain/).scrollIntoViewIfNeeded()
    await preset(/Suspended rain/).tap()
    await settle()
    const small = await tab.evaluate(() => {
      const [view] = window.find('music-device-browser')
      return [...view.shadowRoot.querySelectorAll('button')].filter(el => el.getClientRects().length && el.getBoundingClientRect().height < 32).map(el => el.className || el.textContent)
    })
    assert.deepEqual(small, [])
    await shot('phone-preset')
    if (width < 600) {
      await picker.getByRole('button', { name: 'Devices', exact: true }).tap()
      await picker.locator('.library').waitFor()
      await item('Drift Bank').tap()
    }
    await add.tap()
    await picker.waitFor({ state: 'hidden' })
    await tab.context().close()
  }
}

/** Without colours the marks and the reasons are still there. */
async function highContrast() {
  const { show, shot } = await open(1440, 960, false, { forcedColors: 'active' })
  await show('drift bank')
  await shot('forced-colors')
}

async function equalizers() {
  for (const [width, height] of [[1440, 960], [360, 780]]) {
    const { tab, picker, show, shot, add, item } = await open(width, height, width < 600)
    const circuits = picker.locator('.eq-options select')
    await show('Tracking Four')
    if (width < 600) await item('EQ+').tap()
    await circuits.waitFor()
    assert.equal(await circuits.inputValue(), 'strip:EQ+:console')
    if (width < 600) await picker.getByRole('button', { name: 'Devices', exact: true }).tap()
    await show('EQ')
    await item('Equalizer').waitFor()
    await item('EQ+').waitFor()
    assert.equal(await picker.locator('footer .count').textContent(), '2 devices')
    await shot('eq')
    if (width < 600) await item('Equalizer').tap()
    await picker.getByRole('heading', { name: 'Equalizer', exact: true }).waitFor()
    assert.equal(await circuits.count(), 0)
    await shot('eq-eight-band')
    if (width < 600) await picker.getByRole('button', { name: 'Devices', exact: true }).tap()
    await item('EQ+').click()
    await circuits.waitFor()
    assert.equal(await circuits.locator('option').count(), 15)
    await shot('eq-plus')
    await circuits.selectOption('strip:EQ+:console')
    await picker.getByRole('heading', { name: 'EQ+ · Tracking Four' }).waitFor()
    await shot('eq-tracking')
    await circuits.selectOption('strip:EQ+:programEx')
    await picker.getByRole('heading', { name: 'EQ+ · Spillway EX' }).waitFor()
    const example = picker.getByRole('button', { name: 'Load example', exact: true })
    await example.waitFor()
    await shot('eq-spillway')
    await example.click()
    await picker.getByRole('button', { name: 'Use model defaults' }).waitFor()
    await shot('eq-example')
    await add.click()
    const patch = await tab.evaluate(() => {
      const { project } = window.waterfallMusic
      return window.trackDevices(project, 1).find(d => d.entry.key === 'strip:EQ+')?.settings.read()
    })
    assert.equal(patch.model, 'programEx')
    assert.equal(patch.lift, 7)
    assert.equal(patch.dip, 5)
    await tab.locator('vintage-panel:visible').first().waitFor()
    await tab.waitForTimeout(400)
    await shot('eq-track')
    await tab.context().close()
  }
}

const only = process.env.CHECKS?.split(',')
let failed = 0
try {
  for (const check of [equalizers, presets, greyed, emptyTrack, pictures, keyboard, phones, highContrast]) {
    if (only && !only.includes(check.name)) continue
    try {
      await check()
      assert.deepEqual(errors, [])
      console.log('Passed ' + check.name)
    } catch (error) {
      failed++
      console.log('FAILED ' + check.name + '\n' + (error.stack ?? error))
      errors.length = 0
    }
    for (const context of browser.contexts()) await context.close()
  }
} finally {
  await browser.close()
  server.close()
}
if (failed) process.exit(1)
