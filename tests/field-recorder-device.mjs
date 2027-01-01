import { checkSidechain } from './sidechain-controls.mjs'
import { withSoundRoute } from './sound-route.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import takesOnTape from '../packages/waterfall-core/src/sim/field-recordings.json' with { type: 'json' }

// Exercise the bundled recording and the actual filter, mixer and monitoring
// chain. Offline rendering cannot unmute a listener or open an input device.
async function renderWater(page, host) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export * from './packages/waterfall-core/src/sim/sound-studio'
      export { areaResponse } from './packages/waterfall-core/src/sim/environmental-acoustics'` },
    bundle: true,
    write: false, format: 'esm', target: 'es2022', minify: true,
  })
  const source = `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
  const water = '**/audio/water.wav'
  const file = route => route.fulfill({ path: 'packages/waterfall-core/public/audio/water.wav', contentType: 'audio/wav' })
  await page.route(water, file)
  try {
    const takes = await host.evaluate(async (el, source) => {
      const { createStudio } = await import(source)
      const { defaults } = window.model
      async function render(level, patch = {}) {
        const rate = 32000, ctx = new OfflineAudioContext(2, rate * 2, rate)
        const studio = createStudio(ctx)
        try {
          studio.update(17, 0, {
            ...defaults, audioField: level, audioMixFieldSolo: 1, audioSwell: 0,
            audioTapeBLevel: -60, audioResponse: 0, audioDrops: 0, ...patch,
          }, 0)
          const loading = studio.readField().state
          await studio.ready
          studio.meterLevels('Field')
          const sample = level === 50 && ctx.suspend(.5).then(() => {
            el.early = studio.readField()
            return ctx.resume()
          })
          const [output] = await Promise.all([ctx.startRendering(), sample])
          const meters = [...studio.meterLevels('Field')]
          const reading = studio.readField()
          if (level === 50) {
            el.reading = reading
            el.levels = meters
          }
          // Let the initial noise crossfade settle before comparing levels.
          const left = output.getChannelData(0), right = output.getChannelData(1)
          let energy = 0, peak = 0
          for (let i = rate * 1.5; i < left.length; i++) {
            peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
            energy += left[i] ** 2 + right[i] ** 2
          }
          studio.silence()
          return {
            peak, rms: Math.sqrt(energy / rate), meters, loading,
            state: reading.state, duration: reading.duration, position: reading.position,
            silent: !studio.readField() && studio.meterLevels('Field').every(n => n === 0),
          }
        } finally { studio.close() }
      }
      const full = await render(100)
      return { full, half: await render(50), off: await render(0), muted: await render(100, { audioMixFieldMute: 1 }) }
    }, source)
    const { full, half, off, muted } = takes
    for (const take of Object.values(takes)) {
      assert.equal(take.loading, 'loading')
      assert.equal(take.state, 'loop')
      assert.ok(Math.abs(take.duration - 18.50621875) < 1 / 32000)
      assert.equal(take.position, 2)
      assert.ok(take.silent)
    }
    assert.ok(full.rms > 0.01 && full.peak < 1)
    assert.ok(full.rms > half.rms * 1.7 && full.rms < half.rms * 2.1)
    assert.ok(full.meters.every((peak, ear) => peak > .01 && Math.abs(peak / half.meters[ear] - 2) < .01))
    for (const take of [off, muted]) {
      assert.equal(take.peak, 0)
      assert.deepEqual(take.meters, [0, 0])
    }
    console.log('Field level 0 / 50 / 100% RMS', off.rms, half.rms, full.rms)
    await (await import('./field-loop-render.mjs')).checkFieldLoops(page, host, source)
    return { playing: half.meters, muted: muted.meters }
  } finally { await page.unroute(water, file) }
}

async function checkTransport(page, host, meters) {
  const dial = host.locator('field-transport')
  const snapshot = () => dial.evaluate(el => {
    const all = selector => [...el.shadowRoot.querySelectorAll(selector)]
    const angle = node => Number(node.getAttribute('transform').slice(7, -1))
    return {
      radius: all('.winding').map(node => +node.getAttribute('r')),
      angle: all('.flange').map(angle),
      tape: all('.tape').map(node => node.getAttribute('d')),
    }
  })
  const counter = text => dial.locator('.counter').getByText(text, { exact: true }).waitFor()
  const swap = () => host.evaluate(el => { [el.early, el.reading] = [el.reading, el.early] })
  const pointer = () => host.locator('field-peaks .needle').evaluateAll(nodes => nodes.map(n => n.style.transform))
  await counter('02.0')
  const second = await snapshot()
  await swap()
  await counter('00.5')
  const first = await snapshot()
  assert.ok(second.radius[0] < first.radius[0] && second.radius[1] > first.radius[1])
  const area = state => state.radius.reduce((sum,r) => sum + r*r, 0)
  assert.ok(Math.abs(area(first) - area(second)) < 1e-6)
  assert.notDeepEqual(first.tape, second.tape)
  const travel = first.angle.map((a,i) => a - second.angle[i])
  assert.ok(travel[0] > 0 && travel[1] > travel[0], 'smaller take-up pack turns faster')
  const playing = await pointer()
  await host.evaluate((el, levels) => { el.levels = levels }, meters.muted)
  await host.locator('[aria-label="Recording dry left peak"][aria-valuetext="Silent"]').waitFor()
  assert.deepEqual(await pointer(), ['rotate(-53deg)', 'rotate(-53deg)'])
  assert.ok(playing.every(n => n && n !== 'rotate(-53deg)'))
  assert.deepEqual(await snapshot(), first, 'the clock is stationary while the signal changes')
  await host.evaluate((el, levels) => { el.levels = levels }, meters.playing)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await host.locator('.wave i').waitFor({state:'hidden'})
  await page.waitForFunction(() => {
    const panel = document.getElementById('field-recorder-test')
    const screen = panel.shadowRoot.querySelector('field-screen')
    const motor = screen.shadowRoot.querySelector('field-transport')
    return motor.shadowRoot.querySelector('.flange').getAttribute('transform') === 'rotate(-16)'
  })
  const atRest = await snapshot()
  await swap()
  await counter('02.0')
  assert.deepEqual(await snapshot(), atRest, 'counter continues with motion suppressed')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await host.locator('.wave i').waitFor()
  console.log('Field transport at 0.5 and 2 seconds', { supply: [first.radius[0], second.radius[0]],
    takeUp: [first.radius[1], second.radius[1]], travel, needles: playing })
}

