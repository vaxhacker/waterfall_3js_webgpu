import assert from 'node:assert/strict'

/** A private MIDI device, both in the chain and in its own window. */
export async function pianoRollChecks(page, mobile, picture = async () => {}) {
  assert.deepEqual(await page.evaluate(() => {
    const { shell, launcher, controls } = window.waterfallMusic
    return [
      shell.shortcuts.includes('roll'),
      launcher.apps.some(({ id, title }) => id === 'roll' || title === 'Piano Roll'),
      '@open.roll' in controls.devices.host.commands,
    ]
  }), [false, false, false], 'No Piano Roll shortcut, launcher entry or global command')
  await page.evaluate(async () => {
    const { project, sequence, desktop } = window.waterfallMusic
    sequence.clock(120, 16)
    sequence.setKey(undefined)
    while (project.tracks.midi.length < 2) project.addMidiTrack()
    sequence.selectChannel(1)
    sequence.setNotes(1, undefined)
    for (let i = 1; i <= 16; i++) sequence.setStep(1, i, { velocity: 0 })
    sequence.setStep(1, 1, { note: 60, velocity: 100, gate: 100 })
    await desktop.open('midi')
  })
  const chain = page.locator('midi-channel-mixer music-track-chain')
  const pitches = (channel = 1) => page.evaluate(n => window.waterfallMusic.sequence.score(n).notes.map(hit => hit.note), channel)
  const row = chain.locator('rack-device[data-device="roll"]')
  const gridNotes = root => root.locator('roll-grid').evaluate(grid => grid.notes.map(n => [n.at, n.note, n.length, n.velocity]))
  const button = (root, name) => root.getByRole('button', { name, exact: true })
  assert.deepEqual(await pitches(), [60], 'PX is already playing on this track')
  assert.equal(await button(chain, 'Piano Roll').count(), 0)
  await button(chain, 'Add device').click()
  const picker = chain.getByRole('dialog', { name: /^Add a device to/ })
  await picker.getByRole('combobox', { name: 'Search devices' }).fill('piano roll')
  await picker.getByRole('treeitem', { name: 'Piano Roll', exact: true }).click()
  assert.deepEqual(await gridNotes(picker.locator('app-preview piano-roll')), [], 'The picker also shows a blank grid')
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.hasRoll(1)), false, 'Preview adds nothing')
  await picker.getByRole('button', { name: /^Add Piano Roll to/ }).click()
  await picker.waitFor({ state: 'hidden' })
  assert.deepEqual(await gridNotes(row), [], 'The new grid contains no PX notes')
  await button(row, 'Open Piano Roll in its own window').click()
  const guest = page.locator('desktop-window[data-guest] rack-device[data-device="roll"]')
  const roll = guest.locator('piano-roll')
  const surface = roll.locator('svg.surface')
  await surface.waitFor()
  assert.equal(await page.locator('piano-roll').count(), 1, 'Only the window draws the editor')
  await page.evaluate(() => {
    const { sequence, desktop } = window.waterfallMusic
    sequence.selectChannel(2)
    desktop.close('midi')
  })
  await chain.waitFor({ state: 'detached' })
  assert.equal(await roll.locator('roll-grid').evaluate(grid => grid.track), 1)
  const notes = () => page.evaluate(() => window.waterfallMusic.sequence.written(1).notes.map(n => [n.at, n.note, n.length, n.velocity]))
  /** Where a time and a pitch are on the page. */
  const spot = (at, note) => roll.locator('roll-grid').evaluate((grid, [at, note]) => {
    const { left, top } = grid.getBoundingClientRect()
    return { x: left + grid.keys + grid.x(at), y: top + grid.ruler + grid.y(note) + grid.row / 2 }
  }, [at, note])
  const settle = () => roll.locator('roll-grid').evaluate(async grid => { await new Promise(requestAnimationFrame); await grid.updateComplete })
  const drag = async (from, to, options = {}) => {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down(options)
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2)
    await page.mouse.move(to.x, to.y)
    await page.mouse.up(options)
    await settle()
  }
  const choose = async (name, label) => {
    await roll.getByLabel(name, { exact: true }).click()
    await roll.locator('music-dropdown').filter({ has: page.getByRole('option') }).getByRole('option', { name: label, exact: true }).click()
    await settle()
  }
  await settle()
  assert.deepEqual(await notes(), [])
  assert.deepEqual(await gridNotes(roll), [])
  assert.deepEqual(await pitches(), [60], 'Opening and detaching preserve upstream notes')
  assert.deepEqual(await roll.locator('header').evaluate(header => header.querySelectorAll('button,input').length), 0)
  await picture('1-empty')

  // A click draws one note as long as the last one. A drag to the side sets the length.
  await drag(await spot(4.5, 64), await spot(4.5, 64))
  assert.deepEqual(await notes(), [[4, 64, 1, 100]])
  assert.deepEqual(await gridNotes(roll), await notes())
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.hasRoll(2)), false, 'No device on the selected neighbour')
  assert.deepEqual(await pitches(), [60, 64], 'The drawn note plays alongside PX')
  await page.evaluate(() => window.waterfallMusic.sequence.setStep(1, 1, { note: 62 }))
  await settle()
  assert.deepEqual(await pitches(), [62, 64], 'Upstream changes still reach the output')
  assert.deepEqual(await gridNotes(roll), [[4, 64, 1, 100]], 'PX stays out of the editable notes')
  const power = button(guest, 'Piano Roll power')
  await power.click()
  assert.deepEqual(await pitches(), [62], 'Bypass silences only this device')
  await power.click()
  await settle()
  assert.deepEqual(await pitches(), [62, 64])
  await picture('1-overlay')
  await checkRollDisplay(roll)
  await drag(await spot(8.5, 67), await spot(11.9, 67))
  assert.deepEqual((await notes()).at(-1), [8, 67, 4, 100])
  // By its middle a note moves, by its end it gets longer.
  await drag(await spot(10, 67), await spot(12, 65))
  assert.deepEqual((await notes()).at(-1), [10, 65, 4, 100])
  await drag({ ...await spot(14, 65), x: (await spot(14, 65)).x - 3 }, await spot(15, 65))
  assert.deepEqual((await notes()).at(-1), [10, 65, 5, 100])

  // The desk's History has these edits, one step for each drag.
  await page.keyboard.press('Control+z')
  assert.deepEqual((await notes()).at(-1), [10, 65, 4, 100])
  await page.keyboard.press('Control+Shift+z')
  assert.deepEqual((await notes()).at(-1), [10, 65, 5, 100])
  // The stem under a note is its velocity.
  const stem = await roll.locator('roll-grid').evaluate(grid => {
    const { left, top } = grid.getBoundingClientRect()
    return { x: left + grid.keys + grid.x(10) + 1, y: top + grid.ruler + grid.stem(100) }
  })
  await drag(stem, { x: stem.x, y: stem.y + 20 })
  const [, , , velocity] = (await notes()).at(-1)
  assert.ok(velocity > 20 && velocity < 90, 'Velocity ' + velocity)

  // Right-click deletes, and so does the Delete key.
  const count = (await notes()).length
  await page.mouse.click((await spot(4.5, 64)).x, (await spot(4.5, 64)).y, { button: 'right' })
  await settle()
  assert.equal((await notes()).length, count - 1)
  await page.mouse.click((await spot(12, 65)).x, (await spot(12, 65)).y)
  await page.keyboard.press('Delete')
  assert.deepEqual(await notes(), [])
  assert.deepEqual(await pitches(), [62], 'Deleting the last note leaves PX playing')

  // Edits that once took a neighbour along. Each starts from notes of its own.
  const put = async (list, length = 16) => {
    await page.evaluate(([list, length]) => window.waterfallMusic.sequence.setNotes(1, { length, notes: list.map(([at, note, length]) => ({ at, note, length, velocity: 100 })) }), [list, length])
    await settle()
    // Two clicks in a row on one note would delete it.
    await page.waitForTimeout(420)
  }
  const plain = async () => (await notes()).map(([at, note, length]) => [+at.toFixed(3), note, +length.toFixed(3)]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const chosen = () => roll.locator('roll-grid').evaluate(grid => [...grid.chosen].map(i => grid.notes[i].note).sort())
  const click = async p => { await page.mouse.click(p.x, p.y); await settle() }
  const two = [[4, 60, 2], [4, 62, 2]]
  await put(two)
  await click(await spot(5, 60))
  await page.keyboard.down('Shift')
  await click(await spot(5, 62))
  assert.deepEqual(await chosen(), [60, 62], 'Shift and a click adds a note')
  await drag(await spot(5, 62), await spot(5, 64))
  assert.deepEqual(await plain(), two, 'Shift and a drag only selects')
  await click(await spot(5, 62))
  assert.deepEqual(await chosen(), [60], 'and a click takes it out again')
  await page.keyboard.up('Shift')
  // The end is off the grid. A small pull to the left must not reach the line on its right.
  const tight = [[0, 60, 1.75], [1.8, 60, 1]]
  await put(tight)
  const edge = await spot(1.75, 60)
  await drag({ ...edge, x: edge.x - 3 }, { ...edge, x: edge.x - 3 - 0.1 * await roll.locator('roll-grid').evaluate(grid => grid.cell) - 1 })
  assert.deepEqual(await plain(), tight)
  await drag({ ...edge, x: edge.x - 3 }, await spot(1, 60))
  assert.deepEqual(await plain(), [[0, 60, 1], [1.8, 60, 1]], 'It still gets shorter')
  // Two quick clicks on a stem are no double tap on its note.
  await put([[4, 60, 2]])
  const cap = await roll.locator('roll-grid').evaluate(grid => {
    const { left, top } = grid.getBoundingClientRect()
    return { x: left + grid.keys + grid.x(4) + 1, y: top + grid.ruler + grid.stem(100) }
  })
  await page.mouse.dblclick(cap.x, cap.y)
  await settle()
  await click(await spot(5, 60))
  await click(cap)
  assert.deepEqual(await plain(), [[4, 60, 2]])
  // Behind the last bar that a roll can have there is nothing to draw on.
  await put([[255, 60, 1]], 256)
  await click(await spot(262, 60))
  assert.deepEqual(await plain(), [[255, 60, 1]])
  // Enter holds on to a note that is where it would draw one, also from a row outside the key.
  await put([[0, 60, 4]])
  await page.evaluate(() => window.waterfallMusic.sequence.setKey({ root: 0, scale: 'Major' }))
  await settle()
  await surface.focus()
  await roll.locator('roll-grid').evaluate(grid => { grid.cursor = { at: 0, note: 60 } })
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await settle()
  assert.deepEqual([await plain(), await chosen()], [[[0, 60, 4]], [60]])
  await page.evaluate(() => window.waterfallMusic.sequence.setKey(undefined))
  // The cursor was in bar eight. In a roll of one bar it starts over.
  await put([[0, 60, 1]], 128)
  await surface.focus()
  await roll.locator('roll-grid').evaluate(grid => { grid.cursor = { at: 112, note: 62 } })
  await put([[0, 60, 1]], 16)
  await page.keyboard.press('Enter')
  await settle()
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.written(1).length), 16)
  await put([[0, 60, 1]])

  // Chords come out of the key, and move in it.
  await choose('Key', 'D')
  await choose('Scale', 'Minor')
  await choose('Chord', '7th')
  await drag(await spot(4.5, 62), await spot(7.9, 62))
  const chord = async () => (await notes()).filter(([at]) => at === 4).map(([, note]) => note).sort((a, b) => a - b)
  assert.deepEqual(await chord(), [62, 65, 69, 72])
  await picture('2-chord')
  await drag(await spot(5.5, 62), await spot(5.5, 64))
  assert.deepEqual(await chord(), [64, 67, 70, 74], 'E half diminished')
  // A row outside the key gives its neighbour.
  await choose('Chord', 'Note')
  await drag(await spot(12.5, 63), await spot(12.5, 63))
  assert.equal((await notes()).at(-1)[1], 62)

  // The marker in the ruler makes the roll longer, and drawing past the end does too.
  const length = () => page.evaluate(() => window.waterfallMusic.sequence.written(1).length)
  const marker = { x: (await spot(16, 60)).x, y: (await roll.locator('roll-grid').boundingBox()).y + 12 }
  // On a phone the finger runs out of screen after about 25 pixels.
  const right = await page.evaluate(() => innerWidth)
  await drag(marker, { x: Math.min(marker.x + 130, right - 2), y: marker.y })
  assert.equal(await length(), 32)
  await page.keyboard.press('Control+z')
  assert.equal(await length(), 16)

  // Fingers: one draws, a double tap deletes, two zoom and never leave a note behind.
  if (mobile) {
    const client = await page.context().newCDPSession(page)
    const touch = (type, ...points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({ x, y }, id) => ({ x, y, id })) })
    const tap = async p => { await touch('touchStart', p); await touch('touchEnd') }
    const drawn = await notes()
    const p = await spot(9.5, 69)
    await tap(p)
    await settle()
    assert.deepEqual((await notes()).at(-1).slice(0, 2), [9, 69])
    await tap(p)
    await tap(p)
    await settle()
    assert.deepEqual(await notes(), drawn)
    // A finger reaches both ends of a wide note, and the other end stays.
    await put([[4, 65, 8]])
    const begin = await spot(4, 65)
    await touch('touchStart', { x: begin.x + 5, y: begin.y })
    for (const to of [5, 6]) await touch('touchMove', { ...await spot(to, 65), x: (await spot(to, 65)).x + 5 })
    await touch('touchEnd')
    await settle()
    assert.deepEqual(await plain(), [[6, 65, 6]])
    await page.evaluate(([list, length]) => window.waterfallMusic.sequence.setNotes(1, { length, notes: list.map(([at, note, length, velocity]) => ({ at, note, length, velocity })) }), [drawn, 16])
    await settle()
    const steps = () => roll.locator('roll-grid').evaluate(grid => grid.steps)
    const wide = await steps()
    const [a, b] = [await spot(7, 65), await spot(9, 65)]
    await touch('touchStart', a)
    await touch('touchStart', a, b)
    for (const by of [20, 40, 60]) await touch('touchMove', { x: a.x - by, y: a.y }, { x: b.x + by, y: b.y })
    await touch('touchEnd')
    await settle()
    assert.ok(await steps() < wide / 2, 'Two fingers zoom')
    assert.deepEqual(await notes(), drawn)
    // Show all of it again for the checks below.
    await roll.locator('roll-grid').evaluate(grid => { grid.fitted = true; grid.measure() })
    await settle()
    await client.detach()
  }

  // The wheel scrolls. With Control it zooms, and the grid gets finer.
  const view = () => roll.locator('roll-grid').evaluate(grid => ({ steps: grid.steps, top: grid.top, grid: grid.grid }))
  const before = await view()
  const middle = await spot(8, 60)
  await page.mouse.move(middle.x, middle.y)
  await page.mouse.wheel(0, 60)
  await settle()
  assert.ok((await view()).top > before.top)
  await page.keyboard.down('Control')
  await page.mouse.wheel(0, -500)
  await page.mouse.wheel(0, -500)
  await page.keyboard.up('Control')
  await settle()
  const zoomed = await view()
  assert.ok(zoomed.steps < before.steps / 2 && zoomed.grid < before.grid, JSON.stringify([before, zoomed]))
  await picture('3-zoomed')
  assert.ok(await roll.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'The roll fits its window')

  // Another roll starts empty, even with this one still open. It supplies
  // its own notes at the head of an otherwise empty MIDI chain.
  const first = await notes()
  await page.evaluate(() => {
    const { sequence, desktop } = window.waterfallMusic
    sequence.selectChannel(2)
    return desktop.open('midi')
  })
  await chain.evaluate(el => el.add({ key: 'roll' }))
  assert.deepEqual(await gridNotes(row), [])
  await page.evaluate(() => window.waterfallMusic.sequence.setNotes(2, {
    length: 16, notes: [{ at: 1, note: 55, length: 2, velocity: 92 }],
  }))
  assert.deepEqual(await pitches(2), [55])
  assert.deepEqual(await gridNotes(roll), first, 'The detached device still owns its notes')
  await page.evaluate(() => window.waterfallMusic.sequence.selectChannel(1))
  await button(chain.locator('rack-device[data-uid="1:roll"]'), 'Remove Piano Roll').click()
  await guest.waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.hasRoll(1)), false)
  assert.deepEqual(await pitches(), [62])
  assert.deepEqual(await pitches(2), [55], 'Removing one roll leaves the other playing')
  await chain.evaluate(el => el.add({ key: 'roll' }))
  assert.deepEqual(await gridNotes(row), [], 'A new device inherits no notes from the removed one')
  console.log('Passed private Piano Roll routing, drawing, chords, length, velocity, undo and zoom on', mobile ? 'phone' : 'desktop')
}

