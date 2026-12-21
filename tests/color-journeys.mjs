import assert from 'node:assert/strict'

const target = (root, name) => root.getByLabel(name, { exact: true })
const tab = (root, name) => root.getByRole('tab', {name, exact: true}).click()
const set = async (input, value) => {
  await input.fill(String(value))
  await input.press('Enter')
}
const nextFrame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())))
const get = (desk, key) => desk.evaluate((el,k) => el.settings[k], key)

async function steady(page, desk) {
  const result = await desk.evaluate(async el => {
    const measured = {}
    async function measure(name, section, selectors, sequence) {
      el.page = section
      const data = []
      let previous
      for (const patch of sequence) {
        el.base = el.settings = {...el.settings, ...patch}
        await el.updateComplete
        await new Promise(requestAnimationFrame)
        const root = el.shadowRoot
        const area = root.querySelector('palette-editor, color-zones, print-curve')
        const group = area?.shadowRoot ?? root
        const owner = group.querySelector('material-edit')?.shadowRoot
        const nodes = selectors.map(selector =>
          owner?.querySelector(selector) ?? group.querySelector(selector) ?? root.querySelector(selector))
        if (previous && nodes.some((node,i) => node!==previous[i])) throw Error(name + ' detached a control')
        previous = nodes
        data.push(nodes.flatMap(node => {
          const rect = node.getBoundingClientRect()
          return [rect.x,rect.y,rect.width,rect.height]
        }))
      }
      measured[name] = Math.max(...data.flatMap(row=>row.map((v,i)=>Math.abs(v-data[0][i]))))
    }
    const endpoints = key => [0,0.1,55,100,0].map(value=>({[key]:value}))
    const controls = ['color-swatches','.dials','color-plane','.pick','footer']
    await measure('Material first edit','Materials',controls,[{}, {zoneSheetBrightness:.1},{zoneSheetBrightness:0}])
    await measure('Color strength','Materials',controls,[
      {paletteAmount:60,eq1Shift:34},...endpoints('zoneSheetCrayon'),{zoneSheetCrayon:0},
    ])
    await measure('Color mix','Materials',controls,[...endpoints('gradeMix'),{gradeMix:100}])
    await measure('Palette mix','Palette',['.spectrum','color-plane','color-swatches','footer'],endpoints('paletteAmount'))
    await measure('Tone mix','Tone',['.chart','.fields','footer'],endpoints('toneMix'))
    await measure('EQ mix','Color EQ',['color-plot','.band-strip','.shaping','footer'],[
      ...endpoints('eqMix'),{eqMix:100,eq5Amount:0},{eq5Amount:100},{gradeBypass:true},{gradeBypass:false},
    ])
    el.base = el.settings = {...window.model.defaults}
    el.page = 'Materials'
    return measured
  })
  assert.equal(Math.max(...Object.values(result)),0,JSON.stringify(result))
  console.log('Largest movement in CSS pixels at',page.viewportSize().width,result)
}

async function presets(page, desk) {
  const standard = await page.evaluate(async () => {
    const picker=document.createElement('preset-picker')
    picker.subject = 'Test'
    picker.settings = { flow:1 }
    picker.recipes = { More:{flow:7} }
    document.body.append(picker)
    try {
      const edits=[]
      picker.addEventListener('tune',e=>edits.push(e.detail))
      await picker.updateComplete
      const select=picker.shadowRoot.querySelector('select')
      select.value='More'
      select.dispatchEvent(new Event('change'))
      await picker.updateComplete
      const count=edits.length
      picker.shadowRoot.querySelector('button').click()
      return { count, edits }
    } finally { picker.remove() }
  })
  assert.deepEqual(standard,{count:0,edits:[{flow:7}]})
  await desk.evaluate(el=>{
    window.colorCalls = 0
    el.addEventListener('tune',()=>window.colorCalls++)
  })
  for(const [section,name,value] of [
    ['Color EQ','Color EQ','Autumn'],
    ['Tone','Tone curve','Silver print'],['Palette','Palette','Blue hour'],
  ]) {
    await tab(desk,section)
    const choice=target(desk,name+' preset')
    const before=await page.evaluate(()=>window.colorCalls)
    await choice.selectOption(value)
    assert.equal(await choice.inputValue(),value)
    assert.match(await choice.getAttribute('aria-description'),/immediately/)
    assert.equal(await desk.locator('preset-picker button').count(),0)
    await choice.dispatchEvent('change')
    assert.equal(await page.evaluate(()=>window.colorCalls),before+1)
  }
}

