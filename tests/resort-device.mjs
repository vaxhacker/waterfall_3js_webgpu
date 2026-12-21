import assert from 'node:assert/strict'

export async function checkResort(page) {
  const original = page.viewportSize()
  await page.evaluate(() => {
    const { applyPatch, defaults, palette, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'resort-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;display:block;width:900px;max-height:100dvh;overflow:auto;z-index:520'
    el.app = 'resort'
    el.pins = []
    el.writes = []
    el.start = 0
    el.stop = 0
    el.watchVideo = canvas => {
      el.start++
      el.picture = canvas
      return () => el.stop++
    }
    el.settings = el.base = {
      ...defaults, reflection: 126, clearWater: 1.3, hallBays: 7, hallWidth: 3.5, audioPad: 37,
      framePitch: 8, routes: { resortLampHue: 8 }, flow: 11.2,
    }
    el.theme = theme => updateWindowStyle(el.style, { ...el.base, ...palette(theme), theme })
    el.theme('Lagoon')
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = el.base = applyPatch(el.base, detail)
    })
    document.body.append(el)
  })
  const host = page.locator('#resort-test')
  const panel = host.locator('resort-studio')
  const power = host.getByRole('switch', { name: 'Swimming pool', exact: true })
  const preset = host.getByRole('combobox', { name: 'Pool preset', exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const get = key => host.evaluate((el, key) => el.base[key], key)
  const writes = () => host.evaluate(el => el.writes.length)
  try {
    await page.setViewportSize({ width: 1090, height: 820 })
    await power.waitFor()
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.equal(await host.evaluate(el => el.start), 0)
    assert.equal(await writes(), 0)
    await panel.getByRole('heading', { name: 'Riveria', exact: true }).waitFor()
    const position = () => panel.locator('figure').boundingBox()
    const before = await position()
    const depth = panel.locator('.depth')
    const oldDepth = await depth.getAttribute('aria-label')
    const fields = await panel.locator('flow-slider').evaluateAll(nodes => nodes.map(n => n.param))
    assert.equal(new Set(fields).size, fields.length)
    const owned = ['resortEnabled', ...fields.filter(name => name.startsWith('resort'))].sort()
    assert.deepEqual(await page.evaluate(() => [...window.model.instruments.resort.keys].sort()), owned)
    const names = await preset.locator('option').evaluateAll(options => options.map(o => o.value).filter(Boolean))
    assert.ok(names.length >= 8)
    for (const name of names) {
      const count = await writes()
      await preset.selectOption(name)
      await preset.selectOption(name)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await writes(), count + 1)
      assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1)).sort()), owned)
    }
    await page.waitForFunction(() => document.querySelector('#resort-test').start === 1)
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.equal(await get('hallBays'), 7)
    assert.equal(await get('clearWater'), 1.3)
    assert.equal(await get('reflection'), 126)
    assert.deepEqual(await get('routes'), { resortLampHue: 8 })
    assert.equal(await get('audioPad'), 37)
    assert.equal(await get('framePitch'), 8)
    assert.equal(await get('flow'), 11.2)
    await preset.selectOption('Swim club')
    await panel.getByText('Fits 7 m', { exact: true }).waitFor()
    assert.notEqual(await depth.getAttribute('aria-label'), oldDepth)
    assert.deepEqual(await position(), before, 'Camera and postcard retain the same geometry')
    assert.equal(await panel.locator('canvas').evaluate(c => c === document.querySelector('#resort-test').picture), true)
    const width = slider('Swim width')
    await width.press('Home')
    assert.equal(await preset.inputValue(), '')
    assert.equal(await get('resortWidth'), 3)
    await width.press('ArrowRight')
    assert.equal(await get('resortWidth'), 3.1)
    const track = await width.boundingBox()
    await page.mouse.move(track.x + 9, track.y + track.height / 2)
    await page.mouse.down()
    await page.mouse.move(track.x + track.width * 0.3, track.y + track.height / 2)
    const mid = await get('resortWidth')
    await page.mouse.move(track.x + track.width * 0.62, track.y + track.height / 2)
    await page.mouse.up()
    assert.ok(mid > 5 && await get('resortWidth') > mid)
    await slider('Joint width').press('End')
    assert.equal(await get('resortGrout'), 0.15)
    await slider('Clarity').press('ArrowRight')
    assert.equal(await get('clearWater'), 1.35)
    await power.press('Space')
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { resortEnabled: false })
    await page.waitForFunction(() => document.querySelector('#resort-test').stop === 1)
    assert.equal(await get('resortGrout'), 0.15)
    assert.equal(await get('clearWater'), 1.35)
    const count = await writes()
    for (const w of [900, 650, 390, 270, 245]) {
      await host.evaluate((el, size) => {
        el.style.width = `${size}px`
        el.theme(size === 650 || size === 270 ? 'Amiga Workbench' : 'Lagoon')
      }, w)
      const result = await panel.evaluate(el => {
        const nodes = [el, ...el.shadowRoot.querySelectorAll('.brochure,.cover,header,.rack,.controls,.mix,.dimensions')]
        return nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className)
      })
      assert.deepEqual(result, [], `${w} px`)
    }
    assert.equal(await writes(), count)
    await host.evaluate(el => {
      el.style.width = '900px'
      el.scrollTop = 0
    })
    await power.click()
    await page.waitForFunction(() => document.querySelector('#resort-test').start === 2)
    assert.equal(await get('resortGrout'), 0.15)
    assert.equal(await host.evaluate(el => { el.remove(); return el.stop }), 2)
  } finally {
    await host.evaluateAll(nodes => nodes.forEach(el => { el.remove() }))
    if (original) await page.setViewportSize(original)
  }
}
