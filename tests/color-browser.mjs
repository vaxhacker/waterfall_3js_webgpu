import { openSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function checkMaterialPreparation(page) {
  const result = await page.evaluate(async () => {
    const holder = document.createElement('div')
    const sends = document.createElement('zone-sends')
    const hints = [], edits = []
    holder.addEventListener('prepare-zones', (e) => hints.push(e.detail))
    holder.addEventListener('tune', (e) => edits.push(e.detail))
    const s = { ...window.model.defaults, bloom: 19, demo: 'Off', demoMix: 1, gradeSlow: 4 }
    sends.effect = 'bloom'
    sends.settings = s
    holder.append(sends)
    document.body.append(holder)
    try {
      await sends.updateComplete
      const input = async (param) => {
        const slider = [...sends.shadowRoot.querySelectorAll('flow-slider')].find((node) => node.param === param)
        await slider.updateComplete
        return slider.shadowRoot.querySelector('input[type=range]')
      }
      if ([...sends.shadowRoot.querySelectorAll('flow-slider')].some(el => el.param === 'maskBloom')) throw Error('Retired control')
      const sky = await input('sendBloomSky')
      sky.value = '37.5'
      sky.dispatchEvent(new Event('input'))
      sends.settings = { ...s, sendBloomSky: 37.5 }
      await sends.updateComplete
      sends.effect = 'demoMix'
      await sends.updateComplete
      const before = hints.slice()
      sends.settings = { ...s, demo: 'Tunnel' }
      await sends.updateComplete
      sends.effect = 'reveal'
      await sends.updateComplete
      return { before, hints, edits }
    } finally {
      holder.remove()
    }
  })
  assert.deepEqual(result.before, ['bloom'])
  assert.deepEqual(result.hints, [...result.before, 'demoMix'])
  assert.deepEqual(result.edits, [{ sendBloomSky: 37.5 }])
}

// A clock tick can replace live settings with no change in Color. Check
// both sides of the update guards without relying on timing on a CI host.
async function checkColorUpdates(desk) {
  await desk.evaluate(async (el) => {
    const s = window.model.defaults
    const show = async (settings) => {
      el.settings = settings
      await el.updateComplete
    }
    const check = (ok, message) => {
      if (!ok) throw Error(message)
    }
    const plot = el.shadowRoot.querySelector('color-plot')
    const before = plot.settings
    await show({ ...before, flow: 11 })
    check(plot.settings === before, 'Unrelated live frame redrew the EQ')
    const seam = {
      ...s,
      eq1Center: 359.5, eq1Width: 2, eq1Saturation: 100,
      eq2Center: 0.5, eq2Width: 2, eq2Saturation: -100,
    }
    await show(seam)
    await plot.updateComplete
    const points = () => [...plot.shadowRoot.querySelector('.response').points]
    const at = (h) => points().find((p) => p.x === h)?.y
    check(at(359.5) === 15 && at(0.5) === 85, 'Lost a narrow band peak at the hue seam')
    check(at(0) === 50 && at(360) === 50, 'Overlapping bands no longer cancel at red')
    await show({ ...seam, eq2Bypass: true, eq1Feather: 0, eq1Q: 8 })
    await plot.updateComplete
    check(at(0) === 15 && at(360) === 15, 'Hard-edged band no longer wraps both ends')
    await show({ ...seam, gradeBypass: true })
    await plot.updateComplete
    check(plot.isConnected && el.shadowRoot.querySelector('[data-setting=gradeBypass]')?.getAttribute('aria-checked')==='true', 'Bypass moved controls or omitted the reason')
    check(points().length === 2 && at(0) === 50 && at(360) === 50, 'Expected a flat bypass trace')

    el.page = 'Palette'
    el.base = {...s,paletteAmount:70}
    await show(el.base)
    const palette = el.shadowRoot.querySelector('palette-editor')
    await palette.updateComplete
    const cycle = palette.shadowRoot.querySelector('palette-cycling')
    await cycle.updateComplete
    const bank = cycle.shadowRoot.querySelector('parameter-bank')
    const settle = async () => {
      await el.updateComplete
      await palette.updateComplete
      await cycle.updateComplete
      await bank.updateComplete
    }
    await settle()
    const recipes = bank.shadowRoot.querySelector('preset-picker')
    await recipes.updateComplete
    const pick=recipes.shadowRoot.querySelector('select')
    pick.selectedIndex=1
    const label=pick.value
    pick.dispatchEvent(new Event('change'))
    await recipes.updateComplete
    check(!recipes.shadowRoot.querySelector('button'), 'Cycling requires a second click')
    await settle()
    check(!!label && pick.value===label,'Cycling preset not active')
    await show({ ...el.settings, palette3Position: 42 })
    await settle()
    check(!pick.value,'Stop movement kept the preset active')
    const previous = bank.settings
    await show({ ...el.settings, palette3Position: 41 })
    await settle()
    check(bank.settings === previous, 'Stop movement redrew unchanged cycling controls')
    const slider = [...bank.shadowRoot.querySelectorAll('flow-slider')].find((node) => node.param === 'paletteSteps')
    await show({ ...el.settings, paletteSteps: 51 })
    await settle()
    check(slider.value === 51, 'Inks did not follow live modulation')
    await show({ ...el.settings, routes: { paletteSteps: 1 } })
    await settle()
    check(slider.mask === 1, 'Route edit did not reach cycling')
    await show({ ...el.settings, depthA: 37 })
    await settle()
    check(slider.sources.depthA === 37, 'Unchanged value hid a source depth change')
  })
}

/** Exercise the real floating Lit window independently of GPU availability. */
export async function checkColorConsole(page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(async () => {
    const win = document.createElement('studio-window')
    win.id = 'color'
    win.heading = 'K0LORS'
    win.innerHTML = '<kolors-mark slot="wordmark"></kolors-mark>'
    win.subtitle = 'Test chart'
    const console = document.createElement('color-console')
    const { applyPatch, defaults, updateWindowStyle } = window.model
    console.base = console.settings = { ...defaults }
    console.inspectGrade = (preview) => (window.inspecting = preview)
    console.addEventListener('tune', ({ detail }) => {
      window.changes = Object.keys(detail)
      console.base = console.settings = applyPatch(console.base, detail)
    })
    console.addEventListener('edit-zones', ({ detail }) => console.reveal(detail))
    console.addEventListener('pick-color', ({ detail }) => (window.pickFor = detail))
    // The chart is deterministic. The GPU tests verify the sample counts and
    // colors against real half-float textures, including extended highlights.
    const hues = new Uint32Array(180)
    const light = new Uint32Array(96)
    hues[90] = 48
    hues[20] = 24
    light[35] = 96
    console.reader = async () => ({
      hues,
      light,
      neutrals: 0.25,
      highlights: 0.125,
      samples: 96,
      swatches: ['#100713', '#6c2019', '#00ffff', '#ede45d', '#fffcea'],
    })
    updateWindowStyle(win.style, defaults)
    win.append(console)
    document.body.append(win)
    await console.updateComplete
  })
  const win = page.locator('studio-window#color')
  const desk = win.locator('color-console')
  const preview = () => page.evaluate(() => window.inspecting)
  const setting = (key) => desk.evaluate((el, k) => el.settings[k], key)
  const button = (name) => win.getByRole('button', { name, exact: true })
  const section = tab=>desk.getByRole('tab',{name:tab,exact:true}).click()
  const pick=(label,value)=>desk.getByRole('combobox',{name:label,exact:true}).selectOption(value)
  const apply=async (name,label)=>{
    await pick(name+' preset',{label})
    assert.equal(await button('Apply '+name+' preset').count(), 0)
    assert.equal(await desk.getByRole('combobox', { name: name + ' preset', exact: true }).inputValue(), label)
  }
  const flip=name=>desk.getByRole('switch',{name,exact:true}).click()
  await (await import('./color-journeys.mjs')).checkColorJourneys(page,desk)
  await section('Color EQ')
  const node = (id) => desk.locator('color-plot .node[data-band="' + id + '"]')
  const view = async (name) => {
    await page.mouse.move(1410, 890)
    await win.screenshot({ path: '.cache/test-color-' + name + '.png' })
  }
  const checkWidth = async (name, width) => {
    const layout = await win.evaluate((win) => {
      const root = win.shadowRoot.querySelector('#content')
      const desk = win.querySelector('color-console')
      const bound = win.getBoundingClientRect()
      return [
        root.scrollWidth - root.clientWidth,
        desk.scrollWidth - desk.clientWidth,
        bound.left,
        bound.right,
        bound.bottom,
        innerHeight,
      ]
    })
    const [content, body, left, right, bottom, height] = layout
    assert.ok(
      content <= 1 && body <= 1 && left >= 0 && right <= width && bottom <= height,
      'Color ' + name + ' at ' + width + 'px ' + layout,
    )
  }

  await desk.getByRole('img', { name: /Scene hue distribution · 96 samples, 25.0% neutral/ }).waitFor()
  await button('Hold image readings').click()
  assert.equal(await button('Resume image readings').getAttribute('aria-pressed'), 'true')
  await button('Resume image readings').click()
  assert.equal(await desk.locator('color-plot .band').count(), 8)
  await apply('Color EQ','Copper & teal')
  await pick('Color band','3')
  await view('eq')
  const center = await setting('eq3Center')
  await node(3).press('ArrowUp')
  assert.equal(await setting('eq3Saturation'), -21)
  assert.deepEqual(await page.evaluate(() => window.changes), ['eq3Saturation'])
  await node(3).press('Shift+ArrowRight')
  assert.equal(await setting('eq3Center'), center + 0.1)
  assert.deepEqual(await page.evaluate(() => window.changes), ['eq3Center'])
  await node(3).press('PageUp')
  assert.equal(await setting('eq3Width'), 160)
  await desk.locator('[data-edge]').first().press('Home')
  assert.equal(await setting('eq3Width'), 90)
  const plot = desk.locator('.surface')
  const box = await plot.boundingBox()
  await plot.click({ position: { x: 0.55 * box.width, y: 0.24 * box.height } })
  assert.ok(Math.abs((await setting('eq3Center')) - 198) < 1)
  assert.ok(Math.abs((await setting('eq3Saturation')) - 74.3) < 2)
  await flip('Solo band 3')
  assert.equal(await desk.locator('.node.muted').count(), 7)
  await flip('Bypass band 3')
  assert.equal(await desk.locator('.node.muted').count(), 8)
  await button('Reset band 3').click()
  assert.equal(await desk.locator('.node.muted').count(), 0)
  await pick('Color band','5')
  assert.equal(await preview(), undefined)
  const original = button('Hold to compare grade')
  await original.focus()
  await page.keyboard.down('Space')
  assert.deepEqual(await preview(), { kind: 'original' })
  await page.keyboard.up('Space')
  assert.equal(await preview(), undefined)
  await page.keyboard.up('Space')
  await button('Fold K0LORS').click()
  await page.waitForFunction(() => !window.inspecting)
  await button('Expand K0LORS').click()
  await button('Sample scene for band 5').click()
  assert.equal(await page.evaluate(() => window.pickFor), 'band')
  await desk.evaluate((el) => el.receiveProbe('#ff00ff'))
  assert.equal(await setting('eq5Center'), 300)
  await desk.evaluate((el) => el.receiveProbe('#888888'))
  assert.equal(await desk.getByLabel('Color band',{exact:true}).inputValue(), '0')
  assert.equal(await setting('eq5Center'), 300)
  await section('Palette')
  await desk.getByRole('img', { name: /Scene luminance/ }).waitFor()
  await desk.getByRole('radio',{ name: 'Lagoon swatch' }).click()
  assert.equal(await setting('paletteAmount'), 70)
  assert.equal(await desk.getByLabel('Stop 3 HEX').inputValue(), '#00d9d6')
  await apply('Palette','Rose ice')
  await desk.locator('[data-stop="3"]').press('Shift+ArrowRight')
  assert.equal(await setting('palette3Position'), 50.1)
  await desk.evaluate(el=>el.reveal('paletteReverse'))
  await button('Reverse palette').click()
  await desk.locator('[data-stop="3"]').press('Shift+ArrowRight')
  assert.equal(await setting('palette3Position'), 50)
  await desk.locator('[data-stop="3"]').press('Delete')
  assert.equal(await desk.locator('[data-stop]').count(), 4)
  await button('Add stop 3').click()
  await desk.evaluate(el=>el.reveal('paletteReverse'))
  await button('Reverse palette').click()
  await pick('Palette stop','2')
  const chart = desk.locator('color-plane .field')
  const field = await chart.boundingBox()
  await chart.click({ position: { x: field.width * 0.7, y: field.height * 0.31 } })
  assert.ok(Math.abs(+(await chart.getAttribute('aria-valuenow')) - 70) < 2)
  assert.ok(Math.abs(+(await desk.getByLabel('Stop 2 OKLCH lightness').inputValue()) - 69) < 2)
  const hex = desk.getByLabel('Stop 2 HEX')
  await hex.fill('#00f')
  await hex.press('Enter')
  assert.equal(await setting('palette2Hue'), 240)
  await hex.fill('invalid')
  await hex.press('Enter')
  assert.equal(await setting('palette2Hue'), 240)
  await button('Sample scene for stop 2').click()
  assert.equal(await page.evaluate(() => window.pickFor), 'stop')
  await desk.evaluate((el) => el.receiveProbe('#00ffff', 'stop'))
  assert.equal(await setting('palette2Hue'), 180)
  assert.equal(await setting('palette2Position'), 23)
  await button('Remove stop 2').click()
  assert.equal(await desk.locator('[data-stop]').count(), 4)
  await button('Add stop 2').click()
  assert.equal(await desk.locator('[data-stop]').count(), 5)
  await apply('Palette','Rose ice')
  await view('palette')
  await section('Tints')
  await pick('Tint destination','Sky')
  await button('Sample scene for Sky tint').click()
  assert.equal(await page.evaluate(() => window.pickFor), 'tint')
  await desk.evaluate((el) => el.receiveProbe('#00ff00', 'tint'))
  assert.equal(await setting('tintSkyHue'), 120)
  const grade = () => desk.evaluate(el => window.model.gradeKeys.map(key => el.base[key]))
  await section('Materials')
  await pick('Material','Sheet')
  const swatch = name => desk.getByRole('radio',{name:name+' swatch'})
  assert.equal(await desk.getByRole('radio').count(),16)
  assert.equal(await desk.getByRole('tab',{name:'Mask'}).count(),0)
  assert.equal(await desk.getByRole('button',{name:/Apply|Copy|Paste|mask/i}).count(),0)
  assert.equal(await desk.locator('color-zones select').count(),1)
  await desk.evaluate(el => el.base=el.settings={...el.base,gradeFloor:3,gradeInvert:true,gradeMix:0,
    gradeBypass:true,zoneSheetBlend:0,zonePlantsPalette:12,dyeMask:72})
  const previous=await grade()
  await swatch('Jade').click()
  assert.equal(await setting('zoneSheetCrayon'),80)
  assert.equal(await desk.getByLabel('Waterfall HEX').inputValue(),'#00c790')
  assert.ok((await page.evaluate(()=>window.changes)).every(k=>k.startsWith('zoneSheetCrayon')))
  await swatch('Jade').press('ArrowRight')
  assert.equal(await desk.getByLabel('Waterfall HEX').inputValue(),'#00d9d6')
  assert.equal(await swatch('Lagoon').getAttribute('aria-checked'),'true')
  await desk.getByRole('slider',{name:'Color strength',exact:true}).press('End')
  await desk.getByLabel('Waterfall HEX').fill('#f87f42')
  assert.equal(await setting('zoneSheetCrayon'),100)
  await button('Reset Waterfall adjustments').click()
  assert.deepEqual(await grade(),previous)
  await button('Sample scene for Waterfall').click()
  assert.equal(await page.evaluate(()=>window.pickFor), 'zone')
  await desk.evaluate(el=>el.receiveProbe({hex:'#1af388', target:'zone', zone:'Sheet'}))
  assert.equal(await desk.getByLabel('Waterfall HEX').inputValue(),'#1af388')
  await pick('Material','Plants')
  await button('Undo').click()
  assert.deepEqual(await grade(),previous)
  assert.equal(await setting('dyeMask'),72)
  await section('Palette')
  await desk.evaluate(el => el.receiveProbe({
    target: 'stop', hex: '#303040', ramp: ['#222233', '#ff0033', '#abcdff', '#44771a', '#303040'],
  }))
  assert.equal(await setting('palette2Position'), 25)
  assert.equal(await setting('palette4Position'), 75)
  assert.equal(await setting('gradeInvert'),false)
  assert.equal(await setting('zonePlantsPalette'),100)
  assert.equal(await setting('dyeMask'),0)
  await button('Undo').click()
  assert.deepEqual(await grade(),previous)
  assert.equal(await setting('dyeMask'),72)
  await desk.evaluate(el=>el.base=el.settings={...window.model.defaults})
  await section('Materials')
  await pick('Material','Sheet')
  await swatch('Lagoon').click()
  await view('zones')
  // The owner controls the ceiling for each effect. There is no effect
  // selector in Color and no route can activate an unrelated effect.
  assert.equal(await desk.getByRole('tab',{name:'Effects'}).count(),0)
  await desk.evaluate(el=>{
    const local=document.createElement('zone-sends')
    local.id='test-local'
    local.settings=el.settings=el.base={...el.settings,bloom:.7,julia:.61}
    local.effect='bloom'
    local.style.cssText='position:fixed;top:20px;right:5px;max-height:80vh;width:425px;overflow:auto;z-index:20'
    local.addEventListener('tune',({detail})=>{
      el.settings=el.base=local.settings=window.model.applyPatch(el.settings,detail)
    })
    document.body.append(local)
  })
  const sends = page.locator('#test-local')
  const mount=async effect=>sends.evaluate(async(el,key)=>{
    el.effect=key
    el.mode=key==='reveal'?'through':undefined
    await el.updateComplete
  },effect)
  const localSlider = name=>sends.getByRole('slider',{name,exact:true})
  assert.equal(await sends.locator('material-levels, select').count(),0)
  await localSlider('Pool & river').press('Home')
  assert.equal(await setting('sendBloomSheet'),100)
  assert.equal(await setting('sendBloomPool'),0)
  await mount('julia')
  await localSlider('Sky').press('Home')
  assert.equal(await setting('sendJuliaSky'),0)
  assert.equal(await setting('sendJuliaSheet'),100)
  await sends.screenshot({path:'.cache/test-color-routing.png'})
  await localSlider('Waterfall').press('Home')
  assert.equal(await setting('sendJuliaSheet'),0)
  assert.equal(await setting('sendBloomSheet'),100)
  await localSlider('Sky').press('End')
  await localSlider('Waterfall').press('End')
  assert.equal(await setting('sendJuliaSky'),100)
  assert.equal(await desk.evaluate(el=>el.reveal('revealHaze')),false)
  await mount('reveal')
  await sends.getByRole('slider', {name:'Second scene diffusion', exact:true}).press('End')
  assert.equal(await setting('revealHaze'),12)
  await localSlider('Second scene diffusion').press('Home')
  assert.equal(await setting('revealHaze'),0)
  assert.equal(await setting('sendBloomPool'),0)
  await sends.evaluate(el=>el.remove())
  {
    await section('Tone')
    const curve = desk.locator('print-curve')
    assert.equal(await setting('toneMix'), 0)
    await apply('Tone curve','Silver print')
    await flip('Bypass shared grade')
    assert.equal(await desk.getByRole('switch',{name:'Bypass shared grade'}).getAttribute('aria-checked'),'true')
    await flip('Bypass shared grade')
    assert.equal(await setting('toneGrey'), 23)
    assert.equal(await setting('toneMix'), 100)
    await view('tone')
    await button('Reset tone').click()
    const anchor = curve.getByRole('slider', { name: 'Curve point · Middle gray' })
    await anchor.press('ArrowUp')
    assert.equal(await setting('toneGrey'), 25.1)
    assert.equal(await setting('toneMix'), 100)
    const wedgeHandle = await anchor.boundingBox()
    const chart = await curve.locator('.plot').boundingBox()
    await page.mouse.move(wedgeHandle.x + wedgeHandle.width / 2, wedgeHandle.y + wedgeHandle.height / 2)
    await page.mouse.down()
    await page.mouse.move(wedgeHandle.x + 20, chart.y + chart.height * 0.65, { steps: 10 })
    await page.mouse.up()
    assert.ok(Math.abs((await setting('toneGrey')) - 35) < 1)
    const shadow = curve.getByRole('slider', { name: 'Curve point · Shadow bend' })
    await shadow.press('Home')
    assert.equal(await setting('toneToe'), 1.1)
    await shadow.press('End')
    assert.equal(await setting('toneToe'), 5)
    const before = await setting('sendBloomPool')
    await apply('Tone curve','Sun through mist')
    assert.equal(await setting('toneToe'), 2.64)
    assert.equal(await setting('sendBloomPool'), before)
  }
  for (const width of [1440, 756, 550, 390, 320]) {
    await page.setViewportSize({ width, height: width > 800 ? 900 : 730 })
    if (width === 320 || width === 390) {
      const subtitle = await win.evaluate(el => el.shadowRoot.querySelector('header small').getBoundingClientRect().width)
      assert.equal(subtitle > 0, width === 390, 'leave space for the wordmark on the smallest phone')
    }
    for (const tab of ['Color EQ', 'Palette', 'Tone', 'Materials', 'Tints']) {
      await section(tab)
      await win.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
      )
      if (width === 390 || width === 320) await view(tab + '-' + width)
      await checkWidth(tab, width)
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const theme of ['Windows 3.11', 'Amiga Workbench']) {
    await win.evaluate((win, theme) => {
      window.model.updateWindowStyle(win.style, { ...window.model.defaults, theme })
    }, theme)
    await section('Color EQ')
    await view(theme)
    await checkWidth(theme, 1440)
  }
  await checkColorUpdates(desk)
  await checkColorOwnership(page, desk)
  await checkMaterialPreparation(page)
  await win.evaluate((el) => el.remove())
  await page.setViewportSize({ width: 1200, height: 800 })
  console.log('Color console, scopes, EQ, palettes, tints, zone sends, previews and compact layouts passed')
}

async function checkColorOwnership(page, desk) {
  const load = (section, saved, live = {}) => desk.evaluate(async (editor, { section, saved, live }) => {
    editor.editVisit = {}
    editor.page = section
    editor.base = { ...window.model.defaults, ...saved }
    editor.settings = { ...editor.base, ...live }
    await editor.updateComplete
    await new Promise(requestAnimationFrame)
  }, { section, saved, live })
  const reload = () => desk.evaluate(async editor => {
    editor.editVisit = {}
    editor.base = { ...editor.base }
    editor.settings = { ...editor.settings }
    await editor.updateComplete
    await new Promise(requestAnimationFrame)
  })
  const press = async control => {
    await control.scrollIntoViewIfNeeded()
    const rect = await control.boundingBox()
    const x = Math.round(rect.x + rect.width / 2), y = Math.round(rect.y + rect.height / 2)
    await page.mouse.move(x, y)
    await page.mouse.down()
    return { x, y }
  }
  await desk.evaluate(editor => {
    editor.sceneKey = 'A:1'
    editor.band = 5
    editor.neutral = false
    editor.axis = 'Saturation'
    editor.stop = 3
    editor.heldChannels = new Set()
    editor.addEventListener('hold-setting', ({ detail: { key, hold } }) => {
      if (hold.value === undefined) editor.heldChannels.delete(key)
      else editor.heldChannels.add(key)
    })
  })
  const held = () => desk.evaluate(editor => [...editor.heldChannels].sort())
  const values = (...keys) => desk.evaluate((editor, keys) => keys.map(key => editor.base[key]), keys)
  const undo = desk.getByRole('button', { name: 'Undo', exact: true })
  const routes = { eq5Center: 3, eq5Saturation: 5, palette3Position: 9, toneMix: 2, toneGrey: 3 }

  // A pointer may take two axes at different times. A horizontal drag must
  // leave the other axis alone, even when its saved value is between steps.
  // The first axis moves Mist through Octopus. The second moves a macro
  // pivot. Both belong to one stroke, including the original assignments.
  const octopus = { source: 'eq5Center', targets: [{ key: 'mist', low: 0, high: 180, home: 30, at: 25, curve: 1 }] }
  const macroMap = Array.from({ length: 8 }, (_, i) => ({
    label: 'Color ' + i, targets: i ? [] : [{ key: 'eq5Saturation', low: -80, high: 80, home: -12.34, at: 50, curve: 1 }],
  }))
  await load('Color EQ', { routes, eq5Center: 130, eq5Saturation: -12.34, mist: 53, octopus, macroMap, macro1: 50 },
    { eq5Center: 200, eq5Saturation: 34, mist: 82 })
  const node = desk.locator('color-plot .node[data-band="5"]')
  const band = await press(node)
  await page.mouse.move(band.x + 16, band.y)
  assert.deepEqual(await held(), ['eq5Center'])
  const [center, saturation] = await values('eq5Center', 'eq5Saturation')
  assert.ok(center > 130 && center < 160)
  assert.equal(saturation, -12.34)
  await page.mouse.move(band.x + 16, band.y - 7)
  assert.deepEqual(await held(), ['eq5Center', 'eq5Saturation'])
  await page.mouse.up()
  assert.deepEqual(await held(), [])
  const [mist, arms, bank] = await values('mist', 'octopus', 'macroMap')
  assert.ok(mist > 53)
  assert.equal(arms.targets[0].home, 53)
  assert.notEqual(bank[0].targets[0].home, -12.34)
  await desk.evaluate(editor => { editor.base = { ...editor.base, wind: 2 } })
  await undo.click()
  assert.deepEqual(await values('eq5Center', 'eq5Saturation', 'mist', 'octopus', 'macroMap', 'wind'),
    [130, -12.34, 53, octopus, macroMap, 2])
  assert.ok(await page.evaluate(() => window.changes.includes('mist')), 'restore the linked value explicitly')

  // The two axes can themselves be linked. A vertical movement can move
  // the formerly hand-edited center again within the same stroke.
  const pair = { source: 'eq5Saturation', targets: [{ key: 'eq5Center', low: 30, high: 300, home: 130, at: 50, curve: 1 }] }
  await load('Color EQ', { eq5Center: 130, eq5Saturation: 0, octopus: pair })
  const point = await press(node)
  await page.mouse.move(point.x + 16, point.y)
  const [first] = await values('eq5Center')
  await page.mouse.move(point.x + 16, point.y - 7)
  await page.mouse.up()
  const [followed] = await values('eq5Center')
  assert.ok(followed > first && first > 130)
  assert.ok(await undo.isEnabled())
  await undo.click()
  assert.deepEqual(await values('eq5Center', 'eq5Saturation', 'octopus'), [130, 0, pair])

  // A flat upper range lets the input move without changing the color
  // or the assignments. A new pivot alone also makes the old Undo stale.
  for (const change of ['input', 'pivot']) {
    const target = { key: 'eq5Center', low: 70, high: 131, home: 130, at: 50, curve: 1 }
    await load('Color EQ', { eq5Center: 130, octopusInput: 50, octopus: { source: 'octopusInput', targets: [target] } })
    await node.press('ArrowRight')
    assert.deepEqual(await values('eq5Center'), [131])
    assert.ok(await undo.isEnabled())
    await desk.evaluate((editor, change) => {
      const { source, targets } = editor.base.octopus
      const patch = change === 'input' ? { octopusInput: 75 } : { octopus: { source, targets: [{ ...targets[0], at: 45 }] } }
      editor.base = editor.settings = window.model.applyPatch(editor.base, patch)
    }, change)
    assert.deepEqual(await values('eq5Center'), [131])
    assert.ok(await undo.isDisabled(), `a later Octopus ${change} change retires Color Undo`)
  }

  await load('Palette', { routes, palette3Position: 20, paletteAmount: 70 }, { palette3Position: 65 })
  const stop = desk.locator('[data-stop="3"]')
  const handle = await press(stop)
  await page.mouse.move(handle.x + 10, handle.y)
  const [position] = await values('palette3Position')
  assert.ok(position > 20 && position < 25)
  assert.deepEqual(await held(), ['palette3Position'])
  await stop.dispatchEvent('lostpointercapture', { pointerId: 999 })
  assert.deepEqual(await held(), ['palette3Position'])
  assert.ok(await undo.isEnabled())
  await reload()
  assert.deepEqual(await held(), [])
  assert.ok(await undo.isDisabled())
  await page.mouse.move(handle.x + 30, handle.y)
  await page.mouse.up()
  assert.deepEqual(await values('palette3Position', 'routes'), [position, routes])

  await load('Tone', { routes, toneMix: 0, toneGrey: 25 }, { toneGrey: 40 })
  const knot = desk.getByRole('slider', { name: 'Curve point · Middle gray' })
  await knot.focus()
  await page.keyboard.down('ArrowUp')
  assert.deepEqual(await values('toneGrey', 'toneMix'), [25.1, 0])
  assert.deepEqual(await held(), ['toneGrey'])
  await reload()
  await page.keyboard.down('ArrowUp')
  await page.keyboard.up('ArrowUp')
  assert.deepEqual(await values('toneGrey', 'toneMix', 'routes'), [25.1, 0, routes])
  assert.deepEqual(await held(), [])
  assert.ok(await undo.isDisabled())

  // Changing stop reuses the same plane. Neither a native tail event nor
  // a repeated key from its old binding may paint the newly selected stop.
  await load('Palette', { paletteAmount: 70 })
  const strip = desk.locator('color-plane .hues')
  await press(strip)
  assert.deepEqual(await held(), ['palette3Hue', 'palette3Lightness', 'palette3Saturation'])
  const before = await values('palette2Hue', 'palette2Lightness', 'palette2Saturation')
  await desk.evaluate(async editor => {
    editor.stop = 2
    await editor.updateComplete
    await new Promise(requestAnimationFrame)
  })
  assert.deepEqual(await held(), [])
  await strip.evaluate(input => {
    input.value = '129'
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.mouse.up()
  assert.deepEqual(await values('palette2Hue', 'palette2Lightness', 'palette2Saturation'), before)

  const meter = desk.locator('color-measurements')
  await meter.scrollIntoViewIfNeeded()
  await meter.getByRole('button', { name: 'Hold image readings' }).click()
  await desk.evaluate(editor => { editor.reader = undefined })
  await reload()
  assert.equal(await meter.getByRole('button').getAttribute('aria-pressed'), 'false')
  assert.ok(await meter.evaluate(element => !element.reading && !element.feed.reading))
}

// Exercise the actual Copy PNG path without touching a desktop clipboard.
// Reduce both frames to the same 64 × 40 pixel grid for comparison.
async function copyWithoutClipboard(app) {
  return app.evaluate(async ({ lab }) => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    let png
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        write: async ([item]) => {
          png = await item.getType('image/png')
        },
      },
    })
    try {
      const status = await lab.snapshot(true)
      if (!png) throw Error(status)
      const bitmap = await createImageBitmap(png)
      const ctx = new OffscreenCanvas(64, 40).getContext('2d')
      ctx.drawImage(bitmap, 0, 0, 64, 40)
      bitmap.close()
      return Array.from(ctx.getImageData(0, 0, 64, 40).data)
    } finally {
      if (original) Object.defineProperty(navigator, 'clipboard', original)
      else delete navigator.clipboard
    }
  })
}

