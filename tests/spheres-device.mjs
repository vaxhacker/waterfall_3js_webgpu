import { checkSidechain } from './sidechain-controls.mjs'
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
  const button = name => role('button', name)
  const choose = name => button(name).click()
  const picture = async name => {
    if (!process.env.SPHERES_PICTURES || !await studio.locator('record-sleeve canvas').count()) return
    await page.mouse.move(page.viewportSize().width - 1, 350)
    await settle()
    await studio.screenshot({ path: process.env.SPHERES_PICTURES + '/' + name + '.png' })
  }
  /** Wait until the picture has settled. */
  const rest = () => studio.locator('record-sleeve').evaluate(async el => {
    for (let same = 0, was = '', tries = 0; same < 4; tries++) {
      if (tries > 140) throw new Error('Spheres frame did not settle')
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

    assert.equal(await button('Place').getAttribute('aria-pressed'), 'true')
    assert.equal(await studio.locator('.choices button').count(), 9)
    assert.equal(await button('Remove sphere').isDisabled(), true)
    await choose('Drips')
    await choose('Off')
    assert.equal(await base('orbCount'), 0)
    await view.evaluate(el => { el.edits.length = 0 })
    await choose('Dials')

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
    assert.deepEqual(await live({ orbCount: 3 }), [false, 2, 1])
    assert.deepEqual(await live({ orbCount: 4, orbHue: 200 }), [false, 2, 1])
    assert.deepEqual(await live({ orbCount: 0, orbHue: 200 }), [true, 0, 2])
    assert.equal(await view.evaluate(el => el.edits.length), 0)

    await role('button', 'Add the first sphere').click()
    assert.equal(await base('orbCount'), 1)
    assert.equal(await view.evaluate(el => el.edits.length), 1)
    assert.equal(await base('riverEnabled'), false)
    await studio.locator('orb-stop.stretch .stop').waitFor()
    assert.equal(await studio.locator('orb-stop.centre').count(), 0)
    assert.equal(await studio.locator('maker-mark').getAttribute('aria-label'), 'Waterfall Co.')

    // Every setting has a control on the line of the index that search opens.
    const keys = await page.evaluate(() => [...window.model.instruments.spheres.keys])
    assert.equal(keys.length, 83)
    const lines = studio.locator('nav button'), seen = []
    assert.equal(await lines.count(), 11)
    for (let i = 0; i < 11; i++) {
      await lines.nth(i).click()
      const shown = await studio.locator('section').evaluate(el => [...el.querySelectorAll('[data-key]')].map(row => row.dataset.key))
      assert.equal(String(shown.length), await lines.nth(i).locator('b').textContent())
      assert.equal(await lines.nth(i).getAttribute('aria-label'), await studio.locator('section').getAttribute('aria-label'))
      assert.ok(await lines.nth(i).getAttribute('aria-description'))
      assert.equal(await studio.locator('.sw button:not([aria-description]), .sw button[tabindex="-1"]').count(), 0)
      const fits = await studio.evaluate(el => el.shadowRoot.querySelector('section').getBoundingClientRect().bottom <= el.shadowRoot.querySelector('.strip').getBoundingClientRect().top + 1)
      assert.ok(fits, `Line ${i + 1} runs into the strip`)
      seen.push(...shown)
    }
    assert.deepEqual(seen.sort(), keys.sort())
    for (const key of ['orbRipple', 'orbCaustic', 'orbCount', 'orbDrain', 'orbSpikes', 'orbMorph', 'orbMorphHz', 'orbSpikeCount']) {
      assert.ok(await studio.evaluate((el, key) => el.reveal(key), key), key)
      assert.equal(await studio.evaluate(el => el.shadowRoot.activeElement?.param), key)
      assert.equal(await studio.locator('.strip parameter-routes').evaluate(el => el.param), key)
    }
    for (const key of ['orbX', 'orbY', 'orbZ', 'orbAnchor', 'orbClear', 'orbAlong', 'orbAcross']) {
      assert.ok(await studio.evaluate((el, key) => el.reveal(key), key))
      assert.equal(await studio.evaluate(el => el.shadowRoot.activeElement?.dataset.setting), key)
      assert.equal(await studio.locator('.strip parameter-routes').evaluate(el => el.param), key)
      assert.equal(await studio.locator('flow-slider[data-key="' + key + '"]').count(), 0)
    }
    assert.equal(await studio.evaluate(el => el.reveal('flow')), false)
    await picture('dials')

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
    const outward = await studio.locator('orb-stop.tether').evaluate(el => el.hasAttribute('data-back') ? -1 : 1)
    near((await pull('tether', 14 * outward, 0))[0], 14 * outward)
    assert.deepEqual(await fresh(), ['orbTether'])
    assert.ok(await base('orbTether') > 1.14)
    await patch({ orbTether: 1.14 })

    // Escape puts a drag back. Arrows and typed values are exact.
    const stretch = 'Vertical stretch, on the picture'
    const held = await studio.locator('orb-stop.stretch .stop').boundingBox()
    await page.mouse.move(held.x + 10, held.y + 10)
    await page.mouse.down()
    await page.mouse.move(held.x + 10, held.y - 15)
    assert.notEqual(await base('orbStretch'), 1)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await base('orbStretch'), 1)
    await role('slider', stretch).press('ArrowUp')
    assert.ok(await base('orbStretch') > 1)
    await patch({ orbStretch: 1 })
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
    await checkSidechain(role('button', 'Sidechain · Satellite beads'), 'orbSatellites')
    assert.deepEqual(await view.evaluate(el => el.maps.map(map => [map.key, map.bit])), [['orbSatellites', 2]])
    await role('button', 'Pin Satellite beads').click()
    await role('button', 'Unpin Satellite beads').click()

    // Placement is a single named edit. Selecting it with the keyboard or
    // clicking it again is deterministic. Only upstream enables the river.
    await choose('Place')
    assert.equal(await studio.locator('orb-stop').count(), 0)
    const before = await view.evaluate(el => el.edits.length)
    await button('Left bank').press('Enter')
    const left = await base('orbX')
    assert.equal(await view.evaluate(el => el.edits.length), before + 1)
    await choose('Right bank')
    assert.ok(await base('orbX') > left)
    await choose('Left bank')
    assert.equal(await base('orbX'), left)
    await choose('Skim')
    const low = await base('orbY')
    await choose('High mist')
    assert.ok(await base('orbY') > low)
    await choose('Spray')
    await choose('Pool')
    await choose('Auto place')
    assert.equal(await base('riverEnabled'), false)
    assert.match(await button('Bend').getAttribute('aria-description'), /Turns on the river/)
    await choose('Bend')
    assert.deepEqual([await base('orbAnchor'), await base('riverEnabled')], [2, true])
    const bend = await base('orbAlong')
    await choose('Source')
    assert.ok(await base('orbAlong') > bend)
    await choose('Lip')
    assert.deepEqual([await base('orbAnchor'), await base('riverEnabled')], [1, true])
    await choose('Pool')
    await choose('Add sphere')
    assert.equal(await base('orbCount'), 2)
    await rest()
    await picture('place')
    await choose('Remove sphere')
    assert.equal(await base('orbCount'), 1)

    await patch({ orbMirror: .77, orbHue: 93, orbDrip: 2.5 })
    await choose('Motion')
    for (const name of ['Still', 'Float', 'Breathe', 'Sway', 'Bob', 'Tumble', 'Swarm', 'Reverse', 'Orbit']) {
      await choose(name)
      assert.equal(await button(name).getAttribute('aria-pressed'), 'true', name)
      assert.deepEqual([await base('orbCount'), await base('orbMirror'), await base('orbHue'), await base('orbDrip')], [1, .77, 93, 2.5])
    }
    assert.equal(await base('orbLead'), 0)
    assert.ok(await base('orbOrbit') > 0)
    await rest()
    await picture('motion')
    await choose('Shape')
    const kept = ['orbCount', 'orbX', 'orbY', 'orbZ', 'orbOrbit', 'orbMirror', 'orbHue', 'orbDrip']
    const arrangement = () => view.evaluate((el, keys) => keys.map(key => el.base[key]), kept)
    const beforeShape = await arrangement()
    for (const name of ['Sphere', 'Spikes', 'Alien', 'Crown', 'Möbius', 'Torus']) {
      await choose(name)
      assert.equal(await button(name).getAttribute('aria-pressed'), 'true', name)
      assert.deepEqual(await arrangement(), beforeShape)
      if (name === 'Alien') assert.ok(await base('orbMorphHz') > 0 && await base('orbSpikes') === 100)
      if (['Spikes', 'Crown', 'Torus'].includes(name)) {
        await rest()
        await picture(`shape-${name}`)
      }
    }
    await choose('Loop')
    assert.equal(await base('orbMorphHz'), 0)
    await role('slider', 'Morph amount').press('ArrowLeft')
    assert.equal(await base('orbMorph'), 99)
    await role('slider', 'Spike length').press('ArrowRight')
    assert.equal(await base('orbSpikes'), 1)
    await choose('Loop')
    assert.equal(await button('Loop').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await arrangement(), beforeShape)
    await patch({ orbCount: 2 })
    const beforeInspect = await view.evaluate(el => el.edits.length)
    await choose('Inspect')
    const panel = studio.locator('sphere-inspector')
    await panel.locator('.scope').waitFor()
    await choose('Next form')
    await choose('Previous form')
    await choose('Position')
    await choose('Size')
    await choose('Surface')
    const startTime = await view.evaluate(el => el.sim.time)
    for (let i = 1; i <= 12; i++) {
      await view.evaluate((el, time) => { el.sim.time = time }, startTime + i / 2)
      await settle()
    }
    assert.equal(await panel.locator('polyline').count(), 3)
    assert.ok(await panel.locator('polyline').first().evaluate(el => el.points.length > 2))
    assert.equal(await view.evaluate(el => el.edits.length), beforeInspect)
    await picture('inspect')
    await view.evaluate((el, time) => { el.sim.time = time }, startTime)
    await patch({ orbCount: beforeShape[0] })
    await choose('Shape')
    await choose('Sphere')
    assert.deepEqual([await base('orbRibbons'), await base('orbSpikes'), await base('orbMorphHz')], [0, 0, 0])
    await choose('Drips')
    for (const name of ['Off', 'Dew', 'Drops', 'Rain', 'Pour', 'Threads']) {
      await choose(name)
      assert.equal(await button(name).getAttribute('aria-pressed'), 'true', name)
      assert.equal(await base('orbDrip') > 0, name !== 'Off')
      assert.ok(await base('orbOrbit') > 0)
    }
    const rate = await base('orbDrip')
    await role('slider', 'Drip rate').press('ArrowRight')
    assert.ok(await base('orbDrip') > rate)
    assert.equal(await studio.locator('.quick header span').textContent(), 'Custom')
    assert.equal(await strip(), 'Drip rate')

    // The bank's own presets.
    const presets = studio.locator('preset-picker select')
    await presets.selectOption('Glass torus')
    assert.deepEqual([await base('orbRibbons'), await base('orbHalfTurns')], [1, 0])

    await choose('Threads')
    await view.evaluate(el => { el.sim.spheres.dripPhase = 1.88 })
    await rest()
    await picture('drips')
    assert.ok(await studio.locator('record-sleeve').evaluate(el => el.field.hung > 0))

    // Paint only when something on the sleeve is different.
    if (await studio.locator('record-sleeve canvas').count()) {
      await patch({ orbRipple: 0, orbShimmer: 0, orbDrip: 0, orbBandYaw: 0 })
      await rest()
      const still = await frames()
      await page.waitForTimeout(400)
      assert.equal(await frames(), still)
      await patch({ orbBandYaw: 45 })
      await rest()
      const turned = await frames()
      assert.ok(turned > still, 'turning a paused torus repaints the sleeve')
      await patch({ orbMirror: .8 })
      await page.waitForTimeout(200)
      assert.ok(await frames() > turned)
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
    await choose('Place')
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await button('Left bank').tap()
      const x = await base('orbX')
      await button('Right bank').tap()
      assert.ok(await base('orbX') > x)
      await button('Motion').tap()
      await button('Breathe').tap()
      await button('Shape').tap()
      await button('Crown').tap()
      assert.equal(await base('orbSpikes'), 100)
      await button('Loop').tap()
      assert.ok(await base('orbMorphHz') > 0)
      await rest()
      await picture('phone-crown')
      await button('Inspect').tap()
      await studio.locator('sphere-inspector .scope').waitFor()
      await picture('phone-inspect')
      await button('Shape').tap()
      await button('Sphere').tap()
      assert.ok(await base('orbPulse') > 0)
      await button('Place').tap()
    }
    await choose('Pool')
    await rest()
    await picture('phone-place')
    for (const width of [304, 344, 374, 505, 570, 640]) {
      await page.setViewportSize({ width: width + 16, height: 644 })
      await view.evaluate((el, width) => { el.style.width = width + 'px' }, width)
      if (width === 304) {
        await choose('Shape')
        await picture('narrow-shape')
        await choose('Inspect')
        await panel.locator('.scope').waitFor()
        await picture('narrow-inspect')
        assert.ok(await panel.evaluate(el => {
          const box = el.getBoundingClientRect()
          return [...el.shadowRoot.querySelectorAll('button, output, .scope')].every(node => {
            const r = node.getBoundingClientRect()
            return r.left >= box.left && r.right <= box.right && r.bottom <= box.bottom + 1
          })
        }), 'measurements clear the count and presets')
      }
      for (const mode of ['Place', 'Shape', 'Motion', 'Drips']) {
        await choose(mode)
        await settle()
        const problems = await studio.evaluate(el => {
          const root = el.shadowRoot, box = node => node.getBoundingClientRect()
          const sheet = box(root.querySelector('article')), footer = box(root.querySelector('.presets'))
          return [...root.querySelectorAll('.quick button, .quick flow-slider')].filter(node => {
            const r = box(node)
            return r.right > sheet.right + 1 || r.left < sheet.left || r.bottom > footer.top + 1 ||
              node.scrollWidth > node.clientWidth + 1 || (node.closest('.choices') && r.height < 40)
          }).map(node => node.getAttribute('aria-label') ?? node.dataset.key ?? node.innerText)
        })
        assert.deepEqual(problems, [], mode + ' ' + width)
      }
    }
    await page.setViewportSize({ width: 320, height: 700 })
    await view.evaluate(el => { el.style.width = '304px' })
    await choose('Dials')
    const overlap = await studio.evaluate(async el => {
      const lost = []
      for (let i = 0; i < 11; i++) {
        el.page = i
        await el.updateComplete
        for (const row of el.shadowRoot.querySelectorAll('section flow-slider')) {
          const label = row.shadowRoot.querySelector('label span')
          const control = row.querySelector('.sw') ?? row.shadowRoot.querySelector('precise-value')
          if (label.getBoundingClientRect().right > control.getBoundingClientRect().left + 1) lost.push(row.param)
        }
      }
      return lost
    })
    assert.deepEqual(overlap, [], 'narrow dial labels clear the count buttons and values')
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate(el => { el.style.width = '374px' })
    await choose('Dials')
    assert.ok(await studio.locator('.pick select').getAttribute('aria-description'))
    await studio.locator('.pick select').selectOption({ index: 5 })
    assert.equal(await studio.locator('section flow-slider').count(), 10)
    await role('slider', 'Vertical stretch, on the picture').focus()
    assert.equal(await studio.locator('orb-stop .note:visible').count(), 1)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await rest()
      const client = await page.context().newCDPSession(page)
      try {
        const box = await studio.locator('orb-stop.stretch .stop').boundingBox()
        const x = box.x + box.width / 2, y = box.y + box.height / 2
        const start = await base('orbStretch')
        const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
        await touch('touchStart', [{ x, y }])
        await touch('touchMove', [{ x, y: y - 24 }])
        await touch('touchEnd', [])
        assert.ok(await base('orbStretch') > start, 'touch drag stretches the form')
        assert.deepEqual(await view.evaluate(el => Object.keys(el.edits.at(-1))), ['orbStretch'])
        await patch({ orbStretch: start })
      } finally {
        await client.detach()
      }
    }
    await choose('Remove sphere')
    await studio.locator('.empty').waitFor()
    await choose('Motion')
    await choose('Bob')
    assert.equal(await base('orbCount'), 1)
    assert.ok(await base('orbHeight') > await base('orbWidth'))

    // A phone shot can be too narrow for an existing ring. Auto never
    // resizes the artwork. Only the separate Fit group command may do so.
    await patch({ orbCount: 9, orbSatellites: 0, orbRadius: 2.2, orbWidth: 6, orbHeight: 2, orbDepth: 1,
      orbDrift: .08, orbOrbit: .1, orbLead: 0, orbAnchor: 0, orbStretch: 1, orbRoll: 0, orbYaw: 0,
      orbRibbons: 0, orbRing: 1, orbElastic: 0, orbPulse: 0, orbSpread: 0 })
    const shot = await view.evaluate(el => {
      const rig = new window.model.CameraRig()
      rig.frame(el.base)
      rig.arrival = el.base.settle
      rig.reducedMotion = true
      rig.update(390 / 844, el.base.fov, 0, el.base, el.sim.terrain)
      el.rig = rig
      return rig.vp.toArray()
    })
    await choose('Place')
    await choose('Auto place')
    assert.equal(await base('orbRadius'), 2.2)
    await button('Fit group').waitFor()
    await choose('Motion')
    await button('Fit group').waitFor()
    const edits = await view.evaluate(el => el.edits.length)
    await choose('Fit group')
    assert.equal(await view.evaluate(el => el.edits.length), edits + 1)
    assert.ok(await base('orbRadius') < 2.2)
    assert.deepEqual([await base('orbCount'), await base('orbOrbit')], [9, .1])
    assert.deepEqual(await view.evaluate(el => el.rig.vp.toArray()), shot)
    assert.equal(await button('Fit group').count(), 0)
    assert.equal(await studio.locator('.quick p').textContent(), 'Group sized to fit this view.')
    await choose('Place')
    assert.equal(await button('Auto place').getAttribute('aria-pressed'), 'true')
    await choose('Motion')
    await choose('Sway')
    await choose('Place')
    assert.equal(await button('Auto place').getAttribute('aria-pressed'), 'true')

    // The requested motion cannot start at this size. Nothing changes
    // until Fit applies the requested path and its placement in one edit.
    await choose('Motion')
    await patch({ orbCount: 0, orbSatellites: 15, orbRadius: 3.6, orbStretch: 2.8, orbGap: 3, orbBead: .6 })
    const beforeBlocked = await view.evaluate(el => el.edits.length)
    await choose('Orbit')
    assert.equal(await view.evaluate(el => el.edits.length), beforeBlocked)
    assert.equal(await base('orbCount'), 0)
    await choose('Fit Orbit')
    assert.equal(await view.evaluate(el => el.edits.length), beforeBlocked + 1)
    assert.deepEqual([await base('orbCount'), await base('orbSatellites')], [1, 15])
    assert.ok(await base('orbRadius') < 3.6)
    assert.ok(await base('orbWidth') < 1.65)
    assert.equal(await button('Orbit').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await view.evaluate(el => el.rig.vp.toArray()), shot)
    const fittedWidth = await base('orbWidth')
    await choose('Place')
    await choose('Auto place')
    await choose('Motion')
    assert.equal(await base('orbWidth'), fittedWidth)
    assert.equal(await button('Orbit').getAttribute('aria-pressed'), 'true', 'moving keeps the fitted orbit')
    await patch({ orbWidth: fittedWidth + .1 })
    assert.equal(await studio.locator('.quick header span').textContent(), 'Custom')
  } finally {
    await view.evaluate(el => el.remove())
    await page.setViewportSize(viewport)
  }
}
