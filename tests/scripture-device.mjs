import { strict as assert } from 'node:assert'

// Shared interface fixture. Use an offline context so the live instrument
// observes real analyser samples and transport timing without opening sound.
export async function checkScripture(page) {
  const shots = !!process.env.CASCADE_SCRIPTURE_SLATES
  const original = page.viewportSize()
  const motion = await page.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)
  const host = page.locator('#scripture-test')
  const panel = host.locator('scripture-studio')
  const preset = panel.getByLabel('SCRIPTURE preset')
  const collection = panel.getByLabel('Collection',{exact:true})
  const play = panel.getByRole('button',{name:'Play selected'})
  const status = panel.locator('.status')
  const source = '**/audio/scripture/*.mp3'
  const loaded = []
  const serve = route => {
    const name = new URL(route.request().url()).pathname.slice(1)
    assert.match(name,/^audio\/scripture\/[a-z-]+\.mp3$/)
    loaded.push(name)
    return route.fulfill({path:'public/'+name,contentType:'audio/mpeg'})
  }
  const photo = async name => {
    if (shots) await panel.screenshot({path:`.cache/scripture-${name}.png`})
  }
  const set = patch => host.evaluate((el,v) => {el.base = el.settings = {...el.settings,...v}},patch)
  await page.route(source,serve)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.setViewportSize({width:1200,height:2000})
  await page.evaluate(() => {
    const {applyPatch,defaults} = window.model
    const ui = document.createElement('instrument-view')
    ui.id = 'scripture-test'
    ui.style.cssText = 'position:absolute;top:0;left:0;width:900px;background:#19233a;display:block;z-index:30000'
    ui.app = 'scripture'
    ui.base = ui.settings = {...defaults,audioLevel:62}
    ui.playing = ui.audible = false
    ui.log = {reads:0,notes:[]}
    ui.audio = {
      readVoice(id) {
        if (id !== 'Scripture') throw Error('Incorrect voice')
        ui.log.reads++
        return ui.voice?.read()
      },
      playVoice(id,note) {
        ui.log.notes.push([id,note])
        ui.voice.play(note,1)
      },
    }
    ui.addEventListener('tune', e => {
      ui.base = ui.settings = applyPatch(ui.settings,e.detail)
    })
    ui.addEventListener('map-lfo', e => {
      const {key,bit} = e.detail
      const routes = {...ui.settings.routes}
      const mask = (routes[key] ?? 0) ^ bit
      if (mask) routes[key] = mask
      else delete routes[key]
      ui.base = ui.settings = {...ui.settings,routes}
    })
    document.body.append(ui)
  })
  try {
    await panel.waitFor()
    await checkLauncher(page)
    await host.evaluate(el=>{el.standalone=true})
    await host.locator('.app-chain[aria-label="Recording signal chain"]').waitFor()
    await host.evaluate(el=>{el.standalone=false})
    await panel.waitFor()
    assert.equal(await play.isDisabled(),true)
    assert.equal(await status.textContent(),'Raise Level to hear')
    assert.match(await panel.locator('.credit').textContent(),/Amos 9:13/)
    const paths = await panel.locator('.cut path').evaluateAll(nodes => nodes.map(x=>x.getAttribute('d')))
    assert.equal(new Set(paths).size,24)
    const issues = await host.evaluate(async el => {
      const {model} = window
      const face = el.shadowRoot.querySelector('scripture-studio')
      const roots = face.shadowRoot
      const misses = []
      const hints = model.createHintReview()
      hints.inspect(roots)
      for (const key of model.instruments.scripture.keys) {
        const control = [...roots.querySelectorAll('flow-slider,parameter-routes')].find(n=>n.param===key)
        if (control?.shadowRoot.querySelectorAll('button[data-bit]').length !== 5) misses.push(key)
        if (!await model.revealSetting(el,key)) misses.push(key)
      }
      return [...misses,...hints.report().empty]
    })
    assert.deepEqual(issues,[])
    await page.mouse.move(1080,540)
    await page.evaluate(() => document.activeElement?.blur())
    for (const width of [247,276,320,375,390,448,660,670,725,812,900]) {
      await host.evaluate((el,w) => {
        el.style.width = w+'px'
        window.model.updateWindowStyle(el.style,{...el.settings,...window.model.palette(w%2?'Atari ST':'Lagoon')})
      },width)
      const dimensions = await panel.evaluate(el => {
        const nodes = [el,...el.shadowRoot.querySelectorAll('.folio,.record,.choice,.knobs,flow-slider,.index,.times,.scale')]
        return [el.clientHeight,nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className||n.localName)]
      })
      const issues = await panel.locator('scripture-matrix').evaluate(async matrix => {
        const root = matrix.shadowRoot
        const height = matrix.clientHeight
        const overflow = []
        for (let i = 0; i < 24; i++) {
          matrix.follow(i)
          await matrix.updateComplete
          const caption = root.querySelector('.line')
          if (height !== matrix.clientHeight || caption.scrollWidth > caption.clientWidth + 1)
            overflow.push([i, height, matrix.clientHeight, caption.scrollWidth])
        }
        matrix.follow(0)
        await matrix.updateComplete
        return overflow
      })
      assert.deepEqual(issues, [], 'Letter grid moves at ' + width)
      if (shots) console.log('SCRIPTURE',width,dimensions)
      assert.deepEqual(dimensions[1],[], 'Overflows at '+width)
      if ([276,390,725,900].includes(width)) await photo(width)
    }
    await collection.selectOption('3')
    assert.equal(await panel.locator('.cut').count(),2)
    await panel.getByRole('radio',{name:/All the rivers/}).check()
    assert.match(await panel.locator('.credit').textContent(),/Ecclesiastes 1:7/)
    await preset.selectOption('Lectern')
    assert.equal(await panel.getByLabel('Echo width · right').isDisabled(),true)
    assert.equal(await host.evaluate(el=>window.model.instrumentEntry('audioScriptureAttack',el.settings).focus),'audioScriptureWet')
    await preset.selectOption('Cathedral')
    assert.deepEqual(await host.evaluate(el=>{
      const s = el.settings
      return [s.audioScriptureCut,s.audioScriptureCollection,s.audioScripture,s.audioLevel,s.audioScriptureWidth]
    }),[23,3,0,62,146])
    const envelope = panel.locator('.contour path').last()
    const shape = await envelope.getAttribute('d')
    await panel.getByLabel('Edit value · Left').click()
    const exact = panel.getByLabel('Exact value · Left')
    await exact.fill('1230')
    await exact.press('Enter')
    assert.equal(await panel.locator('.times .mono').textContent(),'L + R · 1230 ms')
    await panel.getByLabel('Edit value · Bloom').click()
    await panel.getByLabel('Exact value · Bloom').fill('25')
    await panel.getByLabel('Exact value · Bloom').press('Enter')
    assert.notEqual(await envelope.getAttribute('d'),shape)
    await collection.selectOption('2')
    assert.equal(await panel.locator('.cut').count(),9)
    await panel.getByRole('radio',{name:/Let there be light/}).check()
    await panel.locator('input[name=phrase]:checked').press('ArrowDown')
    assert.equal(await host.evaluate(el=>el.settings.audioScriptureCut),16)
    await collection.selectOption('4')
    await panel.getByRole('radio',{name:/Sweet wine/}).check()
    await preset.selectOption('Night watch')
    const voice = panel.getByLabel('Voice position',{exact:true})
    await voice.press('Home')
    assert.equal(await host.evaluate(el=>el.settings.audioScripturePan),-100)
    const box = await voice.boundingBox()
    await page.mouse.click(box.x+box.width*.65,box.y+box.height*.5)
    const position = await host.evaluate(el=>el.settings.audioScripturePan)
    assert.ok(position>27 && position<34)
    await panel.getByLabel('Echo width · left').press('End')
    assert.equal(await panel.getByLabel('Echo width · right').inputValue(),'160')
    const route = panel.getByRole('button',{name:'Sidechain · Starting phrase'})
    await route.click()
    assert.equal(await route.getAttribute('aria-pressed'),'true')
    await route.click()
    assert.equal(await route.getAttribute('aria-pressed'),'false')
    const pin = panel.getByRole('button',{name:/pin Starting phrase/i})
    const initial = await pin.getAttribute('aria-pressed')
    await pin.click()
    assert.notEqual(await pin.getAttribute('aria-pressed'),initial)
    await pin.click()
    assert.equal(await pin.getAttribute('aria-pressed'),initial)
    await page.mouse.move(1080,540)
    await panel.getByLabel('Edit value · Level').click()
    const level = panel.getByLabel('Exact value · Level')
    await level.fill('72')
    await level.press('Enter')
    await page.evaluate(() => document.activeElement?.blur())
    assert.equal(await status.textContent(),'Audio off or paused')
    assert.deepEqual(loaded,[])
    assert.equal(await host.evaluate(el=>el.log.reads),0)
    await set({audioLevel:0})
    await host.evaluate(el=>{el.playing = el.audible = true})
    assert.equal(await status.textContent(),'Master at zero')
    assert.equal(await play.isDisabled(),true)
    await set({audioLevel:62,audioMixFieldMute:1})
    assert.equal(await status.textContent(),'Recording muted')
    assert.equal(await play.isDisabled(),true)
    await set({audioMixFieldMute:0,audioScriptureJitter:0})
    await host.evaluate(async el => {
      const ctx = new OfflineAudioContext(2,32000*9,32000)
      const nodes = window.model.audioNodes(ctx)
      const voice = window.model.voiceBuilders().Scripture(nodes,ctx.destination)
      Object.assign(el,{ctx,nodes,voice})
      voice.update(el.settings,0)
      await voice.ready
      voice.read() // Connect the on-demand analyser before offline rendering.
      const pause = ctx.suspend(1.2)
      el.rendered = ctx.startRendering()
      await pause
    })
    await panel.getByText('Reading',{exact:true}).waitFor()
    assert.deepEqual(loaded,['audio/scripture/sweet-wine.mp3'])
    // The status may have switched at the first 55 ms sample, before the
    // offline renderer reaches the requested 1.2 s suspension point.
    await panel.locator('scripture-matrix .line[data-word="4"]').waitFor()
    const active = panel.locator('scripture-matrix .lit')
    assert.deepEqual(await active.allTextContents(), ['drop'])
    assert.equal(await panel.locator('scripture-matrix .active text').textContent(), 'DROP')
    await photo('reading')
    const head = await panel.locator('.head').evaluate(n=>parseFloat(n.style.left))
    assert.ok(head>23 && head<26)
    assert.equal(await panel.locator('.speaker').isVisible(),true)
    assert.match(await panel.locator('.peak').textContent(),/-?\d+ dBFS/)
    await page.setViewportSize({width:390,height:844})
    await host.evaluate(el=>{el.style.width='390px'})
    await photo('phone')
    await page.emulateMedia({reducedMotion:'reduce'})
    await panel.locator('.head').waitFor({state:'hidden'})
    await panel.locator('scripture-matrix .line[data-word="-1"]').waitFor()
    assert.deepEqual(await active.allTextContents(), ['sweet','wine,'])
    assert.match(await panel.locator('.peak').textContent(),/-?\d+ dBFS/)
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.setViewportSize({width:1200,height:2000})
    await host.evaluate(async el => {
      el.style.width = '900px'
      const pause = el.ctx.suspend(5.32)
      await el.ctx.resume()
      await pause
    })
    await panel.getByText(/Sweet wine in \d+ s/).waitFor()
    assert.equal(await panel.locator('.gate').textContent(),'32%')
    assert.equal(await panel.locator('.cursor').isVisible(),true)
    await photo('tail')
    await play.click()
    assert.deepEqual(await host.evaluate(el=>el.log.notes),[['Scripture',0]])
    await host.evaluate(async el => {
      await el.voice.ready
      const pause = el.ctx.suspend(5.9)
      await el.ctx.resume()
      await pause
    })
    await panel.getByText('Reading',{exact:true}).waitFor()
    assert.ok(await panel.locator('.head').evaluate(n=>parseFloat(n.style.left)<13))
    await host.evaluate(el=>{el.style.display='none'})
    await page.waitForTimeout(140)
    const reads = await host.evaluate(el=>el.log.reads)
    await page.waitForTimeout(155)
    assert.equal(await host.evaluate(el=>el.log.reads),reads)
    if (shots) console.log('SCRIPTURE one requested MP3, no hidden reads',reads)
  } finally {
    await host.evaluate(async el=>{
      el.remove()
      el.voice?.close()
      if (el.ctx?.state==='suspended') await el.ctx.resume()
      await el.rendered
      el.nodes?.stop()
    })
    await page.unroute(source,serve)
    await page.emulateMedia({reducedMotion:motion?'reduce':'no-preference'})
    if (original) await page.setViewportSize(original)
  }
}

