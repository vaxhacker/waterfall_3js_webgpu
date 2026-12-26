import assert from 'node:assert/strict'
import { levelKeys, sourceLevels } from './source-levels.mjs'

export async function checkLeakyPipe(page) {
  await page.evaluate(() => {
    const view = document.createElement('instrument-view')
    view.id = 'leak-test'
    view.style.cssText = 'position:fixed;left:0;top:0;width:620px;z-index:900'
    view.notes = []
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
    assert.ok(await key('Drip once').isDisabled())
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
    for (const width of [620, 360, 245]) {
      await view.evaluate((el, w) => { el.style.width = w + 'px' }, width)
      const fits = await panel.locator('article').evaluate(el => el.scrollWidth <= el.clientWidth)
      assert.ok(fits, 'Panel fits ' + width)
    }
  } finally {
    await view.evaluate(el => el.remove())
  }
}
