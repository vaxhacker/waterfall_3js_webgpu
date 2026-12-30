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
    const state = { host, tool, bank, meter, shown: undefined, reads: 0, bankReads: 0 }
    const measure = bank.getBoundingClientRect.bind(bank)
    bank.getBoundingClientRect = () => { state.bankReads++; return measure() }
    state.stop = el.constructor.watchMeter(meter, shown => { state.shown = shown })
    for (const key of ['offsetWidth', 'offsetHeight']) {
      const { get } = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)
      Object.defineProperty(tool, key, { get() { state.reads++; return get.call(this) } })
    }
    tool.addEventListener('pointerdown', e => { state.pointerId = e.pointerId })
    bank.addEventListener('pointerdown', e => { state.bankPointer = e.pointerId })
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
      const { left, top } = tool.style
      state.reads = 0
      state.bankReads = 0
      for (let dx = 20; dx <= 240; dx += 10) {
        handle.dispatchEvent(new PointerEvent('pointermove', {
          pointerId, isPrimary: true, buttons: 1, clientX: start.x + dx, clientY: start.y,
        }))
      }
      return {
        reads: state.reads, left: tool.getBoundingClientRect().left,
        stable: tool.style.left === left && tool.style.top === top,
        transformed: getComputedStyle(tool).transform !== 'none',
      }
    }, start)
    assert.ok(burst.reads <= 2, JSON.stringify(burst))
    assert.equal(burst.left, 330)
    assert.ok(burst.stable && burst.transformed, 'moves within the drag leave layout coordinates alone')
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
    assert.equal(await desk.evaluate(({ tool }) => getComputedStyle(tool).transform), 'none')

    // Installed apps share the same gesture. Their fixed menus must again
    // use the viewport after release, cancellation or removal during capture.
    for (const end of ['pointercancel', 'lostpointercapture', 'detach']) {
      const origin = await desk.evaluate(({ bank }) => {
        const r = bank.getBoundingClientRect()
        return { x: r.x, y: r.y }
      })
      await page.mouse.move(origin.x + 30, origin.y + 20)
      await page.mouse.down()
      await page.mouse.move(origin.x + 51, origin.y + 33)
      const result = await desk.evaluate(({ bank, bankPointer }, end) => {
        const handle = bank.shadowRoot.querySelector('.handle')
        const send = (type, pointerId) => handle.dispatchEvent(new PointerEvent(type, { pointerId, isPrimary: true }))
        send('lostpointercapture', bankPointer + 99)
        const moving = getComputedStyle(bank).transform !== 'none'
        if (end === 'detach') {
          const parent = bank.parentNode
          bank.remove()
          parent.prepend(bank)
        } else send(end, bankPointer)
        send('pointermove', bankPointer)
        const { left, top } = bank.getBoundingClientRect()
        return { moving, left, top, transform: getComputedStyle(bank).transform }
      }, end)
      await page.mouse.up()
      assert.deepEqual(result, { moving: true, left: origin.x + 21, top: origin.y + 13, transform: 'none' }, end)
      assert.equal(await desk.evaluate(({ bank }) => bank.hasAttribute('dragging')), false, end)
    }
    console.log('Window drag, scroll and resize', burst)
  } finally {
    await desk.evaluate(({ host, stop }) => { stop(); host.remove() })
    await desk.dispose()
  }
}

// The fixture has no scene feed here. Both frames and the toolbar use CSS
// glass, including the stationary window behind the one being dragged.
export async function checkBackdropDrag(page, app) {
  const stack = await app.evaluateHandle(async el => {
    const root = el.shadowRoot
    const wasDocked = el.toolbars.config.docked
    el.toolbars.setDocked(true)
    await el.updateComplete
    const panels = ['studio-window', 'desktop-window'].map((tag, index) => {
      const panel = document.createElement(tag)
      panel.heading = 'Window'
      panel.style.cssText = 'left:' + (80 + index * 190) + 'px;top:140px;width:320px'
      panel.innerHTML = '<div style="height:180px"></div>'
      root.append(panel)
      return panel
    })
    await Promise.all(panels.map(panel => panel.updateComplete))
    return { panels, toolbar: root.querySelector('.top .glass'), dock: root.querySelector('.app-dock'), wasDocked, el }
  })
  const filters = () => stack.evaluate(({ panels, toolbar, dock }) =>
    [...panels.map(p => p.shadowRoot.querySelector('section.glass')), toolbar, dock].map(e => getComputedStyle(e).backdropFilter))
  try {
    const initial = await filters()
    for (const filter of initial) assert.match(filter, /^blur/)
    for (const index of [0, 1]) {
      const { x, y } = await stack.evaluate(({ panels }, i) => {
        const r = panels[i].shadowRoot.querySelector('.handle').getBoundingClientRect()
        return { x: r.left + 16, y: r.top + 16 }
      }, index)
      await page.mouse.move(x, y)
      await page.mouse.down()
      assert.deepEqual(await filters(), initial, 'a press alone leaves the desktop unchanged')
      await page.mouse.move(x + 50, y + 35, { steps: 4 })
      assert.deepEqual(await filters(), ['none', 'none', 'none', 'none'])
      await page.mouse.up()
      assert.deepEqual(await filters(), initial)
    }
  } finally {
    await stack.evaluate(({ panels, wasDocked, el }) => {
      for (const panel of panels) panel.remove()
      el.toolbars.setDocked(wasDocked)
    })
    await stack.dispose()
  }
}
