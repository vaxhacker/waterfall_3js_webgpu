import assert from 'node:assert/strict'

/** The A/B folder of Explorer beside the A/B panel, in the app. Both have the
 * same controls and neither may lag behind the other. */
export async function checkExplorerMix(page) {
  const app = page.locator('cascade-lab')
  const x = page.locator('studio-window#explorer settings-explorer')
  const panel = page.locator('scene-crossfader')
  const search = x.getByLabel('Search settings')
  const folder = x.locator('[role=treeitem][data-id="A/B"] > .row')
  const mine = (name) => x.locator('mix-controls').getByRole('slider', { name, exact: true })
  const theirs = (name) => panel.getByRole('slider', { name, exact: true })
  const button = (name) => x.locator('mix-controls').getByRole('button', { name, exact: true })
  /** One of these as the mix has it, or a list of them. */
  const mix = (...names) => app.evaluate((el, names) => {
    const { loop, running, position, seconds, glideMs, mode, coverage = null, sweep: { pattern, from, to } } = el.lab.crossfader
    const now = { loop, running, position, seconds, glideMs, mode, coverage, pattern, from, to }
    return names.length === 1 ? now[names[0]] : names.map((name) => now[name])
  }, names)
  /** Both places say the same, once each of them has drawn. */
  const agree = async (name, why) => {
    const handle = [await mine(name).elementHandle(), await theirs(name).elementHandle()]
    await page.waitForFunction(([a, b]) => a.value === b.value, handle).catch(() => {})
    assert.equal(await mine(name).inputValue(), await theirs(name).inputValue(), why ?? name)
    return Number(await mine(name).inputValue())
  }
  const set = (slider, value) => slider.evaluate((el, value) => {
    el.value = value
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, String(value))

  const size = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 1250 })
  const opened = await app.evaluate(async (el) => {
    const was = el.explorerOpen
    if (!was) el.toggleExplorer()
    await el.updateComplete
    return was
  })
  await x.waitFor()
  const scene = await app.evaluate((el) => JSON.stringify(el.editable))

  // Without a mix the folder says so, and still has its settings.
  await folder.click()
  await x.getByText('No A/B mix is open.').waitFor()
  assert.equal(await x.locator('mix-controls').getByRole('button').count(), 1)
  assert.equal(await x.locator('mix-controls').getByRole('slider').count(), 0)
  const settings = () => x.locator('.settings setting-row').evaluateAll((rows) => rows.map((row) => row.field))
  assert.equal((await settings()).length, 12)
  assert.equal(await app.evaluate((el) => JSON.stringify(el.editable)), scene, 'looking edits nothing')
  await button('Start A/B mix').click()
  await panel.waitFor()
  await mine('Scene crossfader').waitFor()
  assert.equal((await settings()).length, 12)

  // The fader, with the keyboard and with a real drag from each side.
  await mine('Scene crossfader').press('Shift+ArrowRight')
  assert.equal(await agree('Scene crossfader'), 10)
  await theirs('Scene crossfader').press('Shift+ArrowRight')
  assert.equal(await agree('Scene crossfader'), 20)
  for (const [own, to] of [[mine, 0.6], [theirs, 0.3]]) {
    const slider = own('Scene crossfader')
    await slider.scrollIntoViewIfNeeded()
    const box = await slider.boundingBox()
    const at = (part) => page.mouse.move(box.x + 10 + part * (box.width - 20), box.y + box.height / 2, { steps: 4 })
    await at(Number(await slider.inputValue()) / 100)
    await page.mouse.down()
    await at(to)
    assert.ok(Math.abs(await agree('Scene crossfader', 'during a drag') - to * 100) < 3)
    await page.mouse.up()
    assert.ok(Math.abs(await agree('Scene crossfader', 'after a drag') - to * 100) < 3)
  }

  // Loops: each pattern, its range, and the button in both places.
  const pattern = x.getByLabel('Loop pattern')
  const options = await pattern.locator('option').evaluateAll((all) => all.map((el) => el.value).filter(Boolean))
  assert.equal(options.length, 5)
  for (const name of options) {
    await pattern.selectOption(name)
    assert.deepEqual(await mix('loop', 'pattern'), [true, name])
    assert.equal(await panel.getByLabel('Loop pattern').inputValue(), name)
  }
  await mine('Loop start').press('PageUp')
  await theirs('Loop end').press('PageDown')
  assert.deepEqual(await mix('from', 'to'), [50, 950])
  for (const own of [mine, theirs]) {
    assert.equal(await own('Loop start').getAttribute('aria-valuenow'), '5')
    assert.equal(await own('Loop end').getAttribute('aria-valuenow'), '95')
  }
  await button('Start loop').click()
  await panel.getByRole('button', { name: 'Stop sweep', exact: true }).waitFor()
  await panel.getByRole('button', { name: 'Stop sweep', exact: true }).click()
  await button('Start loop').waitFor()
  assert.equal(await mix('running'), false)
  await pattern.selectOption('')

  // Times and glide are drawn in both places, though they change no picture.
  await panel.locator('.options').click()
  for (const [name, value, read] of [
    ['Time per pass', 7.5, 'seconds'], ['Fader glide', 250, 'glideMs']]) {
    await set(mine(name), value)
    assert.equal(await mix(read), value)
    assert.equal(await agree(name), value)
    await set(theirs(name), value * 2 > 30 ? 40 : 3)
    assert.equal(await agree(name), await mix(read))
  }
  await pattern.selectOption('Restart')
  await set(mine('Loop delay'), 2)
  assert.equal(await agree('Loop delay'), 2)
  await pattern.selectOption('')

  // Every blend, with the settings of the second scene in one place only.
  const blend = x.getByLabel('Morph style')
  for (const [value, coverage, mode] of [['Cascade morph', undefined, 'Cascade morph'], ['Match', undefined, 'Match'],
    ['through', 'through', 'Match'], ['zones', 'zones', 'Match'], ['Soft morph', undefined, 'Soft morph']]) {
    await blend.selectOption(value)
    assert.deepEqual(await mix('coverage', 'mode'), [coverage ?? null, mode])
    assert.equal(await panel.getByLabel('Morph style').inputValue(), value)
    assert.equal(await x.locator('mix-controls morph-controls').count(), coverage ? 0 : 1)
    assert.equal(await x.locator('mix-controls zone-sends').count(), 0)
  }
  const names = () => app.evaluate((el) => ['A', 'B'].map((side) => el.lab.crossfader.slot(side).index))
  const before = await names()
  await button('Swap scenes').click()
  assert.deepEqual(await names(), before.toReversed())
  await button('Capture settings to B').click()
  assert.equal(await agree('Scene crossfader'), 100)

  // The search names the controls and lands on their folder.
  for (const [query, label] of [['glide', 'A/B mix · Fader glide'], ['loop', 'A/B mix · Loop pattern, Loop range, Loop delay'],
    ['crossfader', 'A/B mix · Scene crossfader'], ['a/b', 'A/B mix controls']]) {
    await search.fill(query)
    const found = x.getByRole('button', { name: label, exact: true })
    await found.waitFor()
    assert.equal(await folder.count(), 1, `${query} keeps the folder in the tree`)
    await found.click()
    await mine('Scene crossfader').waitFor()
    assert.equal(await search.inputValue(), '')
    assert.equal(await x.evaluate((el) => el.current), 'A/B')
  }
  await search.fill('whirlpool')
  await x.locator('.settings setting-row').first().waitFor()
  assert.equal(await x.locator('.settings').getByRole('button', { name: /^A\/B mix/ }).count(), 0)
  await search.fill('')

  // In one column the controls open under a row of their own.
  await page.setViewportSize({ width: 390, height: 844 })
  await x.evaluate((el) => el.updateComplete)
  await search.fill('glide')
  await x.getByRole('button', { name: 'A/B mix · Fader glide', exact: true }).click()
  await x.locator('[role=treeitem][data-id="A/B#"]').getByText('Mix controls').waitFor()
  await mine('Scene crossfader').press('Shift+ArrowLeft')
  assert.equal(await agree('Scene crossfader'), 90)
  const wide = await x.locator('mix-controls').evaluate((el) => {
    const { right } = el.getBoundingClientRect()
    return [el, ...el.shadowRoot.querySelectorAll('mix-scene, mix-fader, mix-transport, mix-loop, mix-blend')]
      .flatMap((part) => [...part.shadowRoot.querySelectorAll('button, select, input, ab-slider')])
      .filter((node) => node.getBoundingClientRect().right > right + 1).map((node) => node.outerHTML.slice(0, 80))
  })
  assert.deepEqual(wide, [], 'nothing sticks out of a narrow Explorer')
  await page.setViewportSize({ width: 1440, height: 1250 })

  // A kept mix has no panel. Explorer still drives it.
  await panel.getByRole('button', { name: 'Keep mix', exact: true }).click()
  await panel.waitFor({ state: 'detached' })
  await mine('Scene crossfader').press('Home')
  assert.equal(await mix('position'), 0)
  await app.evaluate((el) => el.openMix())
  await panel.getByRole('button', { name: 'Cancel', exact: true }).click()
  await x.getByText('No A/B mix is open.').waitFor()
  await app.evaluate((el, opened) => { if (!opened) el.toggleExplorer() }, opened)
  await page.setViewportSize(size)
}
