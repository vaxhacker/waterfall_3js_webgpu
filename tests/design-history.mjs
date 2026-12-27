import assert from 'node:assert/strict'

// A complete horizontal drag should undo in one step, keeping the edit
// made just before it. Use the paused toolbar fixture's real scene history.
export async function checkDesignHistory(app, page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const settle = () => app.evaluate(async el => {
    await el.updateComplete
    await document.fonts.ready
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  })
  const read = () => app.evaluate(el => {
    const { textureScale, relief, lipPlan, lipRocks, lipFoam } = el.lab.settings
    return { textureScale, relief, lipPlan, lipRocks, lipFoam }
  })
  const dragAndUndo = async (target, key) => {
    await target.scrollIntoViewIfNeeded()
    await settle()
    const before = await read(), position = await target.getAttribute('aria-description')
    const { x, y, width, height } = await target.boundingBox()
    const left = Math.round(x + width / 2), top = Math.round(y + height / 2)
    await page.mouse.move(left, top)
    await page.mouse.down()
    try {
      await page.mouse.move(left + 32, top, { steps: 4 })
    } finally { await page.mouse.up() }
    await settle()
    const moved = await read()
    assert.notEqual(moved[key], before[key])
    assert.deepEqual(moved, { ...before, [key]: moved[key] })
    assert.notEqual(await target.getAttribute('aria-description'), position)
    await target.press('Control+z')
    await settle()
    assert.deepEqual(await read(), before, key + ' restores the complete edit in one step')
    assert.equal(await target.getAttribute('aria-description'), position)
  }

  await app.evaluate(el => {
    el.explorerOpen = false
    el.lab.sim.paused = true
    el.canvas = el.shadowRoot.querySelector('canvas')
    el.lab.ready = true
    el.choosePreset(1)
    window.addEventListener('keydown', el.key)
  })
  try {
    await app.evaluate(el => el.openInstrument('textures'))
    const profile = app.locator('studio-window#textures').getByRole('group', { name: 'Surface profile' })
    await profile.press('Home')
    await profile.press('ArrowUp')
    assert.equal((await read()).relief, 1.01)
    await dragAndUndo(profile, 'textureScale')

    await app.evaluate(el => {
      el.toggleStudio('textures', false)
      return el.openInstrument('designer')
    })
    const designer = app.locator('studio-window#designer waterfall-designer')
    await designer.getByRole('tab', { name: 'Rapids' }).click()
    await designer.getByRole('button', { name: 'Split chute' }).click()
    const split = (await read()).lipPlan
    assert.ok(split)
    const rock = designer.getByRole('button', { name: 'Rock 3', exact: true })
    await rock.press('ArrowUp')
    const custom = (await read()).lipPlan
    assert.equal(custom.length, 61)
    assert.notEqual(custom, split)
    await dragAndUndo(rock, 'lipPlan')
  } finally {
    await app.evaluate(el => { window.removeEventListener('keydown', el.key); el.lab.ready = false })
  }
}