// Opening the recorder is a view choice. It must never switch on audio, write
// the scene or keep changing tabs as the live controls move.
async function checkOpening(page) {
  const opened = await page.evaluate(async () => {
    const { defaults } = window.model
    const cases = []
    for (const [rig, take, key] of [[0, 0], [1, 0], [0, 5], [1, 0, 'audioFieldIn'], [1, 0, 'audioFieldRelease'], [0, 0, 'audioFieldMic3Aim']]) {
      const el = document.createElement('field-recorder')
      el.pins = []
      el.settings = { ...defaults, audioFieldRigEnable: rig, audioFieldTake: take }
      el.running = false
      const writes = []
      for (const type of ['tune', 'get-audio', 'toggle-audio']) el.addEventListener(type, () => writes.push(type))
      if (key) el.openSetting(key)
      document.body.append(el)
      try {
        await el.updateComplete
        const tab = () => el.shadowRoot.querySelector('nav [aria-pressed=true]').textContent
        if (key === 'audioFieldRelease' && !el.shadowRoot.querySelector('details').open) throw Error('Hidden loop controls')
        const first = tab()
        el.shadowRoot.querySelector('nav [aria-pressed=false]').click()
        el.settings = { ...el.settings, audioFieldRigEnable: 1 - rig }
        await el.updateComplete
        cases.push([first, tab(), writes])
      } finally { el.remove() }
    }
    return cases
  })
  const tape = ['Tape', 'Microphones', []], mics = ['Microphones', 'Tape', []]
  assert.deepEqual(opened, [tape, mics, mics, tape, tape, mics])
}

async function checkQuickSetups(page, host, desk) {
  const button = name => desk.getByRole('button', { name, exact: true })
  const press = name => button(name).click()
  const patch = values => host.evaluate((el, values) => { el.settings = { ...el.settings, ...values } }, values)
  const sound = () => host.evaluate(({ settings: s }) => [s.audioFieldMic1Rail, s.audioFieldMic1Model, s.audioFieldRigWet])
  await desk.getByLabel('Mic arrangement', { exact: true }).selectOption({ label: 'Eight stands' })
  await patch({ audioField: 0, audioFieldRigMix: 0, audioFieldRigListen: 4, audioMixFieldMute: 1 })
  await press('Select mic 2, Studio valve')
  const before = await host.evaluate(el => el.settings)
  await press('Solo recording')
  assert.equal(await host.evaluate(el => el.settings.audioMixFieldSolo), 1)
  await press('Solo recording')
  await press('Underwater')
  assert.deepEqual(await sound(), [1, 10, 18])
  assert.deepEqual(await host.evaluate(({ settings: s }) =>
    [s.audioField, s.audioFieldRigMix, s.audioFieldRigListen, s.audioFieldMic2Model, s.audioMixFieldMute]),
  [36, 100, 0, 0, 1])
  const mic = desk.locator('field-stand-map .body')
  await mic.scrollIntoViewIfNeeded()
  const box = await mic.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    await page.mouse.move(x + 5, y - 65, { steps: 6 })
    assert.deepEqual(await sound(), [2, 4, 9])
    await page.mouse.move(x + 10, y + 74, { steps: 9 })
    assert.deepEqual(await sound(), [0, 5, 78])
    await page.keyboard.press('Escape')
    assert.deepEqual(await sound(), [1, 10, 18])
  } finally { await page.mouse.up() }
  await desk.getByLabel('Nature recording', { exact: true }).selectOption({ label: 'Glass rain' })
  assert.equal(await host.evaluate(el => el.settings.audioFieldMic1Level), 0)
  for (const [name, angle] of [['front left', -45], ['front right', 45], ['rear left', -135], ['rear right', 135]]) {
    await press(`Focus ${name}`)
    assert.deepEqual(await host.evaluate(({ settings: s }) => [s.audioFieldMic1Model, s.audioFieldMic1Aim]), [6, angle])
  }
  await press('Original')
  await press('Restore')
  assert.deepEqual(await host.evaluate(el => el.settings), before)
  assert.equal(await button('Remove mic 2, Studio valve').getAttribute('aria-pressed'), 'true')
  await patch({ audioField: 4 })
  await press('Bank echo')
  await press('Keep')
  await press('Crest')
  assert.deepEqual(await sound(), [2, 5, 78], 'Keep returns the map to manual placement')
  assert.equal(await host.evaluate(el => el.settings.audioField), 4)
  await press('Underwater')
  await patch({ audioFieldMic1Aim: 21 })
  assert.equal(await button('Restore').count(), 0, 'a competing edit ends the trial')
  await press('Crest spray')
  await host.evaluate(el => { el.scene = {} })
  assert.equal(await button('Restore').count(), 0, 'a matching scene is a different visit')
  await host.evaluate(el => { el.settings = { ...window.model.defaults } })
}

