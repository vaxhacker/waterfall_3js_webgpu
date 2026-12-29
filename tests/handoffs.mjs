import { strict as assert } from 'node:assert'
import { checkOctopusHandoff } from './octopus-handoff.mjs'

const settle = app => app.evaluate(el => el.updateComplete)

/** A held key repeats. A shortcut that opens, hides or loads acts once. */
async function checkHeldKeys(app, page) {
  const state = () => app.evaluate(el => ({ hidden: el.hiddenUI, popup: el.popup, index: el.index }))
  const hold = async key => {
    await page.keyboard.down(key)
    for (let i = 0; i < 3; i++) await page.keyboard.down(key)
    await page.keyboard.up(key)
    await settle(app)
    return state()
  }
  const start = await state()
  assert.equal((await hold('h')).hidden, true)
  assert.equal((await hold('h')).hidden, false)
  await hold('h')
  assert.deepEqual(await hold('?'), { hidden: false, popup: 'help', index: start.index }, 'Help brings the interface back')
  await app.evaluate(el => el.menu(null))
  await settle(app)
  assert.equal((await hold(']')).index, start.index + 1)
  assert.equal((await hold('[')).index, start.index)
}

/** Space pauses after a click on a button. It presses one reached by Tab. */
async function checkSpace(app, page) {
  const state = () => app.evaluate(el => ({ paused: el.lab.sim.paused, index: el.index, popup: el.popup }))
  const press = async key => {
    await page.keyboard.press(key)
    await settle(app)
    return state()
  }
  await app.getByRole('button', { name: 'Previous preset', exact: true }).click()
  await settle(app)
  const start = await state()
  assert.deepEqual(await press('Space'), { ...start, paused: !start.paused }, 'Space pauses after a click')
  assert.deepEqual(await press('Space'), start)
  await press('Tab')
  await press('Shift+Tab')
  const { paused, index } = await press('Space')
  assert.equal(paused, start.paused, 'Space presses the clicked button once Tab has come back to it')
  assert.notEqual(index, start.index)
  await app.evaluate(el => el.stepScene(1))
  await settle(app)
  await press('Tab')
  assert.deepEqual(await press('Space'), { ...start, popup: 'presets' }, 'Space presses a button reached by Tab')
  await app.evaluate(el => {
    el.menu(null)
    el.stepScene(1)
  })
  await settle(app)
}

/** A pending choice gets an hourglass even while the toolbar is usable.
 * The orb also marks the preview while the full picture fills in. */
