import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Time actual in-page events, excluding Playwright command round trips. The
// data-time attribute is set by the preview's first queue completion handler.
export async function timeLiveTile(button, tile) {
  await button.evaluate((trigger) => {
    trigger.addEventListener(
      'click',
      () => {
        const list = trigger.getRootNode().querySelector('article')
        const start = performance.now()
        let attachedMs
        const observer = new MutationObserver(() => {
          const canvas = list.querySelector('canvas[data-tile]')
          if (!canvas) return
          attachedMs ??= performance.now() - start
          if (!canvas.dataset.time) return
          observer.disconnect()
          performance.mark('first-live-tile', {
            detail: { attachedMs, notifiedMs: performance.now() - start },
          })
        })
        observer.observe(list, { childList: true, subtree: true, attributeFilter: ['data-time'] })
      },
      { once: true, capture: true },
    )
  })
  await button.click()
  await tile.waitFor()
  const timing = await tile.evaluate(() => performance.getEntriesByName('first-live-tile').at(-1).detail)
  assert.ok(timing.notifiedMs >= timing.attachedMs && timing.attachedMs > 0)
  console.log('Live tile from click (ms)', timing)
}

export async function checkFrameTrace(page, panel, score) {
  assert.equal(score.version, 1)
  assert.equal(score.score, null)
  for (const scene of score.scenes) {
    const { diagnostics } = scene
    assert.ok(diagnostics.submissions >= scene.count)
    assert.equal(diagnostics.cpuMs.count, diagnostics.submissions)
    assert.equal(diagnostics.gpuMs?.count ?? 0, scene.gpu.length)
    assert.equal(
      diagnostics.callbacks,
      diagnostics.submissions + diagnostics.queueSkips + diagnostics.pacedSkips,
    )
  }
  // The compact test restores a paused scene. Submit one frame on demand.
  await panel.evaluate((el) => el.lab.invalidate())
  await page.waitForFunction(() =>
    document
      .querySelector('cascade-lab')
      .lab.stats.recent()
      .some((s) => s.kind === 'submit'),
  )
  await panel.getByRole('img', { name: /Frame time in milliseconds/ }).waitFor()
  await panel.getByText(/CPU submit/).waitFor()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    panel.getByRole('button', { name: 'Download trace' }).click(),
  ])
  await download.saveAs('.cache/frame-trace.json')
  const result = JSON.parse(await readFile('.cache/frame-trace.json', 'utf8'))
  assert.equal(result.version, 1)
  assert.equal(result.adapter, score.adapter)
  assert.equal(result.gpuTimestamps, score.gpuTimestamps)
  assert.equal(result.summary.callbacks, result.samples.length)
  assert.ok(result.summary.cpuMs.mean >= 0)
  const draw = result.samples.find((s) => s.kind === 'submit')
  assert.ok(draw.width > 0 && draw.height > 0 && draw.quality)
  assert.equal(draw.scene, 0)
  assert.ok(draw.pending < draw.limit)
  assert.ok(draw.atMs <= result.capturedAtMs)
  assert.ok(draw.gpuMs === undefined || (result.gpuTimestamps && draw.gpuMs > 0))
  assert.ok(await panel.locator('.monitor').evaluate((el) => el.scrollWidth <= el.clientWidth))
  console.log('Frame trace', result.summary)
}
