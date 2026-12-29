import { explorerRows } from './explorer-rows.mjs'
import { launcher } from './app-launcher.mjs'
import assert from 'node:assert/strict'

export async function checkActions(page) {
  const app = page.locator('cascade-lab')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const scene = () =>
    app.evaluate(({ lab }) => ({
      ball: lab.settings.ball,
      fire: lab.settings.fire,
      tool: lab.tool,
      state: lab.sim.hearth.state,
      destination: lab.sim.hearth.destination,
    }))
  const player = () =>
    app.evaluate((root) => ({
      index: root.tour?.position,
      name: root.tour?.tour.name,
      length: root.tour?.tour.cues.length,
    }))
  const press = (key) => page.keyboard.press(key)
  const pause = () =>
    app.evaluate((root) => {
      root.lab.sim.paused = true
    })
  // Stop time while navigating so the software raster speed cannot influence cue positions.
  assert.equal(await button('Stick').count(), 0)
  await button('Drop').press('ArrowDown')
  const select = page.locator('object-controls').getByLabel('Drop object', { exact: true })
  await select.selectOption('Stick')
  await button('Close Drop').click()
  assert.equal(await button('Drop').getAttribute('aria-pressed'), 'true')
  assert.deepEqual(await scene(), {
    ball: 'Stick',
    fire: false,
    tool: 'Drop',
    state: 'Ready',
    destination: 'Pool',
  })
  assert.equal(await button('Toss into fire').count(), 0)
  await button('Toss into pool').click()
  assert.equal((await scene()).state, 'Airborne')
  await button('Pick up').click()
  assert.equal((await scene()).state, 'Held')
  await button('Drop').press('ArrowDown')
  await page.screenshot({ path: '.cache/drop-stick.png' })
  await select.selectOption('Door')
  await button('Close Drop').click()
  assert.equal((await scene()).ball, 'Door')
  await page.mouse.click(680, 583)
  assert.equal(await app.evaluate((el) => el.lab.sim.bodies.some((b) => b.kind === 'Door')), true)
  await button('Drop').press('ArrowDown')
  await select.selectOption('Rubber duck')
  await button('Close Drop').click()
  assert.equal((await scene()).ball, 'Rubber duck')
  await page.mouse.click(605, 566)
  const duck = await app.evaluate(({ lab }) => {
    const bodies = lab.sim.bodies.filter(b => b.kind === 'Rubber duck')
    const toy = bodies[0]
    return { count: bodies.length, radius: toy?.radius, expected: lab.settings.radius, pitch: toy?.pitch }
  })
  assert.equal(duck.count, 1)
  assert.equal(duck.radius, duck.expected)
  assert.ok(Number.isFinite(duck.pitch))
  console.log('The Drop picker placed a single rubber duck with the selected radius')
  await press('6')
  assert.equal((await scene()).ball, 'Stick')
  assert.equal((await scene()).fire, false)
  await button('Orbit').click()
  assert.equal(await app.locator('orbit-controls').count(), 0)
  const beforeSkip = await app.evaluate(({ lab }) => {
    const paused = lab.sim.paused
    lab.sim.paused = true
    return { paused, count: lab.sim.bodies.filter((b) => b.stone).length }
  })
  await button('Skip').click({ delay: 530 })
  const editor = app.locator('studio-window#skip')
  await editor.waitFor()
  // Start on the water to the right of the open Skip editor.
  const edge = await editor.boundingBox()
  const x = edge.x + edge.width + 120
  assert.ok(await app.evaluate((el, x) => el.shadowRoot.elementFromPoint(x, 566) === el.lab.canvas, x))
  await page.mouse.move(x, 566)
  await page.mouse.down()
  await page.mouse.move(x + 75, 500, { steps: 3 })
  await page.mouse.up()
  const stones = await app.evaluate(({ lab }) => lab.sim.bodies.filter((b) => b.stone).length)
  assert.equal(stones, beforeSkip.count + 1)
  assert.equal(await editor.isVisible(), true)
  await button('Orbit').click()
  assert.equal(await editor.isVisible(), true)
  await button('Close Skip').click()
  await app.evaluate(({ lab }, paused) => { lab.sim.paused = paused }, beforeSkip.paused)
  console.log('Holding Skip selects the tool and the first drag throws a stone without dismissing the editor')
  const index = () => app.evaluate(el => el.lab.index)
  const start = await index()
  await press('ArrowRight')
  assert.equal(await index(), start + 1)
  assert.equal(await app.locator('orbit-controls').count(),0)
  await press('ArrowLeft')
  assert.equal(await index(), start)
  await press('ArrowLeft')
  assert.ok(await index() > start + 1)
  await press('ArrowRight')
  assert.equal(await index(), start)
  if (!(await explorerRows(app).el.isVisible())) await button('Explorer').click()
  const query = page.getByLabel('Search settings')
  await query.fill('water')
  await query.press('ArrowLeft')
  assert.equal(await index(),start)
  await query.press('Escape')
  // Quick changes with each cue. Hydrodynamics keeps the same controls across scenes.
  const explorer = explorerRows(app)
  await explorer.open('Fluid › Hydrodynamics')
  await button('Orbit').click()
  await button('Choose a tour').click()
  await page.getByRole('option', { name: 'In One Breath', exact: true }).click()
  await button('Play tour').click()
  await pause()
  assert.equal((await player()).name, 'In One Breath')
  await press('ArrowRight')
  assert.equal((await player()).index, 1)
  await press('ArrowLeft')
  assert.equal((await player()).index, 0)
  const slider = explorer.el.getByRole('region', { name: 'Hydrodynamics', exact: true }).getByRole('slider', { name: 'Impact impulse', exact: true })
  // Native inputs retain the keys. A real edit also dismisses playback.
  const previous = await slider.inputValue()
  await slider.press('ArrowRight')
  assert.notEqual(await slider.inputValue(), previous)
  assert.notEqual((await player()).index, 1)
  await button('Orbit').click()
  await press('f')
  await page.getByRole('option', { name: 'After dark', exact: true }).click()
  // Selecting a different tour previews it without starting playback.
  assert.notEqual((await player()).name, 'After dark')
  await button('Play tour').click()
  await page.locator('canvas[aria-label^="Interactive waterfall"]').focus()
  await pause()
  assert.equal((await player()).name, 'After dark')
  await press('ArrowRight')
  assert.equal((await player()).index, 1)
  await press('ArrowLeft')
  assert.equal((await player()).index, 0)
  await press('End')
  const last = await player()
  assert.equal(last.index, last.length - 1)
  await press('Home')
  assert.equal((await player()).index, 0)
  assert.equal((await player()).name, 'After dark')
  await button('Stop tour').click()
  assert.equal((await player()).name, undefined)
  await button('Choose a tour').click()
  await button('Present').click()
  await pause()
  await press('ArrowRight')
  assert.equal((await player()).index, 1)
  await press('ArrowLeft')
  assert.equal((await player()).index, 0)
  await press('Escape')
  await button('Stop tour').click()
  console.log('Drop, persistent stick, no automatic fire, door, controls and tour navigation passed')
}

