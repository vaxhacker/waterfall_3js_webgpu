// Build a self-contained local audition page for the public Music devices.
// It uses the actual device faces and processors. No hardware input or media.
import { build } from 'esbuild'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { litStyles } from '../build/styles.mjs'
import { studioExports } from './guitar-source.mjs'

function audition({ html, render, frequencyMenu, guitarDevices, addGuitarRig }) {
  const root = document.querySelector('main')
  const { order } = addGuitarRig({ order: [] }, (chain, { add }) => ({
    order: [...chain.order, add],
  }))
  const rack = order.map((id) => guitarDevices.find((d) => d.id === id))
  const factory = (names) =>
    rack.map((d, i) => ({
      ...Object.fromEntries(d.dials.map((k) => [k.key, k.value])),
      ...d.presets.find((p) => p.name === names[i]).patch,
    }))
  const patches = [
    factory(['Copper wire', 'Narrow panel', 'Field session']),
    factory(['Copper wire', 'Brass edge', 'Studio twelve']),
  ]
  let slot = 0,
    selected = 1,
    pitch = 110,
    match = true
  let context,
    voice,
    sequence = 0
  let status = 'Play a single test note. Adjust the controls and replay to compare.'
  function stop() {
    sequence++
    if (voice) {
      voice.stop()
      voice.disconnect()
      voice = undefined
    }
  }
  function play(dry) {
    stop()
    const request = sequence
    context ??= new AudioContext({ sampleRate: 48000 })
    const started = context.resume()
    status = dry ? 'Preparing dry signal…' : 'Rendering the rack…'
    draw()
    requestAnimationFrame(() =>
      requestAnimationFrame(async () => {
        if (request !== sequence) return
        try {
          const rate = context.sampleRate
          const buffer = context.createBuffer(2, Math.floor(rate * 1.3), rate)
          const left = buffer.getChannelData(0),
            right = buffer.getChannelData(1)
          // A single damped harmonic test tone. No sampled instrument or song.
          for (let i = 0; i < rate; i++) {
            const t = i / rate
            let x = 0
            for (let k = 1; k <= 24; k++)
              x += (Math.sin(2 * Math.PI * pitch * k * t) * Math.exp(-(4 + 0.65 * k) * t)) / k
            left[i] = right[i] = 0.16 * x * Math.min(1, t * 550, (1 - t) * 100)
          }
          if (!dry) for (const [i, d] of rack.entries()) d.render(patches[slot][i], { rate, left, right })
          let peak = 0,
            energy = 0
          for (const x of left) {
            peak = Math.max(peak, Math.abs(x))
            energy += x * x
          }
          if (!Number.isFinite(peak)) throw Error('Non-finite response')
          const gain = Math.min(
            0.4 / Math.max(peak, 0.00001),
            match ? 0.038 / Math.max(0.001, Math.sqrt(energy / rate)) : 0.25,
          )
          for (let i = 0; i < left.length; i++) {
            left[i] *= gain
            right[i] *= gain
          }
          await started
          if (request !== sequence) return
          voice = context.createBufferSource()
          voice.buffer = buffer
          voice.connect(context.destination)
          voice.onended = () => {
            if (request === sequence) {
              voice.disconnect()
              voice = undefined
              draw()
            }
          }
          voice.start()
          const label = dry ? 'Dry' : 'Rack ' + 'AB'[slot]
          status =
            label +
            ' · ' +
            pitch +
            ' Hz · ' +
            (20 * Math.log10(Math.max(peak, 0.000001))).toFixed(1) +
            ' dBFS peak before playback trim'
          draw()
        } catch (error) {
          status = String(error)
          draw()
        }
      }),
    )
  }
  const model = (d, patch) =>
    d.presets.find((p) => Object.entries(p.patch).every(([k, v]) => patch[k] === v))?.name ?? 'Custom'
  function draw() {
    const d = rack[selected],
      patch = patches[slot][selected]
    const channel = slot,
      device = selected
    const change = (values) => {
      Object.assign(patches[channel][device], values)
      draw()
    }
    render(
      html`
        <header>
          <div>
            <small>WATERFALL MUSIC &nbsp; / &nbsp; AUDIO FX</small>
            <h1>Guitar rig</h1>
          </div>
          <div class="compare" aria-label="Comparison settings">
            ${[0, 1].map(
              (n) =>
                html`<button
                  aria-pressed=${slot === n}
                  @click=${() => {
                    stop()
                    slot = n
                    draw()
                  }}
                >
                  ${'AB'[n]}
                </button>`,
            )}
            <button
              title="Copy this rack to the other slot"
              @click=${() => {
                patches[1 - slot] = structuredClone(patches[slot])
                status = 'Copied rack ' + 'AB'[slot] + ' to ' + 'BA'[slot] + '.'
                draw()
              }}
            >
              Copy → ${'BA'[slot]}
            </button>
          </div>
        </header>
        <div class="listen">
          ${frequencyMenu(pitch, (number) => {
            pitch = number
            draw()
          })}
          <button @click=${() => play(true)}>Dry</button>
          <button class="play" @click=${() => play(false)}>▶ Play rack</button>
          <button
            @click=${() => {
              stop()
              status = 'Stopped.'
              draw()
            }}
          >
            Stop
          </button>
          <label
            ><input
              type="checkbox"
              .checked=${match}
              @change=${(e) => {
                match = e.target.checked
              }}
            />
            Match level</label
          >
        </div>
        <output aria-live="polite">${status}</output>
        <nav>
          ${rack.map(
            (item, i) =>
              html`<button
                aria-pressed=${selected === i}
                style=${'--accent:' + item.accent}
                @click=${() => {
                  selected = i
                  draw()
                }}
              >
                <span>${item.title}</span><b>${model(item, patches[slot][i])}</b>
              </button>`,
          )}
        </nav>
        ${d.face({ html, patch: { ...patch }, change })}
        <footer>
          Test signal only · Each playback starts with fresh circuit state. A and B keep separate settings until
          reload.
        </footer>
      `,
      root,
    )
  }
  window.addEventListener('pagehide', () => {
    stop()
    context?.close()
    context = undefined
  })
  draw()
}

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
    import {html,render} from 'lit'
    import {guitarDevices, addGuitarRig} from '@waterfallmusic/sdk/guitar'
    import '@waterfallmusic/sdk/guitar/face'
    import {frequencyMenu} from '@waterfallmusic/sdk/guitar/art'
    (${audition})({html,render,frequencyMenu,guitarDevices,addGuitarRig})`,
  },
  plugins: [studioExports, litStyles],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
})
const page = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Guitar rig · WaterfallMusic</title>
<style>
*{box-sizing:border-box}
body{color-scheme:dark;color:#eee9df;background:radial-gradient(ellipse at top,#26302f,#101412 85%);margin:0;font:14px system-ui;min-height:100vh}
main{width:min(960px,100% - 32px);margin:auto;padding:26px 0}
header,.compare,.listen{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
header{justify-content:space-between;padding-bottom:14px}
small{color:#a5c7b7;letter-spacing:.14em;font-size:10px;font-weight:700}
h1{font:italic 700 38px/1.25 Georgia,serif;margin:2px 0 0}
face-picker{--desk-field-bg:#202a28;--desk-field-ink:#f6f3dc;--silver-ink:#fcf0d8;--aqua:#9fe6cd;--menu-picture-width:40px;width:136px}
button{border-radius:6px;border:1px solid #55625e;background:#202a28;color:inherit;cursor:pointer;padding:9px 14px;font:600 13px system-ui}
button:hover{background:#30403a}
.play,.compare button[aria-pressed=true]{background:#a0e7c5;color:#0f3023}
label{margin-left:auto;display:flex;gap:5px;align-items:center}
input{accent-color:#a0e7c5}
output,footer{display:block;line-height:1.5;font-size:13px;color:#bdc9c3;margin:12px 0 20px}
nav{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:10px}
nav button{text-align:left;padding:12px 16px;border-color:#44524d}
nav button[aria-pressed=true]{box-shadow:inset 0 -3px var(--accent);background:#303631;border-color:var(--accent)}
nav span{display:block;color:var(--accent);font-size:16px}
nav b{display:block;font-weight:500;margin-top:3px}
music-guitar{display:block}
@media(max-width:590px){
main{width:calc(100% - 12px);padding:14px 0}
h1{font-size:30px}
header,.listen,output,footer{margin-inline:6px}
.compare,.listen{gap:5px}
button,nav button{padding:8px;font-size:12px}
nav span{font-size:14px}
label{margin:3px}
}
</style><main></main><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`
await mkdir('.cache', { recursive: true })
await writeFile('.cache/guitar-rig.html', page)
console.log(resolve('.cache/guitar-rig.html'))

