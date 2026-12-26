import assert from 'node:assert/strict'

export async function checkWhitewater(page) {
  const frames = await page.evaluate(async () => {
    const seen = []
    for (const width of [640, 640, 390, 390]) {
      const studio = document.createElement('whitewater-studio')
      studio.style.cssText = `position:fixed;top:0;left:0;width:${width}px;z-index:20`
      studio.settings = { ...window.model.defaults }
      document.body.append(studio)
      try {
        for (let frame = 0; frame < 180; frame++) {
          await new Promise(requestAnimationFrame)
          const face = studio.shadowRoot?.querySelector('.face')
          if (!face) continue
          const strip = studio.shadowRoot.querySelector('.strip')
          const opacity = getComputedStyle(face).opacity
          if (getComputedStyle(strip).opacity !== opacity) throw Error('Separate WHITEWATER strip')
          if (opacity === '0') continue
          const art = face.querySelector('curtain-section')
          if (!art.hasAttribute('painted') || art.job || !art.pictures.has('front')) throw Error('Incomplete WHITEWATER picture')
          seen.push(width)
          break
        }
      } finally {
        studio.remove()
      }
    }
    return seen
  })
  assert.deepEqual(frames, [640, 640, 390, 390])
}
