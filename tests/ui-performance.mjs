// npm run play -- --test --interface --ui-performance
// CPU time through Lit's update and synchronous style/layout. Excludes GPU
// previews, image decode and paint. Use the same viewport and browser for A/B.
export async function profileInterface(page) {
  const timings = await page.evaluate(async () => {
    const results = {}
    const measure = async (name, update, count = 25, batch = 1) => {
      const samples = []
      for (let i = -2; i < count; ++i) {
        await new Promise(requestAnimationFrame)
        const start = performance.now()
        for (let j = 0; j < batch; ++j) {
          await update()
          document.body.getBoundingClientRect()
        }
        if (i >= 0) samples.push((performance.now() - start) / batch)
      }
      samples.sort((a, b) => a - b)
      const percentile = (p) => Number(samples[Math.floor(count * p)].toFixed(3))
      results[name] = { samples: count, batch, medianMs: percentile(0.5), p95Ms: percentile(0.95) }
    }
    const panel = document.querySelector('flow-inspector')
    panel.tab = 'World'
    panel.expanded = 'Palm trees'
    await panel.updateComplete
    const slider = [...panel.shadowRoot.querySelectorAll('flow-slider')].find((s) => s.param === 'wind')
    const input = slider.shadowRoot.querySelector('input')
    let direction = true
    await measure(
      'World slider input',
      async () => {
        direction = !direction
        input.value = direction ? input.min : input.max
        input.dispatchEvent(new Event('input'))
        await panel.updateComplete
        await slider.updateComplete
      },
      25,
      10,
    )
    const rack = document.createElement('lfo-rack')
    Object.assign(rack, { settings: panel.settings, pins: panel.pins, time: 0, style: 'width:902px' })
    document.body.prepend(rack)
    await rack.updateComplete
    await measure(
      'LFO clock tick',
      async () => {
        rack.time += 0.04
        await rack.updateComplete
      },
      25,
      10,
    )
    rack.remove()
    panel.tab = 'Quick'
    panel.settings = { ...window.model.defaults }
    panel.expanded = ''
    panel.time = 1
    await panel.updateComplete
    let library
    await measure('Open gallery', async () => {
      library = document.createElement('preset-browser')
      document.body.append(library)
      await library.updateComplete
      library.remove()
    })
    document.body.append(library)
    const root = library.shadowRoot
    const cards = root.querySelectorAll('.tile')
    let i = 0
    await measure(
      'Gallery hover',
      async () => {
        // One column. A card further right waits before it takes over the details.
        cards[(i % 3) * 3].dispatchEvent(new PointerEvent('pointerleave'))
        cards[(++i % 3) * 3].dispatchEvent(new PointerEvent('pointerenter'))
        await library.updateComplete
      },
      25,
      10,
    )
    if (library.inspected !== cards[(i % 3) * 3].querySelector('scene-thumb').index)
      throw Error('Hover benchmark did not inspect the requested card')
    const search = root.querySelector('input')
    await measure('Filter and clear', async () => {
      for (const query of ['lunar falls', '']) {
        search.value = query
        search.dispatchEvent(new Event('input'))
        await library.updateComplete
        root.querySelector('article').getBoundingClientRect()
      }
    })
    library.remove()
    return { count: cards.length, results }
  })
  console.log('Lit + layout milliseconds per operation at 1200×800 for', timings.count, 'presets')
  console.table(timings.results)
}