export async function checkFieldRecorder(page) {
  await checkOpening(page)
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const host = page.locator('#field-recorder-test')
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const el = document.createElement('field-recorder')
    el.id = 'field-recorder-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.settings = { ...defaults }
    el.pins = []
    el.writes = []
    el.signals = []
    el.held = new Map()
    el.addEventListener('hold-setting', ({ detail: { key, hold } }) => {
      if (hold.value === undefined) el.held.delete(hold)
      else el.held.set(hold, key)
    })
    el.polls = 0
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'get-audio', 'toggle-audio', 'instrument-note', 'open-input'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    el.readField = () => { el.polls++; return el.reading }
    el.meterLevels = id => { el.polls++; return id === 'Field' ? el.levels : [0, 0] }
    document.body.append(el)
  })
  try {
    const meters = await renderWater(page, host)
    const status = () => host.locator('.status').textContent()
    const patch = values => host.evaluate((el, values) => { el.settings = { ...el.settings, ...values } }, values)
    const held = () => host.evaluate(el => [...el.held.values()].sort())
    const repeatAcrossTake = async (control, field) => {
      const saved = await host.evaluate((el, key) => ({
        audioFieldTake: el.settings.audioFieldTake, [key]: el.settings[key],
      }), field)
      await control.focus()
      await page.keyboard.down('ArrowRight')
      try {
        assert.ok((await held()).includes(field))
        await patch({ ...saved, audioFieldTake: saved.audioFieldTake + 1 })
        assert.deepEqual(await held(), [], 'a new take releases the old keyboard hold')
        const writes = await host.evaluate(el => el.writes.length)
        await page.keyboard.down('ArrowRight')
        assert.equal(await host.evaluate(el => el.writes.length), writes, 'a repeat cannot edit the replacement take')
        assert.deepEqual(await held(), [])
      } finally {
        await page.keyboard.up('ArrowRight')
        await patch(saved)
      }
    }
    const knob = host.getByRole('slider', { name: 'Field level', exact: true })
    const value = () => host.evaluate(el => el.settings.audioField)
    assert.match(await status(), /off or paused/)
    assert.equal(await host.evaluate(el => el.polls), 0)
    assert.deepEqual(await host.evaluate(el => el.writes), [])
    assert.equal(await host.getByRole('slider').count(), 5)
    assert.equal(await host.getByRole('slider', {name:/^Waveform/}).count(), 4)
    await host.getByRole('button', { name: 'Edit value · Field level' }).click()
    const input = host.getByLabel('Exact value · Field level')
    await input.fill('50')
    await input.press('Enter')
    assert.equal(await value(), 50)
    await host.evaluate(el => { el.running = true })
    await host.locator('.trace').waitFor()
    assert.match(await host.locator('.position').textContent(), /2\.0\s*\/\s*18\.5 s/)
    for (const [ear, peak] of meters.playing.entries()) {
      const side = ear ? 'right' : 'left'
      const rail = host.getByRole('meter', { name: `Recording dry ${side} peak` })
      const db = (20 * Math.log10(peak)).toFixed(1)
      await rail.and(host.locator(`[aria-valuenow="${db}"]`)).waitFor()
    }
    await checkTransport(page, host, meters)
    for (const width of [650, 390, 270, 900]) {
      await host.evaluate((el, w) => { el.style.width = `${w}px` }, width)
      await host.screenshot({ path: `.cache/field-${width}.png` })
    }
    await knob.press('ArrowRight')
    assert.equal(await value(), 51)
    const box = await knob.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 18, y - 20, { steps: 5 })
    await page.mouse.up()
    assert.ok(await value() > 65)
    assert.ok(await host.evaluate(el => el.writes.length >= 5 && el.writes.every(w => Object.keys(w).join() === 'audioField')))
    await knob.dblclick()
    assert.equal(await value(), await page.evaluate(() => window.model.defaults.audioField))
    for (const name of ['Pin Field level', 'LFO A · Field level'])
      await host.getByRole('button', { name, exact: true }).click()
    await checkSidechain(host.getByRole('button', { name: 'Sidechain · Field level', exact: true }), 'audioField')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioField'], ['map-lfo', { key: 'audioField', bit: 1 }],
    ])
    const take = host.getByRole('combobox', { name: 'Recording', exact: true })
    assert.match(await take.innerText(), /Flowing water/)
    const choices = host.locator('face-picker').getByRole('option')
    await take.click()
    const buttonBox = await take.boundingBox()
    const listBox = await host.locator('face-picker #picker').boundingBox()
    assert.ok(buttonBox.width >= 110 && buttonBox.height <= 45)
    assert.ok(Math.abs(listBox.x - buttonBox.x) < 2, 'recording list lines up under the selector')
    assert.ok(listBox.y >= buttonBox.y + buttonBox.height || listBox.y + listBox.height <= buttonBox.y)
    const waves = await choices.evaluateAll(rows => rows.map(row => {
      const path = row.querySelector('svg path')
      const rect = path?.getBoundingClientRect()
      return [path?.getAttribute('d'), rect?.width, rect?.height]
    }))
    assert.equal(waves.length, takesOnTape.length + 1)
    assert.equal(new Set(waves.map(([path]) => path)).size, waves.length)
    assert.ok(waves.every(([path, width, height]) => path && width > 90 && height > 5))
    await choices.last().hover()
    await take.press('Escape')
    assert.equal(await host.evaluate(el => el.settings.audioFieldTake), 0, 'browsing leaves playback alone')
    const before = await value()
    await take.click()
    await choices.filter({hasText: 'Shore wash'}).click()
    assert.equal(await value(), before)
    assert.equal(await host.evaluate(el => el.settings.audioFieldTake), 3)
    await host.evaluate(el => { el.reading = el.shore })
    await host.locator('.source').getByText('Shore wash').waitFor()
    const wave = host.locator('.wave')
    const area = await wave.boundingBox()
    const touch = (x, y) => page.mouse.click(area.x + area.width * x, area.y + area.height * y)
    const params = () => host.evaluate(({ settings: s }) => [
      s.audioFieldIn, s.audioFieldOut, s.audioFieldAttack, s.audioFieldRelease,
    ])
    await touch(.1,.8)
    await touch(.9,.8)
    await touch(.3,.2)
    await touch(.78,.2)
    assert.deepEqual(await params(), [10,90,25,15])
    const fadeIn = host.getByRole('slider', { name: 'Waveform · Fade in' })
    await fadeIn.press('ArrowUp')
    assert.deepEqual(await params(), [10,90,26,15])
    await fadeIn.press('ArrowDown')
    await fadeIn.press('Shift+ArrowRight')
    assert.deepEqual(await params(), [11,91,25,15])
    await fadeIn.press('Shift+ArrowLeft')
    const middle = area.y + .5 * area.height
    const start = area.x + area.width * .5
    await page.mouse.move(start, middle)
    await page.mouse.down()
    await page.mouse.move(start + .05 * area.width, middle, { steps: 3 })
    assert.deepEqual(await params(), [15,95,25,15])
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await params(), [10,90,25,15])
    await repeatAcrossTake(fadeIn, 'audioFieldAttack')
    // Hold a trim while a route changes the recording. The controls remain
    // anchored to the saved take even when the trace follows another one.
    await host.evaluate(el => { el.base = el.settings; el.running = false })
    await fadeIn.focus()
    await page.keyboard.down('ArrowRight')
    try {
      assert.deepEqual(await held(), ['audioFieldAttack'])
      await patch({ audioFieldTake: 0 })
      assert.match(await take.innerText(), /Shore wash/)
      await host.locator('.source').getByText('Flowing water').waitFor()
      assert.deepEqual(await held(), ['audioFieldAttack'], 'automation leaves the hand in charge')
      await host.evaluate(el => { el.base = { ...el.base, audioFieldTake: 4 } })
      assert.deepEqual(await held(), [], 'a masked edit still replaces the take')
      const writes = await host.evaluate(el => el.writes.length)
      await page.keyboard.down('ArrowRight')
      assert.equal(await host.evaluate(el => el.writes.length), writes)
    } finally {
      await page.keyboard.up('ArrowRight')
      await host.evaluate(el => {
        el.settings = { ...el.base, audioFieldTake: 3, audioFieldAttack: 25 }
        el.base = undefined
        el.running = true
      })
    }
    await host.locator('.position').waitFor()
    for (const action of ['release', 'cancel', 'crossing', 'take']) {
      await page.mouse.move(start, middle)
      await page.mouse.down()
      try {
        assert.deepEqual(await held(), [], 'the stationary cut leaves both edges free')
        await page.mouse.move(start + .05 * area.width, middle)
        assert.deepEqual(await held(), ['audioFieldIn', 'audioFieldOut'])
        await wave.dispatchEvent('pointercancel', { pointerId: 77 })
        assert.deepEqual(await params(), [15,95,25,15])
        if (action === 'take') {
          await patch({ audioFieldTake: 4, audioFieldIn: 17, audioFieldOut: 72 })
          assert.deepEqual(await held(), [])
          await page.mouse.move(start + .08 * area.width, middle)
        } else await patch({ audioFieldIn: action === 'crossing' ? 94 : 23 })
        if (action !== 'release') await page.keyboard.press('Escape')
      } finally { await page.mouse.up() }
      assert.deepEqual(await held(), [])
      const expected = { release: [23,95], cancel: [23,90], crossing: [94,95], take: [17,72] }
      assert.deepEqual(await params(), [...expected[action],25,15], action)
      await patch({ audioFieldTake: 3, audioFieldIn: 10, audioFieldOut: 90 })
    }
    const open = host.locator('details > summary')
    await open.click()
    assert.equal(await host.locator('details flow-slider').count(), 4)
    assert.equal(await host.locator('details select').count(), 0)
    await host.getByRole('slider', {name:'Loop in',exact:true}).press('ArrowRight')
    await host.getByRole('slider', {name:'Fade out',exact:true}).press('ArrowUp')
    assert.deepEqual(await params(), [11,90,25,16])
    await host.evaluate(el => { el.reading = { ...el.shore, duration: el.shore.duration * .79 } })
    await host.locator('.position').getByText(/18\.7 s/).waitFor()
    await withSoundRoute(host, 'audioFieldOut', -45 / 99, { audioFieldOut: 85 }, async ({ read, sample, unlink }) => {
      assert.deepEqual(await read(), [85, 40])
      const setIn = async value => {
        await host.getByRole('button', { name: 'Edit value · Loop in', exact: true }).click()
        const input = host.getByLabel('Exact value · Loop in', { exact: true })
        await input.fill(String(value))
        await input.press('Enter')
      }
      await setIn(60)
      for (const depth of [1, .8, .6, .4, .2, 0, 1]) {
        await sample(depth)
        const ends = await host.locator('field-screen').evaluate(el => [
          el.region.start, el.region.end, el.sounding.start, el.sounding.end,
        ])
        assert.deepEqual(ends, [60, 85, 60, Math.max(61, 85 - Math.round(45 * depth))])
      }
      await unlink()
      assert.deepEqual((await params()).slice(0, 2), [60, 85])
      await setIn(90)
      assert.deepEqual((await params()).slice(0, 2), [84, 85])
    })
    await host.screenshot({ path: '.cache/field-open.png' })
    await host.evaluate(el => { el.style.width = '360px' })
    await host.screenshot({ path: '.cache/field-360.png' })
    const clip = await wave.boundingBox(), level = await knob.boundingBox()
    assert.ok(clip.y + clip.height <= level.y, 'The recording and loop handles precede the gain on phones')
    await wave.locator('.release').press('Tab')
    assert.ok(await host.locator('.gain').evaluate(el => el.matches(':focus-within')),
      'Tab moves from the last fade handle into the gain controls')
    // Keep all four grips reachable even when the exact draw points
    // coincide at the middle of a 1% loop.
    await patch({ audioFieldIn: 99, audioFieldOut: 100, audioFieldAttack: 50, audioFieldRelease: 50 })
    for (const [a,b] of [['start','end'], ['attack','release']]) {
      const left = await wave.locator(`.${a}`).boundingBox()
      const right = await wave.locator(`.${b}`).boundingBox()
      assert.ok(left.x + left.width <= right.x + .1)
    }
    await patch({ audioFieldIn: 11, audioFieldOut: 90, audioFieldAttack: 25, audioFieldRelease: 16 })
    await host.evaluate(el => { el.style.width = '900px'; el.running = false })
    await take.click()
    await take.press('End')
    await take.press('Enter')
    for (let index = takesOnTape.length; index >= 7; index--) {
      const { name, mix, channels } = takesOnTape[index - 1]
      await host.locator('.source').getByText(name).waitFor()
      const rate = channels === 4 ? '48 kHz · 240k' : mix ? '32 kHz · 224k' : '48 kHz · 224k'
      assert.ok((await host.locator('.format').textContent()).includes(rate), name)
      assert.equal(await host.locator('.wave .preview path').getAttribute('d'), waves[index][0])
      await take.click()
      await take.press('ArrowUp')
      await take.press('Enter')
    }
    await host.locator('.source').getByText('Garden at dawn').waitFor()
    assert.equal(await host.locator('.wave .preview path').getAttribute('d'), waves[6][0])
    await take.click()
    await take.press('ArrowUp')
    await take.press('Enter')
    assert.equal(await host.locator('.wave .preview path').getAttribute('d'), waves[5][0])
    assert.equal(await host.locator('.preview').count(), 1)
    assert.equal(await host.locator('.wave i').count(), 0)
    await host.locator('.source').getByText('Glass rain').waitFor()
    assert.match(await host.locator('.format').textContent(), /Quad Opus/)
    await take.click()
    await take.press('ArrowUp')
    await take.press('Enter')
    await host.locator('.source').getByText('Canopy rain').waitFor()
    assert.equal(await host.locator('.wave .preview path').getAttribute('d'), waves[4][0])
    assert.match(await status(), /off or paused/)
    assert.equal(await host.evaluate(el => el.signals.length), 2, 'no transport or capture command')
    await host.evaluate(el => { el.running = true })
    await knob.press('Home')
    assert.match(await status(), /Raise Field level/)
    await patch({ audioField: 50, audioLevel: 0 })
    assert.match(await status(), /Master/)
    await patch({ audioLevel: 55, audioMixFieldMute: 1 })
    assert.match(await status(), /muted/)
    await patch({ audioMixFieldMute: 0, audioMixFallsSolo: 1 })
    assert.match(await status(), /soloed/)
    await patch({ audioMixFallsSolo: 0, audioMixFieldDry: -60, audioMixFieldTapeB: -60 })
    assert.match(await status(), /Dry and sends off/)
    await patch({ audioMixFieldTapeB: -5 })
    assert.match(await status(), /Dry off · via B/)
    await host.evaluate(el => { el.reading = { state: 'fallback' } })
    await host.getByText('Recording unavailable').waitFor()
    assert.equal(await host.locator('.trace').count(), 0)
    // A busy frame can take longer than 120 ms. Start counting when Chrome
    // reports the hidden screen, in the same delivery as its meter observer.
    const polls = await host.evaluate(el => new Promise((resolve, reject) => {
      const hidden = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) return
        hidden.disconnect()
        clearTimeout(limit)
        resolve(el.polls)
      })
      const limit = setTimeout(() => {
        hidden.disconnect()
        reject(new Error('The Field Recorder screen did not leave the viewport'))
      }, 3000)
      hidden.observe(el.shadowRoot.querySelector('field-screen'))
      el.style.display = 'none'
    }))
    await page.waitForTimeout(150)
    assert.equal(await host.evaluate(el => el.polls), polls)
    const problems = await host.evaluate(async el => {
      el.style.display = 'block'
      el.style.maxHeight = 'none'
      const bad = []
      const field = el.shadowRoot.querySelector('flow-slider')
      const screen = el.shadowRoot.querySelector('field-screen')
      const dial = field.shadowRoot.querySelector('input')
      const peaks = screen.shadowRoot.querySelector('field-peaks')
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [940, 900, 790, 650, 575, 574, 420, 390, 370, 320, 270, 245]) {
          el.style.width = `${width}px`
          let previous
          for (const level of [0, 100]) {
            el.settings = { ...el.settings, audioField: level, audioMixFieldDry: 0, audioMixFieldMute: level ? 1 : 0 }
            await el.updateComplete
            await field.updateComplete
            for (const target of [el, field, screen, ...el.shadowRoot.querySelectorAll('.case,header,footer,.gain,.trim,.device-choice,.trim flow-slider'), ...screen.shadowRoot.querySelectorAll('.deck,.wave,.source,section,aside,field-transport,field-peaks'), ...peaks.shadowRoot.querySelectorAll('.meters,.value')]) {
              if (target.scrollWidth > target.clientWidth + 1) bad.push([theme, width, target.localName, target.className, target.scrollWidth - target.clientWidth])
            }
            const { x, y } = dial.getBoundingClientRect()
            if (previous && (previous.x !== x || previous.y !== y)) bad.push([theme, width, 'moved'])
            previous = { x, y }
          }
        }
      }
      return bad
    })
    assert.deepEqual(problems, [])
    await host.evaluate(el => {
      el.style.width = '390px'
      el.style.maxHeight = '100dvh'
      el.running = false
      el.settings = { ...window.model.defaults }
    })
    await host.getByRole('button', { name: 'Microphones', exact: true }).click()
    const desk = host.locator('field-mic-desk')
    // The inspector can make the first mapping on a fresh stand.
    const routes = desk.locator('.routes parameter-routes')
    assert.equal(await routes.locator('button[data-bit]').count(), 5)
    await routes.getByRole('button', { name: /^LFO A · / }).click()
    assert.deepEqual(await host.evaluate(el => el.signals.at(-1)), ['map-lfo', { key: 'audioFieldMic1Aim', bit: 1 }])
    assert.equal(await host.locator('input[type=file]').count(), 0)
    await checkQuickSetups(page, host, desk)
    const takes = desk.getByLabel('Nature recording', { exact: true })
    const written = await desk.evaluate(async el => {
      const { settings, base } = el
      el.base = { ...settings, audioFieldTake: 5, audioFieldRigSpace: 2 }
      el.settings = { ...settings, audioFieldTake: 0, audioFieldRigSpace: 1 }
      try {
        await el.updateComplete
        return ['Nature recording', 'Recording space'].map(name =>
          el.shadowRoot.querySelector(`select[aria-label="${name}"]`).selectedIndex)
      } finally {
        Object.assign(el, { settings, base })
        await el.updateComplete
      }
    })
    assert.deepEqual(written, [5, 2], 'take and room selectors stay on the saved recording')
    await takes.selectOption({ label: 'Glass rain' })
    assert.equal(await host.evaluate(el => el.settings.audioFieldTake), 5)
    await desk.locator('.take').getByText('Quad', { exact: true }).waitFor()
    const pickup = desk.locator('field-pickup')
    const meter = pickup.getByRole('meter')
    assert.equal(await pickup.getByRole('img').count(), 4)
    assert.equal(await meter.getAttribute('aria-valuetext'), 'Off')
    await takes.selectOption({ label: 'Flowing water' })
    assert.equal(await pickup.getByRole('img').count(), 2)
    const mic = desk.locator('.strip').first()
    assert.equal(await desk.locator('field-stand-controls').getByRole('button', { name: /Remove/ }).count(), 0)
    await mic.getByRole('button', { name: /^Remove mic 1,/ }).click()
    assert.deepEqual(await host.evaluate(({ settings: s }) => [s.audioFieldMic1Model, s.audioFieldRigEnable]), [0, 0])
    assert.equal(await mic.getByRole('button', { name: 'Add mic 1' }).count(), 1)
    assert.equal(await desk.locator('.strips input').count(), 0)
    assert.equal(await desk.getByLabel('Recording space', { exact: true }).locator('option').count(), 5)
    assert.equal(await desk.getByLabel('Mic arrangement', { exact: true }).locator('option:enabled').count(), 7)
    await desk.getByLabel('Recording space', { exact: true }).selectOption({ label: 'Gorge' })
    assert.equal(await host.evaluate(el => el.settings.audioFieldRigEnable), 0, 'room edits on an empty stand leave the tape audible')
    await mic.getByRole('button', { name: 'Add mic 1' }).click()
    assert.equal(await desk.locator('.locker section button').count(), 13)
    await desk.locator('.locker').getByRole('button', { name: /Parabolic dish/ }).click()
    assert.equal(await host.evaluate(el => el.settings.audioFieldMic1Model), 13)
    await desk.getByRole('button', { name: /Choose mic 1 · Parabolic dish/ }).click()
    await desk.locator('.locker').getByRole('button', { name: /Long shotgun/ }).click()
    assert.equal(await mic.getByRole('button', { name: /^Remove mic 1, Long shotgun/ }).count(), 1)
    await desk.getByRole('button', { name: 'Channel', exact: true }).click()
    await desk.getByRole('button', { name: 'Mute mic 1' }).click()
    assert.equal(await host.evaluate(el => el.settings.audioFieldMic1Mute), 1)
    await desk.getByRole('button', { name: 'Solo mic 1' }).click()
    assert.equal(await host.evaluate(el => el.settings.audioFieldRigListen), 1)
    await desk.getByRole('button', { name: 'Solo mic 1' }).click()
    await desk.getByRole('button', { name: 'Mute mic 1' }).click()
    assert.deepEqual(await host.evaluate(el => [el.settings.audioFieldRigEnable, el.settings.audioFieldMic1Model]), [1, 6])
    const mute = desk.getByRole('button', { name: 'Mute mic 1' })
    const solo = desk.getByRole('button', { name: 'Solo mic 1' })
    const beforeChannels = await host.evaluate(el => {
      el.base = el.settings
      el.settings = { ...el.base, audioFieldMic1Mute: 1, audioFieldRigListen: 1 }
      return el.writes.length
    })
    assert.ok(await mic.evaluate(node => node.hasAttribute('data-solo')), 'the strip follows the sounding mic')
    assert.equal(await mute.getAttribute('aria-pressed'), 'false')
    assert.equal(await solo.getAttribute('aria-pressed'), 'false')
    await mute.click()
    await solo.click()
    assert.deepEqual(await host.evaluate((el, start) => el.writes.slice(start), beforeChannels),
      [{ audioFieldMic1Mute: 1 }, { audioFieldRigListen: 1 }])
    await host.evaluate(el => {
      el.base = { ...el.base, audioFieldRigListen: 1 }
      el.settings = { ...el.base, audioFieldRigListen: 0, audioFieldMic1Model: 0 }
    })
    assert.equal(await solo.getAttribute('aria-pressed'), 'true')
    assert.ok(await mute.isEnabled(), 'a silent live stand still has a saved mic')
    await mute.click()
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { audioFieldMic1Mute: 1, audioFieldRigListen: 0 })
    await host.evaluate(el => {
      el.settings = { ...el.base, audioFieldRigListen: 0 }
      el.base = undefined
    })
    await desk.getByLabel('Mic arrangement', { exact: true }).selectOption({ label: 'Full circle' })
    assert.equal(await host.evaluate(el => el.settings.audioFieldMic1Model), 9)
    const setup = desk.getByLabel('Mic arrangement', { exact: true })
    assert.equal(await setup.inputValue(), 'Full circle')
    await desk.getByRole('button', { name: 'Original', exact: true }).click()
    assert.equal(await setup.inputValue(), 'Full circle')
    await desk.getByLabel('Recording space', { exact: true }).selectOption({ label: 'Gorge' })
    assert.equal(await setup.inputValue(), '')
    assert.equal(await desk.getByRole('button', { name: 'Position' }).getAttribute('aria-pressed'), 'true')
    await takes.selectOption({ label: 'Garden at dawn' })
    await setup.selectOption({ label: 'Warsaw garden' })
    const countBeforeSelect = await host.evaluate(el => el.writes.length)
    const second = desk.locator('.strip').nth(1)
    await second.getByRole('button', { name: /^Select mic 2,/ }).click()
    assert.equal(await host.evaluate(el => el.writes.length), countBeforeSelect)
    await desk.getByRole('button', { name: 'Channel', exact: true }).click()
    await desk.getByRole('button', { name: 'Solo mic 2' }).click()
    await second.getByRole('button', { name: /^Remove mic 2,/ }).press('Enter')
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { audioFieldMic2Model: 0, audioFieldRigListen: 0 })
    assert.equal(await host.evaluate(el => el.settings.audioFieldRigEnable), 1)
    await second.getByRole('button', { name: 'Add mic 2' }).click()
    await desk.locator('.locker').waitFor()
    await setup.selectOption({ label: 'Warsaw garden' })
    assert.equal(await setup.inputValue(), 'Warsaw garden')
    await desk.locator('.take').getByText('Stereo', { exact: true }).waitFor()
    assert.deepEqual(await host.evaluate(({ settings: s }) => [
      s.audioFieldTake, s.audioFieldMic1Aim, s.audioFieldMic2Aim, s.audioFieldMic3Aim, s.audioFieldMic4Aim,
    ]), [6, -45, 45, -120, 120])
    assert.deepEqual(await host.evaluate(async el => {
      const { settings, base } = el
      el.base = { ...settings, audioFieldMic1Across: 34 }
      el.settings = { ...el.base, audioFieldMic1Across: 81 }
      await el.updateComplete
      const desk = el.shadowRoot.querySelector('field-mic-desk')
      await desk.updateComplete
      const inspector = desk.shadowRoot.querySelector('field-stand-controls')
      await inspector.updateComplete
      const across = inspector.shadowRoot.querySelector('[data-setting="audioFieldMic1Across"]')
      const result = [across.valueAsNumber, across.getAttribute('aria-valuetext')]
      el.settings = settings
      el.base = base
      await el.updateComplete
      await desk.updateComplete
      return result
    }), [34, '34% · Live 81%'])
    const map = desk.locator('field-stand-map')
    await map.locator('.drawing').waitFor()
    await desk.getByRole('button', { name: 'Crest', exact: true }).click()
    assert.match(await map.locator('.badge').textContent(), /Crest/)
    await map.screenshot({ path: '.cache/field-placement.png' })
    const handle = map.getByRole('button', { name: /^Mic 1,/ })
    await repeatAcrossTake(handle, 'audioFieldMic1Across')
    await repeatAcrossTake(map.locator('.aim'), 'audioFieldMic1Aim')
    await repeatAcrossTake(desk.locator('input[data-setting="audioFieldMic1Across"]'), 'audioFieldMic1Across')
    // A preset can change while the pointer is captured. Neither a late
    // move nor Escape should write the previous mic into the new take.
    for (const change of ['audition', 'other mic', 'keep mics', 'bypass', 'other control', 'take', 'scene']) {
      const preview = ['audition', 'other mic', 'keep mics'].includes(change)
      await patch({ audioFieldRigEnable: preview ? 0 : 1 })
      await handle.hover()
      const box = await handle.boundingBox()
      const x = box.x + box.width / 2, y = box.y + box.height / 2
      await page.mouse.down()
      try {
        await page.mouse.move(x + 24, y + 8)
        await map.locator('[data-moving]').waitFor()
        assert.equal(await map.locator('.stage[data-manual-hold]').count(), 1, 'the move holds its current target')
        assert.ok((await held()).includes('audioFieldMic1Across'))
        assert.equal(await host.evaluate(el => el.settings.audioFieldRigEnable), 1)
        if (preview || change === 'bypass') {
          if (change === 'other mic') await patch({ audioFieldMic2Aim: 71 })
          if (change === 'keep mics') await desk.getByRole('button', { name: 'Mics', exact: true }).evaluate(button => button.click())
          if (change === 'bypass') {
            await patch({ audioFieldRigEnable: 0 })
            await page.mouse.move(x + 29, y + 10)
          }
          await page.keyboard.press('Escape')
          assert.equal(await host.evaluate(el => el.settings.audioFieldRigEnable), change === 'other mic' || change === 'keep mics' ? 1 : 0)
          assert.deepEqual(await held(), [])
          continue
        }
        if (change === 'other control') {
          await host.evaluate(el => { el.settings = { ...el.settings, audioFieldMic1Across: 42 } })
          await page.keyboard.press('Escape')
          assert.equal(await host.evaluate(el => el.settings.audioFieldMic1Across), 42)
          continue
        }
        const across = change === 'take' ? 17 : 55
        await host.evaluate((el, { change, across }) => {
          if (change === 'scene') el.scene = {}
          el.settings = { ...el.settings, audioFieldTake: 7, audioFieldMic1Across: across, audioFieldMic1Depth: 23 }
        }, { change, across })
        assert.equal(await takes.inputValue(), '7')
        assert.deepEqual(await held(), [])
        await page.mouse.move(x + 48, y + 20)
        await page.keyboard.press('Escape')
        assert.deepEqual(await host.evaluate(({ settings: s }) => [s.audioFieldMic1Across, s.audioFieldMic1Depth]), [across, 23])
        await map.locator('[data-moving]').waitFor({ state: 'detached' })
      } finally {
        await page.mouse.up()
      }
    }
    await desk.getByLabel('Recording space', { exact: true }).selectOption({ label: 'Scene IR' })
    assert.equal(await map.locator('[data-ir]').count(), 0)
    await host.evaluate(el => {
      el.reading = { ...el.shore, source: { channels: 2, room: 'active', impulse: true, levels: new Float32Array(8) } }
      el.running = true
    })
    await map.locator('[data-ir]').waitFor()
    const micWaves = map.locator('[data-picked] .waves')
    const checkWaves = async live => {
      assert.equal(await map.locator('.waves').count(), 1)
      await page.waitForFunction(({ el, live }) => {
        const style = getComputedStyle(el)
        return style.pointerEvents === 'none' && (live ? +style.opacity > 0 && +style.opacity < .55 : +style.opacity === 0)
      }, { el: await micWaves.elementHandle(), live })
    }
    await checkWaves(false)
    const checkLevel = async level => {
      const expected = 20 * Math.log10(level)
      await pickup.locator(`[aria-valuetext="${Math.round(expected)} dBFS"]`).waitFor()
      const actual = Number(await meter.getAttribute('aria-valuenow'))
      assert.ok(Math.abs(actual - expected) < 1e-5, `${level} peak read ${actual} dBFS`)
    }
    await host.evaluate(el => el.reading.source.levels.set([.5, .125]))
    await checkLevel(.5)
    await checkWaves(true)
    await desk.getByRole('button', { name: /^Select mic 2,/ }).click()
    await checkLevel(.125)
    await checkWaves(true)
    await desk.getByRole('button', { name: 'Channel', exact: true }).click()
    await desk.getByRole('button', { name: 'Mute mic 2' }).click()
    await pickup.locator('[aria-valuetext="Muted"]').waitFor()
    await checkWaves(false)
    assert.equal(await meter.getAttribute('aria-valuenow'), '-60')
    await desk.getByRole('button', { name: 'Solo mic 2' }).click()
    await checkLevel(.125)
    await checkWaves(true)
    await desk.getByRole('button', { name: /^Select mic 1,/ }).click()
    await pickup.locator('[aria-valuetext="Solo 2"]').waitFor()
    await checkWaves(false)
    await desk.getByRole('button', { name: /^Select mic 2,/ }).click()
    await desk.getByRole('button', { name: 'Mute mic 2' }).click()
    await desk.getByRole('button', { name: /^Select mic 1,/ }).click()
    await checkLevel(.5)
    await checkWaves(true)
    await desk.getByRole('button', { name: 'Position', exact: true }).click()
    for (const width of [320, 390, 900]) {
      await host.evaluate((el, width) => { el.style.width = `${width}px` }, width)
      const box = await desk.evaluate(el => [el.clientWidth, el.scrollWidth])
      assert.equal(box[0], box[1], `mic desk must fit at ${width}`)
      const stage = await map.boundingBox(), display = await pickup.boundingBox()
      assert.ok(Math.abs(stage.y + stage.height - display.y) < 12)
      assert.ok(Math.abs(stage.width - display.width) < 2)
      if (width < 400) {
        const blend = await desk.locator('.blend').boundingBox()
        assert.ok(Math.abs(display.y + display.height - blend.y) < 12)
      }
    }
    await map.screenshot({ path: '.cache/field-reflections.png' })
    for (const state of ['loading', 'fallback', 'unavailable', 'paused']) {
      await host.evaluate((el, state) => {
        if (state === 'paused') el.running = false
        else el.reading = { ...el.reading, state: state === 'unavailable' ? 'loop' : state, unavailable: state === 'unavailable' }
      }, state)
      await map.locator('[data-ir]').waitFor({ state: 'detached' })
      await host.evaluate(el => {
        el.reading = { ...el.reading, state: 'loop', unavailable: false }
        el.running = true
      })
      await map.locator('[data-ir]').waitFor()
    }
    await desk.getByRole('button', { name: 'Original', exact: true }).click()
    await map.locator('[data-ir]').waitFor({ state: 'detached' })
    await pickup.locator('[aria-valuetext="Bypass"]').waitFor()
    await checkWaves(false)
    assert.equal(await meter.getAttribute('aria-valuenow'), '-60')
    console.log('Field recorder waveform, dry meters, exact entry, routing, visibility and 245–940 px layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : null })
  }
}
