// Run after npm run build. Use --headed on machines where headless Chrome
// cannot composite a WebGPU canvas into a screenshot.
import { checkFlightMirror } from './bindings-device.mjs'
import { checkPathTours } from './pathfinder-tours.mjs'
import assert from 'node:assert/strict'
import { launchChrome } from './launch-chrome.mjs'
import { mkdir } from 'node:fs/promises'
import { launcher } from './app-launcher.mjs'

const browser = await launchChrome({
  channel: 'chrome', headless: !process.argv.includes('--headed'),
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=vulkan', '--use-vulkan=native',
    '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-vulkan-surface'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const errors = []
page.on('pageerror', e => { if (!errors.length) console.error(e.message); errors.push(e.message) })
page.setDefaultTimeout(45000)
await mkdir('.cache', { recursive: true })
const app = page.locator('cascade-lab')
const earned = id => app.evaluate((el, id) => !!el.achievements.progress.unlockedAt({ id }), id)
const ui = app.locator('studio-window#pathfinder pathfinder-studio')
const button = name => ui.getByRole('button', { name, exact: true })
const shot = async name => {
  await page.screenshot({ path: `.cache/pathfinder-${name}.jpg`, quality: 94 })
  console.log(name)
}
// Read complete simulator reporting intervals after the launcher and shader warmup.
// Capture the results for comparison without a machine-dependent pass threshold.
const sample = async label => {
  if (!process.argv.includes('--timing')) return
  const rates = await app.evaluate(async el => {
    const lab = el.lab, samples = []
    for (let i = 0; i < 5; i++) {
      const report = lab.report
      while (report === lab.report) await new Promise(resolve => requestAnimationFrame(resolve))
      if (i > 0) samples.push(lab.fps)
    }
    return samples
  })
  console.log(label, rates, 'FPS')
}
const pad = (index, value) => page.evaluate(([i, level]) => { window.pad.buttons[i].value = level }, [index, value])
const recording = active => ui.locator(`.rec[aria-pressed="${active}"]`).waitFor()
try {
  await page.goto(new URL('../dist/offline.html#p=cwmo43', import.meta.url).href, { timeout: 120000 })
  await page.waitForFunction(() => {
    const root = document.querySelector('cascade-lab')
    if (root?.error) throw Error(root.error)
    return root?.lab?.ready
  }, undefined, { polling: 300, timeout: 220000 })
  await page.evaluate(() => {
    window.pad = { id: 'Test pad', index: 0, mapping: 'standard', connected: true, axes: [0,0,0,0],
      buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.pad] })
  })
  await sample('Scene')
  await launcher(app).choose('pathfinder')
  const shell = app.locator('studio-window#pathfinder')
  const pilot = async predicate => page.waitForFunction(predicate, await ui.elementHandle())
  await button('Fly').click()
  await pilot(el => el.flight && el.pad.device.hasPad)
  assert.equal(await ui.locator('dialog').count(), 0)
  const desktop = await shell.boundingBox()
  assert.ok(desktop.width <= 460 && desktop.height <= 640, 'Flight stays in the compact pilot window')
  // A button held while dismissing Apps cannot start a recording.
  const apps = launcher(app)
  await apps.trigger.click()
  await apps.dialog.waitFor()
  await pilot(el => !el.pad.device.hasPad)
  await pad(8, 1)
  await page.keyboard.press('Escape')
  await apps.dialog.waitFor({ state: 'hidden' })
  await pilot(el => el.pad.device.hasPad)
  assert.equal(await ui.evaluate(el => !!el.flight.take), false)
  await pad(8, 0)
  await pilot(el => !el.pad.device.physical.has('pad:b8'))
  // The bindings editor can inspect both Record inputs without starting a flight recording.
  await app.evaluate(el => el.devices.test(true))
  await pilot(el => !el.pad.device.hasPad)
  await page.keyboard.press('r')
  assert.equal(await app.evaluate(el => el.devices.last), 'key:r')
  await pad(8, 1)
  await page.waitForFunction(() => document.querySelector('cascade-lab').devices.level('pad:b8') === 1)
  await app.evaluate(el => el.devices.test(false))
  await pilot(el => el.pad.device.hasPad)
  assert.equal(await ui.evaluate(el => !!el.flight.take), false)
  await pad(8, 0)
  await pilot(el => !el.pad.device.physical.has('pad:b8'))
  assert.ok(await button('▶ Play').isDisabled())
  assert.ok((await ui.locator('.terrain path').first().getAttribute('d')).length > 1000)
  await sample('Fly')
  await shot('1440')
  await page.keyboard.press('r')
  await recording(true)
  const start = await ui.evaluate(el => el.flight.eye.z)
  await page.keyboard.down('w')
  await page.waitForFunction(z => document.querySelector('cascade-lab').lab.pilot.eye.z < z - .7, start)
  await page.keyboard.up('w')
  await ui.locator('.terrain polyline').waitFor()
  // Strafe across the falls, then look back at the cascade from the new position.
  const x = await ui.evaluate(el => el.flight.eye.x)
  await page.keyboard.down('d')
  await page.waitForFunction(x => document.querySelector('cascade-lab').lab.pilot.eye.x > x + 3.8, x)
  await ui.locator('.left[data-active]').waitFor()
  await page.keyboard.up('d')
  await page.keyboard.down('ArrowLeft')
  await pilot(el => el.flight.eye.yaw > .11)
  await ui.locator('.right[data-active]').waitFor()
  await page.keyboard.up('ArrowLeft')
  await sample('Recording')
  await shot('record')
  assert.equal(await earned('pilot-record'), false)
  await shell.getByRole('button', { name: /^Fold / }).first().click()
  await shell.locator('#content').waitFor({ state: 'hidden' })
  await page.mouse.move(1300, 640)
  const folded = await ui.evaluate(el => {
    window.draws = 0
    window.instrumentChanges = new MutationObserver(() => window.draws++)
    window.instrumentChanges.observe(el.shadowRoot, { attributes: true, characterData: true, childList: true, subtree: true })
    return el.flight.time
  })
  await sample('Folded recording')
  const [yaw, turning] = await ui.evaluate(el => [el.flight.eye.yaw, el.flight.time])
  await page.evaluate(() => { window.pad.axes[2] = .78 })
  await page.waitForFunction(([yaw, start]) => {
    const f = document.querySelector('cascade-lab').lab.pilot
    return f.eye.yaw < yaw - .13 && f.time >= start + .45
  }, [yaw, turning])
  await page.evaluate(() => { window.pad.axes[2] = 0 })
  await shot('folded')
  assert.equal(await page.evaluate(() => {
    window.instrumentChanges.disconnect()
    return window.draws
  }), 0, 'The folded instruments stay idle while the camera turns')
  assert.ok(await shell.evaluate(el => el.hasAttribute('recording')))
  await pad(8, 1)
  await pilot(el => !el.flight.take && el.status.startsWith('Path saved'))
  await pad(8, 0)
  await pad(3, 1)
  await recording(false)
  await pad(3, 0)
  assert.equal(await earned('pilot-record'), true)
  assert.equal(await earned('pilot-fold'), true)
  assert.equal(await earned('pilot-replay'), false)
  const saved = await ui.evaluate(el => el.track)
  assert.ok(saved.at(-1).t > folded && saved.at(-1).yaw < yaw - .12)
  await button('▶ Play').click()
  await page.mouse.move(1220, 590)
  await pilot(el => el.flight.playing && el.flight.time > .04)
  await page.keyboard.press('h')
  await shell.locator('#content').waitFor({ state: 'hidden' })
  await page.keyboard.press('h')
  await shell.locator('#content').waitFor({ state: 'visible' })
  // A full viewport capture can take longer than a recorded turn.
  // Watch both controls while it runs so neither movement can go unseen.
  await Promise.all([
    ui.locator('.sticks[data-replay] .left[data-active]').waitFor().then(() => shot('replay')),
    ui.locator('.sticks[data-replay] .right[data-active]').waitFor(),
  ])
  await pilot(el => !el.flight.playing)
  assert.deepEqual(await ui.evaluate(el => el.flight.eye), saved.at(-1))
  await page.waitForFunction(() => document.querySelector('cascade-lab').achievements.progress.unlockedAt({ id: 'pilot-replay' }))
  await button('Pilot controls').click()
  await ui.getByText('Test pad').waitFor()
  await page.evaluate(() => { window.pad.axes[2] = .78 })
  await ui.locator('.scope output').filter({ hasText: /7\d%/ }).waitFor()
  await shot('controls')
  await page.evaluate(() => { window.pad.axes[2] = 0 })
  await checkFlightMirror(app, pad)
  await button('Fly').click()
  await button('Record flight').click()
  await page.keyboard.down('d')
  await pilot(el => el.flight.time > .45)
  await page.keyboard.up('d')
  const move = await ui.locator('.joystick.left').boundingBox()
  await page.mouse.move(move.x + move.width * .5, move.y + move.height * .2)
  await page.mouse.down()
  await page.keyboard.press('h')
  await shell.locator('#content').waitFor({ state: 'hidden' })
  await page.mouse.move(630, 412)
  await page.mouse.up()
  await page.keyboard.press('Shift+r')
  await pilot(el => el.status.startsWith('Path saved'))
  await page.keyboard.press('h')
  await shell.locator('#content').waitFor({ state: 'visible' })
  const replacement = await ui.evaluate(el => el.track)
  assert.notDeepEqual(saved, replacement)
  assert.ok(replacement.every(frame => frame.sticks.every(Number.isFinite)))
  await shell.getByRole('button', { name: /^Close / }).first().click()
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.pilot)
  await launcher(app).choose('pathfinder')
  await pilot(el => !!el.track)
  assert.deepEqual(await ui.evaluate(el => el.track), replacement)
  await button('Fly').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector('cascade-lab').shadowRoot.querySelector("canvas").width <
    document.querySelector('cascade-lab').shadowRoot.querySelector("canvas").height)
  await ui.locator('.joystick.left').waitFor()
  const phone = await shell.boundingBox()
  assert.ok(phone.width <= 390 && phone.height <= 570, 'Keep the waterfall visible on phones')
  await shot('390')
  await button('Pilot controls').click()
  await ui.locator('.scope').waitFor()
  await shot('phone-controls')
  assert.ok(await ui.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await button('Release camera').click()
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.pilot)
  await page.setViewportSize({ width: 1440, height: 900 })
  await app.getByRole('button', { name: 'Next preset', exact: true }).first().click()
  await pilot(el => el.scene !== 'Hidden Sanctuary')
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.cameraReady)
  await pilot(el => el.chart.ground === document.querySelector('cascade-lab').lab.sim.terrain)
  assert.equal(await ui.evaluate(el => el.track), undefined)
  const second = await ui.evaluate(el => el.scene)
  await button('Record flight').click()
  await pilot(el => el.flight?.time > .2)
  await button('■ Stop').click()
  await pilot(el => el.status.startsWith('Path saved'))
  await app.getByRole('button', { name: 'Previous preset', exact: true }).first().click()
  await pilot(el => el.scene === 'Hidden Sanctuary' && el.track && !el.flight)
  assert.deepEqual(await ui.evaluate(el => el.track), replacement)
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.cameraReady)
  await button('Fly').click()
  await app.getByRole('button', { name: 'Hide interface' }).first().click()
  await page.keyboard.press(']')
  await page.waitForFunction(() => {
    const { lab } = document.querySelector('cascade-lab')
    return lab.index === 1 && lab.cameraReady && !lab.pilot
  })
  await page.keyboard.press('r')
  assert.equal(await ui.evaluate(el => !!el.flight), false)
  await app.getByRole('button', { name: 'Show controls' }).first().click()
  await app.getByRole('button', { name: 'Previous preset', exact: true }).first().click()
  await pilot(el => el.scene === 'Hidden Sanctuary' && el.track && !el.flight)
  assert.deepEqual(await ui.evaluate(el => el.track), replacement)
  await checkPathTours(page, app, shell, shot, second)
  assert.deepEqual(errors, [])
  console.log('PATHFINDER passed')
} catch (error) {
  await shot('failure')
  console.log(await app.evaluate(el => [el.lab.index, el.tour?.position, el.tour?.elapsedHold, el.lab.paths.current?.time, el.track.active, el.lab.sim.paused]).catch(() => errors))
  throw error
} finally {
  await browser.close()
}
