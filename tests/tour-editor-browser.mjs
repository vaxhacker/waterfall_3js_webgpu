import assert from 'node:assert/strict'

// Real studio, library and renderer. Panel-only fixtures cannot catch a
// draft selection accidentally loading a scene or remounting the player.
export async function checkEditorPlayback(page) {
  const host = page.locator('cascade-lab')
  const button = name => host.getByRole('button',{ name, exact:true })
  const window = host.locator('#timeline')
  const editor = window.locator('tour-editor')
  const scene = editor.locator('.scene-name')
  const ruler = editor.getByLabel('Tour playhead',{ exact:true })
  const transport = name => editor.getByRole('button',{name, exact:true})
  const read = () => host.evaluate(({lab,tour}) => ({
    index:tour.position, scene:tour.current.scene, seconds:tour.elapsedHold,
    held:tour.held, leaving:tour.departing, progress:tour.progress,
    paused:lab.sim.paused, audio:lab.audio.enabled,
  }))
  const playAt = async seconds => {
    // Wait for the editor's first ResizeObserver callback before converting
    // seconds to pixels. Click itself waits for stability after this read.
    const width = await ruler.evaluate(async input => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return input.getBoundingClientRect().width / input.max
    })
    await ruler.click({position:{x:width * seconds,y:7}})
    await transport('Pause tour').waitFor()
    assert.equal(await window.evaluate(el=>!!el.folded),false)
  }
  await page.setViewportSize({width:1320,height:850})
  await button('Choose a tour').click()
  await host.getByRole('option',{name:'In One Breath',exact:true}).click()
  await button('Edit tour').click()
  // Its first scene flows in behind the editor.
  await page.waitForFunction(() => !document.querySelector('cascade-lab').tour.departing)
  await transport('Play tour').waitFor() // It has not started yet.
  const original = await read()
  const library = host.locator('preset-browser')
  const choose = library.getByRole('button',{name:'Use Victoria Falls in cue 1',exact:true})
  await scene.click()
  await library.getByLabel('Search presets').waitFor()
  assert.equal(await library.evaluate(e=>e.endpoint),1)
  await page.keyboard.press('Escape')
  await scene.waitFor()
  assert.ok(await scene.evaluate(el=>el.matches(':focus')))
  assert.deepEqual(await read(),original)
  await scene.click()
  await library.getByLabel('Search presets').fill('Victoria Falls')
  await choose.first().click()
  await scene.waitFor()
  assert.equal(await editor.evaluate(el=>el.draft.cues[0].scene),'Victoria Falls')
  assert.deepEqual(await read(),original)
  assert.equal(await editor.locator('select.scene-name').count(),0)
  await playAt(2.5)
  await transport('Pause tour').click()
  await transport('Resume tour').waitFor()
  const here = await read()
  assert.equal(here.scene,'Victoria Falls')
  assert.ok(here.seconds >= 2.36 && here.seconds < 6,JSON.stringify(here))
  assert.ok(here.paused)
  assert.equal(here.audio,false)
  await editor.evaluate(el=>{ el.savedPlayer = el.player })
  await page.screenshot({path:'.cache/tour-at-marker.png'})
  assert.deepEqual(await read(),here)
  // The main WebGPU canvas, not a separate timeline thumbnail, follows
  // the pointer before mouseup. The original paused shot survives Escape.
  const point = async seconds => {
    const box = await ruler.boundingBox()
    return [box.x + (box.width * seconds) / Number(await ruler.getAttribute('max')), box.y + 7]
  }
  const dragTo = async (seconds, cue, sceneStart = 0) => {
    await page.mouse.move(...await point(seconds))
    await page.waitForFunction(([scene, time]) => {
      const cursor = document.querySelector('cascade-lab').lab.scrub
      return cursor && !cursor.pending && cursor.showing?.scene === scene &&
        Math.abs(cursor.stage.sim.signalTime - time) < .09
    }, [cue, seconds - sceneStart])
    return host.evaluate(({lab}) => {
      const s = lab.scrub.stage
      return { radius:s.camera.radius, yaw:s.camera.yaw, blend:s.blending, other:s.arriving?.sim.signalTime }
    })
  }
  await page.mouse.move(...await point(1))
  await page.mouse.down()
  const start = await dragTo(1.75, 'Victoria Falls')
  await ruler.dispatchEvent('pointercancel', { pointerType: 'touch', pointerId: 97, bubbles: true })
  await ruler.dispatchEvent('lostpointercapture', { pointerType: 'touch', pointerId: 97, bubbles: true })
  assert.ok(await host.evaluate(({lab}) => !!lab.scrub), 'Another pointer ended the scrub')
  const monitor = editor.locator('canvas.monitor')
  await monitor.waitFor()
  const viewfinder = await monitor.boundingBox()
  const panel = await editor.locator('section.shot').boundingBox()
  for (const k of ['width', 'height', 'x', 'y'])
    assert.ok(Math.abs(viewfinder[k] - panel[k]) < 1, JSON.stringify({viewfinder, panel}))
  const size = await monitor.evaluate(c => [c.width, c.height])
  const aspect = await host.evaluate(el => el.canvas.width / el.canvas.height)
  assert.equal(Math.max(...size), 640)
  assert.ok(Math.abs(size[0] / size[1] - aspect) < .01, JSON.stringify({size, aspect}))
  await page.screenshot({path:'.cache/tour-drag-start.png'})
  const finish = await dragTo(5.5, 'Victoria Falls')
  assert.ok(finish.radius < start.radius && finish.yaw > start.yaw)
  const join = await dragTo(7.2, 'Victoria Falls')
  assert.ok(join.blend && Math.abs(join.other - 1.2) < .09, JSON.stringify(join))
  // The second scene starts running at the beginning of the morph.
  assert.ok(!(await dragTo(10.8, 'Blue Until Morning', 6)).blend)
  await page.screenshot({path:'.cache/tour-drag-next.png'})
  assert.deepEqual(await dragTo(1.75,'Victoria Falls'),start)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.ok(await host.evaluate(({lab}) => !lab.scrub))
  assert.ok(await monitor.isHidden())
  assert.deepEqual(await read(),here)
  assert.ok(await editor.evaluate(el=>el.player === el.savedPlayer))
  await transport('Resume tour').click()
  await transport('Pause tour').waitFor()
  assert.ok(await editor.evaluate(el=>el.player === el.savedPlayer))
  assert.ok((await read()).seconds >= here.seconds)
  await page.mouse.move(...await point(1.5))
  await page.mouse.down()
  await dragTo(6.3, 'Victoria Falls')
  await page.mouse.up()
  await transport('Pause tour').waitFor()
  const exit = await read()
  assert.ok(exit.leaving && exit.progress > 0 && exit.progress < 1,JSON.stringify(exit))
  await playAt(10.8)
  const next = await read()
  assert.equal(next.index,1)
  assert.equal(next.scene,'Blue Until Morning')
  assert.equal(next.paused,false)
  assert.equal(next.audio,false)
  await transport('Pause tour').click()
  await transport('Resume tour').waitFor()
  await page.mouse.move(...await point(10.5))
  await page.mouse.down()
  await dragTo(6.7,'Victoria Falls')
  await page.mouse.up()
  await transport('Resume tour').waitFor()
  const paused = await read()
  assert.ok(paused.paused && paused.leaving && paused.index === 0 && !paused.audio, JSON.stringify(paused))
  assert.ok(await host.evaluate(({lab}) => !lab.scrub && lab.stage.blending))
  assert.ok(await monitor.isHidden())
  await page.screenshot({path:'.cache/tour-drag-commit.png'})
  assert.deepEqual(await read(), paused)
  await transport('Resume tour').click()
  await transport('Pause tour').waitFor()
  // A video edit uses the very same playhead and monitor as a morph.
  await transport('Pause tour').click()
  await transport('Resume tour').waitFor()
  await editor.locator('tour-sequence .clip').first().click()
  const held = await read()
  await editor.evaluate(el=>{ el.savedPlayer = el.player })
  const before = await editor.evaluate(el => el.draft)
  await editor.getByLabel('Transition 1', {exact:true}).selectOption('Video transition')
  await transport('Star').click()
  assert.equal(await editor.locator('dialog, video-transition canvas').count(), 0)
  await page.mouse.move(...await point(6))
  await page.mouse.down()
  await page.mouse.move(...await point(7.2))
  await page.waitForFunction(() => {
    const scrub = document.querySelector('cascade-lab').lab.scrub
    return scrub?.showing?.video?.name === 'Star' && scrub.stage.blending &&
      scrub.screen?.matches('canvas.monitor:not([hidden])')
  })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.ok(await monitor.isHidden())
  assert.ok(await host.evaluate(({lab}) => !lab.scrub))
  await transport('Undo tour edit').click()
  await transport('Undo tour edit').click()
  assert.deepEqual(await editor.evaluate(el => el.draft), before)
  assert.deepEqual(await read(), held)
  assert.ok(await editor.evaluate(el => el.player === el.savedPlayer))
  await button('Close Tour Editor').click()
  await button('Stop tour').click()
  await button('Choose a tour').waitFor()
  console.log('Tour editor · live scene browser, cancel, draft isolation, jump, pause, resume and jump into a match cut',here,exit,next)
}
