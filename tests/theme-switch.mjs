import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import assert from 'node:assert/strict'

/** Isolate layout, inherited properties and window animations. The render
 * thread and the terrain worker are deliberately absent from this test. */
export async function themeTest() {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      import './src/ui/inspector'
      import './src/ui/studio-window'
      import {updateWindowStyle} from './src/ui/window-theme'
      import {preset,palette} from './src/sim/settings'
      window.model={updateWindowStyle,preset,palette}
      document.querySelector('flow-inspector').settings=preset(0)
    `,
    },
    plugins: [litStyles],
    loader: { '.webp': 'dataurl' },
    bundle: true,
    write: false,
    target: 'es2022',
  })
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 1240, height: 760 },
      reducedMotion: 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(
      '<main><flow-inspector style="width:344px;max-height:636px"></flow-inspector></main>',
    )
    await page.addScriptTag({ content: outputFiles[0].text })
    const result = await page.evaluate(async () => {
      const { updateWindowStyle, preset, palette } = window.model
      const panel = document.querySelector('flow-inspector')
      const style = document.querySelector('main').style
      const frame = () => new Promise(requestAnimationFrame)
      const themes = [
        'Lagoon',
        'Windows 3.11',
        'Mac System 1',
        'Windows 7',
        'Amiga Workbench',
        'Windows 95',
        'Mac OS X Aqua',
        'macOS Dark',
      ]
      const base = preset(0)
      const states = themes.map((theme) => ({ ...base, ...palette(theme), theme, desktopOpen: 160 }))
      const attach = async (s) => {
        updateWindowStyle(style, s)
        panel.settings = s
        panel.time = 0
        await panel.updateComplete
        return panel.shadowRoot.querySelector('section')
      }
      const sheet = await attach(states[0])
      await frame()
      await frame()
      let restarts = 0
      const marks = {}
      for (const which of ['steady', 'changing']) {
        const samples = []
        for (let i = 0; i < 64; i++) {
          await frame()
          const s = states[which === 'steady' ? 0 : i % states.length]
          const at = performance.now()
          await attach({ ...s })
          sheet.getBoundingClientRect()
          samples.push(performance.now() - at)
          if (
            sheet
              .getAnimations()
              .some(
                (a) =>
                  a.animationName === 'window-reveal' &&
                  a.effect.getTiming().duration > 0 &&
                  a.playState === 'running',
              )
          )
            restarts++
        }
        samples.sort((a, b) => a - b)
        marks[which] = { p50: samples[32], p95: samples[60], count: samples.length }
      }
      // A new window still honours the desktop's configured reveal.
      const next = document.createElement('studio-window')
      next.heading = 'Audio mixer'
      panel.after(next)
      await next.updateComplete
      next.getBoundingClientRect()
      const revealed = next.shadowRoot
        .querySelector('section')
        .getAnimations()
        .some((a) => a.animationName === 'window-reveal')
      return { restarts, revealed, marks }
    })
    console.log('Window switches', JSON.stringify(result))
    assert.deepEqual(errors, [])
    assert.equal(result.restarts, 0, 'Changing theme restarted the open window animation')
    assert.equal(result.revealed, true)
  } finally {
    await browser.close()
  }
}
