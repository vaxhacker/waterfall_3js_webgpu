import assert from 'node:assert/strict'
import { outOfSight } from './studio-fit.mjs'

/** All of HUSH is in sight as soon as its window opens on a computer, and
 * nothing scrolls: with its deer, with every setting automated, and with the
 * LFO buttons of any one of them open. On a low
 * screen the toolbar above it stays free. */
export async function checkHushFit(app, page) {
  const start = page.viewportSize(), wrong = []
  const shell = app.locator('studio-window#hush'), studio = shell.locator('hush-studio')
  try {
    for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900], [1512, 982], [1600, 900], [1600, 1000]]) {
      await page.setViewportSize({ width, height })
      await app.evaluate((el) => el.openApp(new CustomEvent('app', { detail: 'hush' })))
      await studio.waitFor()
      await studio.getByRole('button', { name: 'Next ready-made look' }).click()
      for (const automated of [false, true]) {
        const { controls, lost, map } = await studio.evaluate(outOfSight, {
          automated, outputs: '.level output', map: 'deer-map',
          columns: [['.all', '.this', '.count'], ['.antlers', '.coat', 'maker-mark'], ['look-pill', 'deer-map', '.herds']],
        })
        const at = `HUSH at ${width} × ${height}${automated ? ', automated' : ''}`
        // Seventeen sliders with an LFO and a pin button each, eleven pictures, and what adds and removes deer.
        assert.ok(controls >= 67, `${at} has ${controls} controls`)
        assert.ok(map.width >= 365 && map.height >= 290, `${at} has a map of ${map.width} × ${map.height}`)
        wrong.push(...lost.map((what) => `${at}: ${what}`))
      }
      await app.evaluate((el) => el.closeApp(new CustomEvent('app', { detail: 'hush' })))
      await shell.waitFor({ state: 'detached' })
    }
    assert.ok(!wrong.length, wrong.join('\n'))
  } finally {
    await page.setViewportSize(start)
  }
  console.log('HUSH · every control in sight on six screens, automated too')
}
