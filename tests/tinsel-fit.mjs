import assert from 'node:assert/strict'
import { outOfSight } from './studio-fit.mjs'

/** All of TINSEL is in sight as soon as its window opens on a computer, and
 * nothing scrolls: with its trees, with every setting automated, and with the
 * LFO buttons of any one of them open. On a low
 * screen the toolbar above it stays free. */
export async function checkTinselFit(app, page) {
  const start = page.viewportSize(), wrong = []
  const shell = app.locator('studio-window#tinsel'), studio = shell.locator('tinsel-studio')
  const open = async (width, height) => {
    await page.setViewportSize({ width, height })
    await app.evaluate((el) => el.openApp(new CustomEvent('app', { detail: 'tinsel' })))
    await studio.waitFor()
  }
  const close = async () => {
    await app.evaluate((el) => el.closeApp(new CustomEvent('app', { detail: 'tinsel' })))
    await shell.waitFor({ state: 'detached' })
  }
  try {
    for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900], [1512, 982], [1600, 900], [1600, 1000]]) {
      await open(width, height)
      await studio.getByRole('button', { name: 'Next ready-made look' }).click()
      for (const automated of [false, true]) {
        const { controls, lost, map } = await studio.evaluate(outOfSight, {
          automated, map: 'tree-map',
          columns: [['.tree', '.top', '.under'], ['.lights', '.baubles', 'maker-mark'], ['.picture', '.land', '.one']],
        })
        const at = `TINSEL at ${width} × ${height}${automated ? ', automated' : ''}`
        // 17 sliders with an LFO and a pin button each, 28 pictures with six pins, and what adds and removes trees.
        assert.ok(controls >= 90, `${at} has ${controls} controls`)
        assert.ok(map.width >= 285 && map.height >= 145, `${at} has a map of ${map.width} × ${map.height}`)
        wrong.push(...[...lost, ...await studio.evaluate(crowded)].map((what) => `${at}: ${what}`))
      }
      await close()
    }
    // A narrow window can scroll vertically. Selected names still need space
    // inside their own buttons on both sides of the change to one column.
    for (const width of [800, 780, 720, 390, 320]) {
      await open(width, 815)
      wrong.push(...(await studio.evaluate(crowded, true)).map((what) => `TINSEL at ${width}px: ${what}`))
      await close()
    }
    assert.ok(!wrong.length, wrong.join('\n'))
  } finally {
    await page.setViewportSize(start)
  }
  console.log('TINSEL · every control in sight on six screens, automated too, and selected labels fit at five narrower widths')
}

/** The names that touch their frame when they are chosen, or are cut off, and groups that are not equally far apart. */
function crowded(studio, choicesOnly = false) {
  const root = studio.shadowRoot, tight = [], box = (el) => el.getBoundingClientRect()
  const buttons = [...root.querySelectorAll('picture-choice')].flatMap(choice => [...choice.shadowRoot.querySelectorAll('button')])
  if (buttons.length < 28) tight.push(`only ${buttons.length} picture choices rendered`)
  for (const button of buttons) {
    const span = button.querySelector('span')
    span.style.fontWeight = 700
    if (box(button).width - span.offsetWidth < 5) tight.push(`${span.textContent.trim()} touches its frame`)
    span.style.fontWeight = ''
  }
  if (choicesOnly) return tight
  const pill = root.querySelector('look-pill'), name = pill.shadowRoot.querySelector('face-picker').shadowRoot.querySelector('[part~=trigger] span')
  for (const look of Object.keys(pill.looks)) {
    const now = name.textContent
    name.textContent = look
    if (name.scrollWidth > name.clientWidth) tight.push(`${look} is cut off`)
    name.textContent = now
  }
  const apart = [['.tree', '.top'], ['.top', '.under'], ['.lights', '.baubles']].map(([one, next]) => box(root.querySelector(next)).top - box(root.querySelector(`${one} > :last-child`)).bottom)
  if (Math.max(...apart) - Math.min(...apart) > 1.5) tight.push(`the groups are ${apart.map(Math.round).join(', ')} apart`)
  return tight
}
