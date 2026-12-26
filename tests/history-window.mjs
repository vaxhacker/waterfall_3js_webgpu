import assert from 'node:assert/strict'

/** Undo, Redo and the History window in the app.
 * tests/edit-history.test.mjs covers the history itself. */
export async function checkHistory(page, picture = async () => {}) {
  const app = page.locator('cascade-lab')
  const settle = () => app.evaluate(async (el) => {
    el.requestUpdate()
    await el.updateComplete
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  })
  /** The last step and what Undo would do, once everything has been recorded. */
  const now = async () => {
    await settle()
    return app.evaluate((el) => {
      const { history } = el.edits, step = history.step(history.line.at)
      return { size: history.size, at: history.line.at, kind: step?.kind, keys: Object.keys(step?.after ?? {}), origin: step?.origin,
        back: history.back(), ahead: history.ahead(), scene: el.lab.index }
    })
  }
  const value = (key) => app.evaluate((el, k) => el.editable[k], key)
  const change = (patch) => app.evaluate((el, detail) => el.change({ detail }), patch)
  /** Steps made by a script have no gesture between them. A click on nothing is one. */
  const between = () => app.evaluate((el) => { el.edits.gesture.serial++ })
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.ready)
  await settle()
  // The sheet draws only the lines in view. What ran before must not fill it.
  await app.evaluate((el) => el.edits.clear())
  const start = await now()

  // A drag on a slider is one step, however many values it passes.
  await app.evaluate((el) => el.openInstrument('pour'))
  const pour = page.locator('studio-window#pour')
  const slider = pour.locator('input[type=range]').first()
  await slider.waitFor()
  await slider.scrollIntoViewIfNeeded()
  assert.equal((await now()).size, start.size, 'opening a window is not a step')
  const base = await app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 }))
  const box = await slider.boundingBox()
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * (0.5 + i * 0.03), box.y + box.height / 2)
  assert.equal((await now()).size, start.size, 'nothing is recorded until the button is up')
  await page.mouse.up()
  let step = await now()
  assert.equal(step.size, start.size + 1, 'one drag is one step')
  const drag = step.at
  assert.equal(step.origin.input, 'Drag')
  assert.equal(step.origin.place, 'Pour')
  assert.ok(step.origin.lasted >= 0)
  const dragged = await app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 }))

  // Undo works with the focus in the slider, and after the window has closed.
  await page.keyboard.press('Control+z')
  assert.equal(await app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 })), base)
  await page.keyboard.press('Control+Shift+z')
  assert.equal(await app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 })), dragged)
  await pour.getByRole('button', { name: /^Close/ }).click()
  await pour.waitFor({ state: 'detached' })
  await app.locator('.dock').getByRole('button', { name: 'Undo', exact: true }).click()
  assert.equal(await app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 })), base)
  await page.keyboard.press('Control+y')
  assert.equal((await now()).at, step.at)
  // The toolbar has the same button.
  await app.locator('.utilities').getByRole('button', { name: 'Undo', exact: true }).click()
  assert.equal((await now()).at, start.at)
  await page.keyboard.press('Control+y')

  // Undo then another edit starts a version. The first one is kept.
  await page.keyboard.press('Control+z')
  await between()
  await change({ mist: 71 })
  const branch = await now()
  assert.deepEqual([branch.size, branch.back], [start.size + 2, start.at])

  // Going through scenes is one step, and undo returns to the edited scene.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  step = await now()
  assert.deepEqual([step.size, step.kind], [branch.size + 1, 'browse'])
  await page.keyboard.press('Control+z')
  assert.deepEqual([(await now()).scene, await value('mist')], [start.scene, 71])
  assert.equal(await app.evaluate((el) => el.loadedScenes.known(el.sceneOwner).mist !== 71), true, 'Reset still knows the scene as it was loaded')

  // A tour or morph that is running is over, then undone, in one press.
  await app.evaluate((el) => el.morphTo(el.lab.index + 3))
  await page.waitForTimeout(250)
  assert.equal(await app.evaluate((el) => el.edited.moving), 'morph')
  await page.keyboard.press('Control+z')
  step = await now()
  assert.deepEqual([step.scene, step.at, await value('mist')], [start.scene, branch.at, 71])
  assert.equal(await app.evaluate((el) => el.edited.moving), undefined)
  await page.keyboard.press('Control+y')
  assert.deepEqual([(await now()).kind, (await now()).scene], ['morph', start.scene + 3])
  await page.keyboard.press('Control+z')

  // Both sides of a mix undo on their own.
  await app.evaluate((el) => el.openMix(el.lab.index + 5))
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.crossfader)
  await settle()
  const pair = await app.evaluate((el) => ['A', 'B'].map((side) => el.lab.crossfader.slot(side).index))
  const side = () => app.evaluate((el) => el.lab.crossfader.side)
  // The mix stays with A until the land of B is there, as it does for the fader.
  await app.evaluate((el) => { el.lab.crossfader.seek(1); el.syncMix() })
  await page.waitForFunction(() => {
    const { crossfader } = document.querySelector('cascade-lab').lab
    return crossfader.side === 'B' && !crossfader.moving
  })
  assert.equal(await side(), 'B')
  const opened = await now()
  assert.deepEqual([opened.kind, opened.back], ['open', undefined], 'B starts with nothing to undo')
  await between()
  await change({ flow: 3 })
  const onB = await now()
  assert.equal(onB.back, opened.at, 'an edit of B follows its own scene')
  // Swap turns the letters round. Each scene keeps its own undo.
  await app.evaluate((el) => el.lab.crossfader.swap())
  assert.equal((await now()).at, onB.at)
  await app.evaluate((el) => el.lab.crossfader.swap())
  await app.evaluate((el) => el.lab.crossfader.seek(0))
  assert.equal((await now()).at, branch.at, 'A stands where it was')
  await app.evaluate((el) => el.lab.crossfader.seek(1))
  await settle()
  await page.keyboard.press('Control+z')
  assert.deepEqual(await app.evaluate((el) => ['A', 'B'].map((side) => el.lab.crossfader.slot(side).index)), pair)
  assert.notEqual(await value('flow'), 3)
  await page.keyboard.press('Control+z')
  assert.equal((await now()).at, opened.at, 'undo never closes the mix')
  await app.evaluate((el) => el.finishMix('cancel'))
  step = await now()
  assert.deepEqual([step.scene, step.at, await value('mist')], [start.scene, branch.at, 71], 'Cancel returns to the step before the mix')

  // Oscillators move the water all the time. None of that is a step, and undo leaves them in phase.
  const quiet = (await now()).size
  await page.waitForTimeout(400)
  assert.equal((await now()).size, quiet, 'a running scene records nothing by itself')

  // A tour that is undone is over, and the edited scene is back.
  await app.evaluate((el) => el.playTour({ name: 'Undo check', loop: false, cues: ['Red Maple Pass', 'Ember Grotto'].map((scene) => ({ scene, hold: 10, mode: 'Soft morph', out: 1, in: 1 })) }))
  await page.waitForTimeout(300)
  assert.equal(await app.evaluate((el) => el.edited.moving), 'tour')
  await page.keyboard.press('Control+z')
  step = await now()
  assert.deepEqual([step.scene, step.at, await value('mist')], [start.scene, branch.at, 71])
  assert.equal(await app.evaluate((el) => el.tour), null)

  // The window: every step is there, and a click goes to it.
  const undo = app.locator('.dock').getByRole('button', { name: 'Undo', exact: true })
  await undo.focus()
  await page.keyboard.press('ArrowDown')
  const w = page.locator('studio-window#history')
  const sheet = w.locator('step-sheet')
  const line = (id) => sheet.locator(`tbody tr[data-id="${id}"]`)
  await sheet.locator('[data-id]').first().waitFor()
  await picture('history')
  const corner = w.locator('size-grip')
  const dimensions = () => w.evaluate(el => [el.offsetWidth, el.offsetHeight])
  const [width, height] = await dimensions()
  await corner.focus()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Shift+ArrowUp')
  assert.deepEqual(await dimensions(), [width - 8, height - 48])
  const handle = await corner.boundingBox()
  await page.mouse.move(handle.x + 8, handle.y + 8)
  await page.mouse.down()
  await page.mouse.move(0, 0, { steps: 4 })
  await page.mouse.up()
  assert.deepEqual(await dimensions(), [320, 320])
  assert.ok(await w.locator('history-browser').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  assert.ok((await sheet.boundingBox()).height > 40, 'there is room for the sheet even with multiple branches')
  assert.equal((await now()).at, branch.at, 'resizing keeps the current step')
  await corner.dblclick()
  assert.deepEqual(await dimensions(), [width, height])
  assert.equal(await sheet.locator('[aria-current=step]').getAttribute('data-id'), String(branch.at))
  const total = (await now()).size
  assert.equal(await sheet.locator('tbody [data-id]').count(), total + 1, 'every step and the start have one line')
  assert.equal(await w.locator('session-list').count(), 0, 'without earlier sessions there is no list')
  const here = (await now()).at
  await line(drag).click()
  assert.equal((await now()).at, here, 'selecting a step leaves the scene alone')
  const goTo = w.getByRole('button', { name: 'Go to', exact: true })
  await goTo.click()
  assert.equal(await app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 })), dragged, 'a step on another version comes back whole')
  assert.equal((await now()).size, total, 'going to a step adds none')

  // The sheet says what happened, and sorts.
  assert.equal(await line(drag).getAttribute('aria-selected'), 'true')
  const cells = await line(drag).locator('td').allInnerTexts()
  assert.match(cells[1], /\d:\d\d:\d\d/, 'times have seconds')
  assert.ok(cells[3] && cells[4] && cells[3] !== cells[4], 'before and after')
  assert.deepEqual([cells[6], cells[8].split(',')[0], cells[11]], ['Pour', 'Drag', 'Now'])
  const numbers = () => sheet.locator('td[data-column=step]').allInnerTexts().then((all) => all.map(Number))
  const down = await numbers()
  assert.deepEqual(down, [...down].sort((a, b) => b - a))
  await sheet.getByRole('button', { name: '#' }).click()
  assert.deepEqual(await numbers(), [...down].reverse())
  await sheet.getByRole('button', { name: '#' }).click()
  await line(branch.at).dblclick()
  assert.equal((await now()).at, branch.at)
  assert.equal(await line(branch.at).getAttribute('aria-selected'), 'true')

  // Morph to a step: it moves, arrives at exactly those settings, and adds nothing.
  const plain = () => app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 }))
  const wanted = (id) => app.evaluate((el, n) => JSON.stringify({ ...el.edits.history.state(n, el.lab.settings), lfoClock: 0 }), id)
  const still = () => page.waitForFunction(() => !document.querySelector('cascade-lab').edited.moving, null, { timeout: 20000 })
  const morph = w.getByRole('button', { name: 'Morph to', exact: true })
  const elsewhere = await app.evaluate((el) => [...el.edits.history.children().values()].flat().find((s) => s.visit.index !== el.lab.index).id)
  for (const id of [drag, elsewhere, branch.at]) {
    const goal = await wanted(id)
    await line(id).click()
    await morph.click()
    assert.equal(await app.evaluate((el) => el.edited.moving), 'morph')
    await still()
    assert.deepEqual([(await now()).at, (await now()).size], [id, total])
    const [a, b] = [await plain(), goal].map((text) => JSON.parse(text))
    assert.deepEqual(Object.keys(b).filter((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key])), [], `morph to step ${id}`)
    assert.equal(await app.evaluate((el) => el.loadedScenes.known(el.sceneOwner).mist !== 71), true, 'Reset knows the scene as it was loaded')
  }
  // Dragging along the timeline selects. A double-click goes.
  const track = w.locator('step-timeline .lanes')
  assert.equal(await track.locator('circle').count(), total + 1)
  const rail = await track.boundingBox()
  await page.mouse.move(rail.x + rail.width * 0.6, rail.y + 9)
  await page.mouse.down()
  await page.mouse.move(rail.x + 1, rail.y + 9, { steps: 5 })
  await page.mouse.up()
  assert.equal(await line(0).getAttribute('aria-selected'), 'true')
  assert.equal((await now()).at, branch.at)

  // A changed setting can be opened where it lives, or in Explorer.
  const settingOf = () => page.evaluate(() => {
    for (let node = document.activeElement, found; ; node = node.shadowRoot.activeElement) {
      found = node?.param ?? node?.field ?? node?.dataset?.setting ?? found
      if (!node?.shadowRoot?.activeElement) return found
      if (found) return found
    }
  })
  const [moved] = await app.evaluate((el, id) => Object.keys(el.edits.history.step(id).after), drag)
  const steps = w.locator('step-details')
  for (const [name, id] of [[/ in Pour$/, 'pour'], [/ in Explorer$/, 'explorer']]) {
    await line(drag).click()
    await steps.getByRole('button', { name }).click()
    const target = page.locator(`studio-window#${id}`)
    await target.waitFor()
    await page.waitForFunction(() => document.querySelector('cascade-lab').shadowRoot.activeElement?.id !== 'history')
    await page.waitForTimeout(700)
    await picture(`history-jump-${id}`)
    assert.equal(await settingOf(), moved, `${id} puts the keys on the setting`)
    await target.getByRole('button', { name: /^Close/ }).click()
    await target.waitFor({ state: 'detached' })
  }
  assert.deepEqual([(await now()).at, (await now()).size], [branch.at, total], 'a jump is not a step')

  // Undo on the way returns to where the morph began.
  const from = await plain()
  await line(elsewhere).click()
  await morph.click()
  await page.waitForTimeout(500)
  await picture('history-morph')
  await page.keyboard.press('Control+z')
  assert.equal(await plain(), from)
  assert.deepEqual([(await now()).at, (await now()).size], [branch.at, total])

  // Arrows only read. Enter goes. The falls stay as they are until then.
  const at = (await now()).at
  await sheet.locator('tbody').focus()
  await page.keyboard.press('End')
  assert.equal((await now()).at, at)
  await page.keyboard.press('Enter')
  assert.equal((await now()).at, 0)

  // A text field keeps its own undo.
  const search = w.getByRole('searchbox', { name: 'Search steps' })
  await search.fill('mist')
  await line(branch.at).waitFor()
  await picture('history-search')
  const before = await now()
  await search.press('Control+y')
  assert.equal((await now()).at, before.at)
  await search.fill('')
  await w.getByRole('button', { name: /^Close/ }).click()
  await w.waitFor({ state: 'detached' })

  // An applied mix is a step from the side that was being edited.
  const scene = () => app.evaluate((el) => JSON.stringify({ ...el.lab.settings, lfoClock: 0 }))
  const alone = await scene()
  await app.evaluate((el) => el.openMix(el.lab.index + 5))
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.crossfader)
  await settle()
  await app.evaluate((el) => { el.lab.crossfader.seek(0.3); el.finishMix('apply') })
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.crossfader)
  await settle()
  while ((await now()).at) await page.keyboard.press('Control+z')
  assert.equal(await scene(), alone, 'undoing an applied mix brings back the scene before it')

  // The app keeps every scene at the listener's own volume. That is no step,
  // and undoing something else must not make a loud scene loud again.
  const own = await app.evaluate(async (el) => {
    const { audio } = el.lab, was = audio.ceiling
    const saved = el.lab.settings.audioLevel, quiet = saved > 20 ? saved - 15 : saved + 15
    audio.ceiling = quiet
    el.edits.look()
    const { size } = el.edits.history
    el.lab.settings = { ...el.lab.settings, audioLevel: quiet }
    el.edits.look()
    const steps = el.edits.history.size - size
    const tune = (detail) => { el.edits.gesture.serial++; el.change({ detail }); el.edits.look() }
    const levels = [], note = () => levels.push(el.lab.settings.audioLevel - quiet)
    tune({ flow: 6 }); el.edits.undo(); note()
    tune({ audioLevel: quiet + 5 }); tune({ flow: 7 }); note()
    el.edits.undo(); note()
    el.edits.undo(); note()
    el.edits.redo(); note()
    audio.ceiling = was
    return { steps, levels }
  })
  assert.deepEqual(own, { steps: 0, levels: [0, 5, 5, 0, 5] })

  // A scene from someone else opens at the listener's volume. Going back to
  // it, or blending into it, must not play it at the level it was saved with.
  const shared = await app.evaluate(async (el) => {
    const { audio } = el.lab, was = audio.ceiling, out = []
    const mark = (name) => { el.edits.look(); out.push([name, !!el.sceneOwner.shared, audio.ceiling]) }
    const own = (index) => { el.edits.gesture.serial++; el.load(index); el.change({ detail: { audioLevel: 20 } }) }
    own(2); mark('own')
    const loud = JSON.parse(el.lab.json()); loud.settings.audioLevel = 95; loud.settings.flow = 7
    el.applyShared(JSON.stringify(loud)); mark('shared')
    const id = el.edits.history.line.at
    own(4); mark('own again')
    el.edits.go(id); mark('back to it')
    el.edits.go(id - 1); mark('before it')
    el.edits.morph(id); const during = audio.ceiling
    el.edits.undo(); mark('morph stopped')
    audio.ceiling = was
    return { out, during }
  })
  assert.deepEqual(shared, { during: 20, out: [
    ['own', false, undefined], ['shared', true, 20], ['own again', false, undefined], ['back to it', true, 20], ['before it', false, undefined],
    ['morph stopped', false, undefined],
  ] })

  // Leave the scene as it was found.
  await app.evaluate((el, id) => el.edits.go(id), start.at)
}

