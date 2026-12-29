import assert from 'node:assert/strict'
import { checkNarrowEditor } from './style-controls.mjs'
import { checkMovedLevels } from './moved-levels.mjs'

export async function checkFathomz(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 1000 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'fathomz'
    shell.className = 'instrument'
    shell.heading = 'FATHOMZ'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'fathomz'
    view.standalone = true
    view.settings = view.base = view.origin = { ...defaults }
    view.writes = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#fathomz'), host = shell.locator('instrument-view'), panel = shell.locator('fathomz-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const picker = panel.getByRole('combobox', { name: 'Look', exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  try {
    await button('Release animals').waitFor()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 4, 'only the animals and clear water move in an empty pool')
    await button('Release animals').click()
    const [first, ...more] = await asked()
    assert.deepEqual(more, [])
    assert.deepEqual([first.fish, first.rays, first.jellies], [16, 1, 5])
    assert.ok(first.clearWater >= 3.4, 'clear enough to see them')
    assert.equal(await button('Release animals').count(), 0)
    assert.ok(await slider('Reef fish').evaluate(el => el.matches(':focus')), 'the number of fish has the focus once the button is gone')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), await panel.locator('flow-slider').count())
    assert.deepEqual(await panel.locator('sea-stamp').evaluateAll(all => all.map(el => el.shadowRoot.querySelector('b').textContent)), ['16', '1', '5'])
    await host.evaluate(el => { el.settings = { ...el.base, fish: 40 } })
    await wait()
    assert.equal(await panel.locator('sea-stamp').first().evaluate(el => el.shadowRoot.querySelector('b').textContent), '40', 'a stamp counts what swims right now')
    await host.evaluate(el => { el.settings = el.base })

    // A look says when it was changed, and is forgotten in another scene.
    await picker.click()
    await panel.getByRole('option', { name: 'Jelly bloom', exact: true }).click()
    assert.equal((await asked())[0].jellies, 24)
    assert.match(await picker.textContent(), /^\s*Jelly bloom\s*$/)
    await slider('Glow').press('End')
    assert.match(await picker.textContent(), /Jelly bloom\s*edited/)
    await host.evaluate(el => { el.owner = {} })
    await asked()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'another scene')
    const edited = await host.evaluate(el => el.base)
    await picker.click()
    await panel.getByRole('option', { name: 'Night shift', exact: true }).click()
    assert.match(await picker.textContent(), /^\s*Night shift\s*$/)
    await host.evaluate(el => { el.settings = el.base = el.origin })
    await wait()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'after Reset all')
    await host.evaluate((el, edited) => { el.settings = el.base = edited }, edited)
    await asked()

    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.fathomz.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    await checkMovedLevels(page, shell, panel, { fish: 32 })
    assert.deepEqual(await asked(), [])
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait()
      const [room, content] = await shell.evaluate(el => {
        const box = el.shadowRoot.querySelector('#content')
        return [box.clientHeight, box.scrollHeight]
      })
      assert.ok(content <= room, `at ${width} × ${height} everything is on one page: ${content} px in ${room}`)
    }
    await checkNarrowEditor(page, shell, panel)
    for (const width of [768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('header, section, .stamps, .stamp, .groups, .level, flow-slider, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    console.log('FATHOMZ · 13 settings, three kinds of animals and looks')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
