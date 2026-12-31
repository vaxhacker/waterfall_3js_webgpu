import { checkSidechain } from './sidechain-controls.mjs'
import { addEffect } from './rack-ui.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

// Run on the component page, without starting a landscape or a permission
// dialog. A stereo test loop drives the native analysers. No speaker sink.
export async function checkEqPanel(page) {
  await mkdir('.cache', { recursive: true })
  await checkEQContext(page)
  await silentMonitoring(page)
  await page.setViewportSize({ width: 1370, height: 960 })
  await page.evaluate(async () => {
    const { createEqualizer, defaults, Sidechain, updateWindowStyle, palette } = window.model
    const ctx = new AudioContext({ sampleRate: 48000 })
    await ctx.resume()
    const audio = createEqualizer(ctx, 'audio')
    const wave = ctx.createBuffer(2, ctx.sampleRate, ctx.sampleRate)
    let seed = 111
    for (const ear of [0, 1]) {
      const pcm = wave.getChannelData(ear)
      let warmth = 0
      for (let n = 0; n < pcm.length; n++) {
        const t = (n * 2 * Math.PI) / ctx.sampleRate
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        warmth = warmth * 0.966 + (seed / 4294967296 - 0.5) * 0.043
        pcm[n] =
          warmth +
          0.099 * Math.sin(112 * t) +
          0.065 * Math.sin((480 + 160 * ear) * t) +
          0.024 * Math.sin(2670 * t) +
          0.015 * Math.sin((7790 + 142 * ear) * t)
      }
    }
    const src = ctx.createBufferSource()
    src.buffer = wave
    src.loop = true
    src.connect(audio.input)
    src.start()
    const root = document.createElement('main')
    document.body.append(root)
    const rack = document.createElement('studio-window')
    rack.id = 'mixer'
    rack.heading = 'Channel mixer'
    const desk = document.createElement('sound-mixer')
    desk.showAll = true
    const chain = new Sidechain(
      () => audio.output,
      () => desk.settings,
    )
    const state = {
      ctx,
      audio,
      root,
      rack,
      desk,
      chain,
      solo: null,
      readers: 0,
      octaveTaps: 0,
      ticks: 0,
      theme: (name) =>
        updateWindowStyle(root.style, { ...defaults, ...palette(name), theme: name, desktopOpen: 0 }),
    }
    window.eqCheck = state
    state.theme('Lagoon')
    const eqScope = {
      sampleRate: ctx.sampleRate,
      monitor(value) {
        state.solo = value ?? null
        audio.scope.monitor(value)
      },
      tap(pre) {
        const tap = audio.scope.tap(pre)
        state.octaveTaps++
        return {
          node: tap.node,
          close() {
            state.octaveTaps--
            tap.close()
          },
        }
      },
      open(pre) {
        state.readers++
        state.pre = pre
        const view = audio.scope.open(pre)
        return {
          read: (...arrays) => {
            state.ticks++
            return view.read(...arrays)
          },
          close: () => {
            state.readers--
            view.close()
          },
        }
      },
    }
    desk.settings = { ...defaults, audioLevel: 28, effectChains:{Master:['EQ']} }
    audio.update(desk.settings)
    desk.audioState = 'running'
    root.addEventListener('get-chain', (e) => e.detail(chain))
    root.addEventListener('get-audio', (e) => e.detail({ eqScope, insert: ()=>undefined, tapeMeter:()=>undefined }))
    root.addEventListener('tune', (e) => {
      desk.settings = { ...desk.settings, ...e.detail }
      audio.update(desk.settings)
      if (state.input) {
        state.input.settings = desk.settings
        chain.tick(desk.settings, 0.025)
      }
    })
    root.addEventListener('map-lfo', (e) => {
      state.route = e.detail
    })
    rack.append(desk)
    root.append(rack)
  })
  const eq = page.locator('studio-window eq-studio')
  const press = (name) => eq.getByRole('button', { name, exact: true }).click()
  const slider = (name) => eq.getByRole('slider', { name, exact: true })
  const read = (key) => eq.evaluate((panel, field) => panel.settings[field], key)
  const watch = (count) => page.waitForFunction((n) => window.eqCheck.readers === n, count)
  const solo = () => page.evaluate(() => window.eqCheck.solo)
  const panel = page.locator('studio-window sound-mixer')
  await panel.locator('mix-strip[track=Master] .owner').click()
  if(!await panel.locator('eq-studio').count()) await addEffect(panel, 'EQ')
  await eq.evaluate(el=>el.revealPlot())
  const bank = eq.getByRole('combobox', { name: 'Master EQ preset' })
  const pick=(name, value)=>eq.getByRole('combobox',{name,exact:true}).selectOption(value)
  const preset=async label=>{
    await bank.selectOption({label})
    assert.equal(await eq.getByRole('button',{name:'Apply Master EQ preset'}).count(),0)
  }
  const trace = eq.locator('eq-plot canvas')
  const visual = el => {
    const rgba = el.getContext('2d').getImageData(0,0,el.width,el.height).data
    return rgba.reduce((v,s) => (v*33+s)>>>0,0)
  }
  const waveform = () => trace.evaluate(visual)
  await watch(1)
  assert.equal(await eq.getByLabel('EQ traces').inputValue(), 'waterfall')
  const plot = eq.locator('eq-plot')
  // Waterfall history and the spectrum contour share a single analyser.
  // Look for older rows beneath the latest frame in the source raster.
  await page.waitForFunction(() => {
    const plot = window.eqCheck.desk.shadowRoot.querySelector('eq-studio').shadowRoot.querySelector('eq-plot')
    const image = plot.traces?.waterfall?.canvas
    return image?.getContext('2d').getImageData(0, 3, image.width, 1).data.some(x => x > 0)
  })
  const history = () => plot.evaluate(el => el.traces.waterfall.canvas.toDataURL())
  await eq.getByLabel('Hold traces').check()
  await watch(0)
  const still = await history()
  await press('Expand EQ graph')
  await press('Compact EQ graph')
  assert.equal(await history(), still, 'resizing must not add a row while held')
  await pick('EQ trace position', 'pre')
  await watch(1)
  assert.equal(await page.evaluate(() => window.eqCheck.pre), true)
  assert.equal(await eq.getByLabel('Hold traces').isChecked(), false)
  // The pre-filter waterfall must never include the previous post-filter rows.
  await plot.evaluate(el => { el.oldHistory = el.traces.waterfall })
  await pick('EQ trace position', 'post')
  assert.equal(await page.evaluate(() => window.eqCheck.pre), false)
  assert.equal(await plot.evaluate(el => el.traces.waterfall !== el.oldHistory), true)
  await pick('EQ traces', 'both')
  await page.waitForFunction(()=>{
    const plot = window.eqCheck.desk.shadowRoot.querySelector('eq-studio').shadowRoot.querySelector('eq-plot')
    return ['left','right','bins'].every(k=>plot[k]?.some(v=>Math.abs(v)>0.001))
  })
  await eq.getByLabel('Hold traces').check()
  await watch(0)
  const held = await waveform()
  assert.ok(held)
  await page.getByRole('button', { name: 'Fold Channel mixer' }).click()
  await page.getByRole('button', { name: 'Expand Channel mixer' }).click()
  await eq.scrollIntoViewIfNeeded()
  await watch(0)
  assert.equal(await waveform(), held)
  await eq.getByLabel('Hold traces').uncheck()
  await watch(1)
  await pick('EQ trace position','pre')
  await watch(1)
  await pick('EQ trace position','post')
  await pick('EQ traces','fft')
  await pick('EQ traces','wave')
  await pick('EQ traces','off')
  await watch(0)
  assert.equal(await waveform(),0)
  await pick('EQ traces','waterfall')
  await watch(1)
  assert.equal(await read('audioEqMode'), 0)
  await checkMasteringEditor(page, eq, { pick, press, preset, read, solo, watch })
  await bank.selectOption({label:'Wide banks'})
  assert.notEqual(await read('audioEqMode'),0)
  await press('Edit Side')
  await pick('EQ band','3')
  assert.equal(await read('audioEqWidth'), 118)
  await slider('M/S width').press('ArrowRight')
  assert.equal(await read('audioEqWidth'), 119)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqWidth'), 118)
  await press('Redo EQ edit')
  assert.equal(await read('audioEqWidth'), 119)
  await slider('M/S width').press('Control+z')
  assert.equal(await read('audioEqWidth'), 118)
  await eq.getByLabel('Solo curve').check()
  assert.deepEqual(await solo(), { lane: 1 })
  await eq.getByRole('checkbox',{name:/^Solo band /}).check()
  assert.deepEqual(await solo(), { lane: 1, band: 3 })
  await eq.locator('eq-plot button').nth(3).press('Escape')
  assert.equal(await solo(), null)
  await eq.getByRole('switch',{name:'EQ',exact:true}).click()
  assert.equal(await read('audioEqBypass'), 1)
  assert.equal(await read('audioEqWidth'), 118)
  await eq.getByRole('switch',{name:'EQ',exact:true}).click()
  const point = eq.locator('eq-plot button').nth(3)
  await point.press('ArrowUp')
  assert.equal(await read('audioEqSideDGain'), 2.5)
  await point.press('Alt+ArrowUp')
  assert.equal(await read('audioEqSideDQ'), 1.25)
  await point.press('Shift+ArrowRight')
  assert.equal(await read('audioEqSideDHz'), 3101)
  await point.scrollIntoViewIfNeeded()
  const box = await point.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - Math.max(52, (await eq.locator('eq-plot').boundingBox()).width * 0.09), y - 24, { steps: 12 })
  await page.mouse.up()
  assert.ok((await read('audioEqSideDHz')) < 2500 && (await read('audioEqSideDGain')) > 5)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDHz'), 3101)
  assert.equal(await read('audioEqSideDGain'), 2.5)
  await checkSidechain(eq.getByRole('button', { name: 'Sidechain · Q', exact: true }), 'audioEqSideDQ')
  assert.equal(await page.evaluate(() => window.eqCheck.route), undefined)
  const filter = eq.getByRole('combobox', { name: 'Band 4 filter' })
  await filter.press('Enter')
  const options = eq.getByRole('listbox', { name: 'Band 4 filter' }).getByRole('option')
  const icons = await options.evaluateAll(rows => rows.map(row => row.querySelector('polyline').getAttribute('points')))
  assert.equal(new Set(icons).size, 7)
  assert.deepEqual((await options.allTextContents()).map(label => label.trim()),
    ['Bell', 'Low shelf', 'High shelf', 'Notch', 'Band-pass', 'Low cut', 'High cut'])
  await filter.press('End')
  await filter.press('Escape')
  assert.equal(await read('audioEqSideDType'), 0)
  await filter.press('End')
  await filter.press('Enter')
  assert.equal(await read('audioEqSideDType'), 6)
  // The slope menu runs from gentle to steep, and a new shape keeps the slope.
  const slope = eq.getByLabel('Band 4 slope')
  assert.deepEqual((await slope.locator('option').allTextContents()).map(label => parseInt(label)), [6, 12, 18, 24, 36, 48, 72, 96])
  await slope.selectOption({ label: '48 dB/oct' })
  assert.equal(await read('audioEqSideDType'), 8)
  await filter.click()
  await eq.getByRole('option', { name: 'Low cut', exact: true }).click()
  assert.equal(await read('audioEqSideDType'), 7)
  for (let i = 0; i < 3; i++) await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDType'), 0)
  await filter.click()
  await eq.getByRole('option', { name: 'Notch', exact: true }).click()
  assert.equal(await read('audioEqSideDType'), 3)
  assert.equal(await slope.count(), 0, 'a notch has one slope')
  assert.equal(await slider('Gain').count(), 0)
  const grey = () => slider('Frequency').evaluate(input => getComputedStyle(input.getRootNode().host.shadowRoot.querySelector('[part~=knob]')).opacity < 1)
  assert.equal(await grey(), false)
  await eq.getByLabel('Mute band 4').check()
  assert.equal(await read('audioEqSideDOn'), 0)
  assert.equal(await grey(), true, 'a muted band has grey dials')
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDOn'), 1)
  assert.equal(await grey(), false)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDType'), 0)
  await eq.getByRole('checkbox',{name:/^Solo band /}).check()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await solo(), null)
  await pick('EQ mode','2')
  await press('Edit Right')
  await press('Swap curves')
  assert.equal(await read('audioEqDHz'), 3101)
  assert.equal(await read('audioEqSideDHz'), 2350)
  await press('Copy Right to Left')
  assert.equal(await read('audioEqDHz'), 2350)
  await press('Undo EQ edit')
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDHz'), 3101)
  await preset('Flat')
  assert.equal(await read('audioEqMode'), 0)
  assert.equal(await read('audioEqSideDHz'), 2350)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqMode'), 2)
  assert.equal(await read('audioEqSideDHz'), 3101)
  await press('Expand EQ graph')
  await press('Compact EQ graph')
  await preset('Wide banks')
  await press('Edit Side')
  // Solo, undo, precise values and modulation all follow the selected point.
  assert.equal(await eq.locator('eq-faders').count(),0)
  const controls = eq.locator('eq-plot button')
  assert.equal(await controls.count(), 8)
  const choose = async (index) => {
    const point = controls.nth(index)
    await point.scrollIntoViewIfNeeded()
    const rect = await point.boundingBox()
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
    await page.mouse.down()
    return rect
  }
  const before = await eq.evaluate((el) => el.settings)
  await eq.getByRole('checkbox',{name:/^Solo band /}).check()
  const bottom = await choose(6)
  await page.mouse.up()
  assert.deepEqual(await solo(), { lane: 1, band: 6 })
  assert.deepEqual(await eq.evaluate((el) => el.settings), before)
  assert.equal(await eq.locator('.level flow-slider').evaluate(el=>el.param), 'audioEqSideGGain')
  await page.mouse.down()
  await page.mouse.move(bottom.x + bottom.width / 2, bottom.y - 32, { steps: 7 })
  await page.mouse.up()
  assert.equal(await read('audioEqSideGOn'), 1)
  assert.ok(await read('audioEqSideGGain') > 3)
  assert.equal(await read('audioEqGGain'), before.audioEqGGain)
  await press('Undo EQ edit')
  assert.deepEqual(await eq.evaluate((el) => el.settings), before)
  assert.equal(await solo(), null)
  await controls.first().press('Shift+ArrowUp')
  assert.equal(before.audioEqSideAQ, .7)
  assert.equal(await read('audioEqSideAQ'), .71)
  assert.equal(await slider('Q').count(), 1)
  assert.equal(await slider('Gain').count(), 0)
  await checkSidechain(eq.getByRole('button', { name: 'Sidechain · Q', exact: true }), 'audioEqSideAQ')
  assert.equal(await page.evaluate(() => window.eqCheck.route), undefined)
  await press('Undo EQ edit')
  await controls.nth(3).press('Shift+ArrowUp')
  assert.equal(await read('audioEqSideDGain'), 1.6)
  await press('Edit value · Gain')
  const exact = eq.getByRole('textbox', {name:'Exact value · Gain', exact:true})
  await exact.fill('-3.2')
  await exact.press('Enter')
  assert.equal(await slider('Gain').inputValue(), '-3.2')
  assert.equal(await read('audioEqSideDGain'), -3.2)
  await press('Undo EQ edit')
  await press('Undo EQ edit')
  assert.deepEqual(await eq.evaluate((el) => el.settings), before)
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 1370, height: 1220 })
  await page.locator('studio-window').screenshot({ path: '.cache/eq-desk.png' })
  await eq.screenshot({ path: '.cache/eq-glass.png' })
  await page.evaluate(() => window.eqCheck.theme('Windows 7'))
  await eq.screenshot({ path: '.cache/eq-aero.png' })
  await page.evaluate(() => window.eqCheck.theme('Mac OS X Aqua'))
  await eq.screenshot({ path: '.cache/eq-aqua.png' })
  await page.evaluate(() => window.eqCheck.theme('Lagoon'))
  for (const width of [1088, 920, 841, 840, 785, 690, 466, 411, 390, 320, 311, 310, 278, 238]) {
    const overflow = await eq.evaluate((el, w) => {
      el.style.width = w + 'px'
      const nodes = [el, ...el.shadowRoot.querySelectorAll('.row, .bar, header, .strip, .tools, .plot, section, .dials, .band-dials, .reset-scope')]
      const picker = el.shadowRoot.querySelector('.shape filter-shape').shadowRoot.querySelector('face-picker').shadowRoot.querySelector('button')
      const shape = picker.getBoundingClientRect()
      const tools = [...el.shadowRoot.querySelector('.tools').children].map(node => node.getBoundingClientRect())
      if (shape.height < 40 || picker.scrollWidth > picker.clientWidth + 1) return ['filter size', shape.width, shape.height]
      for (const [index, a] of tools.entries()) {
        if (a.height < 30) return ['meter target', a.height]
        for (const b of tools.slice(index + 1)) {
          const gap = Math.max(b.left - a.right, b.top - a.bottom)
          if (gap < 5) return ['meter gap', gap]
        }
      }
      // Leave a visible break between the last socket of one dial and the
      // first of the next. Each group stays inside its own column.
      for (const dial of el.shadowRoot.querySelectorAll(':is(.dials, .band-dials) :is(flow-slider, dial-switch)')) {
        const bounds = dial.getBoundingClientRect()
        for (const socket of dial.shadowRoot.querySelectorAll('[data-bit]')) {
          const box = socket.getBoundingClientRect()
          if (!box.width || box.left < bounds.left + 3 || box.right > bounds.right - 3)
            return ['socket margin', dial.param, box.left - bounds.left, bounds.right - box.right]
        }
      }
      // A socket can cover the next knob without overflowing the entire rack.
      const adaptive = el.shadowRoot.querySelector('.dials dial-switch')
      const bounds = adaptive.getBoundingClientRect()
      const sockets = adaptive.shadowRoot.querySelectorAll('button[data-bit]')
      for (const button of [adaptive.shadowRoot.querySelector('[part=key]'), ...sockets]) {
        const box = button.getBoundingClientRect()
        if (!box.width || box.left < bounds.left - 1 || box.right > bounds.right + 1) return ['Adaptive Q', button.ariaLabel]
      }
      if (sockets.length !== 5) return ['Adaptive Q sockets', sockets.length]
      if (new Set([...sockets].map(button => button.getBoundingClientRect().top)).size !== 1)
        return ['Adaptive Q routes wrapped']
      return nodes
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map((node) => [node.className || node.localName, node.clientWidth, node.scrollWidth])
    }, width)
    assert.deepEqual(overflow, [], 'EQ width ' + width + ' ' + JSON.stringify(overflow))
  }
  await eq.evaluate((el) => el.style.removeProperty('width'))
  await page.evaluate(() => window.eqCheck.theme('Windows 3.11'))
  await eq.screenshot({ path: '.cache/eq-311.png' })
  await page.evaluate(() => window.eqCheck.theme('Lagoon'))
  await page.setViewportSize({ width: 390, height: 1510 })
  await eq.screenshot({ path: '.cache/eq-small.png' })
  const graph = eq.locator('eq-plot')
  const compact = (await graph.boundingBox()).height
  await press('Expand EQ graph')
  assert.ok((await graph.boundingBox()).height > compact + 60)
  await press('Compact EQ graph')

  await page.setViewportSize({ width: 390, height: 850 })
  await eq.getByRole('checkbox',{name:/^Solo band /}).check()
  await page.getByRole('button', { name: 'Fold Channel mixer' }).click()
  await watch(0)
  await page.waitForFunction(() => !window.eqCheck.solo)
  await page.getByRole('button', { name: 'Expand Channel mixer' }).click()
  await eq.scrollIntoViewIfNeeded()
  await watch(1)
  await page.evaluate(async () => {
    const state = window.eqCheck
    state.rack.remove()
    const input = document.createElement('eq-studio')
    state.input = input
    input.bus = 'chain'
    input.settings = state.desk.settings
    input.style.width = '257px'
    input.pins = []
    await state.chain.connect('Mix')
    state.root.append(input)
  })
  await watch(0)
  const input = page.locator('main > eq-studio')
  await input.getByLabel('Input EQ preset',{exact:true}).selectOption({label:'Kick focus'})
  assert.equal(await input.getByRole('button', { name: 'Apply Input EQ preset' }).count(),0)
  assert.equal(await input.evaluate((el) => el.settings.chainEqEType), 8)
  // The graph rests below the edge of the screen.
  await input.locator('eq-plot').scrollIntoViewIfNeeded()
  await page.waitForFunction(()=>window.eqCheck.input.shadowRoot.querySelector('eq-plot').bins.some(v=>v>0.001))
  await input.getByLabel('EQ traces').selectOption('both')
  await input.getByRole('checkbox',{name:/^Solo band /}).check()
  await input.getByText(/Detector solo/).waitFor()
  await page.waitForFunction(() => {
    const plot = window.eqCheck.input.shadowRoot.querySelector('eq-plot')
    return plot.left.some((v) => Math.abs(v) > 0.02)
  })
  await page.mouse.move(0, 0)
  await input.screenshot({ path: '.cache/eq-input.png' })
  await page.evaluate(() => window.eqCheck.chain.disconnect())
  await input.getByRole('checkbox', { name: /^Solo band /, disabled: true }).waitFor()
  assert.equal(await input.locator('eq-plot canvas').evaluate(visual), 0)
  await page.evaluate(async () => {
    const state = window.eqCheck
    state.root.remove()
    state.audio.disconnect()
    await state.ctx.close()
    delete window.eqCheck
  })
  await page.setViewportSize({ width: 1200, height: 800 })
  console.log(
    'EQ plots, width, keyboard, solo, undo, panel visibility, detector disconnect and narrow layouts passed',
  )
}