async function inputs(page, desk) {
  const color=target(desk,'Stop 3 HEX')
  const native=target(desk,'Stop 3 color picker')
  const ramp=desk.locator('palette-editor .strip')
  const saved=await ramp.getAttribute('style')
  await color.fill('00ccff')
  assert.equal(await native.inputValue(),'#00ccff')
  assert.notEqual(await ramp.getAttribute('style'),saved)
  assert.equal(await target(desk,'Palette preset').inputValue(),'')
  await color.fill('#79')
  await color.press('Escape')
  assert.equal(await color.inputValue(),'#00ccff')
  await set(color,'#421')
  assert.equal(await native.inputValue(),'#442211')
  await set(color,'bad hex')
  assert.equal(await native.inputValue(),'#442211')
  await native.fill('#121309')
  assert.equal(await color.inputValue(),'#121309')
  const light=target(desk,'Stop 3 OKLCH lightness')
  const chroma=target(desk,'Stop 3 OKLCH chroma')
  const hue=target(desk,'Stop 3 OKLCH hue')
  await set(light,60)
  await set(chroma,.1)
  await set(hue,30)
  const actual=await native.inputValue()
  const reference = await page.evaluate(()=> {
    const ctx = new OffscreenCanvas(1,1).getContext('2d')
    ctx.fillStyle = 'oklch(60% 0.1 30)'
    ctx.fillRect(0,0,1,1)
    return '#' + Array.from(ctx.getImageData(0,0,1,1).data.slice(0,3)).map(x=>x.toString(16).padStart(2,'0')).join('')
  })
  assert.equal(actual,reference)
  await set(chroma,.4)
  assert.ok(Number(await chroma.inputValue()) < .4)
  assert.match(await desk.locator('color-plane [role=status]').innerText(), /limited/)
  assert.equal(Number(await light.inputValue()),60)
  assert.equal(Number(await hue.inputValue()),30)
  await set(light,'101')
  assert.equal(Number(await light.inputValue()),60)
  const field=desk.locator('color-plane .field')
  await field.press('Home')
  assert.equal(Number(await chroma.inputValue()),0)
  await set(hue,215)
  await field.press('End')
  assert.equal(Number(await hue.inputValue()),215)
  assert.ok(Number(await chroma.inputValue())>.05)
  await field.press('Shift+ArrowDown')
  assert.equal(Number(await light.inputValue()),59.9)
  const prior=await native.inputValue()
  const strip=target(desk,'Stop 3 hue strip')
  await strip.press('Home')
  assert.notEqual(await native.inputValue(),prior)
  assert.equal(await get(desk,'palette3Position'),50)

  await tab(desk,'Tints')
  assert.equal(await desk.locator('.compare,.reset').count(),0)
  await target(desk,'Tint destination').selectOption('Sky')
  await target(desk,'Sky HEX').fill('#ffcc44')
  assert.equal(await get(desk,'tintSkyAmount'),55)
  assert.equal(await get(desk,'tintWaterAmount'),0)
  await target(desk,'Tint destination').selectOption('Shadows')
  await target(desk,'Shadows color picker').fill('#88ff20')
  assert.equal(await get(desk,'tintShadowsAmount'),20)
  await tab(desk,'Color EQ')
  await target(desk,'Color band').selectOption('2')
  await set(target(desk,'Band 2 source HEX'),'#00ff00')
  assert.equal(await get(desk,'eq2Center'),120)
  await target(desk,'Color band').selectOption('0')
  await target(desk,'Neutral hue color picker').fill('#0000ff')
  assert.equal(await get(desk,'neutralHue'),240)
  assert.equal(await get(desk,'neutralTint'),25)
  console.log('OKLCH 60%, 0.1, 30° matched browser',reference)
}

export async function checkColorJourneys(page,desk) {
  assert.equal(await desk.getByRole('tab').first().getAttribute('data-tab'), 'Color EQ')
  assert.equal(await desk.getByRole('tab',{name:'Color EQ',exact:true}).getAttribute('aria-selected'), 'true')
  assert.ok(await desk.locator('color-plot').isVisible())
  const slate=desk.locator('color-measurements')
  await target(slate,'Hold image readings').waitFor()
  await slate.locator('.live').waitFor()
  assert.match(await slate.locator('.slate').innerText(),/181°/)
  assert.match(await slate.locator('.slate').innerText(),/25.0%/)
  assert.match(await slate.locator('.slate').innerText(),/12.5%/)
  await steady(page,desk)
  await page.setViewportSize({width:320,height:730})
  await steady(page,desk)
  await page.setViewportSize({width:1440,height:900})
  await nextFrame(page)
  assert.equal(await desk.locator('material-levels, .faders').count(),0)
  assert.equal(await desk.locator('color-zones .levels flow-slider').count(),0)
  await target(desk,'Material').selectOption('Plants')
  assert.equal(await desk.evaluate(el=>el.zone),'Plants')
  await desk.locator('material-edit').getByRole('slider',{name:'Brightness'}).press('ArrowLeft')
  assert.deepEqual(await page.evaluate(()=>window.changes),['zonePlantsBrightness'])
  assert.equal(await get(desk,'zoneSheetBrightness'),0)
  assert.equal(await get(desk,'paletteAmount'),0)
  assert.equal(await desk.evaluate(el=>el.reveal('zoneSkyPalette')),false)
  assert.equal(await desk.evaluate(el=>el.reveal('zoneSheetBlend')),false)
  assert.equal(await desk.evaluate(el=>el.reveal('gradeFloor')),false)
  assert.equal(await target(desk,'Material').inputValue(),'Plants')
  assert.ok(await desk.evaluate(el=>el.reveal('zoneSheetCrayon')))
  assert.equal(await target(desk,'Material').inputValue(),'Sheet')
  await presets(page,desk)
  await inputs(page,desk)
  await desk.evaluate(async el=>{
    const keys=window.model.gradeKeys
    for(const key of keys)if(!window.model.legacyColorKey(key)&&!await el.reveal(key))throw Error('Lost setting '+key)
    el.sceneKey=1
    el.base=el.settings={...window.model.defaults}
    Object.assign(el, {zone:'Sheet',band:5,neutral:false,tint:'Water',stop:3,page:'Materials'})
  })
}