export async function checkMusicWindow(page) {
  const app = page.locator('cascade-lab')
  const button = (name) => page.getByRole('button', { name, exact: true })
  page.setDefaultTimeout(120000)
  await launcher(app).choose('input')
  // Supply a synthetic shared tab. No device or screen is accessed.
  await page.evaluate(() => {
    const devices = new EventTarget()
    devices.getDisplayMedia = async () => {
      const ctx = new AudioContext()
      window.toneContext = ctx
      await ctx.resume()
      const osc = ctx.createOscillator(),
        out = ctx.createMediaStreamDestination()
      osc.frequency.value = 72
      const amp = ctx.createGain()
      window.toneGain = amp
      amp.gain.value = 0
      osc.connect(amp).connect(out)
      osc.start()
      const canvas = document.createElement('canvas')
      const [track] = canvas.captureStream(0).getVideoTracks()
      track.getSettings = () => ({ displaySurface: 'browser' })
      const stream = new MediaStream([track, ...out.stream.getAudioTracks()])
      return stream
    }
    Object.defineProperty(navigator, 'mediaDevices', { value: devices })
  })
  const side = page.locator('side-chain')
  await side.getByLabel('Choose source',{exact:true}).selectOption('Tab')
  await button('Share tab audio').click()
  await page.waitForFunction(()=>document.querySelector('cascade-lab').lab.chain.mode==='Tab')
  await launcher(app).choose('sensor')
  const sensor = page.locator('sensor-studio')
  await sensor.getByRole('tab',{name:'Input response'}).click()
  await sensor.getByLabel('Response preset',{exact:true}).selectOption('Whole track')
  await button('Apply response').click()
  const check = () =>
    app.evaluate(({ lab }) => ({ signal: lab.chain.value, scene: lab.settings.flow, flow: lab.live.flow }))
  const idle = await check()
  assert.equal(idle.flow, idle.scene)
  // Compact WebGPU checks start with a paused scene. Source access does
  // not unpause the user's water, timeline, audio, or input followers.
  const notice = page.locator('side-chain [data-input-paused][role=status]')
  if (await app.evaluate((root) => root.lab.sim.paused)) {
    await notice.waitFor()
    assert.match(await notice.innerText(), /Resume.*Space/)
    await button('Resume').click()
    await notice.waitFor({ state: 'detached' })
  }
  await page.evaluate(() => {
    window.toneGain.gain.value = 0.13
  })
  const peak = await app.evaluate(
    (root) =>
      new Promise((resolve, reject) => {
        const start = performance.now()
        const check = () => {
          if (root.lab.chain.value > 0.045)
            resolve({ flow: root.lab.live.flow, base: root.lab.settings.flow })
          else if (performance.now() - start > 20000) reject(Error('No music modulation'))
          else requestAnimationFrame(check)
        }
        check()
      }),
  )
  assert.ok(peak.flow > peak.base + 0.5)
  await button('Pause').click()
  await notice.waitFor()
  const box = page.locator('music-response')
  await box.evaluate((el)=>el.scrollIntoView({block:'nearest'}))
  await page.screenshot({ path: '.cache/music-controls.png' })
  await button('Close Sens0R').click()
  await button('Disconnect input').click()
  await notice.waitFor({ state: 'detached' })
  assert.equal((await check()).signal, 0)
  await page.evaluate(() => window.toneContext.close())
  console.log('Music shortcut and live tab in real app', idle, peak)
}
