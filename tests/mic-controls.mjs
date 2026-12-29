import { launcher } from './app-launcher.mjs'
import assert from 'node:assert/strict'

// Called from --studio, which uses Chrome's fake input and permission prompt.
export async function checkMicControls(page) {
  const app = page.locator('cascade-lab')
  const side = page.locator('side-chain')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const source = () => app.evaluate((el) => [el.lab.chain.mode ?? null, el.lab.audio.enabled])
  const signal = async (mode) => {
    // Use the same elapsed-time polling as compression. A software renderer
    // can hold the next animation callback after the detector has updated.
    try {
      await page.waitForFunction(
        (expected) => {
          const { chain } = document.querySelector('cascade-lab').lab
          return chain.mode === expected && chain.level > 0 && chain.value > 0
        },
        mode,
        { timeout: 45000, polling: 50 },
      )
    } catch (error) {
      console.error('Expected signal', mode, await app.evaluate(({ lab: { chain, settings, sim, audio } }) => ({
        mode: chain.mode, pending: chain.pending, error: chain.error, paused: sim.paused, suspended: chain.suspended,
        enabled: audio.enabled, input: chain.input, level: chain.level, value: chain.value,
        gain: settings.chainGain, depth: settings.chainDepth, gate: settings.chainGate,
      })))
      throw error
    }
  }

  // A software GPU can spend several seconds preparing a new scene while
  // Web Audio keeps running. Allow the same time as the live signal check.
  const compression = async () => {
    try {
      await page.waitForFunction(() => document.querySelector('cascade-lab').lab.chain.reduction > 0, undefined, {
        timeout: 45000, polling: 50,
      })
    } catch (error) {
      console.error('External compressor', await app.evaluate(({ lab: { chain, settings, sim } }) => ({
        mode: chain.mode, paused: sim.paused, enabled: settings.chainCompress,
        input: chain.input, level: chain.level, threshold: settings.chainCompThreshold, reduction: chain.reduction,
      })))
      throw error
    }
  }
  const tab = name => side.getByRole('tab',{name,exact:true}).click()
  const choose = mode => side.getByLabel('Choose source',{exact:true}).selectOption(mode)
  const power = page.getByRole('switch',{name:'Master audio'})
  const preset = async (subject, label) => {
    await side.getByLabel(subject+' preset',{exact:true}).selectOption({label})
    assert.equal(await button('Apply '+subject+' preset').count(), 0)
  }
  const responseTab = async () => {
    await launcher(app).choose('sensor')
    await sensor.getByRole('tab', { name: 'Input response' }).click()
  }
  const response = async (name,scope) => {
    await responseTab()
    await sensor.getByLabel('Response preset',{exact:true}).selectOption(name)
    await sensor.getByLabel('Response scope',{exact:true}).selectOption(scope)
    await button('Apply response').click()
    await button('Close Sens0R').click()
  }
  await launcher(app).choose('mixer')
  await power.click()
  await button('Close Channel mixer').click()
  assert.deepEqual(await source(), [null, true])
  await launcher(app).choose('input')
  await choose('Mix')
  await button('Connect Mix').click()
  assert.deepEqual(await source(), ['Mix', true])
  await button('Disconnect input').click()
  await launcher(app).choose('sensor')
  await app.locator('#sensor').getByRole('tab',{ name:'Water pickup' }).click()
  const sensor = app.locator('#sensor sensor-studio')
  await button('Connect Water').click()
  assert.deepEqual(await source(), ['Water', true])
  await sensor.getByRole('tab',{name:'Contacts'}).click()
  await sensor.getByLabel('Impact preset',{exact:true}).selectOption({label:'All impacts'})
  assert.equal(await button('Apply Impact preset').count(),0)
  assert.equal(await app.evaluate(el => el.lab.settings.senseRain),0.45)
  await app.evaluate((el) => {
    el.lab.sim.splash(el.lab.camera.target, el.lab.live)
    el.lab.step()
  })
  await signal('Water')
  await button('Disconnect Water').click()
  await button('Close Sens0R').click()
  await response('Voice','Detector and targets')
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
  await tab('Source')
  await choose('Mic')
  // The smoke harness freezes the first rendered frame. External
  // detectors follow the simulation transport, including pause.
  const paused = await app.evaluate(el => el.lab.sim.paused)
  if (paused) await button('Resume').click()
  await button('Connect mic').click()
  await signal('Mic')
  assert.deepEqual(await source(), ['Mic', false])
  await page.screenshot({ path: '.cache/mic-visualizer.png' })
  await tab('Input chain')
  const bypass = side.getByRole('switch', {name: 'Compress external input', exact: true})
  assert.equal(await bypass.getAttribute('aria-checked'), 'false')
  await preset('Input compressor','Even voice')
  assert.equal(await bypass.getAttribute('aria-checked'), 'true')
  await compression()
  const reduction = side.getByRole('meter',{name:'Input gain reduction'})
  assert.ok(Number(await reduction.getAttribute('aria-valuenow')) >= 0)
  await bypass.click()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.chain.reduction === 0)
  assert.equal(await bypass.getAttribute('aria-checked'),'false')
  if (paused) await button('Pause').click()
  console.log('Mic signal, mute and compression passed')
  await responseTab()
  await button('Threshold ADSR').click()
  assert.equal(await app.evaluate((el) => el.lab.settings.chainAdsr), 0)
  await button('Threshold ADSR').click()
  assert.equal(await app.evaluate((el) => el.lab.settings.chainAdsr), 46)
  await button('Close Sens0R').click()
  await button('Disconnect input').click()
  assert.deepEqual(await source(), [null, false])
  assert.equal(await app.evaluate((el) => el.lab.chain.value), 0)

  await response('Kick','Detector only')
  await response('Kick','Targets only')
  await responseTab()
  await button('Reset detector').click()
  await button('Undo Reset detector').click()
  await sensor.getByRole('tab', { name: 'Matrix', exact: true }).click()
  assert.deepEqual(
    await app.evaluate(({ lab: { settings: s } }) => [s.routeAmounts.flow[16], s.routeAmounts.mist[16]]),
    [0.74, -0.24],
  )
  const matrix = sensor.locator('input-targets[matrix]')
  for (const field of ['Flow rate', 'Mist density', 'Spray'])
    await matrix.getByRole('button', { name: `Remove ${field} connection`, exact: true }).click()
  assert.deepEqual(await app.evaluate(({ lab: { settings: s } }) =>
    ['flow', 'mist', 'spray'].map(key => s.routes[key] & 16)), [0, 0, 0])
  await sensor.getByRole('tab', { name: 'Input response' }).click()
  await button('Reset detector').click()
  await button('Close Sens0R').click()
  await tab('Input chain')
  await side.getByLabel('Input EQ preset', { exact:true }).selectOption({ label:'Speech' })
  assert.equal(await side.getByRole('button', { name:'Apply Input EQ preset' }).count(),0)
  assert.equal(await app.evaluate((el) => el.lab.settings.chainEqDGain), 4.5)
  await tab('Source')
  console.log('ADSR, response recall, mapping and input EQ passed')
  assert.equal(await side.locator('input[type=file]').count(), 0)
  await button('Test mic').click()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.chain.testing === 'Mic')
  assert.deepEqual(await source(), [null, false])
  await button('Use this mic').click()
  if (paused) await button('Resume').click()
  await signal('Mic')
  await tab('Input chain')
  await preset('Input compressor','Quiet room')
  await compression()
  await bypass.click()
  assert.deepEqual(await source(), ['Mic', false])
  await button('Disconnect input').click()
  if (paused) await button('Pause').click()
  await button('Close Input').click()
  await launcher(page.locator('cascade-lab')).choose('mixer')
  assert.equal(await power.getAttribute('aria-checked'),'false')
  await button('Close Channel mixer').click()
  console.log('Mic exclusivity, visual routes, ADSR, detector reset, input EQ, and Mix passed')
}
