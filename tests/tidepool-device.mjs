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
    await shell.screenshot({ path: '.cache/tidepool.png' })
    const album = panel.locator('tidepool-album')
    const photo = album.locator('button.photo img')
    const titles = new Set()
    for (const [name, count] of [['Tide pools', 21], ['Macro', 22], ['Pond & sea', 8]]) {
      await button(name).click()
      for (let i = 0; i < count; i++) {
        await photo.evaluate(img => img.decode())
        titles.add(await album.locator('figcaption strong').textContent())
        await button('Next photograph').evaluate(b => b.click())
      }
    }
    assert.equal(titles.size, 51)
    await button('Macro').click()
    const firstTitle = await album.locator('figcaption strong').textContent()
    await button('Next photograph').click()
    assert.notEqual(await album.locator('figcaption strong').textContent(), firstTitle)
    await album.locator('button.photo').click()
    const viewer = album.getByRole('dialog')
    await viewer.press('ArrowLeft')
    assert.equal(await viewer.locator('strong').textContent(), firstTitle)
    await button('Zoom photograph').click()
    assert.equal(await button('Zoom photograph').getAttribute('aria-pressed'), 'true')
    await viewer.press('Escape')
    await viewer.waitFor({ state: 'hidden' })
    assert.deepEqual(await writes(), [], 'browsing photos cannot edit the pool')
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
    assert.deepEqual(await writes(), [{ lilyPads: 0, lilyBlooms: 0, frogs: 0, duckweed: 0, pondScum: 0, fish: 0, rays: 0, jellies: 0 }])
    assert.equal(await host.evaluate(el => el.base.swimDepth), 2.5)
    await button('Add pool life').waitFor()
    await picker.click()
    await panel.getByRole('option', { name: 'Moon nursery', exact: true }).click()
    await album.getByRole('button', { name: 'Enlarge Moon jellies' }).waitFor()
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
    for (const name of ['Life', 'Pond', 'Blooms & frogs', 'Sea']) {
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
    await album.locator('scene-glass canvas').waitFor()
    assert.equal(await host.evaluate(el => el.feeds), 1)
    await button('Tide pools').click()
    await photo.waitFor()
    assert.equal(await host.evaluate(el => el.feeds), 0)
    assert.deepEqual(await writes(), [], 'switching views does not edit the scene')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
