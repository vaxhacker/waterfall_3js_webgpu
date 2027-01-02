import assert from 'node:assert/strict'
import { fillTracks } from './sdk-music-tracks.mjs'

const feed = { source: 1, stage: 'channel', onStrip: true }

// Step through the meter timer synchronously. A controller pulse changes the
// lamp alone, then a held note changes only the input side of this strip.
async function stripMeterChecks(mixer) {
  const result = await mixer.evaluate(view => {
    const row = view.shadowRoot.querySelector('.strip .meter')
    view.meters()
    const changes = new MutationObserver(() => {})
    changes.observe(row, { childList: true, subtree: true, attributes: true })
    const sample = () => {
      view.meters()
      return changes.takeRecords().map(r => r.attributeName ?? r.target.localName)
    }
    try {
      view.input.enqueue(1, [176, 1, 0])
      const pulse = sample()
      view.input.enqueue(1, [144, 60, 91])
      const note = sample()
      return {
        pulse: pulse.filter(name => name !== 'data-reading'),
        digits: note.filter(name => name === 'b' || name === 'span'),
        value: row.getAttribute('aria-valuetext'),
        held: sample(),
      }
    } finally {
      changes.disconnect()
      view.input.enqueue(1, [128, 60, 0])
    }
  })
  assert.deepEqual(result, { pulse: ['data-active'], digits: ['b'], value: 'In 91, out 0', held: [] })
}

// Count rack lookups inside the strips only. The header and the open device
// chain can still ask for their own destinations.
async function stripEffectChecks(mixer) {
  const result = await mixer.evaluate(async view => {
    const { project, sequence } = window.waterfallMusic
    const strip = view.strip, destination = project.destination
    let visits = 0, lookups = 0
    view.strip = function (...args) {
      visits++
      project.destination = function (n) { lookups++; return destination.call(this, n) }
      try { return strip.apply(this, args) }
      finally { delete project.destination }
    }
    try {
      sequence.setChannel(16, { volume: 83 })
      await view.updateComplete
    } finally {
      delete view.strip
    }
    const counts = []
    const read = async () => {
      await view.updateComplete
      counts.push(view.shadowRoot.querySelector('.strip:last-child .number small').textContent)
    }
    const bus = project.tracks.audio[0]
    project.routeAudio(16, bus)
    project.tune({ effectChains: { ...project.settings.effectChains, [bus]: ['Reverb'] } })
    await read()
    sequence.editChain(16, { add: 'cabinet' })
    await read()
    project.routeAudio(16, 'off')
    await read()
    sequence.editChain(16, { remove: 'cabinet' })
    await read()
    return { visits, lookups, counts }
  })
  assert.ok(result.visits >= 16)
  assert.equal(result.lookups, 0, 'a volume edit needs no FX recounts')
  assert.deepEqual(result.counts, ['FX 1', 'FX 2', 'FX 1', 'FX 0'])
}

