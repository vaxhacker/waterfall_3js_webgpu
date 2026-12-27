import assert from 'node:assert/strict'

const names = ['value-input', 'value-use', 'value-done', 'drag-start', 'drag-end', 'drag-cancel', 'choose', 'choice-switch', 'page-change', 'switch-change',
  'adjust', 'press', 'pick-setting', 'stop-mover', 'transport', 'step', 'amount-open', 'map-lfo', 'route-amount', 'pin-setting', 'bank-change', 'use-setting', 'tune']

/** One element alone, with its events on record. */
async function mount(page, tag, props, width = 160) {
  await page.evaluate(({ tag, props, width, names }) => {
    document.getElementById('part-test')?.remove()
    const el = document.createElement(tag)
    el.id = 'part-test'
    el.style.cssText = `position:fixed;left:40px;top:40px;width:${width}px;z-index:900`
    el.heard = []
    for (const name of names) el.addEventListener(name, e => el.heard.push([name, e.detail ?? null]))
    Object.assign(el, props)
    // Settings are too many to send, so a part that reads them gets the defaults.
    for (const key of ['settings', 'sources']) if (key in props) el[key] = window.model.defaults
    if (tag === 'setting-face') el.paint = () => {}
    document.body.append(el)
  }, { tag, props, width, names })
  const host = page.locator('#part-test')
  await host.evaluate(el => el.updateComplete)
  return { host, heard: () => host.evaluate(el => el.heard.splice(0)), set: props => host.evaluate((el, p) => { Object.assign(el, p); return el.updateComplete }, props).then(() => {}) }
}
const middle = async locator => {
  const { x, y, width, height } = await locator.boundingBox()
  return { x: x + width / 2, y: y + height / 2, width }
}

/** The reusable parts of an instrument console, each on its own. */
export async function checkConsoleParts(page) {
  try {
    await checkValue(page)
    await checkGrip(page)
    await checkSlider(page)
    await checkMeter(page)
    await checkFinger(page)
    await checkChoices(page)
    await checkButtons(page)
    await checkMapping(page)
    await checkCompactMap(page)
    await checkRouteRetirement(page)
    await checkMover(page)
    await checkBank(page)
    await checkBody(page)
  } finally {
    await page.evaluate(() => document.getElementById('part-test')?.remove())
  }
  console.log('Console value, grip, slider, dial, finger, choices, switch, transport, facts, mapping, mover, bank and body parts passed')
}

