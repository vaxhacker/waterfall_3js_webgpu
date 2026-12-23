import assert from 'node:assert/strict'

/** The live window as other instruments use it: one feed while connected, a
 * crop in the shape of its box, an honest face without a feed. */
export async function checkSceneGlass(page) {
  const read = await page.evaluate(async () => {
    const wait = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
    const el = document.createElement('scene-glass')
    el.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:100px;z-index:999'
    const log = { attached: 0, released: 0, refreshed: 0, frames: 0, shapes: [] }
    let view
    const feed = (canvas, v) => {
      log.attached++
      view = v
      v.refresh = () => { log.refreshed++ }
      return () => { log.released++; delete v.refresh }
    }
    el.addEventListener('scene-frame', () => log.frames++)
    document.body.append(el)
    await el.updateComplete
    log.empty = [el.shadowRoot.textContent.trim(), el.shadowRoot.querySelector('canvas').hidden]
    Object.assign(el, { watchVideo: feed, rate: 4, label: 'Test falls', cut: shape => { log.shapes.push(shape); return { x: .4, y: .5, width: .3, height: .2 } } })
    await el.updateComplete
    await wait()
    const density = Math.min(2, devicePixelRatio), cut = view.cut()
    view.drawn()
    const canvas = el.shadowRoot.querySelector('canvas')
    log.live = { cut, density, rate: view.rate, label: canvas.getAttribute('aria-label'), hidden: canvas.hidden, text: el.shadowRoot.textContent.trim() }
    const asked = log.refreshed
    el.style.height = '150px'
    await wait()
    log.resized = { down: view.cut().down, asked: log.refreshed - asked }
    el.cut = { x: .5, y: .5, width: 1, height: 1 }
    await el.updateComplete
    log.recut = [log.refreshed - asked, view.cut().width]
    el.remove()
    log.away = [log.attached, log.released]
    document.body.append(el)
    await el.updateComplete
    log.back = [log.attached, log.released]
    view.failed()
    await el.updateComplete
    log.failed = [canvas.hidden, el.shadowRoot.textContent.trim()]
    el.remove()
    log.end = [log.attached, log.released]
    return log
  })
  assert.deepEqual(read.empty, ['No picture from the scene', true])
  const { density, cut } = read.live
  assert.deepEqual(cut, { x: .4, y: .5, width: .3, height: .2, across: 300 * density, down: 100 * density })
  assert.deepEqual([read.live.rate, read.live.label, read.live.hidden, read.live.text], [4, 'Test falls', false, ''])
  assert.equal(read.shapes[0], 3)
  assert.equal(read.frames, 1)
  assert.deepEqual(read.resized, { down: 150 * density, asked: 1 })
  assert.deepEqual(read.recut, [2, 1])
  assert.deepEqual(read.away, [1, 1])
  assert.deepEqual(read.back, [2, 1])
  assert.deepEqual(read.failed, [true, 'No picture from the scene'])
  assert.deepEqual(read.end, [2, 2])
  console.log('Scene window feed, crop, size, rate, failure and release passed')
}