/** Real Tab, arrow and Enter presses in the MIDI Mixer. */
export async function stripKeyChecks(page) {
  await fillTracks(page)
  await page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
  const mixer = page.locator('midi-channel-mixer')
  const lead = n => mixer.getByRole('button', { name: 'Select MIDI channel ' + n, exact: true })
  const selected = () => page.evaluate(() => window.waterfallMusic.sequence.selectedChannel)
  const focused = () => page.evaluate(() => {
    let at = document.activeElement
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement
    return at.getAttribute('aria-label') ?? at.textContent.trim()
  })
  const press = async (key, times = 1) => {
    for (let i = 0; i < times; i++) await page.keyboard.press(key)
    return focused()
  }
  const settled = async name => {
    for (let i = 0; i < 40 && await focused() !== name; i++) await page.waitForTimeout(25)
    assert.equal(await focused(), name)
  }
  await lead(1).waitFor()

  assert.equal(await mixer.getByRole('grid', { name: 'MIDI tracks', exact: true }).count(), 1)
  assert.equal(await mixer.getByRole('gridcell').count(), 16)
  assert.equal(await mixer.getByRole('gridcell', { selected: true }).getAttribute('aria-label'), 'MIDI channel 1')
  await stripMeterChecks(mixer)

  // After the strips comes the line that sets their height. A phone has none
  // and goes on with the chain of the selected track.
  const line = await mixer.getByRole('separator', { name: 'Height of the channel strips', exact: true }).isVisible()
  const next = n => line ? 'Height of the channel strips' : 'Strip channel ' + n + ' name'

  // One stop between the header and what follows, in both directions.
  await lead(1).focus()
  assert.equal(await press('Tab'), next(1))
  assert.equal(await press('Shift+Tab'), 'Select MIDI channel 1')

  // Looking at other strips leaves the song's selection alone.
  assert.equal(await press('ArrowRight', 4), 'Select MIDI channel 5')
  assert.equal(await press('End'), 'Select MIDI channel 16')
  assert.ok(await lead(16).evaluate(({ parentNode: { host } }) => {
    const box = host.getBoundingClientRect(), row = host.closest('main').getBoundingClientRect()
    return box.left >= row.left - 1 && box.right <= row.right + 1
  }), 'The focused strip is on screen')
  assert.equal(await press('Home'), 'Select MIDI channel 1')
  assert.equal(await press('ArrowRight', 2), 'Select MIDI channel 3')
  assert.equal(await selected(), 1)
  // The key around the button has the colours.
  const fill = n => lead(n).evaluate(el => getComputedStyle(el.parentNode.host).backgroundColor)
  assert.notEqual(await fill(3), await fill(4), 'The focused strip can be told from the others')
  assert.notEqual(await fill(3), await fill(1), 'and from the selected one')
  const past = [await press('Tab')]
  assert.equal(past[0], next(1))
  assert.equal(await press('Shift+Tab'), 'Select MIDI channel 1', 'Tab returns to the selected strip')

  // Add device is a few stops on, with no control of a strip in between.
  await press('Tab')
  while (past.length < 20 && past.at(-1) !== 'Add device') past.push(await press('Tab'))
  assert.equal(past.at(-1), 'Add device', past.join(', '))
  assert.deepEqual(past.filter(name => /MIDI channel/.test(name)), [])
  await lead(1).focus()

  for (const [key, n] of [['Enter', 2], ['Space', 3]]) {
    await press('ArrowRight')
    assert.equal(await selected(), n - 1)
    assert.equal(await press(key), 'Select MIDI channel ' + n)
    assert.equal(await selected(), n)
    assert.equal(await lead(n).getAttribute('aria-pressed'), 'true')
  }
  assert.equal(await page.evaluate(() => window.waterfallMusic.transport.playing), false)

  // Every enabled control of a strip, and nothing from its neighbours.
  await page.evaluate(feed => window.waterfallMusic.sequence.setRouting(4, { feed }), feed)
  await press('ArrowRight')
  const seen = [await press('ArrowDown')]
  while (seen.length < 40 && seen.at(-1).startsWith('MIDI channel 4')) seen.push(await press('Tab'))
  assert.deepEqual(seen.map(name => name.replace('MIDI channel 4 ', '')), [
    'name', 'MIDI From', 'MIDI tap', 'is empty, no instrument', 'MIDI To',
    'Pan', 'Expression', 'Volume', 'mute', 'solo', next(3),
  ])
  assert.equal(await selected(), 3, 'Passing through a strip does not select it')

  // Mute another track without leaving this one. Up comes back out.
  await press('Shift+Tab')
  await press('ArrowRight')
  await press('ArrowDown')
  assert.equal(await press('Tab', 8), 'MIDI channel 4 mute')
  await press('Enter')
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.channel(4).mute), true)
  assert.equal(await selected(), 3)
  assert.equal(await press('ArrowUp'), 'Select MIDI channel 4')

  // Up belongs to a slider. Escape leaves it.
  await press('ArrowDown')
  assert.equal(await press('Tab', 7), 'MIDI channel 4 Volume')
  // A neighbour's source list includes channel 4 by name, independent of its volume.
  const menu = mixer.locator('.strips .midi-from').first()
  const rows = await menu.evaluateHandle(el => el.rows)
  const volume = () => page.evaluate(() => window.waterfallMusic.sequence.channel(4).volume)
  const before = await volume()
  assert.equal(await press('ArrowUp'), 'MIDI channel 4 Volume')
  assert.equal(await volume(), before + 1)
  assert.equal(await menu.evaluate((el, old) => el.rows === old, rows), true, 'A fader leaves routing alone')
  assert.equal(await press('Escape'), 'Select MIDI channel 4')

  // A routing menu keeps its own keys. The first Escape closes it, the next one leaves the strip.
  await lead(3).click()
  await press('ArrowRight')
  await press('ArrowDown')
  const from = mixer.getByRole('combobox', { name: 'MIDI channel 4 MIDI From', exact: true })
  const open = () => from.getAttribute('aria-expanded')
  assert.equal(await press('Tab'), 'MIDI channel 4 MIDI From')
  await press('ArrowDown')
  assert.equal(await open(), 'true')
  await settled('MIDI 1')
  await press('ArrowUp')
  assert.equal(await open(), 'true', 'Up moves in the list')
  await press('Escape')
  await settled('MIDI channel 4 MIDI From')
  assert.equal(await open(), 'false')
  assert.equal(await press('Escape'), 'Select MIDI channel 4')
  assert.ok(await mixer.isVisible(), 'Neither Escape closes the mixer')

  // Renaming by keyboard comes back to the strip.
  for (const [out, name] of [['Enter', 'Bells'], ['ArrowUp', 'Chimes']]) {
    await press('ArrowDown')
    await page.keyboard.press('Control+a')
    await page.keyboard.type(name)
    await press(out)
    await settled('Select MIDI channel 4')
    assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.channelName(4)), name)
  }
  assert.equal(await menu.evaluate((el, old) => el.rows === old, rows), false, 'A name refreshes the routing choices')
  await rows.dispose()

  // A pointer goes straight to any control, and Tab continues from there.
  await mixer.getByLabel('MIDI channel 6 name', { exact: true }).click()
  assert.equal(await selected(), 6)
  await page.keyboard.press('Control+a')
  await page.keyboard.type('Pads')
  assert.equal(await press('Tab'), 'MIDI channel 6 MIDI From')
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.channelName(6)), 'Pads')
  assert.equal(await press('Shift+Tab'), 'MIDI channel 6 name')
  assert.equal(await press('Shift+Tab'), 'Select MIDI channel 6')

  // The same for a routing menu in a strip that is out of the Tab order.
  const to = mixer.getByRole('combobox', { name: 'MIDI channel 5 MIDI To', exact: true })
  await to.click()
  await settled('No Output')
  assert.equal(await to.getAttribute('aria-expanded'), 'true')
  await press('Escape')
  await settled('MIDI channel 5 MIDI To')
  assert.equal(await press('Tab'), 'MIDI channel 5 Pan')
  assert.equal(await press('Shift+Tab'), 'MIDI channel 5 MIDI To')
  await stripEffectChecks(mixer)

  await press('Escape')
  await mixer.waitFor({ state: 'detached' })
  await page.reload()
  console.log('Passed one Tab stop for the MIDI strips, arrow keys, Enter, Space and every control inside a strip')
}

