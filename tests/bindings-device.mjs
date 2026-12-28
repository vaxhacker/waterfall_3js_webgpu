import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

// While the pilot has the pad, the drawing and meter follow the trigger.
// The scene's zoom binding stays idle until the pilot releases control.
export async function checkFlightMirror(app, pad) {
  await launcher(app).choose('bindings')
  const shell = app.locator('studio-window#bindings')
  const ui = shell.locator('bindings-studio')
  await ui.locator('nav .status').filter({ hasText: /PATHFINDER.*Test pad/ }).waitFor()
  await pad(7, .72)
  await ui.locator('[data-input="pad:b7"][data-live][aria-pressed="true"]').waitFor()
  assert.match(await ui.locator('nav .status').innerText(), /PATHFINDER · Climb/)
  assert.match(await ui.locator('.rack-head strong').innerText(), /scene outputs?/)
  assert.equal(await ui.locator('.signal meter').evaluate(el => el.value), .72)
  assert.equal(await ui.locator('.output[data-live]').count(), 0)
  assert.equal(await app.evaluate(el => el.devices.level('pad:b7')), 0)
  await pad(7, 0)
  await ui.locator('[data-input="pad:b7"][data-live]').waitFor({ state:'detached' })
  await shell.getByRole('button', { name:/^Close / }).first().click()
  await shell.waitFor({ state:'detached' })
  assert.equal(await app.evaluate(el => el.devices.state().routing?.app), 'PATHFINDER')
}

// Drive the real flight and editor from a single simulated adapter. The
// toolbar fixture doesn't draw a frame, so mark the active camera as drawn.
export async function checkBindingOwners(app, page) {
  await app.evaluate(el => {
    el.canvas = el.shadowRoot.querySelector('canvas')
    el.lab.ready = true
    el.lab.drawn = { sim: el.lab.sim }
    el.connectInputs()
    window.reads = 0
    window.pad = { id: 'Test pad', index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
      buttons: Array.from({length: 17}, () => ({ value: 0, pressed: false })) }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => {
      window.reads++
      return [window.pad]
    } })
  })
  const pad = async (button, value) => {
    const reads = await app.evaluate((el, [button, value]) => {
      window.pad.buttons[button].value = value
      window.reads = 0
      el.readControls(el.lastInput + 50)
      return window.reads
    }, [button, value])
    assert.equal(reads, 1)
  }
  await launcher(app).choose('pathfinder')
  const flight = app.locator('studio-window#pathfinder pathfinder-studio')
  await flight.getByRole('button', { name: 'Fly', exact: true }).click()
  await pad(8, 0)
  assert.equal(await flight.evaluate(el => el.pad.device.hasPad), true)
  await checkFlightMirror(app, pad)
  await page.keyboard.press('c')
  assert.equal(await flight.evaluate(el => el.pad.testing), true)
  await page.keyboard.down('r')
  assert.equal(await app.evaluate(el => el.devices.level('key:r')), 0)
  assert.equal(await flight.evaluate(el => el.pad.device.level('key:r')), 1)
  await page.keyboard.up('r')
  await page.keyboard.press('Escape')
  assert.equal(await flight.evaluate(el => el.pad.testing), false)
  await launcher(app).choose('bindings')
  const editor = app.locator('studio-window#bindings bindings-studio')
  const action = name => editor.getByRole('button', { name, exact: true }).click()
  await action('Test')
  await pad(8, 0)
  await pad(8, 1)
  assert.equal(await app.evaluate(el => el.devices.level('pad:b8')), 1)
  await action('End test')
  await pad(8, 1)
  assert.equal(await flight.evaluate(el => !!el.flight.take), false)
  await action('+ Learn')
  await pad(8, 0)
  await pad(8, 1)
  assert.equal(await editor.evaluate(el => el.selected), 'pad:b8')
  await pad(8, 1)
  assert.equal(await flight.evaluate(el => !!el.flight.take), false)
  await pad(8, 0)
  await page.keyboard.press('r')
  assert.equal(await flight.evaluate(el => !!el.flight.take), true)
  await page.keyboard.press('Escape')
  assert.equal(await flight.evaluate(el => !!el.flight.take), false)
  await page.keyboard.press('Escape')
  assert.equal(await app.evaluate(el => el.devices.monitor), undefined)
}

