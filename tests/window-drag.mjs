import assert from 'node:assert/strict'

// An installed desktop app and a built-in editor share the same stack.
// The display behind the moving window can scroll independently.
export async function checkWindowDrag(page, app) {
  const desk = await app.evaluateHandle(el => {
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;inset:0;z-index:100;--opacity:1;--blur:0px;--radius:10px'
    const root = host.attachShadow({ mode: 'open' })
    root.innerHTML = `
      <desktop-window class="desktop-app" heading="Bank" style="left:var(--bank-left,24px);top:40px;width:880px">
        <div style="overflow:auto;height:420px"><div style="width:1600px;height:100%">
          <div id="meter" style="position:relative;left:350px;top:120px;width:50px;height:50px"></div>
        </div></div>
      </desktop-window>
      <studio-window heading="Tool" front style="left:90px;top:160px;width:220px">
        <div style="height:130px"></div>
      </studio-window>`
    document.body.append(host)
    const meter = root.querySelector('#meter')
    const tool = root.lastElementChild
    const bank = root.firstElementChild
    const state = { host, tool, meter, shown: undefined, reads: 0, bankReads: 0 }
    const measure = bank.getBoundingClientRect.bind(bank)
    bank.getBoundingClientRect = () => { state.bankReads++; return measure() }
    state.stop = el.constructor.watchMeter(meter, shown => { state.shown = shown })
    for (const key of ['offsetWidth', 'offsetHeight']) {
      const { get } = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)
      Object.defineProperty(tool, key, { get() { state.reads++; return get.call(this) } })
    }
    tool.addEventListener('pointerdown', e => { state.pointerId = e.pointerId })
    return state
  })
  const visible = value => page.waitForFunction(([state, value]) => state.shown === value, [desk, value])
  try {
    await visible(true)
    const start = await desk.evaluate(({ tool }) => {
      const rect = tool.shadowRoot.querySelector('.handle').getBoundingClientRect()
      return { x: rect.left + 10, y: rect.top + 15 }
    })
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x + 10, start.y)
    // A burst of samples between paints should not read layout per sample.
    const burst = await desk.evaluate((state, start) => {
      const { tool, pointerId } = state
      const handle = tool.shadowRoot.querySelector('.handle')
      state.reads = 0
      state.bankReads = 0
      for (let dx = 20; dx <= 240; dx += 10) {
        handle.dispatchEvent(new PointerEvent('pointermove', {
          pointerId, isPrimary: true, buttons: 1, clientX: start.x + dx, clientY: start.y,
        }))
      }
      return { reads: state.reads, left: tool.getBoundingClientRect().left }
    }, start)
    assert.ok(burst.reads <= 2, JSON.stringify(burst))
    assert.equal(burst.left, 330)
    await visible(false)
    assert.equal(await desk.evaluate(state => state.bankReads), 0, 'a stationary bank keeps its bounds')
    // Inherited position changes can move the entire window without resizing it.
    await desk.evaluate(({ host }) => host.style.setProperty('--bank-left', '280px'))
    await visible(true)
    assert.ok(await desk.evaluate(state => state.bankReads > 0), 'desktop style changes invalidate the bank')
    await desk.evaluate(({ host }) => host.style.removeProperty('--bank-left'))
    await visible(false)
    // Let the moving outline settle. Scrolling alone now reveals the meter.
    await desk.evaluate(async ({ meter }) => {
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
      meter.parentElement.parentElement.scrollLeft = 220
    })
    await visible(true)
    await desk.evaluate(async ({ tool }) => {
      tool.style.width = '350px'
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    })
    await page.mouse.move(page.viewportSize().width - 1, start.y)
    await page.mouse.up()
    assert.equal(await desk.evaluate(({ tool }) => tool.getBoundingClientRect().right), page.viewportSize().width - 8)
    console.log('Window drag, scroll and resize', burst)
  } finally {
    await desk.evaluate(({ host, stop }) => { stop(); host.remove() })
    await desk.dispose()
  }
}
