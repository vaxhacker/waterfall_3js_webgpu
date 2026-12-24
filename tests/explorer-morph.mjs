import assert from 'node:assert/strict'

const pinned = ['flow', 'foam', 'ripple']

/** Explorer while one scene turns into another, and Escape after a reload. */
export async function checkExplorerMorph(page) {
  const app = page.locator('cascade-lab')
  const w = page.locator('studio-window#explorer')
  const x = w.locator('settings-explorer')
  const launcher = app.locator('.utilities studio-launch[kind=explorer] button')
  const [index, paused, pins] = await app.evaluate((el, pinned) => {
    const was = localStorage['cascade.pins.v1']
    localStorage['cascade.pins.v1'] = JSON.stringify(pinned)
    el.resizeExplorer({ detail: true })
    return [el.lab.index, el.lab.sim.paused, was]
  }, pinned)
  await launcher.click()
  await x.locator('.panes[data-shape=one]').waitFor()
  const branch = x.locator('[role=treeitem][data-id="~favorites"]')
  if ((await branch.getAttribute('aria-expanded')) !== 'true') await branch.locator('> .row').click()
  const rows = x.locator('[slot="~favorites"] setting-row')
  await rows.nth(2).waitFor()

  // Far enough into a long blend that every frame has other values.
  const morph = async () => {
    await app.evaluate((el) => el.morphTo(el.lab.index + 5, { mode: 'Soft morph', hold: 0, out: 60, in: 60 }))
    await page.waitForFunction(() => document.querySelector('cascade-lab').track.passing === 'leaving')
    await frames(4)
  }
  const frames = (n) => app.evaluate(async (el, n) => {
    for (let base = el.editable; n;) {
      await new Promise(requestAnimationFrame)
      if (el.editable !== base) [base, n] = [el.editable, n - 1]
    }
  }, n)
  const land = async () => {
    await app.evaluate((el) => el.track.hurry())
    await page.waitForFunction(() => {
      const { track, destination } = document.querySelector('cascade-lab')
      return !track.active && destination === null
    })
    await app.evaluate((el) => el.updateComplete)
  }
  const loads = () => x.evaluate(async (el) => { await el.updateComplete; return el.loads })
  const value = () => app.evaluate((el) => el.editable.flow)
  /** The setting whose control has the keyboard. */
  const held = () => page.evaluate(() => {
    let [at, field] = [document.activeElement]
    for (; at; at = at.shadowRoot?.activeElement) if (at.localName === 'setting-row') field = at.field
    return field
  })

  await morph()
  const count = await loads()
  const first = await rows.first().elementHandle()
  const map = rows.first().getByRole('button', { name: /^Map LFO/ })
  await map.click()
  assert.equal(await map.getAttribute('aria-expanded'), 'true', 'Map LFO opens during a morph')
  await frames(3)
  assert.equal(await map.getAttribute('aria-expanded'), 'true', 'and stays open')
  await map.click()
  await rows.nth(1).getByRole('button', { name: /^Unpin / }).click()
  await rows.nth(2).waitFor({ state: 'detached' })
  assert.deepEqual(await rows.evaluateAll((all) => all.map(({ field }) => field)), ['flow', 'ripple'], 'Unpin works during a morph')

  // An arrow key takes over: the blend stops there, and the next one goes on.
  const slider = rows.first().getByRole('slider').first()
  await slider.focus()
  await frames(3)
  assert.equal(await held(), 'flow', 'a morph leaves the keyboard on its slider')
  assert.equal(await first.evaluate((el) => el.isConnected), true, 'the rows of a morph stay the same')
  assert.equal(await loads(), count, 'a morph is no other scene before it arrives')
  const at = await value()
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => !document.querySelector('cascade-lab').track.active)
  const once = await value()
  await page.keyboard.press('ArrowLeft')
  const twice = await value()
  assert.ok(once !== at && twice < once, JSON.stringify([at, once, twice]))
  assert.equal(await held(), 'flow')

  // It also stays there when the next scene arrives. Without it, the scene
  // starts rows of its own, once.
  await morph()
  await slider.focus()
  await land()
  await loads()
  assert.equal(await held(), 'flow', 'the slider keeps the keyboard when a morph arrives')
  await launcher.focus()
  const settled = await loads()
  await morph()
  assert.equal(await loads(), settled)
  await land()
  assert.equal(await loads(), settled + 1, 'the scene that a morph leads to counts once')

  // A tour that cuts to its next scene leaves a slider in the hand.
  for (const width of ['narrow', 'wide']) {
    if (width === 'wide') await x.getByRole('button', { name: 'Make Explorer wide' }).click()
    await app.evaluate((el) => { el.lab.sim.paused = false; el.dispatchEvent(new CustomEvent('open-explorer', { detail: 'flow' })) })
    const grip = x.getByRole('slider', { name: /^Flow rate/ }).first()
    await grip.waitFor()
    await app.evaluate((el) => {
      const settings = structuredClone(el.editable), cut = { scene: 'Hidden Sanctuary', mode: 'Cut', out: 0, in: 0 }
      el.openTour({ name: 'Cuts', loop: true, cues: [3, 30].map((flow, i) => ({ ...cut, hold: i ? 60 : 3, settings: { ...settings, routes: {}, flow } })) })
    })
    await grip.scrollIntoViewIfNeeded()
    const box = await grip.boundingBox(), middle = box.y + box.height / 2
    await page.mouse.move(box.x + box.width * 0.4, middle)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.5, middle, { steps: 3 })
    const holds = () => app.evaluate((el) => [el.tour?.position, [...(el.drivers.above('tour')?.keys() ?? [])].join()])
    assert.deepEqual(await holds(), [0, 'flow'], `${width}: the hand has the slider`)
    const put = await value()
    await page.waitForFunction(() => document.querySelector('cascade-lab').tour?.position === 1)
    await loads()
    assert.deepEqual([await holds(), await value()], [[1, 'flow'], put], `${width}: and still has it after a cut`)
    await page.mouse.move(box.x + box.width * 0.6, middle, { steps: 3 })
    assert.ok(await value() > put, `${width}: the same press moves it on`)
    await page.mouse.up()
    assert.deepEqual(await holds(), [1, ''], `${width}: until it is let go`)
    await app.evaluate((el) => el.stopTour())
  }

  // With the wide window open at the start, Escape closes that one.
  const context = page.context()
  const fresh = await context.browser().newPage({ viewport: page.viewportSize(), storageState: await context.storageState() })
  await fresh.goto(page.url())
  await fresh.waitForFunction(() => document.querySelector('cascade-lab')?.lab?.ready, null, { timeout: 180_000 })
  await fresh.locator('studio-window#explorer:not([narrow])').waitFor()
  await fresh.keyboard.press('Escape')
  await fresh.locator('studio-window#explorer').waitFor({ state: 'detached' })
  assert.equal(await fresh.locator('studio-window#macros').count(), 0, 'Escape opens nothing')
  await fresh.close()

  await launcher.click()
  await w.waitFor({ state: 'detached' })
  await app.evaluate((el, [index, paused, pins]) => {
    if (pins === undefined) delete localStorage['cascade.pins.v1']
    else localStorage['cascade.pins.v1'] = pins
    el.load(index)
    el.lab.sim.paused = paused
  }, [index, paused, pins])
  console.log('Explorer keeps its rows, buttons and keyboard through a morph')
}