async function checkValue(page) {
  const p = await mount(page, 'drag-value', { label: 'Power', value: .5, text: '0.50', unit: '×' })
  const at = await middle(p.host)
  // Drag, and give the value back with Escape.
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await page.mouse.move(at.x + 72, at.y, { steps: 3 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  const drag = await p.heard()
  assert.deepEqual([drag[0][0], drag[1][0], drag.at(-1)[0]], ['value-use', 'drag-start', 'drag-cancel'])
  assert.ok(Math.abs(drag.at(-2)[1] - .6) < .011)
  // Type a value. One out of range stays open and says why.
  await page.mouse.click(at.x, at.y)
  const field = p.host.getByLabel('Exact value · Power')
  await field.fill('7')
  await field.press('Enter')
  assert.equal(await field.getAttribute('aria-invalid'), 'true')
  await field.fill('.25')
  await field.press('Enter')
  assert.deepEqual((await p.heard()).filter(([name]) => name !== 'value-use'), [['value-input', .25], ['value-done', null]])
  await page.keyboard.press('ArrowUp')
  assert.deepEqual((await p.heard()).at(-1), ['value-input', .51])
  // The value moves on by itself. The open text waits for what is typed over it.
  await page.mouse.click(at.x, at.y)
  for (const value of [.6123, .7]) await p.set({ value })
  await page.keyboard.type('.3')
  await p.set({ value: .8 })
  assert.equal(await field.inputValue(), '.3')
  await page.keyboard.press('Enter')
  assert.deepEqual((await p.heard()).slice(-2), [['value-input', .3], ['value-done', null]])
  for (const action of ['blur', 'detach', 'fold', 'replace']) {
    await p.host.getByRole('button').click()
    await field.fill('.4')
    assert.deepEqual(await p.heard(), [['value-use', null]])
    await p.host.evaluate(async (el, action) => {
      const input = el.shadowRoot.querySelector('input')
      if (action === 'detach') {
        el.remove()
        document.body.append(el)
      } else {
        if (action === 'fold') el.setAttribute('folded', '')
        if (action === 'replace') el.binding = 'Other'
        input.blur()
      }
      await Promise.resolve()
      await el.updateComplete
      el.removeAttribute('folded')
    }, action)
    assert.deepEqual(await p.heard(), action === 'blur' ? [['value-input', .4]] : [], action)
  }
}

/** Right after a click opened the text, the next press still drags the value. */
async function checkGrip(page) {
  const p = await mount(page, 'drag-value', { label: 'Power', value: .5, text: '0.50', unit: '×' })
  const at = await middle(p.host), open = () => p.host.locator('input').count()
  const events = async () => (await p.heard()).map(([name]) => name).filter((name, i, all) => name !== all[i - 1])
  // On the digits, and beside them.
  for (const x of [at.x - 70, at.x + 60]) {
    await page.mouse.click(at.x - 70, at.y)
    assert.equal(await open(), 1, 'A click opens the text')
    await p.heard()
    await page.mouse.move(x, at.y)
    await page.mouse.down()
    await page.mouse.move(x + 36, at.y, { steps: 4 })
    await page.mouse.up()
    assert.deepEqual(await events(), ['value-use', 'drag-start', 'value-input', 'drag-end'])
    assert.equal(await open(), 0, 'The drag closes the text')
    await page.keyboard.press('ArrowUp')
    assert.deepEqual(await events(), ['value-use', 'value-input'], 'The keyboard goes on from the drag')
  }
  // A second click closes the text, and one more opens it again.
  for (const count of [1, 0, 1]) {
    await page.mouse.click(at.x - 70, at.y)
    assert.equal(await open(), count)
  }
  // Typing keeps the text open under the pointer.
  await page.keyboard.type('.7')
  await page.mouse.click(at.x - 70, at.y)
  assert.equal(await open(), 1)
  await page.keyboard.press('Escape')
  assert.deepEqual((await p.heard()).filter(([name]) => name === 'value-input'), [])
  // A finger does the same: a tap opens the text and leaves it open.
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await send('touchStart', at)
    await send('touchEnd')
    await p.host.locator('input').waitFor()
    await page.waitForTimeout(400)
    assert.equal(await open(), 1, 'A tap leaves the text open')
    await p.heard()
    await send('touchStart', at)
    for (let i = 1; i <= 4; i++) await send('touchMove', { x: at.x + i * 9, y: at.y })
    await send('touchEnd')
    assert.deepEqual(await events(), ['value-use', 'drag-start', 'value-input', 'drag-end'])
  } finally {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await cdp.detach()
  }
}

/** One notch of a logarithmic slider is finer than its step. */
async function checkSlider(page) {
  const p = await mount(page, 'flow-slider', { param: 'viscosity', label: 'Viscosity', value: .1 }, 1000)
  await p.host.evaluate(el => el.addEventListener('tune', e => { el.value = e.detail.viscosity }))
  const track = p.host.locator('input[type=range]'), at = await track.boundingBox(), y = at.y + at.height / 2
  // A slow drag to the right never goes back.
  await page.mouse.move(at.x + 6, y)
  await page.mouse.down()
  for (let i = 1; i <= 60; i++) await page.mouse.move(at.x + 6 + i, y)
  await page.mouse.up()
  const values = (await p.heard()).map(([, detail]) => detail.viscosity)
  assert.ok(values.length > 30 && values.at(-1) > .1, String(values))
  assert.deepEqual(values, values.toSorted((a, b) => a - b))
  // A drag can end anywhere among the places that show the same value. The
  // first arrow key still goes its own way.
  for (const [raw, key, to] of [[.156, 'ArrowRight', .3], [.244, 'ArrowLeft', .1]]) {
    await track.evaluate((input, raw) => {
      const [, min, max] = window.model.controls.viscosity
      const x = Math.round(Math.log(raw / min) / Math.log(max / min) * 1000)
      for (const place of [x - 1, x, x + 1, x]) {
        input.value = place
        input.dispatchEvent(new Event('input'))
      }
    }, raw)
    await p.host.evaluate(el => el.updateComplete)
    assert.equal((await p.heard()).at(-1)[1].viscosity, .2)
    await track.press(key)
    assert.equal((await p.heard()).at(-1)[1].viscosity, to, `${key} after a drag`)
  }
  // An arrow key moves it by a whole step.
  await p.set({ value: .1 })
  await track.press('ArrowRight')
  await track.press('ArrowRight')
  assert.deepEqual((await p.heard()).map(([, detail]) => detail.viscosity), [.2, .3])
}

async function checkMeter(page) {
  const p = await mount(page, 'round-meter', { label: 'Power', value: .5, text: '0.50' }, 120)
  const { x, y, width } = await middle(p.host)
  await page.mouse.move(x, y - width * .4)
  await page.mouse.down()
  await page.mouse.move(x + width * .4, y, { steps: 6 })
  await page.mouse.up()
  const drag = await p.heard()
  assert.equal(drag.at(-1)[0], 'drag-end')
  // A quarter turn of the hand, from the middle of its sweep.
  assert.ok(drag.at(-2)[1] > .75 && drag.at(-2)[1] < .95, String(drag.at(-2)[1]))
}

/** Under a finger the hidden range of a drawn control stays where it is. A
 * tap only presses, and a drag starts from the value. */
async function checkFinger(page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    for (const [tag, props, pressed, right = 70, left = 60] of [
      ['thumb-wheel', { param: 'flow', label: 'Flow', value: 5 }, []],
      ['trim-wheel', { label: 'Trim', value: .1 }, [['press', null]]],
      ['setting-face', { param: 'flow', label: 'Flow', value: 5, base: 5, axis: 'x' }, [['pick-setting', 'flow']]],
      // A grip on a picture is small, and a finger can land on its edge.
      ['drag-handle', { label: 'Grip', value: .3, at: [50, 15], along: [100, 0], width: 100, height: 30 }, [], 18, 12],
    ]) {
      const p = await mount(page, tag, props, 200)
      await p.host.evaluate(el => {
        el.style.display = 'block'
        el.style.height = '60px'
        el.addEventListener('tune', e => { el.value = el.base = e.detail.flow })
        el.addEventListener('adjust', e => { el.value = e.detail })
      })
      const { x, y } = await middle(p.host), from = props.value
      await send('touchStart', { x: x + right, y })
      await send('touchEnd')
      await page.waitForTimeout(350)
      assert.deepEqual(await p.heard(), pressed, `a tap on ${tag}`)
      await send('touchStart', { x: x - left, y })
      for (let i = 1; i <= 6; i++) await send('touchMove', { x: x - left + i * 5, y })
      await page.waitForTimeout(120)
      await send('touchEnd')
      const values = (await p.heard()).filter(([name]) => name === 'tune' || name === 'adjust').map(([, to]) => to.flow ?? to)
      assert.ok(values.length > 1 && values[0] > from, `${tag} starts from ${from}: ${values}`)
      assert.deepEqual(values, values.toSorted((a, b) => a - b), tag)
      // The keyboard goes on from there.
      await p.host.locator('input').press('ArrowRight')
      const [next] = (await p.heard()).filter(([name]) => name === 'tune' || name === 'adjust').map(([, to]) => to.flow ?? to)
      assert.ok(next > values.at(-1) && next < values.at(-1) + 1, `${tag}: ${next} after ${values.at(-1)}`)
      if (tag !== 'setting-face') continue
      // Two taps put the default back, like a double-click. One of them does not.
      // Sent without waiting in between, or a slow page would hold the taps apart.
      const tap = () => [send('touchStart', { x, y }), send('touchEnd')]
      const tuned = async () => (await p.heard()).filter(([name]) => name === 'tune').map(([, to]) => to.flow)
      await Promise.all(tap())
      await page.waitForTimeout(500)
      assert.deepEqual(await tuned(), [])
      await Promise.all([...tap(), ...tap()])
      await page.waitForTimeout(100)
      assert.deepEqual(await tuned(), [await page.evaluate(() => window.model.defaults.flow)])
    }
    // The ring around the moss follows a finger all the way, and the page stays where it is.
    const { host } = await mount(page, 'arc-slider', { label: 'Ring', value: 20, hint: 'Ring' }, 240)
    await host.evaluate(el => el.addEventListener('arc-input', e => { el.value = e.detail }))
    const box = await host.boundingBox(), radius = box.width / 2 * 1.03
    const on = degrees => ({ x: box.x + box.width / 2 + radius * Math.sin(degrees * Math.PI / 180), y: box.y + box.height / 2 - radius * Math.cos(degrees * Math.PI / 180) })
    await send('touchStart', on(-30))
    for (let at = -25; at <= 40; at += 5) {
      await send('touchMove', on(at))
      await page.waitForTimeout(16)
    }
    await send('touchEnd')
    assert.ok(Math.abs(await host.evaluate(el => el.value) - 90) <= 3, `the ring stops at ${await host.evaluate(el => el.value)}`)
  } finally {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await cdp.detach()
  }
}

