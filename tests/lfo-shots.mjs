// Pictures of LFO Studio for a look, with no checks. Each one stands alone, so a
// control that is missing costs one picture and not the rest.
import { mkdir } from 'node:fs/promises'

export async function shootLfoStudio(page) {
  await mkdir('.cache/shots', { recursive: true })
  await page.setViewportSize({ width: 1240, height: 1000 })
  await page.evaluate(() => {
    const { defaults, modulate, applyPatch, retune, editMapping, updateWindowStyle } = window.model
    document.querySelector('settings-explorer')?.remove()
    const shell = document.createElement('studio-window')
    Object.assign(shell, { id: 'lfo', className: 'instrument', heading: 'LFO Studio' })
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    Object.assign(view, { standalone: true, app: 'lfo', owner: {}, seconds: 1.625, readTime: () => view.seconds, playing: false, audible: false })
    view.show = base => {
      view.base = base
      view.settings = modulate(base, view.seconds)
    }
    const apply = patch => view.show(retune(view.base, applyPatch(view.base, patch), view.seconds))
    view.addEventListener('tune', e => apply(e.detail))
    view.addEventListener('map-lfo', ({ detail: { key, bit } }) => {
      const routes = { ...view.base.routes }, mask = (routes[key] ?? 0) ^ bit
      if (mask) routes[key] = mask
      else delete routes[key]
      apply({ routes })
    })
    view.addEventListener('route-amount', e => apply(editMapping(view.base, e.detail)))
    view.show({ ...defaults })
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('studio-window#lfo'), rack = shell.locator('lfo-rack')
  await rack.waitFor()
  const press = name => rack.getByRole('button', { name, exact: true }).click()
  const patch = values => page.evaluate(values => {
    const view = document.querySelector('#lfo instrument-view')
    view.show({ ...view.base, ...values })
  }, values)
  const shoot = async (name, prepare, target = shell) => {
    try {
      await prepare()
      await page.mouse.move(2, 2)
      await page.waitForTimeout(150)
      await target.screenshot({ path: `.cache/shots/${name}.png` })
      const box = await target.boundingBox()
      console.log(name, Math.round(box.width) + ' × ' + Math.round(box.height))
    } catch (error) { console.log(name, 'failed ·', error.message.split('\n')[0]) }
  }
  await shoot('1-lfo-a', async () => {})
  await shoot('2-envelope', async () => {
    await press('Edit LFO F')
    await patch({ envelopeF: true, delayF: .3, attackF: .9, attackCurveF: 55, decayF: .8, decayCurveF: 45, sustainF: 45, holdF: 1.1, releaseF: 1.2, releaseCurveF: 60, rateF: 2 })
  })
  await shoot('3-bent', async () => {
    await press('Edit LFO G')
    await patch({ shapeG: 'Sine', rateG: .5, fmG: 30, fmFromG: 'C', foldG: 45, squishG: 40, envelopeG: true, envelopeToG: 'Fold', attackCurveG: -60, releaseCurveG: 40,
      routes: { foldG: 1, flow: 64, mist: 64, attackG: 2 } })
  })
  await shoot('4-gate', async () => {
    await press('Edit LFO H')
    await patch({ shapeH: 'Probability gate' })
  })
  await shoot('5-narrow', async () => {
    await press('Edit LFO F')
    await page.setViewportSize({ width: 390, height: 1500 })
  })
}