// Inspect the renderer's actual pre-film RGBA16F target in the paused
// compact browser fixture. Only the test takes this full-surface copy.
export async function imageSample(app) {
  return app.evaluate(async ({ lab }) => {
    const texture = lab.renderer.images.color
    const {width,height} = texture
    const bytesPerRow = Math.ceil(width * 8 / 256) * 256
    const memory = lab.device.createBuffer({size: height * bytesPerRow,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ})
    const encoder = lab.device.createCommandEncoder()
    encoder.copyTextureToBuffer({ texture }, {buffer:memory,bytesPerRow}, [width,height])
    lab.device.queue.submit([encoder.finish()])
    await memory.mapAsync(GPUMapMode.READ)
    const values = new Float16Array(memory.getMappedRange())
    const rgb = []
    for(let row=0;row<height;row++) for(let col=0;col<width;col++){
      const i=row*bytesPerRow/2+4*col
      rgb.push(values[i],values[i+1],values[i+2])
    }
    memory.unmap()
    memory.destroy()
    return rgb
  })
}

async function checkLiveMaterial(page, app, desk, settle) {
  assert.equal(await app.evaluate(root=>root.lab.sim.paused),true)
  const preview=desk.getByRole('button',{name:'Locate'})
  await preview.focus()
  await page.keyboard.down('Space')
  await settle()
  const mask=await imageSample(app)
  await page.keyboard.up('Space')
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.gradePreview)
  await settle()
  const start=await imageSample(app)
  const scene = () => app.evaluate(({lab}) => [lab.sim.time, lab.sim.signalTime, lab.camera.target.toArray(), lab.camera.radius])
  const before = await scene()
  const brightness=desk.locator('material-edit').getByRole('slider',{name:'Brightness'})
  await brightness.press('Home')
  await settle()
  const dark=await imageSample(app)
  let bright=0, dim=0, count=0, same=0
  for (let i=0;i<start.length;i+=3) {
    if (mask[i]>1.2 && mask[i+1]>.55 && mask[i+2]<.22) {
      bright+=start[i+1]
      dim+=dark[i+1]
      count++
    }
    if (start[i]===dark[i] && start[i+1]===dark[i+1] && start[i+2]===dark[i+2]) same++
  }
  console.log('Waterfall at −3 EV', {count,greenBefore:bright/count,greenAfter:dim/count,unchanged:same,pixels:start.length/3})
  assert.ok(count>10 && dim<bright*.65 && same>100)
  await page.mouse.move(960,460)
  await desk.locator('material-edit').getByRole('button',{name:'Reset Waterfall adjustments'}).click()
  await settle()
  const reset=await imageSample(app)
  assert.deepEqual(await scene(),before)
  const mean=other=>other.reduce((sum,v,i)=>sum+Math.abs(v-start[i]),0)/start.length
  console.log('Mean absolute RGB difference after material edit and reset',mean(dark),mean(reset))
  assert.ok(mean(reset)<mean(dark)*.02,'Material reset changed the paused frame')
  await desk.getByRole('radio',{name:'Ember swatch'}).click()
  await settle()
  const wax = await imageSample(app)
  let red = 0, unchanged = 0
  for (let i = 0; i < start.length; i += 3) {
    if (mask[i] > 1.2 && mask[i+1] > .55 && mask[i+2] < .22 && wax[i] > wax[i+1] * 1.25) red++
    if (start[i] === wax[i] && start[i+1] === wax[i+1] && start[i+2] === wax[i+2]) unchanged++
  }
  console.log('Ember swatch · Waterfall only', {red, count, unchanged, pixels:start.length / 3})
  assert.ok(red > count * .45 && unchanged > 100)
  await page.mouse.move(940,480)
  await app.locator('studio-window#color').screenshot({path:'.cache/kolors-live-crayon.png'})
  await desk.getByRole('button',{name:'Undo', exact:true}).click()
  await settle()
  assert.ok(mean(await imageSample(app)) < mean(wax) * .02)
  assert.deepEqual(await scene(), before)
}

