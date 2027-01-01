import assert from 'node:assert/strict'
import { checkMovableTabs } from './movable-tabs-device.mjs'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'

/** Answers of WaterfallScript that are controls, without the app around them.
 * Run this file alone, or as part of tests/interface.mjs. */
async function bundle() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './packages/waterfall-core/src/ui/script-listener'
        import './packages/waterfall-core/src/ui/studio-window'
        import { SettingGlides } from './packages/waterfall-core/src/ui/setting-glides'
        import { applyPatch } from './packages/waterfall-core/src/sim/recipe'
        import { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
        Object.assign(window, { applyPatch, defaults, preset, presets, model: { defaults, SettingGlides } })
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
    host, base, live: base, session: {}, pins: [], sceneName: 'One', events: [], leaks: 0, time: 0,
    get repl() { return host.firstElementChild },
    get log() { return app.repl.renderRoot.querySelector('command-log').renderRoot },
    get answers() { return [...app.log.querySelectorAll('script-answer')] },
    get awake() { return app.answers.filter((answer) => answer.renderRoot.querySelector('.answer')).length },
    show(base, live = base) {
      Object.assign(app, { base, live })
      Object.assign(app.repl, { settings: base, live, pins: app.pins, sceneName: app.sceneName, running: true, readTime: () => app.time })
    },
    open() {
      const listener = document.createElement('script-listener')
      listener.session = app.session
      host.replaceChildren(listener)
      app.repl.readOpened = () => app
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
  const repl = page.locator('script-listener')
  await repl.getByRole('button', { name: 'Dismiss example' }).click()
  await page.evaluate(() => window.app.open())
  assert.equal(await repl.locator('.starter').count(), 0)
  assert.equal(await repl.getByLabel('WaterfallScript', { exact: true }).inputValue(), '')
}

async function starter(page) {
  await start(page, 320)
  const repl = page.locator('script-listener'), input = repl.getByLabel('WaterfallScript', { exact: true })
  const example = repl.getByRole('button', { name: /Try a flow slider/ })
  const fits = async () => assert.ok(await repl.locator('.screen').evaluate(el => el.scrollWidth <= el.clientWidth))
  await fits()
  await input.fill('flow(12')
  assert.equal(await example.count(), 0)
  assert.equal(await input.inputValue(), 'flow(12')
  await input.fill('')
  await example.click()
  assert.equal(await input.inputValue(), 'column(slider("flow"), button("Surge", () => flow(17)))')
  assert.equal(await repl.locator('script-panel').count(), 0)
  await input.press('Enter')
  const panel = repl.locator('script-panel')
  await panel.getByRole('slider').waitFor()
  assert.deepEqual(await page.evaluate(() => window.app.events), [], 'building a panel never runs its button')
  await panel.getByRole('button', { name: 'Surge' }).click()
  await page.evaluate(() => window.app.settle())
  assert.deepEqual(await page.evaluate(() => window.app.events), [['tune', { flow: 17 }]])
  assert.equal(await panel.getByRole('slider').inputValue(), '17')
  const press = repl.locator('command-log .entry').last()
  assert.equal(await press.locator('.input').textContent(), '▶ Surge')
  assert.deepEqual(await press.locator('.line').allTextContents(), ['flow 17 m³/s'])
  await fits()
  await input.fill('tabs(slider("flow"), slider("mist"), tabs(slider("rain"), slider("wind")))')
  await input.press('Enter')
  const panelTabs = repl.locator('script-panel').last()
  const tab = name => panelTabs.getByRole('tab', { name, exact: true })
  await tab('flow').press('ArrowLeft')
  assert.equal(await tab('tabs').getAttribute('aria-selected'), 'true')
  await tab('rain').press('End')
  assert.equal(await tab('wind').getAttribute('aria-selected'), 'true')
  await tab('tabs').press('Home')
  assert.equal(await tab('flow').getAttribute('aria-selected'), 'true')
  await fits()

  // Each mounted button owns its real captured counter. It runs only on press.
  await input.fill('function stepper(n: number) { return () => { n += 1; flow(n) } }')
  await input.press('Enter')
  await input.fill('row(button("Step A", stepper(5)), button("Step B", stepper(9)))')
  await input.press('Enter')
  const step = name => repl.getByRole('button', { name, exact: true })
  await step('Step A').waitFor()
  await input.fill('mist(10)')
  for (const name of ['Step A', 'Step B', 'Step A']) await step(name).click()
  assert.equal(await input.inputValue(), 'mist(10)', 'button presses leave the draft intact')
  assert.deepEqual(await page.evaluate(() => window.app.events.map(([, patch]) => patch.flow)), [17, 6, 10, 7])
  await fits()
}

/** One of each kind, by hand and by keyboard. */
async function eachKind(page) {
  await start(page, 640)
  const repl = page.locator('script-listener'), input = repl.getByLabel('WaterfallScript', { exact: true })
  const last = repl.locator('command-log .entry').last(), answer = last.locator('script-answer')
  const settle = () => page.evaluate(() => window.app.settle())
  const say = async (text) => { await input.fill(text); await input.press('Enter'); await settle() }
  const events = () => page.evaluate(() => window.app.events.splice(0))
  const typing = () => input.evaluate((el) => el.getRootNode().activeElement === el)
  const promptIs = async (text) => { await settle(); assert.deepEqual([await input.inputValue(), await typing()], [text, true]) }

  // A setting: its slider follows the scene and changes it.
  await say('flow()')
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
  await promptIs(`flow(${patch.flow})`)
  // Typing on after a slider goes to the prompt, and is no shortcut.
  await input.fill('')
  await slider.focus()
  await page.evaluate(() => { window.app.leaks = 0 })
  await page.keyboard.type('mist()')
  await promptIs('mist()')
  assert.equal(await page.evaluate(() => window.app.leaks), 0)
  await input.press('Enter')
  // Next to a control, a click goes on typing. On it, the control has it.
  await repl.locator('.input').first().click()
  assert.ok(await typing())

  // The same marks as in its window.
  await say('flow()')
  await answer.getByRole('button', { name: /^Map LFO/ }).click()
  await answer.getByRole('button', { name: /LFO A/ }).first().click()
  assert.deepEqual(await events(), [['map-lfo', { key: 'flow', bit: 1 }]])
  await answer.getByRole('button', { name: /^Pin/ }).click()
  assert.deepEqual(await events(), [['pin-setting', 'flow']])

  // Lists and switches.
  await say('sky()')
  const list = answer.getByRole('combobox')
  const [, other] = await list.locator('option').evaluateAll((all) => all.map(({ value }) => value))
  await list.selectOption(other)
  assert.deepEqual(await events(), [['tune', { sky: other }]])
  await say('weatherCycle()')
  await answer.getByRole('button', { name: 'Repeat storm', exact: true }).click()
  assert.deepEqual(await events(), [['tune', { weatherCycle: true }]])

  // A color: the swatch opens the picker of the system, and turns the tint on.
  await say('find("tintWater")')
  assert.deepEqual([await answer.locator('color-plane').count(), await answer.locator('setting-row').count()], [1, 4], 'one swatch for one color')
  await answer.locator('color-plane input[type=color]').evaluate((el) => { el.value = '#2040c0'; el.dispatchEvent(new Event('input', { bubbles: true })) })
  const [[, color]] = await events()
  assert.deepEqual(Object.keys(color).sort(), ['tintWaterAmount', 'tintWaterHue', 'tintWaterLightness', 'tintWaterSaturation'])
  assert.equal(Math.round(color.tintWaterHue), 228)

  // An LFO: its wave, and the rate that counts.
  await say('lfo("a")')
  const wave = answer.locator('lfo-wave')
  assert.ok((await wave.boundingBox()).height > 60)
  const dot = () => wave.locator('circle').evaluate((el) => `${el.getAttribute('cx')} ${el.getAttribute('cy')}`)
  const before = await dot()
  await page.evaluate(() => { window.app.time = 1.37 })
  await page.waitForTimeout(150)
  assert.notEqual(await dot(), before, 'the wave runs')
  await answer.getByText('moves flow', { exact: true }).waitFor()
  await answer.getByRole('button', { name: ':depth', exact: true }).click()
  assert.match(await input.inputValue(), /^lfo\("a",\s*":depth",/)
  assert.equal(Number((await input.inputValue()).split(',').at(-1).slice(0, -1)), await page.evaluate(() => window.app.base.depthA))
  await answer.getByRole('slider').first().press('ArrowRight')
  assert.deepEqual((await events()).map(([, patch]) => Object.keys(patch)), [['rateA']])
  await page.evaluate(() => window.app.show({ ...window.app.base, syncA: true }))
  await settle()
  assert.deepEqual(await answer.locator('.name').allTextContents(), ['lfo a', ':division', ':depth'])

  // A strip of the mixer.
  await say('channel("drone")')
  await answer.getByRole('button', { name: /^Mute/ }).click()
  assert.deepEqual(await events(), [['tune', { audioMixDroneMute: 1 }]])
  assert.equal(await answer.getByRole('button', { name: /^Mute/ }).getAttribute('aria-pressed'), 'true')

  // Scenes: the picture opens one, the name goes to the prompt.
  await say('scenes("rain")')
  const pictures = answer.locator('.picture'), first = await answer.locator('.name').first().textContent()
  assert.ok(await pictures.count() > 2)
  await answer.getByRole('button', { name: first, exact: true }).click()
  await promptIs(`scene("${first}")`)
  await input.fill('')
  await pictures.first().click()
  const [[visit, { index }]] = await events()
  assert.deepEqual([visit, await page.evaluate((index) => window.presets[index].name, index)], ['visit-scene', first])

  // Another scene is open now. Every answer shows it, and none asks for a change.
  await settle()
  const shows = await page.evaluate(async () => {
    const { app } = window, screen = app.repl.renderRoot.querySelector('.screen'), seen = []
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
  await say('flow()')
  await say('mist()')
  const flow = await page.evaluate(() => window.app.base.flow)
  const copied = await page.evaluate(() => {
    const [first, last] = [...window.app.log.querySelectorAll('.entry')].slice(-2)
    document.getSelection().setBaseAndExtent(first, 0, last, last.childNodes.length)
    document.execCommand('copy')
    return document.getSelection().toString()
  })
  assert.match(copied, new RegExp(`flow\\(\\)\\s+flow ${String(flow).replace('.', '\\.')} m³/s\\s+WS> mist\\(\\)\\s+mist \\d`))
  assert.ok(!copied.includes('Map'), 'nothing of the controls')
  await page.evaluate(() => document.getSelection().empty())
  // A string variable can select a mixer strip. A setting used in arithmetic
  // contributes only its value to the result.
  await say('let stripId: string = "wf-2080"')
  await say('channel(stripId)')
  const mute = answer.getByRole('button', { name: /^Mute/ })
  const wasMuted = await mute.getAttribute('aria-pressed')
  await mute.click()
  assert.deepEqual(await events(), [['tune', { audioMixWf2080Mute: wasMuted === 'true' ? 0 : 1 }]])
  await say('flow()')
  await slider.press('End')
  assert.deepEqual(await events(), [['tune', { flow: 24 }]])
  await say('1 + flow()')
  assert.equal(await last.locator('.line').last().textContent(), '25')
  assert.equal(await answer.locator('setting-row').count(), 0)
  await say('const selectedStrip = () => stripId')
  await say('stripId = "drone"')
  await say('channel(selectedStrip())')
  const droneMuted = await mute.getAttribute('aria-pressed')
  await mute.click()
  assert.deepEqual(await events(), [['tune', { audioMixDroneMute: droneMuted === 'true' ? 0 : 1 }]])

  await say('[["flow", null]]')
  assert.equal(await last.locator('.line').last().textContent(), '[["flow", null]]')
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
      const prompt = app.repl.renderRoot.querySelector('command-prompt'), before = performance.now()
      prompt.dispatchEvent(new CustomEvent('prompt-enter', { detail: line }))
      await app.repl.updateComplete
      app.repl.offsetHeight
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
        await app.repl.updateComplete
        app.repl.offsetHeight
        spent += performance.now() - before
        if (i % 10 === 9) await app.settle()
      }
      return spent / 120
    }
    await say('flow()')
    const one = await follow(), kinds = ['flow()', 'rain()', 'lfo("a")', 'sky()', 'mist()', 'tintWaterHue()', 'scenes("rain")']
    for (let i = 0; i < 99; i++) await say(kinds[i % kinds.length])
    waits.sort((a, b) => a - b)
    return { one, hundred: await follow(), middle: waits[50], slowest: waits.at(-1), awake: app.awake, answers: app.answers.length, height: app.repl.renderRoot.querySelector('.screen').scrollHeight }
  })
  assert.equal(cost.answers, 100)
  assert.ok(cost.awake < 15, `only the near ones follow: ${cost.awake}`)
  const place = await page.evaluate(async () => {
    const { app } = window, screen = app.repl.renderRoot.querySelector('.screen')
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
    app.repl.renderRoot.querySelector('command-prompt').focus({ preventScroll: true })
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
    const { app } = window, old = app.repl, wait = (ms) => new Promise((done) => setTimeout(done, ms))
    old.remove()
    const closed = old.feed.readers.size
    app.open()
    await wait(300)
    const screen = app.repl.renderRoot.querySelector('.screen')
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
  const input = page.locator('script-listener').getByLabel('WaterfallScript', { exact: true })
  for (const line of ['flow()', 'sky()', 'tintWaterHue()', 'lfo("a")', 'channel("drone")', 'scenes("rain")']) {
    await input.fill(line)
    await input.press('Enter')
    await page.evaluate(() => window.app.settle())
    assert.deepEqual(await page.evaluate(() => {
      const { app } = window, screen = app.repl.renderRoot.querySelector('.screen'), answer = app.answers.at(-1), edge = screen.getBoundingClientRect().right
      const parts = [...answer.renderRoot.querySelectorAll('.answer *')].filter((part) => part.getBoundingClientRect().right > edge)
      return [screen.scrollWidth <= screen.clientWidth, parts.map(({ localName }) => localName)]
    }), [true, []], line)
  }
}

/** Tabs share live simulator values. Each has a private command session. */
async function terminals(page) {
  await start(page, 640)
  const repl = page.locator('script-listener')
  const bar = repl.locator('movable-tabs').first()
  const tab = number => bar.getByRole('tab', { name: `Terminal ${number}`, exact: true })
  const button = name => repl.getByRole('button', { name, exact: true })
  const input = repl.getByLabel('WaterfallScript', { exact: true })
  const log = repl.getByRole('log')
  const say = async text => { await input.fill(text); await input.press('Enter') }
  const latest = () => log.locator('.entry').last().locator('.line').last().textContent()
  const settle = () => page.evaluate(() => window.app.settle())
  assert.ok((await tab(1).boundingBox()).y < (await repl.locator('ascii-picture').boundingBox()).y)
  await say('const stageValue: number = 5')
  await say('const bump = (n: number) => () => flow(++n)')
  const layout = 'column(slider("flow"), button("Raise", bump(stageValue)))'
  await say(layout)
  await button('Raise').click()
  await settle()
  assert.equal(await latest(), 'flow 6 m³/s')
  await input.fill('mist(42)')
  await input.press('ArrowUp')
  assert.equal(await input.inputValue(), layout)
  await input.evaluate(el => el.setSelectionRange(3, 8))
  await button('New terminal after Terminal 1').click()
  assert.equal(await tab(2).getAttribute('aria-selected'), 'true')
  assert.equal(await log.locator('.entry').count(), 0)
  assert.equal(await input.inputValue(), '')
  assert.equal(await repl.locator('script-panel').count(), 0)
  assert.equal(await repl.evaluate(el => el.feed.panels.size), 0)
  await input.press('ArrowUp')
  assert.equal(await input.inputValue(), '')
  await say('stageValue')
  assert.match(await latest(), /Unknown name/)
  await say('const stageValue = 16; flow(stageValue)')
  assert.equal(await latest(), 'flow 16 m³/s')
  await input.fill('stageV')
  await input.press('Tab')
  assert.equal(await input.inputValue(), 'stageValue')
  await tab(1).click()
  await settle()
  assert.equal(await input.inputValue(), layout)
  assert.deepEqual(await input.evaluate(el => [el.selectionStart, el.selectionEnd]), [3, 8])
  await input.evaluate(el => el.setSelectionRange(el.value.length, el.value.length))
  await input.press('ArrowDown')
  assert.equal(await input.inputValue(), 'mist(42)', 'the scratch line under recalled history survives a switch')
  assert.equal(await repl.getByRole('slider').inputValue(), '16', 'both terminals see the same setting')
  await button('Raise').click()
  await settle()
  assert.equal(await latest(), 'flow 7 m³/s', 'the button keeps its own closure')
  await say('stageValue')
  assert.equal(await latest(), '5')
  await tab(1).press('Shift+ArrowRight')
  assert.equal(await bar.getByRole('tab').first().getAttribute('aria-label'), 'Terminal 2')
  await tab(1).press('Home')
  assert.equal(await input.inputValue(), 'stageValue')
  await input.press('Enter')
  assert.equal(await latest(), '16')
  await input.fill('wind(3)')
  const separate = await page.evaluate(async () => {
    const other = document.createElement('script-listener')
    other.settings = window.app.base
    document.body.append(other)
    await other.updateComplete
    const tabs = other.renderRoot.querySelector('movable-tabs')
    const prompt = other.renderRoot.querySelector('command-prompt')
    const state = [tabs.tabs.length, prompt.value, prompt.earlier.length]
    other.remove()
    return state
  })
  assert.deepEqual(separate, [1, '', 0], 'independent listeners do not share the app session')
  await button('Move tabs to bottom').click()
  assert.ok((await tab(2).boundingBox()).y > (await repl.locator('.screen').boundingBox()).y + 400)
  await page.evaluate(() => window.app.open())
  await settle()
  assert.equal(await tab(2).getAttribute('aria-selected'), 'true')
  assert.equal(await input.inputValue(), 'wind(3)')
  await button('Move tabs to top').click()
  await button('Close Terminal 2').click()
  assert.equal(await tab(2).count(), 0)
  await button('Reopen Terminal 2').click()
  assert.equal(await input.inputValue(), 'wind(3)')
  await say('reset()')
  assert.equal(await log.locator('.entry').count(), 0)
  await say('scene("Hidden Sanctuary")')
  await tab(1).click()
  assert.equal(await repl.locator('script-panel').count(), 0)
  await say('stageValue')
  assert.equal(await latest(), '5')
  await tab(1).press('Delete')
  assert.equal(await tab(1).count(), 0)
  assert.ok(await button('Close Terminal 2').isDisabled())
  assert.equal(await page.evaluate(() => window.app.events.filter(([name]) => name === 'tune').length), 3)
  console.log('WaterfallScript · independent terminals, shared settings, reordering, reopening and panel retirement passed')
}


async function appearance(page) {
  await start(page, 640)
  const repl = page.locator('script-listener')
  const input = repl.getByLabel('WaterfallScript', { exact: true })
  const button = name => repl.getByRole('button', { name, exact: true })
  const palette = button('Terminal appearance')
  const opacity = repl.getByRole('slider', { name: 'Background opacity' })
  const face = repl.locator('.face')
  const look = () => face.evaluate(el => {
    const style = getComputedStyle(el)
    const pixel = document.createElement('canvas').getContext('2d')
    pixel.fillStyle = style.backgroundColor
    pixel.fillRect(0, 0, 1, 1)
    return [el.dataset.scheme, Math.round(pixel.getImageData(0, 0, 1, 1).data[3] * 100 / 255), style.opacity]
  })
  const order = () => repl.getByRole('tab').evaluateAll(tabs => tabs.map(tab => tab.ariaLabel))
  assert.deepEqual(await look(), ['Ocean', 100, '1'])
  assert.ok(await button('Close Terminal 1').isDisabled())
  await input.fill('flow(3)')
  await palette.click()
  await button('Amber').click()
  await opacity.press('ArrowLeft')
  assert.deepEqual(await look(), ['Amber', 95, '1'])
  await opacity.fill('60')
  await opacity.press('Escape')
  assert.equal(await palette.getAttribute('aria-expanded'), 'false')
  assert.deepEqual(await look(), ['Amber', 60, '1'])
  await button('New terminal after Terminal 1').click()
  assert.deepEqual(await look(), ['Ocean', 100, '1'])
  await input.fill('flow(9)')
  await button('New terminal after Terminal 1').click()
  assert.deepEqual(await order(), ['Terminal 1', 'Terminal 3', 'Terminal 2'])
  await input.fill('flow(4)')
  await button('Close Terminal 1').click()
  assert.equal(await input.inputValue(), 'flow(4)')
  assert.deepEqual(await order(), ['Terminal 3', 'Terminal 2'])
  await button('Reopen Terminal 1').click()
  await page.evaluate(() => window.app.open())
  assert.deepEqual(await look(), ['Amber', 60, '1'])
  assert.equal(await input.inputValue(), 'flow(3)')
  await palette.click()
  await button('Phosphor').click()
  assert.deepEqual(await look(), ['Phosphor', 60, '1'])
  await button('Reset appearance').click()
  assert.equal(await button('Done').count(), 0)
  await palette.click()
  assert.equal(await palette.getAttribute('aria-expanded'), 'false')
  assert.equal(await repl.locator('command-appearance').count(), 0)
  assert.deepEqual(await look(), ['Ocean', 100, '1'])
  assert.deepEqual(await page.evaluate(() => window.app.events), [], 'changing tabs and appearance never edits a scene')
  const surface = await page.evaluate(async () => {
    const pane = document.createElement('studio-window')
    pane.id = 'waterfallscript'
    pane.heading = 'WaterfallScript'
    pane.style.setProperty('--desk-panel', '#fcfcfc')
    document.body.append(pane)
    await pane.updateComplete
    const glass = getComputedStyle(pane.renderRoot.querySelector('section.glass'))
    const result = [glass.backgroundImage, glass.backgroundColor]
    pane.remove()
    return result
  })
  assert.deepEqual(surface, ['none', 'rgba(0, 0, 0, 0)'], 'the desktop theme must not hide the waterfall')
  console.log('WaterfallScript · per-tab add and close, schemes, translucent background, recovery and reset passed')
}

/** A real coarse pointer, without a desktop Tab key. */
async function touchSession(browser, code, errors) {
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true })
  try {
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.route('http://script.test/', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' }))
    await page.goto('http://script.test/')
    await page.addScriptTag({ content: code })
    await start(page, 316)
    const repl = page.locator('script-listener')
    const input = repl.getByLabel('WaterfallScript', { exact: true })
    const button = name => repl.getByRole('button', { name, exact: true })
    const run = button('Run')
    await input.tap()
    assert.equal(await run.count(), 0, 'an empty touch prompt is a single line')
    await input.fill('visc')
    await repl.getByRole('list', { name: 'Matches' }).getByRole('button', { name: /^viscosity/ }).tap()
    assert.equal(await input.inputValue(), 'viscosity')
    const line = 'flow(15); mist(23)'
    await input.fill(line)
    assert.deepEqual(await page.evaluate(() => window.app.events), [])
    await run.tap()
    await page.evaluate(() => window.app.settle())
    assert.deepEqual(await page.evaluate(() => window.app.events.splice(0)), [['tune', { flow: 15, mist: 23 }]])
    assert.equal(await input.inputValue(), '')
    await input.fill('mist(8)')
    assert.equal(await repl.getByRole('button', { name: /^(Previous|Next) command$/ }).count(), 0)
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), line)
    await input.press('ArrowDown')
    assert.equal(await input.inputValue(), 'mist(8)')
    assert.deepEqual(await page.evaluate(() => window.app.events), [])
    await button('New line').tap()
    assert.equal(await input.inputValue(), 'mist(8)\n')
    const tooLong = 'flow(16); //' + 'x'.repeat(8192)
    await input.fill(tooLong)
    assert.ok(await run.isDisabled())
    await repl.getByRole('alert').waitFor()
    assert.equal(await input.inputValue(), tooLong, 'long input remains editable, never silently truncated')
    await input.fill('flow(12')
    await run.tap()
    await repl.locator('.wrong').last().waitFor()
    assert.equal(await input.inputValue(), 'flow(12')
    assert.deepEqual(await page.evaluate(() => window.app.events), [])
    await input.fill('flow(12)')
    await run.tap()
    assert.deepEqual(await page.evaluate(() => window.app.events), [['tune', { flow: 12 }]])
    assert.ok(await repl.locator('.screen').evaluate(el => el.scrollWidth <= el.clientWidth))
    await input.fill('flow(4)')
    await button('New terminal after Terminal 1').tap()
    assert.equal(await input.inputValue(), '')
    await button('Move tabs to bottom').tap()
    const dock = await button('Move tabs to top').boundingBox()
    const grip = await repl.locator('size-grip').boundingBox()
    assert.ok(dock.x + dock.width <= grip.x - 22, 'the resize grip has its own touch area')
    await repl.getByRole('tab', { name: 'Terminal 1' }).tap()
    assert.equal(await input.inputValue(), 'flow(4)')
    await button('Move tabs to top').tap()
    await button('Terminal appearance').tap()
    await button('Orchid').tap()
    assert.ok(await repl.locator('command-appearance').evaluate(el => el.scrollWidth <= el.clientWidth))
    assert.equal(await button('Done').count(), 0)
    await button('Terminal appearance').tap()
    assert.equal(await repl.locator('command-appearance').count(), 0)
    for (let i = 3; i <= 8; i++) await button(`New terminal after Terminal ${i - 1}`).tap()
    const adds = repl.getByRole('button', { name: /^New terminal after/ })
    assert.equal(await adds.count(), 8)
    assert.ok(await adds.evaluateAll(buttons => buttons.every(button => button.disabled)))
    const active = repl.getByRole('tab', { name: 'Terminal 8' })
    assert.equal(await active.getAttribute('aria-selected'), 'true')
    assert.ok(await active.evaluate(el => {
      const box = el.parentElement.getBoundingClientRect(), area = el.closest('nav').getBoundingClientRect()
      return box.left >= area.left - 1 && box.right <= area.right + 1
    }), 'the new tab stays visible in a narrow window')
    assert.ok(await repl.evaluate(el => el.scrollWidth <= el.clientWidth))
    await button('Close Terminal 8').tap()
    assert.ok(await adds.evaluateAll(buttons => buttons.every(button => !button.disabled)))
  } finally {
    await context.close()
  }
}