async function checkChoices(page) {
  const choices = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, label: 'Choice ' + id }))
  const p = await mount(page, 'choice-list', { choices, selected: 'd', label: 'Letters', size: 2 })
  assert.equal(await p.host.locator('.choices button').count(), 2)
  assert.equal(await p.host.getByRole('button', { name: 'Choice d' }).getAttribute('aria-pressed'), 'true')
  await p.heard()
  await p.host.getByRole('button', { name: 'Next page' }).click()
  await p.host.getByRole('button', { name: 'Choice e' }).click()
  assert.deepEqual(await p.heard(), [['page-change', 2], ['choose', 'e']])
  await p.set({ selected: 'a' })
  assert.ok(await p.host.getByRole('button', { name: 'Choice a' }).isVisible())
  await p.host.getByRole('button', { name: 'Choice a' }).focus()
  await page.keyboard.press('ArrowDown')
  assert.equal(await p.host.evaluate(el => el.shadowRoot.activeElement.textContent.trim()), 'Choice b')
  // A short last page keeps the pager in its place.
  const pager = () => p.host.locator('.pager').boundingBox(), first = await pager()
  await p.set({ selected: 'e' })
  assert.deepEqual(await pager(), first)
  // A choice with a switch of its own: the name chooses, the switch does not.
  const q = await mount(page, 'choice-list', { choices: choices.map((c, i) => ({ ...c, on: i !== 1 })), selected: 'a', label: 'Letters' })
  const toggle = q.host.getByRole('switch', { name: 'Show Choice b' })
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  await q.heard()
  await toggle.click()
  await q.host.getByRole('button', { name: 'Choice b' }).click()
  assert.deepEqual(await q.heard(), [['choice-switch', { id: 'b', on: true }], ['choose', 'b']])
  // An arrow key goes on from the row of the switch.
  await toggle.focus()
  await page.keyboard.press('ArrowDown')
  assert.equal(await q.host.evaluate(el => el.shadowRoot.activeElement.dataset.id), 'c')
}

