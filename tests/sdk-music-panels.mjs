import assert from 'node:assert/strict'

// Exercise the actual packaged editors, including the non-MIDI effects and
// modulators. Opening or closing a face must not create a patch or start audio.
export async function musicPanelChecks(page) {
  const baseline = await page.evaluate(async () => {
    const { desktop, project, transport } = window.waterfallMusic
    desktop.close('midi')
    return {
      ids: desktop.apps.map(app => app.id).filter(id => id.startsWith('constellation-')),
      rack: JSON.stringify(project.constellation),
      playing: transport.playing,
      context: !!project.audio.context,
    }
  })
  assert.equal(baseline.ids.length, 66)
  assert.equal(new Set(baseline.ids).size, baseline.ids.length)
  assert.equal(baseline.playing || baseline.context, false)
  for (const app of baseline.ids) {
    const id = app.slice('constellation-'.length)
    await page.evaluate(id => window.waterfallMusic.desktop.open(id), app)
    const panel = page.locator('[data-instrument="' + id + '"]')
    await panel.waitFor({ state: 'visible' })
    const { width, height } = await panel.boundingBox()
    assert.ok(width >= 120 && height > 25, app + ' has no usable face')
    assert.equal(await panel.locator('music-toolbar, input[type=file]').count(), 0, id)
    assert.equal(await page.locator('music-toolbar').count(), 0, app)
    await page.evaluate(id => window.waterfallMusic.desktop.close(id), app)
    await panel.waitFor({ state: 'detached' })
  }
  const result = await page.evaluate(() => {
    const { project, transport } = window.waterfallMusic
    return [JSON.stringify(project.constellation), transport.playing, !!project.audio.context]
  })
  assert.deepEqual(result, [baseline.rack, false, false])
}
