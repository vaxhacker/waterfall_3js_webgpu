import assert from 'node:assert/strict'
import { checkWindowSize } from './window-size-device.mjs'

/** Moves belong to the app, so they are checked without the window. */
async function checkGlides(page) {
  const result = await page.evaluate(async () => {
    let settings = { ...window.model.defaults, flow: 5 }
    let scene = {}
    let tour
    const values = []
    const glides = new window.model.SettingGlides({ addController() {} }, {
      settings: () => settings, hold() {}, goOn() {}, held: () => false,
      // Like the app: a tour plays on when a setting changes.
      owners: () => tour ? [tour] : [scene],
      tune: (patch) => { settings = { ...settings, ...patch }; values.push(settings.flow) },
    })
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const go = (to, seconds) => { values.length = 0; glides.start(new Map([['flow', { to, seconds }]])) }
    /** Whether a long move is over after something happens to it. */
    const ends = async (happen) => {
      settings = { ...settings, flow: 5 }
      go(20, 1)
      await wait(300)
      const moving = settings.flow > 5
      happen()
      const { flow } = settings
      await wait(200)
      return moving && settings.flow === flow
    }
    go(20, .3)
    await wait(700)
    const arrives = settings.flow === 20 && values.every((flow, i) => !i || flow >= values[i - 1])
    const byHand = await ends(() => { settings = { ...settings, flow: 1 } })
    const reload = await ends(() => { scene = {} })
    const byTour = await ends(() => { tour = {} })
    const nextScene = !(await ends(() => { scene = {} }))
    const afterTour = !(await ends(() => { tour = undefined; glides.stay() }))
    const stops = await ends(() => glides.stop())
    const others = !(await ends(() => glides.stop(['mist'])))
    glides.stop()
    settings = { ...settings, flow: 5 }
    tour = {}
    go(9, .2)
    await wait(500)
    const inTour = settings.flow === 9 && !!tour
    return { arrives, byHand, reload, byTour, nextScene, afterTour, stops, others, inTour }
  })
  for (const [feature, ok] of Object.entries(result)) assert.ok(ok, `Gradual moves · ${feature}`)
}

