import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function renderBrin(page) {
  const result = await page.evaluate(async () => {
    const { audioNodes, voiceBuilders, createVoiceRack, defaults } = window.model
    const rate = 24000
    const ctx = new OfflineAudioContext(4, 69 * rate, rate)
    const normal = { ...defaults, audioBrin: 67, audioRoot: 147 }
    const merge = ctx.createChannelMerger(4)
    merge.connect(ctx.destination)
    const shared = voiceBuilders()
    const oscillator = ctx.createOscillator.bind(ctx)
    let attacks = 0
    ctx.createOscillator = () => {
      attacks++
      return oscillator()
    }
    const link = (offset, builders, begin = 0, end = 69) => {
      const gate = ctx.createGain()
      gate.gain.value = 0
      gate.gain.setValueAtTime(1, begin)
      gate.gain.setValueAtTime(0, end)
      const split = ctx.createChannelSplitter(2)
      gate.connect(split)
      for (let i = 0; i < 2; i++) split.connect(merge, i, i + offset)
      return createVoiceRack(audioNodes(ctx), { Brin: gate }, builders)
    }
    const events = (rack) => rack.read('Brin').notes.map(note => [note.part, note.index, note.time])
    const schedule = (rack, bpm, horizon) => {
      const s = { ...normal, audioTempo: bpm }
      rack.update(s, 0)
      for (let now = ctx.currentTime; now < horizon; now += 0.1)
        rack.schedule(s, now, Math.min(horizon, now + 0.22))
    }
    const reference = link(0, voiceBuilders())
    reference.update(defaults, 0)
    reference.schedule(defaults, 0, 69)
    const idle = attacks
    schedule(reference, 62, 69)
    const expected = attacks

    // Directly swap left and right sample streams after each handoff. No
    // crossfade can hide a reset in this comparison with a single deck.
    let section = link(2, shared, 0, 21.75)
    schedule(section, 76, 22.25)
    const joins = []
    const first = ctx.suspend(21)
    const rendering = ctx.startRendering()
    await first
    for (const [start, until, bpm] of [[21, 47, 62], [47, 68, 72]]) {
      const old = section
      section = link(2, shared, start + 0.75, until + 0.75)
      const before = events(old)
      schedule(section, bpm, until + 1.25)
      joins.push({ before, after: events(section) })
      const swapped = ctx.suspend(start + 1)
      await ctx.resume()
      await swapped
      old.close()
      const wait = ctx.suspend(until)
      await ctx.resume()
      await wait
    }
    const after = events(section)
    const frame = section.read('Brin')
    section.silence()
    section.schedule(normal, ctx.currentTime, 99)
    const quiet = !section.read('Brin')
    section.close()
    await ctx.resume()
    const audio = await rendering
    let difference = 0, peak = 0, silence = 0, stereo = 0, floor = Infinity
    const left = audio.getChannelData(0), right = audio.getChannelData(1)
    for (const ear of [0, 1]) {
      const expected = audio.getChannelData(ear)
      const actual = audio.getChannelData(ear + 2)
      let window = 0
      for (let i = 0; i < audio.length; i++) {
        const sample = actual[i]
        if (i < 67.9 * rate) difference = Math.max(difference, Math.abs(expected[i] - sample))
        if (i >= 68.25 * rate) silence = Math.max(silence, Math.abs(sample))
        peak = Math.max(peak, Math.abs(sample))
        stereo = Math.max(stereo, Math.abs(left[i] - right[i]))
        window = Math.max(window, Math.abs(sample))
        if (i % rate === rate - 1) {
          if (i > rate && i < 68 * rate) floor = Math.min(floor, window)
          window = 0
        }
      }
    }
    return { frame, idle, expected, attacks, joins, after, quiet, difference, peak, floor, silence, stereo }
  })
  assert.equal(result.idle, 0)
  assert.equal(result.attacks, result.expected * 2, 'the two joins must add no extra oscillators')
  for (const { before, after } of result.joins) {
    assert.ok(before.length >= 3)
    assert.deepEqual(after, before)
  }
  assert.ok(result.after.some(([, index]) => index >= 7), 'the melody continued through both joins')
  assert.ok(result.quiet && result.silence < 1e-6)
  assert.ok(result.peak > 0.04 && result.peak < 0.5 && result.stereo > 0.01)
  assert.ok(result.floor > 0.003, 'the overlapping phrases leave no dead seconds')
  assert.ok(result.difference < 0.00001, 'phase and both channels survived both deck changes')
  console.log('Brïn Éo · 69 s render', {
    attacks: result.expected, peak: result.peak, minSecondPeak: result.floor, difference: result.difference,
  })
  return result.frame
}

