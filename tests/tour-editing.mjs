import assert from 'node:assert/strict'

const tour = {
  name: 'Three falls', loop: false, cues: [
    { scene: 'Multnomah Falls', hold: 8, mode: 'Soft morph', out: 1, in: 1, keepVolume: true },
    { scene: 'Victoria Falls', hold: 10, mode: 'Fade', out: .5, in: 1.5 },
    { scene: 'Latourell Falls', hold: 8, mode: 'Cut', out: 1, in: 1 },
  ],
}

/** One gesture is one step, the marker stays where the edit was, and the keys
 * stay in the editor. Each check starts from a fresh one. */
export async function checkTourEditing(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1320, height: 840 })
  const el = page.locator('#editing')
  const strip = el.locator('tour-sequence')
  const button = name => el.getByRole('button', { name, exact: true })
  const clip = n => strip.locator('.clip').nth(n - 1)
  const status = () => el.locator('.tour-status').textContent().then(text => text.trim())
  const read = () => el.evaluate(e => ({ steps: e.past.length, cue: e.activeCue, offset: Math.round(e.offset * 100) / 100, cues: e.draft.cues, name: e.draft.name }))
  const settle = () => page.evaluate(() => new Promise(r => { let n = 6; const next = () => n-- ? requestAnimationFrame(next) : r(); next() }))
  const focused = () => el.evaluate(e => {
    let at = e.shadowRoot.activeElement
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement
    return at && !at.disabled ? at.getAttribute('aria-label') ?? at.textContent.trim() : null
  })
  const resting = () => el.evaluate(e => e.shadowRoot.activeElement?.className === 'desk')
  const middle = async part => {
    const box = await part.boundingBox()
    return [box.x + box.width / 2, box.y + box.height / 2]
  }
  const fresh = async () => {
    await page.evaluate(tour => {
      document.querySelector('#editing')?.remove()
      const e = document.createElement('tour-editor')
      e.id = 'editing'
      e.settings = window.model.defaults
      e.style.cssText = 'position:fixed;left:20px;top:20px;width:1240px;z-index:99'
      window.model.updateWindowStyle(e.style, e.settings)
      e.open(tour)
      e.plays = []
      for (const name of ['play-tour-at', 'tour-playback', 'choose-tour-scene']) e.addEventListener(name, event => e.plays.push(event.detail))
      document.body.append(e)
    }, tour)
    await el.locator('.cue').waitFor()
    await settle()
  }
  const stored = await page.evaluate(() => localStorage.getItem('cascade.tours.v1'))
  const failures = []
  const check = async (name, run) => {
    try {
      await fresh()
      await run()
    } catch (error) {
      failures.push(`${name}: ${error.message.split('\n').slice(0, 6).join(' ')}`)
    }
  }
  try {
    await check('a slider drag is one step', async () => {
      await button('Next scene').click()
      const { steps } = await read()
      const [x, y] = await middle(el.getByLabel('Transition balance'))
      await page.mouse.move(x - 60, y)
      await page.mouse.down()
      await page.mouse.move(x + 60, y, { steps: 30 })
      await page.mouse.up()
      assert.equal((await read()).steps, steps + 1)
      await button('Undo tour edit').click()
      assert.deepEqual((await read()).cues, tour.cues)
    })
    await check('a held arrow is one step, two taps are two', async () => {
      const slider = el.getByRole('slider', { name: 'Warp', exact: true })
      const { steps } = await read()
      await slider.focus()
      for (let i = 0; i < 12; i++) await page.keyboard.down('ArrowRight')
      await page.keyboard.up('ArrowRight')
      assert.equal((await read()).steps, steps + 1)
      await slider.press('ArrowRight')
      assert.equal((await read()).steps, steps + 2)
    })
    await check('one Lead-in button uses the tour name, including after a rename, undo and redo', async () => {
      const name = el.getByLabel('Tour name'), toggle = button('Lead-in'), fields = el.locator('tour-intro')
      const title = () => el.evaluate(e => e.draft.intro)
      const middleY = part => el.locator(part).boundingBox().then(({ y, height }) => y + height / 2)
      const checkRow = async () => {
        const follow = await middleY('follow-action')
        for (const part of ['.tour-status', '.meta .wait'])
          assert.ok(Math.abs(await middleY(part) - follow) < 1, `${part} shares the Follow action row`)
      }
      assert.equal(await el.locator('input[type=text]').count(), 1)
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
      assert.equal(await fields.count(), 0)
      await checkRow()
      const timeline = await middleY('tour-sequence')
      await toggle.press('Space')
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
      assert.equal((await title()).text, tour.name)
      assert.equal(await fields.locator('input').count(), 0)
      assert.equal((await read()).steps, 1)
      assert.match(await status(), /Unsaved/)
      await checkRow()
      assert.equal(await middleY('tour-sequence'), timeline, 'turning on Lead-in leaves the timeline in place')
      assert.ok(Math.abs(await middleY('tour-intro') - await middleY('follow-action')) < 1)
      await fields.getByText('Lost Kingdom').click()
      await el.locator('tour-intro[open]').waitFor()
      await checkRow()
      assert.ok(await middleY('tour-intro') > await middleY('follow-action'))
      await fields.getByRole('button', { name: 'Trailhead' }).click()
      await fields.getByLabel('Position').selectOption('Bottom left')
      assert.equal((await read()).steps, 3)
      const original = { text: tour.name, style: 'trail', place: 'Bottom left', size: 'Medium', hold: 8 }
      assert.deepEqual(await title(), original)
      await name.fill('')
      assert.ok(await fields.getByRole('button', { name: 'Show now' }).isDisabled())
      await name.pressSequentially('After rain')
      await name.press('Tab')
      assert.equal((await read()).steps, 4)
      assert.deepEqual(await title(), { ...original, text: 'After rain' })
      await button('Undo tour edit').click()
      assert.deepEqual([await title(), await name.inputValue()], [original, tour.name])
      await button('Redo tour edit').click()
      assert.deepEqual([await title(), await name.inputValue()], [{ ...original, text: 'After rain' }, 'After rain'])
      await name.fill('Cancel this')
      await name.press('Escape')
      assert.equal((await title()).text, 'After rain')
      await button('Play tour').click()
      const played = await el.evaluate(e => e.plays.at(-1).tour)
      assert.equal(played.intro.text, 'After rain')
      await button('Save').click()
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cascade.tours.v1'))[0])
      assert.equal(saved.intro.text, 'After rain')
    })
    await check('a phone fits Style and the follow choices side by side', async () => {
      await el.evaluate(e => { e.style.width = '360px' })
      const timeline = async () => (await strip.boundingBox()).y
      const before = await timeline()
      await button('Lead-in').click()
      assert.equal(await timeline(), before)
      const style = await el.locator('tour-intro summary').boundingBox()
      const choices = await el.getByRole('group', { name: 'Follow action' }).boundingBox()
      assert.ok(style.x + style.width <= choices.x)
      assert.ok(Math.abs(style.y + style.height / 2 - choices.y - choices.height / 2) < 1)
    })
    await check('switching off drops the title and switching back on reuses the style with the current name', async () => {
      const toggle = button('Lead-in'), fields = el.locator('tour-intro')
      await toggle.click()
      await fields.locator('summary').click()
      await fields.getByRole('button', { name: 'Midnight Motel' }).click()
      await fields.getByLabel('Time').selectOption('4 seconds')
      await toggle.click()
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
      assert.equal(await fields.count(), 0)
      assert.deepEqual(await el.evaluate(e => e.draft), tour)
      await button('Undo tour edit').click()
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
      await button('Redo tour edit').click()
      await button('Play tour').click()
      assert.equal(await el.evaluate(e => 'intro' in e.plays.at(-1).tour), false)
      await button('Save').click()
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cascade.tours.v1')).find(t => t.name === 'Three falls'))
      assert.equal('intro' in saved, false)
      await el.getByLabel('Tour name').fill('Fresh start')
      await toggle.click()
      assert.deepEqual(await el.evaluate(e => e.draft.intro), { text: 'Fresh start', style: 'motel', size: 'Medium', hold: 4 })
    })
    await check('the style and the follow action that are set already leave Undo and Redo alone', async () => {
      const fields = el.locator('tour-intro'), follow = el.locator('follow-action')
      await button('Lead-in').click()
      await fields.getByText('Lost Kingdom').click()
      await fields.getByRole('button', { name: 'Trailhead' }).click()
      await button('Undo tour edit').click()
      const steps = () => el.evaluate(e => [e.past.length, e.future.length]), before = await steps()
      assert.equal(before[1], 1)
      await fields.getByRole('button', { name: 'Lost Kingdom' }).click()
      await follow.getByRole('button', { name: 'Stop', exact: true }).click()
      assert.deepEqual(await steps(), before)
      await button('Redo tour edit').click()
      assert.equal(await el.evaluate(e => e.draft.intro.style), 'trail')
    })
    await check('Tab off a slider ends its step', async () => {
      await el.getByLabel('Transition 1').selectOption('Match')
      const { steps } = await read()
      const lane = el.getByRole('slider', { name: /Lane/ }).first()
      await lane.focus()
      await page.keyboard.press('Tab')
      assert.equal(await el.evaluate(e => !!e.gesture), false)
      for (const value of [1, 2]) await el.getByLabel('Arriving landmark').selectOption({ index: value })
      assert.equal((await read()).steps, steps + 2)
    })
    await check('Escape cancels a held slider and the rest is one step', async () => {
      const [x, y] = await middle(el.getByLabel('Transition balance'))
      const { steps } = await read()
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 40, y, { steps: 5 })
      await page.keyboard.press('Escape')
      assert.deepEqual((await read()).cues, tour.cues)
      await page.mouse.move(x + 90, y, { steps: 9 })
      await page.mouse.up()
      assert.equal((await read()).steps, steps + 1)
    })
    await check('a trim out and back leaves nothing', async () => {
      const { steps } = await read()
      const before = await status()
      const [x, y] = await middle(clip(2).locator('.trim'))
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 40, y, { steps: 5 })
      await page.mouse.move(x, y, { steps: 5 })
      await page.mouse.up()
      const after = await read()
      assert.deepEqual([after.steps, after.cues, await status()], [steps, tour.cues, before])
    })
    await check('a zoomed trim follows the pointer', async () => {
      await clip(3).click()
      await button('Zoom in').click()
      await settle()
      await strip.locator('nav').evaluate(n => { n.scrollLeft = n.scrollWidth })
      const scale = (await strip.locator('.track').boundingBox()).width / 28
      const [x, y] = await middle(clip(3).locator('.trim'))
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x - 30, y)
      // Holding still, or creeping, must not go on trimming.
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(x - 30 - i, y)
        await settle()
      }
      const [edge] = await middle(clip(3).locator('.trim'))
      assert.ok(Math.abs(edge - (x - 40)) < 2, `edge ${edge}, pointer ${x - 40}`)
      await page.mouse.up()
      const { hold } = (await read()).cues[2]
      assert.ok(Math.abs(hold - (8 - 40 / scale)) < .05, `hold ${hold}`)
    })
    await check('keys stay in the editor when a button switches off', async () => {
      await button('Next scene').focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Enter')
      await settle()
      assert.equal(await resting(), true)
      await page.keyboard.press('Enter')
      assert.deepEqual(await el.evaluate(e => e.plays), [], 'One Enter too many does nothing')
      await button('Move cue 3 earlier').click()
      await button('JSON').click()
      const typed = '{"half": "typed"'
      await el.getByLabel('Tour JSON').fill(typed)
      await button('Undo tour edit').focus()
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('Enter')
        await settle()
      }
      assert.equal(await resting(), true)
      assert.equal(await el.getByLabel('Tour JSON').inputValue(), typed)
      await button('JSON').click()
      await button('JSON').click()
      await el.getByLabel('Tour JSON').focus()
      await page.keyboard.press('Escape')
      await settle()
      assert.equal(await resting(), true)
    })
    await check('Undo after a checkbox', async () => {
      const box = el.getByLabel('Wait for presenter on cue 1')
      await box.click()
      assert.equal((await read()).cues[0].wait, true)
      await box.press('Control+z')
      assert.deepEqual((await read()).cues, tour.cues)
    })
    await check('Undo and Redo return to the edited scene', async () => {
      await clip(2).click()
      await el.getByLabel('Hold seconds 2').fill('5')
      await el.getByLabel('Hold seconds 2').press('Enter')
      await clip(1).click()
      await button('Undo tour edit').click()
      assert.equal((await read()).cue, 1)
      await clip(1).click()
      await button('Redo tour edit').click()
      const { cue, cues } = await read()
      assert.deepEqual([cue, cues[1].hold], [1, 5])
    })
    await check('Undo of a trim or a move returns to that scene', async () => {
      const [x, y] = await middle(clip(3).locator('.trim'))
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x - 40, y, { steps: 4 })
      await page.mouse.up()
      await clip(1).click()
      await button('Undo tour edit').click()
      assert.equal((await read()).cue, 2)
    })
    await check('Saving one opened file leaves the other alone', async () => {
      const second = { ...tour, name: 'File B' }
      await el.evaluate((e, [a, b]) => { e.replace(a); e.replace(b) }, [{ ...tour, name: 'File A' }, second])
      await button('Save').click()
      await button('Undo tour edit').click()
      assert.equal((await read()).name, 'File A')
      await el.evaluate((e, tour) => e.open(tour), second)
      assert.equal((await read()).name, 'File B')
    })
    await check('a longer hold keeps the exit selected', async () => {
      await button('Edit Fade after scene 2').click()
      await el.getByLabel('Hold seconds 2').fill('14')
      await el.getByLabel('Hold seconds 2').press('Enter')
      assert.equal(await strip.locator('.join[aria-pressed=true]').count(), 1)
      assert.equal((await read()).offset, 15)
    })
    await check('a swipe keeps a typed name', async () => {
      await el.getByLabel('Tour name').fill('Typed on a phone')
      await el.locator('.desk').evaluate(e => {
        for (const type of ['pointerdown', 'pointercancel']) e.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch' }))
      })
      assert.equal((await read()).name, 'Typed on a phone')
    })
    await check('Save says when edited JSON was left out', async () => {
      await button('JSON').click()
      const text = el.getByLabel('Tour JSON')
      await text.fill((await text.inputValue()).replace('Three falls', 'Four falls'))
      assert.equal(await status(), 'Import tour to use the edited JSON.')
      await button('Save').click()
      assert.match(await status(), /without the edited JSON/)
      await button('Import tour').click()
      assert.equal((await read()).name, 'Four falls')
      await button('JSON').click()
      const { steps } = await read()
      await button('Import tour').click()
      assert.equal((await read()).steps, steps, 'text left as it was')
      await button('JSON').click()
      await text.fill('{')
      await button('Import tour').click()
      assert.doesNotMatch(await status(), /Error/)
      await text.press('Escape')
      assert.match(await status(), /^3 scenes/)
    })
    await check('Undo after Save is unsaved', async () => {
      await button('Move cue 1 later').click()
      await button('Save').click()
      await button('Undo tour edit').click()
      assert.match(await status(), /Unsaved/)
      await button('Redo tour edit').click()
      assert.match(await status(), / Saved/)
      await el.evaluate((e, tour) => e.open(tour), tour)
      assert.deepEqual((await read()).cues, tour.cues, 'The original opens again')
    })
    await check('Play at the very end starts over', async () => {
      await strip.getByLabel('Tour playhead', { exact: true }).press('End')
      await button('Play tour').click()
      const [{ index, offset }] = await el.evaluate(e => e.plays)
      assert.deepEqual([index, offset], [0, 0])
    })
    await check('a cued tour has not started, and Pause edits what is on screen', async () => {
      await el.evaluate(e => {
        e.open({ ...e.draft, name: 'Cued' })
        e.player = { tour: e.draft, position: 0, entering: true, progress: .7 }
        e.touring = e.draft
        e.cued = e.playing = true
        e.linked = e.draft
        e.linkedDraft = e.draft
        e.inspecting = false
      })
      await settle()
      await page.waitForTimeout(150)
      assert.equal(await strip.locator('.live').evaluate(e => e.style.left), '0%')
      await button('Play tour').waitFor()
      await el.evaluate(e => {
        e.cued = false
        Object.assign(e.player, { entering: false, position: 1, progress: .25 })
      })
      await button('Pause tour').waitFor()
      await el.evaluate(e => { e.paused = true })
      await button('Resume tour').waitFor()
      const { cue, offset } = await read()
      assert.deepEqual([cue, offset], [1, 3])
      await el.evaluate(e => { e.paused = false })
      await clip(3).click()
      await button('Pause tour').click()
      await el.evaluate(e => { e.paused = true })
      await settle()
      assert.equal((await read()).cue, 2, 'A scene picked meanwhile stays picked')
    })
    await check('zoom moves nothing below the strip and keeps names in view', async () => {
      const top = async () => (await el.locator('.placement').boundingBox()).y
      const before = await top()
      await clip(2).click()
      for (let i = 0; i < 3; i++) await button('Zoom in').click()
      await settle()
      assert.equal(await top(), before)
      // This browser hides its scroll bars, so ask for the reserved one by name.
      assert.equal(await strip.locator('nav').evaluate(n => getComputedStyle(n).overflowX), 'scroll')
      const nav = await strip.locator('nav').boundingBox()
      await strip.locator('nav').evaluate(n => { n.scrollLeft += 700 })
      await settle()
      const name = await clip(2).locator('.caption').boundingBox()
      assert.ok(name.x >= nav.x && name.x < nav.x + 20, JSON.stringify({ name, nav }))
      const scroll = await strip.locator('nav').evaluate(n => n.scrollLeft)
      assert.ok(scroll > 0)
      await button('JSON').click()
      await button('JSON').click()
      await settle()
      assert.ok(await strip.locator('nav').evaluate(n => n.scrollLeft > 0), 'the strip comes back at the marker')
    })
    await check('the grip takes the focus along', async () => {
      const [x, y] = await middle(clip(1).locator('.grip'))
      const [to] = await middle(clip(3))
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(to + 60, y, { steps: 6 })
      await page.mouse.up()
      await settle()
      assert.equal(await focused(), 'Edit scene 3 · Multnomah Falls')
    })
    assert.deepEqual(failures, [])
    console.log('Tour editing: one step per gesture, zoomed trims, focus, JSON, Save, pause and zoom passed')
  } finally {
    await page.evaluate(value => {
      document.querySelector('#editing')?.remove()
      if (value === null) localStorage.removeItem('cascade.tours.v1')
      else localStorage.setItem('cascade.tours.v1', value)
    }, stored)
    await page.setViewportSize(size)
  }
}
