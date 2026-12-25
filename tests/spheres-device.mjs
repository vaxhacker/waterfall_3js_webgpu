import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

/** Works the sleeve against the running simulation, through the same .base
 * and .settings split as the desktop. */
export async function checkSpheres(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#spheres-test'), studio = view.locator('spheres-studio')
  const role = (kind, name) => view.getByRole(kind, { name, exact: true })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const patch = values => view.evaluate((el, values) => el.set(values), values)
  const changed = () => view.evaluate(el => Object.keys(el.base).filter(key => typeof el.base[key] !== 'object' && el.base[key] !== el.first[key]))
  const strip = () => studio.locator('.strip strong').textContent()
  const frames = () => studio.locator('record-sleeve').evaluate(el => el.painter?.frames ?? 0)
  const settle = () => page.waitForTimeout(140)
  /** Wait until the picture has settled. */
  const rest = () => studio.locator('record-sleeve').evaluate(async el => {
    for (let same = 0, was = ''; same < 4;) {
      await new Promise(resolve => setTimeout(resolve, 60))
      const now = JSON.stringify(el.frame)
      same = now === was ? same + 1 : 0
      was = now
    }
    return el.frame
  })
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, Simulation, liveSettings, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'spheres-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;z-index:9999'
    const sim = new Simulation(), first = { ...defaults, riverEnabled: false }
    Object.assign(el, { standalone: true, app: 'spheres', base: first, first, sim, edits: [], maps: [], readSpheres: () => sim })
    el.set = patch => {
      el.base = applyPatch(el.base, patch)
      el.settings = liveSettings(el.base, sim)
      el.playing = true
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', e => { el.edits.push(e.detail); el.set(e.detail) })
    el.addEventListener('map-lfo', e => el.maps.push(e.detail))
    el.set({})
    document.body.append(el)
  })
  try {
    // An empty scene shows the bare sleeve. Adding goes through the count.
    await studio.locator('.empty').waitFor()
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.equal(await studio.locator('orb-stop').count(), 0)

    // An LFO, a macro or a tour can bring spheres into an empty scene. The
    // picture reads other live values itself, without a redraw of the controls.
    await role('slider', 'Sphere radius').focus()
    const live = values => studio.evaluate(async (el, values) => {
      const view = el.getRootNode().host
      view.settings = { ...view.base, ...values }
      await view.updateComplete
      await el.updateComplete
      return [!!el.renderRoot.querySelector('.empty'), el.renderRoot.querySelectorAll('orb-stop').length, el.renders]
    }, values)
    await studio.evaluate(el => {
      const render = el.render
      el.renders = 0
      el.render = () => { el.renders++; return render.call(el) }
    })
    assert.deepEqual(await live({ orbCount: 3 }), [false, 3, 1])
    assert.deepEqual(await live({ orbCount: 4, orbHue: 200 }), [false, 3, 1])
    assert.deepEqual(await live({ orbCount: 0, orbHue: 200 }), [true, 0, 2])
    assert.equal(await view.evaluate(el => el.edits.length), 0)

    await role('button', 'Add the first sphere').click()
    assert.deepEqual(await view.evaluate(el => el.edits), [{ orbCount: 1 }])
    await studio.locator('orb-stop.centre .stop').waitFor()
    assert.equal(await studio.locator('maker-mark').getAttribute('aria-label'), 'Waterfall Co.')

    // Every setting has a control on the line of the index that search opens.
    const keys = await page.evaluate(() => [...window.model.instruments.spheres.keys])
    assert.equal(keys.length, 79)
    const lines = studio.locator('nav button'), seen = []
    assert.equal(await lines.count(), 11)
    for (let i = 0; i < 11; i++) {
      await lines.nth(i).click()
      const shown = await studio.locator('section').evaluate(el => [...el.querySelectorAll('flow-slider')].map(row => row.param))
      assert.equal(String(shown.length), await lines.nth(i).locator('b').textContent())
      const fits = await studio.evaluate(el => el.shadowRoot.querySelector('section').getBoundingClientRect().bottom <= el.shadowRoot.querySelector('.strip').getBoundingClientRect().top + 1)
      assert.ok(fits, `Line ${i + 1} runs into the strip`)
      seen.push(...shown)
    }
    assert.deepEqual(seen.sort(), keys.sort())
    for (const key of ['orbRipple', 'orbCaustic', 'orbCount', 'orbDrain']) {
      assert.ok(await studio.evaluate((el, key) => el.reveal(key), key), key)
      assert.equal(await studio.evaluate(el => el.shadowRoot.activeElement?.param), key)
      assert.equal(await studio.locator('.strip parameter-routes').evaluate(el => el.param), key)
    }
    assert.equal(await studio.evaluate(el => el.reveal('flow')), false)

    // Each stop moves its own settings and follows the pointer.
    await patch({ orbDrift: 0, orbPulse: 0, orbElastic: 0, orbOrbit: 0 })
    const known = await changed()
    const pull = async (name, dx, dy) => {
      await rest()
      const stop = studio.locator(`orb-stop.${name} .stop`), from = await stop.boundingBox()
      await page.mouse.move(from.x + 10, from.y + 10)
      await page.mouse.down()
      await page.mouse.move(from.x + 10 + dx, from.y + 10 + dy, { steps: 4 })
      await settle()
      const to = await stop.boundingBox()
      await page.mouse.up()
      return [to.x - from.x, to.y - from.y]
    }
    const near = (value, target) => assert.ok(Math.abs(value - target) <= 4, `${value} vs ${target}`)
    const fresh = async () => (await changed()).filter(key => !known.includes(key)).sort()
    near((await pull('stretch', 0, -30))[1], -30)
    assert.deepEqual(await fresh(), ['orbStretch'])
    assert.ok(await base('orbStretch') > 1.1)
    await patch({ orbStretch: 1 })
    const middle = await rest(), [across, up] = await pull('centre', 24, -20)
    near(across, 24)
    near(up, -20)
    assert.deepEqual(await fresh(), ['orbX', 'orbY'])
    // Let go, the group stays there.
    const put = await rest()
    near(put.x, middle.x + 24)
    near(put.y, middle.y - 20)
    near(put.scale, middle.scale)
    assert.ok(await base('orbX') > 0 && await base('orbY') > 2.7)
    await patch({ orbX: 0, orbY: 2.7 })
    const outward = await studio.locator('orb-stop.tether').evaluate(el => el.hasAttribute('data-back') ? -1 : 1)
    near((await pull('tether', 14 * outward, 0))[0], 14 * outward)
    assert.deepEqual(await fresh(), ['orbTether'])
    assert.ok(await base('orbTether') > 1.14)
    await patch({ orbTether: 1.14 })

    // Escape puts a drag back. Arrows and typed values are exact.
    const held = await studio.locator('orb-stop.centre .stop').boundingBox()
    await page.mouse.move(held.x + 10, held.y + 10)
    await page.mouse.down()
    await page.mouse.move(held.x + 50, held.y - 20)
    assert.notEqual(await base('orbX'), 0)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual([await base('orbX'), await base('orbY')], [0, 2.7])
    await role('slider', 'Sphere height, on the picture').press('ArrowUp')
    await role('slider', 'Sphere height, on the picture').press('Shift+ArrowRight')
    assert.deepEqual([await base('orbX'), await base('orbY')], [.1, 2.71])
    await role('button', 'Edit value · Tether frequency, on the picture').click()
    await role('textbox', 'Exact value · Tether frequency, on the picture').fill('2.5')
    await page.keyboard.press('Enter')
    assert.equal(await base('orbTether'), 2.5)
    assert.equal(await strip(), 'Tether frequency')
    await lines.nth(0).click()
    await role('button', 'More · Satellite beads').click()
    await role('slider', 'Satellite beads').press('ArrowRight')
    assert.equal(await base('orbSatellites'), 2)
    assert.equal(await strip(), 'Satellite beads')
    await role('button', 'LFO B · Satellite beads').click()
    await toggleSidechain(role('button', 'Sidechain · Satellite beads'))
    assert.deepEqual(await view.evaluate(el => el.maps.map(map => [map.key, map.bit])), [['orbSatellites', 2], ['orbSatellites', 16]])
    await role('button', 'Pin Satellite beads').click()
    await role('button', 'Unpin Satellite beads').click()

    // The slider moves the group and nothing else. The River button also opens
    // the channel, and says so. Lip leaves it open.
    await role('slider', 'Anchor blend').press('End')
    assert.deepEqual([await base('orbAnchor'), await base('riverEnabled')], [2, false])
    assert.match(await role('button', 'River').getAttribute('data-tip'), /^Enable the river/)
    await role('slider', 'Across channel, on the picture').press('ArrowRight')
    assert.equal(await base('orbAcross'), .1)
    await role('button', 'Pool').click()
    await role('button', 'River').click()
    assert.deepEqual([await base('orbAnchor'), await base('riverEnabled')], [2, true])
    await role('button', 'Lip').click()
    assert.deepEqual([await base('orbAnchor'), await base('riverEnabled')], [1, true])
    await role('button', 'Pool').click()

    // The bank's own presets.
    const presets = studio.locator('preset-picker select')
    await presets.selectOption('Glass torus')
    assert.deepEqual([await base('orbRibbons'), await base('orbHalfTurns')], [1, 0])

    // Paint only when something on the sleeve is different.
    if (await studio.locator('record-sleeve canvas').count()) {
      await patch({ orbRipple: 0, orbShimmer: 0 })
      await rest()
      const still = await frames()
      await page.waitForTimeout(400)
      assert.equal(await frames(), still)
      await patch({ orbMirror: .8 })
      await page.waitForTimeout(200)
      assert.ok(await frames() > still)
      await view.evaluate(el => { el.style.display = 'none' })
      await patch({ orbMirror: .2 })
      await page.waitForTimeout(200)
      const hidden = await frames()
      await page.waitForTimeout(300)
      assert.equal(await frames(), hidden)
      await view.evaluate(el => { el.style.display = 'block' })
    } else console.log('Spheres: no WebGL here, so the picture itself was not checked')

    // The app list's picture is painted once, then waits for a new setting.
    if (await studio.locator('record-sleeve canvas').count()) {
      const painted = await page.evaluate(async () => {
        const full = document.querySelector('#spheres-test'), el = document.createElement('instrument-view')
        el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;z-index:10000'
        Object.assign(el, { app: 'spheres', base: full.base, settings: full.settings, readSpheres: full.readSpheres })
        document.body.append(el)
        await el.updateComplete
        const sleeve = () => el.shadowRoot.querySelector('spheres-studio').shadowRoot.querySelector('record-sleeve')
        for (let i = 0; i < 100 && !sleeve()?.painter?.frames; i++) await new Promise(resolve => setTimeout(resolve, 50))
        const first = sleeve().painter?.frames
        await new Promise(resolve => setTimeout(resolve, 400))
        const frames = [first, sleeve().painter?.frames]
        el.remove()
        return frames
      })
      assert.ok(painted[0] > 0)
      assert.ok(painted[1] <= painted[0] + 1, `${painted}`)
    }

    // A phone shows one name at a time, and a list for the index.
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate(el => { el.style.width = '374px' })
    await studio.locator('.pick select').selectOption({ index: 5 })
    assert.equal(await studio.locator('section flow-slider').count(), 10)
    await role('slider', 'Vertical stretch, on the picture').focus()
    assert.equal(await studio.locator('orb-stop .note:visible').count(), 1)
  } finally {
    await view.evaluate(el => el.remove())
    await page.setViewportSize(viewport)
  }
}