/** Two editors on one scene, with the toolbar's real probe dispatch and
 * deterministic samples. Only the requester should receive a local Undo. */
export async function checkColorRequesters(app, page) {
  await app.evaluate(async shell => {
    if (shell.probing) throw Error('Probe already active')
    const pair = document.createElement('div')
    pair.id = 'color-requesters'
    pair.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));position:fixed;inset:0;overflow:auto;z-index:99999'
    pair.previous = [shell.lastColor, shell.lastRamp]
    pair.scene = { ...shell.lab.settings, routes: {}, zoneSheetCrayon: 21, zonePlantsCrayon: 31 }
    pair.edits = []
    for (const id of ['left', 'right']) {
      const editor = document.createElement('color-console')
      Object.assign(editor, { id, base: pair.scene, settings: pair.scene, editVisit: shell.sceneOwner, pins: [] })
      editor.addEventListener('pick-color', shell.beginColorPick)
      editor.addEventListener('tune', ({ detail }) => {
        pair.edits.push([id, Object.keys(detail).sort()])
        pair.scene = { ...pair.scene, ...detail }
        for (const face of pair.children) face.settings = face.base = pair.scene
      })
      pair.append(editor)
    }
    document.body.append(pair)
    await Promise.all([...pair.children].map(el => el.updateComplete))
  })
  const pair = page.locator('#color-requesters')
  const left = pair.locator('#left'), right = pair.locator('#right')
  const undo = desk => desk.getByRole('button', { name: 'Undo', exact: true })
  const snapshot = () => pair.evaluate(el => Object.fromEntries(Object.entries(el.scene)
    .filter(([key]) => /^zone(Sheet|Plants)Crayon/.test(key))))
  const edits = () => pair.evaluate(el => el.edits.splice(0))
  const deliver = hex => app.evaluate((el, hex) => el.sendColorSample({ hex, target: 'zone' }), hex)
  const request = async (desk, zone) => {
    await desk.getByRole('combobox', { name: 'Material', exact: true }).selectOption(zone)
    const name = 'Sample scene for ' + (zone === 'Sheet' ? 'Waterfall' : 'Vegetation')
    await desk.getByRole('button', { name, exact: true }).click()
    assert.equal(await app.evaluate(el => el.pickSource?.editor.id), await desk.getAttribute('id'))
  }
  try {
    for (const desk of [left, right]) await desk.getByRole('tab', { name: 'Materials', exact: true }).click()
    const original = await snapshot()
    for (const [desk, other, zone, hex] of [[left, right, 'Plants', '#c718ce'], [right, left, 'Sheet', '#1af388']]) {
      await request(desk, zone)
      await deliver(hex)
      const keys = ['Hue', 'Lightness', 'Saturation'].map(k => 'zone' + zone + 'Crayon' + k)
      assert.deepEqual(await edits(), [[await desk.getAttribute('id'), keys]])
      assert.notDeepEqual(await snapshot(), original)
      assert.ok(await undo(desk).isEnabled())
      assert.ok(await undo(other).isDisabled())
      await undo(desk).click()
      assert.deepEqual(await snapshot(), original)
      assert.equal((await edits()).length, 1)
    }
    await request(left, 'Sheet')
    await left.evaluate(el => el.remove())
    await deliver('#eb640a')
    assert.deepEqual(await edits(), [])
    assert.deepEqual(await snapshot(), original)
    assert.ok(await undo(right).isDisabled())
    assert.equal(await app.evaluate(el => !!el.probing || !!el.pickSource), false)
  } finally {
    await app.evaluate(shell => {
      if (shell.probing) shell.toggleProbe()
      const pair = document.getElementById('color-requesters')
      shell.lastColor = pair.previous[0]
      shell.lastRamp = pair.previous[1]
      pair.remove()
      shell.requestUpdate()
    })
  }
}