export async function checkBrin(page) {
  const frame = await renderBrin(page)
  await checkSharedEntry(page)
  await checkCues(page)
  await checkVoices(page)
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 840 })
  await page.evaluate(frame => {
    const { defaults } = window.model
    const el = document.createElement('sound-studio')
    el.id = 'test-brin'
    el.style.cssText = 'position:fixed;z-index:990;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto'
    Object.assign(el, { track: 'Brin', settings: { ...defaults, audioRoot: 147, audioPad: 22 }, reads: 0,
      enabled: false, paused: true, pins: [], events: [], changes: [],
      audio: { readVoice(id) { if (id === 'Brin') { el.reads++; return el.waiting ? { time: 1, waiting: true } : frame } } },
    })
    el.addEventListener('tune', ({ detail }) => {
      el.changes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    for (const type of ['pin-setting','map-lfo','instrument-note','get-audio','toggle-audio']) {
      el.addEventListener(type, ({detail}) => el.events.push([type, detail]))
    }
    document.body.append(el)
  }, frame)
  const host = page.locator('#test-brin')
  const device = host.locator('brin-studio')
  const button = name => host.getByRole('button', { name, exact: true })
  const value = key => host.evaluate((el, key) => el.settings[key], key)
  const preset = device.getByRole('combobox', { name: 'Brïn Éo preset' })
  const reads = () => host.evaluate(el => el.reads)
  const idle = async () => {
    await page.waitForTimeout(170)
    const count = await reads()
    await page.waitForTimeout(230)
    assert.equal(await reads(), count)
  }
  try {
    assert.equal(await host.locator('drone-studio').count(), 0)
    assert.ok(await device.isVisible())
    assert.equal(await host.evaluate(el => el.changes.length), 0)
    assert.equal(await device.locator('.status').innerText(), 'Audio off or paused')
    const enter = device.getByRole('combobox', { name: 'Enter', exact: true })
    assert.equal(await enter.inputValue(), '0')
    await enter.selectOption({ label: 'Next bar' })
    assert.equal(await value('audioBrinEnter'), 1)
    assert.equal(await value('audioPadEnter'), 0)
    assert.equal(await value('audioBrin'), 0)
    assert.equal(await device.locator('.status').innerText(), 'Audio off or paused')
    for (const width of [900, 812, 650, 390, 320, 280, 245]) {
      const fit = await host.evaluate(async (el, width) => {
        const { palette, updateWindowStyle } = window.model
        const theme = width === 812 ? 'Windows 95' : 'Polar'
        updateWindowStyle(el.style, { ...el.settings, ...palette(theme), theme })
        el.style.width = width + 'px'
        await new Promise(resolve => requestAnimationFrame(resolve))
        return el.scrollWidth <= el.clientWidth + 1
      }, width)
      assert.ok(fit, 'Brïn Éo width ' + width)
      const clear = await device.locator('.trace-name').evaluateAll(names =>
        names.length === 3 && names.every(name => {
          const label = name.getBoundingClientRect()
          const first = name.parentElement.querySelector('.beat').getBoundingClientRect()
          return label.right <= first.left && label.left >= name.closest('.cover').getBoundingClientRect().left
        }))
      assert.ok(clear, 'Trace names stay clear of the first beat at ' + width)
    }
    await host.evaluate(el => { el.style.width = '900px' })
    const ridge = part => device.locator('#crest-' + part).getAttribute('d')
    const atRest = await ridge('Felt')
    const mutedMix = await value('audioBrinFelt')
    const mutedCycle = await value('audioBrinFeltCycle')
    const dot = device.locator('.voice-Felt .beat').nth(3)
    assert.ok(await device.locator('.beat').evaluateAll(points =>
      points.length === 15 && points.every(p => p.offsetTop > 0 && p.offsetParent.classList.contains('print'))
    ), 'Every note is anchored to the landscape, including the Glass ridge')
    await dot.scrollIntoViewIfNeeded()
    const pos = await dot.boundingBox()
    await page.mouse.move(pos.x + pos.width/2, pos.y + pos.height/2)
    await page.mouse.down()
    await page.mouse.move(pos.x + 57, pos.y + 35, { steps: 4 })
    assert.equal(await device.locator('.cover').getAttribute('data-voice'), 'Felt')
    assert.match(await device.locator('.reading').textContent(), /Felt · \d+% · \d+ s/)
    assert.ok(await value('audioBrinFelt') < mutedMix)
    assert.ok(await value('audioBrinFeltCycle') > mutedCycle)
    assert.equal(await value('audioBrin'), 0)
    assert.notEqual(await ridge('Felt'), atRest)
    await page.mouse.up()
    assert.equal(await device.locator('.cover').getAttribute('data-voice'), null)
    const dragged = await ridge('Felt')
    await device.locator('.phrase.Felt').getByRole('slider',{name:'Mix'}).press('Home')
    assert.notEqual(await ridge('Felt'), dragged, 'Muted controls redraw the corresponding voice')
    const bows = () => host.evaluate(el => [el.settings.audioBrinBows, el.settings.audioBrinBowsCycle, el.settings.audioBrin])
    const cover = device.locator('.cover')
    const initial = await bows()
    for (const cut of [false, true]) {
      const beat = device.locator('.voice-Bows .beat').first()
      await beat.scrollIntoViewIfNeeded()
      const box = await beat.boundingBox()
      const x = box.x + box.width / 2, y = box.y + box.height / 2
      await cover.evaluate(el => el.addEventListener('pointerdown', e => { el.finger = e.pointerId }, { once: true }))
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 48, y - 20, { steps: 3 })
      const moved = await bows()
      assert.ok(moved[0] > initial[0] && moved[1] > initial[1] && moved[2] === 0)
      if (cut) await host.evaluate(el => { el.scene = {}; el.settings = { ...el.settings } })
      await cover.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel',
        { pointerId: el.finger, bubbles: true, composed: true })))
      await page.mouse.up()
      assert.deepEqual(await bows(), cut ? moved : initial)
    }
    await preset.selectOption('Orchard')
    assert.deepEqual((await bows()).slice(0, 2), [initial[0], 34])
    assert.ok(await value('audioBrin') > 0, 'a chosen sound can be heard')
    assert.equal(await value('audioPad'), 22)
    const volume = device.getByRole('slider', { name: 'Level', exact: true })
    await volume.press('End')
    assert.equal(await value('audioBrin'), 100)
    await preset.selectOption('Blue threads')
    assert.equal(await value('audioBrin'), 100)
    await device.locator('.phrase.Felt').getByRole('slider', { name: 'Cycle' }).press('ArrowRight')
    assert.equal(await value('audioBrinFeltCycle'), 44)
    assert.equal(await preset.inputValue(), '')
    await device.getByRole('combobox', { name: 'Scale' }).selectOption('2')
    assert.equal(await value('audioBrinScale'), 2)
    await button('Pin Level').click()
    await button('Unpin Level').click()
    await button('LFO C · Drift').click()
    await checkSidechain(button('Sidechain · Tail'), 'audioBrinTail')
    assert.deepEqual(await host.evaluate(el => el.events), [
      ['map-lfo', { key: 'audioBrinDrift', bit: 4 }],
    ])
    assert.equal(await reads(), 0)
    assert.ok(await host.evaluate(el => el.changes.every(s => Object.keys(s).every(k => k.startsWith('audioBrin')))))
    await preset.selectOption('Blue threads')
    assert.equal(await enter.inputValue(), '1')
    await host.evaluate(el => { el.waiting = true; el.enabled = true; el.paused = false })
    await device.getByText('Waiting for bar').waitFor()
    assert.equal(await device.locator('.beat.held').count(), 0)
    await host.evaluate(el => { el.waiting = false })
    await device.locator('.beat.held').first().waitFor({ state: 'visible' })
    await device.screenshot({ path: ".cache/brin-playing.png" })
    assert.equal(await device.locator('.playhead:visible').count(), 3)
    assert.equal(await device.locator('.pitch').evaluateAll(nodes => nodes.every(node => /\d/.test(node.textContent))), true)
    // Change the preference without sending an event to this meter.
    // A stationary display must also stop reading the audio engine.
    await device.evaluate(el => { Object.defineProperty(el.reduced, 'matches', { value: true, configurable: true }) })
    try {
      await device.locator('.beat.held').first().waitFor({ state: 'detached', timeout: 3000 })
      await idle()
    } finally {
      await device.evaluate(el => { delete el.reduced.matches })
    }
    await host.evaluate(el => { el.track = 'Drone' })
    await idle()
    await host.evaluate(el => { el.track = 'Brin' })
    await device.waitFor({ state: 'visible' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    await idle()
    assert.equal(await device.locator('.beat.held').count(), 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixBrinMute: 1 } })
    await idle()
    assert.equal(await device.locator('.status').innerText(), 'Brïn Éo muted')
    await host.evaluate(el => { el.track = 'Drone' })
    assert.ok(await host.locator('drone-studio').isVisible())
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    if (original) await page.setViewportSize(original)
  }
}

