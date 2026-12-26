import { launcher } from './app-launcher.mjs'
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

// The screen is GPU-backed. Capture the presented page so the checks
// exercise both the actual instrument and the unchanged main camera.
export async function checkSkyboxBrowser(page) {
  const root = page.locator('cascade-lab')
  const shell = root.locator('studio-window#skybox')
  const app = shell.locator('skybox-studio')
  const screen = app.locator('sky-screen')
  const button = (name) => shell.getByRole('button', { name, exact: true })
  const menu = launcher(root)
  const snapshot = () =>
    root.evaluate((el) => ({
      settings: JSON.stringify(el.lab.settings),
      time: el.lab.sim.time,
      signalTime: el.lab.sim.signalTime,
      sound: el.lab.audio.enabled,
      paused: el.lab.sim.paused,
      camera: el.lab.camera.camera.matrixWorld.toArray(),
    }))
  const revision = () => screen.evaluate((el) => el.frame.revision)
  const settle = async (previous) => {
    await page.waitForFunction(({ screen, previous }) => screen.frame?.revision > previous, {
      screen: await screen.elementHandle(),
      previous,
    })
    await root.evaluate((el) => el.lab.device.queue.onSubmittedWorkDone())
  }
  const dismissTip = () => page.mouse.move(74, 311)
  const capture = async (label) => {
    const bounds = await screen.locator('canvas').boundingBox()
    const image = await page.screenshot({ path: `.cache/skybox-${label}.png` })
    return page.evaluate(
      async ({ png, bounds }) => {
        const frame = new Image()
        frame.src = `data:image/png;base64,${png}`
        await frame.decode()
        const canvas = document.createElement('canvas')
        canvas.width = 128
        canvas.height = 48
        const ctx = canvas.getContext('2d')
        const strip = (x, y, w, h) => {
          ctx.drawImage(frame, x, y, w, h, 0, 0, 128, 48)
          return [...ctx.getImageData(0, 0, 128, 48).data]
        }
        return {
          picture: strip(bounds.x + 10, bounds.y + 10, bounds.width - 20, bounds.height * 0.78),
          // The left bank in Hidden Sanctuary is covered by foliage. Sample
          // the exposed sky above the toolbar, clear of both the app and its shadow.
          scene: strip(frame.width / 3, 1, frame.width / 3, 18),
        }
      },
      { png: image.toString('base64'), bounds },
    )
  }
  const change = (first, next) => {
    const pixels = (a, b) => a.filter((v, i) => i % 4 !== 3 && Math.abs(v - b[i]) >= 4).length
    return { picture: pixels(first.picture, next.picture), scene: pixels(first.scene, next.scene) }
  }
  // The first frame uses the starter atlas. Compare the same source on both
  // sides of Undo, after the full-resolution forest has replaced it.
  await page.waitForFunction(
    () =>
      performance.getEntriesByName('cascade:materials').length &&
      !document.querySelector('cascade-lab').lab.dirty,
  )
  await root.evaluate((el) => el.lab.device.queue.onSubmittedWorkDone())
  const start = await snapshot()
  assert.ok(start.paused)
  await menu.choose('skybox')
  await screen.locator('[data-mode="Paused"]').waitFor()
  await dismissTip()
  assert.deepEqual(await snapshot(), start)
  const initial = await capture('woodland')
  const width = await screen.locator('canvas').evaluate((el) => el.width)
  console.log('Sky monitor ready', width, 'px')
  await button('Fold SKYYB0X1000').click()
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.skyMonitor)
  await button('Expand SKYYB0X1000').click()
  await page.waitForFunction(() => !!document.querySelector('cascade-lab').lab.skyMonitor)
  assert.deepEqual(await snapshot(), start)

  assert.equal(await app.getByLabel('Place light', { exact: true }).count(), 0)
  const place = app.getByLabel('Move panorama', { exact: true })
  const point = await place.boundingBox()
  const bounds = await screen.locator('canvas').boundingBox()
  const x = point.x + point.width / 2,
    y = point.y + point.height / 2
  const first = await revision()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 0.13 * bounds.width, y - 0.17 * bounds.height)
  await settle(first)
  const dragging = await capture('panorama')
  const second = await revision()
  await page.mouse.move(x - 0.2 * bounds.width, y + 0.11 * bounds.height)
  await settle(second)
  await page.mouse.up()
  await dismissTip()
  const moved = await capture('moved')
  const third = await revision()
  await button('Undo sky edit').click()
  await dismissTip()
  await settle(third)
  const restored = await capture('restored')
  // Every app edit checkpoints the modulation engine through retune().
  // Compare every user setting and the two clocks that drive the scene.
  const beforeUndo = JSON.parse(start.settings)
  const afterUndo = JSON.parse((await snapshot()).settings)
  const changed = Object.keys(afterUndo).filter(key => !isDeepStrictEqual(beforeUndo[key], afterUndo[key]))
  console.log(
    'Panorama placement pixel changes',
    change(initial, dragging),
    change(dragging, moved),
    change(initial, restored),
    'Updated fields', changed,
  )
  assert.deepEqual(changed.filter(key => key !== 'lfoClock'), [])
  for (const result of [change(initial, dragging), change(dragging, moved)]) {
    assert.ok(result.picture > 1000)
    assert.ok(result.scene > 100)
  }
  const fixed = change(initial, restored)
  assert.ok(fixed.picture < 50 && fixed.scene < 50)
  const picker = app.getByLabel('Sky preset', { exact: true })
  for (const [name, label] of [
    ['Last rays', 'sunset'],
    ['Northern lights', 'aurora'],
  ]) {
    const before = await revision()
    await picker.selectOption(name)
    await settle(before)
    await dismissTip()
    await capture(label)
    console.log('Captured', name)
  }
  await shell.screenshot({ path: '.cache/skybox-instrument.png' })
  assert.equal(await app.locator('.bowl, .jump, [aria-label="Control bank"]').count(),0)
  const select = async (subject, name) => {
    const before = await revision()
    await app.getByLabel(`${subject} preset`, { exact: true }).selectOption(name)
    await settle(before)
    await dismissTip()
  }
  await select('Sky', 'Scoreboard')
  await app.locator('#digital').scrollIntoViewIfNeeded()
  await shell.screenshot({ path: '.cache/skybox-terminal.png' })
  await select('Sky', 'Polar night')
  await select('Haze', 'Frost')
  await shell.screenshot({ path: '.cache/skybox-haze.png' })
  await app.locator('header').first().scrollIntoViewIfNeeded()
  for (const width of [650, 390, 270]) {
    await app.evaluate((el, w) => {
      el.style.width = `${w}px`
    }, width)
    await app.screenshot({ path: `.cache/skybox-${width}.png` })
  }
  await app.evaluate((el) => el.style.removeProperty('width'))
  const finish = await snapshot()
  for (const key of ['sky', 'sun', 'sunlight', 'elevation', 'sunRadius', 'sunHalo', 'sunCAzimuth', 'sunBAzimuth'])
    assert.equal(JSON.parse(finish.settings)[key], JSON.parse(start.settings)[key], key)
  assert.equal(finish.time, start.time)
  assert.equal(finish.signalTime, start.signalTime)
  assert.equal(finish.paused, start.paused)
  assert.equal(finish.sound, start.sound)
  assert.deepEqual(finish.camera, start.camera)
  await button('Close SKYYB0X1000').click()
  await shell.waitFor({ state: 'detached' })
  assert.deepEqual(await snapshot(), finish)
  const explorer = root.locator('studio-window#explorer')
  if (!await explorer.isVisible()) await root.getByRole('button', { name: 'Explorer', exact: true }).click()
  if (await explorer.evaluate(el => el.folded)) await explorer.getByRole('button', { name: 'Expand Explorer' }).click()
  const search = explorer.getByLabel('Search settings', { exact: true })
  await search.fill('stadium sky')
  await explorer.getByRole('button', { name: 'Apps › SKYYB0X1000 · Skybox', exact: true }).click()
  await app.locator('flow-select select:focus').waitFor()
  assert.deepEqual(await snapshot(), finish)
  await button('Close SKYYB0X1000').click()
  console.log('Skybox GPU monitor, lighting, presets, camera and lifecycle passed')
}
