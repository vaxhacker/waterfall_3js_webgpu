import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

/** Turn a band into a moving one, compare two playing channels and match them,
 * all on the mounted panel. Both channels play noise into silent equalizers. */
export async function checkEqMovement(page) {
  await mkdir('.cache', { recursive: true })
  await page.setViewportSize({ width: 1240, height: 1100 })
  await page.evaluate(async () => {
    const { createEqualizer, defaults, updateWindowStyle, palette } = window.model
    const ctx = new AudioContext({ sampleRate: 48000 })
    await ctx.resume()
    const mine = createEqualizer(ctx, 'audio'), theirs = createEqualizer(ctx, 'audio')
    // Four seconds of noise that falls 3 dB per octave. Half of every second is 20 dB louder.
    const noise = ctx.createBuffer(2, 4 * ctx.sampleRate, ctx.sampleRate)
    let seed = 7
    for (const ear of [0, 1]) {
      const pcm = noise.getChannelData(ear), poles = [.99765, .963, .57], gains = [.099, .2965, 1.0527], z = [0, 0, 0]
      for (let n = 0; n < pcm.length; n++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const white = seed / 2 ** 31 - 1
        let sum = white * .1848
        for (let i = 0; i < 3; i++) sum += z[i] = poles[i] * z[i] + white * gains[i]
        pcm[n] = sum * .05 * (n % ctx.sampleRate < ctx.sampleRate / 2 ? 1 : .1)
      }
    }
    for (const eq of [mine, theirs]) {
      const source = ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      source.connect(eq.input)
      source.start()
    }
    // The other channel is darker, with a dip in the middle.
    const reference = {
      ...defaults, audioEqEngine: 5, audioEqAType: 1, audioEqAHz: 140, audioEqAGain: 6, audioEqAQ: .7,
      audioEqEType: 0, audioEqEHz: 1800, audioEqEGain: -7, audioEqEQ: 1,
    }
    theirs.update(reference)
    const panel = document.createElement('eq-studio')
    const state = { ctx, mine, theirs, panel, readers: 0, reference }
    window.moveCheck = state
    const watched = scope => ({
      sampleRate: ctx.sampleRate, monitor: solo => scope.monitor(solo), tap: pre => scope.tap(pre),
      get moves() { return scope.moves },
      open(pre) {
        const reader = scope.open(pre)
        state.readers++
        return { read: (...arrays) => reader.read(...arrays), close() { state.readers--; reader.close() } }
      },
    })
    const eqScope = watched(mine.scope), other = watched(theirs.scope)
    const [first, second] = window.model.channelIds
    panel.addEventListener('get-rack-audio', event => event.detail(() => ({ eqScope, insert: id => id === first ? { scope: other } : undefined })))
    panel.addEventListener('tune', event => {
      panel.authored = panel.settings = { ...panel.settings, ...event.detail }
      mine.update(panel.settings)
    })
    panel.peers = [{ id: 'Master', name: 'Master' }, { id: first, name: 'Bass' }, { id: second, name: 'Silent' }]
    panel.settings = panel.authored = { ...defaults, audioEqEngine: 5, audioEqDHz: 1000, audioEqDQ: .7 }
    panel.selected = 3
    panel.sampleRate = ctx.sampleRate
    mine.update(panel.settings)
    const root = document.createElement('main')
    updateWindowStyle(root.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon', desktopOpen: 0 })
    root.append(panel)
    document.body.append(root)
    await Promise.all([mine.ready, theirs.ready, panel.updateComplete])
  })
  const eq = page.locator('main > eq-studio')
  const read = key => eq.evaluate((panel, field) => panel.settings[field], 'audioEq' + key)
  const slider = name => eq.getByRole('slider', { name, exact: true })
  const type = async (name, value) => {
    await eq.getByRole('button', { name: 'Edit value · ' + name, exact: true }).click()
    const field = eq.getByRole('textbox', { name: 'Exact value · ' + name, exact: true })
    await field.fill(value)
    await field.press('Enter')
  }
  await eq.locator('eq-plot').scrollIntoViewIfNeeded()
  const tall = (await eq.locator('eq-plot').boundingBox()).height
  assert.ok(tall >= 323, 'a mastering engine keeps the tall graph of 1.28: ' + tall)

  // A still band shows one extra dial. The rest belongs to a band that moves.
  assert.equal(await slider('Range').count(), 1)
  assert.equal(await slider('Threshold').count(), 0)
  assert.equal(await eq.locator('eq-plot .move:not([hidden])').count(), 0)
  await type('Range', '-18')
  assert.equal(await read('DRange'), -18)
  for (const name of ['Threshold', 'Attack', 'Release']) assert.equal(await slider(name).count(), 1, name)
  assert.match(await slider('Threshold').getAttribute('aria-valuetext'), /Auto/)
  const firm = eq.getByRole('button', { name: 'Firm knee', exact: true })
  assert.equal(await firm.count(), 0, 'Auto uses the original knee')
  await type('Threshold', '-45')
  await firm.click()
  assert.equal(await read('DFirm'), 1)
  await eq.evaluate(el => { el.pins = [] })
  for (const width of [1088, 785, 466, 390, 338, 311, 238]) {
    const fits = await eq.evaluate(async (el, w) => {
      el.style.width = w + 'px'
      await new Promise(requestAnimationFrame)
      const row = el.shadowRoot.querySelector('.band-dials')
      return row.scrollWidth <= row.clientWidth + 1 && [...row.querySelectorAll('dial-switch')].every(host => {
        const key = host.shadowRoot.querySelector('[part=key]')
        return key.clientWidth > 40 && key.scrollWidth <= key.clientWidth + 1
      })
    }, width)
    assert.ok(fits, 'both switches fit at ' + width)
  }
  await eq.evaluate(el => {
    el.style.removeProperty('width')
    el.pins = undefined
  })
  await firm.click()
  assert.equal(await read('DFirm'), 0)
  await type('Attack', '10')
  await type('Release', '10')
  assert.equal(await read('DThreshold'), -45)
  // The bead swings with the half-second bursts.
  const bead = eq.locator('eq-plot .move[data-move="3"]')
  await bead.waitFor({ state: 'visible' })
  const swing = () => bead.evaluate(async node => {
    const tops = []
    for (let i = 0; i < 40; i++) {
      tops.push(parseFloat(node.style.top))
      await new Promise(done => setTimeout(done, 50))
    }
    return [Math.min(...tops), Math.max(...tops)]
  })
  const [high, low] = await swing()
  assert.ok(low - high > 5 && low > 52, 'the bead moves down in the loud half: ' + high + ' to ' + low)
  await eq.screenshot({ path: '.cache/eq-moving.png' })
  const spectral = eq.getByRole('button', { name: 'Spectral', exact: true })
  await spectral.click()
  assert.equal(await read('DSpectral'), 1)
  assert.equal(await firm.count(), 0, 'Spectral owns its own envelope')
  await page.waitForTimeout(500)
  const level = await page.evaluate(() => {
    const reader = window.moveCheck.mine.scope.open(false), left = new Float32Array(2048), right = new Float32Array(2048)
    return new Promise(done => setTimeout(() => {
      reader.read(undefined, left, right)
      reader.close()
      done(Math.max(...left.map(Math.abs)))
    }, 200))
  })
  assert.ok(level > .002 && level < 1, 'a spectral band plays: ' + level)
  await type('Range', '0')
  assert.equal(await slider('Threshold').count(), 0)
  await page.waitForFunction(() => window.moveCheck.panel.shadowRoot.querySelector('eq-plot').shadowRoot
    .querySelector('.move[data-move="3"]').hidden)

  // Every dial keeps its own column, also in the narrow rack.
  await type('Range', '6')
  // The mixer shows a pin at every dial, which takes room too.
  await eq.evaluate(el => { el.pins = [] })
  for (const width of [1088, 785, 466, 390, 311, 278, 238]) {
    const overflow = await eq.evaluate(async (el, w) => {
      el.style.width = w + 'px'
      await new Promise(requestAnimationFrame)
      const parts = [...el.shadowRoot.querySelectorAll('filter-shape, channel-compare, dial-switch')]
      return [el, ...el.shadowRoot.querySelectorAll('.bar, .tools, .band-dials, .processing'), ...parts]
        .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => [node.className || node.localName, node.clientWidth, node.scrollWidth])
    }, width)
    assert.deepEqual(overflow, [], 'width ' + width + ' ' + JSON.stringify(overflow))
    // The switch once shrank to nothing, with its own route sockets on top.
    const [label, below, fits] = await eq.evaluate(el => {
      const root = el.shadowRoot.querySelector('.band-dials dial-switch').shadowRoot, button = root.querySelector('[part=key]')
      const { bottom, width } = button.getBoundingClientRect()
      return [width, root.querySelector('[part=sockets]').getBoundingClientRect().top - bottom, button.scrollWidth <= button.clientWidth + 1]
    })
    assert.ok(label > 40 && below >= 0 && fits, 'Spectral at width ' + width + ': ' + [label, below, fits])
    // It lines up with the dial beside it: the same sockets, and sockets and pin at
    // the same height where both stand in one row. The pin, which has 5 px of empty
    // edge around its picture, is clear of the switch.
    const [sockets, dial, level, clear] = await eq.evaluate(el => {
      const spectral = el.shadowRoot.querySelector('.band-dials dial-switch')
      const box = (host, part) => host.shadowRoot.querySelector(part).getBoundingClientRect()
      const release = [...el.shadowRoot.querySelectorAll('.band-dials flow-slider')].at(-1)
      const own = box(spectral, '[part~=socket]'), beside = box(release, '[part~=socket]')
      const [pin, other] = [spectral, release].map(host => host.querySelector('.pin').getBoundingClientRect()), light = box(spectral, '.switch')
      const together = spectral.getBoundingClientRect().top === release.getBoundingClientRect().top
      return [own.width, beside.width, !together || Math.max(Math.abs(own.top - beside.top), Math.abs(pin.top - other.top)) < 1.5,
        pin.width > 0 && pin.bottom <= own.top + 1 && pin.left >= light.right - 3]
    })
    assert.ok(Math.abs(sockets - dial) < 1 && level && clear, 'Spectral sockets at width ' + width + ': ' + [sockets, dial, level, clear])
    const compare = await eq.locator('channel-compare label').evaluate(node => node.innerText.trim())
    assert.match(compare, /^Compare/, 'Compare keeps its name at width ' + width)
    if (width === 390) await eq.screenshot({ path: '.cache/eq-moving-narrow.png' })
  }
  await eq.evaluate(el => {
    el.style.removeProperty('width')
    el.pins = undefined
  })
  await type('Range', '0')

  // An engine that does not oversample keeps the choice in view, greyed out.
  const oversample = eq.getByLabel('EQ oversampling', { exact: true })
  assert.equal(await oversample.isDisabled(), false)
  await eq.getByLabel('EQ engine', { exact: true }).selectOption('9')
  assert.equal(await oversample.isDisabled(), true)
  await eq.getByLabel('EQ engine', { exact: true }).selectOption('5')

  const peers = eq.getByLabel('Compare with a channel', { exact: true })
  assert.deepEqual((await peers.locator('option').allTextContents()).map(name => name.trim()), ['Off', 'Bass', 'Silent'])
  const match = eq.getByRole('button', { name: 'Match', exact: true })
  assert.equal(await match.count(), 0)
  const alone = await page.evaluate(() => window.moveCheck.readers)
  await peers.selectOption({ label: 'Bass' })
  assert.equal(await match.isDisabled(), true, 'it has to listen first')
  await eq.locator('eq-plot path.clash').first().waitFor({ state: 'attached' })
  await page.waitForFunction(() => window.moveCheck.panel.shadowRoot.querySelector('channel-compare').ready, undefined, { timeout: 15000 })
  await eq.screenshot({ path: '.cache/eq-compare.png' })
  // Hold keeps the picture, and what it knows about both channels.
  const hold = eq.getByLabel('Hold traces', { exact: true }), clash = () => eq.locator('eq-plot path.clash').evaluateAll(paths => paths.map(path => path.getAttribute('d')).join())
  await hold.check()
  await page.waitForTimeout(200)
  const held = await clash()
  await page.waitForTimeout(600)
  assert.ok(held)
  assert.equal(await clash(), held, 'the clash stays')
  assert.equal(await match.isDisabled(), false)
  await hold.uncheck()
  await match.click()
  const error = await page.evaluate(() => {
    const { panel, reference } = window.moveCheck
    const hz = Array.from({ length: 200 }, (_, i) => 50 * 240 ** (i / 199))
    const mine = window.model.eqCurve('audio', panel.settings, hz), other = window.model.eqCurve('audio', reference, hz)
    const change = mine.map((db, i) => db - other[i]), mean = change.reduce((sum, db) => sum + db, 0) / change.length
    return Math.max(...change.map(db => Math.abs(db - mean)))
  })
  assert.ok(error < 1.5, 'after Match the curves differ by ' + error.toFixed(2) + ' dB')
  await eq.screenshot({ path: '.cache/eq-matched.png' })
  await eq.getByRole('button', { name: 'Undo EQ edit' }).click()
  assert.equal(await read('DHz'), 1000, 'one Undo takes the match back')
  await peers.selectOption({ label: 'Off' })
  await page.waitForFunction(count => window.moveCheck.readers === count, alone)
  assert.equal(await eq.locator('eq-plot path.clash').count(), 0)
  await page.evaluate(async () => {
    const { ctx, mine, theirs, panel } = window.moveCheck
    panel.parentElement.remove()
    mine.disconnect()
    theirs.disconnect()
    await ctx.close()
    delete window.moveCheck
  })
  console.log('Moving bands, spectral, compare and match passed. After Match the curves differ by ' + error.toFixed(2) + ' dB')
}