async function checkButtons(page) {
  const s = await mount(page, 'slide-switch', { label: 'Sync', on: 'On', off: 'Off', checked: false, help: 'Follows the beat.' })
  assert.equal(await s.host.getByRole('switch', { description: 'Follows the beat.' }).count(), 1)
  assert.equal(await s.host.locator('[data-tip],[aria-description]').count(), 0, 'no hover hint over the picture')
  await s.host.getByRole('switch', { name: 'Sync' }).click()
  assert.deepEqual(await s.heard(), [['switch-change', true]])
  // At the end of a row its two words are left out.
  const lone = await mount(page, 'slide-switch', { label: 'Show Moon', on: '', off: '', checked: true })
  assert.equal(await lone.host.getByRole('switch', { name: 'Show Moon' }).innerText(), '')
  const d = await mount(page, 'drawer-button', { label: 'More', open: false })
  assert.equal(await d.host.getByRole('button', { name: 'More' }).getAttribute('aria-expanded'), 'false')
  const t = await mount(page, 'transport-keys', { direction: 0, subject: 'the tape' })
  for (const i of [0, 1, 2]) await t.host.locator('button').nth(i).click()
  assert.deepEqual(await t.heard(), [['transport', -1], ['transport', 0], ['transport', 1]])
  await t.set({ disabled: true })
  for (const i of [0, 1, 2]) assert.ok(await t.host.locator('button').nth(i).isDisabled())
  const f = await mount(page, 'fact-list', { label: 'Now', facts: [{ id: 'x', name: 'Eclipse', value: 'in 2 d', before: false, after: true }, { id: 'y', name: 'Tide', value: '0' }] })
  assert.ok(await f.host.getByRole('button', { name: 'Previous eclipse' }).isDisabled())
  await f.host.getByRole('button', { name: 'Next eclipse' }).click()
  assert.deepEqual(await f.heard(), [['step', { id: 'x', way: 1 }]])
}

