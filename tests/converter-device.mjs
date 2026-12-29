import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkConverter(page) {
  await page.evaluate(async () => {
    const { defaults, palette, updateWindowStyle } = window.model
    const host = document.createElement('main')
    host.id = 'converter-test'
    host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500;background:#172135;color:#f4f7ff;padding:4px'
    host.paint = theme => updateWindowStyle(host.style, { ...defaults, ...palette(theme), theme })
    host.paint('Lagoon')
    const face = document.createElement('converter-device')
    host.settings = face.settings = { ...defaults, audioLevel: 41, audioLimiterGain: 11, audioTapeHiss: 4 }
    face.pins = []
    host.append(face)
    host.writes = []
    host.events = []
    host.addEventListener('get-audio', e => e.detail({
      sampleRate: 44100,
      converter: {
        input: 0.25, output: 0.5, overload: 0, state: 'active',
        spectrum: (input, output) => {
          for (let i = 0; i < input.length; i++) {
            input[i] = 0.4 + 0.15 * Math.cos(i * 0.32)
            output[i] = input[i] * (i < 100 ? 1.1 : 0.25)
          }
          return true
        },
      },
    }))
    host.addEventListener('tune', e => {
      host.writes.push(e.detail)
      host.settings = { ...host.settings, ...e.detail }
      host.firstElementChild.settings = host.settings
      if (host.firstElementChild.localName === 'sound-mixer') host.firstElementChild.base = host.settings
    })
    for (const kind of ['toggle-audio', 'map-lfo', 'pin-setting']) {
      host.addEventListener(kind, e => host.events.push([kind, e.detail]))
    }
    document.body.append(host)
    await face.updateComplete
  })
  const panel = page.locator('#converter-test')
  const role = (kind, name) => panel.getByRole(kind, { name, exact: true })
  const picker = role('combobox', 'Master bitcrusher preset')
  const choose = async (label, option) => {
    await role('combobox', label).click()
    const item = role('listbox', label).getByRole('option', { name: option, exact: true })
    assert.equal(await item.locator('svg').count(), 1)
    await item.click()
  }
  const power = role('switch', 'Bitcrusher')
  const read = key => panel.evaluate((el, k) => el.settings[k], key)
  const writes = () => panel.evaluate(el => el.writes)
  async function layout() {
    const issues = await panel.evaluate(async el => {
      const face = el.firstElementChild
      const errors = []
      const nodes = [face, ...face.shadowRoot.querySelectorAll(
        '.chassis, .primary, .bank, .knob, .device-choice, device-strip, converter-scope, flow-slider',
      )]
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.paint(theme)
        for (const width of [960, 900, 785, 760, 650, 645, 630, 500, 461, 390, 350, 320, 305, 303, 270, 242]) {
          el.style.width = width + 'px'
          const y = () => face.shadowRoot.querySelector('.texture').getBoundingClientRect().top
          const top = y()
          for (const patch of [
            { audioConverterRate: 32000, audioConverterTrim: -23.9, audioConverterBits: 3 },
            { audioConverterClock: 1, audioConverterQuantizer: 0, audioConverterBypass: 0 },
            {},
          ]) {
            face.live = { ...el.settings, ...patch }
            await face.updateComplete
            for (const node of nodes) if (node.scrollWidth > node.clientWidth + 1)
              errors.push([theme, width, node.param ?? node.className, node.clientWidth, node.scrollWidth])
            if (Math.abs(y() - top) > 1) errors.push([theme, width, 'shift', y() - top])
          }
        }
      }
      face.live = undefined
      el.paint('Lagoon')
      el.style.width = '270px'
      return errors
    })
    assert.deepEqual(issues, [])
  }
  try {
    assert.equal(await panel.locator('.filter, .response').count(), 0)
    for (const name of ['Filter', 'Position', 'Cutoff', 'Resonance'])
      assert.equal(await panel.getByRole(/Cutoff|Resonance/.test(name) ? 'slider' : 'combobox', { name, exact: true }).count(), 0)
    assert.equal((await writes()).length, 0)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.equal(await picker.inputValue(), 'Glass cartridge')
    assert.match(await panel.locator('converter-scope .heading').innerText(), /Bypassed/)
    const quantizer = role('combobox', 'Quantizer')
    const prior = await writes()
    await quantizer.click()
    const choices = role('listbox', 'Quantizer').getByRole('option')
    assert.deepEqual(await choices.allTextContents().then(labels => labels.map(label => label.trim())),
      ['Off', 'Mid-tread', 'Mid-rise'])
    const traces = await choices.locator('svg path:last-child').evaluateAll(paths => paths.map(path => path.getAttribute('d')))
    assert.equal(new Set(traces).size, 3)
    await quantizer.press('End')
    await quantizer.press('Escape')
    assert.deepEqual(await writes(), prior)
    await picker.selectOption({ label: 'Whitewater' })
    assert.equal(await read('audioConverterValve'), 1)
    assert.equal(await read('audioConverterBank'), 1)
    assert.equal(await panel.locator('.socket[data-hot]').count(), 1)
    await choose('Sockets', 'Both')
    assert.equal(await panel.locator('.socket[data-hot]').count(), 2)
    await role('slider', 'Wide Hz').press('Home')
    assert.equal(await read('audioConverterWideHz'), 44)
    await choose('Range', 'Original')
    assert.equal(await read('audioConverterRate'), 12000)
    await panel.evaluate(el => { el.writes = [] })
    await picker.selectOption({ label: 'Eight-bit tails' })
    assert.equal(await read('audioConverterValve'), 0)
    assert.equal((await writes()).length, 1)
    assert.ok(Object.keys((await writes())[0]).every(key => key.startsWith('audioConverter') && key !== 'audioConverterBypass'))
    assert.equal(await read('audioConverterBypass'), 1)
    await picker.selectOption({ label: 'Eight-bit tails' })
    assert.equal((await writes()).length, 1)
    await power.press('Space')
    assert.deepEqual((await writes()).at(-1), { audioConverterBypass: 0 })
    assert.match(await panel.locator('converter-scope .heading').innerText(), /Playback stopped/)
    await picker.selectOption({ label: 'Velvet 11' })
    assert.equal(await read('audioConverterBypass'), 0)
    assert.equal(await read('audioConverterRate'), 11025)
    await role('slider', 'Bits').press('ArrowLeft')
    assert.equal(await read('audioConverterBits'), 11)
    assert.equal(await picker.inputValue(), '')
    await role('button', 'Edit value · Rate').click()
    const exact = panel.getByLabel('Exact value · Rate', { exact: true })
    await exact.fill('13579')
    await exact.press('Enter')
    assert.equal(await read('audioConverterRate'), 13579)
    await role('button', 'LFO C · Rate').click()
    await role('button', 'Pin Bits').click()
    await checkSidechain(role('button', 'Sidechain · Bitcrusher bypass'), 'audioConverterBypass')
    await panel.locator('converter-device').evaluate(el => { el.running = true })
    await panel.getByText('Spectrum', { exact: true }).waitFor()
    assert.equal(await role('meter', 'Bitcrusher Output').getAttribute('aria-valuenow'), '-6.0')
    await power.click()
    assert.equal(await read('audioConverterRate'), 13579)
    assert.equal(await read('audioConverterBypass'), 1)
    assert.equal(await read('audioLevel'), 41)
    assert.equal(await read('audioLimiterGain'), 11)
    assert.equal(await read('audioTapeHiss'), 4)
    await layout()
    const dial = role('slider', 'Rate')
    await dial.scrollIntoViewIfNeeded()
    const box = await dial.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + 12, box.y + box.height / 2 - 8, { steps: 3 })
    await page.mouse.up()
    assert.ok(await read('audioConverterRate') > 13579)
    assert.equal(await read('audioConverterBypass'), 1)
    assert.equal(await role('slider', 'Rate').count(), 1)
    assert.deepEqual(await panel.evaluate(el => el.events), [
      ['map-lfo', { key: 'audioConverterRate', bit: 4 }], ['pin-setting', 'audioConverterBits'],
    ])
    const before = (await writes()).length
    const result = await panel.evaluate(async el => {
      const mixer = document.createElement('sound-mixer')
      mixer.showAll = true
      mixer.settings = mixer.base = {...el.settings, effectChains: { Master:['Glue','Converter'] }}
      mixer.audioState = 'off'
      mixer.style.height = '720px'
      el.style.width = '900px'
      el.replaceChildren(mixer)
      await mixer.updateComplete
      const visited = []
      for (const key of Object.keys(el.settings).filter(k => k.startsWith('audioConverter') && !window.model.legacyControlKey(k))) {
        const path = window.model.mixerPath(key)
        if (path !== 'Mixer › Master › Bitcrusher' || !await mixer.reveal(key)) throw Error('No route to ' + key)
        visited.push(key)
      }
      const rows = [...mixer.shadowRoot.querySelectorAll('rack-device')].map(row => row.dataset.device)
      return { visited, rows, track: mixer.track, state: mixer.audioState, writes: el.writes.length }
    })
    assert.equal(result.visited.length, 28)
    for (const key of ['audioConverterMachine', 'audioConverterPitch', 'audioConverterReplay'])
      assert.ok(result.visited.includes(key), key)
    assert.equal(result.writes, before)
    assert.equal(result.track, 'Master')
    assert.equal(result.state, 'off')
    assert.equal(result.rows.filter(device => device === 'Converter').length, 1)
    assert.ok(result.rows.indexOf('Glue') < result.rows.indexOf('Converter'))
    assert.ok(result.rows.indexOf('Converter') < result.rows.indexOf('Limiter'))
    await role('button', 'Fold Bitcrusher').click()
    assert.ok(await panel.locator('converter-device').isHidden())
    await panel.locator('sound-mixer').evaluate(el => el.reveal('audioConverterBits'))
    assert.ok(await panel.locator('converter-device').isVisible())
    assert.equal((await writes()).length, result.writes)
    const previous = await read('audioConverterRate')
    await picker.selectOption({ label: 'Copper bells' })
    assert.equal(await read('audioConverterRate'), 15625)
    await role('button', 'Select Bells channel').click()
    await role('button', 'Undo change').click()
    assert.equal(await read('audioConverterRate'), previous)
    assert.equal(await read('audioConverterBypass'), 1)
    assert.equal(await read('audioLevel'), 41)
    console.log('Converter controls, scoped recall, Master navigation and 242–960 px layouts passed')
  } finally {
    await panel.evaluate(el => el.remove())
  }
}