async function checkHourglass(app, page) {
  const pointers = (state, theme) => app.evaluate(async (el, [state, theme]) => {
    const { settings, ready } = el.lab
    const { waiting, loadingView } = el
    try {
      if (theme) el.lab.settings = { ...settings, theme }
      el.lab.ready = state !== 'blocked'
      el.waiting = ['waiting', 'preview-wait', 'blocked'].includes(state)
      el.loadingView = state === 'preview-wait' || state === 'rendering'
      el.requestUpdate()
      await el.updateComplete
      const menu = el.shadowRoot.querySelector('instrument-menu')
      const orb = menu.shadowRoot.querySelector('waterfall-orb')
      const rim = getComputedStyle(orb, '::after')
      const cursor = selector => getComputedStyle(el.shadowRoot.querySelector(selector)).cursor
      return {
        ring: menu.hasAttribute('rendering'),
        pulsing: rim.animationName !== 'none',
        visible: rim.content !== 'none' && Number(rim.opacity) > 0,
        cursors: [cursor('button[aria-label="Random scene"]'), cursor('button[aria-label="Next preset"]'), cursor('canvas')],
      }
    } finally {
      Object.assign(el.lab, { settings, ready })
      Object.assign(el, { waiting, loadingView })
      el.requestUpdate()
      await el.updateComplete
    }
  }, [state, theme])
  const rest = await pointers('idle')
  assert.equal(rest.ring, false)
  assert.equal(rest.visible, false)
  assert.match(rest.cursors[0], /^url\(.*, pointer$/)
  const glass = await pointers('blocked')
  const desktop = await pointers('blocked', 'Windows 95')
  for (const { ring, cursors: [random, next, water] } of [glass, desktop]) {
    assert.equal(ring, false)
    assert.match(random, /^url\("data:image\/svg.*, wait$/)
    assert.equal(next, random)
    assert.equal(water, random)
  }
  assert.notEqual(desktop.cursors[0], glass.cursors[0], 'each interface has its own hourglass')
  const pending = { ring: true, visible: true, pulsing: true, cursors: glass.cursors }
  assert.deepEqual(await pointers('waiting'), pending)
  assert.deepEqual(await pointers('preview-wait'), pending)
  assert.deepEqual(await pointers('rendering'), { ...pending, cursors: rest.cursors })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  try {
    assert.deepEqual(await pointers('waiting'), { ...pending, pulsing: false })
  } finally {
    await page.emulateMedia({ reducedMotion: null })
  }
  assert.deepEqual(await pointers('idle'), rest)
}

/** The Probe takes the canvas away from a pour in progress. */
async function checkProbeStopsPour(app, page) {
  const pour = () => app.evaluate(el => ({ at: !!el.lab.sim.pourAt, fingers: el.lab.pointers.size }))
  await app.evaluate(el => {
    const { lab } = el
    el.handoff = { canvas: lab.canvas, tool: lab.tool }
    lab.canvas = { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) }
    lab.tool = 'Pour'
    lab.down(new PointerEvent('pointerdown', { pointerId: 7, clientX: 400, clientY: 300 }))
  })
  try {
    assert.deepEqual(await pour(), { at: true, fingers: 1 })
    await page.keyboard.press('p')
    await settle(app)
    assert.deepEqual(await pour(), { at: false, fingers: 0 }, 'Opening the Probe ends the pour')
    await page.keyboard.press('p')
    await settle(app)
  } finally {
    await app.evaluate(el => {
      Object.assign(el.lab, el.handoff)
      delete el.handoff
    })
  }
}

/** A tour that moves on takes away the field being typed in. */
async function checkInterruptedTyping(app, page) {
  const state = () => app.evaluate(el => ({ hidden: el.hiddenUI, popup: el.popup, index: el.index, paused: el.lab.sim.paused }))
  await app.evaluate(el => el.toggleMacros())
  await settle(app)
  const macros = app.locator('scene-macros')
  await macros.evaluate(el => {
    el.editing = 0
    return el.updateComplete
  })
  const name = macros.locator('section input[type=text]').first()
  await name.click()
  const start = await state()
  const field = await name.elementHandle()
  await app.evaluate((el, input) => input.addEventListener('input', () => el.stepScene(1), { once: true }), field)
  await page.keyboard.type('mist? his]')
  await settle(app)
  assert.equal(await field.evaluate(el => el.isConnected), false)
  assert.deepEqual(await state(), { ...start, index: start.index + 1 }, 'The rest of the words are not shortcuts')
  await page.waitForTimeout(1100)
  await page.keyboard.press('[')
  await settle(app)
  assert.deepEqual(await state(), start, 'Shortcuts work again after a pause')
  await app.evaluate(el => el.toggleMacros())
  // Enter ends the typing itself, as when an app saves a name.
  await app.evaluate(el => {
    const input = document.createElement('input')
    input.type = 'text'
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.remove() })
    el.shadowRoot.append(input)
    input.focus()
  })
  await page.keyboard.type('mist\nh')
  await settle(app)
  assert.equal((await state()).hidden, true, 'A shortcut works right after Enter')
  await page.keyboard.press('h')
  await settle(app)

  // The shortcut itself can detach Explorer. Its second press must still work.
  const wasOpen = await app.evaluate(el => el.explorerOpen)
  if (!wasOpen) await app.evaluate(el => el.toggleExplorer())
  const search = app.locator('settings-explorer').getByLabel('Search settings')
  await search.fill('mis')
  await search.press('t')
  await search.fill('')
  const launcher = app.locator('.utilities studio-launch[kind=explorer] button')
  await launcher.focus()
  await page.keyboard.press('h')
  await settle(app)
  assert.equal((await state()).hidden, true, 'H hides Explorer after a search')
  await page.keyboard.press('h')
  await settle(app)
  assert.equal((await state()).hidden, false, 'H immediately brings back the UI after a search')
  if (!wasOpen) await app.evaluate(el => el.toggleExplorer())
}

