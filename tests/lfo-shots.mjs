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
  await shoot('1-a-to-d', async () => {})
  await shoot('2-e-to-h', () => press('Edit LFO F'))
  await shoot('3-fm', () => press('LFO F · FM from C'))
  await shoot('4-fold-squish', async () => {
    await press('Edit LFO E wave')
    await patch({ fmF: 25, fmFromF: 'C', foldE: 70, squishE: 45, foldF: 40, squishG: -80, shapeG: 'Triangle', rateG: .5 })
  })
  await shoot('5-wave-row', async () => {}, rack.locator('.wave'))
  await shoot('6-letters-turned', async () => {
    await patch({ routes: { squishE: 1 } })
    await press('LFO E–H · Squish')
  }, rack.locator('.wave'))
  await shoot('7-narrow', () => page.setViewportSize({ width: 390, height: 1400 }))
}
