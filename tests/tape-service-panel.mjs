import assert from 'node:assert/strict'

// Operate the actual deck. The same exercise can run in the full mixer
// or a small test document with no live audio graph or graphics device.
export async function checkTapeService(desk) {
  const service = desk.locator('.service')
  const toggle = service.locator('.service-toggle')
  assert.equal(await toggle.getAttribute('aria-expanded'),'false')
  assert.equal(await desk.locator('tape-scope').count(),0)
  await toggle.click()
  const panel = name => service.getByRole('button',{ name, exact: true }).click()
  const scope = service.locator('tape-scope')
  await scope.scrollIntoViewIfNeeded()
  await scope.getByRole('status').filter({ hasText: 'THD' }).waitFor({ timeout: 15000 })
  assert.equal(await scope.locator('polyline').count(),3)
  const saved = await desk.evaluate(el => el.settings.audioTapeQuality)
  const quality = service.getByRole('combobox',{ name: 'Quality' })
  await quality.selectOption('2')
  assert.equal(await desk.evaluate(el => el.settings.audioTapeQuality),2)
  await quality.selectOption(String(saved))
  for (const title of ['Alignment','Heads','Noise','Flange']) {
    await panel(title)
    assert.equal(await service.locator('.service-grid').getAttribute('aria-label'),title)
    for (const width of [920,448,390,278,238]) {
      const overflow = await desk.evaluate((el,width) => {
        el.style.width = width+'px'
        const nodes = el.shadowRoot.querySelectorAll('.service, .service-grid, .service button, .service label, .service select, .service .device-choice')
        return [...nodes].filter(n => n.scrollWidth > n.clientWidth + 1)
          .map(n => [n.localName,n.className,n.clientWidth,n.scrollWidth])
      },width)
      assert.deepEqual(overflow,[],title+' '+width+' '+JSON.stringify(overflow))
    }
  }
  await desk.evaluate(el => el.style.removeProperty('width'))
  const before = await desk.evaluate(el => el.settings.audioTapeThrow)
  await panel('Throw reel')
  assert.equal(await desk.evaluate(el => el.settings.audioTapeThrow),1 - before)
  await panel('Throw reel')
  await desk.evaluate(el => el.openSetting('audioTapeAzimuth'))
  await service.locator('.service-grid[aria-label="Heads"]').waitFor()
  await toggle.click()
  assert.equal(await scope.count(),0)
}