export async function checkBindings(app, page) {
  await app.evaluate(el => {
    el.canvas = el.shadowRoot.querySelector('canvas')
    el.lab.ready = true
    el.connectInputs()
    window.pad = { id: 'Standard gamepad · test', index: 1, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
      buttons: Array.from({length: 17}, () => ({value: 0, pressed: false})) }
    Object.defineProperty(navigator, 'getGamepads', { configurable:true, value: () => [null, window.pad] })
    el.readControls(100)
  })
  const sample = (buttons = {}, axes = [], frames = 1) => app.evaluate((el, [buttons, axes, frames]) => {
    window.pad.axes = Array.from({length:4}, (_,i) => axes[i] ?? 0)
    window.pad.buttons.forEach((btn,i) => { btn.value = buttons[i] ?? 0 })
    for (let i=0; i<frames; i++) el.readControls(el.lastInput + 50)
    return {
      paused:el.lab.sim.paused, motion:Object.fromEntries(el.lab.keys), spray:el.editable.spray,
      live:el.lab.live.spray, offsets:Object.fromEntries(el.devices.offsets),
    }
  }, [buttons, axes, frames])
  const earned = (id) => app.evaluate((el, id) => !!el.achievements.progress.unlockedAt({ id }), id)
  // Releases must reach the scene even when another shadow tree takes
  // focus and consumes keyup. Composing a character must not hide the UI.
  await app.evaluate(el => {
    el.canvas.tabIndex = 0
    el.canvas.focus()
    const host = document.createElement('div')
    host.id = 'key-focus'
    el.shadowRoot.append(host)
    const root = host.attachShadow({mode: 'open'})
    root.innerHTML = '<button>Test button</button><input type="text"><input type="range">'
    root.addEventListener('keyup', event => event.stopPropagation())
  })
  const focus = app.locator('#key-focus')
  await page.keyboard.down('w')
  assert.equal(await app.evaluate(el => el.devices.level('key:w')), 1)
  await focus.getByRole('button').focus()
  await page.keyboard.up('w')
  await page.keyboard.down('w')
  assert.equal(await app.evaluate(el => el.devices.level('key:w')), 1)
  await page.keyboard.up('w')
  assert.equal(await app.evaluate(el => el.devices.level('key:w')), 0)
  const before = await sample()
  await page.keyboard.press('Space')
  assert.equal((await sample()).paused, before.paused)
  await page.keyboard.down('w')
  await focus.getByRole('textbox').focus()
  assert.equal(await app.evaluate(el => el.devices.level('key:w')), 0)
  await page.keyboard.up('w')
  await page.keyboard.type('h')
  assert.equal(await focus.getByRole('textbox').inputValue(), 'h')
  await focus.getByRole('slider').focus()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await focus.getByRole('slider').inputValue(), '49')
  assert.equal(await app.evaluate(el => {
    el.canvas.focus()
    el.shadowRoot.querySelector('#key-focus').remove()
    el.canvas.dispatchEvent(new KeyboardEvent('keydown', {
      key:'h', bubbles:true, composed:true, cancelable:true, isComposing:true,
    }))
    return el.hiddenUI
  }), false)
  const initial = await sample()
  assert.equal(await earned('pad-fly'), false)
  const mixer = app.locator('studio-window#mixer')
  const math = app.getByRole('button', { name:'Live math', exact:true })
  await page.keyboard.press('m')
  await mixer.waitFor()
  assert.equal(await math.getAttribute('aria-expanded'), 'false')
  await page.keyboard.press('l')
  await mixer.waitFor({ state:'hidden' })
  await page.keyboard.press('Shift+m')
  assert.equal(await math.getAttribute('aria-expanded'), 'true')
  assert.equal(await mixer.isVisible(), false)
  await page.keyboard.press('Shift+m')
  assert.equal(await math.getAttribute('aria-expanded'), 'false')
  await launcher(app).choose('bindings')
  const shell = app.locator('studio-window#bindings')
  await shell.getByRole('button', { name: 'Fold KEYBINDINGZ', exact: true }).waitFor()
  const ui = shell.locator('bindings-studio')
  await ui.getByText('Default controls', { exact: true }).waitFor()
  const button = name => ui.getByRole('button', {name, exact:true})
  const click = name => button(name).click()
  const source = id => ui.locator(`[data-input="${id}"]`)
  const destination = ui.getByRole('combobox', {name:'Destination'})
  const range = (name, value) => ui.getByRole('slider', {name,exact:true}).evaluate((field, n) => {
    field.valueAsNumber = n
    field.dispatchEvent(new Event('input', {bubbles:true}))
    field.dispatchEvent(new Event('change', {bubbles:true}))
  }, value)
  const fits = () => ui.locator('article, .rack, .editor, input-mirror, .pad, .keyboard, .matrix, .outputs, .output, .display')
    .evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1))
  await ui.getByText('Standard gamepad · test').waitFor()
  const hits = ui.locator('.pad-hit')
  assert.equal(await hits.count(), 25)
  assert.deepEqual(await hits.evaluateAll(caps => caps.filter(cap => {
    const {x,y,width,height} = cap.getBoundingClientRect()
    return cap.getRootNode().elementFromPoint(x+width/2,y+height/2) !== cap
  }).map(cap => cap.dataset.input)), [], 'all 25 contacts have distinct, reachable hit areas')
  assert.equal(await ui.locator('.output').count(), 3)
  // Render a second, entirely disconnected panel. A live update must keep
  // the contact that owns pointer capture and the rows that still exist.
  assert.deepEqual(await ui.locator('binding-outputs').evaluate(async rack => {
    const mirror = document.createElement('input-mirror')
    const outputs = document.createElement('binding-outputs')
    const events = []
    mirror.addEventListener('mirror-input', e => events.push(e.detail.phase))
    outputs.rows = rack.rows
    document.body.append(mirror, outputs)
    try {
      await Promise.all([mirror.updateComplete, outputs.updateComplete])
      const button = mirror.shadowRoot.querySelector('[data-input="pad:b0"]')
      const row = outputs.shadowRoot.querySelectorAll('.output')[1]
      mirror.levels = new Map([['pad:b0', 1]])
      outputs.rows = rack.rows.slice(1)
      await Promise.all([mirror.updateComplete, outputs.updateComplete])
      const held = button.isConnected && button.hasAttribute('data-live')
      button.dispatchEvent(new KeyboardEvent('keydown', {key:' '}))
      button.dispatchEvent(new KeyboardEvent('keyup', {key:' '}))
      button.dispatchEvent(new Event('lostpointercapture'))
      button.click()
      button.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter'}))
      mirror.layout = 'keyboard'
      mirror.levels = new Map([['key:w', 1]])
      await mirror.updateComplete
      return [held, row === outputs.shadowRoot.querySelector('.output'), events,
        mirror.shadowRoot.querySelector('[data-live]')?.dataset.input]
    } finally {
      mirror.remove()
      outputs.remove()
    }
  }), [true, true, ['press','release','select','press','release'], 'key:w'])
  assert.ok(await fits())
  await click('All routes')
  const filter = ui.getByRole('searchbox', {name:'Filter bindings'})
  await filter.fill('strafe right')
  assert.equal(await ui.locator('.route').count(), 1)
  await filter.clear()
  await click('Back to outputs')

  await click('Test')
  await click('Edit Increase Spray')
  await range('Amount', 64)
  // A listener can embed the same editor. Both views report the same
  // signals and changes. Only hiding the view that began Test ends it.
  await app.evaluate(el => el.openInstrument('lisp'))
  const listener = app.locator('studio-window#lisp')
  const prompt = listener.getByLabel('Lisp', {exact:true})
  await prompt.fill('(embed "KEYBINDINGZ")')
  await prompt.press('Enter')
  const embedded = listener.locator('bindings-studio')
  await embedded.getByRole('button', {name:'End test', exact:true}).waitFor()
  await embedded.getByRole('button', {name:'Edit Increase Spray', exact:true}).click()
  await embedded.getByRole('button', {name:'Unbind', exact:true}).click()
  await listener.getByRole('button', {name:/^Close /}).first().click()
  await ui.getByRole('alert').filter({hasText:/changed in another view/}).waitFor()
  assert.equal(await ui.getByRole('slider', {name:'Amount', exact:true}).inputValue(), '64')
  assert.ok(await button('Save').isDisabled())
  assert.ok(await button('Unbind').isDisabled())
  await click('Cancel')
  await ui.getByText('2 outputs', {exact:true}).waitFor()
  assert.equal(await app.evaluate(el => el.devices.testing), true)
  await click('Reset')
  await click('Restore defaults')
  await ui.getByText('3 outputs', {exact:true}).waitFor()
  await shell.getByRole('button', {name:/^Fold /}).click()
  await page.waitForFunction(() => !document.querySelector('toolbar-fixture').devices.testing)
  await shell.getByRole('button', {name:/^Expand /}).click()
  await click('Test')
  await sample()
  await app.evaluate(async el => {
    await el.setTour('playing')
    el.canvas.tabIndex = 0
    el.canvas.focus()
  })
  const playing = await app.evaluate(el => el.tour.held)
  await page.keyboard.down('t')
  assert.deepEqual(await app.evaluate(el => [el.devices.level('key:t'), el.tour.held]), [1, playing])
  await page.keyboard.up('t')
  await app.evaluate(el => el.setTour('idle'))
  const stick = ui.locator('[data-stick="right"]')
  const rest = await stick.getAttribute('transform')
  assert.deepEqual(await sample({0:1, 7:.8}, [.91,0,.6,-.8]), initial)
  await ui.locator('[data-input="pad:b0"][data-live]').waitFor()
  assert.notEqual(await stick.getAttribute('transform'), rest)
  assert.equal(await ui.locator('.pad-hit[data-live]').count(), 5)
  await sample()
  await ui.locator('.pad-hit[data-live]').first().waitFor({state:'hidden'})
  assert.equal(await stick.getAttribute('transform'), rest)
  assert.equal(await earned('pad-bind'), false, 'Unbind, cancel and restore do not count as a save')
  assert.equal(await earned('pad-fly'), false, 'Test keeps the camera still')
  const hit = source('pad:b11')
  await hit.hover()
  await page.mouse.down()
  assert.deepEqual(await sample({},[],8), initial)
  await ui.locator('.output[data-live]').nth(2).waitFor()
  assert.equal(await earned('pad-test'), true)
  assert.notEqual(await stick.getAttribute('transform'), rest)
  await page.mouse.move(1,1)
  assert.equal(await ui.evaluate(el => el.devices.level('pad:b11')), 1)
  await page.mouse.up()
  assert.equal(await ui.evaluate(el => el.devices.level('pad:b11')), 0)
  assert.deepEqual(await sample({},[],31), initial)
  await ui.locator('.output[data-live]').first().waitFor({state:'hidden'})
  assert.equal(await stick.getAttribute('transform'), rest)
  await hit.focus()
  await page.keyboard.down('Space')
  assert.equal(await ui.evaluate(el => el.devices.level('pad:b11')), 1)
  await page.keyboard.up('Space')
  assert.equal(await ui.evaluate(el => el.devices.level('pad:b11')), 0)
  await range('Test level', 60)
  assert.deepEqual(await sample({},[],7), initial)
  await ui.locator('.digits').getByText('60%', {exact:true}).waitFor()
  assert.equal(await ui.locator('.display meter').getAttribute('aria-valuetext'), '60%')
  assert.equal(await ui.locator('.digits svg path').count(), 2)
  await click('Release')
  await sample({},[],32)
  await sample({0:1},[.91])
  await click('End test')
  assert.deepEqual(await sample({0:1},[.91]), initial)
  await sample()
  assert.deepEqual((await sample({},[.1])).motion, {})
  assert.equal((await sample({},[.58])).motion.right.toFixed(2), '0.50')
  assert.equal(await earned('pad-fly'), false)
  assert.equal(await earned('pad-return'), false, 'Releasing the drawing is a dry run')
  await sample({}, [0,-.75,.5])
  assert.equal(await earned('pad-fly'), true)
  await sample()
  const held = await sample({11:1},[],8)
  assert.deepEqual(held.offsets, {spray:.35,mist:.2,bloom:.12})
  assert.equal(held.spray, initial.spray)
  assert.ok(held.live > initial.live)
  assert.equal(await earned('pad-return'), false)
  assert.ok((await sample()).offsets.spray > 0)
  assert.equal(await earned('pad-return'), true)
  assert.deepEqual(await sample({},[],31), initial)

  // Opening Photo clears inputs, but every exposure must keep the live frame.
  await sample({11:1},[],8)
  assert.deepEqual(await app.evaluate(el => {
    const { lab } = el
    lab.canvas = el.canvas
    lab.device = {}
    try {
      const error = lab.beginPhoto()
      el.clearKeys()
      const quick = lab.photoControls
      const frozen = [lab.live.spray, lab.glance.spray, lab.settings.spray]
      lab.endPhoto()
      return [error, ...frozen, lab.live.spray, quick.sample(lab.settings).spray]
    } finally {
      delete lab.device
    }
  }), [undefined, held.live, held.live, initial.spray, initial.live, held.live])
  await sample()

  await launcher(app).trigger.click()
  await sample()
  assert.deepEqual(await sample({0:1,11:1},[0,-.9]), initial)
  await page.keyboard.press('Escape')
  await sample()

  for (const kind of ['recorder', 'replay']) {
    await app.evaluate(async (el, kind) => {
      if (kind === 'recorder') el.record()
      else el.showReplay()
      await el.updateComplete
    }, kind)
    assert.ok(await app.evaluate((el, kind) => el[kind].dialog.open, kind))
    await sample()
    assert.deepEqual(await sample({0:1,11:1},[0,-.9]), initial)
    await app.evaluate((el, kind) => el[kind].dialog.close(), kind)
    await sample()
  }

  // Give A an extra slider without disturbing pause. A light press should
  // move the slider alone, and a hard press should do both at once.
  await click('+ Learn')
  await sample()
  assert.deepEqual(await sample({0:1}), initial)
  await button('Edit Pause / resume').waitFor()
  await sample()
  await click('+ Add output')
  await ui.getByRole('searchbox').fill('spray')
  await sample({}, [.5], 2)
  await sample()
  assert.equal(await ui.getByRole('searchbox').inputValue(), 'spray')
  assert.ok(await ui.getByRole('searchbox').evaluate(el => el.matches(':focus')))
  await destination.selectOption('+spray')
  await click('Late')
  await range('Amount', 40)
  await ui.locator('control-path setting-jump button').waitFor()
  await ui.getByText(/^Saved .* · Live /).waitFor()
  assert.equal(await earned('pad-bind'), false, 'Learning and editing do not commit a binding')
  await click('Add output')
  assert.equal(await earned('pad-bind'), true)
  assert.equal(await ui.locator('.output').count(), 2)
  await sample()
  const light = await sample({0:.5})
  assert.equal(light.paused, initial.paused)
  assert.equal(light.spray, initial.spray)
  assert.equal(light.offsets.spray, .1)
  assert.ok(light.live > initial.live)
  assert.equal((await sample({0:1})).paused, !initial.paused)
  assert.equal((await sample({0:1})).paused, !initial.paused)
  assert.equal((await sample()).live, initial.live)
  await click('Edit Increase Spray')
  await destination.selectOption('pause')
  assert.ok(await button('Save').isDisabled())
  await destination.selectOption('+spray')
  await click('Adjust')
  await range('Amount', 100)
  await click('Save')
  await sample()
  assert.equal(await earned('pad-adjust'), false, 'Saving the output does not edit the scene')
  const raised = (await sample({0:.5},[],4)).spray
  assert.equal(await earned('pad-adjust'), true)
  assert.ok(raised > initial.spray)
  assert.equal((await sample()).spray, raised)
  // In the A/B editor the saved value comes from its active deck. A
  // temporary route must still read back the final picture, not that deck.
  await app.evaluate(el => el.openMix(el.lab.index + 1))
  const decks = () => app.evaluate(el => ['A','B'].map(id => el.lab.crossfader.slot(id).settings.spray))
  const pair = await decks()
  assert.equal(pair[0], raised)
  await sample()
  const mixed = await sample({11:1},[],8)
  assert.ok(mixed.live > mixed.spray)
  assert.deepEqual(await ui.evaluate(el => [el.settings.spray, el.live.spray]), [raised, mixed.live])
  assert.deepEqual(await decks(), pair)
  await sample({},[],31)
  const adjusted = (await sample({0:.5},[],4)).spray
  assert.ok(adjusted > raised)
  assert.deepEqual(await decks(), [adjusted, pair[1]])
  await sample()
  await app.evaluate(el => el.finishMix('cancel'))
  assert.equal(await app.evaluate(el => el.editable.spray), raised)
  await click('Edit Increase Spray')
  await button('Fluid › Splash patterns · Spray').click()
  const explorer = app.locator('settings-explorer .settings')
  await explorer.getByRole('slider', {name:'Spray',exact:true}).waitFor()
  assert.equal(await app.evaluate(el => el.editable.spray), raised)
  await app.getByRole('button', {name:'Close Explorer'}).click()
  await click('Unbind')
  assert.equal(await ui.locator('.output').count(), 1)
  await button('Edit Pause / resume').waitFor()

  await click('+ Learn')
  await page.keyboard.press('h')
  assert.equal(await app.evaluate(el => el.hiddenUI), false)
  await click('Edit Show / hide controls')
  await destination.selectOption('pause')
  await click('Save')
  assert.equal(await app.getByRole('button', {name:'Hide interface', exact:true}).count(), 1)
  await page.keyboard.press('h')
  assert.equal((await sample()).paused, initial.paused)
  assert.equal(await app.evaluate(el => {
    el.devices.routes = {}
    el.devices.restore()
    return el.devices.routes['key:h'][0].target
  }), 'pause')
  await page.setViewportSize({ width:375, height:680 })
  await source('key:shift+m').click()
  await button('Edit Equations').waitFor()
  assert.ok(await fits())
  await source('key:a').click()
  assert.ok(await fits())
  await click('Edit Strafe left')
  await ui.getByRole('searchbox').press('h')
  assert.equal((await sample()).paused, initial.paused)
  assert.ok(await fits())
  await click('Cancel')
  await click('Change input')
  await page.keyboard.press('x')
  await ui.getByRole('button',{ name:'Replace', exact:true }).waitFor()
  await app.evaluate(el => el.devices.bind('key:x', []))
  await ui.getByText('An input changed in another view.', { exact:true }).waitFor()
  assert.equal(await button('Replace').count(), 0)
  assert.equal(await app.evaluate(el => el.devices.shortcut('left')), 'A')
  await click('Cancel')
  await source('key:a').click()
  await click('Change input')
  await page.keyboard.press('j')
  assert.match(await ui.locator('.prompt').innerText(), /replaces Scene JSON/)
  await click('Replace')
  assert.deepEqual(await app.evaluate(el => [el.devices.shortcut('left'), el.devices.shortcut('json')]), ['J', ''])
  await click('Edit Strafe left')
  await click('Unbind')
  assert.equal(await app.evaluate(el => el.devices.routes['key:j']), undefined)
  assert.equal(await app.evaluate(el => el.devices.routes['key:a']), undefined)
  await click('Reset')
  await click('Restore defaults')
  await ui.getByText('Saved in this browser', { exact: true }).waitFor()
  await click('Gamepad')
  const enable = ui.getByRole('checkbox', {name:'Enable gamepads'})
  await enable.uncheck()
  assert.deepEqual((await sample({},[1])).motion, {})
  await enable.check()
  await sample()
  await click('+ Learn')
  await page.keyboard.press('Escape')
  await click('+ Learn')
  await shell.getByRole('group', {name:/^Move KEYBINDING/}).click()
  assert.equal(await app.evaluate(el => el.devices.learn), undefined)
  await click('+ Learn')
  await shell.getByRole('button', { name: /^Close / }).first().click()
  assert.equal(await app.evaluate(el => el.devices.learn), undefined)
  await sample()
  assert.equal((await sample({0:1})).paused, !initial.paused)
  await app.evaluate(el => {
    el.clearKeys()
    el.devices.restore()
    el.canvas.tabIndex = 0
    el.canvas.focus()
  })
  await page.keyboard.press('?')
  await app.getByRole('button', {name:'Edit keyboard and gamepad bindings'}).click()
  await ui.waitFor()
  await shell.getByRole('button', {name:/^Close /}).first().click()
  assert.equal((await sample({0:1})).paused, !initial.paused)
  await sample()
  await app.evaluate(() => Object.defineProperty(navigator, 'getGamepads', {
    value: () => { throw new DOMException('Blocked', 'SecurityError') },
  }))
  assert.deepEqual((await sample({},[1])).motion, {})
  await app.evaluate(el => { el.canvas.tabIndex = 0; el.canvas.focus() })
  await page.keyboard.press('Space')
  assert.equal((await sample()).paused, initial.paused)
}
