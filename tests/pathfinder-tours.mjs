import assert from 'node:assert/strict'

export async function checkPathTours(page, app, shell, shot, second) {
  const root = await app.elementHandle()
  const joined = () => app.evaluate(el => !!el.achievements.progress.unlockedAt({ id: 'pilot-morph' }))
  const until = predicate => page.waitForFunction(predicate, root)
  await until(el => !!el.lab.paths.current)
  const original = await app.evaluate(el => el.lab.paths.current.time)
  await page.waitForFunction(t => document.querySelector('cascade-lab').lab.paths.current.time !== t, original)
  await shell.getByRole('button', { name: /^Close / }).first().click()
  await until(el => !!el.lab.paths.current)
  await page.mouse.move(900, 400)
  await page.mouse.wheel(0, 50)
  await until(el => !el.lab.paths.current)
  console.log('Scene autoplay and manual takeover')

  const tour = {
    name: 'PATHFINDER · River flight', loop: false,
    cues: ['Hidden Sanctuary', second].map(scene => ({ scene, hold: 6, mode: 'Soft morph', out: 1.5, in: 1.5 })),
  }
  await app.evaluate((el, tour) => {
    el.openTour(tour)
    el.lab.sim.paused = true
    el.jumpToCue(0, .13)
  }, tour)
  await until(el => el.lab.paths.current?.time === .13)
  const read = () => app.evaluate(el => ({
    t: el.lab.paths.current?.time, clock: el.tour.elapsedHold,
    x: el.lab.camera.camera.position.x, pose: el.lab.paths.current?.eye.x,
  }))
  const paused = await read()
  assert.equal(paused.t, paused.clock)
  assert.equal(paused.x, paused.pose)
  await page.mouse.move(32, 400)
  await app.evaluate(el => el.editTour(el.tour.tour))
  const editor = app.locator('studio-window#timeline tour-editor')
  await editor.locator('shot-controls .path').waitFor()
  assert.match(await editor.locator('shot-controls .path').innerText(), /PATHFINDER/)
  await editor.locator('.camera .recorded').nth(1).waitFor()
  await editor.locator('.still scene-thumb img').first().waitFor()
  await editor.locator('.clip scene-thumb img').nth(1).waitFor()
  await editor.locator('scene-thumb img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await shot('tour-editor')
  await page.setViewportSize({ width: 390, height: 844 })
  await editor.locator('shot-controls').scrollIntoViewIfNeeded()
  await shot('tour-phone')
  await page.setViewportSize({ width: 1440, height: 900 })
  assert.deepEqual(await read(), paused)
  await app.evaluate((el, tour) => el.lab.scrubTour({ tour, index: 0, offset: .13 }), tour)
  await until(el => el.lab.scrub && !el.lab.scrub.pending)
  const scrubX = await app.evaluate(el => el.lab.scrub.stage.camera.camera.position.x)
  assert.equal(scrubX, paused.x)
  await app.evaluate(el => el.lab.scrubTour())
  await app.locator('studio-window#timeline').getByRole('button', { name: /^Close / }).first().click()
  await app.evaluate(el => {
    el.lab.sim.paused = false
    el.stepCue(1)
  })
  await until(el => el.lab.stage.blending && !!el.lab.stage.incomingPose)
  assert.equal(await joined(), false, 'Seeking and starting a morph do not finish the test')
  const join = await app.evaluate(el => ({
    start: el.lab.stage.incomingPose.t,
    end: el.lab.paths.current.time,
    x: el.lab.stage.arriving.camera.camera.position.x,
    target: el.lab.stage.incomingPose.x,
  }))
  assert.equal(join.start, 0)
  assert.equal(join.end, paused.t)
  assert.equal(join.x, join.target)
  await until(el => el.lab.stage.blend?.progress >= .45)
  await shot('tour-morph')
  await until(el => el.tour.position === 1 && !el.tour.departing && !!el.lab.paths.current)
  await until(el => el.tour.elapsedHold > .5)
  assert.equal(await joined(), true, 'The completed path-to-path morph earns Connecting Flight')
  const after = await read()
  assert.ok(after.t < after.clock, 'A short recording holds its final frame')
  await app.evaluate((el, tour) => {
    // Two different tours can finish and begin on the very same scene.
    el.playNext({ ...tour, name: 'Return flight', cues: [tour.cues[1], tour.cues[0]] })
    el.stepCue(1)
  }, tour)
  await until(el => el.tour.tour.name === 'Return flight' && !el.tour.entering)
  const reached = await read()
  assert.equal(reached.t, Math.min(reached.clock, await app.evaluate(el => el.lab.paths.current.track.at(-1).t)))
  console.log('Tour clock, editor seek, early morph and same-scene follow')
  await app.evaluate((el, tour) => {
    const cues = [{ ...tour.cues[0], mode: 'Fade' }, { ...tour.cues[1], scene: 'Victoria Falls' }]
    el.openTour({ ...tour, cues })
    el.lab.sim.paused = true
    el.jumpToCue(0, 6.5)
  }, tour)
  await until(el => el.track.active && !!el.lab.paths.current)
  await app.evaluate(el => el.jumpToCue(0, 8.5))
  await until(el => el.track.arriving && !el.lab.paths.current)
  await app.evaluate(el => el.jumpToCue(1))
  await until(el => el.tour.position === 1 && !el.lab.paths.current)
  console.log('Fade to an unrecorded scene falls back to the scene camera')

  // Neither scene has been opened on this page. The very first seek must
  // read both paths before freezing the sides of the morph.
  const scenes = ['Multnomah Falls', 'The Melt Line']
  await page.evaluate(scenes => new Promise((resolve, reject) => {
    const request = indexedDB.open('waterfall:pathfinder', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('paths', 'readwrite')
      for (const [i, scene] of scenes.entries()) {
        const frame = { t:0, x:i * 3, y:4, z:6, yaw:0, pitch:0, roll:0, fov:55 }
        tx.objectStore('paths').put([frame, { ...frame, t:10, x:frame.x + 2 }], scene)
      }
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  }), scenes)
  await app.evaluate((el, tour) => {
    el.openTour(tour)
    el.lab.sim.paused = true
    el.jumpToCue(0, 6.5)
  }, { ...tour, cues:scenes.map(scene => ({ ...tour.cues[0], scene })) })
  await until(el => el.track.active && el.lab.stage.blending)
  const cameras = await app.evaluate(el =>
    [el.lab.camera.camera.position.x, el.lab.stage.arriving.camera.camera.position.x])
  assert.deepEqual(cameras, [1.2, 3])
  await app.evaluate(el => el.jumpToCue(0, 2))
  await until(el => el.lab.paths.current?.time === 2)
  await app.evaluate(el => el.stopTour())
  await until(el => !el.lab.paths.touring)
  assert.equal(await app.evaluate(el => el.lab.paths.current.time), 2)
  await page.keyboard.press('Shift')
  assert.equal(await app.evaluate(el => el.lab.paths.current.time), 2)
  console.log('Cold seek, paused Stop and Shift preserve the requested camera')

  // WaterfallScript restores Hold before either camera gets its first frame.
  await app.evaluate((el, scenes) => {
    el.openTour({
      name: 'Held seek', loop: true,
      cues: scenes.map(scene => ({ scene, hold: 1, mode: 'Soft morph', out: .5, in: .5 })),
    })
    el.scriptPlayback({ action: 'pause' })
    el.scriptPlayback({ action: 'seek', seconds: 1.5 })
  }, scenes)
  await until(el => el.tour.position === 1 && el.lab.paths.current?.time === 0)
  assert.deepEqual(await app.evaluate(el =>
    [el.scriptClock().time, el.tour.held, el.lab.camera.camera.position.x]), [2, true, 3])
  await app.evaluate(el => el.scriptPlayback({ action: 'resume' }))
  await until(el => el.tour.elapsedHold > 0 && el.lab.paths.current?.time === el.tour.elapsedHold)
  console.log('A paused WaterfallScript seek finishes the morph and holds the incoming flight until Resume')
}