// A single mounted editor can follow several visits and a modulated mode.
// Record monitoring calls separately from writes to the stored curve.
async function checkEQContext(page) {
  const report = await page.evaluate(async () => {
    const panel = document.createElement('eq-studio')
    const auditions = [], writes = [], mismatches = []
    const eqScope = {
      sampleRate: 48000, monitor: solo => auditions.push(solo?.lane ?? null),
      open: () => ({ read: () => false, close() {} }),
    }
    panel.addEventListener('get-rack-audio', e => e.detail(() => ({ eqScope })))
    panel.addEventListener('tune', e => writes.push(e.detail))
    panel.scene = {}
    panel.selected = 3
    const saved = { ...window.model.defaults, audioEqEngine: 1, audioEqDGain: 4, audioEqAGain: 9 }
    panel.authored = panel.settings = saved
    document.body.append(panel)
    try {
      const find = label => panel.shadowRoot.querySelector('[aria-label="' + label + '"]')
      const scope = () => find('Reset scope')
      const chooseAll = () => {
        scope().value = 'All gains'
        scope().dispatchEvent(new Event('change', { bubbles: true }))
      }
      for (const [stored, live, label] of [[1, 2, 'Edit Side'], [2, 1, 'Edit Right']]) {
        panel.authored = { ...saved, audioEqMode: stored }
        panel.settings = { ...saved, audioEqMode: live }
        await panel.updateComplete
        const edit = find(label)
        edit.dispatchEvent(new MouseEvent('contextmenu', { button: 2, bubbles: true }))
        await panel.updateComplete
        mismatches.push([panel.lane, /right-click/i.test(edit.ariaDescription)])
        chooseAll()
        edit.click()
        await panel.updateComplete
        const solo = find('Solo curve')
        mismatches.at(-1).push(scope().value, solo.parentElement.textContent.trim())
        solo.click()
        await panel.updateComplete
        solo.click()
        await panel.updateComplete
        panel.shadowRoot.querySelector('[data-lane="0"]').click()
        await panel.updateComplete
      }
      chooseAll()
      panel.settings = { ...panel.settings, audioEqDGain: 8, audioEqDType: 3 }
      await panel.updateComplete
      const afterAutomation = scope().value
      const filter = String(panel.shadowRoot.querySelector('.shape filter-shape').value)
      const readout = panel.shadowRoot.querySelector('.readout .info').textContent
      panel.scene = {}
      await panel.updateComplete
      const afterVisit = scope().value, beforeSubmit = writes.length
      const reset = panel.shadowRoot.querySelector('.reset-scope button[type=submit]')
      reset.click()
      chooseAll()
      reset.click()
      return { mismatches, auditions, afterAutomation, filter, readout, afterVisit, beforeSubmit, writes, afterReset: scope().value }
    } finally {
      panel.remove()
    }
  })
  assert.deepEqual(report.mismatches, [[0, false, 'Band 4', 'Solo Right'], [0, false, 'Band 4', 'Solo Side']])
  assert.deepEqual(report.auditions, [1, null, 1, null], 'only the explicitly named live Solo can audition')
  assert.equal(report.afterAutomation, 'All gains')
  assert.equal(report.filter, '0', 'the stored bell remains editable')
  assert.match(report.readout, /Mid · 4 Notch/)
  assert.doesNotMatch(report.readout, /8\.00 dB/, 'a live notch has no gain')
  assert.equal(report.afterVisit, 'Band 4')
  assert.equal(report.beforeSubmit, 0)
  assert.equal(report.writes.length, 2)
  assert.equal(report.writes[0].audioEqDGain, 0)
  assert.equal('audioEqAGain' in report.writes[0], false, 'a pending multi-band reset must stay with its original scene')
  assert.deepEqual(Object.keys(report.writes[1]), [...'ABCDEFGH'].map(id => 'audioEq' + id + 'Gain'))
  assert.equal(report.afterReset, 'Band 4')
}

