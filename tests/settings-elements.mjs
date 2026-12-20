import assert from 'node:assert/strict'

// Exercise the elements in isolation, apart from the inspector's own state.
export async function checkSettingsElements(page) {
  await page.evaluate(() => {
    const fixture = document.createElement('aside')
    fixture.id = 'settings-fixture'
    fixture.style.cssText = 'position:absolute;left:480px;top:620px;width:232px'
    fixture.events = []
    for (const type of ['tune', 'upstream', 'dismiss', 'map-lfo', 'test-skip', 'hearth-action', 'reset-patterns', 'open-mixer']) {
      fixture.addEventListener(type, ({ target, detail }) => {
        fixture.events.push({ type, detail })
        if (type === 'tune') target.settings = { ...target.settings, ...detail }
      })
    }
    const settings = { ...window.model.defaults, pourLocked: true, pourX: 3, pourZ: 7 }
    for (const name of [
      'pour-controls',
      'splash-controls',
      'mote-controls',
      'fire-controls',
      'skip-controls',
      'river-controls',
      'wet-pattern-controls',
      'master-compressor',
    ]) {
      const panel = document.createElement(name)
      panel.settings = settings
      if (name === 'wet-pattern-controls') {
        const chain = new window.model.Sidechain(() => undefined)
        panel.addEventListener('get-chain', e => e.detail(chain))
      }
      if (name === 'splash-controls' || name === 'skip-controls') panel.inline = true
      fixture.append(panel)
    }
    for (const sidechain of [false, true]) {
      const routes = document.createElement('route-list')
      Object.assign(routes, { sidechain, routes: { flow: 19 }, amounts: { flow: { 16: -0.2 } } })
      fixture.append(routes)
    }
    document.body.append(fixture)
  })
  const fixture = page.locator('#settings-fixture')
  const button = (name, root = fixture) => root.getByRole('button', { name, exact: true })
  const event = () => fixture.evaluate((el) => el.events.at(-1))
  try {
    const pour = fixture.locator('pour-controls')
    const splash = fixture.locator('splash-controls')
    assert.equal(await splash.locator('tool-popover header').count(), 0)
    const lotus = button('Lotus', pour)
    await lotus.press('Enter')
    const { detail } = await event()
    assert.equal(detail.nozzle, 'Fountain')
    assert.deepEqual([detail.pourLocked, detail.pourX, detail.pourZ], [true, 3, 7])
    await pour.evaluate((panel) => (panel.settings = { ...panel.settings, pourX: -4 }))
    assert.equal(await lotus.getAttribute('aria-pressed'), 'true')
    assert.ok(await lotus.evaluate((el) => el.matches(':focus')))
    await lotus.press('Space')
    assert.equal((await event()).detail.pourX, -4)
    await button('Close pour settings').press('Enter')
    assert.equal((await event()).type, 'dismiss')
    await button('Lotus', splash).press('Enter')
    assert.equal((await event()).detail.burstJets, 12)

    const layers = fixture.getByRole('group', { name: 'Particles and fog' })
    await button('Firestorm', layers).click()
    await button('Fireflies', layers).click()
    assert.equal(await layers.locator('[aria-pressed=true]').count(), 2)
    const fire = fixture.locator('fire-controls')
    assert.equal(await button('Campfire', fire).getAttribute('aria-pressed'), 'false')
    const estimates = fire.locator('dl[aria-label="Full burn estimates"]')
    const before = await estimates.innerText()
    await button('Bonfire', fire).press('Enter')
    assert.equal((await event()).detail.fire, true)
    assert.notEqual(await estimates.innerText(), before)
    await button('Crosswind', fire).click()
    assert.equal(await button('Crosswind', fire).getAttribute('aria-pressed'), 'true')
    assert.equal(await fire.evaluate((el) => el.settings.fuelLoad), 1)
    const draft = fire.locator('settings-details[heading="Draft & turbulence"]')
    await draft.locator('summary').press('Enter')
    await draft.getByRole('slider', { name: /Local draft/ }).press('Home')
    assert.deepEqual(await event(), { type: 'tune', detail: { fireDraft: -6 } })
    assert.equal(await button('Crosswind', fire).getAttribute('aria-pressed'), 'false')
    await button('Douse fire', fire).click()
    assert.deepEqual(await event(), { type: 'hearth-action', detail: 'douse' })
    await button('Reset fire sliders', fire).click()
    assert.equal(Object.hasOwn((await event()).detail, 'fire'), false)
    assert.equal(await estimates.innerText(), before)
    assert.ok(await draft.locator('details').evaluate((el) => el.open))
    await button('Relight', fire).press('Enter')
    assert.deepEqual(await event(), { type: 'hearth-action', detail: 'relight' })
    assert.ok(await fire.evaluate((el) => el.scrollWidth <= el.clientWidth))
    const skip = fixture.locator('skip-controls')
    const shapes = skip.getByRole('group', { name: 'Rock shape' })
    const colors = skip.getByRole('group', { name: 'Rock color' })
    assert.equal(await skip.locator('tool-popover header').count(), 0)
    assert.equal(await shapes.locator('button svg').count(), 6)
    assert.equal(await colors.locator('button i').count(), 8)
    assert.ok(await skip.evaluate((el) => el.scrollWidth <= el.clientWidth))
    await button('Wedge', shapes).press('Enter')
    assert.deepEqual((await event()).detail, { skipShape: 'Wedge' })
    assert.equal(await button('Wedge', shapes).getAttribute('aria-pressed'), 'true')
    await button('Jade', colors).click()
    assert.deepEqual((await event()).detail, { skipColor: 'Jade' })
    await button('Left', skip).click()
    assert.equal((await event()).detail.skipEnglish, -75)
    await button('Throw one', skip).press('Space')
    assert.equal((await event()).type, 'test-skip')
    const throws = skip.locator('settings-details[heading="Automatic throws"]')
    await throws.locator('summary').press('Enter')
    await button('Prism storm').click()
    assert.equal((await event()).detail.autoSkip, true)
    assert.equal(await button('Jade', colors).getAttribute('aria-pressed'), 'true')
    assert.equal(await button('Left', skip).getAttribute('aria-pressed'), 'true')
    assert.ok(await throws.locator('details').evaluate((el) => el.open))
    await button('Reset rock skipping').click()
    assert.equal((await event()).detail.autoSkip, false)
    assert.equal(await button('Pebble', shapes).getAttribute('aria-pressed'), 'true')
    assert.equal(await button('Natural', colors).getAttribute('aria-pressed'), 'true')
    assert.equal(await button('Straight', skip).getAttribute('aria-pressed'), 'true')
    await button('Quiet bend').click()
    assert.deepEqual(await fixture.evaluate((el) => el.events.slice(-2).map((e) => e.type)), [
      'tune',
      'upstream',
    ])

    assert.equal(await fixture.locator('route-list button').count(), 3)
    const remove = button('Remove sidechain from Flow rate')
    assert.match(await remove.getAttribute('aria-description'), /^Amount -20%\. .*disconnect.*pink dot/)
    await remove.press('Enter')
    assert.deepEqual(await event(), { type: 'map-lfo', detail: { key: 'flow', bit: 16 } })
    await button('Unmap B from Flow rate').press('Enter')
    assert.deepEqual(await event(), { type: 'map-lfo', detail: { key: 'flow', bit: 2 } })
    const wet = fixture.locator('wet-pattern-controls')
    const reset = button('Reset pattern', wet)
    assert.ok(await reset.isDisabled())
    await button('Dividing cells', wet).press('Enter')
    const seed = await wet.evaluate(el => el.settings.patternSeed)
    assert.ok(await wet.evaluate(el => el.settings.patternMix > 0 && !el.settings.routes.patternGlow))
    await button('Next seed', wet).press('Space')
    assert.equal((await event()).detail.patternSeed, seed + 1)
    await reset.press('Enter')
    assert.equal((await event()).type, 'reset-patterns')
    const music = wet.locator('settings-details[heading="Pattern music"]')
    await music.locator('summary').press('Enter')
    for (const [name, lane] of [['Tide lace', 5], ['Orchid ink', 22], ['Kiln glaze', 12]]) {
      await button(name, music).press('Enter')
      assert.equal(await button(name, music).getAttribute('aria-pressed'), 'true')
      assert.equal(await wet.evaluate(el => el.settings.chainLanes.patternGlow), lane)
      assert.ok(await wet.evaluate(el => Object.values(el.settings.chainLanes).includes(25)))
      assert.equal(await wet.getByRole('meter', { name: 'Pattern trigger' }).count(), 1)
    }
    assert.ok(await wet.evaluate(el => el.scrollWidth <= el.clientWidth))
    await button('Open Mixer', music).press('Space')
    assert.equal((await event()).type, 'open-mixer')
    await button('Undo study', music).press('Enter')
    assert.equal(await wet.evaluate(el => el.settings.patternSeed), seed + 1)
    assert.ok(await wet.evaluate(el => !el.settings.routes.audioSynth))
    await button('Off', wet).press('Enter')
    assert.ok(await reset.isDisabled())
    const glue = fixture.locator('master-compressor')
    const input = glue.getByRole('combobox', { name: 'Bus glue key' })
    for (const [source, slot] of [['Pattern level', 19], ['Pattern trigger', 20], ['Impact trigger', 13]]) {
      await input.selectOption({ label: source })
      assert.equal((await event()).detail.audioGlueSource, slot)
      assert.ok((await input.getAttribute('aria-description')).startsWith(source))
    }
    const banks = fixture.locator('recipe-buttons')
    assert.ok(
      await banks.evaluateAll((elements) => {
        const sheets = elements[0].shadowRoot.adoptedStyleSheets
        return (
          sheets.length &&
          elements.every(
            (el) =>
              el.scrollWidth <= el.clientWidth &&
              sheets.every((sheet) => el.shadowRoot.adoptedStyleSheets.includes(sheet)),
          )
        )
      }),
    )
  } finally {
    await fixture.evaluate((el) => el.remove())
  }
}
