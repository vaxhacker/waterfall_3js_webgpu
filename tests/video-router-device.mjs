import assert from 'node:assert/strict'

// Drive just the Fade button's animation at known timestamps. A slow CI
// machine can otherwise skip the entire interval between the two beats.
async function checkDissolve(el) {
  const result = await el.evaluate(async face => {
    const original = face.settings
    const root = face.shadowRoot
    const fade = root.querySelector('.commands .fade')
    const set = async patch => {
      face.live = face.settings = { ...face.settings, ...patch }
      await face.updateComplete
    }
    const native = window.requestAnimationFrame
    let step
    function capture(action) {
      window.requestAnimationFrame = callback => { step = callback; return -1 }
      try { action() } finally { window.requestAnimationFrame = native }
    }
    await set({ tempo: 60, audioTempo: 120, routerProgram: 5, routerPreview: 2, routerLever: 0 })
    const start = performance.now()
    capture(() => fade.click())
    capture(() => step(start + 500))
    await face.updateComplete
    const halfway = face.settings.routerLever
    const cue = root.querySelector('.cue').textContent
    const recorder = root.querySelector('[aria-label="Recorder input"]')
    recorder.selectedIndex = 0
    recorder.dispatchEvent(new Event('change', {bubbles:true}))
    await face.updateComplete
    const active = fade.ariaPressed
    // Slowing down at the halfway point should leave a full second to go.
    await set({ audioTempo: 60 })
    capture(() => step(start + 1000))
    const later = face.settings.routerLever
    capture(() => step(start + 1520))
    const { routerProgram, routerPreview, routerLever, routerRecord } = face.settings
    await face.updateComplete
    capture(() => fade.click())
    await set({ routerProgram: 1, routerPreview: 0 })
    capture(() => step(performance.now() + 2500))
    const afterCut = [face.settings.routerProgram, face.settings.routerPreview]
    await face.updateComplete
    capture(() => fade.click())
    const remote = root.querySelector('.remote [data-param="routerLever"] flow-slider')
    const input = remote.shadowRoot.querySelector('input[type="range"]')
    input.value = '38'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await face.updateComplete
    const manual = [fade.ariaPressed, face.settings.routerLever]
    // Separate scene frames with unrelated modulation should not rebuild
    // the desk. An actual change on the video bus should still light it.
    const unchanged = face.updateComplete
    face.live = { ...face.live, flow: face.live.flow + 1 }
    const idle = face.updateComplete === unchanged
    face.live = { ...face.live, routerPreview: 3 }
    await face.updateComplete
    const changed = root.querySelector('[aria-label="Preview Delay"]').ariaPressed
    face.live = face.settings = original
    await face.updateComplete
    return { halfway, cue, later, active, routerProgram, routerPreview, routerLever, routerRecord, afterCut, manual, idle, changed }
  })
  assert.ok(Math.abs(result.halfway - 50) <= 1)
  assert.match(result.cue, /Final FX .*%.*Analog .*%/)
  assert.equal(result.active, 'true')
  assert.ok(Math.abs(result.later - 75) <= 1)
  assert.deepEqual([result.routerProgram, result.routerPreview, result.routerLever, result.routerRecord], [2,5,0,0])
  assert.deepEqual(result.afterCut, [1,0])
  assert.deepEqual(result.manual, ['false',38])
  assert.equal(result.idle,true)
  assert.equal(result.changed,'true')
}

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
        assert.equal(await el.locator('details[open]').count(),0)
        await press('Preview Final FX')
        assert.equal(await el.locator('.commands .take').isDisabled(),true)
        await press('Preview Analog')
        assert.equal(await read('routerProgram'),5)
        assert.equal(await read('routerPreview'),2)
        await el.locator('.commands .take').click()
        assert.equal(await read('routerProgram'),2)
        assert.equal(await read('routerPreview'),5)
        await el.locator('.commands .fade').click()
        await page.waitForFunction(()=>document.getElementById('new-picture-device').settings.routerProgram===5)
        assert.equal(await read('routerLever'),0)
        const lever=el.getByRole('slider',{name:'Manual fade'})
        await lever.press('Home')
        assert.equal(await read('routerProgram'),2)
        await lever.press('End')
        assert.equal(await read('routerProgram'),5)
        assert.equal(await read('routerLever'),0)
        const matrix=el.locator('.matrix summary')
        await matrix.click()
        await checkDissolve(el)
        const choose = (name,index) => el.getByRole('combobox',{ name:name+' input' }).selectOption({ index })
        await choose('Delay tape',5)
        await choose('Recorder',0)
        await choose('Final FX',3)
        assert.equal(await read('routerSource'),5)
        assert.equal(await read('routerRecord'),0)
        assert.equal(await read('routerEffects'),3)
        assert.equal(await matrix.locator('span').textContent(),'Recorder · Camera')
        assert.match(await el.locator('.loop').textContent(), /later frame/)
        await el.locator('.memory summary').click()
        await press('Store')
        await press('1')
        await choose('Delay tape',0)
        await choose('Final FX',4)
        await choose('Recorder',6)
        assert.equal(await read('routerSource'),2)
        await press('Store')
        await press('2')
        await press('1')
        assert.equal(await read('routerRecord'),0)
        assert.equal(await read('routerSource'),5)
        assert.deepEqual(await el.locator('.matrix select').evaluateAll(nodes=>nodes.map(n=>n.selectedIndex)),[5,3,0])
        await press('2')
        assert.equal(await read('routerEffects'),4)
        assert.deepEqual(await el.locator('.matrix select').evaluateAll(nodes=>nodes.map(n=>n.selectedIndex)),[0,4,6])
        const bank = await read('routerBank')
        await el.evaluate(face => { face.live = face.settings = { ...face.settings, routerRecall: 1 } })
        await press('Store')
        await press('4')
        assert.equal(await read('routerRecall'),1,'storing the monitored setup must leave remote recall active')
        assert.equal(await read('routerRecord'),6,'storing a recall must preserve the underlying panel')
        assert.equal(JSON.parse(await read('routerBank'))[3].routerRecord,0)
        await el.evaluate((face,routerBank) => { face.live = face.settings = { ...face.settings, routerBank, routerRecall: 0 } }, bank)
        await press('Put on air Glitch')
        assert.equal(await read('routerProgram'),1)
        await press('Put on air Final FX')
        await matrix.click()
        await press('Preview Camera')
        await el.locator('.effects summary').click()
        const channels = el.locator('.strip')
        for (let i=0;i<5;i++) {
          const power = channels.nth(i).getByRole('button')
          if (await power.getAttribute('aria-pressed') === 'false') await power.click()
        }
        const fader = channels.nth(2).getByRole('slider')
        await fader.press('Home')
        assert.equal(await read('dubMix'),0)
        await fader.press('End')
        assert.equal(await read('dubMix'),100)
        await fader.press('ArrowDown')
        assert.equal(await read('dubMix'),99)
        await press('Bypass')
        assert.equal(await el.locator('[data-on]').count(),0)
        assert.match(await el.locator('.cue').textContent(), /Bypass is on/)
        await press('Restore')
        assert.equal(await el.locator('[data-on]').count(),5)
        await channels.nth(4).getByRole('button',{name:/^on$/i}).click()
        assert.equal(await read('routerFxMute'),1)
        await press('Reverse')
        assert.equal(await read('dubReverse'),1)
        await press('Store')
        await press('3')
        await el.locator('.effects summary').click()
        await el.locator('.memory summary').click()
        assert.equal(await el.locator('.wordmark').getAttribute('aria-label'),'WATERFALL CO')
      } else {
        const dub = tag==='video-dub'
        if (dub) {
          await el.evaluate(face => { face.live = face.settings = { ...face.settings, tempo: 60, audioTempo: 120, dubBeats: .5 } })
          assert.match(await el.locator('.heads output').textContent(), /120 BPM/)
          assert.equal(await el.locator('.tap span:last-child').first().textContent(), '0.25 s')
        }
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
      const widths = tag === 'video-router' ? [704,700,561,560,506,430,411,410,390,374,359,320,304,280] : [700,554,390,320,280]
      for (const w of widths) {
        await width(w)
        if (capture && (w===700 || w===320)) await capture(el,tag,w)
        if (tag === 'video-router' && w === 320 && await page.evaluate(()=>navigator.maxTouchPoints > 0)) {
          const take = el.locator('.commands .take')
          await el.getByRole('button',{name:'Preview Delay'}).tap()
          assert.equal(await read('routerProgram'),5)
          assert.equal(await read('routerPreview'),3)
          await take.tap()
          assert.equal(await read('routerProgram'),3)
          await take.tap()
          await el.getByRole('button',{name:'Preview Camera'}).tap()
          assert.equal(await read('routerProgram'),5)
          assert.equal(await read('routerPreview'),0)
        }
        if (tag === 'video-router') await el.evaluate(face=>{
          for(const drawer of face.shadowRoot.querySelectorAll('details'))drawer.open=true
        })
        const inside = await el.evaluate(face=>[face,...face.shadowRoot.querySelectorAll('article,header,footer,section,.desk,.memory,.source-row,.switcher,.routes,.slots,.remote,.cue,.lever,.master,.tag,.transport,summary')]
          .filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>[n.localName,n.className,n.clientWidth,n.scrollWidth]))
        assert.deepEqual(inside,[],tag+' at '+w)
        if (tag === 'video-router') {
          const small = await el.locator('.source-row button,.commands button,.master button,.slots button,.strip button,.transport button,.routes select,summary,#bar,.strip input')
            .evaluateAll(keys => keys.filter(k => k.offsetHeight < 44 || k.offsetWidth < 44 || k.scrollWidth > k.clientWidth + 1)
              .map(k => [k.ariaLabel,k.offsetWidth,k.offsetHeight,k.scrollWidth]))
          assert.deepEqual(small,[], 'Router key size at '+w)
          const glass = await el.locator('.crt canvas').evaluateAll(nodes => nodes.map(n => {
            const {width,height} = n.getBoundingClientRect()
            return [width,height]
          }))
          assert.equal(glass.length,2)
          // Grid tracks can divide a fractional CSS pixel between the two screens.
          assert.ok(glass[0].every((size,i)=>Math.abs(size-glass[1][i])<1), `Matching monitor sizes at ${w}`)
          assert.ok(glass.every(([width,height])=> width>=100 && Math.abs(width-height*16/9)<1), `Usable 16:9 pictures at ${w}`)
        }
        if (tag === 'video-router') await el.evaluate(face=>{
          for(const drawer of face.shadowRoot.querySelectorAll('details'))drawer.open=false
        })
      }
    } finally {
      assert.equal(await el.evaluate(face=>{ face.remove(); return face.monitors }),0)
    }
  }
}
