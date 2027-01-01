import { checkControlStyles, checkInstrumentWindows } from './style-controls.mjs'
import { launchChrome } from './launch-chrome.mjs'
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
      import './packages/waterfall-core/src/ui/settings-explorer'
      import './packages/waterfall-core/src/ui/studio-window'
      import './packages/waterfall-core/src/ui/fields'
      import './packages/waterfall-core/src/ui/ab-slider'
      import './packages/waterfall-core/src/ui/choice-keys'
      import './packages/waterfall-core/src/ui/star-rating'
      import './packages/waterfall-core/src/ui/gate-steps'
      import './packages/waterfall-core/src/ui/panel-surface'
      import {updateWindowStyle} from './packages/waterfall-core/src/ui/window-theme'
      import {preset,palette} from './packages/waterfall-core/src/sim/settings'
      import {desktopNames} from './packages/waterfall-core/src/sim/desktops'
      window.model={updateWindowStyle,preset,palette,desktopNames}
      const explorer=document.querySelector('settings-explorer')
      if(explorer)explorer.settings=explorer.base=explorer.origin=preset(0)
    `,
    },
    plugins: [litStyles],
    loader: { '.webp': 'dataurl' },
    bundle: true,
    write: false,
    target: 'es2022',
  })
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 1240, height: 760 },
      reducedMotion: 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(
      '<main><studio-window heading="Explorer" style="width:344px;height:636px"><settings-explorer></settings-explorer></studio-window></main>',
    )
    await page.addScriptTag({ content: outputFiles[0].text })
    const result = await page.evaluate(async () => {
      const { updateWindowStyle, preset, palette } = globalThis.model
      const panel = document.querySelector('settings-explorer')
      const window = panel.parentElement
      const style = document.querySelector('main').style
      const frame = () => new Promise(requestAnimationFrame)
      const workstations = ['CDE', 'Solaris OpenWindows', 'Sun NeWS', 'OSF/Motif', 'NeXTSTEP', 'SGI IRIX', 'OS/2 Warp']
      const themes = [
        'Lagoon',
        'Windows 3.11',
        'Mac System 1',
        'Windows 7',
        'Amiga Workbench',
        'Windows 95',
        'Mac OS X Aqua',
        'macOS Dark',
        ...workstations,
      ]
      const base = preset(0)
      const states = themes.map((theme) => ({ ...base, ...palette(theme), theme, desktopOpen: 160 }))
      const attach = async (s) => {
        updateWindowStyle(style, s)
        panel.settings = panel.base = s
        await panel.updateComplete
        return window.shadowRoot.querySelector('section')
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
      window.after(next)
      await next.updateComplete
      next.getBoundingClientRect()
      const revealed = next.shadowRoot
        .querySelector('section')
        .getAnimations()
        .some((a) => a.animationName === 'window-reveal')
      // Every position of the Bevel slider must change a real control,
      // without moving that control out from under the pointer.
      const inside = (root, name) => {
        for (const el of root.querySelectorAll('*')) {
          const found = el.localName === name ? el : el.shadowRoot && inside(el.shadowRoot, name)
          if (found) return found
        }
      }
      panel.shadowRoot.querySelector('search-field').dispatchEvent(new CustomEvent('search-change', { detail: 'Distant terrain' }))
      for (let i = 0; i < 120 && !inside(panel.shadowRoot, 'flow-select')?.shadowRoot?.querySelector('svg'); i++) await frame()
      const arrow = inside(panel.shadowRoot, 'flow-select').shadowRoot.querySelector('select + svg')
      const bevels = {}
      for (const s of states.filter(s => workstations.includes(s.theme))) {
        const shadows = new Set(), sizes = new Set()
        for (let depth = 0; depth <= 4; depth++) {
          await attach({ ...s, desktopRelief: depth })
          const { x, y, width, height } = arrow.getBoundingClientRect()
          shadows.add(getComputedStyle(arrow).boxShadow)
          sizes.add([x, y, width, height].join(','))
        }
        bevels[s.theme] = { shadows: shadows.size, sizes: sizes.size }
      }
      return { restarts, revealed, marks, bevels }
    })
    console.log('Window switches', JSON.stringify(result))
    assert.deepEqual(errors, [])
    assert.equal(result.restarts, 0, 'Changing theme restarted the open window animation')
    assert.equal(result.revealed, true)
    assert.equal(Object.keys(result.bevels).length, 7)
    for (const [name, counts] of Object.entries(result.bevels))
      assert.deepEqual(counts, { shadows: 5, sizes: 1 }, name)

    // A touch that starts before the old desktop wipe reached the edge
    // used to hit the shell, losing both contacts on the first pinch.
    const touch = await browser.newPage({
      hasTouch: true, reducedMotion: 'no-preference', viewport: { width: 390, height: 844 },
    })
    await touch.setContent('<main></main>')
    await touch.addScriptTag({ content: outputFiles[0].text })
    const frames = await touch.evaluate(async () => {
      const host = document.createElement('studio-window')
      host.heading = 'Gallium'
      host.style.setProperty('--desk-open', 'window-reveal 160ms steps(4,end)')
      document.body.append(host)
      await host.updateComplete
      const area = host.shadowRoot.querySelector('section')
      const reveal = area.getAnimations().find(a => a.animationName === 'window-reveal')
      if (!reveal) throw Error('The touch reveal did not start')
      reveal.pause()
      return [1, 60, 150].map(time => {
        reveal.currentTime = time
        const css = getComputedStyle(area)
        return { clip: css.clipPath, opacity: Number(css.opacity) }
      })
    })
    assert.ok(frames.every(frame => frame.clip === 'none'))
    assert.ok(frames[0].opacity > 0 && frames[0].opacity < frames.at(-1).opacity)
    await touch.close()
    await checkControlStyles(page)
    await checkInstrumentWindows(page)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
