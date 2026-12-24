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
      settings: () => settings, owners: () => [scene, tour],
      // Like the app: an edit ends a tour.
      tune: (patch) => { settings = { ...settings, ...patch }; tour = undefined; values.push(settings.flow) },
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
    const stops = await ends(() => glides.stop())
    const others = !(await ends(() => glides.stop(['mist'])))
    glides.stop()
    settings = { ...settings, flow: 5 }
    tour = {}
    go(9, .2)
    await wait(500)
    const outOfTour = settings.flow === 9
    return { arrives, byHand, reload, byTour, stops, others, outOfTour }
  })
  for (const [feature, ok] of Object.entries(result)) assert.ok(ok, `Gradual moves · ${feature}`)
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
    window.lispOpen = () => {
      const element = document.createElement('lisp-listener')
      element.settings = scene
      host.replaceChildren(element)
    }
    for (const name of ['tune', 'glide-settings', 'stop-glides', 'visit-scene', 'dismiss']) host.addEventListener(name, ({ detail }) => {
      events.push([name, detail instanceof Map ? [...detail] : detail])
      if (name === 'tune') host.firstElementChild.settings = scene = { ...scene, ...detail }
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
    assert.deepEqual((await events()).map(([name]) => name), ['visit-scene', 'stop-glides', 'tune', 'glide-settings'], 'load, set, then move')

    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), '(scene "lamp street") (flow 2) (flow 9 :over 3)')
    await input.press('Control+c')
    assert.deepEqual(await events(), [['stop-glides', null]])
    await input.fill('(visc')
    await input.press('Tab')
    assert.equal(await input.inputValue(), '(viscosity ')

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
    await say('(setq calm 4)')
    await say("(forget 'old)")
    assert.deepEqual(Object.keys(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)).sort(), ['defun other', 'defun storm', 'setq calm'])
    await events()
    await say('(bye)')
    assert.deepEqual(await events(), [['dismiss', null]])
    await page.evaluate(() => window.lispOpen())
    await log.getByText('(setq calm 4)').waitFor()
    await say('(flow calm)')
    assert.deepEqual((await events()).at(-1), ['tune', { flow: 4 }], 'variables outlive the window')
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
