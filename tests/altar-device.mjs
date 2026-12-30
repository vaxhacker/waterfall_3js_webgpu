import { checkSidechain } from './sidechain-controls.mjs'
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
    await page.mouse.move(2,2)
    await shell.screenshot({path:`.cache/altar-${name}.png`})
  }
  const browse = async (name,count,value) => {
    const target = selector(name)
    await target.click()
    assert.equal(await panel.getByRole('option').count(),count)
    assert.equal(await panel.locator('[role=option] svg').count(),count)
    const option = role('option',value)
    await option.hover()
    if (name === 'Sigil' && value === 'Lotus') {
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
    const resolution = () => study.evaluate(el => el.shadowRoot.querySelector('.stone').width)
    const full = await resolution()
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
    assert.ok((await resolution()) < full)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await wait()
    assert.equal(await turn.getAttribute('aria-valuenow'),'48')
    assert.equal(await resolution(),full)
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
    await browse('Shrine form',10,'Moon arch')
    await browse('Shrine finish',5,'Malachite')
    await browse('Sigil',8,'Lotus')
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
    await checkSidechain(button('Sidechain · Altar glow'), 'sigil')
    await button('Map LFO · Altar glow').click()
    assert.deepEqual(await host.evaluate(el => el.signals),[
      ['pin-setting','altarMark'],['pin-setting','altarMark'],
      ['map-lfo',{key:'sigil',bit:1}],
    ])
    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model
      const fields = []
      for (const key of instruments.altar.keys) if (!(await revealSetting(el,key))) fields.push(key)
      await revealSetting(el,'altarMark')
      return fields
    })
    assert.deepEqual(missing,[])
    await slider('Altar glow').press('Home')
    await wait()
    assert.equal(await panel.locator('.level[aria-disabled=true]').count(),3)
    assert.equal(await host.evaluate(el => window.model.instrumentEntry('altarMark',el.base).focus),'altarMark')
    assert.equal(await host.evaluate(el => window.model.instrumentEntry('altarHue',el.base).focus),'sigil')
    await browse('Sigil',8,'Tides')
    await slider('Line width').press('ArrowRight')
    assert.deepEqual((await writes()).slice(-2),[{altarMark:'Tides'},{altarStroke:1.01}])
    assert.equal(await host.evaluate(el => el.base.sigil),0)
    const local = await writes()
    const inspect = button('Inspect engraving')
    await inspect.click()
    await button('Centre preview').click()
    await picture('carving')
    assert.equal(await inspect.getAttribute('aria-pressed'),'true')
    assert.equal(await turn.getAttribute('aria-valuenow'),'0')
    const layers = await study.evaluate(el => ['.cut','.lamp'].map(name => {
      const canvas = el.shadowRoot.querySelector(name)
      return canvas.checkVisibility() && canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
        .data.some((v,i) => i%4 === 3 && v > 0)
    }))
    assert.deepEqual(layers,[true,false])
    await inspect.click()
    assert.deepEqual(await writes(),local)
    await browse('Sigil',8,'Lotus')
    await slider('Line width').press('ArrowLeft')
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
          'article,header,section,.design,.palette,.model,.desk,.level,flow-slider,face-picker,device-power',
        )]
        for (const node of [...nodes]) {
          const row = node.shadowRoot?.querySelector('.row,button[role=combobox],button[role=switch]')
          if (row) nodes.push(row)
        }
        nodes.push(el.shadowRoot.querySelector('.model altar-study').shadowRoot.querySelector('.tools'))
        return nodes.filter(n => n.scrollWidth > n.clientWidth+1).map(n => n.param ?? n.localName)
      })
      assert.deepEqual(errors,[],`${width} px`)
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
    await size(1210)
    await power.click()
    await slider('Altar glow').press('Home')
    await button('Light sigil').click()
    await wait()
    assert.deepEqual((await writes()).at(-1),{sigil:1})
    assert.ok(await selector('Sigil').evaluate(el => el.matches(':focus')))

    // Browsing is local. Applying one whole design makes a single edit
    // and leaves the user's power switch and modulation routes alone.
    await host.evaluate(el => { el.settings = el.base = {...el.settings,routes:{altarHue:1}} })
    const designs = selector('Altar design')
    const before = (await writes()).length
    await designs.press('End')
    await designs.press('Escape')
    assert.equal((await writes()).length,before)
    await browse('Altar design',13,'Sun forge')
    await wait()
    const edits = await writes()
    assert.equal(edits.length,before+1)
    const patch = edits.at(-1)
    assert.equal(patch.altarForm,'Sun gate')
    assert.equal(patch.altarStone,'Bronze')
    assert.equal(patch.altarMark,'Solar wheel')
    assert.equal(patch.altarHue,35)
    assert.ok(!('routes' in patch || 'altar' in patch))
    assert.equal(await host.evaluate(el => el.base.routes.altarHue),1)
    assert.equal(await power.getAttribute('aria-checked'),'false')
    assert.equal((await designs.textContent()).trim(),'Sun forge')
    await picture('forge')
    await browse('Altar design',13,'Sun forge')
    assert.deepEqual(await writes(),edits,'choosing the same design adds no undo step')
    await button('Sapphire glow').click()
    assert.deepEqual((await writes()).at(-1),{altarHue:-144})
    assert.equal(await button('Sapphire glow').getAttribute('aria-pressed'),'true')
    assert.equal((await designs.textContent()).trim(),'Custom')
    assert.ok(await study.locator('.falls').evaluate(img => img.naturalWidth>0))
    for (const [name,form] of Object.entries({
      'Black sabbath':'Black star','Pagan grove':'Sacred grove','Wiccan moon':'Moon chalice',
      'Yemayá':'Sopera','Chac Mool':'Chac Mool',
    })) {
      await browse('Altar design',13,name)
      await wait()
      const chosen = await writes()
      assert.equal(chosen.at(-1).altarForm,form)
      const selection = await host.evaluate(el => el.base)
      assert.equal(selection.altarForm,form)
      assert.equal(selection.altarGilt,0)
      assert.equal(selection.altarTrim,0)
      assert.equal(selection.altarPulse,0)
      if (form === 'Black star') assert.equal(selection.altarScale,0.84)
      else assert.ok(selection.altarScale <= 0.55)
      assert.ok(selection.sigil <= 0.35)
      if (form === 'Chac Mool') assert.equal(selection.sigil,0)
      assert.equal(await power.getAttribute('aria-checked'),'false')
      assert.equal(await host.evaluate(el => el.base.routes.altarHue),1)
      const quick = button(name)
      assert.equal(await quick.getAttribute('aria-pressed'),'true')
      await quick.click()
      assert.deepEqual(await writes(),chosen)
      await picture(form)
      const closer = button('Inspect sculpture')
      if (form === 'Black star') {
        assert.equal(await closer.count(),0)
        const inspect = button('Inspect engraving')
        await inspect.click()
        await picture('pentagram')
        await inspect.click()
        continue
      }
      await closer.click()
      assert.equal(await closer.getAttribute('aria-pressed'),'true')
      await picture(`${form}-detail`)
      await closer.click()
      assert.equal(await button('Reference photo').count(),0)
      assert.deepEqual(await writes(),chosen)
    }
    await size(256)
    await wait()
    assert.ok(await study.locator('.tools').evaluate(el => el.scrollWidth<=el.clientWidth+1))
    await size(390)
    await button('Black sabbath').click()
    await wait()
    assert.equal((await writes()).at(-1).altarMark,'Inverted star')
    await picture('mobile-new')
    await button('Monolith').click()
    await wait()
    assert.equal(await host.evaluate(el => el.base.altarForm),'Monolith')
    await button('Signal').click()
    await button('Monolith').click()
    assert.equal(await host.evaluate(el => el.base.slabLines),3)
    await picture('signal-mobile')
    await size(1210)
    await button('Light').click()
    await slider('Seams').press('ArrowRight')
    assert.equal(await host.evaluate(el => el.base.slabLines),4)
    await picture('signal')
    await button('Reset Light').click()
    assert.equal(await host.evaluate(el => el.base.slabLines),1)
    await button('Motion').click()
    await slider('Scan bands').press('ArrowRight')
    assert.equal(await host.evaluate(el => el.base.slabBands),5)
    await button('Surface').click()
    await button('Glacier').click()
    await picture('glacier')
    await button('Shape').click()
    await button('Classic').click()
    await picture('classic')
    const restore = button('Restore proportions')
    const reset = button('Reset Shape')
    const center = async key => key.evaluate(el => {
      const box = el.getBoundingClientRect()
      return box.top + box.height / 2
    })
    assert.ok(Math.abs(await center(restore) - await center(reset)) < 1)
    await slider('Turn').press('ArrowRight')
    await slider('Height').press('ArrowRight')
    await restore.click()
    assert.deepEqual(await host.evaluate(el => [el.base.slabHeight, el.base.slabYaw]), [3.6, 1])
    await reset.click()
    assert.equal(await host.evaluate(el => el.base.slabYaw), 0)
    await button('Black sabbath').click()
    assert.equal(await host.evaluate(el => el.base.altarForm),'Black star')
    await picture('sabbath')
    console.log('ALT4R · thirteen designs, ten forms, eight slab presets, thirty-five field jumps')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
