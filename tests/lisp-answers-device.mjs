import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

/** Answers of WaterfallLISP that are controls, without the app around them.
 * Run this file alone, or as part of tests/interface.mjs. */
async function bundle() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/ui/lisp-listener'
        import { applyPatch } from './src/sim/recipe'
        import { defaults, preset, presets } from './src/sim/settings'
        Object.assign(window, { applyPatch, defaults, preset, presets })
      `,
    },
    loader: { '.webp': 'dataurl' },
    bundle: true, write: false, target: 'es2022',
  })
  return outputFiles[0].text
}

/** Stands for the app: it keeps the scene and carries out what is asked. */
const start = (page, width) => page.evaluate((width) => {
  localStorage.clear()
  const host = document.createElement('div')
  host.style.cssText = `position:fixed;left:2px;top:2px;width:${width}px;height:560px`
  document.body.replaceChildren(host)
  const base = { ...window.defaults, routes: {}, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
  const app = {
    host, base, live: base, pins: [], sceneName: 'One', events: [], leaks: 0, time: 0,
    get lisp() { return host.firstElementChild },
    get log() { return app.lisp.renderRoot.querySelector('command-log').renderRoot },
    get answers() { return [...app.log.querySelectorAll('lisp-answer')] },
    get awake() { return app.answers.filter((answer) => answer.renderRoot.querySelector('.answer')).length },
    show(base, live = base) {
      Object.assign(app, { base, live })
      Object.assign(app.lisp, { settings: base, live, pins: app.pins, sceneName: app.sceneName, running: true, readTime: () => app.time })
    },
    open() {
      host.replaceChildren(document.createElement('lisp-listener'))
      app.lisp.readOpened = () => app
      app.show(app.base, app.live)
    },
    settle: () => new Promise((done) => requestAnimationFrame(() => setTimeout(() => requestAnimationFrame(() => setTimeout(done))))),
  }
  window.app = app
  for (const name of ['tune', 'map-lfo', 'pin-setting', 'visit-scene', 'scene-picture']) host.addEventListener(name, ({ detail }) => {
    if (name !== 'scene-picture') app.events.push([name, detail])
    if (name === 'tune') app.show(window.applyPatch(app.base, detail))
    if (name === 'pin-setting') { app.pins = [detail]; app.show(app.base, app.live) }
    if (name === 'map-lfo') app.show({ ...app.base, routes: { ...app.base.routes, [detail.key]: detail.bit } })
    if (name === 'visit-scene') { app.sceneName = window.presets[detail.index].name; app.show(window.preset(detail.index)) }
  })
  document.addEventListener('keydown', () => app.leaks++)
  app.open()
}, width)

async function dismissStarter(page) {
  await start(page, 640)
  const lisp = page.locator('lisp-listener')
  await lisp.getByRole('button', { name: 'Dismiss example' }).click()
  await page.evaluate(() => window.app.open())
  assert.equal(await lisp.locator('.starter').count(), 0)
  assert.equal(await lisp.getByLabel('Lisp', { exact: true }).inputValue(), '')
}

async function starter(page) {
  await start(page, 320)
  const lisp = page.locator('lisp-listener'), input = lisp.getByLabel('Lisp', { exact: true })
  const example = lisp.getByRole('button', { name: /Try a flow slider/ })
  const fits = async () => assert.ok(await lisp.locator('.screen').evaluate(el => el.scrollWidth <= el.clientWidth))
  await fits()
  await input.fill('(flow 12')
  assert.equal(await example.count(), 0)
  assert.equal(await input.inputValue(), '(flow 12')
  await input.fill('')
  await example.click()
  assert.equal(await input.inputValue(), '(column (flow) (button "Surge" (flow 17)))')
  assert.equal(await lisp.locator('lisp-panel').count(), 0)
  await input.press('Enter')
  const panel = lisp.locator('lisp-panel')
  await panel.getByRole('button', { name: 'Surge' }).click()
  await page.evaluate(() => window.app.settle())
  assert.deepEqual(await page.evaluate(() => window.app.events), [['tune', { flow: 17 }]])
  assert.equal(await panel.getByRole('slider').inputValue(), '17')
  await fits()
  await input.fill('(tabs (flow) (mist) (tabs (rain) (wind)))')
  await input.press('Enter')
  const panelTabs = lisp.locator('lisp-panel').last()
  const tab = name => panelTabs.getByRole('tab', { name, exact: true })
  await tab('flow').press('ArrowLeft')
  assert.equal(await tab('tabs').getAttribute('aria-selected'), 'true')
  await tab('rain').press('End')
  assert.equal(await tab('wind').getAttribute('aria-selected'), 'true')
  await tab('tabs').press('Home')
  assert.equal(await tab('flow').getAttribute('aria-selected'), 'true')
  await fits()
}

async function retirePanel(page) {
  await start(page, 320)
  const lisp = page.locator('lisp-listener')
  const input = lisp.getByLabel('Lisp', { exact: true })
  const make = async () => {
    await input.fill('(column (flow) (button "Surge" (flow 17)))')
    await input.press('Enter')
    await lisp.getByRole('button', { name: 'Surge', exact: true }).waitFor()
  }
  await make()
  await page.evaluate(() => {
    const { app } = window, scene = {}
    app.lisp.readOpened = () => scene
    app.show({ ...app.base, flow: 12 })
    return app.settle()
  })
  const notice = lisp.getByText('Scene changed', { exact: true })
  await notice.waitFor()
  assert.equal(await lisp.locator('lisp-panel').count(), 0)
  await make()
  // Close it while a second panel is live, then open on another scene.
  await page.evaluate(() => { window.app.open(); return window.app.settle() })
  assert.equal(await notice.count(), 2)
  assert.equal(await lisp.locator('lisp-panel').count(), 0)
  assert.equal(await lisp.evaluate(el => el.feed.panels.size), 0)
}

/** Retiring several embeds is one in-place change. Preserve the live
 * prompt and the reader's position even without browser scroll anchoring. */
async function quietCollapse(page) {
  await start(page, 320)
  const lisp = page.locator('lisp-listener')
  const input = lisp.getByLabel('Lisp', { exact: true })
  const rows = lisp.locator('command-log .entry')
  const changeScene = () => page.evaluate(() => {
    const { app } = window, scene = {}
    app.lisp.readOpened = () => scene
    app.show({ ...app.base, flow: 12 })
    return app.settle()
  })
  const command = '(column (flow) (button "Surge" (flow 17)))'
  await page.evaluate(() => {
    const { app } = window
    app.nativeFrames = []
    app.lisp.hostApp = { clock: () => ({}), tours: () => [], render: () => {
      app.nativeFrames.push(app.base.flow)
      return 'Inline mixer'
    } }
  })
  for (const line of [command, command, '(embed "Mixer")']) {
    await input.fill(line)
    await input.press('Enter')
  }
  await lisp.getByText('Inline mixer').waitFor()
  const commands = await rows.locator('.input').allTextContents()
  await input.fill('(mist 5')
  await input.evaluate(el => el.setSelectionRange(2, 5))
  await page.evaluate(() => window.app.settle())
  await changeScene()
  const note = lisp.getByText('Scene changed · 3 panels closed', { exact: true })
  await note.waitFor()
  assert.equal(await rows.count(), 3)
  assert.deepEqual(await rows.locator('.input').allTextContents(), commands)
  assert.ok(await page.evaluate(() => !window.app.nativeFrames.includes(12)), 'the old mixer never renders the new scene')
  assert.equal(await lisp.locator('lisp-panel').count(), 0)
  assert.deepEqual(await input.evaluate(el => [el.value, el.selectionStart, el.selectionEnd, el.matches(':focus')]), ['(mist 5', 2, 5, true])
  assert.equal(await lisp.getByText(/^Scene changed/).count(), 1)
  assert.equal(await note.evaluate(el => el.getBoundingClientRect().height <= parseFloat(getComputedStyle(el).lineHeight) + 1), true)
  await changeScene()
  assert.equal(await rows.count(), 3)
  assert.equal(await note.count(), 1)

  // Read a previous answer with panels above and the prompt far below it.
  await input.fill(command)
  await input.press('Enter')
  await page.evaluate(async () => {
    const { app } = window
    for (let i = 0; i < 24; i++) await app.lisp.enter('(+ 40 ' + i + ')')
    await app.settle()
    const screen = app.lisp.renderRoot.querySelector('.screen')
    screen.style.overflowAnchor = 'none'
    const reading = app.log.querySelectorAll('.entry')[8]
    screen.scrollTop += reading.getBoundingClientRect().top - screen.getBoundingClientRect().top + 5
    await app.settle()
  })
  const reading = rows.nth(8)
  const top = () => reading.evaluate(row => row.getBoundingClientRect().top)
  const before = await top()
  await changeScene()
  assert.ok(Math.abs(await top() - before) < 2, 'the same command stays in view')
  assert.equal(await rows.count(), 28)
  assert.equal(await lisp.locator('.quiet').count(), 2)
  await page.evaluate(async () => {
    const { app } = window
    app.lisp.renderRoot.querySelector('.screen').scrollTop = 0
    await app.settle()
    app.open()
    await app.settle()
  })
  assert.equal(await lisp.locator('lisp-panel').count(), 0)
  assert.equal(await lisp.locator('.quiet').count(), 2)
  assert.deepEqual(await page.evaluate(() => window.app.events), [])
}

/** A held slider can send its last event before the listener redraws. */
async function leavingTour(page) {
  await start(page, 320)
  const lisp = page.locator('lisp-listener')
  const input = lisp.getByLabel('Lisp', { exact: true })
  const say = async (text) => { await input.fill(text); await input.press('Enter'); await page.evaluate(() => window.app.settle()) }
  await page.evaluate(() => {
    const { app } = window
    app.clock = { owner: {}, scene: {}, visit: 1, cue: 0, time: 0 }
    app.slider = Object.assign(document.createElement('flow-slider'), { param: 'flow', compact: true })
    app.lisp.hostApp = {
      clock: () => app.clock, tours: () => [],
      render: () => Object.assign(app.slider, { value: app.base.flow, sources: app.base }),
    }
    app.holds = []
    app.host.addEventListener('hold-setting', ({ detail }) => app.holds.push(detail.hold.value !== undefined))
    app.host.addEventListener('route-amount', () => app.events.push(['route-amount']))
  })
  await say('(embed "Mixer")')
  await input.fill('(mist 5')
  const slider = lisp.locator('lisp-panel').getByRole('slider', { name: 'Flow rate', exact: true })
  await slider.focus()
  await page.keyboard.down('ArrowRight')
  const [[kind, patch]] = await page.evaluate(() => window.app.events.splice(0))
  assert.ok(kind === 'tune' && patch.flow > 10.5, 'a live slider edits the scene')
  const connected = await page.evaluate(() => {
    const { app } = window, control = app.slider.renderRoot.querySelector('input[type=range]')
    const send = (type, detail) => app.slider.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
    // Stop on the current scene, without publishing another frame.
    app.clock.owner = undefined
    control.value = '17'
    control.dispatchEvent(new Event('input'))
    send('map-lfo', { key: 'flow', bit: 1 })
    send('route-amount', { key: 'flow', bit: 1, amount: .5 })
    send('hold-setting', { key: 'flow', hold: { value: 17, moved: true } })
    send('pin-setting', 'flow')
    send('visit-scene', { index: 1 })
    return app.slider.isConnected
  })
  await page.keyboard.up('ArrowRight')
  assert.ok(connected, 'the events preceded removal')
  await lisp.getByText('Tour ended', { exact: true }).waitFor()
  assert.equal(await lisp.locator('lisp-panel').count(), 0)
  assert.deepEqual(await page.evaluate(() => [window.app.events, window.app.holds]), [[], [true, false]], 'only release got through')
  assert.deepEqual(await input.evaluate(el => [el.value, el.matches(':focus')]), ['(mist 5', true])

  // The same scene has returned after a missed A → B → A. No intervening render.
  await say('(embed "Mixer")')
  await page.evaluate(() => {
    const { app } = window
    app.clock.visit += 2
    app.slider.dispatchEvent(new CustomEvent('tune', { detail: { flow: 19 }, bubbles: true, composed: true }))
  })
  await lisp.getByText('Scene changed', { exact: true }).waitFor()
  assert.deepEqual(await page.evaluate(() => window.app.events), [])
  await say('(flow)')
  await lisp.getByRole('slider', { name: 'Flow rate', exact: true }).press('ArrowRight')
  assert.equal(await page.evaluate(() => window.app.events[0][0]), 'tune', 'plain setting answers stay live')
}

/** One of each kind, by hand and by keyboard. */
async function eachKind(page) {
  await start(page, 640)
  const lisp = page.locator('lisp-listener'), input = lisp.getByLabel('Lisp', { exact: true })
  const last = lisp.locator('command-log .entry').last(), answer = last.locator('lisp-answer')
  const settle = () => page.evaluate(() => window.app.settle())
  const say = async (text) => { await input.fill(text); await input.press('Enter'); await settle() }
  const events = () => page.evaluate(() => window.app.events.splice(0))
  const typing = () => input.evaluate((el) => el.getRootNode().activeElement === el)
  const promptIs = async (text) => { await settle(); assert.deepEqual([await input.inputValue(), await typing()], [text, true]) }

  // A setting: its slider follows the scene and changes it.
  await say('(flow)')
  const slider = answer.getByRole('slider', { name: 'Flow rate', exact: true })
  assert.equal(await answer.locator('p').textContent(), 'flow 10.5 m³/s')
  assert.ok(await typing(), 'the keyboard stays at the prompt')
  await slider.press('ArrowRight')
  const [[kind, patch]] = await events()
  await settle()
  assert.ok(kind === 'tune' && patch.flow > 10.5)
  assert.equal(Number(await answer.locator('precise-value').evaluate((el) => el.value)), patch.flow)
  assert.equal(await page.evaluate(() => { window.app.show(window.app.base, { ...window.app.base, flow: 20 }); return window.app.settle().then(() => window.app.answers[0].renderRoot.querySelector('setting-row').settings.flow) }), 20)
  // The name puts what was set at the prompt, not where an LFO has it.
  await answer.getByRole('button', { name: 'flow', exact: true }).click()
  await promptIs(`(flow ${patch.flow})`)
  // Typing on after a slider goes to the prompt, and is no shortcut.
  await input.fill('')
  await slider.focus()
  await page.evaluate(() => { window.app.leaks = 0 })
  await page.keyboard.type('(mist)')
  await promptIs('(mist)')
  assert.equal(await page.evaluate(() => window.app.leaks), 0)
  await input.press('Enter')
  // Next to a control, a click goes on typing. On it, the control has it.
  await lisp.locator('.input').first().click()
  assert.ok(await typing())

  // The same marks as in its window.
  await say('(flow)')
  await answer.getByRole('button', { name: /^Map LFO/ }).click()
  await answer.getByRole('button', { name: /LFO A/ }).first().click()
  assert.deepEqual(await events(), [['map-lfo', { key: 'flow', bit: 1 }]])
  await answer.getByRole('button', { name: /^Pin/ }).click()
  assert.deepEqual(await events(), [['pin-setting', 'flow']])

  // Lists and switches.
  await say('(sky)')
  const list = answer.getByRole('combobox')
  const [, other] = await list.locator('option').evaluateAll((all) => all.map(({ value }) => value))
  await list.selectOption(other)
  assert.deepEqual(await events(), [['tune', { sky: other }]])
  await say('(weather-cycle)')
  await answer.getByRole('button', { name: 'Repeat storm', exact: true }).click()
  assert.deepEqual(await events(), [['tune', { weatherCycle: true }]])

  // A color: the swatch opens the picker of the system, and turns the tint on.
  await say("'(tint-water-hue tint-water-saturation flow)")
  assert.deepEqual([await answer.locator('color-plane').count(), await answer.locator('setting-row').count()], [1, 3], 'one swatch for one color')
  await answer.locator('color-plane input[type=color]').evaluate((el) => { el.value = '#2040c0'; el.dispatchEvent(new Event('input', { bubbles: true })) })
  const [[, color]] = await events()
  assert.deepEqual(Object.keys(color).sort(), ['tintWaterAmount', 'tintWaterHue', 'tintWaterLightness', 'tintWaterSaturation'])
  assert.equal(Math.round(color.tintWaterHue), 228)

  // An LFO: its wave, and the rate that counts.
  await say("(lfo 'a)")
  const wave = answer.locator('lfo-wave')
  assert.ok((await wave.boundingBox()).height > 60)
  const dot = () => wave.locator('circle').evaluate((el) => `${el.getAttribute('cx')} ${el.getAttribute('cy')}`)
  const before = await dot()
  await page.evaluate(() => { window.app.time = 1.37 })
  await page.waitForTimeout(150)
  assert.notEqual(await dot(), before, 'the wave runs')
  await answer.getByText('moves flow', { exact: true }).waitFor()
  await answer.getByRole('button', { name: ':depth', exact: true }).click()
  await promptIs(`(lfo 'a :depth ${await page.evaluate(() => window.app.base.depthA)})`)
  await answer.getByRole('slider').first().press('ArrowRight')
  assert.deepEqual((await events()).map(([, patch]) => Object.keys(patch)), [['rateA']])
  await page.evaluate(() => window.app.show({ ...window.app.base, syncA: true }))
  await settle()
  assert.deepEqual(await answer.locator('.name').allTextContents(), ['lfo a', ':division', ':depth'])

  // A strip of the mixer.
  await say("(channel 'drone)")
  await answer.getByRole('button', { name: /^Mute/ }).click()
  assert.deepEqual(await events(), [['tune', { audioMixDroneMute: 1 }]])
  assert.equal(await answer.getByRole('button', { name: /^Mute/ }).getAttribute('aria-pressed'), 'true')

  // Scenes: the picture opens one, the name goes to the prompt.
  await say('(scenes "rain")')
  const pictures = answer.locator('.picture'), first = await answer.locator('.name').first().textContent()
  assert.ok(await pictures.count() > 2)
  await answer.getByRole('button', { name: first, exact: true }).click()
  await promptIs(`(scene "${first}")`)
  await input.fill('')
  await pictures.first().click()
  const [[visit, { index }]] = await events()
  assert.deepEqual([visit, await page.evaluate((index) => window.presets[index].name, index)], ['visit-scene', first])

  // Another scene is open now. Every answer shows it, and none asks for a change.
  await settle()
  const shows = await page.evaluate(async () => {
    const { app } = window, screen = app.lisp.renderRoot.querySelector('.screen'), seen = []
    // Those in view, and then those that slept when it opened.
    for (const top of [screen.scrollHeight, 0]) {
      screen.scrollTop = top
      await new Promise((done) => setTimeout(done, 200))
      seen.push(app.answers.flatMap((answer) => [...answer.renderRoot.querySelectorAll('setting-row')]).map(({ field, settings }) => [field, settings[field], app.base[field]]))
    }
    screen.scrollTop = screen.scrollHeight
    return seen
  })
  for (const rows of shows) {
    assert.ok(rows.length)
    assert.deepEqual(rows.filter(([, shown, now]) => shown !== now), [], 'the answers show the new scene')
  }
  assert.deepEqual(await events(), [])

  // What is copied is in order, and is what the scene is.
  await say('(defun desk () \'(flow mist))')
  await say('(desk)')
  const flow = await page.evaluate(() => window.app.base.flow)
  const copied = await page.evaluate(() => {
    const [first, last] = [...window.app.log.querySelectorAll('.entry')].slice(-2)
    document.getSelection().setBaseAndExtent(first, 0, last, last.childNodes.length)
    document.execCommand('copy')
    return document.getSelection().toString()
  })
  assert.match(copied, new RegExp(`\\(desk\\)\\s+flow ${String(flow).replace('.', '\\.')} m³/s\\s+mist \\d`))
  assert.ok(!copied.includes('Map'), 'nothing of the controls')
  await page.evaluate(() => document.getSelection().empty())
  // A user function can return an actual mixer strip, or the same value as data.
  await say('(defun strip (id) (if id (channel id) (flow)))')
  await say("(apply #'strip '(wf-2080))")
  const mute = answer.getByRole('button', { name: /^Mute/ })
  const wasMuted = await mute.getAttribute('aria-pressed')
  await mute.click()
  assert.deepEqual(await events(), [['tune', { audioMixWf2080Mute: wasMuted === 'true' ? 0 : 1 }]])
  await say('(strip nil)')
  await slider.press('End')
  assert.deepEqual(await events(), [['tune', { flow: 24 }]])
  await say('(+ 1 (strip nil))')
  assert.equal(await last.locator('.line').last().textContent(), '25')
  assert.equal(await answer.locator('setting-row').count(), 0)
  // Editing the reader should leave it connected to its channel selector.
  await say("(let* ((id 'wf-2080) (reader (lambda () (channel id)))) (defun choose! (next) (setq id next)) (defun selected () (reader)))")
  await say('(describe selected)')
  await last.locator('button.line').first().click()
  await input.press('Enter')
  await settle()
  await say("(choose! 'drone)")
  await say('(selected)')
  const droneMuted = await mute.getAttribute('aria-pressed')
  await mute.click()
  assert.deepEqual(await events(), [['tune', { audioMixDroneMute: droneMuted === 'true' ? 0 : 1 }]])

  await say("(list (list 'flow nil))")
  assert.equal(await last.locator('.line').last().textContent(), '((flow nil))')
  assert.equal(await answer.locator('setting-row').count(), 0)
  // Screen readers get the answer once, and no number that moves.
  assert.ok(await page.evaluate(() => window.app.answers.every((answer) => !answer.renderRoot.querySelector('.answer') || answer.renderRoot.querySelector('.answer').ariaLive === 'off' || answer.renderRoot.querySelector('.answer').getAttribute('aria-live') === 'off')))
}