/** Drive the visible playhead from the song position, without audio or timer ticks. */
async function checkRollDisplay(roll) {
  const result = await roll.evaluate(async panel => {
    const grid = panel.shadowRoot.querySelector('roll-grid')
    // The last drawn note can still be selected, on its own canvas.
    const layers = [...grid.shadowRoot.querySelectorAll('canvas')]
    const pixel = (x, y) => layers.some(canvas => canvas.getContext('2d').getImageData(
      x * canvas.width / grid.width, y * canvas.height / grid.height, 1, 1,
    ).data[3] > 0)
    const block = pixel(grid.keys + grid.x(4.5), grid.ruler + grid.y(64) + grid.row / 2)
    const stem = pixel(grid.keys + grid.x(4) + 1, grid.ruler + grid.stem(100))
    const original = panel.transport
    const clock = Object.assign(new EventTarget(), { project: original.project, playing: true, displayPosition: .25 })
    const head = grid.shadowRoot.querySelector('.head')
    const waitFor = async condition => {
      for (let i = 0; i < 15 && !condition(); i++) await new Promise(requestAnimationFrame)
      return condition()
    }
    try {
      panel.transport = clock
      await panel.updateComplete
      const started = await waitFor(() => !head.hidden)
      const first = head.style.transform
      clock.displayPosition = .5
      const moved = await waitFor(() => head.style.transform !== first)
      panel.style.display = 'none'
      const hidden = await waitFor(() => head.hidden)
      panel.style.removeProperty('display')
      const returned = await waitFor(() => !head.hidden)
      clock.playing = false
      clock.dispatchEvent(new Event('change'))
      await panel.updateComplete
      return { block, stem, started, moved, hidden, returned, stopped: head.hidden }
    } finally {
      panel.style.removeProperty('display')
      panel.transport = original
      await panel.updateComplete
    }
  })
  for (const [key, value] of Object.entries(result)) assert.ok(value, 'Roll display ' + key + ' ' + JSON.stringify(result))
}
