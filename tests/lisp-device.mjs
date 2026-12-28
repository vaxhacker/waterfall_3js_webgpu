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
async function checkCompletion(page, lisp, input, events) {
  const list = lisp.getByRole('list', { name: 'Matches' })
  const matches = list.getByRole('button'), said = lisp.locator('match-list').getByRole('status')
  const press = async (key, value) => { await input.press(key); assert.equal(await input.inputValue(), value, key) }
  await events()
  await input.fill('(visc')
  await press('Tab', '(viscosity ')
  await input.fill('(storm')
  await press('Tab', '(storm')
  const count = await matches.count()
  assert.ok(count > 3)
  assert.equal(await said.textContent(), `${count} matches`)
  await press('Tab', '(storm ')
  assert.equal(await said.textContent(), `storm, yours, 1 of ${count}`)
  await press('Tab', '(storm-break ')
  await press('Shift+Tab', '(storm ')
  // The hint for the last match wraps onto more lines. Even after reading
  // back through the log, stepping to that match must bring it into view.
  const last = `(${await matches.last().locator('span').textContent()} `
  const wrap = async () => {
    await press('Shift+Tab', last)
    await page.evaluate(() => new Promise(requestAnimationFrame))
    const [area, menu, current] = await lisp.evaluate((el) => {
      const list = el.renderRoot.querySelector('command-prompt').renderRoot.querySelector('match-list')
      return [el.renderRoot.querySelector('.screen'), list.renderRoot.querySelector('ul'), list.renderRoot.querySelector('[aria-current]')].map((part) => part.getBoundingClientRect().toJSON())
    })
    for (const box of [area, menu]) assert.ok(current.top >= box.top && current.bottom <= box.bottom + 1, `the current match is in view: ${JSON.stringify([box, current])}`)
  }
  await wrap()
  await press('Tab', '(storm ')
  await lisp.evaluate(async (el) => {
    await new Promise(requestAnimationFrame)
    const screen = el.renderRoot.querySelector('.screen')
    screen.scrollTop = 0
    await new Promise(requestAnimationFrame)
  })
  await wrap()
  await press('Escape', '(storm')
  assert.equal(await matches.count(), 0)
  // Typing on narrows the list. Enter takes a match and does not run it.
  await input.press('Tab')
  await input.press('-')
  await input.press('l')
  assert.equal(await said.textContent(), '2 matches')
  await press('Tab', '(storm-latitude ')
  await press('Enter', '(storm-latitude ')
  assert.deepEqual([await matches.count(), await events()], [0, []])
  // Moving the caret leaves the old menu. Tab acts at the new word.
  await input.fill('(mist 30) (storm')
  await input.press('Tab')
  await input.press('Home')
  for (let i = 0; i < 4; i++) await input.press('ArrowRight')
  await input.press('Tab')
  assert.ok(await input.evaluate(el => el.selectionEnd < 10 && el.value.endsWith('(storm')))
  // In the middle of a line, by mouse, and marked as only close.
  await input.fill('(scene "lamp") (flow 2)')
  await input.evaluate((el) => el.setSelectionRange(12, 12))
  await press('Tab', '(scene "lamp") (flow 2)')
  await lisp.getByText('Nothing starts with “lamp”. Close:', { exact: true }).waitFor()
  await matches.filter({ hasText: 'High Water on Lamp Street' }).click()
  assert.equal(await input.inputValue(), '(scene "High Water on Lamp Street") (flow 2)')
  assert.deepEqual(await input.evaluate((el) => [el.getRootNode().activeElement === el, el.selectionStart]), [true, 33])
  // Where nothing fits, and at an empty prompt, Tab leaves it.
  for (const line of ['(flow ', '', ' ']) {
    await input.fill(line)
    await input.press('Tab')
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement !== el), `the keyboard gets out of “${line}”`)
    assert.equal(await matches.count(), 0)
  }

  await page.evaluate(() => {
    const { matchMedia } = window
    window.lispMedia = matchMedia
    window.matchMedia = (query) => query === '(pointer: coarse)' ? { matches: true } : matchMedia.call(window, query)
  })
  try {
    await input.fill('(')
    assert.equal(await matches.count(), 0)
    await input.pressSequentially('sto')
    assert.equal(await matches.count(), 8, 'a few by themselves')
    await press('Escape', '(sto')
    assert.equal(await matches.count(), 0, 'Escape keeps touch matches closed')
    await input.press('r')
    await matches.first().click()
    assert.equal(await input.inputValue(), '(storm ')
    assert.equal(await matches.count(), 0)
  } finally {
    await page.evaluate(() => { window.matchMedia = window.lispMedia })
    await input.fill('')
  }
}

