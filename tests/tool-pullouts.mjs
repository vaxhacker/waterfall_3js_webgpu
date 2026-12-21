import assert from 'node:assert/strict'

const instruments = [
  ['Orbit', 'orbit', 'frameYaw', 'framePitch'],
  ['Pour', 'pour', 'pourSpread', 'pourHeight'],
  ['Splash', 'splash', 'burstReach', 'burstLift'],
  ['Skip', 'skip', 'skipEnglish', 'spin'],
  ['Drop', 'object', 'radius', 'dropHeight'],
  ['Time scale', 'speed'],
]

// Drive the production controls. The Loupe needs a WebGPU presentation
// texture so its dock, keys and touch cases run in loupe-browser.mjs.
export async function checkToolPullouts(app, page) {
  const dock = app.getByRole('toolbar', { name: 'Interaction tools' })
  const button = (name) => dock.getByRole('button', { name, exact: true })
  const state = (keys) => app.evaluate((el, keys) => keys.map((key) => el.lab.settings[key]), keys)
  const start = await page.viewportSize()
  const shape = async (name) => button(name).getAttribute('aria-expanded')
  await page.setViewportSize({ width: 1320, height: 810 })
  for (const [name, id, x, y] of instruments) {
    const panel = dock.locator(id + '-controls')
    await button(name).click()
    assert.equal(await shape(name), 'true')
    assert.equal(await dock.locator('tool-popover').count(), 1)
    await panel.locator('header').waitFor()
    if (x) {
      assert.equal(await panel.locator('flow-slider[rotary]').count(), 3)
      const scope = panel.locator('canvas')
      const image = await scope.evaluate((el) => el.toDataURL())
      const before = await state([x, y])
      const b = await scope.boundingBox()
      await page.mouse.move(b.x + b.width * 0.25, b.y + b.height * 0.52)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width * 0.44, b.y + b.height * 0.32, { steps: 4 })
      await page.mouse.up()
      const after = await state([x, y])
      assert.ok(
        after.every((v, i) => v > before[i]),
        name + ' drag ' + before + ' → ' + after,
      )
      await scope.press('ArrowLeft')
      const fine = await state([x, y])
      assert.ok(fine[0] < after[0] && fine[1] === after[1], name + ' keyboard step ' + fine)
      await page.waitForFunction(
        ([appTag, tag, old]) => {
          const panel = document.querySelector(appTag).shadowRoot.querySelector(tag)
          const pad = panel.shadowRoot.querySelector('tool-trace,shot-scope')
          return pad.shadowRoot.querySelector('canvas').toDataURL() !== old
        },
        [await app.evaluate((el) => el.localName), id + '-controls', image],
      )
    }
    if (id === 'pour' || id === 'splash') {
      await panel.locator('preset-picker select').selectOption({ label: 'Lotus' })
      assert.equal(await panel.locator('preset-picker button').count(), 0)
      if (id === 'pour') assert.deepEqual(await state(['nozzle']), ['Fountain'])
      else assert.deepEqual(await state(['burstJets']), [12])
    }
    if (id === 'object') {
      const pick = panel.getByLabel('Drop object', { exact: true })
      for (const name of await pick.locator('option').allTextContents()) {
        await pick.selectOption({ label: name })
        assert.deepEqual(await state(['ball']), [name])
        assert.equal(await panel.locator('tool-trace').count(), name === 'Stick' ? 0 : 1)
      }
    }
    if (id === 'speed') {
      await panel.getByRole('button', { name: '0.25×' }).click()
      assert.deepEqual(await state(['timeScale']), [0.25])
      assert.equal(await panel.count(), 0)
      await button(name).click()
    }
    await panel.screenshot({ path: '.cache/tool-' + id + '.png' })
    await panel.locator('header').getByRole('button').click()
    assert.equal(await shape(name), 'false')
    assert.equal(await panel.count(), 0)
    if (id !== 'speed') assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
  }

  for (const [width, height] of [
    [1320, 810],
    [820, 607],
    [390, 844],
    [320, 568],
    [740, 320],
  ]) {
    await page.setViewportSize({ width, height })
    for (const [name, id] of instruments) {
      await button(name).click()
      const panel = dock.locator(id + '-controls')
      const body = panel.locator('tool-popover section')
      const b = await body.boundingBox()
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= width + 0.5, name + ' clipped at ' + width)
      const bar = await dock.boundingBox()
      assert.ok(b.y + b.height < bar.y)
      if (width <= 390) assert.ok(b.height <= 0.51 * height)
      const overflow = await body.evaluate((el) => el.scrollWidth - el.clientWidth)
      assert.ok(overflow <= 1, name + ' overflow ' + overflow + ' at ' + width)
      if (width === 320 && name === 'Pour') await page.screenshot({ path: '.cache/tool-phone.png' })
      await button(name).click()
      assert.equal(await shape(name), 'false')
    }
  }
  await page.setViewportSize(start)
  console.log('Tool pullouts · drag, keyboard, immediate patterns, object changes, speed and 30 layouts passed')
}
