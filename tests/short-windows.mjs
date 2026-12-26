import assert from 'node:assert/strict'

const apps = { icicle: 'icicle-studio', spheres: 'spheres-studio', ripplez: 'ripplez-studio', whitewater: 'whitewater-studio', foam: 'foam-studio', wrlds: 'wrlds-studio', pelt: 'pelt-studio', oldgrowth: 'old-growth-studio' }
const sizes = [[1280, 600], [844, 390], [667, 375]]

/** Every control of the picture apps can be reached in a short window: on a
 * low laptop screen and on a phone held sideways. */
export async function checkShortWindows(page) {
  const viewport = page.viewportSize()
  try {
    for (const [id, tag] of Object.entries(apps)) {
      await page.evaluate(id => {
        const { defaults, Simulation, updateWindowStyle } = window.model
        const frame = document.createElement('studio-window'), view = document.createElement('instrument-view')
        Object.assign(frame, { id, className: 'instrument', heading: id, subtitle: 'Cascade' })
        frame.style.zIndex = '9999'
        const settings = { ...defaults, orbCount: 3, vrMill: 1 }, sim = new Simulation()
        Object.assign(view, { standalone: true, app: id, base: settings, settings, readTime: () => 0, readSpheres: () => sim })
        updateWindowStyle(frame.style, settings)
        frame.append(view)
        document.body.append(frame)
      }, id)
      const frame = page.locator(`studio-window#${id}`)
      await frame.locator(tag).waitFor()
      // The strip for mapping and pins belongs to the control in use.
      if (id === 'spheres') await frame.getByRole('button', { name: 'Dials', exact: true }).click()
      await frame.getByRole('slider').first().focus()
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        await page.waitForTimeout(150)
        const { controls, lost } = await frame.evaluate(unreachable)
        assert.ok(controls > 10, `${id} at ${width} × ${height} has its controls`)
        assert.deepEqual(lost, [], `${id} at ${width} × ${height}`)
      }
      await frame.evaluate(el => el.remove())
    }
    await checkCovered(page)
  } finally {
    await page.setViewportSize(viewport)
  }
}

/** The picture of Chroma Flow stays in its own box. Without its anchor it
 * filled the window, and lay over the title bar and Close. */
async function checkCovered(page) {
  await page.evaluate(() => {
    const { CameraRig, defaults, DyeFlow, updateWindowStyle } = window.model
    const frame = document.createElement('studio-window'), view = document.createElement('instrument-view')
    Object.assign(frame, { id: 'chroma', className: 'instrument', heading: 'Chroma Flow', subtitle: 'Cascade' })
    frame.style.zIndex = '9999'
    Object.assign(view, { standalone: true, app: 'chroma', base: defaults, settings: defaults, rig: new CameraRig(), dye: new DyeFlow() })
    updateWindowStyle(frame.style, defaults)
    frame.append(view)
    document.body.append(frame)
  })
  const frame = page.locator('studio-window#chroma')
  try {
    await frame.locator('dye-print canvas').waitFor()
    for (const [width, height] of [...sizes, [320, 568], [1280, 800]]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(150)
      const { close, canvas, print } = await frame.evaluate(el => {
        const size = item => { const { x, y, width, height } = item.getBoundingClientRect(); return [x, y, width, height].map(Math.round) }
        const button = [...el.shadowRoot.querySelectorAll('button')].find(item => /close/i.test(item.ariaLabel ?? item.textContent))
        const box = button.getBoundingClientRect()
        const print = el.querySelector('instrument-view').shadowRoot.querySelector('chroma-flow').shadowRoot.querySelector('dye-print')
        let top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        while (top?.shadowRoot && top !== print) {
          const inner = top.shadowRoot.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
          if (!inner || inner === top) break
          top = inner
        }
        return { close: button.contains(top), canvas: size(print.shadowRoot.querySelector('canvas')), print: size(print) }
      })
      assert.ok(close, `Close is free at ${width} × ${height}`)
      assert.deepEqual(canvas, print, `the picture at ${width} × ${height}`)
    }
  } finally {
    await frame.evaluate(el => el.remove())
  }
}

/** The controls that no scrolling brings into sight. An ancestor that scrolls
 * can show anything inside it, and then has to be in sight itself, all of it.
 * One that only clips hides what stands outside it. A handle may reach a few
 * pixels past its picture, as long as there is enough left to press. */
function unreachable(frame) {
  const lost = [], outer = frame.shadowRoot.querySelector('#content'), screen = { top: 0, bottom: innerHeight }
  let controls = 0
  const reachable = control => {
    let box = control.getBoundingClientRect(), needed = Math.min(24, box.height)
    const seen = edge => Math.min(box.bottom, edge.bottom) - Math.max(box.top, edge.top) >= needed - 1
    for (let el = control; el !== outer;) {
      el = el.assignedSlot ?? el.parentElement ?? el.getRootNode().host
      const { overflowY } = getComputedStyle(el), edge = el.getBoundingClientRect()
      if (/auto|scroll/.test(overflowY)) [box, needed] = [edge, edge.height]
      else if (overflowY !== 'visible' && !seen(edge)) return false
    }
    return seen(screen)
  }
  const walk = root => {
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) walk(el.shadowRoot)
      if (!el.matches('button, input, select') || !el.offsetHeight) continue
      controls++
      if (!reachable(el)) lost.push(el.ariaLabel ?? el.textContent.trim())
    }
  }
  walk(frame.querySelector('instrument-view').shadowRoot)
  return { controls, lost }
}
