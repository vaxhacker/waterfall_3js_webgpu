import assert from 'node:assert/strict'

const key = 'cascade.window-sizes.v1'

/** The corner of a window, on the app that is inside it. `holds` checks what
 * is particular to that app at the smallest size. */
export async function checkWindowSize(page, { app: id, heading, element }, holds) {
  const view = page.viewportSize()
  await page.setViewportSize({ width: 1280, height: 800 })
  const open = () => page.evaluate(async ({ id, heading, element }) => {
    const pane = document.createElement('studio-window')
    Object.assign(pane, { id, className: 'instrument', heading })
    const app = Object.assign(document.createElement('instrument-view'), { app: id, settings: window.model.defaults, standalone: true })
    pane.append(app)
    document.body.append(pane)
    await customElements.whenDefined(element)
    await app.updateComplete
  }, { id, heading, element })
  const pane = page.locator(`studio-window#${id}`), grip = pane.locator('size-grip')
  const size = async () => {
    const { width, height } = await pane.boundingBox()
    return [Math.round(width), Math.round(height)]
  }
  const drag = async (x, y, interrupt = false) => {
    const box = await grip.boundingBox()
    await page.mouse.move(box.x + 8, box.y + 8)
    await page.mouse.down()
    if (interrupt) {
      const before = await size()
      const touch = { pointerId: 93, pointerType: 'touch', isPrimary: true }
      await grip.dispatchEvent('pointermove', { ...touch, clientX: box.x - 60, clientY: box.y - 50 })
      assert.deepEqual(await size(), before, 'another primary pointer cannot resize the window')
      await grip.dispatchEvent('lostpointercapture', touch)
    }
    await page.mouse.move(box.x + 8 + x / 2, box.y + 8 + y / 2)
    await page.mouse.move(box.x + 8 + x, box.y + 8 + y)
    await page.mouse.up()
  }
  try {
    await open()
    await grip.waitFor()
    const usual = await size()
    // The view can detach before the browser delivers capture loss.
    // Reusing that same grip must not resume the interrupted resize.
    await grip.evaluate(el => el.addEventListener('pointerdown', e => { el.testPointer = e.pointerId }))
    const corner = await grip.boundingBox()
    await page.mouse.move(corner.x + 8, corner.y + 8)
    await page.mouse.down()
    await grip.evaluate(el => {
      const { parentNode, nextSibling } = el
      el.dispatchEvent(new PointerEvent('pointermove', { pointerId: el.testPointer, clientX: 120, clientY: 120 }))
      el.remove()
      parentNode.insertBefore(el, nextSibling)
    })
    await page.mouse.move(corner.x + 5, corner.y + 5)
    await page.mouse.up()
    assert.deepEqual(await size(), usual, 'a reattached grip waits for a new press')
    // Many samples in one turn need a single layout. Release before the
    // next paint must save the final size, without a late second resize.
    await page.mouse.move(corner.x + 8, corner.y + 8)
    await page.mouse.down()
    const burst = await grip.evaluate(async el => {
      const { left, top } = el.getBoundingClientRect()
      const events = []
      const log = event => events.push(event.type)
      el.addEventListener('size-window', log)
      el.addEventListener('size-window-end', log)
      const send = (type, i) => el.dispatchEvent(new PointerEvent(type, {
        pointerId: el.testPointer, clientX: left + 8 - i, clientY: top + 8 - i,
      }))
      for (let i = 1; i <= 24; i++) send('pointermove', i)
      send('pointerup', 24)
      const onRelease = events.slice()
      await new Promise(requestAnimationFrame)
      el.removeEventListener('size-window', log)
      el.removeEventListener('size-window-end', log)
      return { onRelease, events }
    })
    await page.mouse.up()
    assert.deepEqual(burst.onRelease, ['size-window', 'size-window-end'])
    assert.deepEqual(burst.events, burst.onRelease)
    const final = usual.map(side => side - 24)
    assert.deepEqual(await size(), final)
    assert.deepEqual(await page.evaluate(([key, id]) => JSON.parse(localStorage.getItem(key))[id], [key, id]), final)
    await grip.press('Home')
    await drag(-40, -60, true)
    assert.deepEqual(await size(), [usual[0] - 40, usual[1] - 60], 'the mouse still owns the resize')
    await drag(120, 50)
    assert.deepEqual(await size(), [usual[0] + 80, usual[1] - 10], 'the corner follows the pointer')
    await drag(3000, 3000)
    const { x, y, width, height } = await pane.boundingBox()
    assert.ok(x + width <= 1272 && y + height <= 792, 'it stays on the screen')
    await drag(-3000, -3000)
    assert.deepEqual(await size(), [320, 320], 'and never gets too small to use')
    assert.equal(await pane.locator(element).evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true, 'its smallest size fits')
    await holds?.(pane, drag)
    await grip.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Shift+ArrowDown')
    assert.deepEqual(await size(), [328, 368])

    await pane.evaluate((el) => el.remove())
    await open()
    assert.deepEqual(await size(), [328, 368], 'it opens at the size it had')
    const { y: at } = await pane.boundingBox()
    await page.setViewportSize({ width: 390, height: 270 })
    assert.ok((await size())[1] <= 254, 'a smaller screen holds it')
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.waitForFunction(([id, y]) => document.querySelector(`studio-window#${id}`).getBoundingClientRect().y === y, [id, at])
    await pane.getByRole('button', { name: `Fold ${heading}` }).click()
    assert.ok((await size())[1] < 60, 'folding leaves the title bar')
    await pane.getByRole('button', { name: `Expand ${heading}` }).click()
    await grip.dblclick()
    assert.deepEqual(await size(), usual, 'a double click goes back')
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), key), '{}')

    // A damaged size is left out, and any window with a corner can be resized.
    await pane.evaluate((el) => el.remove())
    await page.evaluate(([key, id]) => localStorage.setItem(key, JSON.stringify({ [id]: [1, 1], history: [500, 400] })), [key, id])
    await open()
    assert.deepEqual(await size(), usual)
    assert.deepEqual(await page.evaluate(() => {
      const other = Object.assign(document.createElement('studio-window'), { id: 'history', className: 'instrument', heading: 'History' })
      document.body.append(other)
      return other.updateComplete.then(() => {
        const { width, height } = other.getBoundingClientRect()
        other.remove()
        return [width, height]
      })
    }), [500, 400])
  } finally {
    await pane.evaluate((el) => el.remove())
    await page.evaluate((key) => localStorage.removeItem(key), key)
    await page.setViewportSize(view)
  }
  console.log(`${heading} · the corner by pointer and keys, limits, saved and damaged sizes passed`)
}
