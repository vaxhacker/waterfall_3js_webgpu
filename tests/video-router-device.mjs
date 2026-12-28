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
      assert.equal(await el.evaluate(face=>face.monitors),1)
      const width = n => el.evaluate((face,size)=>{ face.style.width = size+'px' },n)
      if (tag === 'video-router') {
        assert.equal(await el.locator('.strip input[type=range]').count(),5)
        const press = name => el.getByRole('button',{ name:new RegExp('^'+name+'$','i') }).click()
        const remote = el.locator('.remote flow-slider')
        assert.deepEqual(await remote.evaluateAll(rows => rows.map(row => row.param)),
          ['routerSource', 'routerBypass', 'routerMute', 'routerFxMute'])
        await press('Camera')
        assert.equal(await read('routerSource'),2)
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
        assert.equal(await el.locator('.wordmark').getAttribute('aria-label'),'WATERFALL CO')
      } else {
        assert.equal(await el.locator('flow-slider').count(),tag==='video-dub' ? 15 : 26)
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
        if (tag === 'video-router') await el.locator('summary').click()
        const inside = await el.evaluate(face=>[face,...face.shadowRoot.querySelectorAll('article,header,footer,section,.desk,.patch')]
          .filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.localName,n.className,n.clientWidth,n.scrollWidth]))
        assert.deepEqual(inside,[],tag+' at '+w)
        if (tag === 'video-router') await el.locator('summary').click()
      }
    } finally {
      assert.equal(await el.evaluate(face=>{ face.remove(); return face.monitors }),0)
    }
  }
}
