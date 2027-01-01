// Production Lit elements in muted Chrome, without a GPU or audio device.
// Measure the contents of each window, excluding the desktop title bar.
import './background.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'
import { designerWorker } from '../build/designer-worker.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './packages/waterfall-core/src/ui/mixer'
    import './packages/waterfall-core/src/ui/instrument-view'
    import { loadStudios } from './packages/waterfall-core/src/ui/studio-loader'
    import { instrumentOwner } from './packages/waterfall-core/src/ui/instrument-owner'
    import { instruments } from './packages/waterfall-core/src/ui/instrument-catalog'
    import { defaults, palette } from './packages/waterfall-core/src/sim/settings'
    import { sceneToken } from './packages/waterfall-core/src/ui/loaded-scenes'
    import { updateWindowStyle } from './packages/waterfall-core/src/ui/window-theme'
    window.fixture = { loadStudios, instrumentOwner, sceneToken, instruments, defaults, palette, updateWindowStyle }
  ` },
  plugins: [litStyles], define: await designerWorker(),
  loader: { '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'empty' },
  bundle: true, write: false, target: 'es2022',
})
const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 1250 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('https://cascade.test/', r => r.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Sound apps</title>',
  }))
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.evaluate(() => window.fixture.loadStudios())
  const rows = await page.evaluate(async () => {
    const { instruments, instrumentOwner, defaults, updateWindowStyle, palette } = window.fixture
    const rows = []
    const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    for (const [app, spec] of Object.entries(instruments)) {
      if (spec.group !== 'Sound') continue
      const ui = document.createElement('instrument-view')
      const writes = [], jumps = []
      let face
      Object.assign(ui, {
        app, settings: { ...defaults }, base: { ...defaults }, pins: [], standalone: true,
        playing: false, audible: false, owner: instrumentOwner(app, {}),
      })
      ui.addEventListener('tune', e => writes.push(e.detail))
      ui.addEventListener('open-mixer', e => jumps.push(e.detail))
      ui.style.cssText = 'display:block;height:680px;overflow:auto'
      updateWindowStyle(ui.style, { ...defaults, ...palette('Lagoon') })
      document.body.append(ui)
      for (const width of [900, 390, 320]) {
        ui.style.width = `${width}px`
        ui.scrollTop = 0
        await paint()
        const root = ui.shadowRoot
        const jump = root.querySelector('.channel-jump')
        const channel = root.querySelector('.channel-heading')
        const chain = root.querySelector('.app-chain')
        face = (root.querySelector('.console-face')?.firstElementChild ?? jump?.nextElementSibling ?? root.firstElementChild)?.localName
        if (!face || !customElements.get(face)) throw Error(`${app} has no registered face`)
        const row = {
          app, width, face, bus: spec.bus, voice: spec.voice, console: !!spec.console, chain: !!chain,
          shortcut: !!jump?.offsetHeight, overflow: ui.scrollWidth - ui.clientWidth,
          channelY: channel ? Math.round(channel.getBoundingClientRect().top - ui.getBoundingClientRect().top) : null,
        }
        if (app === 'wf2080') {
          const studio = root.querySelector('wf2080-studio').shadowRoot
          for (const bank of studio.querySelectorAll('.bank')) {
            const legend = bank.querySelector('legend')
            if (Math.abs(bank.clientWidth - legend.offsetWidth) > 1)
              throw Error(`WF2080 ${legend.textContent} label does not fit its faders at ${width}px`)
          }
        }
        if (jump?.offsetHeight) {
          if (channel) channel.querySelector('button').click()
          await ui.updateComplete
          jump.click()
          await paint()
          if (channel) {
            row.focused = root.activeElement === channel.querySelector('button')
            row.open = !root.querySelector('mix-strip').hidden
            const box = channel.getBoundingClientRect(), panel = ui.getBoundingClientRect()
            row.inView = box.top >= panel.top - 1 && box.bottom <= panel.bottom + 1
          }
        }
        rows.push(row)
      }
      if (app === 'puremoods') {
        ui.base = { ...defaults, audioMood: 0 }
        ui.settings = { ...defaults, audioMood: 1 }
        await paint()
        const dial = ui.shadowRoot.querySelector('puremoods-studio').shadowRoot.querySelector('mood-dial')
        if (dial.value !== 0 || dial.live !== 1) throw Error('PUREMOODS lost its live or authored value')
      }
      ui.standalone = false
      await paint()
      if (ui.shadowRoot.firstElementChild?.localName !== face) throw Error(`${app} changed instrument in Mixer`)
      if (ui.shadowRoot.querySelector('.channel-jump, .app-chain')) throw Error(`${app} duplicates the rack`)
      if (writes.length || jumps.length) throw Error(`${app} changed settings or opened an extra window`)
      ui.remove()
    }
    return rows
  })
  assert.ok(rows.some(row => row.chain) && rows.some(row => row.console && row.bus))
  for (const row of rows) {
    const context = JSON.stringify(row)
    assert.equal(row.chain, !!row.bus && !row.console, context)
    assert.equal(row.shortcut, row.chain && row.width < 600, context)
    assert.ok(row.overflow <= 1, context)
    if (!row.shortcut) continue
    assert.ok(row.open && row.focused && row.inView, context)
  }
  console.log(rows.length, 'Sound app layouts passed')
  if (process.argv.includes('--report')) console.table(rows)

  // A scene change during capture must invalidate the old undo snapshot.
  // Use the two actual hosts. Testing field-recorder alone misses missing props.
  for (const mixer of [false, true]) {
    await page.evaluate(mixer => {
      const { defaults, instrumentOwner, sceneToken } = window.fixture
      const host = document.createElement(mixer ? 'sound-mixer' : 'instrument-view')
      host.style.cssText = 'display:block;width:900px;height:1150px'
      Object.assign(host, { app: 'field', standalone: true, pins: [], playing: false, audible: false })
      const mix = { ...defaults, audioRoar: 0, audioSpray: 0, audioDrops: 0, audioField: 55,
        audioFieldTake: 5, audioFieldRigEnable: 1, audioFieldMic1Model: 6 }
      window.load = across => {
        const owner = {}
        if (mixer) host.scene = sceneToken(owner)
        else host.owner = instrumentOwner('field', owner)
        host.base = host.settings = { ...mix, audioFieldMic1Across: across }
      }
      window.load(50)
      window.across = () => host.settings.audioFieldMic1Across
      host.addEventListener('tune', e => { host.base = host.settings = { ...host.base, ...e.detail } })
      document.body.replaceChildren(host)
    }, mixer)
    const map = page.locator('field-stand-map')
    const handle = map.getByRole('button', { name: /^Mic 1,/ })
    await handle.hover()
    const box = await handle.boundingBox()
    const move = dx => page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + 8)
    await page.mouse.down()
    try {
      await move(24)
      await map.locator('[data-moving]').waitFor()
      assert.notEqual(await page.evaluate(() => window.across()), 50)
      await page.evaluate(() => window.load(17))
      await map.locator('[data-moving]').waitFor({ state: 'detached', timeout: 3000 })
      await move(48)
      assert.equal(await page.evaluate(() => window.across()), 17)
      await page.keyboard.press('Escape')
    } finally {
      await page.mouse.up()
    }
    assert.equal(await page.evaluate(() => window.across()), 17)
  }
  assert.deepEqual(errors, [])
  console.log('Same-take scene swap during mic drag passed in the standalone app and Mixer')
} finally {
  await browser.close()
}