async function silentMonitoring(page) {
  const result = await page.evaluate(async () => {
    const { Sidechain, defaults } = window.model
    const reports = []
    for (const rate of [32000, 44100, 48000]) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const node = ctx.createBufferSource()
      node.buffer = ctx.createBuffer(2, rate, rate)
      const l = node.buffer.getChannelData(0),
        r = node.buffer.getChannelData(1)
      for (let n = 0; n < rate; n++) {
        l[n] = 0.3 * Math.sin((n * 2 * Math.PI * 1200) / rate)
        r[n] = n < rate * 0.3 ? -l[n] : l[n]
      }
      let source = node
      const s = { ...defaults, chainEqMode: 1, chainEqCHz: 1200, chainGain: 0 }
      const detector = new Sidechain(
        () => source,
        () => s,
      )
      await detector.connect('Mix')
      const view = detector.eqScope
      const reader = view.open(false)
      const levels = [],
        wave = []
      const a = new Float32Array(256),
        b = new Float32Array(256)
      const callbacks = [0.2, 0.4, 0.65, 0.85].map((t) => ctx.suspend(t))
      view.monitor({ lane: 1 })
      node.start()
      const render = ctx.startRendering()
      for (const [i, checkpoint] of callbacks.entries()) {
        await checkpoint
        if (i === 3) source = undefined
        detector.tick(s, 0.2)
        levels.push(detector.input)
        const live = reader.read(undefined, a, b)
        wave.push(live ? Math.max(...a, ...b) : -1)
        if (i === 1) view.monitor({ lane: 0, band: 2 })
        await ctx.resume()
      }
      const output = await render
      reports.push({
        levels,
        wave,
        silent: [0, 1].every((ear) => output.getChannelData(ear).every((v) => v === 0)),
        released: !detector.eqScope && !detector.mode,
      })
    }
    return reports
  })
  for (const { levels, wave, silent, released } of result) {
    assert.ok(levels[0] > 0.19 && levels[1] < 1e-5 && levels[2] > 0.19 && levels[3] === 0, levels.join(' '))
    assert.ok(wave[0] > 0.28 && wave[1] < 1e-5 && wave[2] > 0.28 && wave[3] === -1, wave.join(' '))
    assert.ok(silent && released)
  }
}

