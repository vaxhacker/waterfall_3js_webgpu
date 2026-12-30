import assert from 'node:assert/strict'

const button = (root, name) => root.getByRole('button', { name, exact: true })
const app = (page, kind) => page.locator('#desktop-cala-' + kind)
const design = page => page.locator('cala-desktop').evaluate(({ state }) => state.design)
const revision = page => page.locator('cala-desktop').evaluate(({ state }) => state.workshop.revision)
const pause = page => page.locator('cala-desktop').evaluate(({ state }) => state.clock.time.paused)

async function activate(page, name, mobile) {
  const opener = button(page, 'Apps')
  if (mobile) {
    await opener.tap()
    await page.getByRole('group', { name: 'Desktop tools' }).getByRole('button', { name }).tap()
  } else {
    await opener.press('ArrowDown')
    const filter = page.getByRole('searchbox', { name: 'Find an app' })
    await filter.fill(name)
    await filter.press('Enter')
  }
  const handle = page.getByRole('group', { name: 'Move ' + name })
  await handle.waitFor()
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  assert(await handle.evaluate(el => el.getRootNode().activeElement === el))
}

async function bytes(page, name) {
  const [item] = await Promise.all([page.waitForEvent('download'), button(page, name).click()])
  const chunks = []
  for await (const chunk of await item.createReadStream()) chunks.push(chunk)
  return Buffer.concat(chunks)
}

function bounds() {
  const host = document.querySelector('cala-desktop').shadowRoot
  const windows = host.querySelectorAll('desktop-window:not([hidden])')
  const issues = []
  const toolbar = host.querySelector('.utilities')
  if (toolbar.scrollWidth > toolbar.clientWidth + 1) issues.push('toolbar')
  for (const element of windows) {
    const r = element.getBoundingClientRect()
    const panel = element.shadowRoot.querySelector('#content')
    if (
      r.x < 0 ||
      r.y < 0 ||
      r.right > innerWidth + 1 ||
      r.bottom > innerHeight + 1 ||
      panel.scrollWidth > panel.clientWidth + 1
    )
      issues.push(element.id)
  }
  return issues
}

// Keep the animated water and selection outline out of this measurement.
// The sheet itself must only paint inside the squares that are turning.
async function watchTiles(sheet, columns, rows) {
  const snapshot = await sheet.locator('canvas').evaluateHandle((canvas, { columns, rows }) => {
    const { width, height } = canvas
    const pixels = () => new Uint32Array(canvas.getContext('2d').getImageData(0, 0, width, height).data.buffer)
    const before = pixels()
    const touched = new Set()
    function sample() {
      if (width !== canvas.width || height !== canvas.height) throw Error('Tile sheet resized during turn')
      const after = pixels()
      const changed = new Set()
      for (let i = 0; i < before.length; i++) {
        if (before[i] === after[i]) continue
        const x = Math.floor(((i % width) * columns) / width)
        const y = Math.floor((Math.floor(i / width) * rows) / height)
        changed.add('ABCDEFGHIJKL'[x] + (y + 1))
      }
      for (const name of changed) touched.add(name)
      return [...changed].sort()
    }
    let frame
    function tick() {
      sample()
      frame = requestAnimationFrame(tick)
    }
    tick()
    return {
      async settled() {
        // Sample every frame, including intermediate angles, for longer
        // than the 164 ms lift. A slow browser can skip frames entirely.
        const start = performance.now()
        do {
          await new Promise(done => requestAnimationFrame(done))
        } while (performance.now() - start < 210)
        return { final: sample(), touched: [...touched].sort() }
      },
      stop: () => cancelAnimationFrame(frame),
    }
  }, { columns, rows })
  return {
    async expect(final, touched = final) {
      const actual = await snapshot.evaluate(watch => watch.settled())
      assert.deepEqual(actual.final, final.slice().sort(), 'Tiles changed after the turn settled')
      assert.deepEqual(actual.touched, touched.slice().sort(), 'Tiles changed during the turn')
    },
    async dispose() {
      await snapshot.evaluate(watch => watch.stop())
      await snapshot.dispose()
    },
  }
}

