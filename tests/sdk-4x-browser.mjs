import assert from 'node:assert/strict'

const button = (root, name) => root.getByRole('button', { name, exact: true })
const desk = async (page) =>
  page.evaluate(() => {
    const d = window.fourXSimulator
    return {
      game: d.game,
      step: d.history.cursor.at,
      selection: [d.system, d.planet],
      point: d.bridge.position(d.system),
    }
  })
async function open(page, title) {
  await button(page, 'Apps').click()
  const launcher = page.getByRole('dialog', { name: 'Apps' })
  await launcher.getByLabel('Find an app').fill(title)
  await launcher.getByRole('button').filter({ hasText: title }).first().click()
  await page.getByRole('region', { name: title, exact: true }).waitFor()
}

export async function fourXChecks(page, mobile) {
  await page.waitForFunction(() => window.fourXSimulator?.bridge.position(0))
  const start = await desk(page)
  assert.ok(start.game.observer)
  const wallpaper = page.locator('canvas#wallpaper')
  const choose = async (x, y) => {
    if (mobile && (await page.evaluate(() => navigator.maxTouchPoints > 0))) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
  }
  await choose(start.point.x, start.point.y)
  const system = page.locator('#desktop-system')
  await system.locator('canvas').waitFor()
  await system.locator('[data-planet="1"]').click()
  const orbit = page.locator('#desktop-orbit')
  await orbit.locator('canvas').waitFor()
  await button(orbit, 'Sun lock').click()
  const after = await desk(page)
  assert.deepEqual(after.game, start.game)
  assert.deepEqual(after.selection, [start.selection[0], 1])
  assert.deepEqual(after.point, start.point)
  await button(orbit, 'Close Planet Orbit').click()
  await button(system, 'Close Star System').click()
  await wallpaper.focus()
  await page.keyboard.press('+')
  await page.waitForFunction((old) => window.fourXSimulator.bridge.position(0).scale > old, 1.1)
  await page.keyboard.press('Home')
  await open(page, 'Garrisons')
  const forces = page.locator('#desktop-garrisons')
  await forces.getByLabel('Proposed soldiers').fill('10000')
  assert.equal((await desk(page)).step, 0)
  await button(forces, 'Set garrison').click()
  const placed = await desk(page)
  assert.equal(placed.game.systems[start.selection[0]].planets[1].troops[0], 10000)
  await button(forces, 'Close Garrisons').click()
  await button(page, 'Simulation').click()
  const time = page.locator('#desktop-time')
  await button(time, 'Advance one month').click()
  const trial = await desk(page)
  assert.equal(trial.game.turn, 1)
  assert.ok(trial.game.factions[0].credits < 0)
  await button(time, 'Close Simulation').click()
  await button(page, 'Undo').click()
  assert.deepEqual((await desk(page)).game, placed.game)
  await button(page, 'Undo').click()
  assert.deepEqual((await desk(page)).game, start.game)
  await button(page, 'Redo').click()
  assert.deepEqual((await desk(page)).game, placed.game)
  await page.evaluate(() => window.fourXSimulator.automation.run('set_treasury({faction:0, credits:3000})'))
  assert.equal((await desk(page)).game.factions[0].credits, 3000)
  await button(page, 'History').click()
  const history = page.locator('#desktop-history')
  await history.locator('[data-step="' + trial.step + '"]').click()
  await button(history, 'Go to step ' + trial.step).click()
  assert.deepEqual((await desk(page)).game, trial.game)
  await button(history, 'Close History').click()
  await open(page, 'Event Viewer')
  const events = page.locator('#desktop-events')
  await events
    .getByText(/ran a deficit in credits/)
    .first()
    .waitFor()
  assert.ok(await events.locator('row-table').isVisible())
  await button(events, 'Close Event Viewer').click()
  await open(page, 'Empires')
  const editor = page.locator('#desktop-factions')
  const empire = editor.locator('input[type="text"]').first()
  await empire.fill('New Horizons')
  await empire.press('Enter')
  assert.equal((await desk(page)).game.factions[0].name, 'New Horizons')
  await button(editor, 'Close Empires').click()
  await page.keyboard.press('Control+z')
  assert.deepEqual((await desk(page)).game, trial.game)
  await open(page, 'Experiments')
  const experiments = page.locator('#desktop-experiments')
  await button(experiments, '1 year').click()
  const apply = experiments.getByRole('button', { name: /Apply forecast to/ })
  await apply.waitFor()
  assert.deepEqual((await desk(page)).game, trial.game)
  await apply.click()
  assert.equal((await desk(page)).game.turn, 13)
  await button(experiments, 'Close Experiments').click()
  await button(page, 'Undo').click()
  assert.deepEqual((await desk(page)).game, trial.game)
  await open(page, 'Galaxy Files')
  const files = page.locator('#desktop-files')
  const downloaded = page.waitForEvent('download')
  await button(files, 'Save simulation').click()
  const file = await downloaded
  assert.match(file.suggestedFilename(), /^4XSimulator-.*\.json$/)
  await page.evaluate(() => window.fourXSimulator.automation.run('advance({steps:3})'))
  assert.equal((await desk(page)).game.turn, 4)
  await files.getByLabel('Load simulation').setInputFiles(await file.path())
  await page.waitForFunction(() => window.fourXSimulator.game.turn === 1)
  assert.deepEqual((await desk(page)).game, trial.game)
  await button(files, 'Close Galaxy Files').click()
  const ids = await page.evaluate(() => window.fourXSimulator.desktop.apps.map((a) => a.id))
  assert.ok(ids.length >= 25)
  for (const id of ids) {
    await page.evaluate((id) => window.fourXSimulator.open(id), id)
    const box = await page.locator('#desktop-' + id).boundingBox()
    assert.ok(box && box.x >= -1 && box.x + box.width <= page.viewportSize().width + 1, id + ' should fit')
    await page.evaluate((id) => window.fourXSimulator.desktop.close(id), id)
  }
  assert.deepEqual((await desk(page)).game, trial.game)
  console.log(
    '4XSimulator',
    mobile ? 'phone' : 'desktop',
    ids.length,
    'apps, orbital views, debt, history branches and Event Viewer passed',
  )
}
