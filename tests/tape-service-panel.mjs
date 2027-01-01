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

/** Switch the actual recorder, keeping the strip, power and wet level. */
export async function checkTapeFormats(desk) {
  const format = name => desk.getByRole('group', { name: 'Tape format' }).getByRole('button', { name, exact:true }).click()
  const read = () => desk.evaluate(el => {
    const s = el.settings
    return [s.audioTapeMachine, s.audioTapeMix, s.audioTapeBypass, s.audioTapeShellStock]
  })
  const before = await read()
  const clock = desk.getByRole('combobox', { name:'DAT clock' })
  await format('DAT')
  await clock.waitFor()
  await format('Reel')
  await clock.waitFor({state:'detached'})
  await format('Cassette')
  assert.equal(await desk.locator('.deck footer b').textContent(), 'TAPELORD')
  const picture = desk.locator('svg.cassette')
  await picture.waitFor()
  assert.equal(await desk.locator('.reel').count(), 0)
  assert.equal(await picture.locator('.sprocket').count(), 2)
  const glass = desk.locator('tape-meters')
  const bars = glass.locator('.channel[role=meter]')
  await bars.first().waitFor()
  assert.equal(await bars.count(), 2)
  assert.equal(await bars.locator('.segments i').count(), 48)
  assert.equal(await glass.locator('.ruler span').count(), 24)
  const changeDisplay = glass.getByRole('button', {name:'Use needle meters'})
  await changeDisplay.click()
  await glass.locator('needle-gauge').first().waitFor()
  await changeDisplay.click()
  await bars.first().waitFor()
  const monitor = desk.getByRole('group', {name:'Monitor',exact:true})
  const initial = await desk.evaluate(el => el.settings.audioTapeShellMonitor)
  const modes = ['Tape', 'Mono', 'Source']
  for (const mode of [2,1,0,initial]) {
    const key = monitor.getByRole('button', {name:modes[mode],exact:true})
    await key.click()
    await monitor.getByRole('button', {name:modes[mode],exact:true,pressed:true}).waitFor()
    assert.equal(await desk.evaluate(el => el.settings.audioTapeShellMonitor),mode)
    assert.equal(await monitor.getByRole('button',{pressed:true}).count(),1)
  }
  const stock = desk.getByRole('combobox', { name: 'Formulation' })
  await stock.selectOption('4')
  await desk.locator('svg.cassette[aria-label*="Metal"]').waitFor()
  for (const title of ['Record','Heads','Transport','Noise','Wear','Calibrate']) {
    await desk.locator('.compact nav').getByRole('button', { name:title, exact:true }).click()
    const grid = desk.locator('.compact .service-grid')
    await grid.waitFor()
    assert.equal(await grid.getAttribute('aria-label'), title)
    for (const width of [890,390,278,238]) {
      const wide = await desk.evaluate((el, width) => {
        el.style.width = width + 'px'
        const nodes = el.shadowRoot.querySelectorAll('.deck,.formats,.recorder,.listen,.blend,.keys,.bank,.pair,.service-grid,.compact nav,.service button,.device-choice')
        return [...nodes].filter(n => n.scrollWidth > n.clientWidth + 1)
          .map(n => [n.className, n.scrollWidth, n.clientWidth])
      }, width)
      assert.deepEqual(wide, [], title + ' ' + width + ' ' + JSON.stringify(wide))
    }
  }
  await desk.evaluate(el => el.style.removeProperty('width'))
  await format('Reel')
  await desk.locator('svg.reel').first().waitFor()
  assert.deepEqual(await read(), [...before.slice(0,3),4])
  await format('Cassette')
  await desk.locator('svg.cassette[aria-label*="Metal"]').waitFor()
  await stock.selectOption(String(before[3]))
  await format('Reel')
  assert.deepEqual(await read(), before)
}
