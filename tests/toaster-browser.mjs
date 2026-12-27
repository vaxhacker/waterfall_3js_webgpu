import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

/** Exercise the real scene canvas. The small render surface matches the other
 * mixer browser checks, while the windows retain their normal CSS pixels. */
export async function checkToaster(page) {
  const app = page.locator('cascade-lab')
  const fader = app.locator('scene-crossfader')
  const desk = fader.locator('video-transition')
  const sheet = desk.getByRole('article', {name:'TOASTER'})
  const blend = fader.getByLabel('Blend · Morph style')
  const slider = fader.getByRole('slider', {name: 'Scene crossfader'})
  const button = (root, name) => root.getByRole('button', {name, exact: true})
  const output = process.env.CASCADE_TOASTER_EVIDENCE ?? '.cache/toaster'
  await mkdir(output, {recursive: true})
  const shot = async name => {
    await page.mouse.move(1, 1)
    await page.screenshot({timeout:180000,path:`${output}/${name}.png`})
    console.log('Captured', name)
  }
  const ready = async () => {
    await page.waitForFunction(() => {
      const {lab} = document.querySelector('cascade-lab')
      return !lab.dirty && !lab.stage.waitingForPartner && !lab.crossfader?.moving
    }, undefined, {timeout:600000})
    await app.evaluate(({lab}) => lab.device.queue.onSubmittedWorkDone(), undefined, {timeout:600000})
  }
  const state = () => app.evaluate(({lab: {crossfader: mix}}) => mix && ({
    a: mix.slot('A').index, b: mix.slot('B').index, position: mix.position, active: mix.side,
    switcher: mix.switcher, hold: mix.holdBaseAudio, seconds: mix.seconds, running: mix.running, waiting: mix.waiting,
  }))
  const set = async (input, value) => input.evaluate((el, n) => {
    el.valueAsNumber = n
    el.dispatchEvent(new Event('input'))
  }, value)
  const fits = async (locator, note, scroll = false) => {
    const overflow = await locator.evaluate((el, tall) => {
      const r = el.getBoundingClientRect()
      return el.scrollWidth > el.clientWidth+1 || r.x < -1 || r.right > innerWidth+1 ||
        (!tall && (r.top < -1 || r.bottom > innerHeight+1)) ? [el.scrollWidth,el.clientWidth,r.toJSON()] : undefined
    }, scroll)
    assert.equal(overflow, undefined, `${note} ${JSON.stringify(overflow)}`)
  }

  // Sample the exact track consumed by Recorder plus the locally composited
  // ON AIR frame. Neither uses a server, key or microphone.
  const outputLevels = async black => {
    const levels = await app.evaluate(async root => {
      const {lab, broadcast} = root
      const canvas = root.shadowRoot.querySelector('canvas')
      const [track] = canvas.captureStream(0).getVideoTracks()
      const reader = new MediaStreamTrackProcessor({track}).readable.getReader()
      let frame
      const stop = setTimeout(() => track.stop(), 180000)
      try {
        track.requestFrame()
        lab.invalidate()
        frame = (await reader.read()).value
        const small = Object.assign(document.createElement('canvas'), {width: 48, height: 27})
        const ctx = small.getContext('2d', {willReadFrequently:true})
        const peak = source => {
          ctx.drawImage(source, 0, 0, 48, 27)
          return Math.max(...ctx.getImageData(0,0,48,27).data.filter((_, i) => i % 4 !== 3))
        }
        return {recording:peak(frame), stream:peak(broadcast.picture.canvas)}
      } finally {
        clearTimeout(stop)
        frame?.close()
        track.stop()
        await reader.cancel()
      }
    }, undefined, {timeout:240000})
    console.log(black ? 'Black' : 'Program', levels)
    for (const level of Object.values(levels)) assert.ok(black ? level < 5 : level > 20)
  }

  await app.locator('.mix-launch').click()
  await set(slider, 37)
  await ready()
  const settingsButton = button(fader, 'Settings')
  const video = button(fader, 'TOASTER')
  assert.equal(await fader.locator('mix-tools, transition-tools').count(), 0)
  assert.ok(await video.evaluate(el => getComputedStyle(el).fontStyle === 'italic'))
  await settingsButton.click()
  await blend.selectOption('Cascade morph')
  await fader.getByLabel('Morph shape preset').selectOption('Whirlpool')
  await fader.getByLabel('Warp', {exact:true}).press('End')
  const shape = () => app.evaluate(({lab}) => lab.crossfader.shape)
  const custom = await shape()
  await page.keyboard.press('Escape')
  assert.ok(await settingsButton.evaluate(el => el.matches(':focus')))
  await video.click()
  assert.equal(await video.getAttribute('aria-expanded'), 'true')
  assert.equal((await state()).switcher, undefined)
  await button(sheet, 'Zigzag').click()
  assert.equal((await state()).switcher.name, 'Zigzag')
  await settingsButton.click()
  assert.equal(await blend.inputValue(), 'video')
  await blend.selectOption('Cascade morph')
  assert.equal(await blend.inputValue(), 'Cascade morph')
  assert.deepEqual(await shape(), custom)
  assert.equal((await state()).position, .37)
  await fader.locator('morpheus-device').waitFor()
  if (page.viewportSize().width >= 780) {
    const keep = await button(fader, 'Keep mix').boundingBox()
    const tools = await video.boundingBox()
    assert.ok(Math.abs(keep.y - tools.y) < 8, 'the desktop actions share a row')
  }
  await shot('morpheus')
  const viewport = page.viewportSize()
  await page.setViewportSize({width:844,height:390})
  const settings = await fader.locator('aside').boundingBox()
  assert.ok(settings.x + settings.width <= (await slider.boundingBox()).x, 'landscape keeps Morpheus beside the fader')
  await page.setViewportSize(viewport)
  await button(fader, 'Close mix settings').click()
  const initial = await state()
  await video.click()
  await sheet.waitFor()
  assert.equal(await sheet.getByRole('slider').count(), 0)
  assert.equal(await sheet.locator('switcher-lever').count(), 0)
  for (const [bank, label] of [['Wipes','Choose a wipe'],['Moves','Choose a move'],['Layers','Choose a layer']]) {
    await button(sheet, bank).click()
    await sheet.getByText(label, {exact:true}).waitFor()
    assert.deepEqual(await state(), initial)
  }
  await button(sheet, 'Close TOASTER').click()
  await button(fader, 'Settings').click()
  const original = await state()
  assert.equal(original.position, .37)
  await blend.selectOption('video')
  await button(sheet, 'Zigzag').click()
  await desk.locator('summary').click()
  await set(sheet.getByLabel('Border', {exact:true}), 34)
  await set(sheet.getByLabel('Preview position'), 63)
  assert.equal(await sheet.locator('.readout output').textContent(), '63% B')
  assert.deepEqual(await state(), original)
  await shot('picker')
  await page.keyboard.press('Escape')
  await sheet.waitFor({state:'hidden'})
  assert.equal(await blend.evaluate(el => el.matches(':focus')), true)
  assert.deepEqual(await state(), original)
  await blend.selectOption('video')
  await button(sheet, 'Zigzag').click()
  await desk.locator('summary').click()
  await set(sheet.getByLabel('Border', {exact:true}), 34)
  await set(sheet.getByLabel('Border color'), 95)
  await button(sheet, 'Use in A/B').click()
  await ready()
  const chosen = await state()
  assert.equal(chosen.switcher.name, 'Zigzag')
  assert.equal(chosen.switcher.border, 34)
  assert.equal(chosen.position, original.position)
  assert.equal(chosen.a, original.a)
  assert.equal(chosen.b, original.b)
  await shot('ab')
  await desk.locator('summary').click()
  assert.equal(await button(fader, 'Repeat').count(), 0)
  assert.equal(await sheet.getByLabel('Preview position').count(), 0)
  assert.equal(await sheet.locator('.readout output').textContent(), '37% B')
  await ready()
  await shot('desk')
  await slider.press('Shift+ArrowRight')
  assert.equal(Number(await slider.inputValue()), 47)
  await sheet.getByText('47% B', {exact:true}).waitFor()
  await slider.press('Shift+ArrowLeft')
  await button(desk, 'Layers').click()
  await button(desk, 'Inset').click()
  await ready()
  assert.equal((await state()).hold, true)
  await button(fader, 'Show layer').click()
  await ready()
  assert.equal((await state()).active, 'A')
  await shot('inset')
  await button(fader, 'Hide layer').click()
  await button(desk, 'Wipes').click()
  await button(desk, 'Zigzag').click()
  await set(slider, 37)
  await ready()
  // Arm on a known phase, then freeze that single test clock until Stop.
  // A real display can take longer than a beat on the software adapter.
  await app.evaluate(({lab}) => {
    const mix = lab.crossfader
    mix.readBeat = () => ({tick:1, tempo:120})
    const step = mix.advance
    mix.advance = function(dt) { return this.waiting ? false : step.call(this,dt) }
  })
  await desk.getByLabel('Length of a move').selectOption('4')
  await app.evaluate(({lab}) => { lab.crossfader.readBeat = () => ({tick:1, tempo:120}) })
  await button(fader, 'Auto').click()
  assert.equal((await state()).waiting, true)
  await button(app, 'Close TOASTER').click()
  assert.equal((await state()).waiting, true)
  await button(fader.locator('mix-transport'), 'Stop').click()
  await app.evaluate(({lab}) => { delete lab.crossfader.advance })
  await ready()
  assert.equal((await state()).position, .37)
  assert.equal((await state()).seconds, original.seconds)
  assert.equal((await state()).waiting, false)
  console.log('One fader, isolated picker, placement, layer base and shared beat cancellation passed')

  await video.click()
  await sheet.waitFor()
  await desk.getByLabel('Length of a move').selectOption('0')
  await app.evaluate(({broadcast}) => { broadcast.previewing = true })
  await ready()
  await outputLevels(false)
  await button(desk, 'Fade to Black').click()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.stage.liveBlackout === 1)
  await ready()
  await outputLevels(true)
  await shot('black')
  await button(app, 'Close TOASTER').click()
  await button(app, 'Fade back up').click()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.stage.liveBlackout === 0)
  await ready()
  assert.equal((await state()).position, .37)
  await outputLevels(false)
  await app.evaluate(({broadcast}) => { broadcast.previewing = false })
  assert.equal(await app.evaluate(({lab}) => lab.sim.paused), true)
  console.log('Paused blackout, folding the desk and fading back up passed')

  for (const [width, height] of [[390,844],[320,560],[844,390]]) {
    await page.setViewportSize({width,height})
    await video.click()
    await sheet.waitFor()
    await ready()
    await fits(sheet, 'desk', true)
    if (width === 844) {
      const panel = await sheet.boundingBox(), rail = await slider.boundingBox()
      assert.ok(panel.x + panel.width <= rail.x, 'landscape keeps the fader clear')
    }
    await button(desk, 'Moves').click()
    await fits(desk.locator('.grid'), 'keys', true)
    await shot(`desk-${width}`)
    await button(desk, 'Close TOASTER').click()
    assert.equal((await state()).switcher.name, 'Zigzag')
  }

  await page.setViewportSize({width:1440,height:900})
  await video.click()
  await button(desk, 'Effects').click()
  const effects = app.locator('video-effects-studio')
  await effects.locator('.effects').waitFor()
  assert.equal(await effects.locator('switcher-lever').count(), 0)
  assert.equal((await state()).switcher.name, 'Zigzag')
  await shot('effects')
  await button(app,'Close Video effects').click()
  await button(fader,'Restore start').click()
  assert.equal(await state(), undefined)
  console.log('Embedded keys, narrow layouts and separate picture effects passed')
}
