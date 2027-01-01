import assert from 'node:assert/strict'
import { routeMenu } from './sdk-music-routes.mjs'

// Include strips outside the horizontal viewport. Main stays pinned there.
export async function checkTapeRow(desk) {
  const menus = desk.getByRole('combobox', { name: / Tape To$/ })
  const positions = await menus.evaluateAll(async fields => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    return fields.map(field => {
      const { top, height } = field.getBoundingClientRect()
      return { name: field.getAttribute('aria-label'), top, height }
    })
  })
  const main = positions.find(field => field.name === 'Main Tape To')
  assert.ok(main?.height > 0 && positions.length > 1, 'Expected Main and at least one track')
  for (const field of positions) {
    assert.ok(field.height === main.height && Math.abs(field.top - main.top) <= 1,
      JSON.stringify({ main, field }))
  }
}

/** Work the returns in the audio mixer as a person does, mostly from the keyboard.
 * The page holds a new WaterfallMusic desk. The song is the same again afterwards. */
export async function returnChecks(page) {
  const desk = page.locator('sound-mixer')
  const button = name => desk.getByRole('button', { name, exact: true })
  const strips = desk.locator('.console mix-strip[data-return]')
  const strip = id => desk.locator(`.console mix-strip[data-return=${id}]`)
  const press = async (name, key = 'Enter') => {
    await button(name).focus()
    await page.keyboard.press(key)
  }
  const song = () => page.evaluate(() => window.waterfallMusic.documents.save())
  const ask = (name, ...args) => page.evaluate(([name, args]) => window.waterfallMusic.project[name](...args), [name, args])
  const initial = await song()
  await page.evaluate(() => {
    const { project, desktop } = window.waterfallMusic
    while (project.tracks.audio.length < 2) project.addAudioTrack()
    return desktop.open('mixer')
  })
  await strips.first().waitFor()
  const [first, second] = await page.evaluate(() => window.waterfallMusic.project.tracks.audio)
  const name = await desk.locator(`.console mix-strip[track=${first}]`).evaluate(el => el.audioStrip.name)
  const before = await song()

  // A and B are there. + goes up to four and then turns grey.
  assert.equal(await strips.count(), 2)
  await press('Add return')
  await press('Add return', 'Space')
  await strip('D').waitFor()
  assert.equal(await strips.count(), 4)
  await checkTapeRow(desk)
  assert.ok(await button('Add return').isDisabled())
  assert.equal(await desk.getByLabel('returns', { exact: true }).innerText(), '4/4')
  for (const id of 'ABCD')
    assert.equal(await desk.locator('.console').getByRole('slider', { name: name + ' Send ' + id, exact: true }).count(), 1, 'Send ' + id)

  // The toggle and the name have one place on all four.
  const places = await strips.evaluateAll(all => all.map(el => {
    const { left, top } = el.getBoundingClientRect()
    return [el.querySelector('mixer-send-mode'), el.shadowRoot.querySelector('mixer-channel-name'), el.shadowRoot.querySelector('.sends')]
      .map(part => part.getBoundingClientRect()).map(box => [Math.round(box.left - left), Math.round(box.top - top)])
  }))
  for (const place of places) assert.deepEqual(place, places[0])
  const mode = await ask('returnMode', 'D')
  await press('Return D Pre')
  assert.deepEqual([mode, await ask('returnMode', 'D')], ['post', 'pre'])
  assert.equal(await button('Return D Pre').getAttribute('aria-pressed'), 'true')
  for (const [id, text] of [['A', 'Tape'], ['C', 'Hall']]) {
    await desk.getByRole('textbox', { name: 'Return ' + id + ' name', exact: true }).fill(text)
    await page.keyboard.press('Enter')
    assert.equal(await ask('returnName', id), text)
  }

  // A dial of a track, and one that has to be enabled first. The keys go on to the dial.
  const send = (from, id) => desk.locator('.console').getByRole('slider', { name: from + ' Send ' + id, exact: true })
  await send(name, 'C').focus()
  await page.keyboard.press('End')
  assert.equal(await ask('sendLevel', first, 'C'), 6)
  assert.equal(await send('Return C', 'C').count(), 0)
  const enable = desk.locator('.console').getByRole('button', { name: 'Enable Return C Send C', exact: true })
  await enable.focus()
  await page.keyboard.press('Enter')
  await send('Return C', 'C').waitFor()
  await page.keyboard.press('End')
  assert.equal(await ask('sendLevel', 'C', 'C'), 0, 'A send between returns stops at 0 dB')

  // Audio To refuses a way back and shuts the send that it would close.
  await ask('setSend', second, 'D', -6)
  const to = routeMenu(desk, 'Return D Audio To')
  assert.equal(await to.text(), 'Main')
  assert.ok((await to.row(second)).blocked, 'A loop is offered')
  await to.choose(first)
  assert.equal(await ask('returnOutput', 'D'), first)
  assert.ok(await send(name, 'D').isDisabled(), 'The send would feed back')

  // Hidden returns change nothing in the song.
  const full = await song()
  await press('Show returns')
  assert.equal(await strips.count(), 0)
  await checkTapeRow(desk)
  assert.equal(await song(), full)
  await press('Show returns')
  assert.equal(await strips.count(), 4)

  // − goes down to none, and toolbar Undo brings each one back.
  for (let left = 3; left >= 0; left--) {
    await press('Remove return')
    assert.equal(await strips.count(), left)
  }
  assert.ok(await button('Remove return').isDisabled())
  assert.equal(await desk.locator('.console pad-dial').count(), 0)
  for (let back = 1; back <= 4; back++) {
    await page.locator('history-buttons[editing]').getByRole('button', { name: 'Undo', exact: true }).focus()
    await page.keyboard.press('Enter')
    assert.equal(await strips.count(), back)
  }
  assert.equal(await song(), full, 'Undo lost something')
  await page.evaluate(songs => {
    const { documents, desktop } = window.waterfallMusic
    documents.load(songs[1])
    desktop.close('mixer')
    documents.load(songs[0])
  }, [initial, before])
  console.log('Passed four returns from the keyboard: plus, minus, undo, names, Pre and Post, sends, outputs and hiding')
}