/** A hundred answers: what they cost, who follows the scene, and where the page stays. */
async function longSession(page) {
  await start(page, 640)
  const cost = await page.evaluate(async () => {
    const { app } = window, waits = []
    const say = async (line) => {
      const prompt = app.lisp.renderRoot.querySelector('command-prompt'), before = performance.now()
      prompt.dispatchEvent(new CustomEvent('prompt-enter', { detail: line }))
      await app.lisp.updateComplete
      app.lisp.offsetHeight
      waits.push(performance.now() - before)
      await app.settle()
    }
    /** How long the scene takes to be shown, over many pictures of it. */
    const follow = async () => {
      let spent = 0
      for (let i = 0; i < 120; i++) {
        const before = performance.now()
        app.show(app.base, { ...app.base, flow: 5 + i / 10, rain: i / 3 })
        await Promise.resolve()
        await app.lisp.updateComplete
        app.lisp.offsetHeight
        spent += performance.now() - before
        if (i % 10 === 9) await app.settle()
      }
      return spent / 120
    }
    await say('(flow)')
    const one = await follow(), kinds = ['(flow)', '(rain)', "(lfo 'a)", '(sky)', "'(mist flow (lfo b))", '(tint-water-hue)', '(scenes "rain")']
    for (let i = 0; i < 99; i++) await say(kinds[i % kinds.length])
    waits.sort((a, b) => a - b)
    return { one, hundred: await follow(), middle: waits[50], slowest: waits.at(-1), awake: app.awake, answers: app.answers.length, height: app.lisp.renderRoot.querySelector('.screen').scrollHeight }
  })
  assert.equal(cost.answers, 100)
  assert.ok(cost.awake < 15, `only the near ones follow: ${cost.awake}`)
  const place = await page.evaluate(async () => {
    const { app } = window, screen = app.lisp.renderRoot.querySelector('.screen')
    const near = () => app.answers.map((answer) => !!answer.renderRoot.querySelector('.answer'))
    const inView = () => { const a = screen.getBoundingClientRect(); return app.answers.every((answer) => { const b = answer.getBoundingClientRect(); return b.bottom < a.top || b.top > a.bottom || !!answer.renderRoot.querySelector('.answer') }) }
    const wait = (ms) => new Promise((done) => setTimeout(done, ms))
    screen.scrollTop = 0
    await wait(200)
    const top = near(), height = screen.scrollHeight, shown = inView()
    // A control in use stays, however far away.
    app.answers[0].renderRoot.querySelector('setting-row').renderRoot.querySelector('flow-slider').renderRoot.querySelector('input').focus({ preventScroll: true })
    screen.scrollTop = screen.scrollHeight
    await wait(200)
    const held = near()[0]
    app.lisp.renderRoot.querySelector('command-prompt').focus({ preventScroll: true })
    await wait(200)
    const middle = []
    for (let y = 0; y < screen.scrollHeight; y += 400) { screen.scrollTop = y; await wait(60); middle.push(inView()) }
    // Another scene, while most answers sleep.
    app.show({ ...app.base, flow: 33 })
    screen.scrollTop = 0
    await wait(200)
    const row = app.answers[0].renderRoot.querySelector('setting-row')
    return { first: top[0], last: top[99], shown, height, held, let: near()[99], middle: middle.every(Boolean), flow: row.settings.flow }
  })
  assert.deepEqual(place, { first: true, last: false, shown: true, height: cost.height, held: true, let: false, middle: true, flow: 33 })

  // The window closes: nobody follows. It opens again at the prompt, with every answer in its place.
  const again = await page.evaluate(async () => {
    const { app } = window, old = app.lisp, wait = (ms) => new Promise((done) => setTimeout(done, ms))
    old.remove()
    const closed = old.feed.readers.size
    app.open()
    await wait(300)
    const screen = app.lisp.renderRoot.querySelector('.screen')
    return { closed, height: screen.scrollHeight, awake: app.awake }
  })
  assert.equal(again.closed, 0)
  assert.ok(Math.abs(again.height - cost.height) < 4, `${again.height} for ${cost.height}`)
  assert.ok(again.awake < 15)
  return cost
}

