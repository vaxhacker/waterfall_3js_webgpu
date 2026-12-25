import assert from 'node:assert/strict'

/** Production window, controllers, dispatch and scene state. The toolbar
 * fixture omits the GPU loop, so explicitly run the camera after editing. */
export async function checkMotionWindow(app, page) {
  const button = (root, name) => root.getByRole('button', {name, exact:true})
  const panel = app.locator('settings-explorer')
  const find = panel.getByRole('searchbox', { name: 'Search settings' })
  const grip = app.locator('#grip')
  const chroma = app.locator('#chroma')
  const current = () => app.evaluate(el => {
    const { camera, settings, sim, audio } = el.lab
    camera.update(16/9, settings.fov, 0, settings, sim.terrain, sim)
    return {
      eye:camera.camera.position.toArray(), target:camera.target.toArray(),
      path:settings.path, roll:settings.roll, lens:settings.lensMm, audio:audio.enabled,
      paused:sim.paused, time:sim.time, mask:settings.dyeMask, rows:sim.dye.rows.length,
    }
  })
  await page.setViewportSize({ width:1420, height:810 })
  await app.evaluate(el => {
    el.canvas = el.shadowRoot.querySelector('canvas')
    el.previousMotion = { settings:el.lab.settings, paused:el.lab.sim.paused, explorer:el.windows.isOpen('explorer') }
    el.windows.set('explorer', true)
    el.popup = null
    el.lab.sim.paused = true
    el.lab.settings = {...el.lab.settings, lensMm:48, dyeMask:19}
    el.lab.camera.frame(el.lab.settings)
    el.requestUpdate()
  })
  const before = await current()
  await find.fill('Bank clearance')
  await button(panel, 'Apps › GR1PH4ND · Bank clearance').press('Enter')
  const bank = grip.getByRole('slider', { name:'Bank clearance', exact:true })
  await bank.waitFor()
  assert.ok(await bank.evaluate(el => el.matches(':focus')))
  assert.deepEqual(await current(),before)
  await app.evaluate(el => { el.lab.camera.auto = true })
  await grip.getByLabel('Shot preset', {exact:true}).selectOption({ label:'High jib' })
  assert.equal((await current()).path,'Crane')
  assert.equal(await app.evaluate(el => el.lab.camera.auto),false)
  await grip.locator('shot-scope canvas').press('ArrowRight')
  await app.evaluate(el => {
    el.lab.camera.pan(16,42)
    el.lab.camera.zoom(-180)
    el.lab.camera.advance(.3, el.lab.settings, new Set())
  })
  assert.notDeepEqual((await current()).eye,before.eye)
  await button(grip,'Reset shot').click()
  assert.deepEqual(await current(),before)
  await button(grip,'Close GR1PH4ND').click()
  await find.fill('Underwater muffle')
  await button(panel, 'Apps › GR1PH4ND · Underwater muffle').press('Enter')
  const muffle = grip.getByRole('slider', { name:'Underwater muffle', exact:true })
  await muffle.waitFor()
  assert.ok(await muffle.evaluate(el => el.matches(':focus')))
  assert.deepEqual(await current(),before)
  await grip.getByLabel('Shot preset', {exact:true}).selectOption({label:'Waterline'})
  await grip.locator('dive-scope canvas').press('Shift+ArrowUp')
  const advance = seconds => app.evaluate((el,dt) => {
    el.lab.camera.advance(dt, el.lab.settings, new Set())
  },seconds)
  await advance(4)
  const underwater = await current()
  assert.ok(underwater.eye[1] < -.8)
  assert.deepEqual(underwater.target,before.target)
  assert.equal(underwater.audio,before.audio)
  assert.equal(underwater.time,before.time)
  const motion = () => app.evaluate(el => {
    const { arrival, clock, yaw, pitch, radius } = el.lab.camera
    return { arrival, clock, yaw, pitch, radius }
  })
  const first = await motion()
  await button(grip,'Replay dive').click()
  assert.ok((await current()).eye[1] > 0)
  assert.deepEqual(await motion(),first)
  await advance(4)
  // The original path and sway continue horizontally on their own clock.
  const replayed = await current()
  assert.equal(replayed.eye[1],underwater.eye[1])
  assert.deepEqual(replayed.target,underwater.target)
  assert.equal((await motion()).arrival,first.arrival + 4)
  await grip.getByRole('tab', {name:'Framing'}).click()
  await grip.locator('shot-scope canvas').press('ArrowRight')
  assert.ok((await current()).eye[1] < -.8)
  await button(grip,'Reset shot').click()
  assert.deepEqual(await current(),before)
  await button(grip,'Close GR1PH4ND').click()
  await find.fill('Pigment C saturation')
  await button(panel, 'Apps › Chroma Flow · Pigment C saturation').press('Enter')
  const pigment = chroma.getByRole('slider', { name:'Pigment C saturation', exact:true })
  await pigment.waitFor()
  assert.ok(await pigment.evaluate(el => el.matches(':focus')))
  assert.deepEqual(await current(),before)
  await chroma.locator('preset-picker select').selectOption({label:'Kingfisher'})
  await button(chroma,'Dose now').click()
  const released = await current()
  assert.equal(released.rows,1)
  assert.equal(released.paused,true)
  assert.equal(released.time,before.time)
  assert.equal(released.mask,19)
  await button(chroma,'Clear dye').click()
  assert.equal((await current()).rows,0)
  await button(chroma,'Undo clear').click()
  assert.deepEqual(await current(),released)
  for (const name of ['Pick source', 'Probe B']) {
    const pick = button(chroma,name)
    await pick.click()
    await app.locator('scene-probe[sampling][dosing]').waitFor({state:'attached'})
    assert.equal(await chroma.isVisible(),false)
    await button(app,'Cancel dye pick').click()
    await pick.waitFor()
    assert.ok(await pick.evaluate(el => el.matches(':focus')))
    assert.deepEqual(await current(),released)
  }
  await button(chroma,'Close Chroma Flow').click()
  await find.fill('')
  await app.evaluate(el => {
    el.lab.sim.dye.clear()
    el.lab.settings = el.previousMotion.settings
    el.lab.sim.paused = el.previousMotion.paused
    el.windows.set('explorer', el.previousMotion.explorer)
    el.lab.camera.frame(el.lab.settings)
    delete el.previousMotion
    el.requestUpdate()
  })
  console.log('Camera and dye app search, Waterline, shot reset, paused dye, undo and Probe focus passed')
}
