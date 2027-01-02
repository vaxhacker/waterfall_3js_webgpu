import assert from 'node:assert/strict'

// Start two launches in the same turn. A late view must never reclaim
// focus, including after closing and reopening the same app.
async function activationChecks(page) {
  const events = await page.evaluate(async () => {
    const desk = window.waterfallMusic.desktop
    const calls = []
    const stale = desk.open('explorer', () => { calls.push('superseded') })
    const first = desk.open('midi', current => { calls.push(['visible', current()]) })
    await Promise.all([first, stale])
    let earlier
    await desk.open('midi', current => { earlier = current })
    if (!earlier) throw Error('Missing activation callback')
    await desk.open('midi', current => { calls.push(['same window', earlier(), current()]) })
    let prior
    await desk.open('midi', current => { prior = current })
    desk.close('midi')
    await desk.open('midi', current => { calls.push(['reopened', prior(), current()]) })
    const canceled = desk.open('midi', () => { calls.push('closed') })
    desk.close('midi')
    await canceled
    return calls
  })
  assert.deepEqual(events, [['visible', true], ['same window', false, true], ['reopened', false, true]])
}

async function moveEmbeddedWindow(page, desk) {
  // Song Files leaves room to drag and resize the desk at this width.
  const panel = desk.locator('#desktop-documents')
  const handle = desk.getByRole('group', { name: 'Move Song Files', exact: true })
  const room = await desk.boundingBox()
  // Windows stop above the transport along the bottom of their own desk.
  const floor = (await desk.locator('music-dock').boundingBox()).y - 8
  const docked = await panel.boundingBox()
  const near = (value, target, label) =>
    assert.ok(Math.abs(value - target) <= 1.5, label + ' expected ' + target + ', got ' + value)
  assert.ok(room.x > 40 && room.y > 40, 'Exercise a desk offset from both viewport edges')

  await handle.press('ArrowLeft')
  const moved = await panel.boundingBox()
  near(moved.x, docked.x - 8, 'Local keyboard step')
  near(moved.y, docked.y, 'Horizontal movement keeps the same row')
  const grip = await handle.boundingBox()
  const x = grip.x + 22, y = grip.y + 12
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    // The taller embedded desk leaves the pointer inside the bottom
    // magnet's reach. Test free motion and magnetic docking separately.
    await page.keyboard.down('Alt')
    try {
      await page.mouse.move(x - 18, y + 16, { steps: 3 })
    } finally {
      await page.keyboard.up('Alt')
    }
    const middle = await panel.boundingBox()
    near(middle.x, moved.x - 18, 'Pointer follows the title horizontally')
    near(middle.y, moved.y + 16, 'Pointer follows the title vertically')
    const bottom = floor - middle.height
    await page.mouse.move(x - 18, y + bottom - moved.y - 5)
    near((await panel.boundingBox()).y, bottom, 'Magnetic bottom edge')
    // Keep the same drag captured as the pointer crosses the other desk.
    await page.mouse.move(1, 1, { steps: 3 })
    const start = await panel.boundingBox()
    near(start.x, room.x + 8, 'Left clamp')
    near(start.y, room.y + 8, 'Top clamp')
    const screen = page.viewportSize()
    await page.mouse.move(screen.width - 1, screen.height - 1, { steps: 3 })
    const end = await panel.boundingBox()
    near(end.x + end.width, room.x + room.width - 8, 'Right clamp')
    near(end.y + end.height, floor, 'Bottom clamp')
  } finally {
    await page.mouse.up()
  }

  // Resize just the containing desk. The viewport and panel width stay fixed.
  const resize = width => desk.evaluate(async (element, width) => {
    element.style.width = width + 'px'
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  }, width)
  await resize(room.width - 52)
  const narrow = await desk.boundingBox()
  const fitted = await panel.boundingBox()
  near(fitted.width, moved.width, 'Resize the parent only')
  near(fitted.x + fitted.width, narrow.x + narrow.width - 8, 'Refit to the smaller desk')
  await panel.evaluate(element => element.restorePosition(.5, .5))
  const restored = await panel.boundingBox()
  near(restored.x, narrow.x + (narrow.width - restored.width) / 2, 'Restore horizontal position')
  // A narrow desk has a taller transport.
  const lower = (await desk.locator('music-dock').boundingBox()).y
  near(restored.y, narrow.y + (lower - narrow.y - restored.height) / 2, 'Restore vertical position')
  await resize(room.width)
  await handle.press('Home')
  const home = await panel.boundingBox()
  near(home.x, docked.x, 'Return to dock')
  near(home.y, docked.y, 'Return to dock')
}