async function checkSearchCut(app, page) {
  await app.evaluate(el => el.openInstrument('octopus'))
  try {
    const panel = app.locator('octopus-studio')
    await panel.getByRole('button', { name: 'Manual routing', exact: true }).click()
    await panel.getByRole('button', { name: 'Change input', exact: true }).click()
    const field = await panel.locator('.source input[type=search]').elementHandle()
    await app.evaluate((el, input) => input.addEventListener('input', () => el.stepScene(1), { once: true }), field)
    await page.keyboard.type('mh')
    await settle(app)
    assert.equal(await field.evaluate(el => el.isConnected), false)
    assert.equal(await app.evaluate(el => el.hiddenUI), false, 'the next character in a search cannot hide the entire UI')
  } finally {
    await app.evaluate(el => el.toggleStudio('octopus'))
  }
}

/** A newline leaves the user typing, even when a scene change replaces the note. */
async function checkNoteCut(app, page) {
  await app.evaluate(el => el.openInstrument('ditto'))
  const note = app.locator('ditto-editor textarea')
  try {
    await note.click()
    const field = await note.elementHandle()
    await app.evaluate((el, input) => input.addEventListener('input', () => el.stepScene(1), { once: true }), field)
    await page.keyboard.press('Enter')
    await page.keyboard.press('h')
    await settle(app)
    assert.equal(await field.evaluate(el => el.isConnected), false)
    assert.equal(await app.evaluate(el => el.hiddenUI), false, 'the next letter of the note is not Hide')
  } finally {
    await app.evaluate(el => el.toggleStudio('ditto'))
  }
}

