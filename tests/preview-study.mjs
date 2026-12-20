import assert from 'node:assert/strict'

// npm run play -- --test --background --smoke-only --pictures --preview-study
// Start at the same click for first and repeat visits. The canvas data-time
// attribute is updated after each live WebGPU queue completion notification.
export async function studyPreviews(page) {
  const app = page.locator('cascade-lab')
  const library = page.locator('preset-browser')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const visit of ['first', 'repeat']) {
    const times = await app.evaluate(
      async (el, visit) => {
        const initial = el.lab.sim.time
        const canvas = GPUCanvasContext.prototype
        const configure = canvas.configure
        const get = canvas.getCurrentTexture
        const encoder = GPUCommandEncoder.prototype
        const copy = encoder.copyTextureToBuffer
        const result = {
          visit,
          resident: !!el.lab.previewStage?.renderer,
          pending: el.lab.previewPacer.pending,
          peakLive: 0,
        }
        const begin = performance.now()
        const time = () => Math.round(performance.now() - begin)
        canvas.configure = function (options) {
          if (this.canvas instanceof HTMLCanvasElement && this.canvas.matches('.frame canvas')) {
            result.configureMs = time()
            configure.call(this, options)
            result.configuredMs = time()
          } else configure.call(this, options)
        }
        canvas.getCurrentTexture = function () {
          if (this.canvas instanceof HTMLCanvasElement && this.canvas.matches('.frame canvas')) {
            result.acquireMs ??= time()
            result.peakLive = Math.max(result.peakLive, el.lab.previewPacer.pending + 1)
          }
          return get.call(this)
        }
        encoder.copyTextureToBuffer = function (source, target, size) {
          if (target.buffer.label === 'Library pixels' && !result.firstCopyWidth) {
            result.firstCopyWidth = source.texture.width
            result.copyMs = time()
          }
          return copy.call(this, source, target, size)
        }
        try {
          el.shadowRoot.querySelector('.scene').click()
          await el.updateComplete
          const browser = el.shadowRoot.querySelector('preset-browser')
          await browser.updateComplete
          const root = browser.shadowRoot
          const player = root.querySelector('.frame canvas')
          const thumbnail = root.querySelector('.frame scene-thumb').shadowRoot
          result.openMs = time()
          const frames = new Promise((resolve) => {
            const observer = new MutationObserver(() => {
              if (!player.dataset.time) return
              if (!result.firstMs) result.firstMs = time()
              else {
                result.nextMs = time()
                observer.disconnect()
                resolve()
              }
            })
            observer.observe(player, { attributeFilter: ['data-time'] })
          })
          const image = new Promise((resolve) => {
            const check = () => {
              const img = thumbnail.querySelector('img')
              if (!img) return
              result.pictureMs = time()
              observer.disconnect()
              resolve(
                img.decode().then(() => {
                  result.decodedMs = time()
                  result.width = img.naturalWidth
                  const brush = Object.assign(document.createElement('canvas'), {
                    width: 32,
                    height: 18,
                  }).getContext('2d')
                  brush.drawImage(img, 0, 0, 32, 18)
                  const pixels = brush.getImageData(0, 0, 32, 18).data
                  result.colors = new Set(new Uint32Array(pixels.buffer)).size
                }),
              )
            }
            const observer = new MutationObserver(check)
            observer.observe(thumbnail, { childList: true })
            check()
          })
          let timer
          try {
            await Promise.race([
              Promise.all([frames, image]),
              new Promise((_resolve, reject) => {
                timer = setTimeout(() => reject(Error(`No live picture ${JSON.stringify(result)}`)), 150000)
              }),
            ])
          } finally {
            clearTimeout(timer)
          }
          result.paused = el.lab.sim.time === initial
          const selected = root.querySelector('.card[aria-pressed=true] scene-thumb')
          result.shared = selected.shadowRoot.querySelector('img')?.src === thumbnail.querySelector('img').src
          return result
        } finally {
          canvas.configure = configure
          canvas.getCurrentTexture = get
          encoder.copyTextureToBuffer = copy
        }
      },
      visit,
      { timeout: 180000 },
    )
    assert.ok(times.paused)
    assert.equal(times.peakLive, 1)
    assert.ok(times.nextMs >= times.firstMs && times.firstMs >= times.acquireMs)
    assert.equal(times.width, 256)
    assert.ok(times.colors > 45)
    assert.ok(times.shared)
    if (visit === 'first') assert.equal(times.firstCopyWidth, 384)
    else assert.notEqual(times.firstCopyWidth, 384)
    if (times.copyMs !== undefined) assert.ok(times.copyMs >= times.acquireMs)
    console.log('Live detail', times)
    await page.screenshot({ path: `.cache/preview-${visit}.png` })
    await library.getByRole('button', { name: 'Close scene library' }).click()
  }
}
