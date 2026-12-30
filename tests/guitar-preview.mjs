// Build a self-contained local audition page for the public Music devices.
// It uses the actual device faces and processors. No hardware input or media.
import { build } from 'esbuild'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { studioExports } from './guitar-source.mjs'

function audition({ html, render, guitarDevices, addGuitarRig }) {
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
    factory(['Copper wire', 'Narrow panel', 'Green pair']),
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
          <select
            aria-label="Test frequency"
            @change=${(e) => {
              pitch = +e.target.value
            }}
          >
            ${[55, 110, 220, 440].map((f) => html`<option value=${f} .selected=${f === pitch}>${f} Hz</option>`)}
          </select>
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
    (${audition})({html,render,guitarDevices,addGuitarRig})`,
  },
  plugins: [studioExports],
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
button,select{border-radius:6px;border:1px solid #55625e;background:#202a28;color:inherit;cursor:pointer;padding:9px 14px;font:600 13px system-ui}
button:hover,select:hover{background:#30403a}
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
button,select,nav button{padding:8px;font-size:12px}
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
    const select = (label) => ui.getByRole('combobox', { name: label, exact: true })
    const program = (id, label) => select(id + ' preset').selectOption({ label })
    await ui.locator('.Amp').waitFor()
    await shot('studio-a', true)
    await button('B').click()
    await shot('studio-b', true)
    await button('A').click()
    const tone = ui.getByRole('slider', { name: 'Cascade', exact: true })
    const before = Number(await tone.inputValue())
    await tone.press('ArrowLeft')
    assert.equal(+(await tone.inputValue()), before - 1)
    await button('Copy → B').click()
    await button('B').click()
    assert.equal(+(await tone.inputValue()), before - 1)
    await select('Power tubes').selectOption({ label: 'EL34' })
    assert.equal(await select('Power tubes').inputValue(), '4')
    await select('Preamp').selectOption({ label: 'Studio pair' })
    await select('V2').selectOption({ label: '12AU7' })
    await shot('studio-pair')
    await button('A').click()
    assert.equal(await select('Power tubes').inputValue(), '0')
    assert.equal(await select('Preamp').inputValue(), '0')
    await page.reload()
    for (const id of ['Pedal', 'Amp', 'Cabinet']) {
      await device(id)
      const pick = select(id + ' preset')
      const options = await pick.locator('option:not([disabled])').allTextContents()
      assert.equal(options.length, { Pedal: 4, Amp: 8, Cabinet: 11 }[id])
      for (const option of options) {
        await program(id, option)
        assert.equal(await pick.inputValue(), option)
        await shot(option.toLowerCase().replaceAll(' ', '-'))
      }
      await program(id, { Pedal: 'Switchback', Amp: 'Copper chime', Cabinet: 'Green pair' }[id])
      const bypass = ui.getByRole('switch', { name: id, exact: true })
      await bypass.click()
      assert.equal(await bypass.getAttribute('aria-checked'), 'false')
      await bypass.press('Space')
      assert.equal(await bypass.getAttribute('aria-checked'), 'true')
      for (const width of [750, 520, 390, 320]) {
        await page.setViewportSize({ width, height: 860 })
        await shot(id.toLowerCase() + '-' + width, width === 390)
      }
      await page.setViewportSize({ width: 1050, height: 960 })
    }
    await select('Mic setup').selectOption({ label: 'Field Recorder' })
    for (const [label, name, count] of [
      ['Across the gorge', 'field-gorge', 1],
      ['Full circle', 'field-circle', 1],
      ['Under stone', 'field-stone', 2],
      ['Warsaw garden', 'field-garden', 4],
    ]) {
      await select('Mic layout').selectOption({ label })
      await ui.locator('.pin').nth(count - 1).waitFor()
      assert.equal(await ui.locator('.pin').count(), count)
      await shot(name)
    }
    await select('Mic layout').selectOption({ label: 'Eight stands' })
    assert.equal(await ui.locator('.pin').count(), 8)
    await shot('field-eight')
    await button('Edit stand 8').click()
    const capsule = select('Capsule')
    assert.equal(await capsule.locator('option').count(), 14)
    for (let i = 0; i <= 13; i++) {
      await capsule.selectOption(String(i))
      assert.equal(await capsule.inputValue(), String(i))
    }
    await select('Listen').selectOption('8')
    await shot('field-dish')
    await select('Mic layout').selectOption({ label: 'Close ribbon' })
    assert.equal(await select('Listen').inputValue(), '0')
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
      const wide = await ui
        .locator('music-mics')
        .evaluate((el) =>
          [...el.shadowRoot.querySelectorAll('.top,.stands,.selectors,.faders,label,button:not(.pin)')]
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
      '23 programs, field mic placement, 13 capsules, 8 stands, studio preamp, rotary keyboard, power, A/B isolation, stereo playback controls and responsive layout passed.',
    )
  } finally {
    await browser.close()
  }
}