async function checkMapping(page) {
  const p = await mount(page, 'mapping-row', { param: 'rings', label: 'Rings', mask: 1, pinned: false, sources: {} }, 170)
  await p.host.locator('button[data-bit="2"]').click()
  await p.host.locator('.keep').click()
  assert.deepEqual(await p.heard(), [['map-lfo', { key: 'rings', bit: 2 }], ['pin-setting', 'rings']])
  await p.host.locator('.depth').click()
  await p.host.locator('.amount').waitFor()
  assert.deepEqual(await p.heard(), [['amount-open', true]])
  await p.host.locator('.depth').click()
  await p.host.locator('.amount').waitFor({ state: 'detached' })
  assert.deepEqual(await p.heard(), [['amount-open', false]])
}

async function checkCompactMap(page) {
  // Map starts from the main slider. The SC socket is absent until the
  // first render, and the same control can change hands during that render.
  for (const action of ['open', 'param', 'visit', 'unlink', 'fold', 'detach', 'close', 'newer']) {
    const p = await mount(page, 'flow-slider', { param: 'spray', value: 1, compact: true, mask: 16, scene: {}, sources: {} }, 260)
    assert.equal(await p.host.locator('[data-bit="16"]').count(), 0)
    const result = await p.host.evaluate(async (row, action) => {
      let requests = 0
      row.addEventListener('get-chain', e => {
        if (e.composedPath()[0] === row) requests++
      })
      const pending = row.openAmount(16)
      if (action === 'param') row.param = 'mist'
      if (action === 'visit') row.scene = {}
      if (action === 'unlink') row.mask = 0
      if (action === 'fold') row.setAttribute('folded', '')
      if (action === 'detach') {
        row.remove()
        document.body.append(row)
      }
      if (action === 'close') row.mapping = false
      if (action === 'newer') await row.openAmount(16)
      await pending
      await row.updateComplete
      return [row.shadowRoot.querySelectorAll('sidechain-fields').length, requests]
    }, action)
    const open = action === 'open' || action === 'newer'
    assert.deepEqual(result, open ? [1, 1] : [0, 0], action)
    if (open) await p.host.getByRole('slider', { name: 'Sidechain amount · Spray' }).waitFor()
    assert.deepEqual(await p.heard(), [], action)
  }
}

async function checkRouteRetirement(page) {
  const range = { min: 0, max: 24, scale: 1, curve: 1 }
  const props = { param: 'flow', mask: 3, scene: {}, amounts: { 1: .4 }, ranges: { 1: range, 2: range } }
  for (const action of ['band', 'visit', 'remove', 'fold', 'channel', 'detach']) {
    const p = await mount(page, 'parameter-routes', props, 250)
    await p.host.locator('[data-bit="1"]').press('ArrowDown')
    await p.host.locator('route-amount button').click()
    await p.host.getByLabel('Amount %', { exact: true }).fill('-67')
    const result = await p.host.evaluate(async (row, action) => {
      const root = row.shadowRoot
      const panel = root.querySelector('.amount')
      const amount = panel.querySelector('route-amount').shadowRoot
      const field = amount.querySelector('input[type=number]')
      const endpoint = panel.querySelector('route-range').shadowRoot.querySelector('input[type=range]')
      const write = () => {
        field.dispatchEvent(new FocusEvent('blur'))
        for (const input of [amount.querySelector('#amt'), endpoint]) {
          input.value = '50'
          input.dispatchEvent(new Event('input'))
        }
      }
      // Native events can arrive before either Lit or a fold observer.
      if (action === 'band') row.param = 'mist'
      if (action === 'visit') row.scene = {}
      if (action === 'remove') row.mask = 2
      if (action === 'fold') row.setAttribute('folded', '')
      if (action === 'channel') void row.openAmount(2)
      if (action === 'detach') {
        row.remove()
        document.body.append(row)
      }
      if (action !== 'detach') write()
      await Promise.resolve()
      await row.updateComplete
      const closed = !panel.isConnected
      panel.style.left = ''
      window.dispatchEvent(new Event('resize'))
      const stopped = panel.style.left === ''
      row.removeAttribute('folded')
      if (action !== 'channel') await row.openAmount(1)
      // A retained child cannot write or dismiss a fresh editor, even on
      // the same socket after a disconnect and reopen.
      write()
      panel.querySelector('.link-toggle').click()
      await row.updateComplete
      return [closed, stopped, root.querySelector('[aria-expanded=true]')?.dataset.bit]
    }, action)
    assert.deepEqual(result, [true, true, action === 'channel' ? '2' : '1'], action)
    assert.deepEqual(await p.heard(), [], action)
  }

  // Creating a mapping by editing its amount is intentional. Other sockets
  // can change independently while this number field is open.
  const p = await mount(page, 'parameter-routes', { ...props, mask: 2 }, 250)
  await p.host.locator('[data-bit="1"]').press('ArrowDown')
  await p.host.locator('route-amount button').click()
  const field = p.host.getByLabel('Amount %', { exact: true })
  await field.fill('25')
  await p.set({ mask: 0 })
  await field.press('Enter')
  await p.set({ mask: 1, amounts: { 1: .25 } })
  await p.host.getByLabel('Min endpoint').press('End')
  assert.deepEqual(await p.heard(), [
    ['route-amount', { key: 'flow', bit: 1, amount: .25 }],
    ['route-amount', { key: 'flow', bit: 1, amount: .25, range: { ...range, min: 24 } }],
  ])
}

