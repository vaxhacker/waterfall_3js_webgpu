import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

export async function checkPX24Mapping(app, page) {
  const apps = launcher(app)
  const face = app.locator('studio-window#px24 px24-studio')
  const texture = app.locator('studio-window#textures')
  const button = (area, name) => area.getByRole('button', { name, exact: true })
  const state = () => app.evaluate(el => {
    const s = el.editable
    return [s.textureScale, s.routes, s.chainLanes, s.routeAmounts, s.audioTempo, s.audioSwing]
  })
  const lanes = () => app.evaluate(el => el.editable.px24?.lanes.map(lane => lane.key))
  await apps.choose('textures')
  await button(texture, 'LFO A · Texture scale').click()
  const before = await state()
  await apps.choose('px24')
  await button(face, 'Map lane A').click()
  await apps.choose('textures')
  await texture.getByRole('slider', { name: 'Texture scale', exact: true }).tap()
  assert.deepEqual(await lanes(), ['textureScale', 'mist'])
  assert.deepEqual(await state(), before)
  await apps.choose('px24')
  await face.getByRole('checkbox', { name: 'Layer LFO and SC on lane A' }).check()
  assert.equal(await app.evaluate(el => el.editable.px24.lanes[0].layered), true)
  assert.deepEqual(await state(), before)
  await button(face, 'Map lane B').click()
  await page.keyboard.press('Escape')
  await button(face, 'Map lane B').waitFor()
  assert.deepEqual(await lanes(), ['textureScale', 'mist'])
  assert.equal(await app.locator('studio-window#orbita').count(), 0)
  assert.deepEqual(await state(), before)
}