/** Tab, the list it opens, and the row for fingers. */
async function checkCompletion(page, repl, input, events) {
  const list = repl.getByRole('list', { name: 'Matches' })
  const matches = list.getByRole('button'), said = repl.locator('match-list').getByRole('status')
  const press = async (key, value) => { await input.press(key); assert.equal(await input.inputValue(), value, key) }
  await events()
  await input.fill('visc')
  await press('Tab', 'viscosity')
  await input.fill('storm')
  await press('Tab', 'storm')
  const count = await matches.count()
  assert.ok(count > 3)
  assert.equal(await said.textContent(), `${count} matches`)
  const current = async (key, index) => {
    await input.press(key)
    const name = await matches.nth(index).locator('span').textContent()
    assert.ok((await input.inputValue()).startsWith(name), name)
    assert.equal(await matches.nth(index).getAttribute('aria-current'), 'true')
    assert.ok((await said.textContent()).endsWith(`${index + 1} of ${count}`))
  }
  await current('Tab', 0)
  assert.equal(await said.textContent(), `storm, yours, 1 of ${count}`)
  await current('Tab', 1)
  await current('Shift+Tab', 0)
  // After scrolling back through the log, the next match must still be in view.
  const wrap = async () => {
    await current('Shift+Tab', count - 1)
    await page.evaluate(() => new Promise(requestAnimationFrame))
    const [area, menu, currentItem] = await repl.evaluate((el) => {
      const list = el.renderRoot.querySelector('command-prompt').renderRoot.querySelector('match-list')
      return [el.renderRoot.querySelector('.screen'), list.renderRoot.querySelector('ul'), list.renderRoot.querySelector('[aria-current]')].map((part) => part.getBoundingClientRect().toJSON())
    })
    for (const box of [area, menu]) assert.ok(currentItem.top >= box.top && currentItem.bottom <= box.bottom + 1, `the current match is in view: ${JSON.stringify([box, currentItem])}`)
  }
  await wrap()
  await current('Tab', 0)
  await repl.evaluate(async (el) => {
    await new Promise(requestAnimationFrame)
    el.renderRoot.querySelector('.screen').scrollTop = 0
    await new Promise(requestAnimationFrame)
  })
  await wrap()
  await press('Escape', 'storm')
  assert.equal(await matches.count(), 0)
  // Typing on narrows the list. Enter accepts a match without executing it.
  await input.press('Tab')
  await input.press('L')
  assert.equal(await said.textContent(), '2 matches')
  await input.press('Tab')
  const chosen = await input.inputValue()
  assert.match(chosen, /^stormL(atitude|ongitude)/)
  await press('Enter', chosen)
  assert.deepEqual([await matches.count(), await events()], [0, []])
  // Moving the caret invalidates the old menu. Preserve an existing call suffix.
  await input.fill('visc(3); storm')
  await input.press('Tab')
  await input.evaluate(el => el.setSelectionRange(4, 4))
  await press('Tab', 'viscosity(3); storm')
  // In the middle of a line, by mouse, and marked as only close.
  await input.fill('scene("lamp"); flow(2)')
  await input.evaluate((el) => el.setSelectionRange(11, 11))
  await press('Tab', 'scene("lamp"); flow(2)')
  await repl.getByText('Nothing starts with “lamp”. Close:', { exact: true }).waitFor()
  await matches.filter({ hasText: 'High Water on Lamp Street' }).click()
  assert.equal(await input.inputValue(), 'scene("High Water on Lamp Street"); flow(2)')
  assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el && el.selectionStart < el.value.indexOf(';')))
  // Where nothing fits, and at an empty prompt, Tab leaves it.
  for (const line of ['zzzzqqqq', '', ' ']) {
    await input.fill(line)
    await input.press('Tab')
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement !== el), `the keyboard gets out of “${line}”`)
    assert.equal(await matches.count(), 0)
  }

  await page.evaluate(() => {
    const { matchMedia } = window
    window.scriptMedia = matchMedia
    window.matchMedia = (query) => query === '(pointer: coarse)' ? { matches: true } : matchMedia.call(window, query)
  })
  try {
    await input.fill('')
    assert.equal(await matches.count(), 0)
    await input.pressSequentially('sto')
    assert.equal(await matches.count(), 8, 'a few by themselves')
    await press('Escape', 'sto')
    assert.equal(await matches.count(), 0, 'Escape keeps touch matches closed')
    await input.press('r')
    const first = await matches.first().locator('span').textContent()
    await matches.first().click()
    assert.ok((await input.inputValue()).startsWith(first))
    assert.equal(await matches.count(), 0)
  } finally {
    await page.evaluate(() => { window.matchMedia = window.scriptMedia })
    await input.fill('')
  }
}