/** Sizes a finger can hit, on a page with a coarse pointer. */
export async function stripTouchChecks(page) {
  await fillTracks(page)
  await page.evaluate(async feed => {
    const { desktop, sequence } = window.waterfallMusic
    sequence.setRouting(2, { feed })
    return desktop.open('midi')
  }, feed)
  const mixer = page.locator('midi-channel-mixer')
  await mixer.getByRole('combobox', { name: 'MIDI channel 2 MIDI tap', exact: true }).waitFor({ state: 'attached' })
  assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), true)
  const sizes = part => part.evaluate(part => {
    // The routing menus set their own type. Everything else is here.
    const all = el => [...el.querySelectorAll('*')].flatMap(e => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])])
    const shown = [...all(part), ...(part.shadowRoot ? all(part.shadowRoot) : [])].filter(e => e.checkVisibility())
    const route = e => { for (let at = e; at; at = at.getRootNode().host) if (at.closest('music-route-menu')) return true; return false }
    const text = e => !e.matches('style') && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())
    return {
      targets: shown.filter(e => e.matches('button,input')).map(e => {
        // The border of a key takes the press too, and lies outside its button.
        const { host } = e.getRootNode()
        const { width, height } = (host?.localName === 'music-key' ? host : e).getBoundingClientRect()
        return [e.getAttribute('aria-label') ?? e.textContent.trim(), Math.round(width), Math.round(height), route(e)]
      }),
      small: shown.filter(e => !route(e) && text(e) && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.trim()),
      height: part.getBoundingClientRect().height,
    }
  })
  const viewport = page.viewportSize()
  try {
    for (const [width, height] of [[360, 780], [320, 780], [820, 1180], [1180, 820]]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
      const at = ' at ' + width
      const strip = await sizes(mixer.locator('.strips > .strip').nth(1))
      assert.equal(strip.targets.length, 11)
      assert.deepEqual(strip.targets.filter(([, w, h]) => w < 32 || h < 32), [], 'Targets' + at)
      const low = strip.targets.filter(([, , h, route]) => h < 44 && !route).map(([name]) => name.replace('MIDI channel 2 ', ''))
      assert.deepEqual(low, ['name', 'is empty, no instrument'], 'Low targets' + at)
      assert.deepEqual(strip.small, [], 'Labels' + at)
      const header = await sizes(mixer.locator('header').first())
      assert.ok(header.targets.length > 3)
      assert.deepEqual(header.targets.filter(([, w, h]) => w < 32 || h < 32), [], 'Header' + at)
      // As tall as before the keys grew, so a phone still shows as much of it.
      if (width < 600) assert.ok(strip.height <= 545, 'Strip height' + at + ': ' + strip.height)
      for (const part of ['music-channel-strip', '.rackbar']) {
        const { targets, small } = await sizes(mixer.locator('music-track-chain').locator(part))
        if (part === '.rackbar') {
          // A blank track has no Piano Roll until it is added as a device.
          assert.deepEqual(targets.map(([name]) => name),
            ['Add device', 'Open the device chain in its own window'], part + at)
        } else assert.ok(targets.length > 2, part)
        assert.deepEqual(targets.filter(([, w, h]) => w < 44 || h < 44), [], part + at)
        assert.deepEqual(small, [], part + ' labels' + at)
      }
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport)
  }
  console.log('Passed touch sizes and label sizes on the MIDI strips and the chain')
}