// Use the public scene transition API for the common note. The longer
// sample comparison above checks the two channels and all later attacks.
async function checkCues(page) {
  const result = await page.evaluate(async () => {
    const { SoundMixer, presets, preset } = window.model
    const scenes = ['A Slower Signal', 'Brïn Éo', 'Fields of Perihelion'].map(name =>
      preset(presets.findIndex(p => p.name === name)))
    const ctx = new OfflineAudioContext(2, 7 * 24000, 24000)
    const score = new SoundMixer(ctx)
    const bow = () => score.readVoice('Brin')?.notes.find(note => note.part === 'Bows')
    const [a, b, c] = scenes
    score.update(12, 4, a, 0)
    await score.ready
    const start = ctx.suspend(2)
    const rendering = ctx.startRendering()
    await start
    const held = [bow()]
    score.transition(a, { mode: 'Soft morph', progress: 0.75, target: b, complete: false })
    score.update(12, 4, b, 2)
    held.push(bow())
    await score.ready
    const finish = ctx.suspend(3)
    await ctx.resume()
    await finish
    score.transition(a, { mode: 'Soft morph', progress: 1, target: b, complete: true })
    score.update(12, 4, b, 3)
    const cut = ctx.suspend(5)
    await ctx.resume()
    await cut
    held.push(bow())
    score.jump(b, c)
    score.update(12, 4, c, 5)
    held.push(bow())
    await score.ready
    await ctx.resume()
    const audio = await rendering
    held.push(bow())
    const samples = audio.getChannelData(0)
    score.close()
    return { held, finite: samples.every(Number.isFinite), audible: samples.some(v => Math.abs(v) > 0.005) }
  })
  assert.ok(result.finite && result.audible)
  assert.equal(result.held[0].index, 0)
  assert.equal(result.held[0].pitch, 73.5)
  for (const bow of result.held) assert.deepEqual(bow, result.held[0])
}

