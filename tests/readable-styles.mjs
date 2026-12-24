import assert from 'node:assert/strict'
import { contrast } from './desktop-ink.mjs'

// One of the glass styles, light and dark desktops.
const some = ['Lagoon', 'Windows 98', 'Atari ST', 'Windows XP', 'Windows 11']

/** The windows with text or marks that were once dark on dark, or light on
 * light, in some window styles. `read` takes the styles, then for each thing to
 * read its name, where it is and the least contrast, then what the mouse is on. */
export const views = {
  // What the app says while an A/B mix is open.
  async Mix({ app, read, set }) {
    await app.evaluate((el) => {
      el.lab.ready = true
      el.openMix(3)
    })
    await set({ message: 'Undo clear restores the last trace' })
    await read(some, [['message', app.locator('scene-crossfader .notice')]])
    await app.evaluate((el) => {
      el.lab.crossfader = undefined
      el.lab.ready = false
    })
    await set({ message: '' })
  },
}

/** tests/desktop-ink.mjs reads the toolbar and UI Settings the same way. */
export async function checkReadableStyles(app, page) {
  const size = page.viewportSize(), all = [], faint = []
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const [name, view] of Object.entries(views)) {
    const { seen, dim } = await readView(name, view, app, page)
    all.push(...seen)
    faint.push(...dim)
  }
  assert.deepEqual(faint, [])
  await page.setViewportSize(size)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  console.log(all.length, 'texts and marks can be read in light and dark window styles')
}

export async function readView(name, view, app, page, picture = async () => {}) {
  const seen = [], dim = []
  const send = (method, id) => app.evaluate((el, [method, id]) => el[method](new CustomEvent('app', { detail: id })), [method, id])
  await view({
    app, page,
    set: (values) => app.evaluate(async (el, values) => {
      Object.assign(el, values)
      el.requestUpdate()
      await el.updateComplete
    }, values),
    async open(id) {
      await send('openApp', id)
      await app.locator(`studio-window#${id}`).waitFor()
      await page.waitForTimeout(300)
    },
    close: (id) => send('closeApp', id),
    async read(styles, targets, under) {
      for (const style of styles) {
        await app.evaluate((el, style) => el.setTheme(style), style)
        await page.mouse.move(2, 2)
        if (under) await under.hover()
        // Colors take 0.16 s to change.
        await page.waitForTimeout(under ? 240 : 60)
        const readings = await contrast(page, targets.map(([what, where]) => [what, where]))
        for (const [i, [what, count, ratio]] of readings.entries()) {
          const line = `${name} in ${style}: ${what} ${ratio}`
          seen.push(line)
          if (count < 8 || ratio < (targets[i][2] ?? 4.5)) dim.push(line)
        }
        await picture(`${name}-${targets[0][0]}-${style}`)
      }
    },
  })
  return { seen, dim }
}
