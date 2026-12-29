import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

// Compare the composited scene and the window's own video feed on one
// paused frame. The reference mesh is deliberately outside both crops.
export async function checkTextureBrowser(page) {
  const app = page.locator('cascade-lab')
  const shell = app.locator('studio-window#textures')
  const device = shell.locator('texture-studio')
  const video = device.getByRole('img', { name: 'Rendered scene' })
  const read = () => app.evaluate(el => ({
    paused: el.lab.sim.paused, time: el.lab.sim.time, audio: el.lab.audio.enabled,
    camera: el.lab.camera.camera.matrixWorld.toArray(),
  }))
  const settle = async () => {
    await page.waitForFunction(() => performance.getEntriesByName('cascade:materials').length &&
      !document.querySelector('cascade-lab').lab.dirty)
    await app.evaluate(async el => {
      await el.lab.device.queue.onSubmittedWorkDone()
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
  }
  const capture = async name => {
    await page.mouse.move(100, 280)
    await settle()
    const bounds = await video.boundingBox()
    const png = await page.screenshot({path: `.cache/textures-${name}.png`})
    return page.evaluate(async ({ png, bounds }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 100
      canvas.height = 60
      const ctx = canvas.getContext('2d')
      const read = (x, y, width, height) => {
        ctx.drawImage(image, x, y, width, height, 0, 0, 100, 60)
        return [...ctx.getImageData(0, 0, 100, 60).data].filter((_, i) => i % 4 !== 3)
      }
      return {
        output: read(bounds.x + bounds.width * .1, bounds.y + bounds.height * .12, bounds.width * .8, bounds.height * .76),
        scene: read(18, 205, 180, 365),
      }
    }, { bounds, png: png.toString('base64') })
  }
  await settle()
  const before = await read()
  await launcher(app).choose('textures')
  await video.waitFor()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.videoMonitors.size === 1)
  const dials = await device.locator('flow-slider').evaluateAll(async sliders => {
    await Promise.all(sliders.map(slider => slider.updateComplete))
    return sliders.map(slider => ({
      key: slider.param, value: slider.value, expected: slider.sources?.[slider.param],
      direct: slider.direct, rendered: !!slider.shadowRoot.querySelector('input[type=range]'),
    }))
  })
  assert.ok(dials.length > 0, 'Missing texture dials')
  for (const dial of dials) {
    assert.equal(dial.direct, false, dial.key)
    assert.ok(dial.rendered && Number.isFinite(dial.value), dial.key)
    assert.equal(dial.value, dial.expected, dial.key)
  }
  const neutral = await capture('initial')
  const hue = device.getByRole('slider', {name: 'Material hue'})
  await hue.press('End')
  const rotated = await capture('rotated')
  await hue.dblclick()
  const reset = await capture('restored')
  await device.getByLabel('Texture preset', {exact:true}).selectOption('Risograph')
  const comic = await capture('print')
  assert.equal(await device.getByRole('combobox', {name: 'Texture mode', exact:true}).innerText(), 'Comic ink')
  assert.equal(await app.evaluate(el => el.lab.settings.misprint), 3)
  for (const part of ['output','scene']) {
    const delta = sample => neutral[part].reduce((sum, v, i) => sum + Math.abs(v - sample[part][i]), 0) / neutral[part].length
    console.log(part,'mean absolute RGB changes',delta(rotated),delta(reset),delta(comic))
    assert.ok(delta(rotated) > 1, `${part} ignored material hue`)
    assert.ok(delta(reset) < 1, `${part} failed to restore on double click`)
    assert.ok(delta(comic) > 3, `${part} ignored the print`)
  }
  assert.deepEqual(await read(), before)
  await shell.getByRole('button', {name:/^Fold /}).first().click()
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.videoMonitors.size)
  await launcher(app).choose('textures')
  await video.waitFor()
  assert.equal(await device.getByLabel('Texture preset', {exact:true}).inputValue(), 'Risograph')
  await shell.getByRole('button',{name:/^Close /}).first().click()
  assert.equal(await app.evaluate(el => el.lab.videoMonitors.size), 0)
  console.log('Textures output, camera, playback and monitor lifetime passed')
}