export async function checkScript(page) {
  await checkGlides(page)
  const key = 'waterfallsim.lisp.v1'
  await page.evaluate((key) => {
    window.scriptBefore = localStorage.getItem(key)
    localStorage.setItem(key, JSON.stringify({ 'defun old': '(defun old () (rain 12))' }))
    const host = document.createElement('div')
    host.id = 'script-check'
    host.style.cssText = 'position:fixed;left:2px;top:2px;width:320px;height:560px;z-index:99'
    document.body.append(host)
    const events = []
    window.scriptEvents = events
    window.scriptLeaks = 0
    let scene = { ...window.model.defaults }
    window.scriptOpened = {}
    const session = {}
    window.scriptOpen = () => {
      const element = document.createElement('script-listener')
      element.session = session
      element.settings = scene
      element.readOpened = () => window.scriptOpened
      host.replaceChildren(element)
    }
    for (const name of ['tune', 'glide-settings', 'stop-glides', 'visit-scene', 'open-app', 'close-app', 'history-move', 'dismiss']) host.addEventListener(name, ({ detail }) => {
      events.push([name, name === 'glide-settings' ? { ...detail, glides: [...detail.glides] } : detail])
      if (name === 'tune') host.firstElementChild.settings = scene = { ...scene, ...detail }
      if (name === 'visit-scene') window.scriptOpened = {}
    })
    window.scriptCount = () => window.scriptLeaks++
    document.addEventListener('keydown', window.scriptCount)
    window.scriptOpen()
  }, key)
  const repl = page.locator('#script-check script-listener')
  const input = repl.getByLabel('WaterfallScript', { exact: true })
  const log = repl.getByRole('log')
  const events = () => page.evaluate(() => window.scriptEvents.splice(0))
  const say = async (text) => { await input.fill(text); await input.press('Enter') }
  try {
    const picture = repl.locator('ascii-picture pre')
    const text = () => picture.evaluate((el) => el.textContent)
    await picture.waitFor()
    assert.ok(await picture.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'the picture fits 320 px')
    const frames = new Set()
    for (let i = 0; i < 12; i++) { frames.add(await text()); await page.waitForTimeout(60) }
    assert.ok(frames.size > 1, 'the water runs')
    await page.waitForFunction(() => !document.querySelector('#script-check script-listener').shadowRoot.querySelector('ascii-picture').timer)
    const still = await text()
    await page.waitForTimeout(250)
    assert.equal(await text(), still, 'the water comes to rest')

    // Old user programs remain on disk, inert. Definitions belong to the page.
    assert.deepEqual(await events(), [])
    const last = log.locator('.entry').last()
    const result = () => last.locator('.line').last().textContent()
    const fails = async source => {
      await say(source)
      await last.locator('.wrong').first().waitFor()
      assert.equal(await input.inputValue(), source)
      assert.deepEqual(await events(), [], source)
    }
    await fails('old()')
    await say('function storm() { rain(90); wind(3) }')
    await say('storm()')
    assert.deepEqual((await events()).at(-1), ['tune', { rain: 90, wind: 3 }])
    const move = 'scene("lamp street"); flow(2); flow(9, 3)'
    await say(move)
    const [visit, ...edit] = await events()
    assert.equal(visit[0], 'visit-scene')
    assert.deepEqual(edit, [['glide-settings', { now: { flow: 2 }, glides: [['flow', { to: 9, seconds: 3 }]] }]], 'load, then one edit')

    await input.fill('sky("Sunset")')
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), move)
    await input.press('ArrowDown')
    assert.equal(await input.inputValue(), 'sky("Sunset")', 'recall restores the unfinished line')
    await input.press('ArrowUp')
    await input.press('Control+c')
    assert.deepEqual(await events(), [['stop-glides', null]])
    await input.pressSequentially('mist(18)')
    await input.press('ArrowDown')
    assert.equal(await input.inputValue(), 'mist(18)', 'Ctrl+C also discarded the draft')
    await checkCompletion(page, repl, input, events)

    // Several lines stay several lines, so a comment ends where it should.
    const block = 'const baseFlow: number = 12 // ) is a comment\nflow(baseFlow); mist(40)'
    await input.fill('')
    const one = await input.evaluate((el) => el.clientHeight)
    await input.evaluate((el, text) => {
      el.focus()
      document.execCommand('insertText', false, text)
    }, block)
    assert.equal(await input.inputValue(), block)
    assert.ok(await input.evaluate((el) => el.clientHeight) > one * 1.8, 'the prompt grows')
    assert.ok(await input.evaluate((el) => el.scrollHeight <= el.clientHeight + 1), 'and shows all of it')
    assert.deepEqual(await events(), [], 'pasting does not run a program')
    await input.press('Enter')
    assert.deepEqual((await events()).at(-1), ['tune', { flow: 12, mist: 40 }])
    assert.ok(await repl.locator('command-prompt').evaluate((el) => { const a = el.getBoundingClientRect(), b = el.parentElement.getBoundingClientRect(); return a.bottom <= b.bottom + 1 }), 'the prompt stays in view')

    // Every failure rolls back settings, variables and captured state. The REPL stays usable.
    await say('function count(n: number) { return () => { n += 1; return n } }')
    await say('const advance = count(4)')
    await say('advance()')
    assert.equal(await result(), '5')
    await fails('flow(17); advance();\nconst bad: number = "six"')
    await fails('flow(17); advance(); missingName()')
    await fails('flow(17); advance(); while (true) {}')
    await say('_ + advance()')
    assert.equal(await result(), '11')
    await say('2 + 2')
    assert.equal(await result(), '4')
    await say('find("<b>zzqq</b>")')
    await log.getByText('No settings match.').waitFor()
    await say('"<b>zzqq</b>"')
    assert.match(await result(), /<b>zzqq<\/b>/)
    assert.equal(await log.locator('.line b').count(), 0)

    // An answer can be selected and copied.
    await say('12345678901234')
    const box = await last.locator('.line').boundingBox()
    await page.mouse.move(box.x + 1, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + 90, box.y + box.height / 2, { steps: 4 })
    await page.mouse.up()
    assert.match(await page.evaluate(() => document.getSelection().toString()), /^123456/)
    await page.mouse.click(box.x + 200, box.y + box.height / 2)
    await page.mouse.click(box.x + 200, box.y + box.height / 2)
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el), 'a plain click goes back to the prompt')

    const other = JSON.stringify({ 'defun other': '(defun other () 1)' })
    await page.evaluate(([key, source]) => localStorage.setItem(key, source), [key, other])
    await say('const calm: number = 4')
    await say('bye()')
    assert.deepEqual(await events(), [['dismiss', null]])
    const draft = 'flow(calm)\n// still editing'
    await input.fill(draft)
    // An app preview must neither execute nor expose an existing draft or log.
    await page.evaluate(() => { window.scriptOpen(); document.querySelector('#script-check script-listener').preview = true })
    assert.equal(await input.inputValue(), '')
    assert.ok(await input.evaluate(el => el.readOnly))
    assert.equal(await log.locator('.entry').count(), 0)
    await page.evaluate(() => window.scriptOpen())
    await log.locator('.input').filter({ hasText: 'const calm: number = 4' }).waitFor()
    assert.equal(await input.inputValue(), draft)
    assert.deepEqual(await events(), [], 'reopening does not execute the draft')
    await input.press('Enter')
    assert.deepEqual((await events()).at(-1), ['tune', { flow: 4 }], 'variables outlive the window')
    assert.equal(await page.evaluate(key => localStorage.getItem(key), key), other, 'old definitions remain untouched')

    await say('column(slider("flow"), button("Surge", () => flow(17)))')
    await repl.locator('script-panel').getByRole('button', { name: 'Surge' }).waitFor()
    await page.evaluate(() => { window.scriptOpened = {}; window.scriptOpen() })
    await say('advance()')
    assert.equal(await result(), '7', 'a page definition survives a scene visit')
    assert.equal(await repl.locator('script-panel').count(), 0, 'the stale panel does not survive')
    await repl.evaluate((el) => {
      el.readOpenApps = () => new Set(['events'])
      el.history = { back: () => 0, line: { at: 1 }, step: (id) => id === 1 ? { id, kind: 'edit', before: { flow: 1 }, after: { flow: 2 }, origin: {} } : undefined }
      return el.updateComplete
    })
    await events()
    await say('flow(6); open("history"); close("event viewer")')
    assert.deepEqual((await events()).slice(-3), [['tune', { flow: 6 }], ['open-app', 'history'], ['close-app', 'events']])
    await say('undo()')
    assert.deepEqual(await events(), [['history-move', -1]])
    // Suggestions show the published title and fill in the permanent app ID.
    await say('open("ice")')
    await log.getByRole('button', { name: /^Icicle/ }).click()
    assert.equal(await input.inputValue(), 'open("icicle")')
    assert.deepEqual(await events(), [], 'choosing the suggestion waits for Enter')
    await input.press('Enter')
    assert.deepEqual(await events(), [['open-app', 'icicle']])
    assert.equal(await page.evaluate(() => window.scriptLeaks), 0, 'keys stay in the prompt')
  } finally {
    await page.evaluate((key) => {
      document.removeEventListener('keydown', window.scriptCount)
      document.querySelector('#script-check').remove()
      if (window.scriptBefore === null) localStorage.removeItem(key)
      else localStorage.setItem(key, window.scriptBefore)
    }, key)
  }
  console.log('WaterfallScript · typed commands, rollback, glides, copying, recall, two tabs and 320 px width passed')
}

