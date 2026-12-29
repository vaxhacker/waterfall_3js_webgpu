import assert from 'node:assert/strict'
import { levelKeys, sourceLevels } from './source-levels.mjs'

export async function checkLeakyPipe(page) {
  await page.evaluate(() => {
    const view = document.createElement('instrument-view')
    view.id = 'leak-test'
    view.style.cssText = 'position:fixed;left:0;top:0;width:620px;z-index:900'
    view.notes = []
    view.starts = []
    view.addEventListener('wake-voice', e => view.starts.push(e.detail))
    view.addEventListener('tune', e => { view.settings = { ...view.settings, ...e.detail } })
    const audio = { readVoice() {}, playVoice(...args) { view.notes.push(args) } }
    Object.assign(view, { app: 'leakypipe', settings: window.model.defaults, playing: true, audible: true, audio })
    document.body.append(view)
  })
  const view = page.locator('#leak-test')
  const panel = view.locator('leakypipe-studio')
  const key = name => panel.getByRole('button', { name, exact: true })
  const level = () => view.evaluate(el => el.settings.audioLeakyPipe)
  try {
    const pace = () => view.evaluate(el => el.settings.audioLeakyPipeRate)
    await key('Drip once').click()
    assert.deepEqual(await view.evaluate(el => el.starts), ['LeakyPipe'])
    assert.equal(await pace(), 0)
    await key('Manual').click()
    assert.equal(await pace(), 42)
    await key('Close valve').press('Enter')
    assert.equal(await level(), 0)
    await key('Copper tank').click()
    const volume = await level()
    assert.ok(volume > 0)
    assert.equal(await view.evaluate(el => el.settings.audioLeakyPipePitch), 620)
    const sliders = sourceLevels(panel)
    const rate = (await levelKeys(sliders)).indexOf('audioLeakyPipeRate')
    assert.ok(rate >= 0)
    await sliders.nth(rate).press('Home')
    assert.equal(await panel.locator('header output').textContent(), 'Manual')
    await key('Drip once').click()
    assert.deepEqual(await view.evaluate(el => el.notes), [['LeakyPipe', 0, 1]])
    await key('Close valve').click()
    assert.equal(await level(), 0)
    await key('Open valve').click()
    assert.equal(await level(), volume)
    await key('Manual').click()
    assert.equal(await pace(), 24)
    const wheel = await key('Close valve').boundingBox()
    const x = wheel.x + wheel.width / 2, y = wheel.y + wheel.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 45, y, { steps: 4 })
    await page.mouse.up()
    assert.equal(await pace(), 84)
    assert.equal(await level(), volume, 'turning the valve must not close it')
    await page.mouse.down()
    await page.mouse.move(x + 80, y)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await pace(), 84, 'Escape restores the old rate')
    await key('Close valve').press('ArrowUp')
    assert.equal(await pace(), 85)
    // Touch has 9 px of slack. An 8 px wobble taps, 11 px edits the rate.
    const touch = await page.context().newCDPSession(page)
    try {
      const nudge = async dx => {
        const send = (type, offset) => touch.send('Input.dispatchTouchEvent', { type,
          touchPoints: offset === undefined ? [] : [{ x: x + offset, y }] })
        await send('touchStart', 0)
        await send('touchMove', dx)
        await send('touchEnd')
      }
      await nudge(8)
      assert.equal(await level(), 0)
      assert.equal(await pace(), 85)
      await key('Open valve').click()
      await nudge(11)
      assert.equal(await level(), volume)
      assert.ok(await pace() > 85)
      await view.evaluate(el => { el.settings = { ...el.settings, audioLeakyPipeRate: 85 } })
    } finally {
      await touch.detach()
    }
    const sockets = panel.locator('flow-slider .letters').first()
    assert.ok(await sockets.isHidden())
    await key('Mod').click()
    assert.ok(await sockets.isVisible())
    for (const width of [820, 620, 560, 360, 301, 245]) {
      await view.evaluate((el, w) => { el.style.width = w + 'px' }, width)
      const fits = await panel.locator('article').evaluate(el => el.scrollWidth <= el.clientWidth)
      assert.ok(fits, 'Panel fits ' + width)
    }
    // A quiet listener can play one extra drop without switching the valve to Manual.
    await view.evaluate(el => { el.settings = { ...el.settings, audioLevel: 0 } })
    const master = () => view.evaluate(el => el.settings.audioLevel)
    await key('Drip once').click()
    assert.equal(await view.evaluate(el => el.notes.length), 2)
    assert.equal(await pace(), 85)
    assert.equal(await master(), 0)
    await key('Close valve').click()
    assert.equal(await level(), 0)
    await key('Open valve').click()
    assert.equal(await level(), volume)
    assert.equal(await master(), 0)
    await key('Copper tank').click()
    assert.equal(await master(), 0)
  } finally {
    await view.evaluate(el => el.remove())
  }
}
