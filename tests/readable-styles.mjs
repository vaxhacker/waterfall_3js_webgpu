import assert from 'node:assert/strict'
import { contrast } from './desktop-ink.mjs'

// One of the glass styles, light and dark desktops, and title bars of every sort.
const some = ['Lagoon', 'Windows 98', 'Atari ST', 'Windows XP', 'Windows 11']
const bars = [...some, 'Amiga Workbench', 'Windows 1.0', 'Windows 3.1', 'Windows 2000', 'Windows 7', 'CDE', 'NeXTSTEP', 'DOS ASCII']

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
  // The version in the title bar of Help, its copy button and the answer. The
  // button is only there on a page that names its version.
  async Help({ app, read, set }) {
    await set({ popup: 'help' })
    const version = app.locator('.release-id'), copy = version.locator('copy-value button')
    await read(bars, [['version', version.locator('> span')], ['copy button', copy, 3]])
    await read(some, [['copy button under the mouse', copy, 3]], copy)
    await version.locator('copy-value').evaluate((el) => { el.result = 'Copied' })
    await read(some, [['answer', version.locator('output')]])
    // Black on a fine check passes for contrast, so ask for the white under it.
    await app.evaluate((el) => el.setTheme('Sun NeWS'))
    assert.equal(await version.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)', 'the ground of the version in Sun NeWS')
    await set({ popup: null })
  },
  // On a computer the sliders of Boulder stand on its dark wall.
  async Boulder({ app, page, read, open, close }) {
    await open('boulder')
    const boulder = app.locator('boulder-studio'), sliders = boulder.locator('rock-formation-controls flow-slider')
    const value = sliders.first().locator('precise-value button')
    assert.equal(await boulder.locator('.banked').count(), 1, 'the sliders stand beside the falls')
    await read(some, [
      ['first name', sliders.first().locator('label span').first()], ['last name', sliders.last().locator('label span').first()],
      ['value', value], ['mark', boulder.locator('maker-mark')],
      ['pin', boulder.locator('rock-formation-controls button.pin').first(), 3],
    ])
    // The number stays, also with the mouse on it, and so does the popup of a mapping.
    await read(some, [['value under the mouse', value]], value)
    // No source can move the settings that rebuild the rocks, so those have none.
    const mapped = sliders.filter({ has: page.locator('.map') }).first()
    await mapped.locator('.map').first().click()
    const letter = mapped.locator('.channels button[data-bit]').first()
    await letter.focus()
    await letter.press('ArrowDown')
    await read(some, [['popup of a mapping', mapped.locator('.amount label').first()]])
    await page.keyboard.press('Escape')
    await close('boulder')
  },
  // The times have a ground of their own when there are more versions than fit.
  async History({ app, read, set, open, close }) {
    // It begins with the first scene that is ready.
    await app.evaluate((el) => { el.lab.ready = true })
    await set({})
    await app.evaluate((el) => { el.lab.ready = false })
    await open('history')
    await app.locator('step-timeline .lanes').evaluate((lanes) => lanes.toggleAttribute('data-tall', true))
    await read(some, [
      ['heading', app.locator('step-sheet th[data-column=name] button')], ['sorted heading', app.locator('step-sheet [aria-sort] button')],
      ['time', app.locator('step-timeline .times text').first()],
    ])
    await close('history')
  },
  async Library({ app, read, set }) {
    await app.evaluate((el) => el.menu('presets'))
    const morph = app.locator('preset-browser .actions button.morph').first()
    await read(some, [['button under the mouse', morph]], morph)
    await set({ popup: null })
  },
  // The list of apps, with the mouse on a row and before it is on any.
  async Apps({ app, page, read }) {
    const menu = app.locator('.utilities instrument-menu'), row = menu.locator('[role=option]').nth(3)
    await menu.evaluate((el) => { el.view = 'list' })
    await menu.getByRole('button', { name: 'Apps', exact: true }).click()
    await read(some, [['app under the mouse', row.locator('.about')]], row)
    await menu.locator('[data-peek]').waitFor()
    await read(some, [['app in the preview', menu.locator('[data-peek] .about')]])
    await page.keyboard.press('Escape')
  },
  // The marks beside the settings of three dark faces, and a popup over one.
  ...Object.fromEntries([['OPIUM', 'opium', 'button.pin', '.map'], ['FRONDZ', 'frondz', 'button.pin', '.map']]
    .map(([name, id, ...marks]) => [name, async ({ app, read, open, close }) => {
      await open(id)
      await read(some, marks.map((mark) => [mark, app.locator(`${id}-studio`).locator(mark).first(), 3]))
      await close(id)
    }])),
  async Flood({ app, page, read, open, close }) {
    await open('flood')
    const flood = app.locator('flood-studio'), letter = flood.locator('.strip button[data-bit]').first()
    await read(some, [['pin', flood.locator('button.pin').first(), 3]])
    await letter.press('ArrowDown')
    await read(some, [['popup of a mapping', flood.locator('.amount label').first()], ['close in the popup', flood.locator('.amount .map'), 3]])
    await page.keyboard.press('Escape')
    await close('flood')
  },
  async Volume({ app, read }) {
    const panel = app.locator('volume-panel')
    await panel.evaluate((el) => el.open(el.getRootNode().querySelector('.utilities .volume')))
    await read(some, [['middle of the scale', panel.locator('.marks span').nth(2)]])
    await panel.evaluate((el) => el.close())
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