/** Session names survive a mix, restart, tour or closed window. */
export async function checkScriptScene(page) {
  const app = page.locator('cascade-lab')
  await app.evaluate((el) => el.openInstrument('waterfallscript'))
  const repl = page.locator('studio-window#waterfallscript script-listener')
  const input = repl.getByLabel('WaterfallScript', { exact: true })
  const say = async (text) => {
    await input.fill(text)
    await input.press('Enter')
    return repl.locator('command-log .entry').last().locator('.line').last().textContent()
  }
  const act = (change, detail) => app.evaluate(async (el, [change, detail]) => {
    const { lab } = el
    ;({
      fader: () => { lab.crossfader.seek(detail); el.syncMix() },
      tour: () => el.openTour({ name: 'Two stops', loop: true, cues: [0, 1].map((stop) => ({ scene: detail[stop], hold: 60, mode: 'Fade', out: .5, in: .5 })) }),
    }[change] ?? (() => el[change](detail)))()
    await el.updateComplete
  }, [change, detail])
  const start = await app.evaluate((el) => el.lab.index)
  // The immediate sky change and gradual move belong to one Undo.
  const state = () => app.evaluate(el => ({ sky: el.editable.sky, flow: el.editable.flow, at: el.edits.history.line.at }))
  const before = await state()
  const sky = before.sky === 'Nebula' ? 'Sunset' : 'Nebula', flow = before.flow === 18 ? 10 : 18
  await say(`sky("${sky}"); flow(${flow}, 0.2)`)
  await page.waitForFunction(() => !document.querySelector('cascade-lab').glides.lasting)
  // New IDs keep increasing across undone branches. The new step must
  // descend directly from the step where the command was entered.
  const { at } = await state()
  assert.notEqual(at, before.at)
  assert.equal(await app.evaluate((el, at) => el.edits.history.step(at).parent, at), before.at)
  assert.deepEqual(await state(), { sky, flow, at })
  await say('undo()')
  assert.deepEqual(await state(), before)
  const scenes = await app.evaluate((el, start) => [2, 3, start].map((index) => { el.load(index); return el.agentHost.scene }), start)
  const stays = async (...step) => {
    await act(...step)
    assert.equal(await say('brief'), '5', step.join(' '))
  }
  await say('const brief: number = 5; brief')
  for (const step of [['openMix'], ['fader', 1], ['fader', 0], ['finishMix', 'cancel'], ['openMix'], ['fader', 1], ['finishMix', 'apply'], ['restartRecipe']]) await stays(...step)
  await stays('load', start + 1)
  await stays('tour', scenes)
  for (const step of [['jumpToCue', 1], ['jumpToCue', 0]]) await stays(...step)
  await stays('stopTour')
  // Nobody tells a closed window.
  await act('toggleStudio', 'waterfallscript')
  await act('load', start)
  await stays('openInstrument', 'waterfallscript')
  await act('toggleStudio', 'waterfallscript')
}