/** The pointer can still be down when the next scene takes over a fader. */
async function checkFaderCut(app, page) {
  for (const [id, key, start] of [
    ['fire', 'audioFlame', 40],
    ['falls', 'audioRoar', 40],
    ['rainmaker', 'audioRainmakerTilt', -10],
    ['bells', 'audioBells', 31],
    ['choir', 'audioVowel', 20],
    ['metal', 'audioMetalDepth', 100],
    ['tekher', 'audioTekherA', 3],
  ]) {
    await app.evaluate(async (el, { id, key, start }) => {
      el.lab.settings = { ...el.lab.settings, [key]: start }
      await el.openInstrument(id)
    }, { id, key, start })
    const input = app.locator(`studio-window#${id} input[data-setting="${key}"]`)
    try {
      await input.scrollIntoViewIfNeeded()
      const { x, y, width, height } = await input.boundingBox()
      await page.mouse.move(x + width * .7, y + height * .5)
      await page.mouse.down()
      assert.ok(await input.evaluate(el => el.matches(':focus')), key)
      if (id === 'falls') {
        const bounds = await app.evaluate(async el => {
          const lamp = el.shadowRoot.querySelector('manual-indicator')
          await lamp.updateComplete
          const status = lamp.shadowRoot.querySelector('output').getBoundingClientRect()
          const chooser = el.shadowRoot.querySelector('header.top .chooser').getBoundingClientRect()
          return { height: status.height, bottom: status.bottom, top: chooser.top }
        })
        assert.ok(bounds.height > 0 && bounds.bottom <= bounds.top,
          'keep the scene chooser available during a manual hold ' + JSON.stringify(bounds))
      }
      const before = await app.evaluate(el => el.index)
      await page.keyboard.press(']')
      await settle(app)
      const next = await app.evaluate((el, key) => ({ index: el.index, value: el.lab.settings[key] }), key)
      assert.notEqual(next.index, before)
      assert.notEqual(next.value, start)
      await page.mouse.move(x + width * .92, y + height * .2, { steps: 3 })
      await settle(app)
      const read = () => app.evaluate((el, key) => el.lab.settings[key], key)
      assert.equal(await read(), next.value, `the old drag leaves ${key} alone`)
      await page.keyboard.press('Escape')
      // Firefox can send the last native range input after pointerup and mouseup.
      // Replay it here so Chrome also exercises that order.
      if (id !== 'rainmaker') await input.evaluate(el => {
        el.addEventListener('mouseup', () => {
          el.value = el.value === el.max ? el.min : el.max
          el.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
        }, { once: true })
      })
      await page.mouse.up()
      await settle(app)
      assert.equal(await read(), next.value, `Escape leaves ${key} alone`)
      assert.equal(await input.evaluate(el => el.valueAsNumber), next.value, `${key} is no longer held`)
      const end = await input.evaluate(el => el.value === el.max ? 'Home' : 'End')
      await input.press(end)
      await settle(app)
      assert.notEqual(await read(), next.value, `${key} takes a new edit`)
      // A new keyboard edit can run before deferred pointer cleanup. Replay
      // a cancelled drag and its first key together so timer order cannot hide it.
      if (id === 'fire' || id === 'falls') {
        const expected = await input.evaluate(el => {
          const point = type => el.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 7 }))
          const press = (type, key) => el.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }))
          point('pointerdown')
          press('keydown', 'Escape')
          press('keyup', 'Escape')
          point('pointerup')
          const value = el.value === el.max ? el.min : el.max
          const key = value === el.max ? 'End' : 'Home'
          press('keydown', key)
          el.value = value
          el.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
          press('keyup', key)
          return Number(value)
        })
        await settle(app)
        assert.equal(await read(), expected, `${key} accepts the first key immediately after release`)
      }
    } finally {
      await page.mouse.up()
      await app.evaluate((el, id) => el.toggleStudio(id), id)
    }
  }
}

/** The panel and the pointer can survive a cut even when both scenes use the same values. */
async function checkPadCut(app, page) {
  for (const [id, selector] of [
    ['city', '.street'], ['brin', '.cover'], ['carrier', '.strip[aria-label="Pitch ribbon"]'],
    ['chant', '.pad'], ['spirit', '[aria-label="Swell contour"]'], ['drone', '.sky'],
  ]) {
    await app.evaluate((el, id) => el.openInstrument(id), id)
    const pad = app.locator(`studio-window#${id} ${selector}`).first()
    try {
      await pad.scrollIntoViewIfNeeded()
      const { x, y, width, height } = await pad.boundingBox()
      await page.mouse.move(x + width / 2, y + height / 2)
      await pad.evaluate(el => el.addEventListener('pointerdown', e => {
        el.testPointer = e.pointerId
      }, { once: true }))
      await page.mouse.down()
      const captured = () => pad.evaluate(el => el.hasPointerCapture(el.testPointer))
      assert.equal(await captured(), true, id)
      await app.evaluate(el => el.stepScene(1))
      await settle(app)
      assert.equal(await captured(), false, id)
      const read = () => app.evaluate(el => JSON.stringify(el.lab.settings))
      const next = await read()
      await page.mouse.move(x + width * .9, y + height * .2)
      await page.mouse.up()
      await settle(app)
      assert.ok(await read() === next, id + ' left the next scene alone')
    } finally {
      await page.mouse.up()
      await app.evaluate((el, id) => el.toggleStudio(id), id)
    }
  }
}

