import assert from 'node:assert/strict'

// Called from --studio, which uses Chrome's fake input and permission prompt.
export async function checkMicControls(page) {
  const app = page.locator('cascade-lab')
  const side = page.locator('side-chain')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const source = () => app.evaluate((el) => [el.lab.chain.mode ?? null, el.lab.audio.enabled])
  const signal = (mode) =>
    page.waitForFunction(
      (expected) => {
        const { chain } = document.querySelector('cascade-lab').lab
        return chain.mode === expected && chain.level > 0 && chain.value > 0
      },
      mode,
      { timeout: 45000 },
    )

  await button('Sound').click()
  await button('Open mixer · L').click()
  await button('Enable audio').click()
  await button('Mute audio').waitFor()
  await button('Close Channel mixer').click()
  assert.deepEqual(await source(), [null, true])
  const other = side.locator('settings-details[heading="Other inputs"] summary')
  await other.click()
  await button('Mix').click()
  assert.deepEqual(await source(), ['Mix', true])
  await button('Disconnect input').click()
  await other.click()

  await button('Water impacts').click()
  assert.deepEqual(await source(), ['Water', true])
  await button('All impacts').click()
  await app.evaluate((el) => {
    el.lab.sim.splash(el.lab.camera.target, el.lab.live)
    el.lab.step()
  })
  await signal('Water')
  await button('Disconnect input').click()
  await button('Animate the falls').click()
  assert.equal(await button('Voice').getAttribute('aria-pressed'), 'true')
  assert.deepEqual(await source(), [null, true])
  assert.deepEqual(
    await app.evaluate(({ lab: { settings: s } }) => [
      s.routes.flow & 16,
      s.routes.spray & 16,
      s.routeAmounts.flow[16],
      s.routeAmounts.spray[16],
      s.chainAdsr,
    ]),
    [16, 16, 0.74, 0.86, 46],
  )
  await button('Connect mic').click()
  await signal('Mic')
  assert.deepEqual(await source(), ['Mic', false])
  await page.screenshot({ path: '.cache/mic-visualizer.png' })
  await side.locator('settings-details[heading="External input compressor"] summary').click()
  const bypass = button('Compress external input')
  assert.equal(await bypass.getAttribute('aria-pressed'), 'false')
  await button('Even voice').click()
  assert.equal(await bypass.getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.chain.reduction > 0, undefined, {
    timeout: 10000,
  })
  const reduction = side.locator('#compression')
  await reduction.filter({ hasText: /^(?:0[.][1-9]|[1-9])/ }).waitFor({timeout:10000})
  await bypass.click()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.chain.reduction === 0)
  assert.equal(await reduction.textContent(), 'Off')
  await side.locator('settings-details[heading="External input compressor"] summary').click()
  await button('Threshold ADSR').click()
  assert.equal(await app.evaluate((el) => el.lab.settings.chainAdsr), 0)
  await button('Threshold ADSR').click()
  assert.equal(await app.evaluate((el) => el.lab.settings.chainAdsr), 46)
  await button('Disconnect sidechain').click()
  assert.deepEqual(await source(), [null, false])
  assert.equal(await app.evaluate((el) => el.lab.chain.value), 0)

  await button('Kick').click()
  await side.getByRole('button', { name: /^Add visual routes/ }).click()
  await button('Reset detector').click()
  await button('Restore previous').click()
  assert.equal(await button('Kick').getAttribute('aria-pressed'), 'true')
  assert.deepEqual(
    await app.evaluate(({ lab: { settings: s } }) => [s.routeAmounts.flow[16], s.routeAmounts.mist[16]]),
    [0.74, -0.24],
  )
  for (const field of ['Flow rate', 'Mist density', 'Spray'])
    await button(`Remove sidechain from ${field}`).click()
  await button('Reset detector').click()
  await side.locator('settings-details[heading="Input EQ"] summary').click()
  await button('Speech').click()
  assert.equal(await app.evaluate((el) => el.lab.settings.chainEqDGain), 4.5)
  await other.click()
  await side.locator('input[type=file]').setInputFiles('public/audio/water.wav')
  await signal('File')
  await side.locator('settings-details[heading="External input compressor"] summary').click()
  await button('Quiet room').click()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.chain.reduction > 0, undefined, {
    timeout: 10000,
  })
  await bypass.click()
  assert.deepEqual(await source(), ['File', false])
  await button('Disconnect input').click()
  await button('Open mixer · L').click()
  await button('Enable audio').waitFor()
  await button('Close Channel mixer').click()
  console.log('Mic exclusivity, visual routes, ADSR, detector reset, input EQ, Mix and WAV passed')
}