// Run against the packaged, offline page. The page itself is the first host,
// so a second mount that replaces the keyboard dispatcher is observable here.
export async function hostChecks(page) {
  await activationChecks(page)
  const rig = await page.evaluateHandle(async () => {
    const original = window.waterfallMusic
    const n = original.project.addMidiTrack()
    original.script.run('add_device({channel:' + n + ',key:"px"})')
    await original.launcher.open('steps')
    const tray = document.createElement('div')
    tray.style.cssText = 'position:fixed;inset:8px;display:flex;gap:16px;z-index:99;align-items:center'
    const outside = document.createElement('button')
    outside.textContent = 'Outside'
    const left = document.createElement('div')
    const right = document.createElement('div')
    for (const [name, element] of [['left', left], ['right', right]]) {
      element.dataset.musicHost = name
      element.style.cssText = 'width:530px;min-width:0;height:640px'
    }
    tray.append(outside, left)
    document.body.append(tray)
    outside.focus()
    const saved = []
    const a = original.mount(left, { save: blob => saved.push(blob) })
    // The second application builds its tree before attaching to the document.
    const b = original.mount(right, { initialApp: false })
    tray.append(right)
    await Promise.all([a.shell.updateComplete, b.shell.updateComplete])
    return { original, tray, outside, left, right, a, b, saved }
  })

  const left = page.locator('[data-music-host=left]')
  const right = page.locator('[data-music-host=right]')
  const button = (root, name) => root.getByRole('button', { name, exact: true })
  try {
    const startup = await page.evaluate(({ original, a, b, outside }) => {
      const apps = a.launcher.apps.map(app => app.id)
      const windows = a.desktop.apps.map(app => app.id)
      const local = host => host.shell.getRootNode()
      const rejected = options => {
        const blank = document.createElement('div')
        try {
          original.mount(blank, options).close()
          return false
        } catch {
          return !blank.childNodes.length
        }
      }
      return {
        ownership: rejected({ page:true }) && rejected({ project:a.project }),
        focus: document.activeElement === outside,
        page: window.waterfallMusic === original && original.launcher.active === 'steps',
        idle: [a, b].every(h => !h.desktop.active && !h.transport.playing && !h.project.audio.enabled),
        separate: a.project !== b.project && a.mixer.deck !== b.mixer.deck && a.controls.devices !== b.controls.devices,
        privateDeck: [a,b].every(h => h.mixer.deck === h.project.clips &&
          !local(h).querySelector('[slot=mixer],[slot=eq],[slot=history],#position')),
        roots: local(a) !== local(b),
        apps: new Set(apps).size === apps.length &&
          ['mixer','steps','midi','bindings','wf33','documents','history','explorer'].every(id => apps.includes(id)) &&
          !['clips','eq'].some(id => apps.includes(id)),
        once: !['steps','wf33','sampler','agate','midi-effects'].some(id => windows.includes(id)) &&
          !windows.some(id => id.startsWith('generate-')),
        constellation: apps.filter(id => id.startsWith('constellation-')).length === 62,
        generators: apps.filter(id => id.startsWith('generate-')).length === 32,
      }
    }, rig)
    for (const [name, value] of Object.entries(startup)) assert.ok(value, name)

    await page.evaluate(async ({a,b}) => {
      await a.desktop.open('explorer')
      b.controls.invoke('@open.documents')
      await b.shell.updateComplete
    }, rig)
    await left.locator('#desktop-explorer').waitFor()
    await right.locator('#desktop-documents').waitFor()
    const values = await page.evaluate(({a,b,original}) => {
      a.sequence.clock(300, 2)
      a.controls.invoke('@midi1.mute')
      a.controls.set('@midi16.volume', 39)
      b.controls.set('@midi1.volume', 64)
      return [a,b,original].map(h => [
        h.sequence.channel(1).mute, h.sequence.channel(1).volume, h.sequence.channel(16).volume,
      ])
    }, rig)
    assert.deepEqual(values.map(v => v.slice(0,2)), [[true,100],[false,64],[false,100]])
    assert.equal(values[0][2], 39)
    assert.equal(values[1][2], values[2][2])
    assert.notEqual(values[1][2], 39)

    // Each embedded desk keeps its own transport inside its own frame.
    for (const root of [left, right]) {
      const parent = await root.boundingBox()
      assert.equal(await root.locator('music-toolbar').count(), 1)
      assert.equal(await root.locator('#desktop-clips,#desktop-eq,#desktop-history,.desk').count(), 0)
      for (const selector of ['nav', 'desktop-window']) {
        const box = await root.locator(selector).first().boundingBox()
        assert.ok(box && box.width > 0 && box.height > 0, selector)
        assert.ok(box.x >= parent.x - 1 && box.y >= parent.y - 1, selector)
        assert.ok(box.x + box.width <= parent.x + parent.width + 1, selector)
        assert.ok(box.y + box.height <= parent.y + parent.height + 1, selector)
      }
    }
    await moveEmbeddedWindow(page, right)
    await button(left, 'Apps').click()
    const search = left.getByRole('combobox', { name: 'Find an app' })
    await search.fill('MIDI Mixer')
    await search.press('Enter')
    await left.locator('midi-channel-mixer').waitFor()
    for (const root of [left, right]) {
      assert.equal(await root.locator('music-toolbar').count(), 1)
      const bar = await root.locator('music-toolbar').boundingBox()
      const desk = await root.boundingBox()
      assert.ok(bar.x >= desk.x && bar.y >= desk.y && bar.x+bar.width <= desk.x+desk.width && bar.y+bar.height <= desk.y+desk.height)
    }
    await button(left, 'Close MIDI Mixer').focus()
    await page.keyboard.press('Escape')
    assert.deepEqual(await page.evaluate(({a,b,original}) =>
      [a.desktop.active, b.desktop.active, original.launcher.active], rig), ['explorer','documents','steps'])

    await page.evaluate(({outside}) => outside.focus(), rig)
    await page.keyboard.press('Escape')
    assert.ok(await page.evaluate(({original,b}) => !original.launcher.isOpen('steps') && b.desktop.isOpen('documents'), rig))

    const printed = await page.evaluate(async ({a,b,original}) => {
      a.mixer.tracks[0].print('Local print', new AudioBuffer({numberOfChannels: 1, sampleRate: 48000, length: 2400}))
      await a.desktop.open('mixer')
      return [a,b,original].map(h => [h.mixer.tracks[0].loaded, !!h.project.clips.clipBuffer(0)])
    }, rig)
    assert.deepEqual(printed, [[true,false],[false,false],[false,false]])
    await page.evaluate(({a}) => a.desktop.open('export'), rig)
    await button(left.locator('music-export'), 'Export').click()
    await page.waitForFunction(({saved}) => saved[0]?.size > 44, rig)
    assert.equal(await page.evaluate(({saved}) => saved[0].type, rig), 'audio/wav')

    const stopped = await page.evaluate(async ({a,b,left,saved}) => {
      a.transport.loop = true
      await a.transport.play()
      if (!a.transport.playing) throw Error(a.transport.error || 'Embedded transport did not start')
      const keep = document.createElement('span')
      left.append(keep)
      let releases = 0
      a.desktop.install({
        id:'local', title:'Local', icon:'sound', width:320,
        view: () => null, closed: () => { releases++ },
      })
      await a.desktop.open('local')
      // Closing the host must cancel the pending render, even when the
      // caller closes it twice. A different error is a real export failure.
      const pending = a.mixer.exportWave().then(
        () => { throw Error('Export completed after its host closed') },
        error => { if (error?.name !== 'AbortError') throw error },
      )
      a.close()
      a.close()
      await pending
      await b.desktop.open('midi')
      return a.closed && !a.shell.isConnected && !a.transport.playing && releases === 1 &&
        saved.length === 1 && left.childNodes.length === 1 && left.firstChild === keep &&
        b.shell.isConnected && b.desktop.active === 'midi' && b.sequence.channel(1).volume === 64
    }, rig)
    assert.ok(stopped)

    const cycles = await page.evaluate(async ({original,b,left,right,tray}) => {
      // Synchronous moves by a layout manager should keep the project alive.
      tray.prepend(right)
      await Promise.resolve()
      if (b.closed) return false
      right.remove()
      await Promise.resolve()
      if (!b.closed || b.shell.isConnected) return false
      let rejected = false
      try {
        original.mount(left, { initialApp: 'missing' })
      } catch (error) {
        rejected = error instanceof RangeError
      }
      if (!rejected || left.childNodes.length !== 1) return false
      const next = original.mount(left, { initialApp: 'midi' })
      await next.shell.updateComplete
      if (next.desktop.active !== 'midi' || next.sequence.channel(1).mute || next.mixer.tracks[0].loaded) return false
      next.close()
      original.mount(left).close()
      await Promise.resolve()
      return left.childNodes.length === 1 && !original.closed && original.shell.isConnected
    }, rig)
    assert.ok(cycles)
    await page.evaluate(async ({original,outside}) => {
      await original.desktop.open('midi')
      outside.focus()
    }, rig)
    await page.keyboard.press('Escape')
    assert.ok(await page.evaluate(() => !window.waterfallMusic.desktop.isOpen('midi')))
  } finally {
    await page.evaluate(({a,b,tray}) => {
      a.close()
      b.close()
      tray.remove()
    }, rig)
    await rig.dispose()
  }
}
