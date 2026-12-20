// npm run play -- --test --background --interface --color-performance
// Time one edit per animation frame, through Lit and synchronous layout.
// This measures the editor CPU path only, excluding paint, GPU and the scene.
export async function profileColor(page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  const result = {}
  const measure = async (name, action, count = 40) => {
    result[name] = await page.evaluate(async ({ action, count }) => {
      const { defaults, applyPatch, updateWindowStyle } = window.model
      let win = document.querySelector('studio-window#color')
      let desk = win?.querySelector('color-console')
      const samples = []
      const field = window.colorTarget
      const rect = field?.getBoundingClientRect()
      const open = () => {
        win = document.createElement('studio-window')
        win.id = 'color'
        win.heading = 'Color'
        desk = document.createElement('color-console')
        desk.base = desk.settings = defaults
        desk.addEventListener('tune', ({ detail }) => {
          desk.base = desk.settings = applyPatch(desk.settings, detail)
        })
        updateWindowStyle(win.style, defaults)
        win.append(desk)
        document.body.append(win)
      }
      // Await the parent, active page and child updates before forcing layout.
      const settle = async () => {
        await desk.updateComplete
        const area = desk.shadowRoot.querySelector('color-plot, palette-editor, print-curve, color-zones, color-studio, zone-sends')
        await area.updateComplete
        const cycle = area.shadowRoot.querySelector('palette-cycling')
        await cycle?.updateComplete
        await cycle?.shadowRoot.querySelector('parameter-bank')?.updateComplete
        win.getBoundingClientRect()
      }
      for (let i = count === 1 ? 0 : -4; i < count; ++i) {
        await new Promise(requestAnimationFrame)
        if (action === 'open') win?.remove()
        const before = desk?.settings
        const frame = action === 'frame' ? { ...desk.base, flow: 5 + (i + 4) / 10 } : undefined
        const start = performance.now()
        if (action === 'open') open()
        else if (frame) desk.settings = frame
        else if (action === 'move') {
          field.dispatchEvent(new PointerEvent('pointermove', {
            pointerId: window.colorPointer, isPrimary: true, buttons: 1,
            clientX: rect.left + rect.width * (0.14 + ((i + 4) % 40) * 0.018),
            clientY: rect.top + rect.height * (0.5 + Math.sin(i * 0.17) * 0.24),
          }))
        } else if (action === 'slider') {
          field.value = String(50 + i)
          field.dispatchEvent(new Event('input'))
        } else field.dispatchEvent(new KeyboardEvent('keydown', { key: action, cancelable: true }))
        await settle()
        const elapsed = performance.now() - start
        if (action !== 'open' && desk.settings === before) throw Error('Color benchmark missed ' + action)
        if (i >= 0) samples.push(elapsed)
      }
      samples.sort((a, b) => a - b)
      const ms = (p) => +samples[Math.ceil(count * p) - 1].toFixed(2)
      return { samples: count, medianMs: ms(0.5), p95Ms: ms(0.95) }
    }, { action, count })
  }
  const desk = page.locator('studio-window#color color-console')
  async function edit(name, action, target) {
    await target.evaluate((el) => {
      window.colorTarget = el
      el.addEventListener('pointerdown', (e) => { window.colorPointer = e.pointerId }, { once: true })
    })
    if (action === 'move') {
      await target.hover()
      await page.mouse.down()
    }
    try {
      await measure(name, action)
    } finally {
      if (action === 'move') await page.mouse.up()
    }
  }
  await measure('First Color open', 'open', 1)
  await measure('Reopen Color', 'open', 25)
  await measure('Unrelated live frame', 'frame')
  const section = (name) => desk.getByRole('tab', {name, exact: true}).click()
  await section('Color EQ')
  const band = desk.locator('.node[data-band="1"]')
  await edit('Band hue step', 'ArrowRight', band)
  await edit('Band gain step', 'ArrowUp', band)
  await edit('Band width step', 'PageUp', band)
  await edit('Band drag', 'move', desk.locator('color-plot .surface'))
  await edit('EQ level slider', 'slider', desk.getByRole('slider', { name: 'Color EQ mix', exact: true }))
  await section('Palette')
  await edit('Palette stop step', 'ArrowRight', desk.locator('[data-stop="3"]'))
  await edit('Palette stop drag', 'move', desk.locator('palette-editor .strip'))
  await edit('Color field drag', 'move', desk.locator('color-plane .field'))
  await section('Tone')
  await edit('Middle gray step', 'ArrowUp', desk.getByRole('slider', { name: 'Curve point · Middle gray' }))
  await section('Mask')
  await edit('Mask edge drag', 'move', desk.locator('.mask-chart').first())
  await section('Materials')
  await edit('Waterfall fader', 'slider', desk.getByRole('slider', { name: 'Waterfall', exact: true }))
  await section('Tints')
  await edit('Tint field drag', 'move', desk.locator('color-plane .field'))
  await desk.evaluate((el) => {
    el.parentElement.remove()
    delete window.colorPointer
    delete window.colorTarget
  })
  await page.setViewportSize({ width: 1200, height: 800 })
  console.log('Color editor through Lit and layout at 1440×900, Chrome', page.context().browser().version())
  console.table(result)
}
