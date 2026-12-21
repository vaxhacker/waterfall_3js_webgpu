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
      audioMixDrumsMute: 1, audioTempo: 199.9 }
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
  const value = () => host.evaluate(el => el.settings.audioInfinity)
  try {
    await host.waitFor()
    assert.equal(await host.locator('header').getByRole('status').textContent(), 'Drums muted')
    assert.equal(await host.locator('.readout span').textContent(), '399.8 BPM')
    for (const width of [900, 650, 580, 579, 390, 358, 357, 283, 282, 270, 245, 225]) {
      const metrics = await host.evaluate((el, width) => {
        el.style.width = `${width}px`
        const root = el.shadowRoot
        const panels = [el, ...root.querySelectorAll('article,header,h2,.readout,b,button,.screen,.pads,.speed,.level,.speaker')]
        const overlap = (a, b) => a.top < b.bottom && b.top < a.bottom && a.left < b.right && b.left < a.right
        const bounds = node => node.getBoundingClientRect()
        const controls = [...root.querySelectorAll('button,input,.screen,summary')].map(bounds).filter(b => b.width > 0)
        return {
          clipped: panels.filter(p => p.scrollWidth > p.clientWidth + 1).map(p => p.className || p.localName),
          obstructed: [...root.querySelectorAll('.decal')].map(bounds).some(d => controls.some(c => overlap(c, d))),
          height: el.offsetHeight,
        }
      }, width)
      assert.deepEqual(metrics.clipped, [], `${width}px`)
      assert.ok(!metrics.obstructed, `Sticker intrusion at ${width}px`)
      assert.ok(metrics.height <= (width >= 580 ? 400 : 465))
      if (width === 390) await host.screenshot({ path: '.cache/infinity-phone.png' })
    }

    // A jump from search must land on the active key. Pressing Space again
    // must leave the current take, tempo ratio and edit history untouched.
    await button('Normal speed').click()
    for (const [key, label] of [['audioInfinityLoop', 'Night Swim'], ['audioInfinitySpeed', 'Normal speed']]) {
      assert.ok(await host.evaluate((el, key) => window.model.revealSetting(el, key), key))
      assert.ok(await button(label).evaluate(el => el.matches(':focus') && el.ariaPressed === 'true'))
      await page.keyboard.press('Space')
    }
    assert.deepEqual(await host.evaluate(el => [el.settings.audioInfinityLoop, el.settings.audioInfinitySpeed, el.edits]), [1, 1, 1])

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
    assert.deepEqual(await host.evaluate(el => [el.settings.audioTempo, el.settings.audioMixDrumsMute]), [199.9, 1])
    await host.locator('summary').press('Enter')
    for (const label of ['Loop', 'Speed', 'Level']) {
      await button(`LFO A · ${label}`).click()
      await button(`Sidechain · ${label}`).click()
      await button(`Pin ${label}`).click()
      assert.ok(await button(`Unpin ${label}`).isVisible())
    }
    assert.deepEqual(await host.evaluate(el => el.maps), ['audioInfinityLoop', 'audioInfinitySpeed', 'audioInfinity']
      .flatMap(key => [1, 16].map(bit => ({ key, bit }))))
  } finally {
    await page.keyboard.up('Shift')
    await page.mouse.up()
    await host.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}