async function checkVoices(page) {
  const checks = await page.evaluate(async () => {
    const { defaults, audioNodes, createVoiceRack } = window.model
    const programs = [
      { audioBrinBows: 0, audioBrinGlass: 0 }, { audioBrinFelt: 0, audioBrinGlass: 0 },
      { audioBrinBows: 0, audioBrinFelt: 0 }, { audioBrinWidth: 0 },
      { audioBrinBows: 100, audioBrinFelt: 100, audioBrinGlass: 100, audioBrinTail: 48,
        audioBrinLight: 100, audioBrinWidth: 100, audioBrinBowsCycle: 16, audioBrinFeltCycle: 17,
        audioBrinGlassCycle: 15, audioRoot: 330, audioBrinScale: 3 },
    ]
    const checks = []
    for (const [i, patch] of programs.entries()) {
      const rate = i % 2 ? 44100 : 48000
      const seconds = i === 4 ? 38 : 8
      const ctx = new OfflineAudioContext(2, seconds * rate, rate)
      const rack = createVoiceRack(audioNodes(ctx), { Brin: ctx.destination })
      const s = { ...defaults, audioBrin: 100, ...patch }
      rack.update(s, 0)
      rack.schedule(s, 0, seconds)
      const audio = await ctx.startRendering()
      const a = audio.getChannelData(0)
      const b = audio.getChannelData(1)
      let peak = 0, stereo = 0
      for (let j = 0; j < a.length; j++) {
        peak = Math.max(peak, Math.abs(a[j]), Math.abs(b[j]))
        stereo = Math.max(stereo, Math.abs(a[j] - b[j]))
      }
      checks.push({ peak, stereo })
      rack.close()
    }
    return checks
  })
  for (const { peak } of checks) assert.ok(peak > 0.01 && peak < 0.65)
  assert.equal(checks[3].stereo, 0)
  assert.ok(checks[4].stereo > 0.02)
  console.log('Brïn Éo · isolated Felt, Bows, Glass, mono and dense peaks', checks.map(c => c.peak))
}

