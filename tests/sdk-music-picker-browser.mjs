// The device picker in a real desk, in muted Chrome, with the real catalog.
// Give a folder to keep the pictures: node tests/sdk-music-picker-browser.mjs [folder]
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { mixerPage } from '../build/host.mjs'
import { policy } from '../build/sdk-check.mjs'
import { litStyles } from '../build/styles.mjs'
import { launchChrome } from './launch-chrome.mjs'

const folder = process.argv[2]
if (folder) mkdirSync(folder, { recursive: true })
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const music = Object.entries(manifest('examples/mixer').exports)
  .map(([id, file]) => ['@waterfallmusic/sdk' + id.slice(1), resolve('examples/mixer', file)])
const { outputFiles } = await build({
  stdin: {
    contents: `import './main'
      import { programSource } from '@waterfallmusic/sdk/programs'
      import { catalog, trackDevices } from '@waterfallmusic/sdk/track-devices'
      Object.assign(window, { programSource, catalog, trackDevices })`,
    resolveDir: resolve('examples/mixer/waterfallmusic'), loader: 'ts',
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]).concat(music)),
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
const rain = { key: 'chain:driftbank', name: 'Suspended rain', id: 'factory:Suspended rain' }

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
    add: picker.locator('.add'),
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
      if (folder) await tab.screenshot({ path: resolve(folder, `icons-${name}-${tab.viewportSize().width}.png`) })
    },
  }
}

/** Drift Bank as Shane met it: the picker says why it is silent, and which
 * preset is not. The preset is the same one in the chain. */
