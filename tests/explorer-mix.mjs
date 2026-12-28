import assert from 'node:assert/strict'

const focused = (page) => page.evaluate(() => {
  let at = document.activeElement
  while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement
  return at?.ariaLabel
})

/** Past the middle Explorer edits the other scene. The control in use keeps
 * the keyboard, and a drag stays a drag. */
async function staysInUse(page, { app, x, mine, button, mix }) {
  const start = (position, more = {}) => app.evaluate((el, [position, more]) => {
    Object.assign(el.lab.crossfader, more).seek(position)
    el.syncMix()
  }, [position, more])
  const side = (name) => x.evaluate((el, name) => new Promise((done, fail) => {
    const late = setTimeout(() => fail(Error(`never edits ${name}`)), 8000)
    const look = () => {
      const lab = document.querySelector('cascade-lab').lab
      if (lab.crossfader.side !== name || el.base !== lab.crossfader.active.settings) return requestAnimationFrame(look)
      clearTimeout(late)
      void el.updateComplete.then(() => requestAnimationFrame(done))
    }
    look()
  }), name)
  const fader = mine('Scene crossfader')
  /** The settings that the tree lists for a scene, and those it counts. */
  const rows = () => x.evaluate((el) => {
    const fields = (node) => node.field ? [node.field] : (node.children ?? []).flatMap(fields)
    return Object.fromEntries(el.shadowRoot.querySelector('tree-view').nodes
      .filter(({ id }) => id === '~scene' || id === '~changed')
      .map((node) => [node.id, { count: node.count, fields: fields(node).sort() }]))
  })
  const tune = (detail) => app.evaluate((el, detail) => el.change(new CustomEvent('tune', { detail })), detail)

  // An edit in A only, and what the tree lists for each scene at rest.
  const search = x.getByLabel('Search settings')
  await search.focus()
  await start(0.6, { loop: false, coverage: undefined, mode: 'Soft morph' })
  await side('B')
  await page.waitForTimeout(200)
  const listed = { B: await rows() }
  await start(0.4)
  await side('A')
  await page.waitForTimeout(200)
  const plain = await rows()
  const [edited, was] = await app.evaluate((el, taken) => Object.entries(el.editable)
    .find(([key, value]) => ['hemp', 'shrubs', 'grass', 'smoke', 'embers', 'steam', 'autumn', 'leafFall'].includes(key) && typeof value === 'number' && !taken.includes(key)),
  [...plain['~scene'].fields, ...plain['~changed'].fields, ...listed.B['~scene'].fields, ...listed.B['~changed'].fields])
  await tune({ [edited]: was + 1 })
  await page.waitForTimeout(200)
  listed.A = await rows()
  for (const branch of ['~scene', '~changed']) assert.ok(listed.A[branch].fields.includes(edited), `${branch} has ${edited}`)

  await start(0.49, { loop: false, coverage: undefined, mode: 'Soft morph' })
  await side('A')
  await fader.focus()
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('ArrowRight')
    await x.evaluate((el) => el.updateComplete)
  }
  await side('B')
  assert.equal(await focused(page), 'Scene crossfader', 'arrow keys past the middle')
  assert.equal(await mix('position'), 0.52)
  assert.deepEqual(await rows(), listed.B, 'the tree lists B after arrow keys')

  await start(0.2, { loop: true, seconds: 2 })
  await side('A')
  await button('Start loop').focus()
  await page.keyboard.press('Enter')
  for (const name of ['B', 'A']) {
    await side(name)
    assert.equal(await focused(page), 'Stop sweep', `a loop that reaches ${name}`)
    assert.deepEqual(await rows(), listed[name], `the tree lists ${name} in a loop`)
  }
  await page.keyboard.press('Enter')
  assert.equal(await mix('running'), false)

  await start(0.2, { loop: false, glideMs: 500 })
  await side('A')
  await tune({ [edited]: was })
  await button('Capture settings to B').focus()
  await page.keyboard.press('Enter')
  await side('B')
  assert.equal(await focused(page), 'Capture settings to B')

  await start(0.2)
  await side('A')
  await fader.scrollIntoViewIfNeeded()
  const box = await fader.boundingBox()
  const at = (part) => page.mouse.move(box.x + 10 + part * (box.width - 20), box.y + box.height / 2, { steps: 4 })
  await at(0.2)
  await page.mouse.down()
  await at(0.65)
  await side('B')
  assert.equal(await focused(page), 'Scene crossfader', 'a drag past the middle')
  await app.evaluate((el) => {
    const mix = el.lab.crossfader
    const { follow, seek } = mix
    el.sent = []
    mix.follow = (p) => { el.sent.push('follow'); follow.call(mix, p) }
    mix.seek = (p) => { el.sent.push('seek'); seek.call(mix, p) }
  })
  await at(0.9)
  const sent = await app.evaluate((el) => {
    delete el.lab.crossfader.follow
    delete el.lab.crossfader.seek
    return [...new Set(el.sent)]
  })
  await page.mouse.up()
  assert.deepEqual(sent, ['follow'], 'the rest of the drag glides')
  await start(0.2, { glideMs: 110 })
  await side('A')
}

