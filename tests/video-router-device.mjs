import assert from 'node:assert/strict'

export async function checkPictureDevices(page, capture) {
  const mount = async (tag) => {
    await page.evaluate(async name => {
      const { defaults, applyPatch, updateWindowStyle, palette } = window.model
      const panel = document.createElement(name)
      panel.id = 'new-picture-device'
      panel.style.cssText = 'display:block;position:fixed;top:0;left:0;width:700px;max-height:100dvh;overflow:auto;z-index:700'
      updateWindowStyle(panel.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon' })
      panel.scene = {}
      panel.pins = []
      panel.settings = { ...defaults, rackBypass:true, filter:'None', glitch:0 }
      panel.monitors = 0
      panel.watchVideo = canvas => {
        panel.monitors++
        window.pictureTestFeed?.(canvas)
        return () => panel.monitors--
      }
      panel.addEventListener('tune', ({ detail }) => {
        panel.live = panel.settings = applyPatch(panel.settings, detail)
      })
      document.body.append(panel)
      await panel.updateComplete
    },tag)
    return page.locator('#new-picture-device')
  }
  for (const tag of ['video-router','video-dub','light-writer']) {
    const el = await mount(tag)
    const read = key => el.evaluate((face,k)=>face.settings[k],key)
    try {
      assert.equal(await el.evaluate(face=>face.monitors),tag==='video-router'?2:1)
      const width = n => el.evaluate((face,size)=>{ face.style.width = size+'px' },n)
      if (tag === 'video-router') {
        assert.equal(await el.locator('.strip input[type=range]').count(),5)
        const press = name => el.getByRole('button',{ name:new RegExp('^'+name+'$','i') }).click()
        const remote = el.locator('.remote .level[data-param]')
        assert.deepEqual(await remote.evaluateAll(rows => rows.map(row => row.dataset.param)),
          ['routerSource','routerBypass','routerMute','routerFxMute','routerProgram','routerPreview',
            'routerLever','routerEffects','routerRecord','routerRecall'])
        const remoteSwitches = ['routerBypass','routerMute','routerFxMute']
        assert.deepEqual(await el.locator('.remote button.toggle').evaluateAll(rows => rows.map(row => row.dataset.setting)),remoteSwitches)
        assert.deepEqual(await el.locator('.remote flow-slider').evaluateAll(rows => rows.map(row => row.param)),
          ['routerSource','routerProgram','routerPreview','routerLever','routerEffects','routerRecord','routerRecall'])
        await press('Preview Rack')
        assert.equal(await read('routerProgram'),5)
        assert.equal(await read('routerPreview'),2)
        await el.locator('.commands .take').click()
        assert.equal(await read('routerProgram'),2)
        assert.equal(await read('routerPreview'),5)
        await press('Auto')
        await page.waitForFunction(()=>document.getElementById('new-picture-device').settings.routerProgram===5)
        assert.equal(await read('routerLever'),0)
        const lever=el.getByRole('slider',{name:'T-bar'})
        await lever.press('Home')
        assert.equal(await read('routerProgram'),2)
        await lever.press('End')
        assert.equal(await read('routerProgram'),5)
        assert.equal(await read('routerLever'),0)
        const matrix=el.locator('.matrix summary')
        await matrix.click()
        await press('Tape from FX')
        await press('Rec from Camera')
        await press('FX from Dub')
        assert.equal(await read('routerSource'),5)
        assert.equal(await read('routerRecord'),0)
        assert.equal(await read('routerEffects'),3)
        await press('Store')
        await press('1')
        await press('Tape from Camera')
        await press('FX from Filter')
        await press('Rec from Program')
        assert.equal(await read('routerSource'),2)
        await press('Store')
        await press('2')
        await press('1')
        assert.equal(await read('routerRecord'),0)
        assert.equal(await read('routerSource'),5)
        await press('2')
        assert.equal(await read('routerEffects'),4)
        await matrix.click()
        await press('Preview Camera')
        const channels = el.locator('.strip')
        for (let i=0;i<5;i++) await channels.nth(i).getByRole('button',{name:/^on$/i}).click()
        const fader = channels.nth(2).getByRole('slider')
        await fader.press('Home')
        assert.equal(await read('dubMix'),0)
        await fader.press('End')
        assert.equal(await read('dubMix'),100)
        await fader.press('ArrowDown')
        assert.equal(await read('dubMix'),99)
        await press('Bypass')
        assert.equal(await el.locator('[data-on]').count(),0)
        await press('Program')
        assert.equal(await el.locator('[data-on]').count(),5)
        await channels.nth(4).getByRole('button',{name:/cut/i}).click()
        assert.equal(await read('routerFxMute'),1)
        await press('Rev')
        assert.equal(await read('dubReverse'),1)
        await press('Store')
        await press('3')
        assert.equal(await el.locator('.wordmark').getAttribute('aria-label'),'WATERFALL CO')
      } else {
        const dub = tag==='video-dub'
        assert.equal(await el.locator('.level[data-param]').count(),dub ? 15 : 26)
        assert.equal(await el.locator('flow-slider').count(),dub ? 12 : 26)
        assert.deepEqual(await el.locator('.level button.toggle').evaluateAll(rows => rows.map(row => row.dataset.setting)),
          dub ? ['dubSync','dubFreeze','dubReverse'] : [])
        if (tag==='light-writer') {
          const handle = el.locator('.plot circle').first()
          const point = await handle.boundingBox()
          await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2)
          await page.mouse.down()
          await page.mouse.move(point.x + 40, point.y - 20, { steps:4 })
          await page.mouse.up()
          assert.ok(await read('penX1') > -4)
          assert.ok(await read('penY1') > 3)
        }
      }
      for (const w of [700,554,390,320,280]) {
        await width(w)
        if (capture && (w===700 || w===320)) await capture(el,tag,w)
        if (tag === 'video-router') await el.evaluate(face=>{
          for(const drawer of face.shadowRoot.querySelectorAll('details'))drawer.open=true
        })
        const inside = await el.evaluate(face=>[face,...face.shadowRoot.querySelectorAll('article,header,footer,section,.desk,.memory,.source-row,.switcher,.crosspoints,.slots,.remote')]
          .filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.localName,n.className,n.clientWidth,n.scrollWidth]))
        assert.deepEqual(inside,[],tag+' at '+w)
        if (tag === 'video-router') await el.evaluate(face=>{
          for(const drawer of face.shadowRoot.querySelectorAll('details'))drawer.open=false
        })
      }
    } finally {
      assert.equal(await el.evaluate(face=>{ face.remove(); return face.monitors }),0)
    }
  }
}