/** The history of a tab outlives a reload. It takes a tab of its own, and
 * starts the app six times. Without `drawn` nothing is drawn, which spares a
 * software adapter minutes for each start. */
export async function checkHistoryReload(context, url, { drawn = true, picture = async () => undefined } = {}) {
  if (!drawn) await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }))
  const errors = []
  const open = async (page, go) => {
    await go(page)
    if (!drawn) {
      // The app looks for graphics once it has its scene. From there on the history can work.
      await page.waitForFunction(() => { const el = document.querySelector('cascade-lab'); return el?.error && el.edits.store })
      await page.evaluate(() => { const el = document.querySelector('cascade-lab'); el.lab.ready = true; el.edits.look() })
    }
    await page.waitForFunction(() => { const el = document.querySelector('cascade-lab'); return el?.edits?.history && el.edits.store && el.lab.ready }, undefined, { timeout: 45_000 })
  }
  const now = (page) => page.evaluate(() => {
    const { edits: { history }, lab } = document.querySelector('cascade-lab')
    const steps = [...history.children().values()].flat().map(({ id, parent, kind, at }) => [id, parent, kind, at]).sort((a, b) => a[0] - b[0])
    const { lfoClock, ...settings } = lab.settings
    return { at: history.line.at, tip: history.line.tip, steps, index: lab.index, settings: JSON.stringify(settings) }
  })
  /** As a hand does it, one gesture for each change. */
  const work = (page) => page.evaluate(async () => {
    const el = document.querySelector('cascade-lab')
    const tune = (detail) => { el.edits.gesture.serial++; el.change({ detail }); el.edits.look() }
    const load = (index) => { el.edits.gesture.serial++; el.load(index); el.edits.look() }
    tune({ flow: 5 })
    tune({ mist: 0.4 })
    load(el.lab.index + 3)
    tune({ flow: 9 })
    tune({ flow: 11 })
    el.edits.undo()
    tune({ mist: 0.7 })
    tune({ mist: 0.9 })
    el.edits.undo()
  })
  const stored = (page) => page.waitForTimeout(700)

  const page = await context.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  let copy
  try {
    await open(page, (p) => p.goto(url))
    assert.equal((await now(page)).steps.length, 0, 'a new tab starts with an empty history')
    await work(page)
    const before = await now(page)
    assert.equal(before.steps.length, 7)
    assert.notEqual(before.at, before.tip)
    await stored(page)
    await open(page, (p) => p.reload())
    assert.deepEqual(await now(page), before, 'a reload returns to the same scene, step and versions')

    // Undo and redo go on from there, and a second reload keeps that too.
    await page.evaluate(() => { const { edits } = document.querySelector('cascade-lab'); edits.redo(); edits.look() })
    const after = await now(page)
    assert.equal(after.at, before.tip)
    // Without a pause: leaving the page stores what is left.
    await open(page, (p) => p.reload())
    assert.deepEqual(await now(page), after, 'the last moment before a reload is kept')

    // A second tab that starts as a copy goes its own way.
    const id = await page.evaluate(() => sessionStorage.getItem('waterfall:history'))
    copy = await context.newPage()
    copy.on('pageerror', (error) => errors.push(error.message))
    await copy.addInitScript((value) => { if (!sessionStorage.getItem('waterfall:history')) sessionStorage.setItem('waterfall:history', value) }, id)
    await open(copy, (p) => p.goto(url))
    assert.deepEqual((await now(copy)).steps, after.steps)
    assert.notEqual(await copy.evaluate(() => sessionStorage.getItem('waterfall:history')), id)
    await copy.evaluate(() => document.querySelector('cascade-lab').edits.clear())
    await stored(copy)
    const copyId = await copy.evaluate(() => sessionStorage.getItem('waterfall:history'))
    assert.ok(copyId && copyId !== id, 'the second tab has its own session after Clear')
    await open(copy, (p) => p.reload())
    assert.equal(await copy.evaluate(() => sessionStorage.getItem('waterfall:history')), copyId, 'the cleared tab keeps its own session on reload')
    const cleared = await now(copy)
    assert.deepEqual([cleared.steps, cleared.settings], [[], after.settings], 'Clear forgets the steps and leaves the scene')
    await copy.close()
    copy = undefined
    await open(page, (p) => p.reload())
    assert.deepEqual(await now(page), after, 'clearing one tab leaves the other alone')
    await picture('history-reloaded', page)
    assert.deepEqual(errors, [])
  } finally {
    await copy?.close()
    await page.close()
  }
}