/** A moving mix draws its fader. The rest waits, and so does everything that
 * is out of sight. */
async function drawsWhatMoves(page, { app, x, mine, theirs, mix }) {
  const count = (owner, run) => owner.evaluate(async (el, ms) => {
    const counts = {}
    const undo = []
    const visit = (at) => {
      if ('requestUpdate' in at) {
        const { update } = at
        at.update = function (changed) { counts[at.localName] = (counts[at.localName] ?? 0) + 1; update.call(this, changed) }
        undo.push(() => delete at.update)
      }
      for (const child of at.shadowRoot?.querySelectorAll('*') ?? []) if (child.shadowRoot) visit(child)
    }
    visit(el)
    const lab = document.querySelector('cascade-lab').lab
    const seen = new Set()
    const end = performance.now() + ms
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame)
      seen.add(lab.crossfader.position)
    }
    for (const put of undo) put()
    return { counts, frames: seen.size }
  }, run)
  const controls = x.locator('mix-controls')
  const panel = page.locator('scene-crossfader')
  if (!await panel.locator('aside').count()) await panel.locator('.options').click()
  // It stays on one side, so no scene changes hands.
  await app.evaluate((el) => {
    const mix = el.lab.crossfader
    mix.loop = true
    mix.seconds = 1
    mix.sweep = { pattern: 'Ping-pong', from: 0, to: 400, delay: 0 }
    mix.play()
    el.syncMix()
  })
  await page.waitForTimeout(300)
  for (const owner of [controls, panel]) {
    const { counts, frames } = await count(owner, 700)
    assert.ok(frames > 3, `the loop moved ${frames} times`)
    assert.ok(counts['mix-fader'] > 3, JSON.stringify(counts))
    assert.deepEqual(Object.keys(counts).sort(), ['ab-slider', 'mix-fader', 'span-slider'], 'only the fader moves')
  }

  const caughtUp = async (why) => {
    await page.waitForFunction(([a, b]) => Math.abs(a.value - b.value) < 0.01,
      [await mine('Scene crossfader').elementHandle(), await theirs('Scene crossfader').elementHandle()], { timeout: 4000 })
      .catch(() => assert.fail(why))
  }
  const hiddenFrom = async (hide, show, why) => {
    await hide()
    await page.waitForTimeout(250)
    const { counts, frames } = await count(controls, 700)
    assert.ok(frames > 3)
    assert.deepEqual(counts, {}, `${why} draws nothing`)
    // Nothing moves now, so only catching up can bring the values back.
    await app.evaluate((el) => {
      const mix = el.lab.crossfader
      mix.stop()
      mix.seek(0.37)
      mix.seconds = 9
      el.syncMix()
    })
    await page.waitForTimeout(100)
    await show()
    await caughtUp(`${why} catches up`)
    assert.equal(Number(await mine('Scene crossfader').inputValue()), 37)
    assert.equal(Number(await mine('Time per pass').inputValue()), 9)
    await app.evaluate((el) => {
      const mix = el.lab.crossfader
      mix.seconds = 1
      mix.play()
      el.syncMix()
    })
  }
  const frame = page.locator('studio-window#explorer')
  const fold = (folded) => frame.evaluate(async (el, folded) => { el.folded = folded; await el.updateComplete }, folded)
  await hiddenFrom(() => fold(true), () => fold(false), 'a folded window')
  const scroll = (top) => x.evaluate((el, top) => el.shadowRoot.querySelector('.settings').scrollTo(0, top), top)
  await page.setViewportSize({ width: 1440, height: 700 })
  await hiddenFrom(() => scroll(1e5), () => scroll(0), 'a folder scrolled away')
  await page.setViewportSize({ width: 1440, height: 1250 })
  // Hiding the interface takes it off the page.
  const hide = (hidden) => app.evaluate(async (el, hidden) => { if (el.hiddenUI !== hidden) el.hide(); await el.updateComplete }, hidden)
  await app.evaluate((el) => { el.lab.crossfader.stop(); el.syncMix() })
  await hide(true)
  await app.evaluate((el) => { el.lab.crossfader.seek(0.21); el.syncMix() })
  await hide(false)
  await mine('Scene crossfader').waitFor()
  await caughtUp('a hidden interface catches up')
  assert.equal(Number(await mine('Scene crossfader').inputValue()), 21)
  await app.evaluate((el) => { el.lab.crossfader.loop = false; el.syncMix() })
  assert.equal(await mix('loop'), false)
}

