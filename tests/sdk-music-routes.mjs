import assert from 'node:assert/strict'

/** Drive a <music-route-menu> as a person does: open it, pick a source or a
 * destination, then its tap when one is asked for. `name` is the accessible name of
 * the first field, such as MIDI channel 1 Audio To. Rows are found by id. */
export function routeMenu(scope, name) {
  const page = scope.page()
  // By attribute, so a strip under another window is still found.
  const button = `button[aria-label="${name}"]`
  const menu = scope.locator('music-route-menu').filter({ has: page.locator(button) })
  const drops = menu.locator('music-dropdown')
  const option = id => drops.first().locator(`[role=option][data-id="${id}"]`)
  return {
    field: menu.locator(button),
    menu,
    count: () => menu.count(),
    value: () => menu.evaluate(el => el.value),
    text: () => menu.evaluate(el => el.text),
    point: () => menu.evaluate(el => el.point),
    /** Leave out the point to keep the one a new source starts on. */
    async choose(id, point) {
      await menu.getByRole('combobox').first().click()
      await option(id).click()
      assert.equal(await drops.first().locator('#menu').evaluate(el => el.matches(':popover-open')), false, 'The menu stayed open')
      if (!point) return
      const tap = drops.nth(1)
      await tap.getByRole('combobox').click()
      await tap.locator(`[role=option][data-id="${point}"]`).click()
    },
    /** What a row says while the menu is open, and why it cannot be chosen. */
    async row(id) {
      const opener = menu.getByRole('combobox').first()
      await opener.click()
      const row = option(id)
      const found = await row.evaluate(el => ({
        name: el.getAttribute('aria-label'),
        blocked: el.getAttribute('aria-disabled') === 'true' && el.querySelector('em').textContent,
        metered: !!el.querySelector('.meter'),
      }))
      await page.keyboard.press('Escape')
      return found
    },
  }
}

/** Put a sound on a track, or take it off with `on` false. The strips show what
 * a track plays and the device chain changes it, so tests of routing start here.
 * Ids: Wf33, Sampler, a Studio instrument, device:, constellation: or trigger:. */
export async function play(page, n, id, on = true) {
  await page.evaluate(([n, id, on]) => {
    const { project, sequence } = window.waterfallMusic
    const [kind, key] = id.split(':')
    const channel = on ? n : 0
    if (id === 'Sampler') project.sampler.route({ channel })
    else if (kind === 'trigger') project.routeTrigger(key, channel)
    else if (kind === 'constellation') project.receiveConstellation(key, channel)
    else if (kind === 'device') {
      const has = sequence.chain(n).order.includes(key)
      sequence.editChain(n, has ? { bypass: key, off: !on } : { add: key })
    } else project.receive(id, channel)
  }, [n, id, on])
  await page.locator('midi-channel-mixer').evaluateAll(all => Promise.all(all.map(el => el.updateComplete)))
}

/** The instrument a strip names, as its button reads. */
export const plays = (mixer, n) => mixer.locator('.strip').nth(n - 1).locator('.plays').innerText()

/** The menu itself, the row of strips and the parts of the desk that depend on
 * them, from the keyboard and with live meters. Leaves the song as it was. */
