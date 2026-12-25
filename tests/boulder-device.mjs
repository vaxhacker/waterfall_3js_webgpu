import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// Boulder's window with a real pointer, finger and keyboard, without WebGPU.
// The first frames are really drawn. After that only the rules matter, and a
// machine without a graphics card would need a second for each frame.
const { outputFiles } = await build({
  stdin: {
    contents: `
      import './src/ui/boulder-studio'
      import { BoulderPainter } from './src/ui/boulder-painter'
      import { preset, presets } from './src/sim/settings'
      import { formationKeys } from './src/ui/boulder-settings'
      import { settingLabel } from './src/ui/catalog'
      import { revealSetting } from './src/ui/reveal'
      import { readRocks } from './src/sim/placed-rocks'
      const { draw } = BoulderPainter.prototype
      window.frames = 0
      BoulderPainter.prototype.draw = function (...a) { if (window.frames++ < 3) draw.apply(this, a) }
      const scene = presets.findIndex(p => p.name === 'Milkweed at Noon')
      const studio = document.createElement('boulder-studio')
      window.studio = studio
      window.sent = []
      window.routed = []
      window.start = (rocks = '', patch = {}) => { studio.settings = { ...preset(scene), rocks, ...patch }; window.sent = []; return studio.updateComplete }
      studio.addEventListener('tune', e => {
        window.sent.push(e.detail)
        studio.settings = { ...studio.settings, ...e.detail }
      })
      studio.addEventListener('map-lfo', e => window.routed.push(e.detail))
      window.names = formationKeys.map(settingLabel)
      window.reveal = (field) => revealSetting(studio, field)
      studio.pins = []
      window.prepared = 0
      studio.addEventListener('prepare-rocks', () => window.prepared++)
      window.pile = () => readRocks(studio.settings.rocks)
      window.falls = () => studio.shadowRoot.querySelector('boulder-falls')
      window.start()
      studio.running = true
      document.body.append(Object.assign(document.createElement('main'), { style: 'position:fixed;left:0;top:44px;width:' + Math.min(640, innerWidth - 12) + 'px;max-height:' + (innerHeight - 56) + 'px;overflow:auto;scrollbar-width:none' }))
      document.querySelector('main').append(studio)
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  plugins: [litStyles],
  bundle: true, target: 'es2022', write: false, format: 'iife',
})
async function open(browser, { width, height, phone = false, calm = false }) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: calm ? 'reduce' : 'no-preference' })
  const page = await context.newPage(), errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;background:#123"></body>')
  await page.addScriptTag({ content: outputFiles[0].text })
  await page.locator('stone-chips canvas').first().waitFor({ state: 'attached' })
  const cdp = await context.newCDPSession(page), wait = (ms) => page.waitForTimeout(ms)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
  const place = (i) => page.evaluate((i) => {
    const falls = window.falls(), { left, top } = falls.getBoundingClientRect(), p = falls.bench.aim(i)
    return [left + p.x, top + p.y]
  }, i)
  const shelf = async (i) => {
    const b = await page.locator('boulder-shelf button').nth(i).boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  const down = async ([x, y]) => {
    if (phone) return touch('touchStart', x, y)
    await page.mouse.move(x, y)
    await page.mouse.down()
  }
  /** To a point, or to a place by its number. Where that is depends on the
   * boulder in the hand, so it has to be picked up first. A finger holds it above itself. */
  const move = async ([x0, y0], to) => {
    if (typeof to === 'number') {
      await (phone ? touch('touchMove', x0, y0 - 24) : page.mouse.move(x0, y0 - 24))
      const [x, y] = await place(to)
      return move([x0, y0 - 24], [x, y + (phone ? 12 : 0)])
    }
    const [x1, y1] = to
    for (let i = 1; i <= 12; i++) {
      const x = x0 + (x1 - x0) * i / 12, y = y0 + (y1 - y0) * i / 12
      await (phone ? touch('touchMove', x, y) : page.mouse.move(x, y))
      await wait(12)
    }
    await wait(200)
    return to
  }
  const up = () => phone ? touch('touchEnd') : page.mouse.up()
  const tap = async (at) => {
    await down(at)
    await wait(30)
    await up()
    await wait(350)
  }
  const drag = async (a, b) => {
    await down(a)
    await move(a, b)
    await up()
    await wait(450)
  }
  /** Every place as 'Slate Round 0', or a dot. */
  const at = () => page.evaluate(() => window.pile().map((b) => b ? `${b.material} ${b.shape} ${b.turn}` : '·'))
  const shapes = async () => (await at()).map((v) => v.split(' ').at(-2) ?? '·')
  const said = async () => (await page.locator('say-line output').innerText()).trim()
  const act = async (id) => {
    await page.locator(`[data-act=${id}]`).click()
    await wait(500)
  }
  return { page, context, errors, wait, touch, place, shelf, down, move, up, tap, drag, at, shapes, said, act, phone }
}
const start = '2BACAAAAAFAAADA', four = ['Round', 'Dome', '·', '·', 'Tooth', '·', 'Block', '·']

async function hands(t) {
  const { page, wait, place, shelf, down, move, up, tap, drag, at, shapes, said, act } = t
  await wait(600)
  assert.deepEqual(await page.evaluate(() => window.sent), [], 'opening changes nothing')
  assert.equal(await said(), 'Drag a boulder into the falls.')
  assert.equal(await page.locator('.seat').count(), 0)

  // The first boulder is prepared for once the window has drawn itself, and again for another scene.
  const prepared = () => page.evaluate(() => window.prepared)
  await page.waitForFunction(() => window.prepared)
  assert.equal(await prepared(), 1)
  await page.evaluate(() => window.start('', { riverEnabled: true }))
  assert.equal(await prepared(), 1, 'not for a scene that takes no boulders')
  await page.evaluate(() => window.start())
  assert.equal(await prepared(), 2)
  await page.evaluate(() => window.start('', { lip: 1 }))
  assert.equal(await prepared(), 2, 'not for every change')
  await page.evaluate(() => { window.studio.sceneName = 'Another'; return window.studio.updateComplete })
  assert.equal(await prepared(), 3)

  // The first boulder turns Rock spray on, and taking it out again on the way puts it back.
  await page.evaluate(() => window.start('', { rockSpray: 0 }))
  const ledge = await shelf(0), front = await place(0), spray = () => page.evaluate(() => window.studio.settings.rockSpray)
  await down(ledge)
  await move(ledge, front)
  assert.equal(await spray(), 1)
  assert.deepEqual((await shapes())[0], 'Round', 'the scene follows the hand')
  await move(front, ledge)
  assert.equal(await spray(), 0)
  await up()
  await wait(500)
  const both = () => page.evaluate(() => [window.studio.settings.rocks, window.studio.settings.rockSpray])
  assert.deepEqual(await both(), ['', 0])
  // So does the last boulder to leave, also after the window was closed, but not once someone moved the setting.
  const set = (rockSpray) => page.evaluate((rockSpray) => { window.studio.settings = { ...window.studio.settings, rockSpray }; return window.studio.updateComplete }, rockSpray)
  for (const id of ['back', 'clear']) {
    await tap(ledge)
    await tap(ledge)
    assert.equal(await spray(), 1)
    await act('back')
    assert.equal(await spray(), 1, 'one boulder is still there')
    if (id === 'back') await tap(front)
    await act(id)
    assert.deepEqual(await both(), ['', 0], id)
  }
  await act('undo')
  assert.equal(await spray(), 1)
  await set(.5)
  await set(1)
  await act('clear')
  assert.deepEqual(await both(), ['', 1])

  await page.evaluate((s) => window.start(s), start)
  await wait(300)
  assert.deepEqual(await shapes(), four)
  assert.match(await said(), /^Four boulders\s*Material applies to all$/)
  await drag(await place(0), 1)
  assert.deepEqual(await shapes(), ['Dome', 'Round', '·', '·', 'Tooth', '·', 'Block', '·'], 'neighbors trade')
  await drag(await place(1), 0)
  assert.deepEqual(await shapes(), four)
  {
    const a = await place(0)
    await down(a)
    await move(await move(a, 1), a)
    await up()
    await wait(300)
    assert.deepEqual(await shapes(), four, 'going back undoes it before letting go')
  }
  await drag(await shelf(3), 2)
  assert.deepEqual(await shapes(), ['Round', 'Dome', 'Wedge', '·', 'Tooth', '·', 'Block', '·'])
  assert.equal(await said(), 'Wedge, slate')
  {
    const a = await place(2), s = await shelf(2)
    await down(a)
    await move(a, s)
    assert.equal(await said(), 'Let go to put it back')
    await up()
    await wait(700)
    assert.deepEqual(await shapes(), four, 'dropped on the ledge it goes back, and nothing else has moved')
    assert.match(await said(), /^Four boulders\s*Material applies to all$/)
  }
  {
    const a = await place(6), s = await shelf(1)
    await down(a)
    await move(await move(a, 1), s)
    await up()
    await wait(600)
    assert.deepEqual(await shapes(), ['Round', 'Dome', '·', '·', 'Tooth', '·', '·', '·'], 'what it pushed aside on the way out is back too')
  }
  for (const i of [0, 1, 2, 3, 4]) await tap(await shelf(i))
  assert.deepEqual(await shapes(), ['Round', 'Dome', 'Block', 'Tooth', 'Tooth', 'Dome', 'Round', 'Wedge'], 'taps fill the next best place')
  await tap(await shelf(1))
  assert.equal(await said(), 'No free place left')
  assert.equal(await page.locator('.seat').count(), 8)
  // Preview a replacement, then leave the window. No choice is lost.
  const before = await at(), grab = await shelf(2)
  await down(grab)
  const over = await move(grab, 3)
  assert.equal(await said(), 'Replace Tooth on release')
  await move(over, [over[0], 25])
  assert.equal(await said(), 'Release to cancel')
  await up()
  await wait(400)
  assert.deepEqual(await at(), before)
  await drag(await shelf(2), 3)
  assert.deepEqual(await shapes(), ['Round', 'Dome', 'Block', 'Block', 'Tooth', 'Dome', 'Round', 'Wedge'], 'on a full pile a new one takes the place')

  await page.locator('[data-stone=Jade]').click()
  await wait(300)
  assert.equal((await at())[3], 'Jade Block 0')
  assert.equal((await at())[0], 'Slate Round 0')
  assert.equal(await said(), 'Block, jade')
  const lit = () => page.evaluate(() => {
    const row = window.studio.shadowRoot.querySelector('stone-chips'), r = row.getBoundingClientRect(), chip = row.shadowRoot.querySelector('[aria-checked=true]'), b = chip.getBoundingClientRect()
    return [chip.title, b.left >= r.left - 1 && b.right <= r.right + 1]
  })
  await tap(await place(0))
  await wait(600)
  assert.deepEqual(await lit(), ['Slate', true], 'the stone of the chosen one is in sight')
  assert.equal((await at())[0], 'Slate Round 0', 'one tap chooses')
  await tap(await place(0))
  assert.equal((await at())[0], 'Slate Round 1', 'the next one turns')
  await act('turn')
  assert.equal((await at())[0], 'Slate Round 2')
  await act('back')
  assert.equal((await at())[0], '·')
  assert.match(await said(), /^Seven boulders\s*Material applies to all$/)
  await page.locator('[data-stone=Obsidian]').click()
  await wait(400)
  assert.ok((await at()).every((v) => v === '·' || v.startsWith('Obsidian')), 'with none chosen a stone goes on all')
  const text = await page.evaluate(() => window.studio.settings.rocks)

  // Another scene in the middle of a drag: the hand lets go, and the scene keeps its own pile.
  const a = await place(1)
  await down(a)
  await move(a, 4)
  await page.evaluate(() => window.start('2EA'))
  await wait(100)
  await up()
  await wait(300)
  assert.deepEqual(await shapes(), ['Wedge', '·', '·', '·', '·', '·', '·', '·'])
  assert.deepEqual(await page.evaluate(() => window.sent), [])
  {
    // The same when the scene loses its falls.
    await page.evaluate((s) => window.start(s), text)
    await wait(300)
    const from = await place(1)
    await down(from)
    const to = await move(from, 4)
    const held = await page.evaluate(() => window.studio.settings.rocks)
    assert.notEqual(held, text)
    await page.evaluate(() => { window.studio.settings = { ...window.studio.settings, riverEnabled: true } })
    await wait(200)
    assert.equal(await page.evaluate(() => window.falls().bench.holding), false)
    await move(to, from)
    await up()
    await wait(200)
    assert.equal(await page.evaluate(() => window.studio.settings.rocks), held)
  }

  // Rock spray, turned on by a drag that another scene ended, is not turned off there.
  await page.evaluate(() => window.start('', { rockSpray: 0 }))
  await wait(200)
  const grip = await shelf(0), seat = await place(0)
  await down(grip)
  await move(grip, seat)
  await page.evaluate(() => window.start('2EA', { rockSpray: .5 }))
  await wait(200)
  await up()
  await tap(await place(0))
  await act('back')
  assert.deepEqual(await page.evaluate(() => [window.studio.settings.rocks, window.studio.settings.rockSpray]), ['', .5])
  await page.evaluate((s) => window.start(s), text)
  await wait(300)
  return text
}

/** Under the boulders are the same sliders as in World › Rock formations. */
async function cliffs(t) {
  const { page } = t, names = await page.evaluate(() => window.names)
  const summary = page.locator('boulder-studio summary')
  assert.equal(await page.getByRole('slider').count(), 0, 'the cliffs start folded')
  await summary.click()
  await page.locator('rock-formation-controls').waitFor({ state: 'visible' })
  assert.deepEqual(await page.locator('rock-formation-controls flow-slider').evaluateAll((all) => all.map((el) => el.label)), names)
  const slider = page.getByRole('slider', { name: names[1], exact: true })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  const height = await page.evaluate(() => window.studio.settings.rockHeight)
  assert.equal(await slider.getAttribute('aria-valuetext'), `${height.toFixed(2)}×`)
  await page.getByRole('button', { name: `Edit value · ${names[1]}` }).click()
  await page.getByLabel(`Exact value · ${names[1]}`).fill('1.6')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => window.studio.settings.rockHeight), 1.6)
  await page.getByRole('button', { name: `Map LFO · ${names[5]}` }).click()
  await page.getByRole('button', { name: `LFO B · ${names[5]}` }).click()
  assert.deepEqual(await page.evaluate(() => window.routed.splice(0)), [{ key: 'efflorescence', bit: 2 }])
  await page.getByRole('button', { name: `Pin ${names[5]}` }).waitFor()
  const wide = await page.evaluate(() => {
    const box = window.studio.getBoundingClientRect()
    return [...window.studio.shadowRoot.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > box.right + 1 && !el.closest('boulder-shelf, stone-chips')).map((el) => el.localName)
  })
  assert.deepEqual(wide, [], 'nothing hangs over the edge')
  await summary.click()
  await page.locator('rock-formation-controls').waitFor({ state: 'hidden' })
  await page.evaluate(() => { document.querySelector('main').scrollTop = 0 })
}

async function rest(t) {
  const { page, wait, act, said } = t
  const whole = await page.evaluate(() => { window.falls().bench.choose(undefined); return window.studio.settings.rocks })
  await wait(100)
  await act('clear')
  assert.equal(await page.evaluate(() => window.studio.settings.rocks), '')
  assert.equal(await said(), 'Drag a boulder into the falls.')
  await act('undo')
  await wait(400)
  assert.equal(await page.evaluate(() => window.studio.settings.rocks), whole, 'Bring back returns the whole pile')
  assert.equal(await page.locator('[data-act=undo]').count(), 0)
  await act('clear')
  await page.evaluate(() => { window.studio.settings = { ...window.studio.settings, lip: window.studio.settings.lip + .1 } })
  await wait(100)
  assert.equal(await page.locator('[data-act=undo]').count(), 0, 'it is not brought back into another scene')

  await page.evaluate((s) => window.start(s, { rockSpray: 0 }), whole)
  await wait(200)
  assert.match(await said(), /Rock spray is off$/)
  await act('spray')
  assert.equal(await page.evaluate(() => window.studio.settings.rockSpray), 1)
  await page.evaluate(() => { window.studio.settings = { ...window.studio.settings, riverEnabled: true } })
  await wait(200)
  assert.match(await page.locator('.why').innerText(), /Upstream river is on.*kept, but not shown\.$/s)
  assert.equal(await page.locator('.seat, boulder-shelf, stone-chips').count(), 0)
  await page.evaluate(() => { window.studio.settings = { ...window.studio.settings, riverEnabled: false } })
  await wait(200)
  assert.equal(await page.evaluate(() => window.studio.settings.rocks), whole)

  // Everything to press with the boulders is big enough for a finger, and nothing hangs over the edge.
  const small = await page.evaluate(() => {
    const found = [], box = window.studio.getBoundingClientRect()
    const walk = (root) => {
      for (const e of root.querySelectorAll('*')) {
        if (e.shadowRoot) walk(e.shadowRoot)
        if (!e.matches('button:not(.seat), input')) continue
        const r = e.getBoundingClientRect()
        if (r.height < 44 || r.width < 36 || (!e.closest('[role=radiogroup]') && r.right > box.right + 1)) found.push([e.ariaLabel || e.textContent.trim(), r.width, r.height])
      }
    }
    walk(window.studio.shadowRoot.querySelector('.boulder'))
    return found
  })
  assert.deepEqual(small, [])
}

/** Desktop keeps the controls in view in both states, scrolling within the bank on a short screen. */
async function fits(browser) {
  for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720], [1280, 640], [1920, 950], [1920, 1200]]) {
    const t = await open(browser, { width, height }), { page, wait } = t
    for (const patch of [{}, { riverEnabled: true }]) for (const expanded of [false, true]) {
      await page.evaluate(([s, p, open]) => {
        window.studio.shadowRoot.querySelector('details').open = open
        return window.start(s, p)
      }, [start, patch, expanded])
      await wait(300)
      const wrong = await page.evaluate((expanded) => {
        const main = document.querySelector('main'), all = window.studio.renderRoot, bad = [], box = (e) => e.getBoundingClientRect()
        // Its window hangs 6 to 72 pixels from the top, and its title and edges take 53.
        const room = innerHeight - 53 - Math.min(72, Math.max(6, innerHeight - 818)), over = window.studio.scrollHeight - room
        if (over > 0) bad.push(`${over} pixels too high`)
        const bank = all.querySelector('rock-formation-controls')
        const parts = ['stone-chips', 'say-line', 'summary', '.why'].flatMap((s) => all.querySelector(s) ?? [])
        // Closed details can retain a measured height while their contents are hidden.
        if (bank.checkVisibility() !== expanded || !!window.falls().layout.bank !== expanded) bad.push('wrong Cliffs state')
        if (expanded) {
          const rows = [...bank.renderRoot.children].filter((e) => e.offsetHeight)
          if (rows.length !== 9) bad.push(`${rows.length} sliders`)
          if (bank.scrollWidth > bank.clientWidth + 1) bad.push('bank overflows')
          for (const [i, row] of rows.entries()) {
            if (i && box(rows[i - 1]).bottom > box(row).top + 1) bad.push('sliders overlap')
          }
          parts.push(bank)
        }
        const list = [...parts, ...all.querySelector('boulder-shelf')?.renderRoot.querySelectorAll('button') ?? []], edge = box(window.studio)
        for (const [i, a] of list.entries()) {
          const p = box(a)
          if (p.left < edge.left - 1 || p.right > edge.right + 1 || p.top < edge.top - 1 || p.bottom > edge.bottom + 1) bad.push(`${a.localName} ${i} sticks out`)
          for (const b of list.slice(i + 1)) {
            const q = box(b)
            if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) bad.push(`${a.localName} ${i} on ${b.localName}`)
          }
        }
        return main.scrollWidth > main.clientWidth ? [...bad, 'sideways'] : bad
      }, expanded)
      assert.deepEqual(wrong, [], `${width}x${height} ${JSON.stringify(patch)}`)
    }
    assert.deepEqual(t.errors, [])
    await t.context.close()
  }
}
export async function checkBoulder(browser) {
  await fits(browser)
  {
    const t = await open(browser, { width: 1200, height: 900 }), { page, wait, place, down, move, up, shapes, at } = t
    const text = await hands(t), rocks = () => page.evaluate(() => window.studio.settings.rocks)
    const a = await place(1)
    await down(a)
    await move(a, 4)
    assert.notEqual(await rocks(), text)
    await page.keyboard.press('Escape')
    await wait(400)
    await up()
    await wait(100)
    assert.equal(await rocks(), text, 'Escape puts everything back')

    // Every boulder is a button, and a key the window uses goes no further.
    await page.evaluate(() => { window.leaked = []; window.addEventListener('keydown', (e) => window.leaked.push(e.key)) })
    const focus = () => page.evaluate(() => window.falls().shadowRoot.activeElement?.ariaLabel)
    await page.locator('boulder-shelf button').first().focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    const who = await focus(), before = await shapes()
    assert.match(who, /^\w+, obsidian, /)
    await page.keyboard.press('ArrowLeft')
    await wait(400)
    const after = await shapes()
    assert.notDeepEqual(after, before)
    assert.deepEqual([...after].sort(), [...before].sort())
    assert.equal((await focus()).split(',')[0], who.split(',')[0], 'the keyboard stays with the boulder')
    await page.keyboard.press('r')
    await wait(200)
    assert.ok((await at()).some((v) => v.endsWith(' 1')))
    await page.keyboard.press('Delete')
    await wait(400)
    assert.equal((await shapes()).filter((v) => v !== '·').length, before.filter((v) => v !== '·').length - 1)
    assert.ok(await focus(), 'the keyboard goes on to the next one')
    assert.deepEqual(await page.evaluate(() => window.leaked.filter((k) => !/Tab|Shift/.test(k))), [])
    await page.locator('boulder-shelf button').nth(4).press('Enter')
    await wait(400)
    assert.equal((await shapes()).filter((v) => v !== '·').length, before.filter((v) => v !== '·').length)
    await page.locator('stone-chips [tabindex="0"]').press('ArrowRight')
    await wait(200)
    assert.equal(await page.evaluate(() => window.studio.shadowRoot.querySelector('stone-chips').shadowRoot.activeElement.title), 'Glacial ice')

    await cliffs(t)
    await rest(t)
    assert.equal(await page.evaluate(async () => { const found = await window.reveal('strata'); return found && window.studio.shadowRoot.querySelector('rock-formation-controls').shadowRoot.activeElement.param }), 'strata')
    assert.ok(await page.evaluate(() => window.reveal('rocks')))

    // Closed and opened again, the drawing is made anew.
    const drawn = () => page.evaluate(async () => {
      await new Promise((r) => setTimeout(r, 900))
      return !!window.falls().painter && !window.falls().failed
    })
    await page.evaluate(() => { window.main = document.querySelector('main'); window.studio.remove() })
    await wait(200)
    await page.evaluate(() => window.main.append(window.studio))
    assert.ok(await drawn())
    await page.evaluate(() => { window.studio.remove(); window.main.append(window.studio) })
    assert.ok(await drawn(), 'moved within the page')
    assert.deepEqual(t.errors, [])
    await t.context.close()
  }
  {
    const t = await open(browser, { width: 390, height: 844, phone: true }), { page, wait, touch, place, down, move } = t, text = await hands(t)
    const a = await place(1)
    await down(a)
    await move(a, 4)
    await touch('touchCancel')
    await wait(400)
    assert.equal(await page.evaluate(() => window.studio.settings.rocks), text, 'an interrupted touch puts everything back')
    // Open the cliffs to make the page taller than a phone.
    const summary = page.locator('boulder-studio summary')
    await summary.click()
    await page.locator('rock-formation-controls').waitFor({ state: 'visible' })
    // A finger beside the boulders scrolls the page, and one on a boulder doesn't.
    const top = () => page.evaluate(() => document.querySelector('main').scrollTop)
    await t.drag([40, 200], [40, 60])
    assert.ok(await top() > 60, 'the page scrolls')
    await page.evaluate(() => { document.querySelector('main').scrollTop = 0 })
    await t.drag(a, [a[0], a[1] - 120])
    assert.equal(await top(), 0)
    await summary.click()
    await page.evaluate((s) => window.start(s), text)
    await wait(300)
    await cliffs(t)
    await rest(t)
    assert.deepEqual(t.errors, [])
    await t.context.close()
  }
  {
    // Without motion the drawing rests, and every change is there at once.
    const t = await open(browser, { width: 1200, height: 900, calm: true }), { page, wait, drag, place, shapes } = t
    await page.evaluate((s) => window.start(s), start)
    // Once the window has drawn itself.
    await page.waitForFunction(() => window.prepared)
    await wait(1800)
    const frames = await page.evaluate(async () => {
      const { bench } = window.falls(), frame = bench.frame
      let count = 0
      bench.frame = function (...a) { count++; return frame.apply(this, a) }
      await new Promise((r) => setTimeout(r, 500))
      return count
    })
    assert.equal(frames, 0, 'nothing is drawn while nothing moves')
    await drag(await place(0), 1)
    assert.deepEqual(await shapes(), ['Dome', 'Round', '·', '·', 'Tooth', '·', 'Block', '·'])
    await page.locator('[data-act=back]').click()
    assert.deepEqual(await shapes(), ['Dome', '·', '·', '·', 'Tooth', '·', 'Block', '·'])
    await page.setViewportSize({ width: 800, height: 390 })
    await wait(300)
    await rest(t)
    assert.deepEqual(t.errors, [])
    await t.context.close()
  }
}