export async function checkLisp(page) {
  await checkGlides(page)
  const key = 'waterfallsim.lisp.v1'
  await page.evaluate((key) => {
    window.lispBefore = localStorage.getItem(key)
    localStorage.setItem(key, JSON.stringify({ 'defun old': '(defun old () (rain 12))' }))
    const host = document.createElement('div')
    host.id = 'lisp-check'
    host.style.cssText = 'position:fixed;left:2px;top:2px;width:320px;height:560px;z-index:99'
    document.body.append(host)
    const events = []
    window.lispEvents = events
    window.lispLeaks = 0
    let scene = { ...window.model.defaults }
    window.lispOpened = {}
    window.lispOpen = () => {
      const element = document.createElement('lisp-listener')
      element.settings = scene
      element.readOpened = () => window.lispOpened
      host.replaceChildren(element)
    }
    for (const name of ['tune', 'glide-settings', 'stop-glides', 'visit-scene', 'open-app', 'close-app', 'history-move', 'dismiss']) host.addEventListener(name, ({ detail }) => {
      events.push([name, name === 'glide-settings' ? { ...detail, glides: [...detail.glides] } : detail])
      if (name === 'tune') host.firstElementChild.settings = scene = { ...scene, ...detail }
      if (name === 'visit-scene') window.lispOpened = {}
    })
    window.lispCount = () => window.lispLeaks++
    document.addEventListener('keydown', window.lispCount)
    window.lispOpen()
  }, key)
  const lisp = page.locator('#lisp-check lisp-listener')
  const input = lisp.getByLabel('Lisp', { exact: true })
  const log = lisp.getByRole('log')
  const events = () => page.evaluate(() => window.lispEvents.splice(0))
  const say = async (text) => { await input.fill(text); await input.press('Enter') }
  try {
    const picture = lisp.locator('ascii-picture pre')
    const text = () => picture.evaluate((el) => el.textContent)
    await picture.waitFor()
    assert.ok(await picture.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'the picture fits 320 px')
    const frames = new Set()
    for (let i = 0; i < 12; i++) { frames.add(await text()); await page.waitForTimeout(60) }
    assert.ok(frames.size > 1, 'the water runs')
    await page.waitForFunction(() => !document.querySelector('#lisp-check lisp-listener').shadowRoot.querySelector('ascii-picture').timer)
    const still = await text()
    await page.waitForTimeout(250)
    assert.equal(await text(), still, 'the water comes to rest')

    await say('(old)')
    assert.deepEqual(await events(), [['stop-glides', ['rain']], ['tune', { rain: 12 }]], 'a saved function')
    await say('(defun storm () (rain 90) (wind 3))')
    await say('storm')
    assert.deepEqual((await events()).at(-1), ['tune', { rain: 90, wind: 3 }])
    await say('(scene "lamp street") (flow 2) (flow 9 :over 3)')
    const [visit, ...edit] = await events()
    assert.equal(visit[0], 'visit-scene')
    assert.deepEqual(edit, [['glide-settings', { now: { flow: 2 }, glides: [['flow', { to: 9, seconds: 3 }]] }]], 'load, then one edit')

    await input.fill('(sky "Sunset")')
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), '(scene "lamp street") (flow 2) (flow 9 :over 3)')
    await input.press('Control+c')
    assert.deepEqual(await events(), [['stop-glides', null]])
    await input.pressSequentially('(mist 18)')
    await input.press('ArrowDown')
    assert.equal(await input.inputValue(), '(mist 18)', 'Ctrl+C also discarded the draft')
    await checkCompletion(page, lisp, input, events)

    // Several lines stay several lines, so a comment ends where it should.
    const block = "(dolist (p '((flow . 12) (mist . 40))) ; from a list\n  (funcall (car p) (cdr p)))"
    await input.fill('')
    const one = await input.evaluate((el) => el.clientHeight)
    await input.evaluate((el, text) => {
      el.focus()
      document.execCommand('insertText', false, text)
    }, block)
    assert.equal(await input.inputValue(), block)
    assert.ok(await input.evaluate((el) => el.clientHeight) > one * 1.8, 'the prompt grows')
    assert.ok(await input.evaluate((el) => el.scrollHeight <= el.clientHeight + 1), 'and shows all of it')
    await input.press('Enter')
    assert.deepEqual((await events()).at(-1), ['tune', { flow: 12, mist: 40 }])
    assert.ok(await lisp.locator('command-prompt').evaluate((el) => { const a = el.getBoundingClientRect(), b = el.parentElement.getBoundingClientRect(); return a.bottom <= b.bottom + 1 }), 'the prompt stays in view')

    await say('(find "<b>zzqq</b>")')
    await log.getByText('No settings match.').waitFor()
    assert.equal(await log.locator('.line b').count(), 0)
    // An answer can be selected and copied.
    await say("'(1 2 3 4 5 6 7 8)")
    const box = await log.locator('.entry').last().locator('.line').boundingBox()
    await page.mouse.move(box.x + 1, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + 90, box.y + box.height / 2, { steps: 4 })
    await page.mouse.up()
    assert.match(await page.evaluate(() => document.getSelection().toString()), /^\(1 2 3/)
    await page.mouse.click(box.x + 200, box.y + box.height / 2)
    await page.mouse.click(box.x + 200, box.y + box.height / 2)
    assert.ok(await input.evaluate((el) => el.getRootNode().activeElement === el), 'a plain click goes back to the prompt')

    // Another tab saves something. Both survive, and so do deletions.
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), 'defun other': '(defun other () 1)' })), key)
    await say('(defvar calm 4)')
    await say("(forget 'old)")
    assert.deepEqual(Object.keys(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)).sort(), ['defun other', 'defun storm', 'setq calm'])
    await events()
    await say('(bye)')
    assert.deepEqual(await events(), [['dismiss', null]])
    await page.evaluate(() => window.lispOpen())
    await log.getByText('(defvar calm 4)').waitFor()
    await say('(flow calm)')
    assert.deepEqual((await events()).at(-1), ['tune', { flow: 4 }], 'variables outlive the window')

    // Names of the scene go with it, but not those a line makes after loading one.
    const load = () => page.evaluate(() => { window.lispOpened = {} })
    await say('(setq brief 1)')
    await load()
    await say('brief')
    await log.getByText('brief belonged to the last scene. (defvar brief 1) keeps it.').waitFor()
    await say('(scene "lamp street") (setq brief 2)')
    await say('(list brief brief)')
    await log.getByText('(2 2)').waitFor()
    await load()
    await say('(list brief)')
    await log.getByText('(defvar brief 2) keeps it.').waitFor()
    await lisp.evaluate((el) => {
      el.readOpenApps = () => new Set(['events'])
      el.history = { back: () => 0, line: { at: 1 }, step: (id) => id === 1 ? { id, kind: 'edit', before: { flow: 1 }, after: { flow: 2 }, origin: {} } : undefined }
      return el.updateComplete
    })
    await events()
    await say('(flow 6) (open "history") (close "event viewer")')
    assert.deepEqual((await events()).slice(-3), [['tune', { flow: 6 }], ['open-app', 'history'], ['close-app', 'events']])
    await say('(undo)')
    assert.deepEqual(await events(), [['history-move', -1]])
    // Show the published title, but insert the permanent app ID for saved programs.
    await say('(open "ice")')
    await log.getByRole('button', { name: /^Icicle/ }).click()
    assert.equal(await input.inputValue(), '(open "icicle")')
    assert.deepEqual(await events(), [], 'choosing the suggestion waits for Enter')
    await input.press('Enter')
    assert.deepEqual(await events(), [['open-app', 'icicle']])
    assert.equal(await page.evaluate(() => window.lispLeaks), 0, 'keys stay in the prompt')
  } finally {
    await page.evaluate((key) => {
      document.removeEventListener('keydown', window.lispCount)
      document.querySelector('#lisp-check').remove()
      if (window.lispBefore === null) localStorage.removeItem(key)
      else localStorage.setItem(key, window.lispBefore)
    }, key)
  }
  console.log('WaterfallLISP · commands, gradual moves, several lines, copying, recall, two tabs and 320 px width passed')
}

