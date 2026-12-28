import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkBashDevice(page) {
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const view = document.createElement('bash-studio')
    view.id = 'bash-test'
    view.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    view.pins = []
    view.editVisit = {}
    view.settings = { ...defaults, sendGlitchSky: 66, gravity: 5.17 }
    view.theme = name => updateWindowStyle(view.style, { ...defaults, ...palette(name), theme: name })
    view.writes = []
    view.signals = []
    view.subscriptions = []
    view.watchVideo = canvas => {
      view.subscriptions.push('start')
      view.screen = canvas
      return () => view.subscriptions.push('stop')
    }
    view.addEventListener('tune', ({detail}) => {
      view.writes.push(detail)
      view.settings = applyPatch(view.settings, detail)
    })
    for (const name of ['map-lfo', 'pin-setting', 'get-audio', 'toggle-audio'])
      view.addEventListener(name, ({detail}) => view.signals.push([name, detail]))
    document.body.append(view)
  })
  const host = page.locator('#bash-test')
  const button = name => host.getByRole('button', { name, exact: true })
  const slider = name => host.getByRole('slider', { name, exact: true })
  const picker = host.getByLabel('Glitch & Bash preset', { exact: true })
  const power = host.getByRole('switch', { name: 'Glitch & Bash power' })
  const status = host.locator('.readout output')
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const dials = host.locator('.dial flow-slider')
  try {
    await picker.waitFor()
    assert.equal(await writes(), 0)
    for (const key of ['tear', 'split', 'glitch']) {
      const focused = await host.evaluate(async (view, key) => {
        const found = await window.model.revealSetting(view, key)
        return found && view.shadowRoot.activeElement?.param
      }, key)
      assert.equal(focused, key)
    }
    assert.equal(await writes(), 0, 'Searching for a knob changed the image')
    assert.equal(await dials.count(), 8)
    assert.equal(await host.getByRole('textbox', { name: 'Bash seed' }).inputValue(), String(await read('glitchSeed')))
    assert.equal(await host.locator('.axis parameter-routes').count(), 3)
    assert.equal(await host.locator('button[data-bit]').count(), 60)
    assert.equal(await picker.inputValue(), 'Clean signal')
    assert.equal(await status.textContent(), 'Raise data corruption')
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.equal(await host.locator('zone-sends').count(), 0)
    await host.evaluate(el => { el.knobs = [...el.shadowRoot.querySelectorAll('.dial flow-slider')] })

    for (const width of [900, 850, 766, 650, 615, 468, 390, 370, 320, 270, 245]) {
      const stats = await host.evaluate(async (el, width) => {
        el.style.width = `${width}px`
        el.theme(width <= 650 ? 'Windows 3.11' : 'Lagoon')
        el.settings = {...el.settings, filter: 'CRT'}
        await new Promise(resolve => requestAnimationFrame(resolve))
        const panel = el.shadowRoot
        const elements = [el, ...panel.querySelectorAll('.deck,header,.monitor,section,.axis,.banks,flow-slider,.number-entry,parameter-routes')]
        const clips = elements.filter(n => n.scrollWidth > n.clientWidth + 1)
        const overlaps = [...panel.querySelectorAll('.dial flow-slider')].filter(n => {
          const dial = n.shadowRoot.querySelector('[part=knob]').getBoundingClientRect()
          return n.querySelector('.pin').getBoundingClientRect().left < dial.right
        })
        const rect = el.screen.getBoundingClientRect()
        const first = panel.querySelector('.banks flow-slider')
        const top = first.getBoundingClientRect().top
        el.live = {...el.settings, glitch: 0.23}
        await el.updateComplete
        const drift = first.getBoundingClientRect().top - top
        el.live = undefined
        return {
          height: el.scrollHeight, ratio: rect.width / rect.height, drift,
          issues: [...clips, ...overlaps].map(n => n.param || n.localName),
        }
      }, width)
      if (width === 900 || width === 650) await host.screenshot({ path: '.cache/bash-' + width + '.png' })
      assert.deepEqual(stats.issues, [], `${width} px`)
      assert.equal(stats.drift, 0, `Timing moved at ${width} px`)
      assert.ok(Math.abs(stats.ratio - 16/9) < 0.001)
      if (width === 900) assert.ok(stats.height <= 620)
    }
    const joystick = host.getByRole('group', { name: 'Distortion joystick' })
    const tbar = slider('T-bar mix')
    await host.evaluate(el => { el.style.width = '360px' })
    const monitor = host.locator('.monitor')
    if (await monitor.evaluate(el => getComputedStyle(el).position === 'sticky')) {
      // Reversing tab order from the number field can put the vertical
      // range underneath the phone's sticky monitor.
      await button('Edit value · Data corruption').focus()
      const range = await tbar.boundingBox()
      await host.evaluate((el, top) => { el.scrollTop += top - 35 }, range.y)
      await page.keyboard.press('Shift+Tab')
      assert.ok(await tbar.evaluate(el => el.matches(':focus')))
      const display = await monitor.boundingBox()
      assert.ok((await tbar.boundingBox()).y >= display.y + display.height)
    }
    await host.evaluate(el => {
      el.scrollTop = 0
      el.style.width = '900px'
      el.settings = {...el.settings, filter: 'None'}
    })
    const cap = host.locator('video-joystick .cap')
    const bar = await tbar.boundingBox()
    const gate = await joystick.boundingBox()
    const center = await cap.boundingBox()
    const push = async (x, y) => {
      await page.mouse.move(x, y)
      await page.mouse.down()
    }
    const edit = async (name, value) => {
      await button(`Edit value · ${name}`).click()
      const field = host.getByLabel(`Exact value · ${name}`)
      await field.fill(String(value))
      await field.press('Enter')
    }
    // The joystick edits both axes during a drag. Grabbing the side of
    // the cap without moving must leave the two exact values untouched.
    await push(center.x + center.width * .7, center.y + center.height / 2)
    assert.equal(await writes(), 0)
    await page.mouse.move(gate.x + gate.width * .6, gate.y + gate.height * .55, {steps: 6})
    assert.ok(await read('tear') > .40 && await read('split') > 25)
    assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1))), ['tear', 'split'])
    await page.mouse.move(gate.x + gate.width + 12, gate.y - 10)
    assert.equal(await read('tear'), 1)
    assert.equal(await read('split'), 100)
    await page.mouse.up()
    await page.mouse.move(gate.x + 1, gate.y + gate.height - 1)
    assert.equal(await read('tear'), 1)
    await joystick.press('ArrowLeft')
    await joystick.press('Shift+ArrowDown')
    assert.equal(await read('tear'), .99)
    assert.equal(await read('split'), 90)
    assert.match(await button('Edit value · Horizontal tear').textContent(), /0\.99/)
    assert.match(await button('Edit value · Channel split').textContent(), /90 px/)
    assert.equal(await read('glitch'), 0)
    assert.equal(await picker.inputValue(), '')
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0)
    if (touch) await joystick.tap()
    else await joystick.click()
    assert.ok(Math.abs(await read('tear') - .5) <= .02)
    assert.ok(Math.abs(await read('split') - 50) <= 2)

    await joystick.press('Home')
    assert.equal(await picker.inputValue(), 'Clean signal')
    await edit('Horizontal tear', .41)
    await edit('Channel split', 28)
    assert.equal(await read('tear'), .41)
    assert.equal(await read('split'), 28)
    // Horizontal travel owns only Tear. A peer's Split edit survives
    // Escape, and returning to the same values retires the next pointer.
    const grip = await cap.boundingBox()
    const gripX = grip.x + grip.width / 2, gripY = grip.y + grip.height / 2
    const held = target => target.evaluate(el => el.hasAttribute('data-manual-hold'))
    await push(gripX, gripY)
    await page.mouse.move(gripX + 18, gripY)
    assert.ok(await held(joystick))
    assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1))), ['tear'])
    await host.evaluate(el => { el.settings = { ...el.settings, split: 61 } })
    await page.mouse.move(gripX + 40, gripY)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('tear'), .41)
    assert.equal(await read('split'), 61)
    assert.equal(await held(joystick), false)
    await host.evaluate(el => { el.settings = { ...el.settings, split: 28 } })
    await push(gripX, gripY)
    await page.mouse.move(gripX, gripY - 12)
    assert.ok(await held(joystick))
    await host.evaluate(async el => {
      el.editVisit = {}
      await el.updateComplete
      await el.shadowRoot.querySelector('video-joystick').updateComplete
    })
    const beforeRelease = await writes()
    await page.mouse.move(gripX + 20, gripY)
    await page.mouse.up()
    assert.equal(await held(joystick), false)
    assert.equal(await writes(), beforeRelease)
    await host.evaluate(el => { el.settings = { ...el.settings, split: 28 } })

    const tx = bar.x + bar.width / 2
    await push(tx, bar.y + bar.height - 13)
    await page.mouse.move(tx, bar.y + bar.height / 2, {steps: 5})
    assert.ok(await held(tbar))
    const halfway = await read('glitch')
    assert.ok(Math.abs(halfway - .5) < .03, `half throw ${halfway}`)
    assert.equal(Number(await tbar.inputValue()), halfway)
    await page.mouse.move(tx, bar.y - 10)
    await page.mouse.up()
    assert.equal(await read('glitch'), 1)
    assert.equal(await held(tbar), false)
    assert.equal(await tbar.getAttribute('aria-valuetext'), '100% glitched')
    await tbar.press('ArrowDown')
    assert.equal(await read('glitch'), .99)
    await tbar.press('Home')
    assert.equal(await read('glitch'), 0)
    if (touch) {
      await tbar.tap()
      assert.ok(Math.abs(await read('glitch') - .5) < .03)
    }
    assert.deepEqual(await tbar.boundingBox(), bar)
    assert.deepEqual(await joystick.boundingBox(), gate)
    await picker.selectOption('Clean signal')
    assert.equal(await tbar.inputValue(), '0')
    await edit('Data corruption', .3)
    assert.equal(await tbar.inputValue(), '0.3')
    const loss = slider('Block loss')
    assert.match(await loss.getAttribute('data-tip'), /Drag.*Shift/)
    const bounds = await loss.boundingBox()
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 39, y, { steps: 5 })
    assert.equal(await read('blockLoss'), .72)
    await page.mouse.up()
    assert.equal(await status.textContent(), 'Corruption 30%')
    assert.deepEqual(await loss.boundingBox(), bounds)
    assert.equal(await host.locator('zone-sends flow-slider').count(), 7)
    await host.getByText('Data corruption by material', { exact:true }).click()
    await slider('Sky').press('Home')
    assert.equal(await read('sendGlitchSky'), 0)
    await host.getByText('Data corruption by material', { exact:true }).click()

    await power.click()
    assert.equal(await read('bashBypass'), true)
    assert.equal(await status.textContent(), 'Bypassed · VHS seed ' + await read('glitchSeed'))
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { bashBypass: true })
    const count = await writes()
    await picker.selectOption('Frozen mosaic')
    await picker.selectOption('Frozen mosaic')
    assert.equal(await writes(), count + 1)
    assert.equal(await read('bashBypass'), true)
    await power.press('Space')
    assert.equal(await read('bashBypass'), false)
    assert.equal(await read('sendGlitchSky'), 0)
    assert.equal(await read('gravity'), 5.17)
    const before = await read('glitchSeed')
    await button('Bash image').click()
    assert.equal(await read('glitch'), 0.86)
    assert.notEqual(await read('glitchSeed'), before)
    await picker.selectOption('Clean signal')
    await button('Bash image').click()
    assert.equal(await read('glitch'), 0.7)
    assert.equal(await picker.inputValue(), '')

    await slider('Tear height').press('ArrowUp')
    assert.equal(await read('bashHeight'), 20)
    await edit('Block scale', 2.37)
    assert.equal(await read('bashWidth'), 2.37)
    const pin = button('Pin Block scale')
    if (touch) await pin.tap()
    else await pin.click()
    await button('LFO A · Block scale').click()
    await checkSidechain(button('Sidechain · Block scale'), 'bashWidth')
    await button('LFO B · Horizontal tear').click()
    await button('Pin Channel split').click()
    await checkSidechain(button('Sidechain · Data corruption'), 'glitch')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'bashWidth'],
      ['map-lfo', { key: 'bashWidth', bit: 1 }],
      ['map-lfo', { key: 'tear', bit: 2 }],
      ['pin-setting', 'split'],
    ])
    assert.equal(await host.getByRole('combobox', { name: /Video filter/ }).count(), 0)
    await host.evaluate(el => { el.settings = { ...el.settings, filter:'Halftone', philterBypass: false } })
    await power.click()
    await picker.selectOption('Ghost print')
    assert.equal(await read('filter'), 'Halftone')
    assert.equal(await read('philterBypass'), false)
    assert.equal(await read('bashBypass'), true)
    assert.equal(await tbar.inputValue(), '0.79')
    await power.click()
    await edit('Block scale', 2.37)
    await host.evaluate(el => {
      const live = { ...el.settings }
      for (const key of Object.keys(live)) if (key.startsWith('sendGlitch')) live[key] = 0
      el.live = live
    })
    assert.equal(await status.textContent(), 'Raise a material level')
    await host.evaluate(el => { el.live = { ...el.settings, glitch: 0.23, tear: .72, split: 52, bashWidth: 3.45 } })
    assert.equal(await status.textContent(), 'Corruption 23%')
    await host.getByText('→ 0.23', { exact: true }).waitFor()
    await host.getByText('→ 0.72', { exact: true }).waitFor()
    await host.getByText('→ 52 px', { exact: true }).waitFor()
    assert.equal(await tbar.inputValue(), '0.79')
    await host.getByText('→ 3.45×', { exact: true }).waitFor()
    assert.equal(await read('bashWidth'), 2.37)
    assert.ok(await host.evaluate(el=>el.knobs.every(n=>n.isConnected)), 'Live edits replaced the signal bank')
    await picker.selectOption('Motion leak')
    assert.equal(await read('bashMosh'), .93)
    await slider('Vector smear').press('ArrowLeft')
    assert.equal(await read('bashMosh'), .92)
    assert.equal(await host.evaluate(el=>window.model.revealSetting(el,'bashFlip').then(Boolean)),true)
    await slider('Bit inversion').waitFor()
    assert.equal(await host.evaluate(el=>window.model.revealSetting(el,'bashHold').then(Boolean)),true)
    await slider('Packet hold').waitFor()
    await button('Signal').click()
    await host.evaluate(el=>{el.knobs=[...el.shadowRoot.querySelectorAll('.dial flow-slider')]})
    const lifecycle = await host.evaluate(async el => {
      const canvas = el.screen
      if (canvas !== el.shadowRoot.querySelector('canvas') || el.knobs.some(n => !n.isConnected)) return
      const feed = el.watchVideo
      el.watchVideo = screen => feed(screen)
      await el.updateComplete
      el.remove()
      document.body.append(el)
      await el.updateComplete
      el.watchVideo = undefined
      await el.updateComplete
      return el.subscriptions
    })
    assert.deepEqual(lifecycle, ['start', 'stop', 'start', 'stop', 'start', 'stop'])
    console.log('Glitch & Bash joystick, T-bar, monitor, recall, power, layout and routing passed')
  } finally {
    await host.evaluate(el => el.remove())
  }
}