/** What a tab with a history shows when its page opens again. Nothing is drawn. */
export async function checkHistoryStart(browser, url) {
  const scene = '#p=jkjmwy', tour = '#t=3yus5b'
  const visit = async (check) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } })
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }))
    const page = await context.newPage(), errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    // The app looks for graphics as soon as it has its scene.
    const started = () => page.waitForFunction(() => document.querySelector('cascade-lab')?.error)
    const ready = async () => {
      await started()
      await page.waitForFunction(() => document.querySelector('cascade-lab').edits.store)
      await page.evaluate(() => { const el = document.querySelector('cascade-lab'); el.lab.ready = true; el.edits.look() })
    }
    const work = (index, flow) => page.evaluate(([i, f]) => {
      const el = document.querySelector('cascade-lab')
      el.edits.gesture.serial++
      el.load(i)
      el.edits.look()
      el.edits.gesture.serial++
      el.change({ detail: { flow: f } })
      el.edits.look()
    }, [index, flow])
    const now = () => page.evaluate(() => {
      const { lab, tour: playing, edits: { history } } = document.querySelector('cascade-lab')
      return { index: lab.index, flow: lab.settings.flow, tour: playing?.tour.name, size: history.size }
    })
    const undo = () => page.evaluate(() => document.querySelector('cascade-lab').edits.undo())
    /** Leave and come back with a link, in the same tab. */
    const go = async (hash) => {
      await page.goto('about:blank')
      await page.goto(url + hash)
    }
    try {
      await check({ page, started, ready, work, now, undo, go })
      assert.deepEqual(errors, [])
    } finally {
      await context.close()
    }
  }

  await visit(async ({ page, ready, work, now, undo, go }) => {
    await go(scene)
    await ready()
    const linked = await now()
    assert.notEqual(linked.index, 0)
    await work(7, 9)
    await page.waitForTimeout(600)
    await page.reload()
    await ready()
    assert.deepEqual([(await now()).index, (await now()).flow], [7, 9], 'a reload goes on where it was')
    await go(scene)
    await ready()
    assert.deepEqual([(await now()).index, (await now()).flow], [linked.index, linked.flow], 'a link that is followed again opens its scene')
    await undo()
    assert.deepEqual([(await now()).index, (await now()).flow], [7, 9], 'the steps from before are still there')
  })
  await visit(async ({ page, ready, work, now, go }) => {
    await go(tour)
    await ready()
    const { tour: name } = await now()
    assert.ok(name)
    await page.waitForTimeout(600)
    await page.reload()
    await ready()
    assert.equal((await now()).tour, name, 'a tour link starts its tour after a reload')
    await work(7, 9)
    await page.waitForTimeout(600)
    await page.reload()
    await ready()
    assert.equal((await now()).tour, name)
    assert.ok((await now()).size >= 2, 'the steps from before are still there')
  })
  // While muted, a scene from someone else shows the volume it was saved with. Undo, and going back to a mix with it, keep the listener's own.
  await visit(async ({ page, ready, go }) => {
    await go('')
    await ready()
    const levels = await page.evaluate(async () => {
      const el = document.querySelector('cascade-lab'), { lab, edits } = el, out = []
      const mark = (name) => { edits.look(); out.push([name, !!el.sceneOwner.shared, lab.audio.ceiling]) }
      const own = (index) => { edits.gesture.serial++; el.load(index); el.change({ detail: { audioLevel: 20 } }); edits.look() }
      own(2)
      const loud = JSON.parse(lab.json())
      loud.settings.audioLevel = 95
      el.applyShared(JSON.stringify(loud)); mark('shared')
      edits.gesture.serial++
      el.change({ detail: { audioLevel: 10 } }); mark('quieter')
      edits.undo(); mark('undone')
      el.openMix(4)
      await el.updateComplete
      edits.look()
      lab.crossfader.seek(0.6)
      el.syncMix()
      el.finishMix('apply'); mark('mixed')
      const id = edits.history.line.at
      own(6); mark('own')
      edits.go(id); mark('back to the mix')
      return out
    })
    assert.deepEqual(levels, [
      ['shared', true, 20], ['quieter', true, 10], ['undone', true, 20], ['mixed', true, 20], ['own', false, undefined], ['back to the mix', true, 20],
    ])
  })
  // A slow disk holds up nothing, and what it finds comes too late to replace a choice.
  for (const choose of [false, true]) await visit(async ({ page, started, ready, work, now, undo, go }) => {
    await go('')
    await ready()
    await work(3, 9)
    await page.waitForTimeout(600)
    await page.addInitScript(() => {
      const { open } = IDBFactory.prototype
      IDBFactory.prototype.open = function (...from) {
        const real = open.apply(this, from)
        if (from[0] !== 'waterfall:history') return real
        return {
          get result() { return real.result }, get error() { return real.error },
          set onupgradeneeded(done) { real.onupgradeneeded = done }, set onerror(done) { real.onerror = done },
          set onsuccess(done) { real.onsuccess = () => setTimeout(done, 2500) },
        }
      }
    })
    await page.reload()
    await started()
    assert.equal(await page.evaluate(() => !document.querySelector('cascade-lab').edits.store), true, 'the falls start before the disk answers')
    if (choose) await page.keyboard.press('ArrowRight')
    await ready()
    assert.deepEqual([(await now()).index, (await now()).flow === 9], choose ? [1, false] : [3, true])
    if (!choose) return
    await undo()
    assert.deepEqual([(await now()).index, (await now()).flow], [3, 9], 'undo returns to the scene from before')
  })
}