async function checkMover(page) {
  const p = await mount(page, 'moved-by', { by: 'LFO A', value: 'Moon azimuth' })
  const { height } = await p.host.boundingBox()
  assert.deepEqual(await p.host.locator('p, button').allInnerTexts(), ['LFO A', 'Stop'])
  await p.host.getByRole('button', { name: 'Stop · Moon azimuth', description: 'LFO A' }).click()
  assert.deepEqual(await p.heard(), [['stop-mover', null]])
  // A long name takes a second line. Nothing of it is cut.
  await p.set({ by: 'LFO A+B+C+D on Latitude' })
  assert.ok((await p.host.boundingBox()).height > height)
  assert.ok(await p.host.locator('p').evaluate(el => el.scrollHeight <= el.clientHeight + 1))
}

async function checkBank(page) {
  const banks = [{ title: 'Rings', entries: [{ key: 'rings', label: 'Opacity', note: '' }, { key: 'ringTilt', label: 'Tilt', note: '' }] },
    { title: 'Style', entries: [{ key: 'planetType', label: 'Style', note: '' }] }]
  const p = await mount(page, 'setting-bank', { banks, bank: 0, chosen: 'rings', subject: 'Planet', settings: {} }, 170)
  await p.heard()
  await p.host.locator('.tabs button[data-id="ringTilt"]').click()
  await p.host.locator('.next').click()
  assert.deepEqual(await p.heard(), [['bank-change', { bank: 0, key: 'ringTilt' }], ['bank-change', { bank: 1, key: 'planetType' }]])
  await p.set({ bank: 1, chosen: 'planetType' })
  await p.host.getByRole('button', { name: 'Mars', exact: true }).or(p.host.getByRole('button', { name: 'Next page' })).first().click()
  assert.equal(await p.host.locator('choice-list').count(), 1)
}

async function checkBody(page) {
  const p = await mount(page, 'sky-body', { surface: 'Ice', lit: .4, right: true }, 80)
  const night = () => p.host.evaluate(el => [...el.shadowRoot.querySelectorAll('path')].find(n => n.getAttribute('fill') === '#050d19')?.getAttribute('transform'))
  assert.equal(await night(), 'scale(-1 1)')
  await p.set({ right: false })
  assert.equal(await night(), 'scale(1)')
  await p.set({ lit: 1 })
  assert.equal(await night(), undefined)
  // Off, it is a faint body in a list and an empty ring where it is chosen.
  const drawn = () => p.host.locator('svg *').count(), whole = await drawn()
  await p.set({ off: true })
  assert.ok(await drawn() > whole / 2)
  await p.set({ chosen: true })
  assert.equal(await p.host.locator('svg > *').count(), 2)
}