/** Help and the scene library cover every window, Input included. */
async function checkCoveredWindows(app) {
  await app.evaluate(el => {
    el.toggleInput()
    el.toggleMixer()
  })
  await settle(app)
  const hidden = () => app.evaluate(el => ['input', 'mixer'].map(id => el.shadowRoot.querySelector('studio-window#' + id).hidden))
  assert.deepEqual(await hidden(), [false, false])
  for (const popup of ['help', 'presets']) {
    await app.evaluate((el, name) => el.menu(name), popup)
    await settle(app)
    assert.deepEqual(await hidden(), [true, true], popup)
    await app.evaluate(el => el.menu(null))
    await settle(app)
    assert.deepEqual(await hidden(), [false, false])
  }
  await app.evaluate(el => {
    el.toggleInput()
    el.toggleMixer()
  })
  await settle(app)
}

/** Choosing an open Input or Mixer in Apps brings it out from behind the library. */
async function checkCoveredLaunch(app) {
  for (const id of ['input', 'mixer']) {
    const launch = () => app.evaluate((el, id) => el.shadowRoot.querySelector('instrument-menu')
      .dispatchEvent(new CustomEvent('open-instrument', { detail: id })), id)
    await launch()
    await settle(app)
    await app.evaluate(el => el.menu('presets'))
    await settle(app)
    await launch()
    await settle(app)
    assert.deepEqual(await app.evaluate((el, id) => [el.popup, el[id + 'Open'], el.shadowRoot.querySelector('studio-window#' + id).hidden], id), [null, true, false], id)
    await app.evaluate((el, id) => id === 'input' ? el.toggleInput() : el.toggleMixer(), id)
    await settle(app)
  }
}

/** Windows spread their settings to try a change, and a spread sees only the
 * keys an object holds itself. HEADWORKS must not hide the scene from it. */
async function checkWorksSettings(app) {
  const { before, off, on } = await app.evaluate(async el => {
    const before = el.lab.settings
    const seen = async worksEnabled => {
      el.lab.settings = { ...before, liquidB: 'Methane', liquidMix: 50, worksEnabled }
      el.requestUpdate()
      await el.updateComplete
      const { settings } = el.shadowRoot.querySelector('#hall instrument-view')
      return { keys: Object.keys({ ...settings }).length, bays: { ...settings }.hallBays, works: settings.worksEnabled }
    }
    await el.openInstrument('hall')
    try {
      return { before: Object.keys(before).length, off: await seen(false), on: await seen(true) }
    } finally {
      el.lab.settings = before
      el.toggleStudio('hall')
      await el.updateComplete
    }
  })
  assert.deepEqual(off, { keys: before, bays: off.bays, works: false })
  assert.deepEqual(on, { ...off, works: true })
  assert.equal(typeof on.bays, 'number')
}

/** Silencing an automated instrument parks its level and owns the mute
 * only on this visit. Another deck may have the very same preset. */
async function checkSwitchMemory(app) {
  for (const [id, tag, bus] of [
    ['wf33', 'wf33-studio', 'Wf33'], ['wf2080', 'wf2080-studio', 'Wf2080'], ['panford', 'pan-ford-studio', 'PanFord'],
  ]) {
    await app.evaluate((el, id) => el.openInstrument(id), id)
    try {
      const panel = app.locator(`studio-window#${id} ${tag}`)
      const result = await panel.evaluate(async (el, bus) => {
        const key = 'audio' + bus, mute = 'audioMix' + bus + 'Mute'
        const first = el.scene
        const settings = { ...el.base, [key]: 73, [mute]: 0, routes: { [key]: 1 } }
        const set = async (owner, values) => {
          el.scene = owner
          el.base = el.settings = values
          await el.updateComplete
        }
        await set(first, settings)
        const off = el.switchOff(key, mute)
        const quiet = { ...settings, ...off, routes: {} }
        await set(first, quiet)
        const read = () => {
          const level = el.bringBack(key, mute, 24)[key]
          let unmuted = false
          const listen = event => {
            event.stopImmediatePropagation()
            if (event.detail[mute] === 0) unmuted = true
          }
          el.addEventListener('tune', listen, true)
          el.switchOn({ [key]: 25 }, key, mute)
          el.removeEventListener('tune', listen, true)
          return [level, unmuted]
        }
        await set({}, { ...quiet })
        const other = read()
        await set(first, quiet)
        return { token: !!first, other, original: read() }
      }, bus)
      assert.deepEqual(result, { token: true, other: [24, false], original: [73, true] }, id)
    } finally {
      await app.evaluate((el, id) => el.toggleStudio(id), id)
    }
  }
}

