import assert from 'node:assert/strict'

// Drive just the Fade button's animation at known timestamps. A slow CI
// machine can otherwise skip the entire interval between the two beats.
async function checkDissolve(el) {
  const result = await el.evaluate(async face => {
    const original = face.settings
    const root = face.shadowRoot
    const fade = root.querySelector('.transition .fade')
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
    const cue = Array.from(root.querySelectorAll('.tag b'), b => parseInt(b.textContent))
    const recorder = root.querySelector('[aria-label="Recording source"]')
    recorder.value = '0'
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
    face.openSetting('routerLever')
    await face.updateComplete
    const remote = root.querySelector('.remote [data-param="routerLever"] flow-slider')
    const input = remote.shadowRoot.querySelector('input[type="range"]')
    input.value = '38'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await face.updateComplete
    root.querySelector('nav button:nth-child(2)').click()
    await face.updateComplete
    const manual = [root.querySelector('.fade').ariaPressed, face.settings.routerLever]
    // Separate scene frames with unrelated modulation should not rebuild
    // the desk. An actual change on the video bus should still light it.
    const unchanged = face.updateComplete
    face.live = { ...face.live, flow: face.live.flow + 1 }
    const idle = face.updateComplete === unchanged
    face.live = { ...face.live, routerPreview: 3 }
    await face.updateComplete
    const changed = root.querySelector('[aria-label="Preview source"]').value
    face.live = face.settings = original
    await face.updateComplete
    return { halfway, cue, later, active, routerProgram, routerPreview, routerLever, routerRecord, afterCut, manual, idle, changed }
  })
  assert.ok(Math.abs(result.halfway - 50) <= 1)
  assert.ok(result.cue.every(n => Math.abs(n - 50) <= 1))
  assert.equal(result.active, 'true')
  assert.ok(Math.abs(result.later - 75) <= 1)
  assert.deepEqual([result.routerProgram, result.routerPreview, result.routerLever, result.routerRecord], [2,5,0,0])
  assert.deepEqual(result.afterCut, [1,0])
  assert.deepEqual(result.manual, ['false',38])
  assert.equal(result.idle,true)
  assert.equal(result.changed,'3')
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
      assert.equal(await el.evaluate(face=>face.monitors),1)
      const width = n => el.evaluate((face,size)=>{ face.style.width = size+'px' },n)
      if (tag === 'video-router') {
        assert.equal(await el.locator('.strip input[type=range]').count(),5)
        const press = name => el.getByRole('button',{ name:new RegExp('^'+name+'$','i') }).click()
        const choose = (name,index) => el.getByRole('combobox',{ name, exact:true }).selectOption(String(index))
        const monitors = () => el.evaluate(face=>face.monitors)
        assert.equal(await el.locator('details,summary,.remote').count(),0)
        assert.equal(await el.locator('[data-program-bus]').count(),1)
        await choose('Recording source',0)
        await press('Original')
        assert.equal(await read('routerProgram'),0)
        await press('With effects')
        assert.equal(await read('routerProgram'),5)
        assert.equal(await read('routerRecord'),0)
        await press('Original')
        await press('Glitch')
        assert.equal(await read('routerProgram'),5)
        assert.ok(await read('glitch') > 0)
        assert.equal(await read('routerRecord'),0)
        await press('Glitch')
        await choose('Recording source',6)
        await press('Remote')
        assert.equal(await monitors(),0)
        const remote = el.locator('.remote .level[data-param]')
        assert.deepEqual(await remote.evaluateAll(rows => rows.map(row => row.dataset.param)),
          ['routerSource','routerBypass','routerMute','routerFxMute','routerProgram','routerPreview',
            'routerLever','routerEffects','routerRecord','routerRecall'])
        const remoteSwitches = ['routerBypass','routerMute','routerFxMute']
        assert.deepEqual(await el.locator('.remote button.toggle').evaluateAll(rows => rows.map(row => row.dataset.setting)),remoteSwitches)
        assert.deepEqual(await el.locator('.remote flow-slider').evaluateAll(rows => rows.map(row => row.param)),
          ['routerSource','routerProgram','routerPreview','routerLever','routerEffects','routerRecord','routerRecall'])
        await press('Mix')
        assert.equal(await monitors(),2)
        await choose('Preview source',5)
        assert.equal(await el.locator('.take').isDisabled(),true)
        await choose('Preview source',2)
        assert.equal(await read('routerProgram'),5)
        assert.equal(await read('routerPreview'),2)
        await press('Cut')
        assert.equal(await read('routerProgram'),2)
        assert.equal(await read('routerPreview'),5)
        await press('Fade')
        await page.waitForFunction(()=>document.getElementById('new-picture-device').settings.routerProgram===5)
        assert.equal(await read('routerLever'),0)
        const lever=el.getByRole('slider',{name:'Crossfade'})
        await lever.press('Home')
        assert.equal(await read('routerProgram'),2)
        await lever.press('End')
        assert.equal(await read('routerProgram'),5)
        await checkDissolve(el)
        await choose('Delay input',5)
        await choose('Recording source',0)
        await choose('Effects input',3)
        assert.equal(await read('routerSource'),5)
        assert.equal(await read('routerRecord'),0)
        assert.equal(await read('routerEffects'),3)
        await press('Setups')
        assert.equal(await monitors(),0)
        await press('Store')
        await press('Slot 1')
        await press('Mix')
        await choose('Delay input',0)
        await choose('Effects input',4)
        await choose('Recording source',6)
        assert.equal(await read('routerSource'),2)
        await press('Setups')
        await press('Store')
        await press('Slot 2')
        await press('Slot 1')
        assert.equal(await read('routerRecord'),0)
        assert.equal(await read('routerSource'),5)
        await press('Mix')
        const inputs = () => el.locator('.routes select').evaluateAll(nodes=>nodes.map(n=>Number(n.value)))
        assert.deepEqual(await inputs(),[0,5,3])
        await press('Setups')
        await press('Slot 2')
        assert.equal(await read('routerEffects'),4)
        await press('Mix')
        assert.deepEqual(await inputs(),[6,0,4])
        await press('Setups')
        const bank = await read('routerBank')
        await el.evaluate(face => { face.live = face.settings = { ...face.settings, routerRecall: 1 } })
        await press('Store')
        await press('Slot 4')
        assert.equal(await read('routerRecall'),1,'storing the monitored setup must leave remote recall active')
        assert.equal(await read('routerRecord'),6,'storing a recall must preserve the underlying panel')
        assert.equal(JSON.parse(await read('routerBank'))[3].routerRecord,0)
        await el.evaluate((face,routerBank) => { face.live = face.settings = { ...face.settings, routerBank, routerRecall: 0 } }, bank)
        await press('Mix')
        await choose('Screen source',1)
        assert.equal(await read('routerProgram'),1)
        await choose('Screen source',5)
        await choose('Preview source',0)
        await press('Picture')
        assert.equal(await monitors(),1)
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
        await press('Mix')
        await press('Bypass')
        assert.equal(await el.locator('.take').isDisabled(),true)
        await press('Picture')
        assert.equal(await el.locator('[data-on]').count(),0)
        await press('With effects')
        assert.equal(await read('routerBypass'),0)
        assert.equal(await el.locator('[data-on]').count(),5)
        await press('Feedback')
        assert.equal(await read('routerFxMute'),1)
        await press('Mix')
        await press('Reverse')
        assert.equal(await read('dubReverse'),1)
        await press('Setups')
        await press('Store')
        await press('Slot 3')
        await press('Picture')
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
      const widths = tag === 'video-router' ? [704,700,590,589,506,430,390,374,359,351,350,320,304,280] : [700,554,390,320,280]
      for (const w of widths) {
        await width(w)
        if (capture && (w===700 || w===320)) await capture(el,tag,w)
        if (tag === 'video-router' && w === 320 && await page.evaluate(()=>navigator.maxTouchPoints > 0)) {
          await el.getByRole('button',{name:'Original',exact:true}).tap()
          assert.equal(await read('routerProgram'),0)
          await el.getByRole('button',{name:'With effects',exact:true}).tap()
          assert.equal(await read('routerProgram'),5)
        }
        const issues = await el.evaluate(async (face,router) => {
          const root=face.shadowRoot
          const failures=[]
          const pages=router ? [...root.querySelectorAll('nav button')] : [null]
          for(const tab of pages) {
            tab?.click()
            await face.updateComplete
            const name=tab?.textContent
            const containers='article,header,footer,section,nav,.desk,.memory,.picture,.routes,.slots,.remote,.transition,.tag,.transport'
            for(const n of [face,...root.querySelectorAll(containers)]) {
              if(n.scrollWidth>n.clientWidth+2)failures.push([name,n.localName,n.className,n.clientWidth,n.scrollWidth])
            }
            if(!router) continue
            for(const k of root.querySelectorAll('nav button,button.key,select,#bar,.strip input')) {
              if(k.offsetHeight<44 || k.offsetWidth<44 || k.scrollWidth>k.clientWidth+1)
                failures.push([name,k.ariaLabel,k.offsetWidth,k.offsetHeight,k.scrollWidth])
            }
            const glass=[...root.querySelectorAll('.crt canvas')].map(c=>c.getBoundingClientRect())
            const count=name==='Picture'?1:name==='Mix'?2:0
            if(glass.length!==count || face.monitors!==count) failures.push([name,glass.length,face.monitors])
            for(const {width,height} of glass) {
              if(width<100 || Math.abs(width-height*16/9)>=1 || Math.abs(width-glass[0].width)>=1)
                failures.push([name,width,height])
            }
          }
          pages[0]?.click()
          await face.updateComplete
          return failures
        },tag==='video-router')
        assert.deepEqual(issues,[],`${tag} at ${w}`)
      }
    } finally {
      assert.equal(await el.evaluate(face=>{ face.remove(); return face.monitors }),0)
    }
  }
}