/** Exercise the installed app. Read the public state, make edits through actual controls. */
export async function calaChecks(page, mobile) {
  const bench = app(page, 'bench')
  await bench.waitFor()
  const first = await design(page)
  const small = await watchTiles(bench.locator('.bench cala-sheet'), 4, 4)
  assert.equal(first.turns[9], 3)
  const tile = bench.locator('[data-n="9"]')
  if (mobile) await tile.tap()
  else {
    await bench.locator('[data-n="0"]').focus()
    for (const key of ['ArrowDown', 'ArrowRight', 'ArrowDown', 'Enter']) await page.keyboard.press(key)
  }
  assert.equal((await design(page)).turns[9], 0)
  assert.equal(await revision(page), 1)
  await small.expect(['B3'])
  await button(page, 'Undo').click()
  assert.deepEqual(await design(page), first)
  await small.expect([], ['B3'])
  await small.dispose()
  await button(page, 'Try a route').click()
  await button(page, 'Hint').click()
  const hint = bench.locator('[data-hint]')
  assert.equal(await hint.count(), 1)
  await hint.click()
  await bench.getByText('Route complete').waitFor()
  await button(page, 'End route').click()
  await button(page, 'Undo').click()

  await activate(page, 'Wall', mobile)
  const wall = app(page, 'wall')
  const large = await watchTiles(wall.locator('.rim cala-sheet'), 12, 8)
  await page.evaluate(() => window.waterfallAutomation.call('cala_turn', { position: 10 }))
  const positions = ['B3', 'F3', 'J3', 'B7', 'F7', 'J7']
  await large.expect(positions)
  await button(page, 'Undo').click()
  await large.expect([], positions)
  await large.dispose()
  await button(wall, 'Show coordinates').click()
  const copies = await wall.locator('.coordinates [data-highlight]').allTextContents()
  assert.equal(copies.length, 6)
  await wall.getByRole('combobox', { name: 'Inlet' }).selectOption({ label: 'West 4' })
  assert.equal((await design(page)).inlet, 36)
  await button(page, 'Undo').click()

  await activate(page, 'Pump', mobile)
  const pump = app(page, 'pump')
  const prior = await pause(page)
  await button(pump, prior ? 'Play' : 'Pause').click()
  assert.notEqual(await pause(page), prior)
  const speed = pump.getByRole('spinbutton', { name: 'Speed' })
  await speed.fill('12')
  await speed.press('Enter')
  assert.equal((await design(page)).speed, 12)
  await button(page, 'Undo').click()
  assert.equal((await design(page)).speed, first.speed)

  await activate(page, 'Glazes', mobile)
  await button(app(page, 'glazes'), 'Juniper').click()
  assert.notDeepEqual((await design(page)).colors, first.colors)
  await activate(page, 'Painter', mobile)
  const paint = app(page, 'painter')
  await button(paint, 'Fourfold').click()
  const easel = paint.locator('.easel')
  if (mobile) await easel.tap()
  else {
    await easel.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
  }
  assert.equal((await design(page)).strokes[0].repeat, true)
  await activate(page, 'Light', mobile)
  await button(app(page, 'light'), 'Twilight').click()
  assert.equal((await design(page)).light, 'Twilight')
  await activate(page, 'Folio', mobile)
  const edited = await design(page)
  await button(page, 'Pin current').click()
  const project = await bytes(page, 'Save project')
  assert.deepEqual(JSON.parse(project.toString()).design, edited)
  const vector = (await bytes(page, 'Save wall SVG')).toString()
  assert.equal((vector.match(/<use /g) || []).length, 96)
  assert(!vector.includes('<script'))
  assert((await bytes(page, 'Loop SVG')).toString().includes('<animate'))
  const picture = await bytes(page, 'Save repeat PNG')
  assert.equal(picture.readUInt32BE(16), 800)
  assert.equal(picture.readUInt32BE(20), 800)
  await button(page, 'Original design').click()
  assert.deepEqual(await design(page), first)
  const input = app(page, 'folio').locator('[data-open=project]')
  await input.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await page.getByText(/Could not open/).waitFor()
  assert.deepEqual(await design(page), first)
  await input.setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: project })
  await page.getByText(/Opened Lemon court/).waitFor()
  assert.deepEqual(await design(page), edited)
  await button(page, 'Undo').click()
  assert.deepEqual(await design(page), first)
  assert.deepEqual(await page.evaluate(bounds), [])
  await button(page, 'Show desktop').click()
  assert.equal(await page.locator('desktop-window:visible').count(), 0)
  const before = await revision(page)
  const { width, height } = page.viewportSize()
  await page.mouse.click(width * 0.55, height * 0.45)
  assert.equal(await revision(page), before)
  await button(page, 'Restore windows').click()
  await app(page, 'folio').waitFor()
  await checkCommands(page, mobile)
}

export async function checkCommands(page, mobile) {
  const call = (key, args = {}) =>
    page.evaluate(([k, a]) => window.waterfallAutomation.call('cala_' + k, a), [key, args])
  const before = await design(page)
  const start = await revision(page)
  const apps = await call('list_apps')
  assert.ok(apps.some(item => item.title === 'WaterfallScript'))
  assert.ok((await call('open_app', { id: 'unknown' })).error)
  assert.ok((await call('select_position', { position: 0 })).error)
  for (const position of [16, 1]) {
    assert.deepEqual(await call('select_position', { position }), { position })
    assert.equal((await call('get_view')).selected.bench, position)
  }
  assert.equal(await revision(page), start)
  await activate(page, 'WaterfallScript', mobile)
  const panel = app(page, 'script')
  const input = panel.getByRole('textbox', { name: 'WaterfallScript' })
  const result = panel.getByRole('status')
  await button(panel, 'Commands').click()
  assert.match(await result.innerText(), /get_status/)
  await input.fill('set_project({title:"Temporary"}); invalid_command()')
  await input.press('Control+Enter')
  assert.ok(await result.evaluate(el => el.hasAttribute('data-error')))
  assert.equal(await revision(page), start)
  const program =
    'let sample = "Browser"; set_project({title:sample}); turn({position:1}); get_status().title'
  await input.fill(program)
  await input.evaluate(el =>
    el.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        ctrlKey: true,
        isComposing: true,
        bubbles: true,
        composed: true,
      }),
    ),
  )
  assert.equal(await revision(page), start)
  await button(panel, 'Run').click()
  assert.equal(JSON.parse(await result.innerText()), 'Browser')
  assert.equal((await design(page)).title, 'Browser')
  assert.equal(await revision(page), start + 1)
  await call('close_app', { id: 'cala-script' })
  await panel.waitFor({ state: 'hidden' })
  await call('open_app', { id: 'cala-script' })
  await input.waitFor()
  assert.equal(await input.inputValue(), program)
  assert.equal(JSON.parse(await result.innerText()), 'Browser')
  await input.fill('sample')
  await input.press('Control+Enter')
  assert.equal(JSON.parse(await result.innerText()), 'Browser')
  await button(panel, 'Reset variables').click()
  await button(panel, 'Run').click()
  assert.ok(await result.evaluate(el => el.hasAttribute('data-error')))
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  assert.deepEqual(await page.evaluate(bounds), [])
  await call('undo')
  assert.deepEqual(await design(page), before)
  assert.equal((await call('get_history')).canRedo, true)
  await call('close_app', { id: 'cala-script' })
}
