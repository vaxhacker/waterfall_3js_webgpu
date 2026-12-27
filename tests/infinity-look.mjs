import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

/** The active waveform, source buttons and knob travel must stay legible
 * with a muted bus, fractional tempo and the narrowest supported panel. */
export async function checkInfinityLook(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1080, height: 850 })
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('infinity-looper')
    el.id = 'infinity-look'
    el.style.cssText = 'position:fixed;left:0;top:0;width:900px;z-index:9999;max-height:100vh;overflow:auto'
    el.settings = { ...defaults, audioInfinity: 57, audioInfinityLoop: 1, audioInfinitySpeed: 2,
      audioMixInfinityMute: 1, audioTempo: 199.9 }
    el.pins = []
    el.maps = []
    el.edits = 0
    el.tick = 11.4
    el.readTick = () => el.tick
    el.running = true
    el.addEventListener('tune', e => {
      el.edits++
      el.settings = applyPatch(el.settings, e.detail)
    })
    el.addEventListener('map-lfo', e => el.maps.push(e.detail))
    el.addEventListener('pin-setting', e => { el.pins = [e.detail] })
    updateWindowStyle(el.style, { ...defaults, theme: 'Polar' })
    document.body.append(el)
  })
  const host = page.locator('#infinity-look')
  const button = name => host.getByRole('button', { name, exact: true })
  const level = host.getByRole('slider', { name: 'Infinity level' })
  const soften = host.getByRole('slider', { name: 'Infinity soften' })
  const start = host.getByRole('slider', { name: 'Infinity start' })
  const status = host.locator('header').getByRole('status')
  const value = () => host.evaluate(el => el.settings.audioInfinity)
  try {
    await host.waitFor()
    await host.locator('.tide').evaluate(image => image.decode())
    assert.equal(await status.textContent(), '∞ muted')
    const patch = data => host.evaluate((el, data) => { el.settings = { ...el.settings, ...data } }, data)
    await patch({ audioMixInfinityMute: 0, audioMixDrumsMute: 1 })
    assert.equal(await status.textContent(), 'Sync')
    await patch({ audioMixDrumsSolo: 1 })
    assert.equal(await status.textContent(), 'Another strip soloed')
    assert.equal(await host.locator('.readout span').textContent(), '399.8 BPM')
    for (const width of [900, 650, 580, 560, 559, 390, 370, 369, 320, 296, 295, 270, 245, 225]) {
      const metrics = await host.evaluate((el, width) => {
        el.style.width = `${width}px`
        const root = el.shadowRoot
        const panels = [el, ...root.querySelectorAll('article,header,h2,.readout,b,button,.screen,.pads,.speed,.dial,.flag')]
        const overlap = (a, b) => a.top < b.bottom && b.top < a.bottom && a.left < b.right && b.left < a.right
        const bounds = node => node.getBoundingClientRect()
        const controls = [...root.querySelectorAll('button,input,.screen,summary'),
          ...Array.from(root.querySelectorAll('precise-value'), el => el.shadowRoot.querySelector('button'))]
          .map(bounds).filter(b => b.width > 0)
        return {
          clipped: panels.filter(p => p.scrollWidth > p.clientWidth + 1).map(p => p.className || p.localName),
          obstructed: [...root.querySelectorAll('.decal')].map(bounds).some(d => controls.some(c => overlap(c, d))),
          target: Math.min(...controls.flatMap(b => [b.width,b.height])),
          height: el.offsetHeight,
        }
      }, width)
      assert.deepEqual(metrics.clipped, [], `${width}px`)
      assert.ok(!metrics.obstructed, `Sticker intrusion at ${width}px`)
      assert.ok(metrics.target >= 28, `Small target ${metrics.target} at ${width}px`)
      assert.ok(metrics.height <= (width >= 580 ? 400 : 465))
      if (width === 390) await host.screenshot({ path: '.cache/infinity-phone.png' })
    }
    await patch({ audioMixInfinityMute: 1, audioMixDrumsSolo: 0, audioMixDrumsMute: 0 })

    // A jump from search must land on the active key. Pressing Space again
    // must leave the current take, tempo ratio and edit history untouched.
    await button('Normal speed').click()
    for (const [key, label] of [['audioInfinityLoop', 'Night Swim'], ['audioInfinitySpeed', 'Normal speed']]) {
      assert.ok(await host.evaluate((el, key) => window.model.revealSetting(el, key), key))
      assert.ok(await button(label).evaluate(el => el.matches(':focus') && el.ariaPressed === 'true'))
      await page.keyboard.press('Space')
    }
    assert.deepEqual(await host.evaluate(el => [el.settings.audioInfinityLoop, el.settings.audioInfinitySpeed, el.edits]), [1, 1, 1])

    assert.ok(await host.evaluate(el => window.model.revealSetting(el, 'audioInfinityStart')))
    assert.ok(await start.evaluate(el => el.matches(':focus')))
    await host.evaluate(el => { el.tick = 0 })
    await start.press('ArrowRight')
    assert.equal(await start.inputValue(), '1')
    for (const [key, value] of [['Home', '01'], ['End', '32']]) {
      await start.press(key)
      assert.equal(await host.locator('.flag').textContent(), `Start ${value}`)
      assert.equal(await start.getAttribute('aria-valuetext'), `Slice ${value} of 32`)
      const flag = await host.locator('.flag').boundingBox()
      const scope = await start.boundingBox()
      assert.ok(flag.x >= scope.x - .5 && flag.x + flag.width <= scope.x + scope.width + .5)
      assert.ok(Math.abs((await host.locator('.cursor').boundingBox()).x -
        (await host.locator('.origin').boundingBox()).x) < 1)
    }
    const scope = await start.boundingBox()
    const flag = await host.locator('.flag').boundingBox()
    const x0 = flag.x + flag.width / 2, y0 = flag.y + flag.height / 2
    await page.mouse.move(x0, y0)
    await page.mouse.down()
    assert.equal(await start.inputValue(), '31')
    await page.mouse.move(x0 - scope.width / 2, y0, { steps: 6 })
    assert.equal(await start.inputValue(), '15')
    await page.mouse.move(scope.x - 2, y0)
    await page.mouse.up()
    assert.equal(await start.inputValue(), '0')

    const quarter = { x: scope.width / 4, y: 40 }
    await start.click({ position: quarter, modifiers: ['Control'] })
    assert.equal(await start.inputValue(), '0', 'a Control-click cannot grab or move the start')
    // Keep one real mouse capture. A primary pen is still a different hand.
    await start.evaluate(input => {
      input.addEventListener('pointerdown', e => { input.mouseId = e.pointerId }, { once: true })
    })
    await page.mouse.move(scope.x + quarter.x, scope.y + quarter.y)
    await page.mouse.down()
    const rival = await start.evaluate(input => {
      const box = input.getBoundingClientRect()
      const pen = { pointerId: input.mouseId + 1, pointerType: 'pen', isPrimary: true, bubbles: true, composed: true,
        clientX: box.left + .75 * box.width, clientY: box.top + 40 }
      for (const type of ['pointerdown', 'pointermove', 'lostpointercapture', 'pointerup'])
        input.dispatchEvent(new PointerEvent(type, pen))
      return [input.valueAsNumber, input.hasPointerCapture(input.mouseId), input.hasAttribute('data-manual-hold')]
    })
    assert.deepEqual(rival, [8, true, true])
    await page.mouse.move(scope.x + scope.width / 2, scope.y + quarter.y)
    assert.equal(await start.inputValue(), '16')
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    assert.equal(await start.evaluate(input => input.hasAttribute('data-manual-hold') || input.hasPointerCapture(input.mouseId)), false)
    await page.mouse.up()
    await start.press('ArrowRight')
    assert.equal(await start.inputValue(), '17', 'the previous flag grab cannot swallow keyboard input after blur')

    // Deliver a final coordinate without an intervening move.
    await start.evaluate(input => {
      input.addEventListener('pointerdown', e => {
        const { left, width } = input.getBoundingClientRect()
        window.dispatchEvent(new PointerEvent('pointerup', { pointerId: e.pointerId, clientX: left + width * .75, clientY: e.clientY }))
      }, { once: true })
    })
    await start.click({ position: quarter })
    assert.equal(await start.inputValue(), '24')
    // A still-captured finger must not scrub the newly loaded loop.
    await page.mouse.move(scope.x + scope.width * .25, y0)
    await page.mouse.down()
    await host.evaluate(el => { el.scene = {}; el.settings = { ...el.settings, audioInfinityStart: 2 } })
    const atCut = await host.evaluate(el => el.edits)
    await page.mouse.move(scope.x + scope.width * .5, y0)
    await start.evaluate(input => window.addEventListener('pointerup', () => {
      for (const type of ['input', 'change']) {
        input.value = '16'
        input.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
      }
    }, { once: true, capture: true }))
    await page.mouse.up()
    assert.equal(await start.inputValue(), '2')
    assert.deepEqual(await host.evaluate(el => [el.settings.audioInfinityStart, el.edits]), [2, atCut])
    await start.press('ArrowRight')
    assert.deepEqual(await host.evaluate(el => [el.settings.audioInfinityStart, el.edits]), [3, atCut + 1])
    await start.click({position:{x: scope.width * .625, y: 40}})
    assert.equal(await start.inputValue(), '20')
    await start.dblclick()
    assert.equal(await start.inputValue(), '0')
    await soften.press('End')
    assert.equal(await host.evaluate(el => el.settings.audioInfinitySoften), 100)
    await soften.dblclick()
    assert.equal(await host.evaluate(el => el.settings.audioInfinitySoften), 0)

    // Move the real shared rotary control, including a change of sensitivity
    // within the same gesture. Neither the tempo nor the bus mute may change.
    const knob = await level.boundingBox()
    const x = knob.x + knob.width / 2, y = knob.y + knob.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 26, { steps: 4 })
    assert.equal(await value(), 77)
    await page.keyboard.down('Shift')
    await page.mouse.move(x + 88, y - 26, { steps: 4 })
    await page.keyboard.up('Shift')
    await page.mouse.up()
    assert.equal(await value(), 87)
    await level.dblclick()
    assert.equal(await value(), 0)
    await level.press('ArrowUp')
    assert.equal(await value(), 1)
    assert.deepEqual(await host.evaluate(el => [el.settings.audioTempo, el.settings.audioMixInfinityMute]), [199.9, 1])
    await host.locator('summary').press('Enter')
    const keys = ['audioInfinityLoop', 'audioInfinitySpeed', 'audioInfinityStart', 'audioInfinitySoften', 'audioInfinity']
    for (const [i, label] of ['Loop', 'Speed', 'Start', 'Soften', 'Level'].entries()) {
      await button(`LFO A · ${label}`).click()
      await checkSidechain(button(`Sidechain · ${label}`), keys[i])
      await button(`Pin ${label}`).click()
      assert.ok(await button(`Unpin ${label}`).isVisible())
    }
    assert.ok(await host.locator('parameter-routes button').evaluateAll(nodes =>
      nodes.every(n => n.getBoundingClientRect().width >= 28 && n.getBoundingClientRect().height >= 28)))
    assert.deepEqual(await host.evaluate(el => el.maps), keys.map(key => ({ key, bit: 1 })))
  } finally {
    await page.keyboard.up('Shift')
    await page.mouse.up()
    await host.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}