/** Reopening the same preset is a different visit. A visual edit is not. */
async function checkParkedLevels(app) {
  const result = await app.evaluate(async el => {
    const original = el.lab.settings, owner = el.inputScene
    el.toggleMixer()
    try {
      const set = async (settings, fresh = false) => {
        if (fresh) el.inputScene = {}
        el.lab.settings = settings
        el.requestUpdate()
        await el.updateComplete
        const mixer = el.shadowRoot.querySelector('studio-window#mixer sound-mixer')
        await mixer.updateComplete
        // Reopening a silent mixer starts with only active strips.
        await mixer.show('Falls')
        const strip = mixer.shadowRoot.querySelector('.console mix-strip[track="Falls"]')
        await strip.updateComplete
        if (strip.base !== settings || strip.scene !== el.inputScene.token) throw Error('The mixer missed the loaded scene')
        return strip
      }
      const power = (strip, enabled) => {
        let patch
        strip.addEventListener('tune', e => {
          e.stopImmediatePropagation()
          patch = e.detail
        }, { once: true, capture: true })
        strip.sourcePower(strip.strip, enabled)
        return patch
      }
      const loud = { ...original, audioRoar: 53, audioSpray: 29, audioDrops: 31 }
      const quiet = { ...loud, ...power(await set(loud, true), false) }
      await set(quiet)
      el.toggleMixer()
      await el.updateComplete
      if (el.shadowRoot.querySelector('studio-window#mixer')) throw Error('Mixer did not close')
      // No connected strip or source editor can carry these values.
      const moved = { ...quiet, mist: quiet.mist === 29 ? 31 : 29 }
      el.lab.settings = moved
      el.requestUpdate()
      await el.updateComplete
      el.toggleMixer()
      const same = power(await set(moved), true)
      const other = power(await set(moved, true), true)
      // The source inside the rack must share its token with the standalone editor.
      const mixer = el.shadowRoot.querySelector('studio-window#mixer sound-mixer')
      await mixer.show('Metal', 'Source')
      const source = mixer.shadowRoot.querySelector('sound-studio')
      await source.updateComplete
      const view = source.shadowRoot.querySelector('instrument-view')
      await view.updateComplete
      const metal = view.shadowRoot.querySelector('metal-studio')
      await metal.updateComplete
      const picker = metal.shadowRoot.querySelector('preset-picker')
      return [same.audioRoar, same.audioSpray, same.audioDrops, other.audioSpray ?? 0, other.audioDrops ?? 0,
        !!picker.scene && picker.scene === mixer.scene]
    } finally {
      el.lab.settings = original
      el.inputScene = owner
      if (el.mixerOpen) el.toggleMixer()
      el.requestUpdate()
      await el.updateComplete
    }
  })
  assert.deepEqual(result, [53, 29, 31, 0, 0, true], 'parked secondary sources belong to one loaded scene')
}

