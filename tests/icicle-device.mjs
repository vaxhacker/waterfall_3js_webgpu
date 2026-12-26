import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

/** Drags the ice in the app window against the running simulation, through
 * the same .base and .settings split as the desktop. */
export async function checkIcicle(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#icicle-test')
  const role = (kind, name) => view.getByRole(kind, { name, exact: true })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const patch = values => view.evaluate((el, values) => el.set(values), values)
  /** What the badge says, with the reason for it. */
  const now = () => view.locator('icicle-studio .now').getAttribute('aria-label')
  /** The middle of a painted grip, from the layout the picture uses. */
  const grip = key => view.locator('icicle-studio').evaluate((el, key) => {
    const { layout, settings } = el, { chest, tipOf, halfOf, fraction } = window.model
    const box = el.shadowRoot.querySelector('article').getBoundingClientRect(), { rail, glass, falls, parts } = chest(layout.width, layout.height), { stem, belly } = falls
    const part = parts[key], along = ({ from, to }) => from + (to - from) * fraction(key, settings[key])
    const [x, y] = key === 'freeze' ? [along(rail), rail.y]
      : key === 'icicles' ? [glass.x + stem.x, glass.y + tipOf(falls, settings)]
      : key === 'left' ? [glass.x + belly.x - halfOf(falls, settings), glass.y + belly.y]
      : key === 'iceRidge' ? [glass.x + belly.x + halfOf(falls, settings), glass.y + belly.y]
      : part.kind === 'lever' ? [part.x, along(part)] : part.kind === 'slide' ? [along(part), part.y] : [part.x, part.y]
    return { x: box.x + x, y: box.y + y }
  }, key)
  const drag = async (key, dx, dy) => {
    const { x, y } = await grip(key)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
    const after = await grip(key)
    return [after.x - x, after.y - y]
  }
  /** Every setting that differs from the scene the test began with. */
  const changed = () => view.evaluate(el => Object.keys(el.base).filter(key => typeof el.base[key] !== 'object' && el.base[key] !== el.first[key]))
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, Simulation, liveSettings, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'icicle-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;z-index:9999'
    const first = { ...defaults, freeze: 45, airTemp: -12, iceHours: 4.1, icicles: 1.6, iceRidge: 1.1, iceGlaze: .8 }
    Object.assign(el, { standalone: true, app: 'icicle', base: first, first, sim: new Simulation(), edits: [], maps: [], readTime: () => el.sim.time })
    el.set = patch => {
      el.base = applyPatch(el.base, patch)
      el.settings = liveSettings(el.base, el.sim)
      el.playing = true
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', e => { el.edits.push(e.detail); el.set(e.detail) })
    el.addEventListener('map-lfo', e => el.maps.push(e.detail))
    el.set({})
    document.body.append(el)
  })
  try {
    await view.locator('ice-face').waitFor()
    const keys = await view.locator('icicle-studio').evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(dial => dial.param))
    assert.deepEqual(keys.sort(), await page.evaluate(() => [...window.model.instruments.icicle.keys].sort()))
    assert.equal(keys.length, 18)
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.equal(await view.locator('maker-mark').getAttribute('aria-label'), 'Waterfall Co.')
    // Cold exposure adds ice. Both amounts are on show.
    assert.equal(await role('button', 'Edit value · Frozen fraction').textContent().then(text => text.trim()), '45%')
    assert.equal(await now(), 'Now 52% frozen. 4.1 h at -12 °C added 7%')
    // A column keeps its water liquid. The badge still reads the ice.
    await patch({ iceColumn: 1, iceCone: .6 })
    assert.equal(await now(), 'Now 52% frozen. 4.1 h at -12 °C added 7%')
    // Its knobs rest where nothing can freeze, and say why.
    const knob = view.locator('.spot[data-key=iceCone] flow-slider')
    assert.equal(await knob.evaluate(el => el.idleHint), undefined)
    await patch({ liquid: 'Magma' })
    assert.equal(await knob.evaluate(el => el.idleHint), 'Lava and liquid metal don’t freeze.')
    assert.ok(await knob.locator('input').isDisabled())
    await patch({ liquid: 'Water', iceColumn: 0, iceCone: 0 })

    // Each painted grip follows the pointer and changes its own setting alone.
    const near = (value, target) => assert.ok(Math.abs(value - target) <= 5, `${value} vs ${target}`)
    near((await drag('freeze', 60, 0))[0], 60)
    assert.deepEqual(await changed(), ['freeze'])
    assert.ok(await base('freeze') > 45)
    await patch({ freeze: 45 })
    near((await drag('icicles', 0, 40))[1], 40)
    assert.deepEqual(await changed(), ['icicles'])
    assert.ok(await base('icicles') > 1.6)
    await patch({ icicles: 1.6 })
    near((await drag('iceRidge', 14, 0))[0], 14)
    assert.deepEqual(await changed(), ['iceRidge'])
    const wide = await base('iceRidge')
    near((await drag('left', 10, 0))[0], 10)
    assert.ok(await base('iceRidge') < wide)
    await patch({ iceRidge: 1.1 })
    near((await drag('iceHours', 0, -12))[1], -12)
    assert.deepEqual(await changed(), ['iceHours'])
    await patch({ iceHours: 4.1 })
    for (const [key, was] of [['translucency', 36], ['frost', 0], ['airTemp', -12]]) {
      await patch({ [key]: was })
      const others = await changed()
      await drag(key, 0, -20)
      assert.ok(await base(key) > was, key)
      assert.deepEqual((await changed()).filter(name => !others.includes(name)), others.includes(key) ? [] : [key])
      await view.evaluate((el, key) => el.set({ [key]: el.first[key] }), key)
    }

    // Keyboard, exact values, mapping and pins.
    await role('slider', 'Icicle length').press('ArrowUp')
    assert.equal(await base('icicles'), 1.65)
    await role('slider', 'Pool ice').press('Home')
    assert.equal(await base('iceGlaze'), 0)
    await role('button', 'Edit value · Ice transparency').click()
    await role('textbox', 'Exact value · Ice transparency').fill('100')
    await page.keyboard.press('Enter')
    assert.equal(await base('translucency'), 100)
    assert.deepEqual((await changed()).sort(), ['iceGlaze', 'icicles', 'translucency'])
    // One strip carries the routes and the pin of the control last touched.
    const strip = () => view.locator('icicle-studio .strip strong').textContent()
    assert.equal(await strip(), 'Ice transparency')
    await role('slider', 'Frozen fraction').focus()
    assert.equal(await strip(), 'Frozen fraction')
    await role('button', 'LFO A · Frozen fraction').click()
    await toggleSidechain(role('button', 'Sidechain · Frozen fraction'))
    assert.deepEqual(await view.evaluate(el => el.maps.map(map => [map.key, map.bit])), [['freeze', 1], ['freeze', 16]])
    await role('button', 'Pin Frozen fraction').click()
    await role('button', 'Unpin Frozen fraction').click()
    await role('button', 'Pin Frozen fraction').waitFor()
    for (const key of await page.evaluate(() => window.model.instruments.icicle.keys)) {
      await view.locator(`icicle-studio .spot[data-key=${key}] input[type=range]`).focus()
      assert.equal(await view.locator('icicle-studio .strip parameter-routes').evaluate(el => el.param), key)
      assert.equal(await view.locator('icicle-studio .strip [part~=socket]').count(), 5, key)
    }
    await patch({ iceGlaze: .8 })

    // No ice, exposure that freezes on its own, and thaw.
    await patch({ freeze: 0, iceHours: 0 })
    assert.equal(await now(), 'Now 0% frozen. No cold exposure')
    await patch({ iceHours: 4.1 })
    assert.match(await now(), /^Now 25% frozen\. .* alone freezes 25%/)
    await patch({ freeze: 60, airTemp: 5 })
    assert.match(await now(), /melted/)
    await patch({ freeze: 100, airTemp: -12 })
    assert.match(await now(), /^Now 100%/)

    // The water beats while it runs. A face that cannot be seen, or has
    // nothing moving on it, paints nothing and catches up when it returns.
    const paints = action => view.locator('ice-face').evaluate(async (face, action) => {
      const { layer } = face, view = face.getRootNode().host.getRootNode().host, wait = ms => new Promise(done => setTimeout(done, ms))
      if (action.set) view.set(action.set)
      if (action.hide) view.style.display = 'none'
      await wait(700)
      const names = []
      face.layer = function (name, paint, key) { return layer.call(this, name, ctx => { names.push(name); paint(ctx) }, key) }
      if (action.hide) view.set(action.hide)
      await wait(400)
      const away = names.splice(0)
      if (action.hide) view.style.display = 'block'
      await wait(400)
      delete face.layer
      return [away, names]
    }, action)
    const [running] = await paints({ set: { freeze: 40, iceDrip: 1, riverEnabled: true } })
    assert.ok(running.filter(name => name === 'running').length > 2, running.join())
    const [away, back] = await paints({ hide: { freeze: 55, frost: 90 } })
    assert.deepEqual(away, [])
    for (const name of ['running', 'blades', 'glass', 'grips']) assert.ok(back.includes(name), name)
    assert.deepEqual((await paints({ set: { flow: 0, iceDrip: 0, riverEnabled: false } }))[0], [])

    // At a phone's width every name and value stays on the face.
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate(el => { el.style.width = '360px' })
    await patch({ freeze: 50 })
    for (const icicles of [0, 1.5, 3]) for (const iceRidge of [.25, 2.5]) {
      await patch({ icicles, iceRidge })
      assert.deepEqual(await view.locator('icicle-studio').evaluate(el => {
        const face = el.shadowRoot.querySelector('article').getBoundingClientRect()
        return [...el.shadowRoot.querySelectorAll('flow-slider')].filter(dial => [...dial.shadowRoot.querySelectorAll('label, precise-value')].some(item => {
          const box = item.getBoundingClientRect()
          return !box.width || box.left < face.left || box.right > face.right || box.bottom > face.bottom
        })).map(dial => dial.param)
      }), [], `${icicles} ${iceRidge}`)
    }
    // A jump from Explorer rings one control, with its name and value inside.
    await page.evaluate(() => window.model.ringJump(true))
    for (const width of [360, 640]) {
      await page.setViewportSize({ width: width + 60, height: 860 })
      await view.evaluate((el, width) => { el.style.width = `${width}px` }, width)
      await page.waitForTimeout(200)
      for (const key of await page.evaluate(() => window.model.instruments.icicle.keys)) {
        assert.equal(await view.locator('icicle-studio').evaluate((el, key) => window.model.revealSetting(el, key), key), true, key)
        const outside = await view.locator(`icicle-studio .spot[data-key=${key}]`).evaluate(spot => {
          const slider = spot.querySelector('flow-slider').shadowRoot, ring = document.querySelector('setting-spotlight').getBoundingClientRect()
          return { tall: ring.height, out: ['label', 'precise-value'].filter(part => {
            const box = slider.querySelector(part).getBoundingClientRect()
            return box.left < ring.left || box.right > ring.right || box.top < ring.top || box.bottom > ring.bottom
          }) }
        })
        assert.deepEqual(outside.out, [], `${key} at ${width}`)
        assert.ok(outside.tall < 220, `${key} at ${width}: ${outside.tall}`)
      }
    }
  } finally {
    await view.evaluate(el => el.remove())
    await page.evaluate(() => {
      window.model.ringJump(false)
      document.querySelector('setting-spotlight')?.remove()
    })
    if (viewport) await page.setViewportSize(viewport)
  }
}
