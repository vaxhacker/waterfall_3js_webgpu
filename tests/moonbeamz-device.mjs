import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

const night = {
  orreryEnabled: false, moon: 5, moonX: -14, moonY: 22, moonLight: 8, moonPhase: 0, moonSpeed: 0, worldSunHeight: 0,
  mist: 40, bowGain: 1, moonShafts: 100,
}
const center = async target => {
  const { x, y, width, height } = await target.boundingBox()
  return [x + width / 2, y + height / 2]
}
async function drag(page, target, dx, dy) {
  const [x, y] = await center(target)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 6 })
  await page.mouse.up()
}

/** To the right, and then down past the diagonal. */
async function bend(page, target) {
  const [x, y] = await center(target)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 40, y + 10, { steps: 4 })
  await page.mouse.move(x + 40, y + 60, { steps: 10 })
  await page.mouse.up()
}

/** The small parts on their own, with no instrument around them. */
async function checkParts(page) {
  await page.evaluate(() => {
    const box = document.createElement('div')
    box.id = 'moon-parts'
    box.style.cssText = 'position:fixed;left:0;top:0;width:420px;height:420px;z-index:600;background:#ccc'
    box.events = []
    for (const name of ['press', 'pull-start', 'pull', 'pull-end', 'step', 'adjust', 'pick', 'tune', 'recipe-applied'])
      box.addEventListener(name, e => box.events.push([name, e.detail]))
    const add = (name, css, props) => {
      const el = Object.assign(document.createElement(name), props)
      el.style.cssText = css
      box.append(el)
      return el
    }
    add('drag-target', 'width:44px;height:44px', { label: 'Grip', value: 2, min: 0, max: 4, text: '2×' })
    const wheel = add('trim-wheel', 'width:200px;height:60px;margin-top:20px', { label: 'Trim', value: 1, min: 0, max: 4, step: .1, text: '1×' })
    wheel.addEventListener('adjust', e => { wheel.value = e.detail })
    add('key-rack', 'width:300px;height:60px;margin-top:10px', {
      label: 'Keys', chosen: 'a', keys: [{ id: 'a', label: 'One', range: { value: 5, min: 0, max: 10, step: 1 } }, { id: 'b', label: 'Two' }, { id: 'c', label: 'Away', away: true }],
    })
    add('preset-strip', 'width:300px;height:60px;margin-top:10px', {
      settings: window.model.defaults, paint: (canvas, patch) => { canvas.dataset.painted = JSON.stringify(patch) },
      presets: [{ name: 'Same', number: 1, patch: { mist: window.model.defaults.mist } }, { name: 'Other', number: 2, patch: { mist: 77 } }],
    })
    document.body.append(box)
  })
  const box = page.locator('#moon-parts')
  const drain = () => box.evaluate(el => el.events.splice(0))
  try {
    // A press and a drag are different answers from one control.
    const grip = box.getByRole('slider', { name: 'Grip' })
    assert.equal(await grip.getAttribute('aria-valuetext'), '2×')
    await grip.click()
    assert.deepEqual((await drain()).map(([name]) => name), ['press'])
    await drag(page, grip, 30, -20)
    const pulled = await drain()
    assert.deepEqual([pulled[0][0], pulled.at(-1)[0]], ['pull-start', 'pull-end'])
    const { across, up } = pulled.at(-2)[1]
    assert.ok(across > 15 && across <= 30 && up > 8 && up <= 20, 'no jump at the start')
    await grip.press('ArrowUp')
    await grip.press('Shift+ArrowLeft')
    await grip.press('Enter')
    assert.deepEqual(await drain(), [['step', { across: 0, up: 1 }], ['step', { across: -10, up: 0 }], ['press', undefined]].map(([n, d]) => [n, d ?? null]))

    const wheel = box.getByRole('slider', { name: 'Trim' })
    await drag(page, wheel, 50, 0)
    const turned = await drain()
    assert.ok(turned.length && turned.every(([name]) => name === 'adjust') && turned.at(-1)[1] > 1.5)
    await wheel.press('Home')
    assert.deepEqual((await drain()).at(-1), ['adjust', 0])
    await wheel.click()
    assert.deepEqual((await drain()).map(([name]) => name), ['press'])
    // Halfway, the mark itself is under the pointer.
    await box.locator('trim-wheel').evaluate(el => { el.value = 2; return el.updateComplete })
    await drag(page, box.locator('trim-wheel'), -40, 0)
    assert.ok((await drain()).at(-1)?.[1] < 2, 'the wheel turns when its mark is grabbed')

    const key = name => box.getByRole('group', { name: 'Keys' }).getByRole('button', { name, exact: true })
    assert.deepEqual([await key('One').getAttribute('aria-pressed'), await key('Two').getAttribute('aria-pressed'), await key('Away').getAttribute('aria-pressed')], ['true', 'false', null])
    await key('Two').click()
    await key('One').click()
    assert.deepEqual(await drain(), [['pick', 'b'], ['pick', 'a']])
    await drag(page, key('One'), 0, -60)
    const moved = await drain()
    assert.ok(moved.length && moved.every(([name, d]) => name === 'adjust' && d.id === 'a') && moved.at(-1)[1].value > 5)
    await key('One').press('ArrowDown')
    assert.deepEqual(await drain(), [['adjust', { id: 'a', value: 4 }]])
    // One notch is a step, or ten with Shift, which turns the wheel sideways.
    await box.locator('trim-wheel').evaluate(el => { el.value = 1; return el.updateComplete })
    const notch = async (target, x, y) => {
      await target.hover()
      await page.mouse.wheel(x, y)
      await page.waitForTimeout(120)
      return (await drain()).at(-1)?.[1]
    }
    assert.deepEqual([await notch(grip, 0, -100), await notch(wheel, 0, 100), await notch(key('One'), 0, -100)], [{ across: 0, up: 1 }, .9, { id: 'a', value: 6 }])
    assert.deepEqual([await notch(grip, -100, 0), await notch(wheel, -100, 0), await notch(key('One'), -100, 0)], [undefined, undefined, undefined], 'sideways without Shift')
    await page.keyboard.down('Shift')
    assert.deepEqual([await notch(grip, -100, 0), await notch(wheel, -100, 0), await notch(key('One'), 100, 0)], [{ across: 0, up: 10 }, 1.9, { id: 'a', value: 0 }])
    await page.keyboard.up('Shift')
    // The first movement chooses the direction, so the diagonal is no jump.
    await box.locator('trim-wheel').evaluate(el => { el.value = 2; return el.updateComplete })
    for (const [target, from] of [[wheel, 2], [key('One'), 5]]) {
      await bend(page, target)
      const values = (await drain()).map(([, detail]) => detail.value ?? detail)
      assert.ok(values.length && values.every(value => value > from), `${from} → ${values}`)
    }

    const print = name => box.getByRole('button', { name: name + ' preset' })
    assert.deepEqual([await print('Same').getAttribute('aria-pressed'), await print('Other').getAttribute('aria-pressed')], ['true', 'false'])
    assert.equal(await print('Other').locator('canvas').getAttribute('data-painted'), '{"mist":77}')
    await print('Other').click()
    assert.deepEqual(await drain(), [['tune', { mist: 77 }], ['recipe-applied', 'Other']])
  } finally {
    await box.evaluate(el => el.remove())
  }
}