/** The narrowest window: nothing is cut off, and nothing scrolls sideways. */
async function narrow(page) {
  await start(page, 320)
  const input = page.locator('lisp-listener').getByLabel('Lisp', { exact: true })
  for (const line of ['(flow)', '(sky)', '(tint-water-hue)', "(lfo 'a)", "(channel 'drone)", '(scenes "rain")']) {
    await input.fill(line)
    await input.press('Enter')
    await page.evaluate(() => window.app.settle())
    assert.deepEqual(await page.evaluate(() => {
      const { app } = window, screen = app.lisp.renderRoot.querySelector('.screen'), answer = app.answers.at(-1), edge = screen.getBoundingClientRect().right
      const parts = [...answer.renderRoot.querySelectorAll('.answer *')].filter((part) => part.getBoundingClientRect().right > edge)
      return [screen.scrollWidth <= screen.clientWidth, parts.map(({ localName }) => localName)]
    }), [true, []], line)
  }
}

export async function checkLispAnswers(browser) {
  const code = await bundle(), errors = []
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 } })
  let cost
  try {
    const page = await context.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    // A real origin, so that the page has storage.
    await page.route('http://lisp.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="--aqua:#62eed8;background:#123">' }))
    for (const check of [dismissStarter, starter, retirePanel, quietCollapse, leavingTour, eachKind, longSession, narrow]) {
      await page.goto('http://lisp.test/')
      await page.addScriptTag({ content: code })
      cost = await check(page) ?? cost
    }
  } finally {
    await context.close()
  }
  assert.deepEqual(errors, [])
  const ms = (value) => `${value.toFixed(2)} ms`
  console.log(`WaterfallLISP answers · settings, colors, LFOs, strips, scenes, copying, another scene and 320 px passed. 100 answers: ${cost.awake} awake, ${ms(cost.hundred)} per picture (one answer ${ms(cost.one)}), a line ${ms(cost.middle)}, at most ${ms(cost.slowest)}`)
}

