import { launchChrome } from '../tests/launch-chrome.mjs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { appendFileSync } from 'node:fs'
import { devices } from './strip-dsp.mjs'
import { generators, deviceBank } from './strip-midi.mjs'
const dest = process.argv[2]
const b = await launchChrome({
  channel: 'chrome',
  headless: true,
  args: ['--disable-gpu', '--mute-audio', '--disable-webgl', '--disable-dev-shm-usage'],
})
const page = await b.newPage({ offline: true, viewport: { width: 1440, height: 925 } })
const faults = []
page.on('pageerror', e => faults.push(e.message.slice(0, 185)))
page.on('filechooser', () => faults.push('file chooser'))
try {
  await page.goto(pathToFileURL(resolve('.cache/sdk/waterfallmusic.html')).href)
  await page.waitForFunction(() => window.waterfallMusic?.desktop)
  await page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
  await page.locator('midi-channel-mixer').waitFor()
  const results = []
  for (const [kind, ids] of Object.entries({
    mixer: ['midi'],
    rack: [...deviceBank.keys()],
    studio: Object.keys(devices),
    generator: Object.keys(generators),
  })) {
    for (const id of ids) {
      const before = faults.length
      const result = await page.evaluate(
        async ({ id, kind }) => {
          const w = window.waterfallMusic,
            seq = w.sequence
          const sleep = ms => new Promise(res => setTimeout(res, ms))
          const deep = (root, test) => {
            for (const e of root.querySelectorAll('*')) {
              if (test(e)) return e
              if (e.shadowRoot) {
                const it = deep(e.shadowRoot, test)
                if (it) return it
              }
            }
          }
          const app = kind === 'generator' ? 'generate-' + id : id
          const mixer = deep(document, e => e.localName === 'midi-channel-mixer')
          let el
          if (kind === 'mixer') el = mixer.shadowRoot.querySelector('.strips')
          else if (kind === 'rack') {
            mixer.shadowRoot.querySelectorAll('button.number')[2].click()
            for (const key of seq.chain(3).order) seq.editChain(3, { remove: key })
            seq.editChain(3, { add: id })
            await sleep(65)
            el = deep(mixer.shadowRoot, e => e.getAttribute('data-model') === id)
          } else {
            w.desktop.open(app)
            await sleep(75)
            el = deep(document, e =>
              kind === 'generator'
                ? e.localName === 'music-generator' && e.model === id
                : e.localName === id + '-studio',
            )
          }
          if (!el) throw Error('Missing ' + id)
          const list = () => {
            const nodes = []
            function walk(root) {
              if (root.shadowRoot) walk(root.shadowRoot)
              for (const e of root.querySelectorAll('*')) {
                if (
                  e.matches('input[type=range],[role=slider]') &&
                  !e.disabled &&
                  e.getAttribute('aria-disabled') !== 'true'
                )
                  nodes.push(e)
                if (e.shadowRoot) walk(e.shadowRoot)
              }
            }
            walk(el)
            return nodes
          }
          const roles = new Set(),
            ranges = new Set(),
            errors = new Set()
          const data = { id, kind, events: 0, min: 0, max: 0, roleKeys: 0, checks: 0 }
          const first = list()
          if (kind === 'mixer' && first.length !== 64)
            throw Error('Expected 64 controls, found ' + first.length)
          const phases = kind === 'mixer' ? 64 : 8
          for (let j = 0; j < phases; j++) {
            const all = list()
            const wanted = []
            for (const [i, e] of all.entries()) {
              if (!e.isConnected) throw Error('detached range')
              const upper = j % 4 === 0 ? false : j % 4 === 1 ? true : !!((j + i) % 2)
              const label = i + ' ' + (e.getAttribute('aria-label') || e.name || '')
              if (e.localName === 'input') {
                ranges.add(label)
                const value = Number(upper ? e.max || 100 : e.min || 0)
                e.value = String(value)
                for (const type of ['input', 'change'])
                  e.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
                wanted.push(value)
                if (!Number.isFinite(e.valueAsNumber)) errors.add(label + ' invalid value')
                data[upper ? 'max' : 'min']++
                data.events++
              } else {
                roles.add(label)
                for (const key of upper ? ['ArrowUp', 'End'] : ['ArrowDown', 'Home']) {
                  e.dispatchEvent(
                    new KeyboardEvent('keydown', {
                      key,
                      code: key,
                      cancelable: true,
                      composed: true,
                      bubbles: true,
                    }),
                  )
                  data.roleKeys++
                }
              }
            }
            await sleep(17)
            await el.updateComplete
            if (kind === 'mixer') {
              for (let c = 1; c <= 16; c++) {
                const channel = seq.channel(c)
                for (const [i, key] of ['program', 'pan', 'expression', 'volume'].entries()) {
                  const expected = wanted[(c - 1) * 4 + i]
                  data.checks++
                  if (channel[key] !== expected)
                    errors.add('strip ' + c + ' ' + key + ' wanted ' + expected + ' got ' + channel[key])
                }
              }
            }
            if (!el.isConnected) throw Error('detached device ' + id)
            if (/\bNaN\b|\bInfinity\b/.test((el.shadowRoot ?? el).textContent.replace(/\s+/g, ' ')))
              errors.add('check nonfinite text')
          }
          const wire = seq.messages()
          if (
            !wire.every(
              e =>
                Number.isFinite(e.seconds) &&
                e.bytes.slice(1).every(x => Number.isInteger(x) && x >= 0 && x <= 127),
            )
          )
            errors.add('invalid MIDI data')
          if (kind === 'rack') seq.editChain(3, { remove: id })
          if (kind === 'studio' || kind === 'generator') w.desktop.close(app)
          return {
            ...data,
            initial: first.length,
            ranges: ranges.size,
            roles: roles.size,
            errors: [...errors],
          }
        },
        { id, kind },
      )
      result.errors.push(...faults.slice(before))
      results.push(result)
      console.log(id, result.initial, result.ranges, result.roles, result.events, result.errors.slice(0, 3))
      appendFileSync(dest, JSON.stringify(result) + '\n')
    }
  }
  const total = Object.fromEntries(
    ['initial', 'ranges', 'roles', 'events', 'roleKeys', 'min', 'max', 'checks'].map(k => [
      k,
      results.reduce((n, r) => n + r[k], 0),
    ]),
  )
  const summary = {
    count: results.length,
    total,
    bad: results.filter(r => r.errors.length).map(r => r.id),
    errors: faults.length,
  }
  appendFileSync(dest, JSON.stringify(summary) + '\n')
  console.log(JSON.stringify(summary))
  if (summary.bad.length || summary.errors || summary.count !== 63) process.exitCode = 1
} finally {
  await b.close()
}
