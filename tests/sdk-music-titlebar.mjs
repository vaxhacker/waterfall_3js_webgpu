// The windowed titlebar with real devices, in a real browser. Give a folder to keep the pictures:
// node tests/sdk-music-titlebar.mjs [folder]
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { litStyles } from '../build/styles.mjs'
import { launchChrome } from './launch-chrome.mjs'

const folder = process.argv[2]
if (folder) mkdirSync(folder, { recursive: true })
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
// The page is outside the Music package, so it needs the package's names as well.
const music = Object.entries(manifest('packages/waterfall-core/music').exports).map(([id, file]) => ['@waterfallmusic/sdk' + id.slice(1), resolve('packages/waterfall-core/music', file)])
const { outputFiles } = await build({
  entryPoints: ['tests/fixtures/music-titlebar.ts'],
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]).concat(music)),
  plugins: [litStyles], bundle: true, write: false, format: 'iife', target: 'es2022', logLevel: 'error', outdir: 'out',
  loader: { '.webp': 'dataurl', '.svg': 'text' },
})
const script = outputFiles.find(file => file.path.endsWith('.js')).contents
const page = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Titlebar</title><body><script src="main.js"></script></body></html>'
const server = createServer((request, response) => {
  const js = request.url === '/main.js'
  response.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html' })
  response.end(js ? script : page)
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] })
const errors = []

async function open(context) {
  const tab = await context.newPage()
  tab.setDefaultTimeout(15000)
  tab.on('pageerror', error => errors.push(error.message))
  tab.on('console', message => message.type() === 'error' && !/favicon/.test(message.location().url) && errors.push(message.text()))
  await tab.goto(url)
  await tab.locator('rack-device').first().waitFor()
  return tab
}
const bar = (tab, name) => tab.getByRole('region', { name, exact: true })
const button = (row, name) => row.getByRole('button', { name, exact: true })
const settle = tab => tab.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
async function label(row) {
  await settle(row.page())
  return row.locator('program-bar [part=trigger]').evaluate(el => el.innerText.replace(/\s+/g, ' ').trim())
}
const titles = tab => tab.evaluate(() => window.desk.devices.map(d => d.entry.title))
const offset = tab => tab.evaluate(() => window.desk.devices[0].settings.read().offsetMs)
const picture = (tab, name) => folder && tab.screenshot({ path: resolve(folder, name + '.png') })

// Every control in every bar, through its shadow roots, with the box a finger can hit.
const boxes = tab => tab.evaluate(() => {
  const all = root => [...root.querySelectorAll('*')].flatMap(el => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])])
  const rect = el => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom } }
  return [...window.desk.shadowRoot.querySelectorAll('rack-device')].map(row => {
    const header = row.shadowRoot.querySelector('header')
    const controls = [header, ...all(header)].filter(el => el.matches('button, [role=slider], input') && el.checkVisibility() && el.getBoundingClientRect().width)
    const title = row.shadowRoot.querySelector('h3')
    return {
      name: row.heading, header: rect(header), title: rect(title), clipped: title.scrollWidth > title.clientWidth + 1,
      controls: controls.map(el => ({ name: el.getAttribute('aria-label') ?? el.textContent.trim(), ...rect(el) })),
    }
  })
})
async function fits(tab, note, least) {
  await settle(tab)
  for (const { name, header, title, clipped, controls } of await boxes(tab)) {
    const where = `${name} at ${note}`
    assert.equal(clipped, false, where + ' clips its title')
    assert.ok(title.right - title.left >= 40, where + ' has no room for its title')
    assert.ok(controls.length >= 8, where + ' lost a control: ' + controls.map(c => c.name))
    const parts = [...controls, { name: 'title', ...title }]
    for (const [i, a] of parts.entries()) {
      const at = `${where}, ${a.name}`
      assert.ok(a.left >= header.left - 0.5 && a.right <= header.right + 0.5 && a.top >= header.top - 0.5 && a.bottom <= header.bottom + 0.5, at + ' leaves the bar')
      if (a.name !== 'title') assert.ok(a.right - a.left >= least - 0.5 && a.bottom - a.top >= least - 0.5, `${at} is ${a.right - a.left} × ${a.bottom - a.top}`)
      for (const b of parts.slice(i + 1))
        assert.ok(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, `${at} covers ${b.name}`)
    }
  }
}