async function checkLauncher(page) {
  const launcher = page.locator('#scripture-menu')
  await page.evaluate(() => {
    const menu = document.createElement('instrument-menu')
    menu.id = 'scripture-menu'
    menu.style.cssText = 'position:absolute;top:8px;left:935px;display:block;z-index:30001'
    menu.settings = {...window.model.defaults,audioApollo:80}
    const preview = document.createElement('instrument-view')
    preview.settings = menu.settings
    menu.preview = id => {
      preview.app = id
      return preview
    }
    document.body.append(menu)
  })
  try {
    await launcher.locator('.trigger').click()
    const option = launcher.locator('[data-app=scripture]')
    assert.equal(await option.evaluate(n=>n.previousElementSibling.dataset.app),'apollo')
    assert.equal(await option.getAttribute('data-on'),null)
    await launcher.evaluate(el=>{el.settings={...el.settings,audioScripture:50}})
    assert.equal(await option.getAttribute('data-on'),'')
    const search = launcher.getByRole('combobox')
    await search.fill('Amos 9:13 sweet wine')
    assert.equal(await launcher.getByRole('option').count(),1)
    assert.equal(await option.getAttribute('aria-selected'),'true')
    if (await page.evaluate(()=>matchMedia('(hover:hover)').matches)) {
      await launcher.locator('app-preview .screen[inert] scripture-studio').waitFor()
    }
    await search.press('Escape')
    await search.press('Escape')
  } finally {
    await launcher.evaluate(el=>el.remove())
  }
}