// The second deck must stay quiet even when the first already has matching
// notes in flight. Cancelling and re-arming reuses those same oscillators.
async function checkSharedEntry(page) {
  const result = await page.evaluate(async () => {
    const { audioNodes, defaults, voiceBuilders, createVoiceRack } = window.model
    const rate = 32000
    const ctx = new OfflineAudioContext(4, 3 * rate, rate)
    const merge = ctx.createChannelMerger(4)
    merge.connect(ctx.destination)
    const library = voiceBuilders()
    let attacks = 0
    const oscillator = ctx.createOscillator.bind(ctx)
    ctx.createOscillator = () => { attacks++; return oscillator() }
    const decks = [0, 2].map(offset => {
      const gate = ctx.createGain()
      const split = ctx.createChannelSplitter(2)
      gate.connect(split)
      for (const i of [0, 1]) split.connect(merge, i, offset + i)
      return createVoiceRack(audioNodes(ctx), { Brin: gate }, library)
    })
    const [base, next] = decks
    const live = { ...defaults, audioBrin: 75, audioBrinBowsAttack: .1 }
    const sync = { ...live, audioBrinEnter: 1 }
    base.update(live, 0)
    base.schedule(live, 0, 3)
    const original = attacks
    const start = ctx.suspend(.8)
    const rendering = ctx.startRendering()
    await start
    next.update(sync, 0)
    next.pulse(sync, 16, 1, .125)
    const pending = next.read('Brin')?.waiting
    next.update({ ...sync, audioBrin: 0 }, 0)
    const again = ctx.suspend(1.84)
    await ctx.resume()
    await again
    next.update(sync, 0)
    next.pulse(sync, 32, 2, .125)
    const measure = ctx.suspend(2.6)
    await ctx.resume()
    await measure
    const notes = decks.map(deck => deck.read('Brin')?.notes.map(n => n.time))
    await ctx.resume()
    const audio = await rendering
    for (const deck of decks) deck.close()
    let early = 0, delta = 0, peak = 0
    for (const i of [0, 1]) {
      const a = audio.getChannelData(i), b = audio.getChannelData(i + 2)
      for (let j = 0; j < audio.length; j++) {
        if (j < 2 * rate) early = Math.max(early, Math.abs(b[j]))
        if (j >= 2.4 * rate) {
          delta = Math.max(delta, Math.abs(a[j] - b[j]))
          peak = Math.max(peak, Math.abs(b[j]))
        }
      }
    }
    return { pending, original, attacks, early, peak, delta, notes }
  })
  assert.ok(result.pending)
  assert.equal(result.early, 0)
  assert.ok(result.peak > .005)
  assert.equal(result.attacks, result.original)
  assert.deepEqual(result.notes, [[0, .6], [0, .6]])
  assert.ok(result.delta < 1e-5, JSON.stringify(result))
  console.log('Brïn Éo shared entrance', result)
}