// tests/interface.mjs already runs the keyboard journeys on its own fixture.
// Standalone --repl includes them here, using just the component bundle.
export async function checkScriptAnswers(browser, withPrompt = false) {
  const code = await bundle(), errors = []
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 } })
  let cost
  try {
    const page = await context.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    // A real origin, so that the page has storage.
    await page.route('http://repl.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="--aqua:#62eed8;background:#123">' }))
    const checks = [checkMovableTabs, appearance, terminals, dismissStarter, starter, eachKind, longSession, narrow]
    if (withPrompt) checks.unshift((await import('./script-device.mjs')).checkScript, (await import('./script-prompt-device.mjs')).checkScriptPrompt)
    for (const check of checks) {
      await page.goto('http://repl.test/')
      await page.addScriptTag({ content: code })
      cost = await check(page) ?? cost
    }
  } finally {
    await context.close()
  }
  await touchSession(browser, code, errors)
  assert.deepEqual(errors, [])
  const ms = (value) => `${value.toFixed(2)} ms`
  console.log(`WaterfallScript answers · settings, colors, LFOs, strips, scenes, copying, another scene and 320 px passed. 100 answers: ${cost.awake} awake, ${ms(cost.hundred)} per picture (one answer ${ms(cost.one)}), a line ${ms(cost.middle)}, at most ${ms(cost.slowest)}`)
}

