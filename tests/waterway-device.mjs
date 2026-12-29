import assert from 'node:assert/strict'

/** World has ordinary settings. Reuse the mounted folder across edits and
 * scene changes. Only the selected setting's own link should open an app. */
export async function checkWaterway(page) {
  const original = page.viewportSize()
  const host = page.locator('#world-test')
  const select = name => host.getByRole('combobox', { name, exact: true })
  const entry = select('Waterfall entrance'), channel = select('Upstream style')
  const saved = await page.evaluate(() => {
    const stored = localStorage.getItem('cascade.explorer.v1')
    localStorage.removeItem('cascade.explorer.v1')
    return stored
  })
  try {
    for (const width of [640, 360]) {
      await page.setViewportSize({ width, height: 820 })
      await page.evaluate(async () => {
        const { defaults, explore } = window.model
        const el = explore({ ...defaults, riverEnabled: false, waterwaySource: 'Match', waterwayEntry: 'Match' })
        el.id = 'world-test'
        el.style.cssText = 'position:fixed;left:0;top:0;display:block;width:100vw;height:760px;z-index:520'
        el.appRequests = []
        for (const type of ['open-instrument', 'open-apps']) el.addEventListener(type, e => el.appRequests.push([type, e.detail]))
        document.body.append(el)
        await el.showFolder('World')
      })
      if (width === 360) await host.locator('[role=treeitem][data-id="World#"] > .row').click()
      await entry.waitFor()
      assert.equal(await host.locator('landscape-controls, .water-style, device-power').count(), 0)
      assert.equal(await host.locator('scene-folder').evaluateAll(els => els.some(el =>
        el.place === 'World' && !el.folder && el.shadowRoot.querySelector('button.replay, a, svg[role=img], canvas, img'))), false)
      assert.deepEqual(await host.evaluate(el => el.edits), [])
      await channel.selectOption('Aqueduct')
      await entry.selectOption('Roman arch')
      await select('Gallery landscape').selectOption('1')
      await select('Replace landscape').selectOption('0')
      assert.deepEqual(await host.evaluate(el => el.edits), [
        { waterwaySource: 'Aqueduct' }, { waterwayEntry: 'Roman arch' }, { hallCut: 1 }, { resortReplace: 0 },
      ])
      assert.equal(await host.evaluate(el => el.base.riverEnabled), false)
      await host.evaluate(async el => {
        window.model.show(el, { ...el.base, waterwaySource: 'Tiled canal', waterwayEntry: 'Round tunnel', hallCut: 2, resortReplace: 1 })
        await el.updateComplete
      })
      assert.equal(await entry.inputValue(), 'Round tunnel')
      assert.equal(await channel.inputValue(), 'Tiled canal')
      assert.equal(await select('Gallery landscape').inputValue(), '2')
      assert.equal(await select('Replace landscape').inputValue(), '1')
      assert.ok(await host.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      assert.deepEqual(await host.evaluate(el => el.appRequests), [])

      const find = host.getByLabel('Search settings', { exact: true })
      await find.fill('impactMist')
      const path = host.getByRole('button', { name: /^Apps › DRYFT · / })
      await path.waitFor()
      assert.equal(await path.count(), 1)
      await path.click()
      assert.deepEqual(await host.evaluate(el => el.appRequests), [['open-apps', 'impactMist']])
      assert.equal(await host.evaluate(el => el.edits.length), 4)
      await host.evaluate(el => el.remove())
    }
  } finally {
    await page.evaluate(saved => {
      document.querySelector('#world-test')?.remove()
      if (saved === null) localStorage.removeItem('cascade.explorer.v1')
      else localStorage.setItem('cascade.explorer.v1', saved)
    }, saved)
    await page.setViewportSize(original)
  }
}