if (process.argv.includes('--check')) {
  const { pathToFileURL } = await import('node:url')
  const { default: assert } = await import('node:assert/strict')
  const { launchChrome } = await import('./launch-chrome.mjs')
  const browser = await launchChrome({
    channel: 'chrome',
    headless: true,
    args: ['--mute-audio', '--disable-gpu', '--disable-background-networking', '--no-first-run'],
  })
  try {
    const page = await browser.newPage({
      offline: true,
      reducedMotion: 'reduce',
      viewport: { width: 1050, height: 960 },
    })
    page.setDefaultTimeout(10000)
    const errors = []
    const overflows = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(pathToFileURL(resolve('.cache/guitar-rig.html')).href)
    const pictures = process.argv.includes('--pictures')
    const root = '.cache/guitar-photos/'
    if (pictures) await mkdir(root, { recursive: true })
    const ui = page.locator('music-guitar')
    const button = (name) => page.getByRole('button', { name, exact: true })
    const device = (name) => page.locator('nav button').filter({ hasText: name }).click()
    const shot = async (name, entire = false) => {
      await page.mouse.move(0, 0)
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
      const wide = await ui
        .locator('.chassis')
        .evaluate((e) =>
          [e, ...e.querySelectorAll('div,button,section')]
            .filter((x) => x.clientWidth && x.scrollWidth > x.clientWidth + 1)
            .map((x) => x.className + ' ' + x.scrollWidth + '/' + x.clientWidth),
        )
      if (wide.length) overflows.push({ name, wide })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
      if (pictures) {
        const path = root + name + '.png'
        if (entire) await page.screenshot({ path, fullPage: true })
        else await ui.locator('.chassis').screenshot({ path })
      }
    }
    const select = (label) => page.getByRole('combobox', { name: label, exact: true })

    const read = (label) => select(label).evaluate((e) => e.getRootNode().host.value)
    async function openMenu(label) {
      const trigger = select(label)
      if ((await read(label)) !== undefined) {
        assert.equal(await trigger.locator(':scope > svg').count(), 2, label + ' thumbnail and arrow')
      }
      await trigger.click()
      const list = page.getByRole('listbox', { name: label, exact: true })
      await list.getByRole('option').first().waitFor()
      const missing = await list
        .getByRole('option')
        .evaluateAll((els) =>
          els
            .filter((e) => e.querySelectorAll(':scope > svg').length < 2)
            .map((e) => e.getAttribute('aria-label')),
        )
      assert.deepEqual(missing, [], label + ' illustrations')
      return list
    }
    async function choose(label, value) {
      const list = await openMenu(label)
      const item =
        typeof value === 'number'
          ? list.locator('[data-id="' + value + '"]')
          : list.getByRole('option', { name: value, exact: true })
      const id = await item.getAttribute('data-id')
      await item.click()
      await list.waitFor({ state: 'hidden' })
      assert.equal(await read(label), id, label)
    }
    async function browse(label, name) {
      // A full-page capture can omit the top-layer popover. Fit the rack
      // in the desktop viewport before opening it, then capture the viewport.
      const viewport = page.viewportSize()
      const fit = pictures && viewport.width > 400
      if (fit) {
        const height = await page.evaluate(() => document.documentElement.scrollHeight)
        await page.setViewportSize({ width: viewport.width, height })
      }
      const trigger = select(label)
      const original = await read(label)
      await trigger.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const list = await openMenu(label)
      await page.mouse.move(0, 0)
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
      const labels = await list
        .getByRole('option')
        .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
      const fits = await list.evaluate((e) => {
        const r = e.getBoundingClientRect()
        return (
          r.left >= -1 &&
          r.right <= innerWidth + 1 &&
          r.top >= -1 &&
          r.bottom <= innerHeight + 1 &&
          e.scrollWidth <= e.clientWidth + 1
        )
      })
      assert.ok(fits, name + ' menu fits the viewport')
      if (name === 'menu-all-capsules') {
        assert.ok(await list.evaluate((e) => e.scrollHeight <= e.clientHeight + 1))
        if (pictures) await list.screenshot({ path: root + name + '.png' })
      } else if (pictures) await page.screenshot({ path: root + name + '.png' })
      await trigger.press('ArrowDown')
      await trigger.press('Escape')
      await list.waitFor({ state: 'hidden' })
      assert.equal(await read(label), original, label + ' cancels browsing')
      if (fit) await page.setViewportSize(viewport)
      return labels
    }
    const program = (id, label) => choose(id + ' preset', label)
    await ui.locator('.Amp').waitFor()
    await shot('studio-a', true)
    await browse('Test frequency', 'menu-frequency')
    await browse('Circuit', 'menu-circuits')
    await browse('V1', 'menu-v1')
    await browse('Power tubes', 'menu-power')
    await browse('Preamp', 'menu-preamp')
    await button('B').click()
    await shot('studio-b', true)
    await browse('Voice', 'menu-voice')
    await button('A').click()
    const tone = ui.getByRole('slider', { name: 'Cascade', exact: true })
    const before = Number(await tone.inputValue())
    await tone.press('ArrowLeft')
    assert.equal(+(await tone.inputValue()), before - 1)
    await button('Copy → B').click()
    await button('B').click()
    assert.equal(+(await tone.inputValue()), before - 1)
    const power = select('Power tubes')
    await power.press('Enter')
    await power.press('End')
    await power.press('Enter')
    assert.equal(await read('Power tubes'), '4')
    await choose('Preamp', 'Studio pair')
    await choose('V2', '12AU7')
    await shot('studio-pair')
    await browse('V2', 'menu-studio')
    await button('A').click()
    assert.equal(await read('Power tubes'), '0')
    assert.equal(await read('Preamp'), '0')
    await page.reload()
    for (const id of ['Pedal', 'Amp', 'Cabinet']) {
      await device(id)
      const options = await browse(id + ' preset', 'menu-' + id.toLowerCase())
      assert.equal(options.length, { Pedal: 4, Amp: 8, Cabinet: 11 }[id])
      for (const option of options) {
        await program(id, option)
        assert.equal(await read(id + ' preset'), option)
        await shot(option.toLowerCase().replaceAll(' ', '-'))
      }
      await program(id, { Pedal: 'Switchback', Amp: 'Copper chime', Cabinet: 'Green pair' }[id])
      if (id === 'Pedal') {
        await browse('Circuit', 'menu-pedals')
        await browse('Input tube', 'menu-input')
        await browse('Mid band', 'menu-mid')
      }
      if (id === 'Cabinet') {
        await browse('Mic setup', 'menu-capture')
        await browse('Mic B', 'menu-mic-b')
      }
      const bypass = ui.getByRole('switch', { name: id, exact: true })
      await bypass.click()
      assert.equal(await bypass.getAttribute('aria-checked'), 'false')
      await bypass.press('Space')
      assert.equal(await bypass.getAttribute('aria-checked'), 'true')
      for (const width of [750, 520, 390, 320]) {
        await page.setViewportSize({ width, height: 860 })
        await shot(id.toLowerCase() + '-' + width, width === 390)
        if (id === 'Amp' && width === 390) await browse('Power tubes', 'menu-power-390')
      }
      await page.setViewportSize({ width: 1050, height: 960 })
    }
    await choose('Mic setup', 'Studio pair')
    await browse('Mic', 'menu-mic')
    await browse('Placement', 'menu-placement')
    await choose('Mic setup', 'Field Recorder')
    await browse('Speaker', 'menu-speaker')
    await browse('Mic layout', 'menu-layout')
    for (const [label, name, count] of [
      ['Across the gorge', 'field-gorge', 1],
      ['Full circle', 'field-circle', 1],
      ['Under stone', 'field-stone', 2],
      ['Warsaw garden', 'field-garden', 4],
    ]) {
      await choose('Mic layout', label)
      await ui
        .locator('.pin')
        .nth(count - 1)
        .waitFor()
      assert.equal(await ui.locator('.pin').count(), count)
      await shot(name)
    }
    await choose('Mic layout', 'Eight stands')
    assert.equal(await ui.locator('.pin').count(), 8)
    await shot('field-eight')
    await button('Edit stand 8').click()
    assert.equal((await browse('Capsule', 'menu-capsule')).length, 14)
    await page.setViewportSize({ width: 1050, height: 2050 })
    await browse('Capsule', 'menu-all-capsules')
    await page.setViewportSize({ width: 1050, height: 960 })
    await browse('Rail', 'menu-rail')
    await browse('Listen', 'menu-listen')
    for (let i = 0; i <= 13; i++) await choose('Capsule', i)
    await choose('Listen', 8)
    await shot('field-dish')
    await choose('Mic layout', 'Close ribbon')
    assert.equal(await read('Listen'), '0')
    const pin = ui.locator('.pin')
    const across = ui.getByRole('slider', {
      name: 'Mic 1 Across',
      exact: true,
    })
    const start = Number(await across.inputValue())
    await pin.press('ArrowRight')
    assert.equal(Number(await across.inputValue()), start + 1)
    const bounds = await pin.boundingBox()
    await page.mouse.move(bounds.x + 20, bounds.y + 40)
    await page.mouse.down()
    await page.mouse.move(bounds.x + 90, bounds.y + 120, { steps: 5 })
    await page.mouse.up()
    assert.ok(Number(await across.inputValue()) > start + 4)
    await shot('field-ribbon')
    for (const width of [750, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 860 })
      await shot('field-' + width, width === 390)
      if (width === 390) {
        await browse('Capsule', 'menu-capsule-390')
        await browse('Mic layout', 'menu-layout-390')
      }
      const wide = await ui
        .locator('music-mics')
        .evaluate((el) =>
          [...el.shadowRoot.querySelectorAll('.top,.stands,.selectors,.faders,.field,label,button:not(.pin)')]
            .filter((x) => x.scrollWidth > x.clientWidth + 1)
            .map((x) => x.className + ' ' + x.scrollWidth + '/' + x.clientWidth),
        )
      if (wide.length) overflows.push({ width, wide })
    }
    await page.setViewportSize({ width: 1050, height: 960 })
    await button('▶ Play rack').click()
    await page.locator('output').filter({ hasText: 'Rack A · 110 Hz' }).waitFor({ timeout: 30000 })
    console.log(await page.locator('output').textContent())
    await button('Stop').click()
    await button('Dry').click()
    await page.locator('output').filter({ hasText: 'Dry · 110 Hz' }).waitFor()
    assert.deepEqual(errors, [])
    assert.deepEqual(overflows, [])
    console.log(
      'Illustrated Studio pickers, 23 programs, field mic placement, 13 capsules, 8 stands, studio preamp, rotary keyboard, power, A/B isolation, stereo playback controls and responsive layout passed.',
    )
  } finally {
    await browser.close()
  }
}