/** Only a new loaded visit invalidates an otherwise matching local Undo. */
async function checkVisualUndo(app) {
  for (const [id, tag, control, label] of [
    ['skybox', 'skybox-studio', 'skyYaw', 'Undo sky edit'],
    ['hall', 'hall-studio', 'hallBays', 'Undo gallery edit'],
  ]) {
    const result = await app.evaluate(async (el, { id, tag, control, label }) => {
      const original = el.lab.settings, owner = el.inputScene
      await el.openInstrument(id)
      try {
        const load = async (value, fresh = false) => {
          if (fresh) el.inputScene = {}
          el.lab.settings = { ...original, [control]: value }
          el.requestUpdate()
          await el.updateComplete
          const view = el.shadowRoot.querySelector('#' + id + ' instrument-view')
          await view.updateComplete
          const panel = view.shadowRoot.querySelector(tag)
          await panel.updateComplete
          if (!panel.scene || panel.scene !== el.inputScene.token) throw Error(id + ' missed the loaded visit')
          return panel
        }
        const panel = await load(3, true)
        const button = panel.shadowRoot.querySelector('button[aria-label="' + label + '"]')
        const send = panel.shadowRoot.querySelector('preset-picker')
        panel.addEventListener('tune', e => e.stopPropagation(), { once: true })
        send.dispatchEvent(new CustomEvent('tune', { detail: { [control]: 6 }, bubbles: true, composed: true }))
        await load(6)
        const enabled = !button.disabled
        const next = await load(6, true)
        return [enabled, next === panel, button.disabled]
      } finally {
        el.lab.settings = original
        el.inputScene = owner
        el.toggleStudio(id)
        el.requestUpdate()
        await el.updateComplete
      }
    }, { id, tag, control, label })
    assert.deepEqual(result, [true, true, true], id + ' scopes Undo by visit even at identical values')
  }
}

async function checkManualIndicator(page) {
  const result = await page.evaluate(async () => {
    const lamp = document.createElement('manual-indicator')
    const slider = Object.assign(document.createElement('flow-slider'), { param: 'mist', mask: 0, value: 20, scene: {} })
    const changes = []
    slider.addEventListener('hold-setting', e => lamp.track(e.detail))
    slider.addEventListener('tune', e => changes.push(e.detail))
    document.body.append(slider, lamp)
    try {
      await slider.updateComplete
      const input = slider.shadowRoot.querySelector('input[type=range]')
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift' }))
      await lamp.updateComplete
      const lit = lamp.shadowRoot.textContent.includes('Manual hold') && input.hasAttribute('data-manual-hold')
      slider.scene = {}
      await slider.updateComplete
      await lamp.updateComplete
      const retired = !lamp.shadowRoot.textContent.includes('Manual hold') && !input.hasAttribute('data-manual-hold')
      const exact = slider.shadowRoot.querySelector('precise-value')
      await exact.edit()
      const draft = exact.shadowRoot.querySelector('input')
      await lamp.updateComplete
      const typing = lamp.shadowRoot.textContent.includes('Manual hold') && draft.hasAttribute('data-manual-hold') &&
        getComputedStyle(draft).boxShadow !== 'none'
      draft.value = '82'
      slider.scene = {}
      await slider.updateComplete
      await exact.updateComplete
      draft.dispatchEvent(new FocusEvent('blur'))
      await lamp.updateComplete
      const closed = !lamp.shadowRoot.textContent.includes('Manual hold') && !draft.hasAttribute('data-manual-hold')
      return { lit, retired, typing, closed, editing: exact.editing, changes }
    } finally {
      slider.remove()
      lamp.remove()
    }
  })
  assert.deepEqual(result, { lit: true, retired: true, typing: true, closed: true, editing: false, changes: [] })
}