// Exercise the mounted Master insert with the same detector-free stereo loop
// as Classic. Return to Flat and the original traces before its edit checks.
async function checkMasteringEditor(page, eq, { pick, press, preset, read, solo, watch }) {
  const plot = eq.locator('eq-plot')
  const point = plot.locator('button').nth(3)
  await pick('EQ engine', '4')
  assert.equal(await read('audioEqEngine'), 4)
  assert.match(await eq.locator('.timing').innerText(), /170\.67 ms/)
  await pick('EQ oversampling', '1')
  assert.equal(await read('audioEqOversample'), 1)
  // A very narrow bass boost outlasts even Max's finite window. Compare
  // the two actual outputs and let the author choose or undo the tradeoff.
  await pick('EQ band', '3')
  for (const [label, value] of [['Frequency', '20'], ['Q', '20'], ['Gain', '24']]) {
    await press('Edit value · ' + label)
    const field = eq.getByRole('textbox', { name: 'Exact value · ' + label, exact: true })
    await field.fill(value)
    await field.press('Enter')
  }
  const comparison = eq.getByRole('group', { name: 'Response at band center' })
  assert.match(await comparison.innerText(), /At 20 Hz .*Max 9\.41 dB.*Minimum 24\.00 dB/s)
  await press('Use minimum phase')
  assert.equal(await read('audioEqEngine'), 1)
  assert.equal(await comparison.count(), 0)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqEngine'), 4)
  // The matched engines go to the matched one without delay, which plays the same curve.
  await pick('EQ engine', '8')
  await press('Use minimum phase')
  assert.equal(await read('audioEqEngine'), 5)
  await press('Undo EQ edit')
  await press('Undo EQ edit')
  assert.equal(await read('audioEqEngine'), 4)
  await pick('Reset scope', { label: 'All frequencies' })
  assert.equal(await read('audioEqDHz'), 20, 'choosing reset scope is passive')
  await pick('Reset scope', { index: 0 })
  await press('Reset')
  await pick('EQ engine', '1')
  assert.match(await eq.locator('.timing').innerText(), /1\.33 ms/)
  await pick('EQ oversampling', '0')
  await pick('EQ graph zoom', '1')
  assert.equal(await plot.locator('.db.top').textContent(), '+3')
  await pick('EQ band', '3')
  // A wheel gesture targets the surface under it, even in a scrolling rack.
  await plot.locator('canvas').dispatchEvent('wheel', { deltaY: 80 })
  assert.equal(await plot.locator('.db.top').textContent(), '+6')
  await point.dispatchEvent('wheel', { deltaY: -80 })
  assert.equal(await read('audioEqDQ'), 1.01)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqDQ'), 1)
  await press('Solo filter 3')
  await press('Solo filter 4')
  assert.deepEqual(await solo(), { lane: 0, filters: [2, 3] })
  await press('Solo filter 3')
  assert.deepEqual(await solo(), { lane: 0, filters: [3] })
  await press('Solo filter 4')
  assert.equal(await solo(), null)
  const selectFilter = async name => {
    await eq.getByRole('combobox', { name: 'Band 4 filter', exact: true }).click()
    await eq.getByRole('listbox', { name: 'Band 4 filter', exact: true }).getByRole('option', { name, exact: true }).click()
  }
  await selectFilter('Low shelf')
  const width = eq.getByRole('slider', { name: 'Q', exact: true })
  assert.equal(await width.getAttribute('min'), '0.35')
  assert.equal(await width.getAttribute('max'), '1.41')
  await selectFilter('Bell')
  assert.equal(await width.getAttribute('min'), '0.05')
  assert.equal(await width.getAttribute('max'), '20')
  const gain = eq.getByRole('slider', { name: 'Gain', exact: true })
  await gain.dblclick()
  const exact = eq.getByRole('textbox', { name: 'Exact value · Gain', exact: true })
  await exact.fill('.01')
  await exact.press('Enter')
  await gain.press('ArrowUp')
  assert.equal(await read('audioEqDGain'), .05)
  await press('Reset')
  await press('Edit value · Frequency')
  const frequency = eq.getByRole('textbox', { name: 'Exact value · Frequency', exact: true })
  await frequency.fill('6k8')
  await frequency.press('Enter')
  assert.equal(await read('audioEqDHz'), 6800)
  await point.press('Shift+ArrowUp')
  assert.equal(await read('audioEqDGain'), .04)
  await press('Lock graph frequency')
  await point.press('ArrowRight')
  assert.equal(await read('audioEqDHz'), 6800)
  await press('Lock graph frequency')
  await press('Reset')
  assert.equal(await read('audioEqDHz'), 2350)
  assert.equal(await read('audioEqDGain'), 0)

  await press('Snap to overtones')
  await press('Hunt frequency')
  assert.deepEqual(await solo(), { lane: 0, band: 3, hunt: true })
  await point.press('ArrowRight')
  assert.equal(await read('audioEqDHz'), 4700)
  assert.match(await plot.locator('.harmonic').textContent(), /Overtone 1/)
  await point.press('Home')
  assert.equal(await read('audioEqDHz'), 2350)
  await point.press('Escape')
  assert.equal(await solo(), null)
  await press('Snap to overtones')
  // Hold the pointer still to verify releasing just the modifier ends a hunt.
  await point.focus()
  await point.hover()
  await page.keyboard.down('Control')
  assert.deepEqual(await solo(), { lane: 0, band: 3, hunt: true })
  try {
    await page.mouse.down()
    try {
      assert.deepEqual(await solo(), { lane: 0, band: 3, hunt: true })
    } finally {
      await page.keyboard.up('Control')
    }
    assert.equal(await solo(), null)
  } finally {
    await page.mouse.up()
  }
  const drag = async (key, dx, dy) => {
    await point.hover()
    const box = await point.boundingBox()
    await page.keyboard.down(key)
    try {
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 4 })
      await page.mouse.up()
    } finally {
      await page.keyboard.up(key)
    }
  }
  const power = eq.getByRole('switch', { name: 'EQ', exact: true })
  await power.click()
  await drag('Control', -31, -17)
  assert.equal(await solo(), null)
  assert.equal(await read('audioEqDHz'), 2350, 'a disabled hunt must leave the graph alone')
  assert.equal(await read('audioEqDGain'), 0)
  await power.click()
  await drag('Shift', 38, 0)
  assert.ok(await read('audioEqDQ') > 1)
  assert.equal(await read('audioEqDHz'), 2350)
  await press('Undo EQ edit')
  await drag('Alt', -42, -21)
  assert.equal(await read('audioEqDHz'), 2350)
  assert.ok(await read('audioEqDGain') > 0)
  await press('Undo EQ edit')
  await drag('Control', -31, -17)
  assert.equal(await solo(), null)
  assert.ok(await read('audioEqDHz') < 2350 && await read('audioEqDGain') > 0)
  await press('Undo EQ edit')
  await pick('EQ mode', '1')
  await eq.getByRole('button', { name: 'Edit Side', exact: true }).click({ button: 'right' })
  assert.deepEqual(await solo(), { lane: 1 })
  await eq.getByLabel('Mute band 4').check()
  await press('Edit Mid')
  const link = eq.getByLabel('Link band edits')
  await link.check()
  await point.press('Shift+ArrowRight')
  assert.equal(await read('audioEqSideDHz'), 2351)
  assert.equal(await read('audioEqSideDOn'), 0, 'linked frequency must never unmute the other curve')
  await press('Undo EQ edit')
  await point.press('Shift+ArrowUp')
  assert.equal(await read('audioEqDGain'), .04)
  assert.equal(await read('audioEqSideDGain'), .04)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqDGain'), 0)
  assert.equal(await read('audioEqSideDGain'), 0)
  await link.uncheck()
  await point.press('Shift+ArrowDown')
  assert.equal(await read('audioEqDGain'), -.04)
  assert.equal(await read('audioEqSideDGain'), 0)

  await press('Disable all bands')
  for (const id of 'ABCDEFGH') assert.equal(await read('audioEq' + id + 'On'), 0)
  assert.equal(await read('audioEqDGain'), -.04)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqDOn'), 1)

  await press('My EQs')
  // A curve can travel independently of named presets. A malformed file
  // must leave audio and history untouched, and a good file is one edit.
  const [curve] = await Promise.all([page.waitForEvent('download'), press('Export CSV')])
  assert.match(curve.suggestedFilename(), /\.csv$/)
  await checkReturnCurve(page, await curve.path())
  await preset('Flat')
  const csv = eq.locator('.insert-library input[accept*="csv"]')
  await csv.setInputFiles({ name: 'damaged.csv', mimeType: 'text/csv', buffer: Buffer.from('Tideglass EQ,1') })
  await eq.locator('.insert-library small').filter({ hasText: /^(?!Curve download started).+/ }).waitFor()
  assert.equal(await read('audioEqEngine'), 0)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqDGain'), -.04)
  await press('Redo EQ edit')
  assert.equal(await read('audioEqEngine'), 0)
  // Finish the first read after the second, as can happen when the
  // first file is on slower storage. Its error must not win the race.
  await csv.evaluate(el => {
    const old = new File(['invalid'], 'old.csv')
    old.text = () => new Promise(resolve => { window.finishOldCurve = () => resolve('invalid') })
    Object.defineProperty(el, 'files', { configurable: true, value: [old] })
    el.dispatchEvent(new Event('change'))
    delete el.files
  })
  await csv.setInputFiles(await curve.path())
  await eq.getByText('Curve applied', { exact: true }).waitFor()
  await page.evaluate(() => { window.finishOldCurve(); delete window.finishOldCurve })
  assert.equal(await eq.locator('.insert-library small').innerText(), 'Curve applied')
  assert.equal(await read('audioEqDGain'), -.04)
  assert.equal(await read('audioEqSideDOn'), 0)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqEngine'), 0)
  await press('Redo EQ edit')
  assert.equal(await read('audioEqEngine'), 1)
  assert.equal(await eq.getByLabel('Saved EQ preset').inputValue(), '')
  const name = eq.getByLabel('EQ preset name')
  await name.fill('Tideglass fixture')
  await press('Save')
  const saved = eq.getByLabel('Saved EQ preset')
  assert.equal(await saved.inputValue(), 'Tideglass fixture')
  await preset('Flat')
  await press('Recall')
  assert.equal(await read('audioEqDGain'), -.04)
  assert.equal(await read('audioEqEngine'), 1)
  const [bank] = await Promise.all([page.waitForEvent('download'), press('Export bank')])
  await press('Delete')
  await press('Confirm Delete')
  assert.equal(await saved.inputValue(), '')
  const picker = eq.locator('.insert-library input[accept*="json"]')
  await picker.setInputFiles(await bank.path())
  await eq.getByText('Imported 1', { exact: true }).waitFor()
  await picker.setInputFiles(await bank.path())
  await eq.getByText('Imported 0 · Kept 1 existing', { exact: true }).waitFor()
  await saved.selectOption('Tideglass fixture')
  await press('Delete')
  await press('Confirm Delete')
  await press('My EQs')
  await pick('EQ graph zoom', '0')
  await pick('EQ traces', 'octave')
  await watch(0)
  const meter = eq.locator('third-octave')
  await meter.scrollIntoViewIfNeeded()
  assert.equal(await meter.locator('.bar').count(), 31)
  await page.waitForFunction(() => {
    const state = window.eqCheck
    const view = state.desk.shadowRoot.querySelector('eq-studio').shadowRoot.querySelector('third-octave')
    return state.octaveTaps === 1 &&
      [...view.shadowRoot.querySelectorAll('.bar')].some(bar => Number(bar.style.getPropertyValue('--level')) > 0)
  })
  assert.equal(await meter.locator('button.peak').count(), 2)
  await meter.locator('button.peak').first().click()
  await pick('EQ graph zoom', '3')
  await meter.locator('.scale').click({ button: 'right' })
  await meter.getByLabel('Analyzer gain', { exact: true }).selectOption({ index: 2 })
  const key = 'cascade.eq.third-octave.v1'
  const stored = await page.evaluate(k => localStorage.getItem(k), key)
  try {
    await press('Save defaults')
    const prefs = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
    assert.equal(prefs.zoomDb, 12)
    assert.equal('Gain' in prefs, false)
  } finally {
    await page.evaluate(([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v), [key, stored])
  }
  await pick('EQ traces', 'meter')
  assert.equal(await plot.count(), 0)
  assert.equal(await meter.locator('.bar').count(), 31)
  await pick('EQ traces', 'both')
  await page.waitForFunction(() => window.eqCheck.octaveTaps === 0)
  await preset('Flat')
  assert.equal(await read('audioEqEngine'), 0)
  assert.equal(await read('audioEqOversample'), 0)
  await pick('EQ band', '0')
  await eq.evaluate(el => el.revealPlot())
  await watch(1)
}