export async function checkMoonbeamz(page) {
  await checkParts(page)
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1100, height: 800 })
  await page.evaluate(night => {
    const { defaults, applyPatch } = window.model
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'moonbeamz', standalone: true, id: 'moonbeamz-test', playing: false })
    view.style.cssText = 'display:block;position:fixed;top:0;left:0;width:100vw;max-height:100dvh;overflow:auto;z-index:500'
    view.base = view.settings = applyPatch(defaults, night)
    view.time = 0
    view.readTime = () => view.time
    view.events = []
    view.apply = patch => { view.settings = view.base = applyPatch(view.base, patch) }
    // A feed that shows a picture whenever the glass asks for one.
    view.feeds = 0
    view.watchVideo = (canvas, scene) => {
      view.feeds++
      view.shot = scene.moonfall
      const draw = () => {
        const { across, down } = scene.cut()
        if (!across) return
        canvas.width = across
        canvas.height = down
        const c = canvas.getContext('2d')
        c.fillStyle = '#2a6f86'
        c.fillRect(0, 0, across, down)
        scene.drawn()
      }
      scene.refresh = draw
      draw()
      return () => { view.feeds--; delete scene.refresh }
    }
    for (const name of ['tune', 'pin-setting', 'map-lfo', 'route-amount', 'open-apps', 'open-section', 'open-input', 'open-mixer']) {
      view.addEventListener(name, ({ detail }) => {
        view.events.push([name, detail])
        if (name === 'tune') view.apply(detail)
        if (name === 'map-lfo') view.apply({ routes: { ...view.base.routes, [detail.key]: (view.base.routes[detail.key] ?? 0) ^ detail.bit } })
        if (name === 'route-amount') view.apply(window.model.editMapping(view.base, detail))
      })
    }
    document.body.append(view)
  }, night)
  const view = page.locator('#moonbeamz-test'), app = view.locator('moonbeamz-studio'), glass = app.locator('moon-glass')
  const read = key => view.evaluate((el, k) => el.base[k], key)
  const drain = () => view.evaluate(el => el.events.splice(0))
  const apply = patch => view.evaluate(async (el, changes) => { el.apply(changes); await el.updateComplete }, patch)
  const grip = id => glass.locator(`[data-grip=${id}]`)
  const slider = name => glass.getByRole('slider', { name, exact: true })
  const strip = () => app.locator('article').getAttribute('data-page')
  const key = name => app.getByRole('button', { name, exact: true })
  const meter = app.locator('.meter')
  const mark = () => app.locator('company-seal').first().isVisible()
  const picture = name => app.locator('moon-projection').evaluate((el, layer) => {
    const small = Object.assign(document.createElement('canvas'), { width: 64, height: 40 }), c = small.getContext('2d')
    c.drawImage(el.shadowRoot.querySelector(layer), 0, 0, 64, 40)
    return [...c.getImageData(0, 0, 64, 40).data]
  }, name)
  const differs = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0)
  try {
    await app.locator('moonfall-glass').waitFor()
    assert.deepEqual(await drain(), [], 'opening the app wrote to the scene')
    assert.equal(await view.evaluate(el => el.feeds), 1, 'one picture')
    assert.equal(await view.evaluate(el => el.shot), 'example', 'an example waterfall, never the running scene')
    const { owned, titles } = await page.evaluate(() => {
      const { instruments, controls } = window.model
      return { owned: instruments.moonbeamz.keys, titles: Object.fromEntries(instruments.moonbeamz.keys.map(k => [k, controls[k][0]])) }
    })

    // The states of the sky, drawn and named.
    const phase = () => app.locator('.phase').innerText(), notice = () => app.locator('.notice').innerText()
    assert.match(await phase(), /^Full moon 100\.0%$/)
    // The moon is drawn a little in each frame, at most twice a second.
    const settled = async () => {
      await page.waitForTimeout(700)
      await app.locator('moon-projection').evaluate(el => el.settled)
    }
    await settled()
    const full = await picture('.moon'), lit = await picture('.optics')
    for (const [patch, name] of [[{ moonPhase: 118 }, 'Waxing crescent'], [{ moonPhase: 180 }, 'New moon']]) {
      await apply(patch)
      assert.match(await phase(), new RegExp(name))
      await settled()
      assert.ok(differs(await picture('.moon'), full) > 3000, name + ' looks like a full moon')
    }
    assert.equal(differs(await picture('.optics'), await picture('.optics').then(a => a.map(() => 0))), 0, 'a new moon projects nothing')
    for (const [patch, reason] of [[{ moonPhase: 0, moonY: -8 }, 'Below horizon'], [{ moonY: 22, moon: 0 }, 'No moon'], [{ moon: 5, moonLight: 0 }, 'Moonlight off']]) {
      await apply(patch)
      assert.equal(await notice(), reason + ' · lunar effects idle')
      assert.equal(await app.locator('.moon').isVisible(), true)
      assert.equal(await app.locator('.moon[data-off]').count(), reason === 'Moonlight off' ? 0 : 1, reason)
    }
    await apply(night)
    await settled()
    assert.equal(await notice(), '')
    assert.equal(differs(await picture('.moon'), full) + differs(await picture('.optics'), lit), 0, 'the same sky draws the same picture')
    await drain()

    // Every grip moves its own settings, by hand and from the keyboard.
    for (const [name, id, level] of [
      ['Moonlight', 'light', 'moonLight'], ['Moon beams, right', 'beams', 'moonShafts'], ['Moonlit mist', 'mist', 'moonBeamMist'],
      ['Moonbow', 'bow', 'bowMoon'], ['Silver glint', 'glint', 'moonGlint'],
    ]) {
      const before = await read(level)
      await drag(page, grip(id).last(), 0, -50)
      assert.ok(await read(level) > before, name)
      assert.deepEqual([...new Set((await drain()).flatMap(([type, detail]) => type === 'tune' ? Object.keys(detail) : type))], [level])
      assert.equal(await strip(), 'rest', 'a drag leaves the strip alone')
      await slider(name).press('ArrowDown')
      assert.equal((await drain()).length, 1)
    }
    for (const [id, level] of [['mist', 'moonBeamMist'], ['bow', 'bowMoon'], ['glint', 'moonGlint']]) {
      const from = await read(level)
      await bend(page, grip(id))
      const values = (await drain()).filter(([type]) => type === 'tune').map(([, patch]) => patch[level])
      assert.ok(values.length && values.every(value => value > from), `${level} ${from} → ${values}`)
    }
    const spread = await read('moonBeamWidth'), [x0] = await center(grip('beams').first())
    await drag(page, grip('beams').first(), -40, 0)
    assert.ok(await read('moonBeamWidth') > spread, 'outward is wider on the left')
    assert.ok((await center(grip('beams').first()))[0] < x0 - 5, 'the diamond rides on the edge of the fan')
    await drag(page, grip('beams').last(), -30, 0)
    assert.ok(await read('moonBeamWidth') < 3)
    const glow = await read('moonCorona')
    await drag(page, grip('light'), 50, 0)
    assert.ok(await read('moonCorona') > glow)
    await drain()

    // A figure turns into a caret in its own place.
    const typed = async (where, name, value) => {
      await where.getByRole('button', { name: 'Edit value · ' + name }).click()
      const input = where.getByRole('textbox', { name: 'Exact value · ' + name })
      await input.fill(value)
      await input.press('Enter')
    }
    await grip('mist').click()
    assert.equal(await strip(), 'detail')
    await typed(glass.locator('[data-optic=mist]'), titles.moonBeamMist, '2.5')
    await typed(meter, titles.moonBeamMist, '1.75')
    assert.equal(await read('moonBeamMist'), 1.75)
    // The meter keeps one wheel when search or a scene cut changes its target.
    const trim = app.locator('trim-wheel input')
    const [wx, wy] = await center(trim)
    await page.mouse.move(wx, wy)
    await page.mouse.down()
    try {
      await page.mouse.move(wx + 20, wy)
      assert.equal(await trim.evaluate(el => el.hasAttribute('data-manual-hold')), true)
      await app.evaluate(studio => studio.reveal('moonBeamWidth'))
      assert.equal(await trim.evaluate(el => el.hasAttribute('data-manual-hold')), false)
      await drain()
      await page.mouse.move(wx + 45, wy)
      assert.deepEqual(await drain(), [], 'the old wheel does not turn a different trim')
    } finally {
      await page.mouse.up()
    }
    await trim.focus()
    await page.keyboard.down('ArrowLeft')
    try {
      assert.equal(await trim.evaluate(el => el.hasAttribute('data-manual-hold')), true)
      await view.evaluate(el => { el.owner = {} })
      await page.waitForFunction(input => !input.hasAttribute('data-manual-hold'), await trim.elementHandle())
      await drain()
      await page.keyboard.down('ArrowLeft')
      assert.deepEqual(await drain(), [], 'a repeated arrow cannot edit the next visit')
    } finally {
      await page.keyboard.up('ArrowLeft')
    }
    await app.evaluate(studio => studio.reveal('moonBeamMist'))
    await grip('mist').click()
    assert.equal(await strip(), 'rest', 'the same grip puts the strip away')

    // Each key on each rack: press, drag, wheel, and the way back.
    const seen = []
    for (const id of ['light', 'beams', 'mist', 'bow', 'glint']) {
      await grip(id).last().click()
      assert.ok(await mark(), 'the maker stays on the strip')
      for (const setting of await app.locator('.choices key-rack [data-setting]').evaluateAll(all => all.map(n => n.dataset.setting))) {
        seen.push(setting)
        const control = app.locator(`[data-key=${setting}]`)
        if (await control.getAttribute('aria-pressed') !== 'true') await control.click()
        assert.equal(await control.getAttribute('aria-pressed'), 'true', setting)
        const middle = await page.evaluate(k => { const [, lo, hi] = window.model.controls[k]; return Number(((lo + hi) / 2).toFixed(2)) }, setting)
        await typed(meter, titles[setting], String(middle))
        const from = await read(setting)
        await drag(page, control, 0, -30)
        assert.ok(await read(setting) > from, setting + ' key')
        const next = await read(setting)
        await drag(page, app.locator('trim-wheel'), -40, 0)
        assert.ok(await read(setting) < next, setting + ' wheel')
      }
      await page.keyboard.press('Escape')
      assert.equal(await strip(), 'rest')
    }
    assert.deepEqual(seen.sort(), [...owned].sort(), 'every setting has a key')
    await grip('light').click()
    await grip('moonRing').click()
    assert.equal(await app.locator('[data-key=moonRing]').getAttribute('aria-pressed'), 'true')
    await app.locator('[data-key=moonRing]').click()
    assert.equal(await strip(), 'rest', 'the chosen key again puts the strip away')
    await drain()

    // A hint bubble would cover the falls, on hover and on the focus after a tap.
    const tips = await page.evaluateHandle(() => document.body.appendChild(document.createElement('control-tip')))
    const bubble = () => tips.evaluate(el => !!el.shadowRoot.querySelector('tip-surface'))
    await grip('beams').last().hover()
    await page.waitForTimeout(700)
    assert.equal(await bubble(), false, 'no hint over the picture')
    await grip('mist').click()
    await page.keyboard.press('Tab')
    await page.waitForTimeout(700)
    assert.equal(await bubble(), false, 'no hint on focus')
    await page.keyboard.press('Escape')
    await tips.evaluate(el => el.remove())
    await drain()

    // Mapping and pinning with the ordinary buttons and popup.
    await grip('mist').click()
    await key('Map Moonlit mist').click()
    const routes = app.locator('parameter-routes')
    const socket = name => routes.getByRole('button', { name: `${name} · Moonlit mist` })
    for (const [name, bit] of [['LFO A', 1], ['LFO B', 2], ['LFO C', 4], ['LFO D', 8], ['Sidechain', 16]]) {
      if (bit === 16) await toggleSidechain(socket(name), 'moonBeamMist')
      else await socket(name).click()
      assert.equal((await read('routes')).moonBeamMist, bit)
      if (bit === 16) await toggleSidechain(socket(name), 'moonBeamMist')
      else {
        await socket(name).press('ArrowDown')
        assert.ok(await routes.locator('.amount').evaluate(box => box.matches(':popover-open')))
        await meter.waitFor()
        await app.getByRole('slider', { name: `${name} amount · Moonlit mist` }).press('ArrowLeft')
        assert.equal((await read('routeAmounts')).moonBeamMist[bit], .99)
        await app.getByRole('button', { name: 'Disconnect', exact: true }).click()
      }
      assert.equal((await read('routes')).moonBeamMist ?? 0, 0)
    }
    assert.equal(await routes.locator('.channels button').count(), 5, 'no buttons of its own')
    await routes.getByRole('button', { name: 'Pin Moonlit mist' }).click()
    await routes.getByRole('button', { name: 'Unpin Moonlit mist' }).click()
    assert.deepEqual((await drain()).filter(([name]) => name.startsWith('open') || name.startsWith('pin')), [['pin-setting', 'moonBeamMist'], ['pin-setting', 'moonBeamMist']])
    await key('Back').click()
    assert.equal(await strip(), 'detail')
    await page.keyboard.press('Escape')
    await apply({ routes: {} })
    await drain()

    // The shelf shows external values in place. Only local controls accept edits.
    for (const id of ['light', 'mist', 'bow', 'glint']) {
      await grip(id).last().click()
      await (id === 'light' ? app.locator('[data-key=source]') : app.locator('.jump')).click()
      assert.equal(await strip(), 'linked')
      assert.ok(await app.locator('.data > span[data-tip]').count() >= 2)
      for (const row of await app.locator('.data button').all()) {
        if (await strip() !== 'linked') await (id === 'light' ? app.locator('[data-key=source]') : app.locator('.jump')).click()
        await row.click()
      }
      if (await strip() !== 'rest') await page.keyboard.press('Escape')
      await view.evaluate(async el => { await el.updateComplete })
      if (await strip() !== 'rest') await key('Back').click()
    }
    await key('Moon from Orrery').click()
    assert.equal(await app.locator('.figures > span').count(), 5)
    assert.equal(await app.locator('.water > span').count(), 2)
    assert.equal(await app.locator('.figures button, .water button').count(), 0)
    assert.deepEqual(await drain(), [])
    assert.ok(await mark())
    await key('Moon from Orrery').click()
    assert.equal(await strip(), 'rest')

    // A print shows the light its preset gives, whatever Moonlight is now.
    const prints = async moonLight => {
      await apply({ moonLight })
      await app.locator('.presets').click()
      const drawn = await app.locator('preset-strip').evaluate(async el => {
        await el.updateComplete
        return [...el.shadowRoot.querySelectorAll('canvas')].map(canvas => [...canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data])
      })
      await app.locator('.presets').click()
      return drawn
    }
    const level = await read('moonLight'), usual = await prints(8)
    for (const moonLight of [0, 1, 12]) for (const [i, drawn] of (await prints(moonLight)).entries())
      assert.ok(differs(drawn, usual[i]) < drawn.length * .1, `print ${i + 1} at Moonlight ${moonLight}`)
    await apply({ moonLight: level })
    await drain()

    // Presets write this app's keys only.
    await app.locator('.presets').click()
    const before = JSON.parse(await view.evaluate(el => JSON.stringify(el.base)))
    await key('Copper Veil preset').click()
    const [[, patch], ...rest] = await drain()
    assert.deepEqual(Object.keys(patch).sort(), [...owned].sort())
    assert.deepEqual(rest, [])
    const after = JSON.parse(await view.evaluate(el => JSON.stringify(el.base)))
    for (const [k, v] of Object.entries(before)) if (!owned.includes(k)) assert.deepEqual(after[k], v, k)
    assert.match(await app.locator('.presets').innerText(), /02\s*Copper Veil/)
    await apply({ moonBeamReach: 2.2 })
    assert.match(await app.locator('.presets').innerText(), /Custom/)
    assert.equal(await key('Session').count(), 0)
    await key('Plain').click()
    assert.equal(await read('moonShafts'), 0)
    assert.match(await app.locator('.presets').innerText(), /Plain moonlight/)
    assert.equal(await strip(), 'presets')
    // A press on clear glass puts the strip away and changes nothing.
    await drain()
    const box = await glass.boundingBox()
    await page.mouse.click(box.x + box.width * .13, box.y + box.height * .4)
    assert.equal(await strip(), 'rest')
    assert.deepEqual(await drain(), [])

    const found = await page.evaluate(async keys => {
      const studio = document.querySelector('#moonbeamz-test').shadowRoot.querySelector('moonbeamz-studio'), missed = []
      for (const k of keys) if (!await studio.reveal(k) || studio.shadowRoot.activeElement?.localName !== 'key-rack') missed.push(k)
      return [missed, await studio.reveal('mist')]
    }, owned)
    assert.deepEqual(found, [[], false], 'search finds every key')
    await page.keyboard.press('Escape')

    // Modulation moves the picture and the meter prints the live value. It
    // stays out of the authored scene.
    await apply({ ...night, moonBeamWidth: 1, moonCorona: 0 })
    await drain()
    const still = await picture('.optics')
    await grip('light').click()
    await app.locator('[data-key=moonCorona]').click()
    await view.evaluate(async el => { el.settings = { ...el.base, moonCorona: 2.5 }; await el.updateComplete })
    await meter.getByText('2.50×').waitFor()
    assert.ok(differs(await picture('.optics'), still) > 300)
    assert.deepEqual(await drain(), [])
    await apply({})
    await page.keyboard.press('Escape')

    // Nothing spills or overlaps at any width, open or closed.
    for (const width of [1100, 940, 760, 640, 430, 390, 360]) {
      await page.setViewportSize({ width, height: 844 })
      await view.evaluate((el, w) => { el.style.height = w < 700 ? '100dvh' : '' }, width)
      for (const open of ['', 'detail', 'map', 'presets', 'orrery', 'linked']) {
        const issues = await app.evaluate(async (el, page) => {
          el.page = page
          await el.updateComplete
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
          const root = el.shadowRoot, deck = root.querySelector('.deck').getBoundingClientRect(), found = []
          const parts = [...root.querySelectorAll('.deck > :not(i, .choices), .choices > *')].filter(n => n.getClientRects().length)
          const boxes = parts.map(n => [n.className || n.localName, n.getBoundingClientRect()])
          for (const [name, r] of boxes) if (r.left < deck.left - 1 || r.right > deck.right + 1 || r.bottom > deck.bottom + 2) found.push(name + ' leaves the strip')
          for (const [i, [a, r]] of boxes.entries()) for (const [b, q] of boxes.slice(i + 1))
            if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1.5 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1.5) found.push(`${a} covers ${b}`)
          for (const n of root.querySelectorAll('.brand, .key, .data > *, .jump')) if (n.scrollWidth > n.clientWidth + 1) found.push(`${n.className || n.localName} is cut: ${n.textContent.trim()}`)
          if (el.scrollWidth > el.clientWidth + 1) found.push('studio')
          return found
        }, open)
        assert.deepEqual(issues, [], `${width} ${open || 'rest'}`)
      }
    }
    await view.evaluate(el => el.remove())
    assert.equal(await view.count(), 0)
    console.log('Moonbeamz sky states, grips, keys, mapping, readings, presets, live values and layout passed')
  } finally {
    await page.evaluate(() => document.querySelector('#moonbeamz-test')?.remove())
    await page.setViewportSize(size)
  }
}
