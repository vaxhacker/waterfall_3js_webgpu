// node tests/audio-slider-travel.mjs
// FROM and COUNT can narrow a failure to a small set of control addresses.
// Drive *the element*, including its logarithmic conversion, range stepping and
// composed tune event. Changing a number on settings would miss a range that
// rounds a filter to zero, a stale label or two strips writing the same key.
// This mounts each shared slider, even for settings also served by a custom face.
// Other journeys operate those faces and check the gesture and audio paths.
import './background.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'
import { designerWorker } from '../build/designer-worker.mjs'
const { outputFiles } = await build({
  define: await designerWorker(),
  plugins: [litStyles],
  stdin: {
    contents: `
      import './packages/waterfall-core/src/ui/fields'
      import './packages/waterfall-core/src/ui/vintage-panel'
      export { vintageUnits, starting } from './packages/waterfall-core/src/sim/vintage-design'
      export { boards } from './packages/waterfall-core/src/sim/vintage-circuit'
      export { defaults, controls } from './packages/waterfall-core/src/sim/settings'
      export { audioControls } from './packages/waterfall-core/src/sim/audio-design'
      export { insertControls, insertOwners, deviceKeys } from './packages/waterfall-core/src/sim/insert-design'
      export { logarithmicDial } from './packages/waterfall-core/src/sim/dials'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'iife',
  globalName: 'studio',
  target: 'es2022',
  write: false,
})
const faults = []
const count = Number(process.env.COUNT ?? 1e6),
  skip = Number(process.env.FROM ?? 0)
assert.ok(Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(skip) && skip >= 0)
const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio', '--disable-gpu'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => faults.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') faults.push(m.text())
  })
  await page.setContent('<main style="width:350px"></main>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const report = await page.evaluate(
    async ({ count, skip }) => {
      const { defaults, controls, audioControls, insertControls, insertOwners, deviceKeys, logarithmicDial } =
        window.studio
      const keys = Object.keys(controls).filter(
        (key) => key.startsWith('audio') || Object.hasOwn(audioControls, key) || Object.hasOwn(insertControls, key),
      )
      const expected = new Set([...Object.keys(audioControls), ...Object.keys(insertControls)])
      const orphan = [...expected].filter((key) => !Object.hasOwn(controls, key))
      // Never round a log field in the test. Let Chromium and the element
      // decide what a listener can actually reach at both ends of the track.
      const main = document.querySelector('main')
      const writes = []
      main.addEventListener('tune', (e) => writes.push(e.detail))
      const errors = [],
        failures = {},
        covered = [],
        groups = {}
      let events = 0,
        logDials = 0,
        stepped = 0
      function fail(key, reason, detail) {
        failures[reason] = (failures[reason] ?? 0) + 1
        if (errors.length < 30) errors.push([key, reason, detail])
      }
      for (const key of keys.slice(skip, skip + count)) {
        const [label, lo, hi, step] = controls[key]
        const owner = insertOwners.get(key)
        if (owner && deviceKeys(owner.id)[owner.key] !== key) fail(key, 'wrong strip', owner)
        const group = owner?.device ?? 'instrument or common'
        groups[group] = (groups[group] ?? 0) + 1
        const slider = document.createElement('flow-slider')
        Object.assign(slider, { param: key, value: defaults[key], sources: defaults, scene: defaults, direct: true })
        main.replaceChildren(slider)
        await slider.updateComplete
        const input = slider.shadowRoot.querySelector('input[type=range]')
        if (!input || input.disabled) {
          fail(key, 'inaccessible', label)
          continue
        }
        if (!input.getAttribute('aria-valuetext') || input.getAttribute('aria-valuetext').includes('NaN'))
          fail(key, 'value label', label)
        const l = Number(input.min),
          h = Number(input.max)
        if (logarithmicDial(key)) logDials++
        if (step === 1) stepped++
        const sequence = [l, l + (h - l) / 4, l + (h - l) / 2, l + (3 * (h - l)) / 4, h, l]
        let last = -Infinity
        for (const [i, x] of sequence.entries()) {
          input.valueAsNumber = x
          writes.length = 0
          input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
          events += writes.length
          const patch = writes[0] ?? {}
          if (writes.length !== 1 || Object.keys(patch).length !== 1 || !Object.hasOwn(patch, key)) {
            fail(key, 'dispatch', writes.slice(0, 3))
            break
          }
          const y = patch[key]
          if (!Number.isFinite(y) || y < lo - 1e-9 || y > hi + 1e-9) fail(key, 'outside range', [y, lo, hi])
          if (i < 5 && y < last) fail(key, 'backwards', [last, y])
          if (((i === 0 || i === 5) && Math.abs(y - lo) > 1e-9) || (i === 4 && Math.abs(y - hi) > 1e-9))
            fail(key, 'endpoint', [i, x, y, lo, hi, step])
          last = y
          // Mirror the host's value acknowledgement. The middle of a
          // five-position selector can legally repeat a preceding value.
          slider.value = y
          await slider.updateComplete
        }
        covered.push(key)
      }
      main.replaceChildren()
      return {
        total: keys.length,
        covered: covered.length,
        events,
        logDials,
        stepped,
        groups,
        errors,
        failures,
        orphan,
      }
    },
    { count, skip },
  )
  console.log('TRAVEL', JSON.stringify(report))
  if (!process.env.COUNT && !process.env.FROM) {
    // These switches live in the board, outside the shared settings table.
    // Exercise both forms of each control in the real panel, including its
    // nonlinear track, multiplier, exact entry and labelled switch stops.
    const journey = await page.evaluate(async () => {
      const { vintageUnits, starting, boards } = window.studio
      const panel = document.createElement('vintage-panel')
      panel.track = 'Master'
      document.body.append(panel)
      let controls = 0, edits = 0, writes = 0, menus = 0, choices = 0
      panel.addEventListener('tune', e => {
        writes++
        panel.rack = e.detail.vintageEQ
      })
      await panel.updateComplete
      const root = panel.shadowRoot
      root.querySelector('.open').click()
      await panel.updateComplete
      for (const model of vintageUnits) {
        const values = { ...starting(model), ...model.example, color: 5 }
        panel.rack = { Master: { id: model.id, values, on: true } }
        await panel.updateComplete
        if (!root.querySelector('dialog[open] .electronics [data-key="oversample"] dial-picker'))
          throw Error(model.id + ' missing electronics controls')
        for (const dial of model.dials) {
          const { key } = dial
          const label = model.id + ' ' + key
          const control = () => root.querySelector('[data-key="' + key + '"]')
          if (key === 'core' && !boards[model.id].iron) {
            if (control()) throw Error(label + ' has no iron')
            continue
          }
          if (!control()) throw Error(label + ' missing')
          controls++
          // Reacquire the input after each change. The component may
          // have replaced the old knob together with its display.
          async function move(selector, value, expected) {
            const field = control().querySelector(selector)
            const before = panel.rack.Master.values
            const last = writes
            if (dial.stops) {
              await field.updateComplete
              const root = field.shadowRoot
              const button = root.querySelector('[role=combobox]')
              if (!button.getAttribute('aria-label') || !button.querySelector('svg:first-child'))
                throw Error(label + ' missing title or thumbnail')
              field.scrollIntoView({ block: 'center', behavior: 'instant' })
              button.click()
              await field.updateComplete
              const rows = [...root.querySelectorAll('[role=option]')]
              const pictures = new Set(rows.map(row => row.querySelector('svg')?.outerHTML))
              if (pictures.has(undefined) || pictures.size !== dial.stops.length ||
                rows.some((row, i) => !row.getAttribute('aria-label') || Number(row.dataset.id) !== dial.stops[i]) ||
                root.querySelector('[aria-selected=true]')?.dataset.id !== String(before[key]) || writes !== last)
                throw Error(label + ' incorrect menu or browsing changed the setting')
              rows.find(row => Number(row.dataset.id) === value).click()
            } else {
              if (!field.getAttribute('aria-label')) throw Error(label + ' lacks a name')
              field.value = String(value)
              const type = field.type === 'range' ? 'input' : 'change'
              field.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
            }
            await panel.updateComplete
            const after = panel.rack.Master.values
            if (writes - last !== Number(before[key] !== expected) || after[key] !== expected ||
              Object.keys(before).some(k => k !== key && before[k] !== after[k]))
              throw Error([label, value, expected, after[key], writes - last].join(' '))
            edits++
          }
          if (dial.stops) {
            menus++
            choices += dial.stops.length
            for (const value of dial.stops) await move('dial-picker', value, value)
            await move('dial-picker', values[key], values[key])
          } else {
            const slider = 'input[type=range]', exact = 'input[type=number]'
            await move(slider, control().querySelector(slider).min, dial.min)
            await move(slider, control().querySelector(slider).max, dial.max)
            const multiple = key === 'cHz' && values.ten ? 10 : values[key + 'Range'] ? 2 : 1
            await move(exact, Number((values[key] * multiple).toFixed(4)), values[key])
          }
        }
      }
      root.querySelector('dialog').close()
      panel.remove()
      return { models: vintageUnits.length, controls, edits, writes, menus, choices }
    })
    console.log('PANEL', JSON.stringify(journey))
    assert.ok(journey.models > 0 && journey.writes > journey.controls)
  }
  assert.deepEqual(faults.slice(0, 10), [])
  assert.deepEqual(report.orphan, [])
  assert.deepEqual(report.errors, [])
  assert.ok(report.covered > 0)
  assert.equal(report.events, report.covered * 6)
  if (!process.env.COUNT && !process.env.FROM) assert.equal(report.covered, report.total)
} finally {
  await browser.close()
}