async function presets() {
  const { tab, chain, picker, preset, add, show, shot, item, search, settle } = await open(1440, 960)
  const words = () => picker.locator('article music-device-facts li').allInnerTexts()
  await show()
  await tab.waitForFunction(() => window.find('music-device-browser')[0].sizes.size)
  await shot('open')
  await item('Grains and samples').click()
  await item('Cirrus Bay').click()
  await settle(450)
  assert.equal(await item('Cirrus Bay').locator('.count').innerText(), '8')
  await shot('folder')
  assert.equal(await picker.locator('[role=status]').innerText(), await tab.evaluate(() => window.catalog().length + ' devices'))
  assert.ok(await picker.locator('tag-chips button[value=drums]').isVisible(), 'tags of the real catalog')
  await show('drift bank')
  assert.deepEqual(await words(), ['Needs notes', 'Makes sound'])
  assert.equal(await item('Drift Bank').locator('.row').getAttribute('title'), 'Needs notes')
  assert.match(await picker.locator('program-bar h4').innerText(), /Presets · 6/)
  await shot('driftbank')
  await preset(/Suspended rain/).click()
  await tab.waitForTimeout(300)
  assert.deepEqual(await words(), ['Plays by itself', 'Makes sound'])
  assert.equal((await add.innerText()).replace(/\s+/g, ' '), 'Add Drift Bank to CH 01 · Bass with Suspended rain')
  await shot('driftbank-rain')
  await add.click()
  await picker.waitFor({ state: 'hidden' })
  assert.ok(await tab.evaluate(() => document.activeElement !== document.body), 'the keyboard is still in the desk')
  const source = () => tab.evaluate(key => {
    const device = window.trackDevices(window.waterfallMusic.project, 1).find(({ entry }) => entry.key === key)
    return window.programSource(device).current()
  }, rain.key)
  assert.deepEqual(await source(), { id: rain.id, edited: false }, 'one preset source')
  const row = chain.locator('rack-device[data-device="driftbank"]')
  assert.equal(await row.evaluate(el => el.program.name), rain.name)
  await shot('chain-open')
  await row.evaluate(el => el.dispatchEvent(new CustomEvent('fold-device', { detail: true })))
  await tab.waitForTimeout(200)
  assert.ok(await row.evaluate(el => el.folded))
  const named = await row.getByText(rain.name, { exact: true }).evaluateAll(all => all.some(el => el.getClientRects().length))
  assert.ok(named, 'the folded row names it too')
  await shot('chain-folded')
  await row.evaluate(el => el.dispatchEvent(new CustomEvent('step-program', { detail: 1 })))
  assert.notEqual((await source()).id, rain.id)
  // Another song has the same device with other settings, and no memory of these.
  await tab.evaluate(async key => {
    const { documents, project } = window.waterfallMusic
    const device = () => window.trackDevices(project, 1).find(({ entry }) => entry.key === key)
    window.programSource(device()).load('factory:Default')
    const song = documents.save()
    window.programSource(device()).load('factory:Suspended rain')
    documents.load(song)
  }, rain.key)
  assert.deepEqual(await source(), { id: 'factory:Default', edited: false })
  // It is on the track now, and says so. A preset of your own shows up as well.
  await tab.evaluate(key => {
    const device = window.trackDevices(window.waterfallMusic.project, 1).find(({ entry }) => entry.key === key)
    window.programSource(device).save('Night bus')
  }, rain.key)
  await show('night bus')
  assert.equal(await add.isDisabled(), true)
  assert.equal(await add.getAttribute('title'), 'On this track')
  assert.equal(await item('Drift Bank').getAttribute('aria-disabled'), 'true')
  assert.equal(await picker.getByRole('group', { name: 'User presets' }).getByRole('button').count(), 1)
  await shot('on-this-track')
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
    return all(window.find('music-device-browser')[0].nodes).find(({ label }) => label === name).dim
  }, name)
  await show()
  await unfold()
  assert.deepEqual([await dim('Drift Bank'), await dim('Pedal'), await dim('Phase Well')], ['soft', 'soft', undefined])
  await shot('track-empty')
  await notes()
  await unfold()
  assert.deepEqual([await dim('Drift Bank'), await dim('Pedal')], [undefined, 'soft'])
  await shot('track-px')
  await tab.evaluate(() => window.waterfallMusic.sequence.editChain(1, { add: 'glassfin' }))
  // The first device of a chain moves its Add key, and the picker with it.
  await show()
  await unfold()
  assert.deepEqual([await dim('Glassfin'), await dim('Pedal')], ['off', undefined])
  await item('Drift Bank').scrollIntoViewIfNeeded()
  await settle()
  await shot('track-instrument')
  assert.equal(await dim('Orbit Loom'), undefined)
  await tab.evaluate(() => window.waterfallMusic.sequence.editChain(1, { add: 'orbitloom' }))
  await settle()
  assert.equal(await dim('Orbit Loom'), 'off', 'while the picker is open')
}

/** Every device has a picture, and drawing it leaves the song alone. */
async function pictures() {
  const { tab, show, shot, picker, notes } = await open(1440, 960)
  await notes()
  const before = await tab.evaluate(() => window.waterfallMusic.documents.save())
  for (const [name, text] of [['overtone', 'overtone mill'], ['pulseforge', 'pulse forge'], ['effect', 'pedal'], ['pattern', 'orbit loom'], ['search-tag', 'reverb'], ['search-preset', 'coal'], ['typo', 'pulze'], ['none', 'zzqq']]) {
    await show(text)
    await shot(name)
  }
  const report = await tab.evaluate(async () => {
    const [view] = window.find('music-device-browser')
    const blank = []
    const times = []
    view.look = { query: '', tags: new Set(), place: 'all' }
    await view.updateComplete
    for (const { key } of window.catalog()) {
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
    return { blank, middle: times[times.length >> 1], worst: times.at(-1) }
  })
  assert.deepEqual(report.blank, [])
  console.log(`One device: ${report.middle.toFixed(0)} ms, the slowest ${report.worst.toFixed(0)} ms`)
  assert.equal(await tab.evaluate(() => window.waterfallMusic.documents.save()), before, 'the song is the same')
  assert.ok(await picker.isVisible())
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

const only = process.env.CHECKS?.split(',')
let failed = 0
try {
  for (const check of [presets, greyed, pictures, keyboard, phones, highContrast]) {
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
