import assert from 'node:assert/strict'
import { checkMovedLevels } from './moved-levels.mjs'

export async function checkTidepool(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    Object.assign(shell, { id: 'tidepool', className: 'instrument', heading: 'Tidepool' })
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'tidepool', standalone: true, writes: [], signals: [] })
    view.settings = view.base = view.origin = { ...defaults, clearWater: 2.75 }
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    view.addEventListener('pin-setting', ({ detail }) => view.signals.push(detail))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#tidepool'), host = shell.locator('instrument-view'), panel = shell.locator('tidepool-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const tab = name => panel.getByRole('tab', { name, exact: true })
  const picker = panel.getByRole('combobox', { name: 'Habitat' })
  const writes = () => host.evaluate(el => el.writes.splice(0))
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  try {
    await button('Add pool life').waitFor()
    assert.deepEqual(await writes(), [], 'the example leaves the scene alone')
    const viewer = panel.locator('tidepool-viewer')
    const model = viewer.locator('canvas[data-ready]')
    await model.waitFor()
    assert.equal(await viewer.locator('img, picture, video').count(), 0)
    await shell.screenshot({ path: '.cache/tidepool.png' })
    const initial = await model.getAttribute('data-ready')
    await button('Next model').click()
    await viewer.locator('canvas[data-ready="Opalescent nudibranch"]').waitFor()
    await button('Toggle enlarged view').click()
    await viewer.locator('figure:popover-open').waitFor()
    await model.press('ArrowLeft')
    await button('Zoom in').click()
    await button('Reset view').click()
    await page.keyboard.press('Escape')
    await viewer.locator('figure:popover-open').waitFor({ state: 'hidden' })
    await button('Previous model').click()
    await viewer.locator(`canvas[data-ready="${initial}"]`).waitFor()
    assert.deepEqual(await writes(), [], 'inspecting models cannot edit the pool')
    await button('Add pool life').click()
    await button('Remove pool life').waitFor()
    const [first] = await writes()
    assert.ok(first.frogs && first.lilyPads && first.rays && first.fish && first.jellies)
    assert.equal(first.clearWater, undefined)
    await button('Pin Reef fish').click()
    assert.deepEqual(await host.evaluate(el => el.signals), ['fish'])
    await tab('Life').press('End')
    await panel.getByRole('slider', { name: 'Dive depth', exact: true }).press('End')
    assert.deepEqual(await writes(), [{ swimDepth: 2.5 }])
    assert.match(await picker.textContent(), /edited/)
    await button('Remove pool life').click()
    assert.deepEqual(await writes(), [{ lilyPads: 0, lilyBlooms: 0, frogs: 0, duckweed: 0, pondScum: 0, fish: 0, rays: 0, jellies: 0,
      anemones: 0, seaSlugs: 0, seaStars: 0, urchins: 0, crabs: 0, octopus: 0, shrimp: 0, sculpins: 0, shellfish: 0, plankton: 0 }])
    assert.equal(await host.evaluate(el => el.base.swimDepth), 2.5)
    await button('Add pool life').waitFor()
    await picker.click()
    await panel.getByRole('option', { name: 'Moon nursery', exact: true }).click()
    assert.equal(await model.getAttribute('data-ready'), initial)
    const [moon] = await writes()
    assert.equal(moon.fish, 0)
    assert.equal(moon.jellies, 18)
    await host.evaluate(el => { el.base = el.settings = { ...el.base, hardFloor: true } })
    await button('Switch to pool').click()
    assert.deepEqual(await writes(), [{ hardFloor: false }])
    assert.deepEqual(await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, missing = []
      for (const key of instruments.tidepool.keys) if (!(await revealSetting(el, key))) missing.push(key)
      return missing
    }), [])
    for (const name of ['Life', 'Pond', 'Blooms & frogs', 'Reef', 'Sea']) {
      await tab(name).click()
      await checkMovedLevels(page, shell, panel, first)
      for (const width of [768, 540, 390, 320]) {
        await page.setViewportSize({ width, height: 820 })
        await wait()
        const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('header, section, .groups, .level, flow-slider, program-bar')]
          .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
        assert.deepEqual(wide, [], `${name} at ${width}`)
        if (width === 390 && name === 'Life') await shell.screenshot({ path: '.cache/tidepool-phone.png' })
      }
    }
    assert.deepEqual(await writes(), [])
    await host.evaluate(el => {
      el.feeds = 0
      el.watchVideo = () => {
        el.feeds++
        return () => { el.feeds-- }
      }
    })
    await button('Scene').click()
    await viewer.locator('scene-glass canvas').waitFor()
    assert.equal(await host.evaluate(el => el.feeds), 1)
    await button('Macro').click()
    await model.waitFor()
    assert.equal(await host.evaluate(el => el.feeds), 0)
    assert.deepEqual(await writes(), [], 'switching views does not edit the scene')
    await picker.click()
    await panel.getByRole('option', { name: 'Living reef', exact: true }).click()
    const [reef] = await writes()
    assert.equal(reef.octopus, 1)
    assert.equal(reef.anemones, 2)
    await button('Dive to reef').click()
    const [dive] = await writes()
    assert.equal(dive.diveEnabled, true)
    assert.ok(dive.frameY < 0)
    await viewer.locator('scene-glass canvas').waitFor()
    await button('Macro').click()
    await button('Stock & focus').click()
    const [focus] = await writes()
    assert.ok(focus.frameRadius < dive.frameRadius)
    await button('Restore view').click()
    const [back] = await writes()
    assert.equal(back.clearWater, 2.75)
    assert.equal(back.octopus, undefined)
    assert.equal(back.diveEnabled, false)
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