/** In the app: names stay through a mix, a restart and all stops of a tour, and
 * go when something else is opened, also while the window is closed. */
export async function checkLispScene(page) {
  const app = page.locator('cascade-lab')
  await app.evaluate((el) => el.openInstrument('lisp'))
  const lisp = page.locator('studio-window#lisp lisp-listener')
  const input = lisp.getByLabel('Lisp', { exact: true })
  const say = async (text) => {
    await input.fill(text)
    await input.press('Enter')
    return lisp.locator('command-log .entry').last().locator('.line').last().textContent()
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
  await say(`(sky "${sky}") (flow ${flow} :over 0.2)`)
  await page.waitForFunction(() => !document.querySelector('cascade-lab').glides.lasting)
  // New IDs keep increasing across undone branches. The new step must
  // descend directly from the step where the command was entered.
  const { at } = await state()
  assert.notEqual(at, before.at)
  assert.equal(await app.evaluate((el, at) => el.edits.history.step(at).parent, at), before.at)
  assert.deepEqual(await state(), { sky, flow, at })
  await say('(undo)')
  assert.deepEqual(await state(), before)
  const scenes = await app.evaluate((el, start) => [2, 3, start].map((index) => { el.load(index); return el.agentHost.scene }), start)
  const stays = async (...step) => {
    await act(...step)
    assert.match(await say('(list brief)'), /\(5\)/, step.join(' '))
  }
  const goes = async (...step) => {
    await act(...step)
    assert.match(await say('(list brief)'), /belonged to the last scene/, step.join(' '))
    await say('(setq brief 5)')
  }
  await say('(setq brief 5)')
  for (const step of [['openMix'], ['fader', 1], ['fader', 0], ['finishMix', 'cancel'], ['openMix'], ['fader', 1], ['finishMix', 'apply'], ['restartRecipe']]) await stays(...step)
  await goes('load', start + 1)
  await goes('tour', scenes)
  for (const step of [['jumpToCue', 1], ['jumpToCue', 0]]) await stays(...step)
  await goes('stopTour')
  // Nobody tells a closed window.
  await act('toggleStudio', 'lisp')
  await act('load', start)
  await goes('openInstrument', 'lisp')
  await act('toggleStudio', 'lisp')
}

/** Its window at the smallest size and wider again: the text wraps to the
 * width, and the prompt stays in view while the size changes. */
export const checkLispWindow = (page) => checkWindowSize(page, { app: 'lisp', heading: 'WaterfallLISP', element: 'lisp-listener' }, async (pane, drag) => {
  const input = pane.getByLabel('Lisp', { exact: true })
  await input.fill('(help)')
  await input.press('Enter')
  const look = () => pane.locator('lisp-listener').evaluate((el) => {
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