// Mount another editor outside the Master fixture, giving it a constant
// modulated gain and a different saved gain at the old Return A address.
// This also checks that an in-flight read cannot escape a scene change.
async function checkReturnCurve(page, file) {
  await page.evaluate(() => {
    const el = document.createElement('eq-studio')
    el.id = 'return-curve'
    el.track = 'TapeA'
    el.authored = { ...window.model.defaults, audioTapeABass: -3, audioFxTapeAEqSideDOn: 1 }
    const update = () => { el.settings = { ...el.authored, audioTapeABass: 7 } }
    update()
    const holder = document.createElement('div')
    holder.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:auto;background:#123'
    holder.addEventListener('tune', e => {
      el.authored = { ...el.authored, ...e.detail }
      update()
    })
    holder.append(el)
    document.body.append(holder)
  })
  const panel = page.locator('#return-curve')
  const click = name => panel.getByRole('button', { name, exact: true }).click()
  const read = () => panel.evaluate(el => [
    el.authored.audioTapeABass, el.settings.audioTapeABass, el.authored.audioFxTapeAEqSideDOn,
  ])
  try {
    await click('My EQs')
    const [saved] = await Promise.all([page.waitForEvent('download'), click('Export CSV')])
    const input = panel.locator('input[accept*="csv"]')
    await input.setInputFiles(file)
    await panel.getByText('Curve applied', { exact: true }).waitFor()
    assert.deepEqual(await read(), [0, 7, 0])
    await input.setInputFiles(await saved.path())
    await page.waitForFunction(() => document.querySelector('#return-curve').authored.audioTapeABass === -3)
    assert.deepEqual(await read(), [-3, 7, 1])
    await click('Undo EQ edit')
    assert.deepEqual(await read(), [0, 7, 0])
    await click('Undo EQ edit')
    assert.deepEqual(await read(), [-3, 7, 1])
    await input.evaluate(async el => {
      const panel = el.getRootNode().host
      const old = new File([], 'late.csv')
      let finish
      old.text = () => new Promise(resolve => { finish = resolve })
      Object.defineProperty(el, 'files', { configurable: true, value: [old] })
      el.dispatchEvent(new Event('change'))
      delete el.files
      panel.scene = {}
      await panel.updateComplete
      finish('invalid')
    })
    await click('My EQs')
    assert.equal(await panel.locator('.insert-library small').textContent(), '')
  } finally {
    await panel.evaluate(el => el.parentElement.remove())
  }
}
