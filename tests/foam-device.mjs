import assert from 'node:assert/strict'

/** Opens Foam as the desktop does, with .base for the set values and
 * .settings for the live ones. Its clock moves only when the test says so. */
async function open(page) {
  await page.evaluate(() => {
    const { defaults, applyPatch } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'foam-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:480px;height:640px;z-index:9999'
    const first = { ...defaults, flow: 6, hardFloor: false, freeze: 0, foam: 85, foamLife: 1.5, foamCell: 17 }
    Object.assign(el, { standalone: true, app: 'foam', first, now: 1, edits: [], playing: false })
    el.readTime = () => el.now
    el.set = (patch, live = {}) => {
      el.base = applyPatch(el.base ?? first, patch)
      el.settings = { ...el.base, ...live }
    }
    el.addEventListener('tune', e => { el.edits.push(e.detail); el.set(e.detail) })
    el.set({})
    document.body.append(el)
  })
  await page.locator('#foam-test foam-raft').waitFor()
}

/** The bubbles on the pool: grips, the bubble under the hand, drawing. */
export async function checkFoam(page) {
  const viewport = page.viewportSize(), view = page.locator('#foam-test'), raft = view.locator('foam-raft')
  await page.setViewportSize({ width: 1080, height: 860 })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const set = (patch, live) => view.evaluate(async (el, [patch, live]) => {
    el.set(patch, live)
    await el.updateComplete
    await el.shadowRoot.querySelector('foam-studio').updateComplete
    await el.shadowRoot.querySelector('foam-studio').shadowRoot.querySelector('foam-raft').updateComplete
  }, [patch, live])
  const changed = () => view.evaluate(el => Object.keys(el.base).filter(key => typeof el.base[key] !== 'object' && el.base[key] !== el.first[key]))
  const reset = () => view.evaluate(el => el.set(el.first))
  const handle = name => raft.getByRole('slider', { name: `${name} on the picture`, exact: true })
  const middle = async target => {
    const { x, y, width, height } = await target.boundingBox()
    return [x + width / 2, y + height / 2]
  }
  const drag = async ([x, y], dx, dy) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
  }
  try {
    await open(page)
    await raft.locator('canvas').waitFor()
    const { keys, seams } = await view.locator('foam-studio').evaluate(el => ({
      keys: [...el.shadowRoot.querySelectorAll('flow-slider')].map(row => row.param).sort(), seams: el.shadowRoot.querySelectorAll('section').length,
    }))
    assert.deepEqual(keys, await page.evaluate(() => [...window.model.instruments.foam.keys].sort()))
    assert.ok(seams > 1)
    assert.equal(await view.evaluate(el => el.edits.length), 0, 'opening changes nothing')

    // A click keeps the value, and the drag after it moves that one alone.
    for (const [name, key, dx, dy] of [
      ['Foam', 'foam', 0, -25], ['Foam lifetime', 'foamLife', 45, 0], ['Bubble drift', 'foamDrift', 25, 0], ['Bubble diameter', 'foamCell', -12, 12],
    ]) {
      const at = await middle(handle(name)), was = await base(key)
      await page.mouse.click(...at)
      assert.deepEqual(await changed(), [], `${name} after a click`)
      await drag(at, dx, dy)
      assert.deepEqual(await changed(), [key], name)
      assert.ok(await base(key) > was, name)
      const [x, y] = await middle(handle(name))
      assert.ok(Math.hypot(x - at[0] - dx, y - at[1] - dy) < 6, `${name} follows the pointer`)
      await reset()
      await handle(name).press('ArrowRight')
      assert.ok(await base(key) > was, `${name} by keyboard`)
      assert.deepEqual(await changed(), [key])
      await handle(name).press('ArrowLeft')
      assert.ok(Math.abs(await base(key) - was) < 1e-6, `${name} back by keyboard`)
      await reset()
    }

    // Any bubble is a handle too. A pointer the browser takes puts it back.
    const box = await raft.boundingBox(), bubble = [box.x + box.width * .2, box.y + box.height * .66]
    await page.mouse.click(...bubble)
    assert.deepEqual(await changed(), [])
    await drag(bubble, 25, -20)
    assert.ok(await base('foamCell') > 17)
    assert.deepEqual(await changed(), ['foamCell'])
    await reset()
    await raft.locator('canvas').evaluate(canvas => canvas.addEventListener('pointerdown', e => { window.foamPointer = e.pointerId }, { once: true }))
    await page.mouse.move(...bubble)
    await page.mouse.down()
    await page.mouse.move(bubble[0] + 30, bubble[1], { steps: 3 })
    assert.ok(await base('foamCell') > 17)
    await raft.locator('canvas').evaluate(canvas => canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: window.foamPointer, bubbles: true })))
    assert.equal(await base('foamCell'), 17, 'a cancelled drag puts the size back')
    await page.mouse.move(bubble[0] + 60, bubble[1])
    await page.mouse.up()
    assert.equal(await base('foamCell'), 17, 'and lets go')
    await reset()

    // The grip stands at the set value, and a mark shows the live one.
    assert.equal(await raft.locator('.now').count(), 0)
    const still = await middle(handle('Foam'))
    await set({}, { foam: 150 })
    assert.equal(await raft.locator('.now').count(), 1)
    assert.deepEqual(await middle(handle('Foam')), still)
    assert.ok((await middle(raft.locator('.now')))[1] < still[1] - 20)
    assert.match(await view.locator('foam-studio .rail output').first().textContent(), /150/)
    await set({})

    // One drawing for each update.
    const drawings = await raft.evaluate(async el => {
      const pen = el.shadowRoot.querySelector('canvas').getContext('2d'), { drawImage } = pen
      let count = 0
      pen.drawImage = function (...args) { count++; return drawImage.apply(this, args) }
      for (let i = 0; i < 5; i++) { el.requestUpdate(); await el.updateComplete }
      delete pen.drawImage
      return count
    })
    assert.equal(drawings, 5, 'drawings for five updates')

    // A small step in size changes as little after minutes of drift as it
    // does at the start: the same bubbles, a little larger.
    const step = () => raft.evaluate(async el => {
      const canvas = el.shadowRoot.querySelector('canvas'), was = el.live
      const read = async foamCell => {
        el.live = { ...was, foamCell }
        await el.updateComplete
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      }
      const a = await read(17), b = await read(17.5)
      el.live = was
      let count = 0
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 90) count++
      return 400 * count / a.length
    })
    await set({ foamDrift: 3, foamLife: 4 })
    const early = await step()
    await view.evaluate(async el => {
      const picture = el.shadowRoot.querySelector('foam-studio').shadowRoot.querySelector('foam-raft')
      for (let i = 0; i < 240; i++) {
        el.now += .5
        picture.requestUpdate()
        await picture.updateComplete
      }
    })
    const late = await step()
    assert.ok(early > 0 && late < early * 1.4, `half a millimeter changes ${early.toFixed(2)}% of the picture at first, ${late.toFixed(2)}% after two minutes`)
    await view.evaluate(el => el.remove())

    // Without WebGL2 there is a plain message, no loose grips, and sliders
    // that work.
    await page.evaluate(() => {
      const { getContext } = OffscreenCanvas.prototype
      window.foamContext = getContext
      window.foamLost = []
      OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return kind === 'webgl2' ? null : getContext.call(this, kind, ...rest) }
      const { drawArrays } = WebGL2RenderingContext.prototype
      WebGL2RenderingContext.prototype.drawArrays = function (...args) {
        if (this.canvas instanceof OffscreenCanvas) {
          const ending = this.getExtension('WEBGL_lose_context')
          window.foamLost.push(ending)
          ending?.loseContext()
        }
        return drawArrays.apply(this, args)
      }
      window.foamDraw = drawArrays
    })
    await open(page)
    await raft.evaluate(async el => { el.requestUpdate(); await el.updateComplete; el.requestUpdate(); await el.updateComplete })
    assert.match(await raft.locator('p').textContent(), /cannot draw the foam/)
    assert.equal(await raft.locator('drag-handle').count(), 0)
    assert.equal(await raft.locator('canvas').count(), 0)
    await view.getByRole('slider', { name: 'Foam lifetime', exact: true }).press('ArrowRight')
    assert.deepEqual(await changed(), ['foamLife'])
    await page.evaluate(() => {
      OffscreenCanvas.prototype.getContext = window.foamContext
      WebGL2RenderingContext.prototype.drawArrays = window.foamDraw
      for (const ending of window.foamLost) ending?.restoreContext()
    })
    // The lost context comes back by itself.
    await raft.locator('canvas').waitFor()
    assert.equal(await raft.locator('drag-handle').count(), 4)
    assert.equal(await raft.locator('p').count(), 0)
    await view.evaluate(el => el.remove())

    // A picture that never comes back is tried afresh in the next window.
    await page.evaluate(() => {
      const { getContext } = OffscreenCanvas.prototype
      OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return kind === 'webgl2' ? null : getContext.call(this, kind, ...rest) }
      const { isContextLost } = WebGL2RenderingContext.prototype
      WebGL2RenderingContext.prototype.isContextLost = () => true
      window.foamLoss = isContextLost
    })
    await open(page)
    await raft.locator('p.missing').waitFor()
    await view.evaluate(el => el.remove())
    await page.evaluate(() => {
      OffscreenCanvas.prototype.getContext = window.foamContext
      WebGL2RenderingContext.prototype.isContextLost = window.foamLoss
    })
    await open(page)
    await raft.locator('drag-handle').first().waitFor()
    assert.equal(await raft.locator('p').count(), 0)
    console.log(`Foam grips, held bubbles, live marks, drawing, drift (${early.toFixed(2)}% then ${late.toFixed(2)}%) and lost pictures passed`)
  } finally {
    await page.evaluate(() => {
      document.querySelector('#foam-test')?.remove()
      if (window.foamContext) OffscreenCanvas.prototype.getContext = window.foamContext
      if (window.foamLoss) WebGL2RenderingContext.prototype.isContextLost = window.foamLoss
      if (window.foamDraw) WebGL2RenderingContext.prototype.drawArrays = window.foamDraw
    })
    await page.setViewportSize(viewport)
  }
}