/** Real scene, real generated search paths and live pre-film WebGPU meter. */
export async function checkColorWindow(page) {
  const app = page.locator('cascade-lab')
  const panel = app.locator('settings-explorer')
  const launch = app.locator('.utilities instrument-menu .trigger')
  const win = app.locator('studio-window#color')
  const desk = win.locator('color-console')
  const meter = desk.locator('color-scope')
  const button = (name) => win.getByRole('button', { name, exact: true })
  const pick = desk.locator('color-source button')
  const pageButton = (name) => desk.getByRole('tab', { name, exact: true })
  const values = (...keys) => app.evaluate((root, keys) => keys.map((k) => root.lab.settings[k]), keys)
  const settle = async () => {
    await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.dirty)
    await app.evaluate(async (root) => {
      await root.lab.device.queue.onSubmittedWorkDone()
    })
  }
  console.log('Opening Color and reading the live WebGPU scope')
  // A software adapter can spend tens of seconds compiling the first
  // optional probe and grade shaders. Later samples use the normal cache.
  await launch.click()
  await app.locator('.utilities [data-app=color]').click()
  await desk.locator('color-plot').waitFor()
  assert.equal(await pageButton('Color EQ').getAttribute('aria-selected'), 'true')
  await pageButton('Materials').click()
  await desk.getByRole('combobox',{name:'Material',exact:true}).waitFor()
  await desk.locator('material-monitor canvas').waitFor()
  await page.mouse.move(1000, 480)
  await win.screenshot({path: '.cache/materials-live.png'})
  await checkLiveMaterial(page, app, desk, settle)
  await pageButton('Color EQ').click()
  await meter.getByRole('img', { name: /Scene hue distribution/ }).waitFor()
  assert.equal(await launch.getAttribute('aria-expanded'), 'false')
  const before = await meter.evaluate((el) => el.reading.hues.join())
  assert.equal(await meter.evaluate((el) => el.reading.samples), 192 * 112)
  await desk.getByLabel('Color EQ preset').selectOption({ label: 'Copper & teal' })
  await desk.getByLabel('Color band',{exact:true}).selectOption('5')
  assert.deepEqual(await values('eq5Center', 'eq5Shift', 'eq5Vibrance'), [213, -21, 48])
  await page.waitForFunction((previous) => {
    const win = document.querySelector('cascade-lab').shadowRoot.querySelector('#color')
    const plot = win.querySelector('color-console').shadowRoot.querySelector('color-plot')
    const reading = plot.shadowRoot.querySelector('color-scope').reading
    return reading && reading.hues.join() !== previous
  }, before)
  await page.mouse.move(1170, 874)
  await page.screenshot({ path: '.cache/color-open.png' })
  await win.screenshot({ path: '.cache/color-window.png' })
  console.log('Color EQ rendered. Checking Original and Pick')
  const compare = button('Hold to compare grade')
  const geometry = () => win.evaluate(el => {
    const { x, y, width, height } = el.getBoundingClientRect()
    return {x,y,width,height,opacity:getComputedStyle(el).opacity}
  })
  const bounds = await geometry()
  await compare.hover()
  await page.mouse.down()
  assert.equal(await app.evaluate((root) => root.lab.gradePreview?.kind), 'original')
  await settle()
  assert.deepEqual(await geometry(), bounds)
  assert.equal(bounds.opacity,'1')
  await page.screenshot({path:'.cache/compare-held.png'})
  await page.mouse.move(1140, 730)
  await page.mouse.up()
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.gradePreview)
  await pick.click()
  await app.locator('scene-probe[sampling]').waitFor({ state: 'attached' })
  assert.ok(await win.isHidden())
  await page.mouse.move(531,435)
  await app.locator('scene-probe .moving').waitFor()
  await page.mouse.click(531,435)
  await app.locator('scene-probe').waitFor({ state: 'detached' })
  await win.waitFor()
  assert.match(await desk.evaluate((el) => el.sample), /^#[\da-f]{6}$/i)
  console.log('Scene sample reached the EQ')
  await pageButton('Palette').click()
  await pick.click()
  await app.locator('scene-probe[sampling]').waitFor({ state: 'attached' })
  await page.keyboard.press('Escape')
  await win.waitFor()
  await desk.getByLabel('Palette preset').first().selectOption('Rose ice')
  await settle()
  await page.mouse.move(950,400)
  await win.screenshot({path:'.cache/palette-live.png'})
  const paletteFrame = await imageSample(app)
  await desk.getByLabel('Stop 3 HEX').fill('#03ff87')
  assert.equal(await desk.getByLabel('Stop 3 color picker').inputValue(), '#03ff87')
  await settle()
  const picked = await imageSample(app)
  const changed = (from, to) => from.reduce((n, v, i) => n + +(v !== to[i]), 0)
  assert.ok(changed(paletteFrame, picked) > 100)
  // Tonal tints are applied in post.wgsl after the RGBA16F scene meter.
  // Read actual display-referred capture pixels on both sides of the change.
  const beforeTint = await copyWithoutClipboard(app)
  await pageButton('Tints').click()
  await desk.getByRole('combobox', { name: 'Tint destination' }).selectOption('Shadows')
  const [previousTint] = await values('tintShadowsAmount')
  await desk.getByLabel('Shadows HEX', { exact: true }).fill('#ff151d')
  assert.deepEqual(await values('tintShadowsAmount'), [previousTint || 20],
    'A new color must retain an existing strength')
  await button('Reset Shadows color').click()
  assert.deepEqual(await values('tintShadowsAmount'), [0])
  await desk.getByLabel('Shadows HEX', { exact: true }).fill('#ff151d')
  assert.deepEqual(await values('tintShadowsAmount'), [20],
    'A silent tint must show the new color immediately')
  await settle()
  const tint = await copyWithoutClipboard(app)
  const tintChange = changed(beforeTint, tint)
  console.log('Pre-film samples changed by palette and output samples changed by shadow tint', changed(paletteFrame, picked), tintChange)
  assert.ok(tintChange > 100)
  await page.mouse.move(950,400)
  await win.screenshot({path:'.cache/tints-live.png'})
  await button('Reset Shadows color').click()
  assert.deepEqual(await values('paletteAmount'), [70])
  await pageButton('Materials').click()
  const material=desk.getByRole('combobox',{name:'Material',exact:true})
  await material.selectOption('Sky')
  await desk.getByRole('radio',{name:'Guava swatch'}).click()
  await material.selectOption('Sheet')
  assert.deepEqual(await values('zoneSkyCrayon', 'zoneSheetCrayon'), [80, 0])
  await button('Locate').focus()
  await page.keyboard.down('Space')
  assert.deepEqual(await app.evaluate((root) => root.lab.gradePreview), { kind: 'zone', zone: 'Sheet' })
  await settle()
  console.log('Zone inspection rendered. Checking clean copy and paused restoration')
  const inspectedCopy = await copyWithoutClipboard(app)
  await settle()
  assert.equal(await app.evaluate((root) => root.lab.gradePreview?.kind), 'zone')
  assert.equal(await app.evaluate((root) => root.lab.renderer.readColorScope()), undefined)
  await button('Fold K0LORS').click()
  await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.gradePreview)
  // The fold has already stopped the preview. End this press before the next one.
  await page.keyboard.up('Space')
  await settle()
  const plain = await copyWithoutClipboard(app)
  assert.ok(plain.length > 1000 && new Set(plain).size > 25)
  const error = plain.reduce((sum, x, i) => sum + Math.abs(x - inspectedCopy[i]), 0)
  assert.ok(error / plain.length < 1, 'The clean copy included the zone inspection')
  console.log('Clean copy and paused mask restoration passed. Checking search')
  const search = panel.getByLabel('Search settings')
  // Explorer may be closed. The button in the toolbar opens it.
  const explorer = app.locator('.utilities studio-launch[kind=explorer] button')
  if (!(await search.isVisible())) await explorer.click()
  await search.fill('band 6 hue shift')
  await panel
    .getByRole('button', { name: /Apps › K0LORS › Color EQ › Band 6/ })
    .first()
    .click()
  const slider = desk.getByRole('slider', { name: 'Hue shift', exact: true })
  assert.ok(await slider.evaluate((el) => el.matches(':focus')))
  await slider.press('ArrowUp')
  assert.deepEqual(await values('eq6Shift'), [0.1])
  await button('LFO A · Hue shift').click()
  assert.equal((await values('routes'))[0].eq6Shift & 1, 1)
  await button('LFO A · Hue shift').click()
  await button('Disconnect').click()
  assert.equal((await values('routes'))[0].eq6Shift, undefined)
  const matrix = app.locator('studio-window#sensor')
  const socket = button('Sidechain · Hue shift')
  const sc = await openSidechain(socket, 'eq6Shift')
  assert.equal(await matrix.isVisible(), false)
  assert.equal((await values('routes'))[0].eq6Shift, undefined)
  await sc.getByRole('button', { name: 'Scene', exact: true }).click()
  assert.equal((await values('routes'))[0].eq6Shift, undefined)
  await sc.locator('button[data-lane="8"]').click()
  await sc.locator('route-amount').waitFor()
  assert.equal((await values('routes'))[0].eq6Shift & 16, 16)
  await sc.locator('route-amount').getByRole('slider').press('Escape')
  await sc.waitFor({ state: 'hidden' })
  const activeSC = await openSidechain(socket, 'eq6Shift')
  assert.equal((await values('routes'))[0].eq6Shift & 16, 16)
  await activeSC.getByRole('button', { name: 'Disconnect', exact: true }).click()
  assert.equal((await values('routes'))[0].eq6Shift, undefined)
  assert.equal(await matrix.isVisible(), false)
  console.log('Color search and signal routing passed')
  await search.fill('')
  await explorer.click()
  await panel.waitFor({ state: 'hidden' })
  await pageButton('Palette').click()
  await meter.getByRole('img', { name: /Scene luminance/ }).waitFor()
  await win.screenshot({ path: '.cache/color-palette.png' })
  await pageButton('Materials').click()
  await win.screenshot({ path: '.cache/color-zones.png' })
  await page.setViewportSize({ width: 390, height: 740 })
  await page.waitForFunction(() => {
    const r = document.querySelector('cascade-lab').shadowRoot.querySelector('#color').getBoundingClientRect()
    return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
  })
  await page.mouse.move(388, 735)
  await win.screenshot({ path: '.cache/color-compact.png' })
  const compact = await geometry()
  await button('Locate').focus()
  await page.keyboard.down('Space')
  await settle()
  assert.deepEqual(await geometry(),compact)
  assert.ok(await app.evaluate((root) => !!root.lab.gradePreview))
  await page.keyboard.up('Space')
  await page.waitForFunction(()=>!document.querySelector('cascade-lab').lab.gradePreview)
  await material.selectOption('Sky')
  await button('Reset Sky adjustments').click()
  assert.deepEqual(await values('zoneSkyCrayon', 'eq5Shift', 'paletteAmount'), [0, -21, 70])
  await button('Close K0LORS').click()
  await win.waitFor({ state: 'detached' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press('g')
  await win.waitFor()
  await page.keyboard.press('Escape')
  await win.waitFor({ state: 'detached' })
  assert.ok(await launch.evaluate((el) => el.matches(':focus')))
  console.log(
    'Live Color EQ, palette, scene eyedropper, material preview, jump from search and compact controls passed',
  )
}