/** A theme sets type and colors on the glass. They reach every control of the
 * A/B panel, as they did when all of them were in it. */
export async function checkMixThemes(page) {
  const app = page.locator('cascade-lab')
  await app.evaluate((el) => { if (!el.lab.crossfader || el.mixCollapsed) el.openMix() })
  const panel = page.locator('scene-crossfader')
  await panel.waitFor()
  if (!await panel.locator('aside').count()) await panel.locator('.options').click()
  const themes = await app.evaluate(async (el) => {
    const { theme } = el.editable
    el.openInstrument('interface')
    await el.updateComplete
    return { theme }
  })
  const field = page.locator('studio-window#interface').getByLabel('Window theme', { exact: true })
  const names = await field.locator('option').evaluateAll((all) => all.map((el) => el.value))
  assert.ok(names.length > 30)
  const wrong = []
  for (const theme of names) {
    wrong.push(...await app.evaluate(async (el, theme) => {
      el.change(new CustomEvent('tune', { detail: { theme } }))
      await el.updateComplete
      await new Promise(requestAnimationFrame)
      const keys = ['color', 'font-family', 'letter-spacing', '--ui-label', '--ui-detail', '--ui-stroke', '--ui-on-accent', '--ui-muted', '--ui-hover', '--ui-radius']
      const look = (node) => { const style = getComputedStyle(node); return keys.map((key) => style.getPropertyValue(key)) }
      const root = el.shadowRoot.querySelector('scene-crossfader').shadowRoot
      return [...root.querySelectorAll('mix-scene, mix-fader, mix-transport, mix-loop, mix-blend')].flatMap((part) => {
        const own = look(part)
        return look(part.closest('.glass')).flatMap((value, i) => value === own[i] ? [] : [`${theme} ${part.localName} ${keys[i]}: ${own[i]}, not ${value}`])
      })
    }, theme))
  }
  assert.deepEqual(wrong, [])
  await app.evaluate(async (el, { theme }) => {
    el.change(new CustomEvent('tune', { detail: { theme } }))
    el.toggleStudio('interface')
    el.finishMix('cancel')
    await el.updateComplete
  }, themes)
}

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
  // The tree draws only the rows in view. Folders left open push this one out.
  await x.evaluate((el) => { el.open = new Set() })
  const scene = await app.evaluate((el) => JSON.stringify(el.editable))

  // Without a mix the folder says so, and still has its settings.
  await folder.click()
  await x.getByText('No A/B mix is open.').waitFor()
  assert.equal(await x.locator('mix-controls').getByRole('button').count(), 1)
  assert.equal(await x.locator('mix-controls').getByRole('slider').count(), 0)
  // Rows are built as they come into view.
  const twelve = async () => {
    await x.locator('.settings setting-row').nth(11).waitFor({ state: 'attached' })
    assert.equal(await x.locator('.settings setting-row').count(), 12)
  }
  await twelve()
  assert.equal(await app.evaluate((el) => JSON.stringify(el.editable)), scene, 'looking edits nothing')
  // Like the button in the toolbar, Start waits for the first picture.
  const ready = (on) => app.evaluate((el, on) => {
    Object.defineProperty(el.lab, 'ready', on ? { value: true, writable: true } : { get: () => false, set() {}, configurable: true })
    el.requestUpdate()
  }, on)
  await ready(false)
  await app.locator('.mix-launch:disabled').waitFor()
  assert.equal(await button('Start A/B mix').isDisabled(), true)
  await ready(true)
  await button('Start A/B mix').click()
  await panel.waitFor()
  await mine('Scene crossfader').waitFor()
  await twelve()

  // Escape in the scene library leads back to the button that opened it.
  for (const side of ['A', 'B']) {
    await x.locator('mix-controls').getByRole('button', { name: `Choose scene ${side}` }).press('Enter')
    await page.locator('preset-browser').waitFor()
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('cascade-lab').popup)
    assert.match(await focused(page) ?? '', new RegExp(`^Choose scene ${side}`), `the keyboard is back at ${side}`)
  }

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
  await blend.selectOption('zones')
  await x.locator('mix-controls').getByRole('button', { name: 'TOASTER', exact: true }).waitFor()
  await blend.selectOption('Soft morph')
  await x.locator('mix-controls morpheus-device').waitFor()
  await x.locator('mix-controls').getByLabel('Morph shape preset').selectOption('Glass')
  assert.equal(await panel.getByLabel('Warp', {exact:true}).inputValue(), '0')
  assert.equal(await panel.getByLabel('Morph style').inputValue(), 'Soft morph')
  const names = () => app.evaluate((el) => ['A', 'B'].map((side) => el.lab.crossfader.slot(side).index))
  const before = await names()
  await button('Swap scenes').click()
  assert.deepEqual(await names(), before.toReversed())
  await button('Capture settings to B').click()
  assert.equal(await agree('Scene crossfader'), 100)

  await staysInUse(page, { app, x, mine, button, mix })
  await drawsWhatMoves(page, { app, x, mine, theirs, mix })

  // A search for the mix leads to its folder. Others don't bring it up.
  const found = x.getByRole('button', { name: 'A/B mix controls', exact: true })
  for (const query of ['a/b', 'crossfader', 'loop']) {
    await search.fill(query)
    await found.waitFor()
    assert.equal(await folder.count(), 1, `${query} keeps the folder in the tree`)
    await found.click()
    await mine('Scene crossfader').waitFor()
    assert.equal(await search.inputValue(), '')
    assert.equal(await x.evaluate((el) => el.current), 'A/B')
  }
  for (const query of ['whirlpool', 'water']) {
    await search.fill(query)
    await x.locator('.settings setting-row').first().waitFor()
    assert.equal(await found.count(), 0, query)
  }
  await search.fill('')

  // In one column the controls open under a row of their own.
  await page.setViewportSize({ width: 390, height: 844 })
  await x.evaluate((el) => el.updateComplete)
  await search.fill('a/b')
  await found.click()
  await x.locator('[role=treeitem][data-id="A/B#"]:focus').getByText('Mix controls').waitFor()

  // Arrive on the slider before Explorer's next frame. If the row takes the
  // keyboard back, Left closes the folder instead of moving the fader.
  await search.fill('a/b')
  await found.evaluate(async (button) => {
    const root = button.getRootNode()
    const frame = new Promise(requestAnimationFrame)
    button.click()
    await frame
    const folder = root.querySelector('[slot="A/B#"] setting-folder')
    const scene = folder.shadowRoot.querySelector('scene-folder')
    const controls = scene.shadowRoot.querySelector('mix-controls')
    await controls.shadowRoot.querySelector('mix-fader').focusSlider()
    await new Promise(requestAnimationFrame)
  })
  assert.ok(await mine('Scene crossfader').evaluate((el) => el.matches(':focus')), 'the arriving slider keeps focus')
  await page.keyboard.press('Shift+ArrowLeft')
  assert.equal(await agree('Scene crossfader'), 11)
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
