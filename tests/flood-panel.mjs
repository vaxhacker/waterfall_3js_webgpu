import assert from 'node:assert/strict'

export async function checkFloodPanel(page) {
  const viewport = page.viewportSize()
  const host = page.locator('#flood-panel')
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle, Simulation } = window.model
    const el = document.createElement('flow-inspector')
    el.id = 'flood-panel'
    el.style.cssText = 'position:fixed;top:0;left:0;width:340px;max-height:97dvh;overflow:auto;z-index:500'
    updateWindowStyle(el.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon' })
    el.settings = { ...defaults, flow: 7.1 }
    el.floodMonitor = new Simulation()
    el.time = 1
    el.changes = []
    el.addEventListener('tune', ({ detail }) => {
      el.settings = applyPatch(el.settings, detail)
      el.changes.push(detail)
    })
    document.body.append(el)
  })
  try {
    const preset = host.getByLabel('Flood preset', {exact: true})
    const gauge = host.locator('flood-gauge')
    const bank = host.locator('parameter-bank').filter({has: page.getByLabel('Flood preset',{exact:true})})
    const state = () => host.evaluate(el => el.settings)
    await host.getByRole('button', {name:'Fluid',exact:true}).click()
    await host.getByRole('button', {name:'Flood memory',exact:true}).click()
    assert.equal(await host.evaluate(el => el.changes.length),0)
    assert.equal(await gauge.count(),0)
    await preset.selectOption('Flash flood')
    assert.equal((await state()).floodPeriod,8)
    assert.equal(await gauge.count(),1)
    const height = gauge.locator('output')
    const before = await height.textContent()
    await host.evaluate(el => {
      for (let i=0; i<290; i++) el.floodMonitor.tick(el.settings)
    })
    await gauge.scrollIntoViewIfNeeded()
    await page.waitForFunction(({before}) =>
      document.querySelector('#flood-panel').shadowRoot.querySelector('flood-gauge')
        .shadowRoot.querySelector('output').textContent !== before,{before})
    const open = gauge.locator('path.open')
    const pocket = gauge.locator('path.pocket')
    assert.ok((await open.evaluate(el => el.getBBox().width))>1)
    assert.ok((await pocket.evaluate(el => el.getBBox().width))>1)
    await preset.selectOption('Drawdown')
    assert.equal((await state()).floodBase,0)
    assert.equal((await state()).flow,7.1)
    assert.equal((await state()).hardFloor,false)
    assert.equal(await bank.locator('flow-slider').count(),10)
    const fields = await host.evaluate(async el => {
      const keys = Object.keys(el.settings).filter(k => k.startsWith('flood'))
      const missed = []
      for (const key of keys) if (!await window.model.revealSetting(el,key)) missed.push(key)
      return { count: keys.length, missed, changes:el.changes.length }
    })
    assert.deepEqual(fields,{ count:11, missed:[], changes:2 })
    await preset.selectOption('Spring thaw')
    const rise = bank.getByRole('slider',{name:'Pool rise',exact:true})
    await rise.press('End')
    assert.equal((await state()).floodBase,1.4)
    await rise.press('Home')
    assert.equal((await state()).floodBase,0)
    await host.evaluate(el => { el.paused=true })
    await gauge.scrollIntoViewIfNeeded()
    for (const width of [340,278,245]) {
      await page.setViewportSize({width:Math.max(320,width),height:860})
      await host.evaluate((el,w)=>{el.style.width=w+'px'},width)
      await preset.scrollIntoViewIfNeeded()
      const overflow = await bank.evaluate(el =>
        [el, ...el.querySelectorAll('flow-slider,flood-gauge'), ...el.shadowRoot.querySelectorAll('preset-picker')]
          .filter(node => node.scrollWidth > node.clientWidth + 2)
          .map(node => node.param || node.localName))
      assert.deepEqual(overflow,[])
      if (process.env.CASCADE_FLOOD_SLATES) {
        await gauge.screenshot({ path:'.cache/gauge-'+width+'.png' })
        await bank.screenshot({ path:'.cache/flood-'+width+'.png' })
      }
    }
    await preset.selectOption('Still pool')
    assert.equal(await gauge.count(),0)
    assert.equal((await state()).floodEnabled,false)
    await host.evaluate(async el => {
      el.settings={...el.settings, hardFloor:true}
      await el.updateComplete
    })
    assert.equal(await preset.count(),0)
    console.log('Flood memory, 11 field jumps, live gauge, keyboard changes and 245–340 px layouts passed')
  } finally {
    await host.evaluate(el=>el.remove())
    await page.setViewportSize(viewport)
  }
}
