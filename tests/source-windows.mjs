import { launcher } from './app-launcher.mjs'
import { levelKeys, sourceLevels } from './source-levels.mjs'
import assert from 'node:assert/strict'
import { apps } from './app-windows.mjs'

// Use one real sound graph in an isolated browser. No input or screen sharing.
export async function checkSourceWindows(page, selector = 'cascade-lab') {
  page.setDefaultTimeout(90000)
  const root = page.locator(selector)
  const host = await root.elementHandle()
  const menu = launcher(root)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const app = (name) => root.locator('studio-window#' + name)
  const state = () =>
    root.evaluate((el) => ({
      audio: el.lab.audio.enabled,
      paused: el.lab.sim.paused,
      settings: JSON.stringify(el.lab.settings),
    }))
  const checkChantView = async shell => {
    const chant = shell.locator('chant-studio')
    assert.ok(await chant.evaluate((el, root) => el.camera === root.lab.camera.camera && el.watchVideo === root.lab.watchVideo, host))
    await chant.locator('scene-glass').waitFor({ state: 'visible' })
  }
  const strip = (id) => app('mixer').locator('mix-strip[track="' + id + '"] .owner')
  const close = (name) =>
    app(name)
      .getByRole('button', { name: /^Close / })
      .first()
      .click()
  const open = async (name) => {
    await menu.choose(name)
    await app(name).waitFor()
    assert.equal(await menu.trigger.getAttribute('aria-expanded'), 'false')
  }
  await page.waitForFunction((app) => !app.lab.dirty, host)
  const pausedEdits = await root.evaluate((app) => {
    const { lab } = app
    const original = lab.settings
    const set = (detail) => app.change(new CustomEvent('tune', { detail }))
    const results = []
    for (let level = 4; level <= 96; level += 4) {
      set({ audioRoar: level, audioMixFallsDry: -level / 4 })
      results.push(
        lab.settings.audioRoar === level && lab.settings.audioMixFallsDry === -level / 4 && !lab.dirty,
      )
    }
    set({ audioRoar: original.audioRoar, audioMixFallsDry: original.audioMixFallsDry })
    set({ bloom: original.bloom === 0 ? 0.1 : 0 })
    const visualRedraw = lab.dirty
    set({ bloom: original.bloom })
    return { results, visualRedraw }
  })
  assert.ok(pausedEdits.results.every(Boolean), 'A sound edit dirtied the paused scene')
  assert.ok(pausedEdits.visualRedraw, 'A visual edit failed to request a new frame')
  console.log('24 paused instrument and strip edits updated the graph without scheduling GPU draws')
  const sources = [
    ['chant', 'Chant', 'audioChant'],
    ['grains', 'Grains', 'audioGrains'],
    ['falls', 'Falls', 'audioRoar'],
    ['noisemachine', 'NoiseMachine', 'audioNoiseMachine'],
    ['field', 'Field', 'audioField'],
    ['apollo', 'Apollo', 'audioApollo'],
    ['scripture', 'Scripture', 'audioScripture'],
    ['birds', 'Birds', 'audioBirdsong'],
    ['crickets', 'Crickets', 'audioCrickets'],
    ['drone', 'Drone', 'audioPad'],
    ['brin', 'Brin', 'audioBrin'],
    ['city', 'City', 'audioCity'],
    ['wf2080', 'Wf2080', 'audioWf2080'],
    ['wf33', 'Wf33', 'audioWf33'],
    ['leakypipe', 'LeakyPipe', 'audioLeakyPipe'],
    ['choir', 'Choir', 'audioChoir'],
    ['bells', 'Bells', 'audioBells'],
    ['metal', 'Metal', 'audioNoise'],
    ['drums', 'Drums', 'audioBeat'],
    ['infinity', 'Infinity', 'audioInfinity'],
    ['agate', 'Rings', 'audioEuclid'],
    ['synth', 'Synth', 'audioSynth'],
    ['carrier', 'Carrier', 'audioCarrier'],
    ['fire', 'Fire', 'audioFlame'],
    ['steel', 'Steel', 'audioSteel'],
    ['didgeridoo', 'Didgeridoo', 'audioDidgeridoo'],
    ['spirit', 'Spirit', 'audioSpirit'],
    ['tekher', 'Tekher', 'audioTekher'],
    ['rainmaker', 'Rainmaker', 'audioRainmaker'],
    ['sankyoku', 'Sankyoku', 'audioSankyoku'],
    ['panford', 'PanFord', 'audioPanFord'],
  ]
  for (const [name, id, key] of sources) {
    const before = await state()
    await open(name)
    const instrument = app(name).locator(apps[name])
    await instrument.waitFor()
    if (name === 'chant') await checkChantView(app(name))
    assert.deepEqual(await state(), before)
    const levels = sourceLevels(instrument)
    const target = (await levelKeys(levels)).indexOf(key)
    assert.ok(target >= 0, 'Source level on ' + id)
    await levels.nth(target).press('End')
    assert.equal(await root.evaluate((el, key) => el.lab.settings[key], key), 100)
    assert.equal((await state()).audio, false)
    await close(name)
    await launcher(root).choose('mixer')
    await strip(id).click()
    const read = () =>
      app('mixer')
        .locator(apps[name])
        .evaluate((el, key) => el.settings[key], key)
    assert.equal(await read(), 100)
    if (name === 'chant') await checkChantView(app('mixer'))
    await strip('TapeA').click()
    await strip(id).click()
    assert.equal(await read(), 100)
    await close('mixer')
    console.log(id, 'window and mixer have the same setting after Return A')
  }
  const power = app('mixer').getByRole('switch', { name: 'Master audio', exact: true })
  await launcher(root).choose('mixer')
  await power.click()
  await close('mixer')
  await button('Resume').click()
  await page.waitForFunction((app) => app.lab.audio.state === 'running', host, { polling: 80 })
  function audible(id) {
    return page.waitForFunction(
      ({ host, id }) => host.lab.audio.meterLevels(id).some((value) => value > 0.00001),
      { host, id },
      { polling: 60 },
    )
  }
  for (const [name, id] of sources) {
    console.log('Checking live instrument:', id)
    await audible(id)
    await open(name)
    await page.mouse.move(0, 0)
    await app(name).locator(apps[name]).waitFor()
    // The software adapter can take seconds per frame. Measure geometry
    // and capture the compositor directly, without a scroll-into-view.
    const rects = await app(name).evaluate(async (el) => {
      const frames = []
      for (let i = 0; i < 4; i++) {
        await new Promise((resolve) => requestAnimationFrame(resolve))
        const { x, y, width, height } = el.getBoundingClientRect()
        frames.push({ x, y, width, height })
      }
      return frames
    })
    console.log(name, 'live window geometry', JSON.stringify(rects))
    const clip = rects.at(-1)
    assert.ok(
      rects
        .slice(1)
        .every((rect) => Math.abs(rect.height - clip.height) < 1 && Math.abs(rect.width - clip.width) < 1),
    )
    await page.screenshot({ clip, path: '.cache/live-' + name + '.png' })
    await close(name)
    await audible(id)
    console.log(id, 'real graph produces signal with the editor closed')
  }
  await button('Pause').click()
  await launcher(root).choose('mixer')
  await power.click()
  await close('mixer')
  assert.equal((await state()).audio, false)
}