// Reuse the exact interface bundle in an isolated high-DPI touch profile.
export async function checkColorTouch(browser, bundle) {
  const page = await browser.newPage({
    viewport: { width:390, height:844 }, hasTouch:true, deviceScaleFactor:2, isMobile:true, reducedMotion:'reduce',
  })
  try {
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', e=>errors.push(e.message))
    const origin='https://cascade.test/'
    await page.route(origin, route=>route.fulfill({
      contentType:'text/html',
      body:'<meta name="viewport" content="width=device-width,initial-scale=1"><flow-inspector hidden></flow-inspector>',
    }))
    await page.goto(origin)
    await page.addScriptTag({content:bundle})
    await page.evaluate(() => {
      const { applyPatch, defaults, updateWindowStyle }=window.model
      const win=document.createElement('studio-window')
      const desk=document.createElement('color-console')
      win.id='color'
      win.heading='Color'
      win.subtitle='Touch · 2×'
      const settings = {...defaults,theme:'Windows 3.11',routes:{paletteAmount:1,tintWaterAmount:16}}
      desk.base=desk.settings=settings
      desk.addEventListener('tune', ({detail})=>desk.base=desk.settings=applyPatch(desk.settings,detail))
      updateWindowStyle(win.style,settings)
      win.append(desk)
      document.body.append(win)
      document.body.style.cssText='margin:0;--tint:194 44%;--aqua:#62eed8;--blur:21px;--radius:15px;--opacity:.76;--sheen:.14;--rim:.19;background:#123'
    })
    const desk=page.locator('color-console')
    assert.equal(await desk.getByRole('tab',{name:'Color EQ',exact:true}).getAttribute('aria-selected'),'true')
    const field=desk.locator('color-plane .field')
    const panel=page.locator('studio-window#color')
    const check = async (name, amount) => {
      await desk.getByRole('tab',{name,exact:true}).tap()
      await field.evaluate(el=>el.scrollIntoView({block:'center'}))
      const rect=await field.boundingBox()
      assert.ok(rect.width>=260 && rect.height>=110)
      await field.tap({position:{x:rect.width*.66,y:rect.height*.34}})
      const selected=+(await field.getAttribute('aria-valuenow'))
      assert.ok(Math.abs(selected-66)<=1,'Touch missed chroma '+selected)
      const coord=desk.locator('color-plane input[type=number]').first()
      assert.ok(Math.abs(Number(await coord.inputValue())-66)<=1)
      assert.equal(await get(desk,amount),0,'Picker overwrote a routed mix')
      const before=await desk.locator('color-plane input[type=color]').inputValue()
      await desk.locator('color-plane .hues').tap({position:{x:50,y:10}})
      assert.notEqual(await desk.locator('color-plane input[type=color]').inputValue(),before)
      assert.deepEqual(await get(desk,'routes'),{paletteAmount:1,tintWaterAmount:16})
      await panel.screenshot({path:'.cache/test-color-touch-'+name+'.png'})
    }
    await desk.getByRole('tab', { name: 'Materials', exact: true }).tap()
    await desk.getByRole('radio', {name:'Jade swatch'}).tap()
    assert.equal(await get(desk,'zoneSheetCrayon'),80)
    assert.equal(await target(desk,'Waterfall HEX').inputValue(),'#00c790')
    await desk.getByRole('button',{ name:'Undo', exact:true }).tap()
    assert.equal(await get(desk,'zoneSheetCrayon'),0)
    await check('Palette','paletteAmount')
    await check('Tints','tintWaterAmount')
    assert.deepEqual(errors,[])
    console.log('Color touch, light theme, reduced motion and routed zero mixes passed at 2×')
  } finally {
    await page.close()
  }
}
