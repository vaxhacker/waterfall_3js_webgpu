import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Isolated studio fixture. Never switch on the user's scene or touch audio.
export async function checkAltar(page) {
  const original = page.viewportSize()
  const size = (width,height = 850) => page.setViewportSize({width,height})
  await size(1210)
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'altar'
    shell.className = 'instrument'
    shell.heading = 'ALT4R'
    shell.subtitle = window.model.presets[0].name
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const host = document.createElement('instrument-view')
    host.app = 'altar'
    host.standalone = true
    host.settings = host.base = { ...defaults, altar: false }
    host.writes = []
    host.signals = []
    host.addEventListener('tune', ({detail}) => {
      host.writes.push(detail)
      host.settings = host.base = applyPatch(host.base,detail)
    })
    for (const event of ['map-lfo','pin-setting','get-audio','toggle-audio'])
      host.addEventListener(event, ({detail}) => host.signals.push([event,detail]))
    shell.append(host)
    document.body.append(shell)
  })
  const shell = page.locator('studio-window#altar')
  const host = shell.locator('instrument-view')
  const panel = host.locator('altar-studio')
  const study = panel.locator('.model altar-study')
  const role = (r,name) => panel.getByRole(r,{ name, exact:true })
  const selector = name => role('combobox',name)
  const slider = name => role('slider',name)
  const button = name => role('button',name)
  const power = role('switch','Stone altar')
  const writes = () => host.evaluate(el => el.writes)
  const wait = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))))
  const picture = async name => {
    await wait()
    await shell.screenshot({path:'.cache/altar-' + name + '.png'})
  }
  const browse = async (name,count,value) => {
    const target = selector(name)
    await target.click()
    assert.equal(await panel.getByRole('option').count(),count)
    assert.equal(await panel.locator('[role=option] svg').count(),count)
    const option = role('option',value)
    await option.hover()
    if (name === 'Sigil') {
      await wait()
      await page.screenshot({path:'.cache/altar-marks.png'})
    }
    await option.click()
  }
  try {
    await study.waitFor()
    await picture('desktop')
    assert.equal(await power.getAttribute('aria-checked'),'false')
    assert.equal(await panel.locator('flow-slider').count(),7)
    const turn = slider('Turn preview')
    const hit = await turn.boundingBox()
    await page.mouse.move(hit.x + hit.width/2,hit.y + hit.height/2)
    await page.mouse.down()
    await page.mouse.move(hit.x + hit.width*0.18,hit.y + hit.height/2,{steps:5})
    await page.mouse.up()
    await wait()
    assert.equal(await turn.getAttribute('aria-valuenow'),'48')
    await page.mouse.move(hit.x + hit.width/2, hit.y + hit.height/2)
    await page.mouse.down()
    await page.mouse.move(hit.x + hit.width*.79, hit.y + hit.height/2)
    await wait()
    assert.notEqual(await turn.getAttribute('aria-valuenow'),'48')
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await wait()
    assert.equal(await turn.getAttribute('aria-valuenow'),'48')
    await turn.press('Enter')
    await wait()
    assert.equal(await turn.getAttribute('aria-valuenow'),'0')
    const upright = await study.evaluate(el => {
      const c = el.shadowRoot.querySelector('.lamp').getContext('2d')
      // With the study centred, compare light in the two central patches
      // just inside the ring. The single tip's strokes converge above it.
      const mean = y => {
        const data = c.getImageData(242,y,20,6).data
        let alpha = 0
        for (let i = 3; i < data.length; i+=4) alpha+=data[i]
        return alpha/120
      }
      return mean(233) > mean(307)+12
    })
    assert.ok(upright,'the preview star has one upper tip')
    await selector('Sigil').click()
    await selector('Sigil').press('End')
    await selector('Sigil').press('Escape')
    assert.deepEqual(await writes(),[])
    await browse('Shrine form',4,'Moon arch')
    await browse('Shrine finish',5,'Malachite')
    await browse('Sigil',7,'Lotus')
    assert.equal(await power.getAttribute('aria-checked'),'false')
    await slider('Gold leaf').press('End')
    await slider('Glow hue').press('End')
    await slider('Glow hue').press('ArrowLeft')
    await power.click()
    await turn.press('Shift+ArrowRight')
    await turn.press('Shift+ArrowRight')
    await picture('arch')
    assert.deepEqual(await writes(),[
      {altarForm:'Moon arch'},{altarStone:'Malachite'},{altarMark:'Lotus'},
      {altarGilt:100},{altarHue:180},{altarHue:179},{altar:true},
    ])
    await button('Pin Sigil').click()
    await button('Unpin Sigil').click()
    await button('Map LFO · Altar glow').click()
    await button('LFO A · Altar glow').click()
    await toggleSidechain(button('Sidechain · Altar glow'))
    await button('Map LFO · Altar glow').click()
    assert.deepEqual(await host.evaluate(el => el.signals),[
      ['pin-setting','altarMark'],['pin-setting','altarMark'],
      ['map-lfo',{key:'sigil',bit:1}],['map-lfo',{key:'sigil',bit:16}],
    ])
    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model
      const fields = []
      for (const key of instruments.altar.keys) if (!(await revealSetting(el,key))) fields.push(key)
      return fields
    })
    assert.deepEqual(missing,[])
    await slider('Altar glow').press('Home')
    await wait()
    assert.equal(await panel.locator('.level[aria-disabled=true]').count(),5)
    assert.equal(await host.evaluate(el => window.model.instrumentEntry('altarMark',el.base).focus),'sigil')
    await host.evaluate(el => {el.settings=el.base={...el.base,routes:{sigil:1}}})
    await wait()
    assert.equal(await panel.locator('.level[aria-disabled=true]').count(),0)
    await host.evaluate(el => {el.settings=el.base={...el.base,routes:{}}})
    await wait()
    await slider('Altar glow').press('ArrowRight')
    await wait()
    assert.equal(await panel.locator('.level[aria-disabled=true]').count(),0)
    assert.equal(await selector('Sigil').textContent().then(s => s.trim()),'Lotus')
    await host.evaluate(el => { el.settings = el.base = {...el.settings, sigil:1.2, altarHue:26} })
    await shell.evaluate(el => el.shadowRoot.getElementById('content').scrollTop = 0)
    for (const width of [920,810,768,698,512,474,390,360,320,276,256]) {
      await size(width,width > 500 ? 768 : 815)
      await wait()
      const errors = await panel.evaluate(el => {
        const nodes = [el,...el.shadowRoot.querySelectorAll(
          'article,header,section,.model,.desk,.level,flow-slider,face-picker,device-power',
        )]
        for (const node of [...nodes]) {
          const row = node.shadowRoot?.querySelector('.row,button[role=combobox],button[role=switch]')
          if (row) nodes.push(row)
        }
        return nodes.filter(n => n.scrollWidth > n.clientWidth+1).map(n => n.param ?? n.localName)
      })
      assert.deepEqual(errors,[],width + ' px')
      if (width === 698) {
        await shell.evaluate(el => window.model.updateWindowStyle(el.style,
          {...window.model.defaults,...window.model.palette('Aero glass')}))
        await picture('light')
        await shell.evaluate(el => window.model.updateWindowStyle(el.style,window.model.defaults))
      }
      if ([920,698,390,256].includes(width)) await picture(String(width))
      if (width === 390) {
        assert.ok(await host.evaluate(el => window.model.revealSetting(el,'altarPulse')))
        await wait()
        await slider('Pulse depth').press('ArrowRight')
        assert.deepEqual((await writes()).at(-1), {altarPulse:13})
        await picture('390-light')
        await shell.evaluate(el => el.shadowRoot.getElementById('content').scrollTop = 0)
      }
    }
    await selector('Sigil').click()
    await selector('Sigil').press('Home')
    const popup = await selector('Sigil').evaluate(el =>
      el.getRootNode().querySelector('#picker').getBoundingClientRect().toJSON())
    assert.ok(popup.left >= 0 && popup.right <= 256 && popup.top >= 0 && popup.bottom <= 815)
    await selector('Sigil').press('Escape')
    console.log('ALT4R · four forms, five finishes, seven engravings, eleven field jumps')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