export async function routeMenuChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  await mixer.waitFor()
  const before = await page.evaluate(() => {
    const { documents, project, sequence } = window.waterfallMusic
    const song = documents.save()
    while (project.tracks.midi.length < 4) project.addMidiTrack()
    while (project.tracks.audio.length < 2) project.addAudioTrack()
    sequence.clock(120, 16)
    for (let n = 1; n <= 16; n++) sequence.setStep(1, n, { note: 48, velocity: 100 })
    sequence.renameChannel(1, 'Bass')
    sequence.setRouting(1, { to: 2 })
    sequence.selectChannel(1)
    return song
  })
  const focused = () => page.evaluate(() => {
    let el = document.activeElement
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
    return { label: el?.getAttribute('aria-label'), id: el?.dataset?.id, list: el?.closest('[role=listbox]')?.getAttribute('aria-label') }
  })
  const selected = () => page.evaluate(() => window.waterfallMusic.sequence.selectedChannel)
  const key = name => page.keyboard.press(name)

  // One stop for the row. Arrows move, Enter selects and focus changes nothing.
  await mixer.getByRole('button', { name: 'Select MIDI channel 1', exact: true }).focus()
  await key('ArrowRight')
  await key('ArrowRight')
  assert.equal((await focused()).label, 'Select MIDI channel 3')
  assert.equal(await selected(), 1, 'Focus alone must not select a strip')
  await key('Home')
  await key('Tab')
  assert.equal((await focused()).label, 'MIDI channel 1 name')
  await key('Shift+Tab')
  await key('End')
  await key('Enter')
  assert.equal(await selected(), 4)
  const reachable = await mixer.locator('.strip').evaluateAll(strips => strips.map(strip =>
    [...strip.querySelectorAll('button, input, music-route-menu, mixer-channel-name')].filter(el => el.tabIndex >= 0 && !el.disabled).length))
  assert.deepEqual(reachable.slice(0, 3), [0, 0, 0], 'Tab must pass the strips that are not selected')
  assert.ok(reachable[3] > 4)

  // Keyboard only: open, find by typing, choose, change the tap, look at a loop.
  await mixer.getByRole('button', { name: 'Select MIDI channel 2', exact: true }).click()
  const from = routeMenu(mixer, 'MIDI channel 2 MIDI From')
  await from.field.focus()
  await key('Enter')
  assert.deepEqual(await focused(), { label: 'No Input', id: '', list: 'MIDI channel 2 MIDI From' })
  assert.equal(await from.field.getAttribute('aria-expanded'), 'true')
  await page.keyboard.type('ba')
  assert.equal((await focused()).id, 'channel:1')
  await key('Escape')
  assert.equal((await focused()).label, 'MIDI channel 2 MIDI From')
  assert.equal(await from.value(), '')
  await key('ArrowDown')
  await page.keyboard.type('ba')
  await key('Enter')
  assert.deepEqual([await from.value(), await from.point()], ['channel:1', 'post'])
  assert.equal((await focused()).label, 'MIDI channel 2 MIDI From')
  await key('Tab')
  assert.equal((await focused()).label, 'MIDI channel 2 MIDI tap')
  await key('Enter')
  assert.deepEqual(await focused(), { label: 'Post FX', id: 'post', list: 'MIDI channel 2 MIDI tap' })
  await key('ArrowUp')
  await key('Enter')
  assert.deepEqual([await from.value(), await from.point()], ['channel:1', 'pre'])
  assert.equal((await focused()).label, 'MIDI channel 2 MIDI tap')
  const back = routeMenu(mixer, 'MIDI channel 2 MIDI To')
  assert.match((await back.row('1')).blocked, /Makes a loop · CH 01 → CH 02/)

  // It stays on the screen and clear of the transport. The list is not rebuilt for a level.
  await page.evaluate(() => window.waterfallMusic.transport.play())
  await page.waitForFunction(() => window.waterfallMusic.transport.playing)
  const four = routeMenu(mixer, 'MIDI channel 4 MIDI From')
  await four.field.scrollIntoViewIfNeeded()
  await four.field.click()
  const open = await four.menu.evaluate(async el => {
    const menu = el.shadowRoot.querySelector('music-dropdown').shadowRoot.querySelector('#menu')
    const row = menu.querySelector('[data-id="channel:1"]')
    const quiet = menu.querySelector('[data-id="channel:3"] .meter')
    const live = row.querySelector('.meter')
    const nodes = [...menu.querySelectorAll('*')]
    let changes = 0
    let peak = 0
    const started = performance.now()
    const watch = new MutationObserver(list => { changes += list.length })
    watch.observe(live, { attributes: true })
    while (performance.now() - started < 1200) {
      await new Promise(requestAnimationFrame)
      peak = Math.max(peak, parseFloat(live.style.getPropertyValue('--a')) || 0)
    }
    watch.disconnect()
    const { top, left, right, bottom } = menu.getBoundingClientRect()
    let root = el.getRootNode()
    let dock
    while (root && !dock) {
      dock = root.querySelector('music-dock')
      root = root.host?.getRootNode()
    }
    return {
      peak, changes, quiet: parseFloat(quiet.style.getPropertyValue('--a')) || 0,
      same: nodes.every((node, i) => node === menu.querySelectorAll('*')[i]),
      inside: top >= 0 && left >= 0 && right <= innerWidth && bottom <= dock.getBoundingClientRect().top,
      small: [...menu.querySelectorAll('[role=option]')].filter(o => o.getBoundingClientRect().height < (matchMedia('(pointer: coarse)').matches ? 32 : 24)).length,
      wide: menu.scrollWidth <= menu.clientWidth + 1,
    }
  })
  assert.ok(open.peak > 50, 'No level on a playing channel ' + JSON.stringify(open))
  // Two properties, at most 25 times a second.
  assert.ok(open.changes <= 2 * 25 * 1.3 + 4, 'The meter runs too fast ' + JSON.stringify(open))
  assert.ok(open.same && open.inside && open.wide && !open.quiet && !open.small, JSON.stringify(open))
  await key('Escape')
  await page.evaluate(() => window.waterfallMusic.transport.stop())

  // The name of the instrument shows the devices of its track.
  await play(page, 3, 'Wf33')
  const shown = page.evaluate(() => new Promise(done => addEventListener('show-chain', e => done(e.detail), { once: true })))
  await mixer.getByRole('button', { name: 'MIDI channel 3 plays WF-33', exact: true }).click()
  assert.equal(await shown, 3)
  assert.equal(await selected(), 3)

  // 16 tracks at most, with the count. A strip reset can be undone after later edits.
  const audioTo = routeMenu(mixer, 'MIDI channel 3 Audio To')
  await audioTo.choose('Falls')
  await page.evaluate(() => {
    const { project } = window.waterfallMusic
    while (project.tracks.audio.length < 16) project.addAudioTrack()
  })
  assert.equal((await audioTo.row('+')).blocked, '16/16 audio tracks in use')
  await page.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
  const desk = page.locator('sound-mixer')
  await desk.waitFor()
  assert.equal(await desk.getByLabel('Audio channel 1 name', { exact: true }).inputValue(), 'WF-33')
  const status = desk.locator('mix-strip[track=TapeA] .status').first()
  assert.equal((await status.innerText()).trim(), 'No open sends')
  await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFallsTapeA: -6, audioMixFallsDry: -20 }))
  await page.waitForFunction(el => el.textContent.trim() === 'Wet only', await status.elementHandle())
  await page.evaluate(() => window.waterfallMusic.project.tune({ effectChains: { Falls: ['Tape'], Field: ['EQ'] } }))
  await desk.locator('mix-strip[track=Falls] .status').first().click()
  const reset = desk.getByRole('button', { name: 'Reset Audio 01 strip', exact: true })
  const undo = desk.getByRole('button', { name: 'Undo change', exact: true })
  const chains = () => page.evaluate(() => window.waterfallMusic.project.settings.effectChains)
  await reset.click()
  const levels = () => page.evaluate(() => {
    const { audioMixFallsTapeA, audioMixFallsDry } = window.waterfallMusic.project.settings
    return [audioMixFallsTapeA, audioMixFallsDry]
  })
  assert.notDeepEqual(await levels(), [-6, -20])
  await undo.waitFor()
  await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFallsDry: -3, effectChains: { Field: ['EQ', 'Glue'] } }))
  await desk.locator('mix-strip[track=Field] input[data-setting=audioMixFieldDry]').press('ArrowDown')
  const quieter = await page.evaluate(() => window.waterfallMusic.project.settings.audioMixFieldDry)
  assert.ok(quieter < 0)
  assert.equal(await undo.count(), 1)
  await undo.click()
  assert.deepEqual(await levels(), [-6, -20])
  assert.deepEqual(await chains(), { Falls: ['Tape'], Field: ['EQ', 'Glue'] })
  assert.equal(await page.evaluate(() => window.waterfallMusic.project.settings.audioMixFieldDry), quieter)
  await undo.waitFor({ state: 'detached' })

  // A reset waits for its own strip. It never reaches the next one or another song.
  await reset.click()
  await undo.waitFor()
  await page.evaluate(() => window.waterfallMusic.project.removeAudioTrack('Falls'))
  await undo.waitFor({ state: 'detached' })
  await page.evaluate(() => window.waterfallMusic.project.undoRemoveTrack())
  await undo.click()
  assert.deepEqual(await levels(), [-6, -20])
  await desk.locator('mix-strip[track=Falls] .status').first().click()
  await reset.click()
  await undo.waitFor()
  await page.evaluate(() => {
    const { project } = window.waterfallMusic
    project.removeAudioTrack('Falls')
    project.addAudioTrack()
  })
  await undo.waitFor({ state: 'detached' })
  await page.evaluate(() => window.waterfallMusic.project.tune({ audioMixFallsDry: -20 }))
  await desk.locator('mix-strip[track=Falls] .status').first().click()
  await reset.click()
  await undo.waitFor()
  await page.evaluate(() => {
    const { documents } = window.waterfallMusic
    const song = JSON.parse(documents.save())
    documents.load(JSON.stringify({ ...song, tempo: song.tempo + 1 }))
  })
  await undo.waitFor({ state: 'detached' })
  await page.evaluate(song => {
    window.waterfallMusic.desktop.close('mixer')
    window.waterfallMusic.documents.load(song)
  }, before)
  console.log('Passed route menus from the keyboard, live levels, loops, strip focus, track limit and reset undo')
}
