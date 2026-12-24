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
  } finally {
    await page.setViewportSize(viewport)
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