/** In the app: Undo, LFOs, pins and another scene in between. */
export async function checkScriptAnswersScene(page) {
  const app = page.locator('cascade-lab')
  await app.evaluate((el) => el.openInstrument('waterfallscript'))
  const repl = page.locator('studio-window#waterfallscript script-listener'), input = repl.getByLabel('WaterfallScript', { exact: true })
  // Run an actual simulator query with the mouse only, then compare it with
  // the public SDK without touching the command prompt or a shadow root.
  const run = repl.getByRole('button', { name: 'Run', exact: true })
  await repl.getByRole('button', { name: 'help()', exact: true }).click()
  await run.click()
  await repl.locator('command-log button.line').filter({ hasText: 'Simulator commands' }).last().click()
  await run.click()
  await repl.locator('command-log button.line').filter({ hasText: 'get_status().scene' }).last().click()
  await run.click()
  const status = await app.evaluate(host => host.waterfallScript.call('get_status'))
  assert.equal(await repl.locator('command-log .entry').last().locator('.line').innerText(), JSON.stringify(status.scene))
  // A layout can hold further script-answer controls. Wait for the outer
  // response, then check the requested editor or control inside it.
  const answer = repl.locator('command-log .entry').last().locator('script-answer').first()
  const say = async (text) => { await input.fill(text); await input.press('Enter'); await answer.locator('.answer').first().waitFor() }
  const scene = () => app.evaluate(async (el) => {
    await el.updateComplete
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const { flow, routes } = el.editable
    return { flow, routed: routes.flow ?? 0, index: el.lab.index, steps: el.edits.history.size }
  })
  for (const [title, tag] of [['Tour Editor', 'tour-editor'], ['ON AIR', 'on-air']]) {
    await say(`embed("${title}")`)
    await answer.getByRole('button', { name: 'Open ' + title }).waitFor()
    assert.equal(await repl.locator(tag).count(), 0)
  }
  // Inline apps use the same editors and event path as native windows.
  for (const [title, tag] of [['Mixer', 'sound-mixer'], ['K0LORS', 'color-console'], ['Event Viewer', 'event-viewer']]) {
    await say(`embed("${title}")`)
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
  assert.equal(await answer.locator('script-panel').evaluate(el => el.shadowRoot.querySelectorAll('button').length), 0)
  const before = await scene()
  await say('column(slider("flow"), button("Surge", () => flow(17)))')
  const panel = repl.locator('script-panel').last()
  await panel.getByRole('button', { name: 'Surge', exact: true }).click()
  const changed = await scene()
  assert.equal(changed.flow, 17)
  assert.equal(changed.steps, before.steps + 1)
  assert.equal(Number(await panel.getByRole('slider').inputValue()), 17)
  await app.evaluate(el => el.edits.undo())
  const start = await scene()
  assert.equal(start.flow, before.flow)
  assert.equal(Number(await panel.getByRole('slider').inputValue()), before.flow)
  await say('flow()')
  const slider = answer.getByRole('slider', { name: 'Flow rate', exact: true })
  await slider.press('End')
  const full = await scene()
  assert.ok(full.flow > start.flow)
  assert.equal(full.steps, start.steps + 1, 'one step of the history')
  await app.evaluate((el) => el.edits.undo())
  assert.equal((await scene()).flow, start.flow)
  await page.waitForFunction((flow) => {
    const { shadowRoot } = document.querySelector('cascade-lab')
    const log = shadowRoot.querySelector('studio-window#waterfallscript instrument-view').renderRoot.querySelector('script-listener').renderRoot.querySelector('command-log')
    return [...log.renderRoot.querySelectorAll('script-answer')].at(-1).feed.base.flow === flow
  }, start.flow)
  await answer.getByRole('button', { name: /^Map LFO/ }).click()
  await answer.getByRole('button', { name: /LFO A/ }).first().click()
  assert.equal((await scene()).routed & 1, 1 - (start.routed & 1), 'the LFO switch')
  await app.evaluate((el) => el.edits.undo())
  await answer.getByRole('button', { name: /^Pin/ }).click()
  await answer.getByRole('button', { name: /^Unpin/ }).click()
  // The first scene of a search opens, and the slider above is about it.
  await say('scenes("rain")')
  await answer.locator('.picture').first().click()
  await page.waitForFunction((index) => document.querySelector('cascade-lab').lab.index !== index, start.index)
  const { flow } = await scene()
  await say('flow()')
  assert.equal(await answer.locator('setting-row').evaluate((el) => el.settings.flow === undefined), false)
  assert.match(await answer.locator('p').textContent(), new RegExp(`^flow ${String(Number(flow.toPrecision(6))).replace('.', '\\.')} `))
  await app.evaluate((el, index) => { el.load(index); el.toggleStudio('waterfallscript') }, start.index)
  console.log('WaterfallScript answers in the app · Undo, LFOs, pins and another scene passed')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    await checkScriptAnswers(browser, process.argv.includes('--repl'))
  } finally {
    await browser.close()
  }
}