/** Its window at the smallest size and wider again: the text wraps to the
 * width, and the prompt stays in view while the size changes. */
export const checkScriptWindow = (page) => checkWindowSize(page, { app: 'waterfallscript', heading: 'WaterfallScript', element: 'script-listener' }, async (pane, drag) => {
  const input = pane.getByRole('textbox', { name: 'WaterfallScript', exact: true })
  await input.fill('help()')
  await input.press('Enter')
  const look = () => pane.locator('script-listener').evaluate((el) => {
    const [screen, prompt, grip, log] = ['.screen', 'command-prompt', 'size-grip', 'command-log'].map((part) => el.renderRoot.querySelector(part))
    const [area, line, corner] = [screen, prompt, grip].map((part) => part.getBoundingClientRect())
    return { typing: line.top >= area.top && line.bottom <= area.bottom, wraps: screen.scrollWidth <= screen.clientWidth, clear: area.bottom <= corner.top, height: log.offsetHeight }
  })
  const small = await look()
  assert.deepEqual({ ...small, height: 0 }, { typing: true, wraps: true, clear: true, height: 0 }, 'the prompt, the text and the corner at the smallest size')
  await drag(400, 100)
  const wide = await look()
  assert.ok(wide.typing && wide.wraps && wide.height < small.height, 'wider lines need fewer rows')
  await drag(-3000, -3000)
  assert.deepEqual(await look(), small, 'the prompt stays in view as the window shrinks')
  // Someone reading further up is left alone.
  await pane.locator('.screen').evaluate((el) => new Promise((done) => { el.addEventListener('scroll', done, { once: true }); el.scrollTop = 0 }))
  await drag(60, 0)
  assert.equal(await pane.locator('.screen').evaluate((el) => el.scrollTop), 0)
  await drag(-3000, -3000)
})