/** Earlier sessions in the window. Several tabs share one browser. Nothing is drawn. */
export async function checkHistorySessions(browser, url, picture = async () => undefined) {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } })
  await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }))
  const errors = []
  const open = async () => {
    const page = await context.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(url)
    // The app looks for graphics as soon as it has its scene.
    await page.waitForFunction(() => { const el = document.querySelector('cascade-lab'); return el?.error && el.edits.store })
    // Its screen about missing graphics lies over the windows.
    await page.evaluate(() => {
      const el = document.querySelector('cascade-lab')
      el.querySelector('launch-status').remove()
      el.error = ''
      el.lab.ready = true
      el.edits.look()
    })
    return page
  }
  /** Open a scene and give it each flow, as a hand does it. */
  const work = async (page, index, ...flows) => {
    await page.evaluate(([i, all]) => {
      const el = document.querySelector('cascade-lab')
      const make = (change) => { el.edits.gesture.serial++; change(); el.edits.look() }
      make(() => el.load(i))
      for (const flow of all) make(() => el.change({ detail: { flow } }))
    }, [index, flows])
    await page.waitForTimeout(600)
  }
  const now = (page) => page.evaluate(() => {
    const { lab, edits: { history } } = document.querySelector('cascade-lab')
    const { lfoClock, ...settings } = lab.settings
    return { index: lab.index, flow: lab.settings.flow, size: history.size, at: history.line.at, kind: history.step(history.line.at)?.kind, settings: JSON.stringify(settings) }
  })
  const show = async (page) => {
    await page.evaluate(() => document.querySelector('cascade-lab').openInstrument('history'))
    const w = page.locator('studio-window#history')
    await w.locator('step-sheet tbody [data-id]').first().waitFor()
    const list = w.locator('session-list'), rows = list.locator('tbody tr')
    return {
      w, list, rows, sheet: w.locator('step-sheet'),
      cells: () => rows.evaluateAll((all) => all.map((row) => [...row.cells].map((cell) => cell.textContent.trim()))),
      steps: () => w.locator('step-sheet tbody [data-id]').evaluateAll((all) => all.map((row) => row.dataset.id)),
      go: w.getByRole('button', { name: 'Go to', exact: true }),
    }
  }
  /** As when someone comes back to this tab. */
  const back = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  try {
    const first = await open()
    await work(first, 7, 9, 11)
    const left = await now(first)
    const alone = await show(first)
    assert.equal(await alone.list.count(), 0, 'the first session has no list')
    await first.close()

    const page = await open()
    await work(page, 3, 5)
    const mine = await now(page)
    const at = await show(page)
    await at.rows.nth(1).waitFor()
    await picture('sessions', page)
    const [here, old, ...more] = await at.cells()
    assert.deepEqual(more, [])
    assert.deepEqual([here[0], here[2], old[2]], ['This session', '2', '3'])
    assert.match(old[0], /^(Today|Yesterday), \d+:\d\d/)
    assert.ok(old[1].length > 3 && old[1] !== here[1], old[1])
    assert.equal(await at.rows.nth(0).getAttribute('aria-selected'), 'true')

    // A click shows its steps. The scene stays.
    await at.rows.nth(1).click()
    await at.sheet.locator('[data-state=Last]').waitFor()
    assert.deepEqual(await at.steps(), ['3', '2', '1', '0'])
    assert.equal(await at.rows.nth(1).getAttribute('aria-selected'), 'true')
    assert.equal((await now(page)).settings, mine.settings)
    await picture('sessions-old', page)

    // Going to a step of it, also to the last one, is a step of this session.
    await at.go.click()
    let after = await now(page)
    assert.deepEqual([after.index, after.flow, after.settings], [7, 11, left.settings])
    assert.deepEqual([after.size, after.kind], [mine.size + 1, 'session'])
    assert.deepEqual(await at.steps(), ['3', '2', '1', '0'], 'the list stays for the next one')
    await at.sheet.locator('tbody [data-id="2"]').dblclick()
    after = await now(page)
    assert.deepEqual([after.flow, after.size], [9, mine.size + 2])
    await at.w.getByRole('button', { name: 'Undo', exact: true }).click()
    await at.w.getByRole('button', { name: 'Undo', exact: true }).click()
    assert.deepEqual([(await now(page)).at, (await now(page)).settings], [mine.at, mine.settings], 'Undo returns to this session')
    await at.rows.nth(0).click()
    await at.sheet.locator('[data-state=Now]').waitFor()
    assert.equal((await at.steps()).length, mine.size + 3)

    // The keys choose too.
    await at.list.locator('tbody').press('ArrowDown')
    await at.sheet.locator('[data-state=Last]').waitFor()

    // Another tab at work is in the list, and cannot be cleared from here.
    const other = await open()
    await work(other, 5, 2)
    await back(page)
    await at.rows.nth(2).waitFor()
    assert.match((await at.cells())[1][0], /^Another tab, /)
    const clear = at.w.getByRole('button', { name: /^Clear( all steps)?$/ })
    await at.rows.nth(1).click()
    await page.waitForFunction(() => document.querySelector('cascade-lab').shadowRoot.querySelector('#history instrument-view').shadowRoot
      .querySelector('history-browser').past?.history.size === 2)
    assert.equal(await clear.count(), 0)
    await other.close()
    await clear.waitFor()
    assert.match((await at.cells())[1][0], /^(Today|Yesterday), /, 'the list knows that the tab is closed')

    // Clear forgets the session on show, and no other.
    await clear.click()
    await clear.click()
    await at.rows.nth(2).waitFor({ state: 'detached' })
    assert.deepEqual((await at.cells()).map((row) => row[2]), [String(mine.size + 2), '3'])
    assert.equal(await at.rows.nth(0).getAttribute('aria-selected'), 'true')
    assert.equal((await now(page)).size, mine.size + 2)

    // A record that makes no sense is not there. One that breaks when it is opened is gone then.
    await page.evaluate(() => new Promise((done, fail) => {
      const request = indexedDB.open('waterfall:history', 1)
      request.onerror = () => fail(request.error)
      request.onsuccess = () => {
        const write = request.result.transaction(['sessions'], 'readwrite'), rows = write.objectStore('sessions')
        rows.put({ id: 'odd', used: 1 })
        rows.put({ id: 'broken', used: 1, began: 1, root: { scene: 'Nowhere', loaded: {} }, summary: { steps: 4, scenes: ['Nowhere'], last: 1, bytes: 9 } })
        write.oncomplete = () => { request.result.close(); done() }
      }
    }))
    await back(page)
    await at.rows.nth(2).waitFor()
    await at.rows.filter({ hasText: 'Nowhere' }).click()
    await at.rows.nth(2).waitFor({ state: 'detached' })
    await at.sheet.locator('[data-state=Now]').waitFor()

    // On a phone everything fits side to side.
    await page.setViewportSize({ width: 390, height: 844 })
    await at.rows.nth(1).click()
    await at.sheet.locator('[data-state=Last]').waitFor()
    await picture('sessions-phone', page)
    const wide = await at.w.locator('history-browser').evaluate((el) => [el, ...el.shadowRoot.querySelectorAll('session-list, .below, step-details')].map((node) => node.scrollWidth - node.clientWidth))
    assert.ok(wide.every((over) => over <= 0), `${wide}`)
    assert.ok((await at.list.boundingBox()).height > 80)

    // Clearing the last one takes the list away.
    await clear.click()
    await clear.click()
    await at.list.waitFor({ state: 'detached' })
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
}
