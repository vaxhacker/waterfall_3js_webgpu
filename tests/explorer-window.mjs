import assert from 'node:assert/strict'

/** Explorer in the app: its launcher, keys, A/B side and the windows its
 * buttons lead to. tests/explorer.mjs covers what is inside. */
export async function checkExplorerWindow(page) {
  const app = page.locator('cascade-lab')
  const w = page.locator('studio-window#explorer')
  const x = w.locator('settings-explorer')
  const launcher = app.locator('.utilities studio-launch[kind=explorer] button')
  const tab = (name) => x.getByRole('tab', { name, exact: true })
  const item = (id) => x.locator(`[role=treeitem][data-id="${id}"]`)
  const click = (id) => item(id).locator('> .row').click()
  const index = () => app.evaluate((el) => el.lab.index)
  const scene = () => app.evaluate((el) => JSON.stringify(el.editable))
  const edit = (patch) => app.evaluate((el, detail) => el.change(new CustomEvent('tune', { detail })), patch)
  const start = await index()
  const paused = await app.evaluate((el) => {
    const was = el.lab.sim.paused
    el.lab.sim.paused = true
    el.load(el.lab.index)
    return was
  })
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.ready)
  await app.evaluate((el) => el.updateComplete)

  // Changes made before the window was ever opened are there.
  await edit({ flow: 9.5 })
  await page.keyboard.press('y')
  await x.waitFor()
  assert.equal(await launcher.getAttribute('aria-expanded'), 'true')
  assert.equal(await launcher.getAttribute('aria-label'), 'Explorer')
  assert.equal(await w.getByRole('region', { name: 'Explorer', exact: true }).isVisible(), true)
  for (const key of ['ArrowRight', 'ArrowLeft']) {
    await x.getByRole('button', { name: 'Tags', exact: true }).press(key)
    assert.equal(await index(), start, 'Tags must not switch scenes')
    assert.equal(await app.evaluate((el) => el.editable.flow), 9.5, 'the edit survives navigation in Tags')
  }
  await w.getByRole('button', { name: 'Close Explorer' }).press('ArrowRight')
  assert.equal(await index(), start, 'the title bar belongs to the window, too')
  await tab('Changed 1').click()
  await x.getByText('1 setting changed since').click()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await index(), start, 'clicking plain text must not send arrow keys to the scene')
  assert.equal(await app.evaluate((el) => el.editable.flow), 9.5)
  await x.getByRole('button', { name: 'Reset all' }).click()
  await tab('Changed').waitFor()

  // Looking around never edits the scene, moves to another or runs a command.
  const before = await scene()
  await tab('All').click()
  await item('Fluid').focus()
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'm', 'r', 'End', 'Home', ' ', ' '])
    await page.keyboard.press(key)
  await click('Apps')
  await click('Apps › Droplets')
  await tab('All').press('ArrowRight')
  await tab('All').click()
  assert.equal(await index(), start, 'arrow keys stay in the explorer')
  assert.equal(await app.evaluate((el) => el.math), false)
  assert.equal(await scene(), before)

  // A button inside a Simulation folder reaches the scene from here as well.
  await edit({ pi: 3 })
  await click('Motion')
  await click('Motion › Experimental math')
  await x.getByRole('button', { name: 'Restore π' }).click()
  assert.equal(await app.evaluate((el) => el.editable.pi), Math.PI)

  // The open button brings up the owner with the control in focus.
  const open = x.getByRole('button', { name: 'Open Drop size in Droplets' })
  const field = await open.evaluate((el) => el.getRootNode().host.field)
  await open.click()
  const droplets = page.locator('studio-window#droplets')
  await droplets.waitFor()
  await page.waitForFunction((field) => {
    const path = []
    for (let at = document.activeElement; at; at = at.shadowRoot?.activeElement) path.push(at)
    return path.some((el) => el.closest('#droplets')) &&
      path.some((el) => [el.param, el.field, el.dataset?.setting, el.closest('[data-setting]')?.dataset.setting].includes(field))
  }, field)
  await droplets.getByRole('button', { name: /^Close / }).click()

  // Follow an actual result into the picker. A preview must leave all
  // tuning and routing alone. Adding the insert activates the existing row.
  const beforePreview = await scene()
  const mixer = app.locator('studio-window#mixer')
  const search = x.getByLabel('Search settings')
  const mixValue = () => app.evaluate((el) => el.editable.audioFxFallsReverbMix)
  const preview = x.getByRole('button', { name: 'Mixer › Falls › Reverb insert · not in use' })
  await search.fill('falls reverb mix')
  await preview.click()
  const picker = mixer.locator('rack-add face-picker')
  await picker.locator('app-preview reverb-device').waitFor()
  assert.equal(await scene(), beforePreview, 'preview must not change the scene')
  await picker.getByRole('combobox').press('Enter')
  await mixer.locator('rack-device[data-device=Reverb]').waitFor()
  await mixer.getByRole('button', { name: 'Close Channel mixer', exact: true }).click()
  await preview.waitFor({ state: 'detached' })
  const initialMix = await mixValue()
  await x.locator('setting-row').first().getByRole('slider').first().press('ArrowRight')
  assert.equal(await mixValue(), initialMix + 1)
  assert.equal(await index(), start)
  await x.getByRole('tab', { name: /^Changed/ }).click()
  await x.getByRole('button', { name: 'Reset all' }).click()
  await tab('Changed').waitFor()
  await search.fill('falls reverb mix')
  await preview.waitFor()
  await tab('All').click()

  // Each A/B side is compared with its own scene, and Cancel brings back the
  // scene from before the mix together with its changes.
  await edit({ flow: 8.25 })
  await tab('Changed 1').waitFor()
  await app.evaluate((el) => el.openMix(el.lab.index + 1))
  await w.getByText('Editing A').waitFor()
  await tab('Changed 1').waitFor()
  await app.evaluate((el) => { el.lab.crossfader.seek(1); el.syncMix() })
  await w.getByText('Editing B').waitFor()
  await tab('Changed').waitFor()
  await edit({ wind: 3.5 })
  await tab('Changed 1').click()
  assert.deepEqual(await x.locator('setting-row').evaluateAll((rows) => rows.map((row) => row.field)), ['wind'])
  // Save the same two edited scenes from both ends of the crossfader.
  const bookmarks = await app.evaluate(async (el) => {
    const saved = []
    for (const side of [1, 0]) {
      el.lab.crossfader.seek(side)
      el.syncMix()
      await el.updateComplete
      saved.push(el.shadowRoot.querySelector('release-notice').snapshot())
    }
    return saved
  })
  await app.evaluate((el) => el.finishMix('cancel'))
  await page.waitForFunction(() => {
    const el = document.querySelector('cascade-lab').shadowRoot.querySelector('settings-explorer')
    return [...el.changes.keys()].join() === 'flow'
  })
  for (const [i, bookmark] of bookmarks.entries()) {
    await app.evaluate((el, data) => { el.restoreSession(data); el.requestUpdate() }, bookmark)
    await w.getByText(i ? 'Editing A' : 'Editing B').waitFor()
    const changes = () => x.evaluate((el) => [...el.changes.keys()])
    assert.deepEqual(await changes(), i ? ['flow'] : ['wind'])
    await app.evaluate((el, side) => { el.lab.crossfader.seek(side); el.syncMix() }, i)
    await w.getByText(i ? 'Editing B' : 'Editing A').waitFor()
    assert.deepEqual(await changes(), i ? ['wind'] : ['flow'], 'the restored inactive side keeps its preset')
    await x.getByRole('button', { name: 'Reset all' }).click()
    await tab('Changed').waitFor()
    await app.evaluate((el) => el.finishMix('cancel'))
    await tab('Changed 1').waitFor()
    assert.deepEqual(await changes(), ['flow'], 'Cancel restores the original edit and reset point')
  }
  // A performance score sets a mix aside and brings it back as new sides.
  await app.evaluate((el) => { el.openMix(10); el.requestUpdate() })
  await edit({ wind: 3.5 })
  const sides = () => app.evaluate((el) => ['A', 'B'].map((side) => {
    const slot = el.lab.crossfader.slot(side)
    const { flow, wind } = el.loadedScenes.of(slot, slot.settings)
    return [flow, wind]
  }))
  const reference = await sides()
  await app.evaluate(async (el) => {
    const panel = el.shadowRoot.querySelector('score-panel')
    panel.previous = el.lab.json()
    panel.running = true
    panel.dispatchEvent(new CustomEvent('begin-score'))
    await el.updateComplete
    panel.priorAudio = el.lab.audio.enabled
    panel.reduced = el.lab.camera.reducedMotion
    panel.stop('Cancelled')
    await el.updateComplete
  })
  assert.deepEqual(await sides(), reference, 'both sides keep the values they started from')
  await app.evaluate((el) => el.finishMix('cancel'))
  await app.evaluate((el) => el.load(el.lab.index + 1))
  await tab('Changed').waitFor()

  // Escape closes it like its peers, and focus returns to the launcher.
  await search.fill('wind')
  await page.keyboard.press('Escape')
  assert.equal(await search.inputValue(), '')
  await tab('This scene').click()
  await page.keyboard.press('Escape')
  await w.waitFor({ state: 'detached' })
  assert.equal(await launcher.evaluate((el) => el.matches(':focus')), true)
  await app.evaluate((el, [index, paused]) => { el.load(index); el.lab.sim.paused = paused }, [start, paused])
}