async function checkExactDraft(app) {
  const result = await app.evaluate(async el => {
    const row = document.createElement('div'), guide = document.createElement('button')
    guide.textContent = 'Guide'
    // A standalone number without an explicit scene follows the nearest editor.
    const visits = new el.controlScene.constructor(row), first = {}
    visits.load(first)
    const field = Object.assign(document.createElement('precise-value'), { param: 'mist', label: 'Mist', value: 20, text: '20%', live: '80%' })
    const holds = [], changes = [], signals = []
    row.addEventListener('hold-setting', ({ detail: { key, hold } }) => {
      holds.push([key, hold.value ?? null])
      if (hold.signal) signals.push(hold.signal)
    })
    row.addEventListener('tune', e => {
      changes.push(e.detail)
      // A consumer can synchronously move focus in response to Enter.
      if (changes.length === 1) guide.focus()
    })
    row.append(field, guide)
    document.body.append(row)
    const open = async () => {
      await field.edit()
      return field.shadowRoot.querySelector('input')
    }
    const press = (input, key, options) => input.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, ...options }))
    try {
      const old = await open()
      const start = [field.scene === first, old.value]
      old.value = '73'
      visits.load({})
      await field.updateComplete
      const current = await open()
      current.value = '37'
      field.live = '45%'
      await field.updateComplete
      old.dispatchEvent(new FocusEvent('blur'))
      press(old, 'Enter')
      press(old, 'Escape')
      const fresh = current !== old && current.value === '37' && field.editing && !signals.at(-1).aborted
      current.dispatchEvent(new CompositionEvent('compositionstart'))
      const composing = press(current, 'Enter') && press(current, 'Escape', { isComposing: true }) && field.editing
      current.dispatchEvent(new CompositionEvent('compositionend'))
      current.value = '999'
      press(current, 'Enter')
      const invalid = field.shadowRoot.activeElement === current && current.validity.customError && current.hasAttribute('data-manual-hold')
      current.value = '38'
      current.dispatchEvent(new Event('input'))
      press(current, 'Enter')
      await field.updateComplete
      const followed = document.activeElement === guide
      const blur = await open()
      blur.value = '42'
      guide.focus()
      await field.updateComplete
      const left = document.activeElement === guide
      const cancel = await open()
      cancel.value = '81'
      press(cancel, 'Escape')
      await field.updateComplete
      const hidden = await open()
      hidden.value = '82'
      row.inert = true
      hidden.dispatchEvent(new FocusEvent('blur'))
      await field.updateComplete
      row.inert = false
      const swapped = await open()
      swapped.value = '83'
      field.param = 'wind'
      await field.updateComplete
      field.value = 1
      const detached = await open()
      detached.value = '2'
      field.remove()
      detached.dispatchEvent(new FocusEvent('blur'))
      return { start, fresh, composing, invalid, followed, left, changes, holds, released: signals.every(signal => signal.aborted) }
    } finally { row.remove() }
  })
  const mist = [['mist', 20], ['mist', null]]
  assert.deepEqual(result, { start: [true, '20'], fresh: true, composing: true, invalid: true, followed: true, left: true,
    changes: [{ mist: 38 }, { mist: 42 }], holds: [...mist, ...mist, ...mist, ...mist, ...mist, ...mist, ['wind', 1]], released: true })
}

export async function checkHandoffs(app, page) {
  await checkManualIndicator(page)
  await checkExactDraft(app)
  await checkOctopusHandoff(app, page)
  await checkParkedLevels(app)
  await checkVisualUndo(app)
  await checkCoveredWindows(app)
  await checkCoveredLaunch(app)
  await checkWorksSettings(app)
  // The fixture leaves out start-up, which is where the app begins to listen.
  await app.evaluate(el => {
    el.connectInputs()
    el.canvas ??= el.shadowRoot.querySelector('canvas')
  })
  try {
    await checkHeldKeys(app, page)
    await checkHourglass(app, page)
    await checkSpace(app, page)
    await checkProbeStopsPour(app, page)
    await checkInterruptedTyping(app, page)
    await checkFaderCut(app, page)
    await checkNoteCut(app, page)
    await checkSearchCut(app, page)
    await checkPadCut(app, page)
    await (await import('./color-browser.mjs')).checkColorRequesters(app, page)
    await checkSwitchMemory(app)
  } finally {
    await app.evaluate(el => el.disconnectInputs())
  }
  console.log('Covered windows, settings beside HEADWORKS, held keys, the hourglass and the Probe handoff passed')
}
