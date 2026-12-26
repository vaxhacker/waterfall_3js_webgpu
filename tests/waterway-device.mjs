import assert from 'node:assert/strict'

export async function checkWaterway(page) {
  await page.evaluate(() => {
    const { applyPatch, defaults, palette, updateWindowStyle } = window.model
    const host = document.createElement('instrument-view')
    host.id = 'waterway-test'
    host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:880px;display:block;max-height:100dvh;overflow:auto;z-index:520'
    host.app = 'waterway'
    host.pins = []
    host.feeds = 0
    host.watchVideo = canvas => {
      host.feeds++
      host.canvas = canvas
      return () => host.feeds--
    }
    host.settings = host.base = { ...defaults, flow: 7, audioPad: 27, frameYaw: 8, riverWidth: 3.7 }
    updateWindowStyle(host.style, { ...host.base, ...palette('Lagoon'), theme: 'Lagoon' })
    host.addEventListener('tune', ({ detail }) => { host.settings = host.base = applyPatch(host.base, detail) })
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
    await click(/^Choose Destination/)
    await click('Riveria')
    await click(/^Choose Upstream/)
    await click(/Match destination/)
    assert.equal(await read('riverEnabled'), true)
    await click('Lock Upstream')
    assert.equal(await read('waterwaySource'), 'Tiled canal')
    await click(/^Choose Destination/)
    await click('Liminal Spaces')
    assert.equal(await read('resortEnabled'), false)
    assert.equal(await read('hallBypass'), false)
    await click(/^Choose Entrance/)
    await click('Roman arch')
    assert.equal(await read('waterwayEntry'), 'Roman arch')
    await host.getByLabel('Combination name').fill('Tile and stone')
    await click('Save combination')
    await click(/⇄ Shuffle/)
    assert.equal(await read('waterwaySource'), 'Tiled canal')
    assert.notEqual(await read('waterwayEntry'), 'Roman arch')
    await click(/^Tile and stone/)
    assert.equal(await read('waterwayEntry'), 'Roman arch')
    assert.equal(await read('hallBypass'), false)
    await click('Remove Tile and stone')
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
    await click(/^Choose Upstream/)
    await click('Hidden')
    assert.equal(await read('riverEnabled'), false)
    assert.equal(await host.evaluate(el => el.feeds), 1)
  } finally {
    assert.equal(await host.evaluate(el => { el.remove(); return el.feeds }), 0)
  }
}
