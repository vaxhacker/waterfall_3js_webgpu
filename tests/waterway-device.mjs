import assert from 'node:assert/strict'

export async function checkWaterway(page) {
  await page.evaluate(() => {
    const { applyPatch, defaults, palette, updateWindowStyle } = window.model
    const host = document.createElement('instrument-view')
    host.id = 'waterway-test'
    host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:880px;display:block;max-height:100dvh;overflow:auto;z-index:520'
    host.app = 'waterway'
    host.pins = []
    host.edits = []
    host.feeds = 0
    host.watchVideo = canvas => {
      host.feeds++
      host.canvas = canvas
      return () => host.feeds--
    }
    host.settings = host.base = { ...defaults, flow: 7, audioPad: 27, frameYaw: 8, riverWidth: 3.7 }
    updateWindowStyle(host.style, { ...host.base, ...palette('Lagoon'), theme: 'Lagoon' })
    host.addEventListener('tune', ({ detail }) => { host.edits.push(detail); host.settings = host.base = applyPatch(host.base, detail) })
    host.addEventListener('open-instrument', ({ detail }) => { host.opened = detail })
    document.body.append(host)
  })
  const host = page.locator('#waterway-test')
  const button = name => host.getByRole('button', { name, exact: typeof name === 'string' })
  const click = name => button(name).click()
  const read = key => host.evaluate((el, key) => el.base[key], key)
  try {
    // Forced colors drop the gradient. The panel still covers the app behind it.
    await page.emulateMedia({ forcedColors: 'active' })
    try {
      const panel = host.locator('waterway-studio main')
      const alpha = await panel.evaluate(el => {
        const brush = new OffscreenCanvas(1, 1).getContext('2d')
        brush.fillStyle = getComputedStyle(el).backgroundColor
        brush.fillRect(0, 0, 1, 1)
        return brush.getImageData(0, 0, 1, 1).data[3]
      })
      assert.equal(alpha, 255, 'opaque Waterway panel in high contrast')
    } finally {
      await page.emulateMedia({ forcedColors: null })
    }
    assert.equal(await host.locator('waterway-studio input').count(), 0)
    assert.equal(await button(/Shuffle|Lock |Save combination/).count(), 0)
    for (const name of ['No river', 'Roman arch', 'Gorge']) await button(name).waitFor({ state: 'visible' })
    await click('Roman arch')
    assert.deepEqual(await host.evaluate(el => el.edits), [{ waterwayEntry: 'Roman arch' }])
    assert.equal(await read('riverEnabled'), false)
    await click('Roman arch')
    await click('Liminal Spaces')
    assert.equal(await host.evaluate(el => el.edits.length), 1)
    await click('Cancel')
    await click('Liminal Spaces')
    await click('Apply Liminal Spaces')
    assert.equal(await read('hallBypass'), false)
    assert.equal(await read('riverEnabled'), false)
    assert.equal(await read('waterwayEntry'), 'Roman arch')
    await click('Liminal corridor')
    assert.equal(await read('riverEnabled'), true)
    await click('Gorge')
    assert.equal(await read('hallBypass'), false)
    await click('Apply Gorge')
    assert.equal(await read('hallBypass'), true)
    assert.equal(await read('waterwaySource'), 'Liminal corridor')
    assert.equal(await read('waterwayEntry'), 'Roman arch')
    await click('Restore original')
    await click('Apply original')
    assert.equal(await read('waterwaySource'), 'Match')
    assert.equal(await read('waterwayEntry'), 'Match')
    assert.equal(await read('riverEnabled'), false)
    assert.equal(await read('hallBays'), 0)
    await click('Forest river')
    await click('Riveria')
    await click('Apply Riveria')
    assert.equal(await read('resortEnabled'), true)
    assert.equal(await read('waterwaySource'), 'Forest river')
    assert.equal(await read('waterwayEntry'), 'Match')
    assert.equal(await button('Rock ledge').getAttribute('aria-pressed'), 'true')
    assert.equal(await read('resortReplace'), 0)
    await host.evaluate(el => { el.base = el.settings = { ...el.base, resortReplace: 1 } })
    await click('Fit to banks')
    assert.equal(await read('resortReplace'), 1)
    await click('Apply natural banks')
    assert.equal(await read('resortReplace'), 0)
    await click(/^Chroma Flow/)
    assert.equal(await host.evaluate(el => el.opened), 'chroma')
    await click(/^Upstream River/)
    assert.equal(await host.evaluate(el => el.opened), 'river')
    assert.equal(await read('flow'), 7)
    assert.equal(await read('frameYaw'), 8)
    assert.equal(await read('audioPad'), 27)
    assert.equal(await read('riverWidth'), 3.7)
    for (const width of [880, 560, 320]) {
      await host.evaluate((el, width) => { el.style.width = `${width}px` }, width)
      assert.ok(await host.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    }
    await click('No river')
    assert.equal(await read('riverEnabled'), false)
    assert.equal(await host.evaluate(el => el.feeds), 1)
  } finally {
    assert.equal(await host.evaluate(el => { el.remove(); return el.feeds }), 0)
  }
}