/** In the app: Undo, LFOs, pins and another scene in between. */
export async function checkLispAnswersScene(page) {
  const app = page.locator('cascade-lab')
  await app.evaluate((el) => el.openInstrument('lisp'))
  const lisp = page.locator('studio-window#lisp lisp-listener'), input = lisp.getByLabel('Lisp', { exact: true })
  // A layout can hold further lisp-answer controls. Wait for the outer
  // response, then check the requested editor or control inside it.
  const answer = lisp.locator('command-log .entry').last().locator('lisp-answer').first()
  const say = async (text) => { await input.fill(text); await input.press('Enter'); await answer.locator('.answer').first().waitFor() }
  const scene = () => app.evaluate(async (el) => {
    await el.updateComplete
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const { flow, routes } = el.editable
    return { flow, routed: routes.flow ?? 0, index: el.lab.index, steps: el.edits.history.size }
  })
  // Inline apps use the same editors and event path as native windows.
  for (const [title, tag] of [['Mixer', 'sound-mixer'], ['K0LORS', 'color-console'], ['Tour Editor', 'tour-editor'], ['Event Viewer', 'event-viewer']]) {
    await say(`(embed "${title}")`)
    await answer.locator(tag).waitFor()
    assert.ok((await answer.locator(tag).boundingBox()).height > 0)
    if (tag === 'color-console') {
      const ticks = await answer.locator('color-plot .ruler').evaluate(el => {
        const top = el.getBoundingClientRect().top
        return [...el.children].filter(tick => tick.getBoundingClientRect().top >= top).map(tick => tick.textContent)
      })
      assert.deepEqual(ticks, ['0°', '60°', '120°', '180°', '240°', '300°', '360°'], 'the hue labels stay below the graph')
    }
  }
  assert.equal(await answer.locator('lisp-panel').evaluate(el => el.shadowRoot.querySelectorAll('button').length), 0)
  const before = await scene()
  await say('(column (flow) (button "Surge" (flow 17)))')
  const panel = lisp.locator('lisp-panel').last()
  await panel.getByRole('button', { name: 'Surge', exact: true }).click()
  const changed = await scene()
  assert.equal(changed.flow, 17)
  assert.equal(changed.steps, before.steps + 1)
  assert.equal(Number(await panel.getByRole('slider').inputValue()), 17)
  await app.evaluate(el => el.edits.undo())
  const start = await scene()
  assert.equal(start.flow, before.flow)
  assert.equal(Number(await panel.getByRole('slider').inputValue()), before.flow)
  await say('(flow)')
  const slider = answer.getByRole('slider', { name: 'Flow rate', exact: true })
  await slider.press('End')
  const full = await scene()
  assert.ok(full.flow > start.flow)
  assert.equal(full.steps, start.steps + 1, 'one step of the history')
  await app.evaluate((el) => el.edits.undo())
  assert.equal((await scene()).flow, start.flow)
  await page.waitForFunction((flow) => {
    const { shadowRoot } = document.querySelector('cascade-lab')
    const log = shadowRoot.querySelector('studio-window#lisp instrument-view').renderRoot.querySelector('lisp-listener').renderRoot.querySelector('command-log')
    return [...log.renderRoot.querySelectorAll('lisp-answer')].at(-1).feed.base.flow === flow
  }, start.flow)
  await answer.getByRole('button', { name: /^Map LFO/ }).click()
  await answer.getByRole('button', { name: /LFO A/ }).first().click()
  assert.equal((await scene()).routed & 1, 1 - (start.routed & 1), 'the LFO switch')
  await app.evaluate((el) => el.edits.undo())
  await answer.getByRole('button', { name: /^Pin/ }).click()
  await answer.getByRole('button', { name: /^Unpin/ }).click()
  // The first scene of a search opens, and the slider above is about it.
  await say('(scenes "rain")')
  await answer.locator('.picture').first().click()
  await page.waitForFunction((index) => document.querySelector('cascade-lab').lab.index !== index, start.index)
  const { flow } = await scene()
  await say('(flow)')
  assert.equal(await answer.locator('setting-row').evaluate((el) => el.settings.flow === undefined), false)
  assert.match(await answer.locator('p').textContent(), new RegExp(`^flow ${String(Number(flow.toPrecision(6))).replace('.', '\\.')} `))
  await app.evaluate((el, index) => { el.load(index); el.toggleStudio('lisp') }, start.index)
  console.log('WaterfallLISP answers in the app · Undo, LFOs, pins and another scene passed')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await checkLispAnswers(browser)
  } finally {
    await browser.close()
  }
}
