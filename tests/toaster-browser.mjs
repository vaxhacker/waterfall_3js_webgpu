import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

/** Exercise the real scene canvas. The small render surface matches the other
 * mixer browser checks, while the windows retain their normal CSS pixels. */
export async function checkToaster(page) {
  const app = page.locator('cascade-lab')
  const fader = app.locator('scene-crossfader')
  const desk = app.locator('studio-window#toaster toaster-studio')
  const picker = fader.locator('video-transition')
  const sheet = picker.getByRole('dialog')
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
  await button(fader, 'Settings').click()
  const original = await state()
  assert.equal(original.position, .37)
  await blend.selectOption('video')
  await button(sheet, 'Zigzag').click()
  await set(sheet.getByLabel('Border', {exact:true}), 34)
  await set(sheet.getByLabel('Scrub illustration'), 63)
  assert.deepEqual(await state(), original)
  await shot('picker')
  await page.keyboard.press('Escape')
  await sheet.waitFor({state:'hidden'})
  assert.equal(await blend.evaluate(el => el.matches(':focus')), true)
  assert.deepEqual(await state(), original)
  await blend.selectOption('video')
  await button(sheet, 'Zigzag').click()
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
  await button(fader, 'Open TOASTER').click()
  const lever = desk.getByRole('slider', {name:'T-bar'})
  await lever.waitFor()
  assert.equal(Number(await lever.inputValue()), .37)
  await ready()
  await shot('desk')
  await lever.press('Shift+ArrowRight')
  assert.equal(Number(await slider.inputValue()), 47)
  await lever.press('Shift+ArrowLeft')
  await button(desk, 'Inset').click()
  await ready()
  assert.equal((await state()).hold, true)
  await button(desk, 'Show layer').click()
  await ready()
  assert.equal((await state()).active, 'A')
  await shot('inset')
  await button(desk, 'Hide layer').click()
  await button(desk, 'Zigzag').click()
  await set(lever, .37)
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
  await button(desk, 'Auto').click()
  assert.equal((await state()).waiting, true)
  await button(app, 'Close TOASTER').click()
  assert.equal((await state()).waiting, true)
  await button(fader.locator('mix-transport'), 'Stop').click()
  await app.evaluate(({lab}) => { delete lab.crossfader.advance })
  await ready()
  assert.equal((await state()).position, .37)
  assert.equal((await state()).seconds, original.seconds)
  assert.equal((await state()).waiting, false)
  console.log('One fader, isolated picker, placement, layer base and cross-window beat cancellation passed')

  await button(fader, 'Open TOASTER').click()
  await lever.waitFor()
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
  console.log('Paused blackout, closing the window and fading back up passed')

  for (const [width, height] of [[390,844],[320,560],[844,390]]) {
    await page.setViewportSize({width,height})
    const links = fader.locator('.row.video')
    await fits(links, 'video controls', true)
    await button(fader, 'Edit…').click()
    await sheet.waitFor()
    await fits(sheet, 'picker')
    await button(sheet, 'Moves').click()
    await button(sheet, 'Page peel').click()
    await shot(`picker-${width}`)
    await button(sheet, 'Cancel').click()
    await button(fader, 'Open TOASTER').click()
    await lever.waitFor()
    await ready()
    await fits(desk.locator('article'), 'desk', true)
    await shot(`desk-${width}`)
    await desk.locator('.record').scrollIntoViewIfNeeded()
    await fits(desk.locator('.record'), 'reachable effects')
    await button(app, 'Close TOASTER').click()
    assert.equal((await state()).switcher.name, 'Zigzag')
  }


  await page.setViewportSize({width:1440,height:900})
  await app.evaluate(root => {
    root.openTour({name:'Live handoff',loop:false,cues:['Hidden Sanctuary','Golden Hour'].map(scene => ({
      scene, wait:true, mode:'Fade', hold:90, in:.5, out:.5,
    }))})
    root.lab.sim.paused = true
    return root.openInstrument('toaster')
  })
  const takeOver = button(desk, 'Stop tour and start live mix')
  await takeOver.waitFor()
  assert.equal(await button(desk,'Zigzag').isDisabled(), true)
  assert.equal(await state(), undefined)
  await button(app,'Close TOASTER').click()
  assert.equal(await app.evaluate(root => root.tour.tour.name), 'Live handoff')
  await app.evaluate(root => root.openInstrument('toaster'))
  await takeOver.click()
  await lever.waitFor()
  assert.equal(await app.evaluate(root => root.tour), null)
  assert.equal((await state()).switcher.name, 'Across')
  await button(desk,'Restore start').click()
  await button(desk,'Bring in a second scene').waitFor()
  assert.equal(await state(), undefined)
  assert.equal(await desk.locator('.effects').isVisible(), true)
  await ready()
  await shot('single-source')
  console.log('Tour survives opening and closing. Explicit takeover and single-source effects passed')
}