try {
  for (const touch of [false, true]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', serviceWorkers: 'block' })
    const tab = await open(context)
    // The longest names on a phone, with everything a bar can hold.
    await tab.evaluate(async () => {
      const { desk } = window
      desk.programs.view(desk.devices[0])
      desk.devices[0].settings.write({ offsetMs: 9 })
      desk.addEffect('AUDIOWARMER')
      await desk.programs.view(desk.devices[3]).act('save', { askProgram: async () => 'Midnight carousel in the rain' })
      desk.devices[3].settings.write({ audioWarmMix: 40 })
      await desk.updateComplete
    })
    await settle(tab)
    assert.equal(await label(bar(tab, 'AUDIOWARMER')), 'Midnight carousel in the rain edited')
    for (const width of [320, 360, 390, 430, 520, 639, 660, 768, 1024, 1440]) {
      await tab.setViewportSize({ width, height: width < 700 ? 780 : 960 })
      await fits(tab, `${width} px${touch ? ', touch' : ''}`, touch ? 32 : 24)
      if ([320, 360, 1440].includes(width) || (width === 768 && !touch)) await picture(tab, `${width}${touch ? '-touch' : ''}`)
      if (width !== 320) continue
      const broken = await tab.evaluate(async () => {
        const [row] = window.desk.shadowRoot.querySelectorAll('rack-device')
        const title = row.shadowRoot.querySelector('h3'), { heading } = row, words = new Set()
        title.style.overflowWrap = 'normal'
        for (const name of window.desk.titles) {
          row.heading = name
          await row.updateComplete
          if (title.scrollWidth > title.clientWidth) words.add(`${name} (${title.scrollWidth} in ${title.clientWidth} px)`)
        }
        title.style.overflowWrap = ''
        row.heading = heading
        await row.updateComplete
        return [...words]
      })
      assert.deepEqual(broken, [], 'a word breaks at 320 px' + (touch ? ', touch' : ''))
      await tab.evaluate(() => window.desk.shadowRoot.querySelector('rack-device:last-of-type').scrollIntoView())
      await picture(tab, '320-long' + (touch ? '-touch' : ''))
      await tab.evaluate(() => scrollTo(0, 0))
    }
    await context.close()
  }

  const context = await browser.newContext({ viewport: { width: 1000, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  const tab = await open(context), other = await open(context)
  const timing = bar(tab, 'Timing')
  assert.deepEqual(await titles(tab), ['Timing', 'Orbit Loom', 'Cirrus Bay'])
  assert.equal(await label(timing), 'Default')
  const factory = await tab.evaluate(() => window.desk.shadowRoot.querySelector('rack-device').programs.map(({ name }) => name))

  // Save from the bar. Letters and a space belong to the name. No factory preset has 13 ms.
  await tab.evaluate(() => window.desk.devices[0].settings.write({ offsetMs: 13 }))
  await settle(tab)
  assert.equal(await label(timing), 'Default edited')
  const choose = async (row, item) => {
    await button(row, `Preset of ${await row.getAttribute('aria-label')} menu`).click()
    await row.getByRole('menuitem', { name: item, exact: true }).click()
  }
  await choose(timing, 'Save preset as…')
  await tab.keyboard.type('default')
  assert.equal(await button(timing, 'Save').isDisabled(), true)
  await tab.keyboard.press('Control+A')
  await tab.keyboard.type('Late 12 s')
  await picture(tab, 'naming')
  await tab.keyboard.press('Enter')
  await settle(tab)
  assert.equal(await label(timing), 'Late 12 s')

  // The other tab has it at once, without a reload, and keeps its own settings.
  const list = async row => {
    await row.locator('program-bar').getByRole('combobox').click()
    const rows = await row.locator('[role=option]').allInnerTexts()
    await row.page().keyboard.press('Escape')
    return rows
  }
  await other.waitForFunction(n => window.desk.shadowRoot.querySelector('rack-device').programs.length === n, factory.length + 1)
  assert.deepEqual(await list(bar(other, 'Timing')), [...factory, 'Late 12 s'])
  assert.equal(await offset(other), 0)
  // Back from the first one is the last one.
  await button(bar(other, 'Timing'), 'Previous preset of Timing').click()
  assert.equal(await offset(other), 13)
  await choose(bar(other, 'Timing'), 'Rename “Late 12 s”…')
  await other.keyboard.type('Later')
  await other.keyboard.press('Enter')
  await tab.waitForFunction(() => window.desk.shadowRoot.querySelector('rack-device').programs.at(-1).name === 'Later')
  assert.equal(await label(timing), 'Later')
  await choose(bar(other, 'Timing'), 'Delete “Later”')
  await tab.waitForFunction(n => window.desk.shadowRoot.querySelector('rack-device').programs.length === n, factory.length)
  assert.equal(await label(timing), 'Custom')
  assert.equal(await offset(tab), 13)

  // < and > go around the whole Factory bank. The name opens all of it.
  const orbit = bar(tab, 'Orbit Loom')
  const bank = await list(orbit)
  assert.equal(bank[0], 'Default')
  const seen = []
  for (const _ of bank) {
    await button(orbit, 'Next preset of Orbit Loom').click()
    seen.push(await label(orbit))
  }
  assert.deepEqual(seen, [...bank.slice(1), bank[0]])
  await button(orbit, 'Previous preset of Orbit Loom').click()
  assert.equal(await label(orbit), bank.at(-1))
  await orbit.locator('program-bar').getByRole('combobox').click()
  await picture(tab, 'list')
  await orbit.locator('program-bar').getByRole('option', { name: bank[1], exact: true }).click()
  assert.equal(await label(orbit), bank[1])
  // Two quick presses are two steps.
  await button(orbit, 'Next preset of Orbit Loom').dblclick()
  assert.equal(await label(orbit), bank[3 % bank.length])

  // Bypass, fold, move and break out leave the other devices alone.
  await button(timing, 'Timing power').click()
  assert.equal(await button(timing, 'Timing power').getAttribute('aria-pressed'), 'false')
  assert.deepEqual(await tab.evaluate(() => window.desk.devices.map(d => d.bypassed)), [true, false, false])
  await button(timing, 'Open Timing in its own window').click()
  await button(timing, 'Show the Timing window').waitFor()
  await button(orbit, 'Fold Orbit Loom').click()
  assert.equal(await orbit.locator('[data-face]').isVisible(), false)
  await picture(tab, 'states')
  await orbit.locator('header.bar h3').dblclick()
  assert.equal(await orbit.locator('[data-face]').isVisible(), true)
  await orbit.locator('program-bar .display').dblclick()
  await tab.keyboard.press('Escape')
  assert.equal(await button(orbit, 'Fold Orbit Loom').count(), 1, 'a double-click on the presets folds the device')
  const grip = timing.getByRole('slider', { name: 'Position of Timing' })
  await grip.press('ArrowDown')
  assert.deepEqual(await titles(tab), ['Orbit Loom', 'Timing', 'Cirrus Bay'])
  // The moved device takes the focus back in the next frame.
  await settle(tab)
  assert.equal(await tab.evaluate(() => window.desk.shadowRoot.activeElement?.heading), 'Timing')
  await tab.evaluate(() => { for (const d of window.desk.devices) window.desk.mark(window.desk.folded, d.uid, true) })
  await settle(tab)
  const dragTo = async name => {
    const from = await grip.boundingBox(), to = await bar(tab, name).boundingBox()
    await tab.mouse.move(from.x + 5, from.y + 5)
    await tab.mouse.down()
    await tab.mouse.move(to.x + 40, to.y + 8, { steps: 6 })
    await tab.mouse.up()
    await settle(tab)
    return to
  }
  // Timing changes notes, so it stays ahead of the instrument that plays them.
  const to = await dragTo('Cirrus Bay')
  assert.deepEqual(await titles(tab), ['Orbit Loom', 'Timing', 'Cirrus Bay'])
  await dragTo('Orbit Loom')
  assert.deepEqual(await titles(tab), ['Timing', 'Orbit Loom', 'Cirrus Bay'])
  // Pressing on the presets must not pick the device up.
  const name = await orbit.locator('program-bar .display').boundingBox()
  await tab.mouse.move(name.x + 20, name.y + 8)
  await tab.mouse.down()
  await tab.mouse.move(to.x + 40, to.y + 60, { steps: 6 })
  await tab.mouse.up()
  await tab.keyboard.press('Escape')
  assert.deepEqual(await titles(tab), ['Timing', 'Orbit Loom', 'Cirrus Bay'])

  // The next × slides under the pointer. A double-click still removes one device.
  await button(orbit, 'Remove Orbit Loom').dblclick()
  await settle(tab)
  assert.deepEqual(await titles(tab), ['Timing', 'Cirrus Bay'])

  // Everything in a bar is reached with Tab alone.
  await bar(tab, 'Cirrus Bay').getByRole('slider', { name: 'Position of Cirrus Bay' }).focus()
  const reached = []
  for (let i = 0; i < 9; i++) {
    reached.push(await tab.evaluate(() => {
      let at = document.activeElement
      while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement
      return at.getAttribute('aria-label')
    }))
    await tab.keyboard.press('Tab')
  }
  assert.deepEqual(reached, ['Position of Cirrus Bay', 'Cirrus Bay power', 'Previous preset of Cirrus Bay', 'Preset of Cirrus Bay',
    'Next preset of Cirrus Bay', 'Preset of Cirrus Bay menu', 'Open Cirrus Bay in its own window', 'Expand Cirrus Bay', 'Remove Cirrus Bay'])
  await button(bar(tab, 'Cirrus Bay'), 'Cirrus Bay power').focus()
  await picture(tab, 'focus')
  await tab.emulateMedia({ forcedColors: 'active' })
  await tab.setViewportSize({ width: 360, height: 780 })
  await fits(tab, '360 px, forced colours', 24)
  await picture(tab, 'forced-colours')
  await context.close()
  assert.deepEqual(errors, [])
  console.log('The windowed titlebar works at every size, by mouse, touch size and keyboard, and in two tabs.')
} finally {
  await browser.close()
  server.close()
}
