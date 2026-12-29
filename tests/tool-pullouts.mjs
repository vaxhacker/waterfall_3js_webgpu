import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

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
  const windowFor = (id) => app.locator('studio-window#' + (id === 'object' ? 'drop' : id))
  const show = (name) => name === 'Time scale' ? button(name).click() : button(name).press('ArrowDown')
  const close = (name,id) => windowFor(id).getByRole('button', {name:'Close ' + name, exact:true}).click()
  await page.setViewportSize({ width: 1320, height: 810 })
  // A transition owns these styles while the toolbar updates the cursor.
  const surface = app.locator('canvas[tabindex="0"]').first()
  await surface.evaluate(el => {
    el.style.opacity = '0.6'
    el.style.clipPath = 'circle(25%)'
  })
  await button('Pour').click()
  assert.deepEqual(await surface.evaluate(el => [el.style.opacity, el.style.clipPath]), ['0.6', 'circle(25%)'])
  await surface.evaluate(el => {
    el.style.opacity = ''
    el.style.clipPath = ''
  })
  await button('Orbit').click()
  for (const [name, id, x, y] of instruments) {
    const win = windowFor(id)
    const panel = win.locator(id + '-controls')
    if (x) {
      await button(name).click()
      assert.equal(await win.count(),0, name + ' tap did not open a window')
      assert.equal(await button(name).getAttribute('aria-pressed'),'true')
      const pointer = await app.locator('canvas[tabindex="0"]').first().evaluate((el) => getComputedStyle(el).cursor)
      assert.match(pointer, name === 'Orbit' ? /^url\(.*, grab$/ : /^url\(.*, crosshair$/, name + ' has a mouse pointer of its own')
      await button(name).click({delay:560})
    } else await show(name)
    await win.locator('header').first().waitFor()
    assert.equal(await panel.locator('tool-face').count(), 1)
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
        ([pad, old]) => pad.toDataURL() !== old,
        [await scope.elementHandle(), image],
      )
    }
    if (id === 'orbit') {
      await panel.getByRole('button', { name: 'Recenter camera' }).click()
      // This fixture has no frame loop. Run just the camera after recentering.
      // The rendered eye includes clearance and automatic moves. Its distance
      // can legitimately differ from the editable starting radius.
      const { eye, radius } = await app.evaluate(el => {
        const { camera, settings, sim } = el.lab
        camera.update(16 / 9, settings.fov, 0, settings, sim.terrain, sim)
        return { eye: camera.targetDistance.toFixed(2), radius: camera.radius }
      })
      await panel.locator('shot-scope #feedback').filter({ hasText: 'LIVE' }).filter({ hasText: eye + ' m' }).waitFor()
      const distance = panel.locator('flow-slider[rotary]').nth(2)
      assert.equal(await distance.evaluate(el => el.value), radius)
    }
    if (id === 'pour' || id === 'splash') {
      await panel.locator('preset-picker select').selectOption({ label: 'Lotus' })
      assert.equal(await panel.locator('preset-picker button').count(), 0)
      if (id === 'pour') {
        assert.deepEqual(await state(['nozzle']), ['Fountain'])
        await page.mouse.move(0, 0)
        for (const label of ['Pour rate', 'Nozzle height', 'Exit speed']) {
          await panel.getByRole('slider', { name: label, exact: true }).focus()
          assert.ok((await panel.locator('.dimensions span:visible').innerText()).startsWith(label))
        }
        const boxes = await panel.locator('.tool-dials [part=sockets]').evaluateAll(nodes =>
          nodes.map(node => {
            const { left, right } = node.getBoundingClientRect()
            return { left, right }
          }))
        assert.equal(boxes.length, 3)
        assert.ok(boxes[1].left - boxes[0].right >= 6 && boxes[2].left - boxes[1].right >= 6)
      } else assert.deepEqual(await state(['burstJets']), [12])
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
      const active = panel.locator('.steps [aria-pressed=true]')
      assert.equal(await active.textContent(), '0.25×')
      const scale = panel.getByRole('slider', { name: 'Time scale', exact: true })
      await scale.press('ArrowRight')
      assert.deepEqual(await state(['timeScale']), [0.26])
      assert.equal(await active.count(), 0)
      await scale.press('ArrowLeft')
      assert.equal(await active.textContent(), '0.25×')
      assert.equal(await panel.count(), 1)
    }
    await win.screenshot({ path: '.cache/tool-' + id + '.png' })
    await close(name,id)
    assert.equal(await win.count(), 0)
    if (id !== 'speed') assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
  }

  await button('Splash').click()
  const skip = windowFor('skip')
  await button('Skip').click({delay:560})
  assert.equal(await button('Skip').getAttribute('aria-pressed'), 'true')
  const handle = skip.locator('header h2').first()
  const at = await handle.boundingBox()
  const box = await skip.boundingBox()
  await page.mouse.move(at.x+25,at.y+12)
  await page.mouse.down()
  await page.mouse.move(at.x+135,at.y+18,{steps:6})
  await page.mouse.up()
  const moved = await skip.boundingBox()
  assert.ok(moved.x > box.x+80)
  await button('Pour').click()
  assert.equal(await skip.isVisible(), true)
  await handle.dblclick()
  assert.equal(await skip.locator('skip-controls').isVisible(), false)
  await launcher(app).choose('skip')
  assert.equal(await skip.locator('skip-controls').isVisible(), true)
  assert.equal(await skip.count(), 1)
  assert.equal(await button('Skip').getAttribute('aria-pressed'), 'true')
  const raised = await skip.boundingBox()
  assert.ok(Math.abs(raised.x - moved.x) <= .5 && Math.abs(raised.y - moved.y) <= .5,
    'window position survives titlebar folding within one device pixel')
  await close('Skip','skip')
  await button('Splash').click()
  const stone = await button('Skip').boundingBox()
  const center = { x: stone.x + stone.width / 2, y: stone.y + stone.height / 2 }
  const noSelection = async () => {
    assert.equal(await skip.count(), 0)
    assert.equal(await button('Splash').getAttribute('aria-pressed'), 'true')
    assert.equal(await dock.locator('[data-holding]').count(), 0)
  }
  // A drag across the dock, an interrupted hold or an OS cancellation
  // must not select a different tool when the contact ends.
  await page.mouse.move(center.x, center.y)
  await page.mouse.down()
  await page.mouse.move(center.x + stone.width, center.y)
  await page.mouse.up()
  await noSelection()
  assert.ok((await button('Skip').boundingBox()).x > stone.x, 'dragging swaps icons without selecting either')
  await button('Skip').press('Shift+ArrowLeft')
  assert.equal((await button('Skip').boundingBox()).x, stone.x)
  await page.mouse.move(center.x, center.y)
  await page.mouse.down()
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await noSelection()
  const client = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await touch('touchStart', center)
    await touch('touchCancel')
    await noSelection()
    await touch('touchStart', center)
    await touch('touchEnd')
    await dock.locator('[data-editor="skip"][aria-pressed="true"]').waitFor()
    assert.equal(await skip.count(), 0)
    await button('Splash').click()
    await touch('touchStart', center)
    await skip.waitFor({ timeout: 5000 })
    await touch('touchEnd')
    assert.equal(await button('Skip').getAttribute('aria-pressed'), 'true')
    assert.equal(await skip.count(), 1)
  } finally {
    await client.detach()
  }

  await button('Pour').press('Shift+Enter')
  const pour = windowFor('pour')
  await pour.waitFor()
  const stacked = await pour.boundingBox()
  assert.ok(stacked.y >= (await skip.boundingBox()).y + 28, 'new tools leave earlier title bars exposed')
  await skip.locator('header h2').first().click()
  await close('Skip','skip')
  assert.deepEqual(await pour.boundingBox(), stacked)
  await close('Pour','pour')
  for (const [name,id] of instruments) {
    const key = id === 'object' ? 'drop' : id
    const before = await app.evaluate(el => el.lab.tool)
    await launcher(app).choose(key)
    const selected = id === 'speed' ? before : name
    assert.equal(await app.evaluate(el => el.lab.tool), selected, 'Apps selects ' + name)
    assert.equal(await windowFor(id).count(),1)
    await windowFor(id).getByRole('button',{name:/^Close /}).first().click()
    assert.equal(await app.evaluate(el => el.lab.tool), selected, 'Closing keeps ' + name)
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
      await show(name)
      const panel = windowFor(id)
      const body = panel.locator('tool-face section')
      await body.waitFor()
      const b = await panel.boundingBox()
      if (width >= 720) {
        assert.ok(b.width >= 600 && b.width > b.height, name + ' should be wide at ' + width)
        const columns = await body.evaluate(el => [...el.querySelectorAll('.primary, .controls')].map(c => c.getBoundingClientRect().left))
        assert.ok(columns[1] > columns[0] + 200, name + ' split layout at ' + width)
      }
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= width + 0.5, name + ' clipped at ' + width)
      const bar = await dock.boundingBox()
      assert.ok(b.y + b.height < bar.y)
      if (width <= 390) assert.ok(b.height <= 0.51 * height)
      const overflow = await body.evaluate((el) => el.scrollWidth - el.clientWidth)
      assert.ok(overflow <= 1, name + ' overflow ' + overflow + ' at ' + width)
      if (width === 320 && name === 'Orbit') {
        await page.setViewportSize({ width, height: 700 })
        const values = await panel.locator('.tool-dials flow-slider[rotary] precise-value')
          .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().bottom))
        const orbit = await panel.boundingBox()
        assert.equal(values.length, 3)
        assert.ok(Math.max(...values) <= orbit.y + orbit.height, 'all three starting values fit under the diagram')
        await page.setViewportSize({ width, height })
      }
      if (width === 320 && name === 'Pour') await page.screenshot({ path: '.cache/tool-phone.png' })
      await close(name,id)
      assert.equal(await panel.count(), 0)
    }
  }
  await page.setViewportSize(start)
  console.log('Tool editors · tap, hold, touch, cancellation, stacking, reuse, folding, drag, keyboard, immediate patterns, object changes, speed and 30 layouts passed')
}
