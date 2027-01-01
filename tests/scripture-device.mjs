import { toggleSidechain } from './sidechain-controls.mjs'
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
  const mode = panel.getByLabel('Playback',{exact:true})
  const play = panel.getByRole('button',{name:'Play selected'})
  const status = panel.locator('.status')
  const source = '**/audio/scripture/*.mp3'
  const loaded = []
  const serve = route => {
    const name = new URL(route.request().url()).pathname.slice(1)
    assert.match(name,/^audio\/scripture\/[a-z0-9-]+\.mp3$/)
    loaded.push(name)
    return route.fulfill({path:'packages/waterfall-core/public/'+name,contentType:'audio/mpeg'})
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
      ui.voice?.update(ui.settings,ui.ctx.currentTime)
    })
    ui.addEventListener('route-amount', ({ detail }) => {
      ui.base = ui.settings = { ...ui.settings, ...window.model.editMapping(ui.settings, detail) }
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
    await host.locator('.app-chain[aria-label="SCRIPTURE signal chain"]').waitFor()
    await host.evaluate(el=>{el.standalone=false})
    await panel.waitFor()
    assert.equal(await play.isDisabled(),true)
    assert.equal(await status.textContent(),'Raise Level to hear')
    const audition = panel.locator('.library .audition')
    assert.equal(await audition.locator('.transport span').textContent(), 'Raise Level to hear')
    assert.equal(await audition.getByLabel('Edit value · Level').count(), 1)
    assert.match(await panel.locator('.credit').textContent(),/Amos 9:13/)
    const total = await page.evaluate(()=>window.model.controls.audioScriptureCut[2]+1)
    assert.ok(total>=24)
    assert.equal(await collection.inputValue(),'5')
    assert.equal(await mode.inputValue(),'0')
    const selected = () => panel.locator('.cut input').evaluateAll(rows=>rows.map(row=>row.value))
    const passages = await selected()
    await collection.selectOption('0')
    const paths = await panel.locator('.cut path').evaluateAll(nodes => nodes.map(x=>x.getAttribute('d')))
    assert.equal(new Set(paths).size,total)
    const expected = await panel.locator('.cut').evaluateAll(rows=>rows.filter(row=>{
      const seconds = parseFloat(row.querySelector('.duration').textContent)
      return seconds>=4 && seconds<=6
    }).map(row=>row.querySelector('input').value))
    assert.deepEqual(passages,expected)
    await collection.selectOption('5')
    const issues = await host.evaluate(async el => {
      const {model} = window
      const face = el.shadowRoot.querySelector('scripture-studio')
      const roots = face.shadowRoot
      const misses = []
      const hints = model.createHintReview()
      hints.inspect(roots)
      const bars = roots.querySelector('scripture-bars').shadowRoot
      hints.inspect(bars)
      if ([...bars.querySelectorAll('button')].some(button => !hints.description(button))) misses.push('A word without a description')
      for (const key of model.instruments.scripture.keys) {
        if (key === 'scriptureWords') {
          if (!await model.revealSetting(el,key)) misses.push(key)
          continue
        }
        const control = [...roots.querySelectorAll('flow-slider,parameter-routes')].find(n=>n.param===key)
        if (control?.shadowRoot.querySelectorAll('button[data-bit]').length !== 5) misses.push(key)
        if (!await model.revealSetting(el,key)) misses.push(key)
      }
      return [...misses,...hints.report().empty]
    })
    assert.deepEqual(issues,[])
    await page.mouse.move(1080,540)
    await page.evaluate(() => document.activeElement?.blur())
    for (const width of [247,276,300,320,375,390,448,650,670,725,812,900]) {
      await host.evaluate((el,w) => {
        el.style.width = w+'px'
        window.model.updateWindowStyle(el.style,{...el.settings,...window.model.palette(w%2?'Atari ST':'Lagoon')})
      },width)
      if (width === 650) {
        // Jump to two columns and back in one task. The previous measure
        // still belongs to the wider single column during the first paint.
        const overflow = await host.evaluate(async el => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          const bars = el.shadowRoot.querySelector('scripture-studio').shadowRoot.querySelector('scripture-bars')
          const sheet = bars.shadowRoot.querySelector('.sheet')
          const wide = sheet.clientWidth
          el.style.width = '670px'
          const narrow = sheet.clientWidth
          const excess = sheet.scrollWidth - narrow
          el.style.width = '650px'
          return { wide, narrow, excess }
        })
        assert.ok(overflow.wide > overflow.narrow && overflow.narrow > 0)
        assert.ok(overflow.excess <= 1, 'Words overflow the sheet during a column change')
      }
      const dimensions = await panel.evaluate(el => {
        const nodes = [el,...el.shadowRoot.querySelectorAll('.folio,.record,.choice,.choices,.device-choice,.knobs,.steps,.lists,.note-times,beat-strip,flow-slider,.index,.times,.scale'),
          ...el.shadowRoot.querySelector('scripture-bars').shadowRoot.querySelectorAll('.bars,.sheet,.edit')]
        return [el.clientHeight,nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className||n.localName)]
      })
      const issues = await panel.locator('scripture-matrix').evaluate(async (matrix,count) => {
        const root = matrix.shadowRoot
        const height = matrix.clientHeight
        const overflow = []
        const paths = [...root.querySelectorAll('.active path,.active text,.type text')]
        for (let i = 0; i < count; i++) {
          matrix.follow(i)
          await matrix.updateComplete
          const caption = root.querySelector('.line')
          if (height !== matrix.clientHeight || caption.scrollWidth > caption.clientWidth + 1)
            overflow.push([i, height, matrix.clientHeight, caption.scrollWidth])
          if (!paths.every(el => el.isConnected)) throw Error('Replaced the letter grid')
        }
        matrix.follow(0)
        await matrix.updateComplete
        return overflow
      },total)
      assert.deepEqual(issues, [], 'Letter grid moves at ' + width)
      if (shots) console.log('SCRIPTURE',width,dimensions)
      assert.deepEqual(dimensions[1],[], 'Overflows at '+width)
      if ([247,276,390,650,725,900].includes(width)) await photo(width)
    }
    await checkBars(page, host, panel, set, photo)
    const matrix = panel.locator('scripture-matrix')
    const line = matrix.locator('.line')
    const lit = matrix.locator('.active text')
    await line.locator('[data-index="2"]').click()
    assert.equal(await lit.textContent(),'MOUNTAINS')
    await line.press('ArrowRight')
    assert.equal(await lit.textContent(),'SHALL')
    await line.press('End')
    assert.equal(await lit.textContent(),'MELT')
    await line.press('Home')
    assert.equal(await lit.textContent(),'AND')
    await line.press('Escape')
    assert.equal(await lit.textContent(),'SWEETWINE')
    const start = panel.getByRole('slider',{name:'Start delay'})
    await mode.selectOption('1')
    assert.equal(await start.isDisabled(),false)
    for (const name of ['Pause','Variation','Scatter'])
      assert.equal(await panel.getByRole('slider',{name,exact:true}).isDisabled(),true)
    await panel.getByLabel('Edit value · Start delay').click()
    const delay = panel.getByLabel('Exact value · Start delay')
    await delay.fill('1.2')
    await delay.press('Enter')
    const timing = panel.locator('.voice h4 span')
    assert.equal(await timing.textContent(),'Finish · 9.11 s')
    const pitch = panel.getByRole('slider',{name:'Pitch',exact:true})
    await pitch.press('Home')
    assert.equal(await panel.locator('.time').textContent(),'9.80 s')
    assert.equal(await timing.textContent(),'Finish · 14.01 s')
    await mode.selectOption('2')
    assert.equal(await timing.textContent(),'Cue length · 12.81 s')
    assert.equal(await start.isDisabled(),true)
    const cue = panel.getByRole('slider',{name:'Cue ↑ 50%'})
    await cue.press('ArrowRight')
    assert.equal(await host.evaluate(el=>el.settings.audioScriptureCue),1)
    const mapCue = panel.getByRole('button',{name:'Sidechain · Cue ↑ 50%'})
    await toggleSidechain(mapCue, 'audioScriptureCue')
    assert.equal(await mapCue.getAttribute('aria-pressed'),'true')
    await toggleSidechain(mapCue, 'audioScriptureCue')
    await collection.selectOption('3')
    assert.ok(await panel.locator('.cut').count()>=2)
    await panel.getByRole('radio',{name:/All the rivers/}).check()
    assert.match(await panel.locator('.credit').textContent(),/Ecclesiastes 1:7/)
    await preset.selectOption('Lectern')
    assert.equal(await timing.textContent(),'Cue length · 3.08 s')
    assert.equal(await panel.getByLabel('Echo width · right').isDisabled(),true)
    assert.equal(await host.evaluate(el=>window.model.instrumentEntry('audioScriptureAttack',el.settings).focus),'audioScriptureWet')
    await preset.selectOption('Cathedral')
    assert.deepEqual(await host.evaluate(el=>{
      const s = el.settings
      return [s.audioScriptureCut,s.audioScriptureCollection,s.audioScripture>0,s.audioLevel,s.audioScriptureWidth,
        s.audioScriptureMode,s.audioScriptureLead,s.audioScriptureCue]
    }),[23,3,true,62,146,2,1.2,1])
    await set({ audioScripture: 0 })
    await mode.selectOption('0')
    await start.press('Home')
    await cue.press('Home')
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
    assert.ok(await panel.locator('.cut').count()>=9)
    await panel.getByRole('radio',{name:/Let there be light/}).check()
    await panel.locator('input[name=phrase]:checked').press('ArrowDown')
    assert.equal(await host.evaluate(el=>el.settings.audioScriptureCut),16)
    await collection.selectOption('4')
    assert.equal(await panel.locator('.cut').count(),total)
    await panel.getByRole('radio',{name:/Sweet wine/}).check()
    await preset.selectOption('Night watch')
    await set({ audioScripture: 0 })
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
    await toggleSidechain(route, 'audioScriptureCut')
    assert.equal(await route.getAttribute('aria-pressed'),'true')
    await toggleSidechain(route, 'audioScriptureCut')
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
    assert.equal(await play.isDisabled(),false)
    await set({audioMixScriptureMute:1})
    assert.equal(await status.textContent(),'SCRIPTURE muted')
    assert.equal(await play.isDisabled(),true)
    await set({audioMixScriptureMute:0,audioScriptureJitter:0})
    // The 55 ms meter may already show the same word while the offline
    // context is still rendering. Sample once after each suspension before
    // comparing the displayed playhead, waveform or gate with that instant.
    const nextMeter = async () => {
      const reads = await host.evaluate(el => el.log.reads)
      await page.waitForFunction(n => document.querySelector('#scripture-test').log.reads > n, reads)
    }
    await host.evaluate(async el => {
      const ctx = new OfflineAudioContext(2,32000*25,32000)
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
    await nextMeter()
    await panel.getByText('Reading',{exact:true}).waitFor()
    assert.deepEqual(loaded,['audio/scripture/sweet-wine.mp3'])
    await panel.locator('scripture-matrix .line[data-word="4"]').waitFor()
    const active = panel.locator('scripture-matrix .lit')
    assert.deepEqual(await active.allTextContents(), ['drop'])
    assert.equal(await panel.locator('scripture-matrix .active text').textContent(), 'DROP')
    await photo('reading')
    const head = await panel.locator('.head').evaluate(n=>parseFloat(n.style.left))
    assert.ok(head>23 && head<26, `Playhead at 1.2 s was ${head}%`)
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
    const renderTo = async time => {
      await host.evaluate(async (el, at) => {
        await el.voice.ready
        const pause = el.ctx.suspend(at)
        await el.ctx.resume()
        await pause
      }, time)
      await nextMeter()
    }
    await host.evaluate(el => { el.style.width = '900px' })
    await renderTo(5.32)
    await panel.getByText(/Sweet wine in \d+ s/).waitFor()
    assert.equal(await panel.locator('.gate').textContent(),'32%')
    assert.equal(await panel.locator('.cursor').isVisible(),true)
    await photo('tail')
    await play.click()
    assert.deepEqual(await host.evaluate(el=>el.log.notes),[['Scripture',0]])
    await renderTo(5.9)
    await panel.getByText('Reading',{exact:true}).waitFor()
    assert.ok(await panel.locator('.head').evaluate(n=>parseFloat(n.style.left)<13))
    await renderTo(10.4)
    await panel.getByText(/Sweet wine in \d+ s/).waitFor()
    await panel.getByLabel('Edit value · Start delay').click()
    await delay.fill('1.2')
    await delay.press('Enter')
    await mode.selectOption('1')
    await panel.getByText('Starts in 1.2 s',{exact:true}).waitFor()
    await photo('delay')
    await renderTo(11.54)
    await host.evaluate(el=>el.voice.schedule(el.settings,el.ctx.currentTime,el.ctx.currentTime+.14))
    await renderTo(12.2)
    await panel.getByText('Reading',{exact:true}).waitFor()
    await renderTo(16.7)
    await panel.getByText('Reading complete',{exact:true}).waitFor()
    await mode.selectOption('2')
    const waiting = panel.getByText('Waiting for cue',{exact:true})
    await waiting.waitFor()
    await panel.getByLabel('Edit value · Cue ↑ 50%').click()
    const trigger = panel.getByLabel('Exact value · Cue ↑ 50%')
    await trigger.fill('49')
    await trigger.press('Enter')
    assert.equal(await host.evaluate(el=>el.voice.read().status),'waiting')
    await photo('waiting')
    await cue.press('ArrowRight')
    assert.equal(await host.evaluate(el=>el.settings.audioScriptureCue),50)
    await renderTo(17.9)
    await panel.getByText('Reading',{exact:true}).waitFor()
    await line.locator('[data-index="2"]').click()
    assert.equal(await lit.textContent(),'MOUNTAINS')
    await renderTo(18.26)
    await matrix.locator('.line[data-word="5"]').waitFor()
    assert.equal(await lit.textContent(),'SWEET')
    // The next trigger's choice must not replace the live speaker or order a file.
    await panel.getByRole('radio',{name:/In the beginning/}).check()
    assert.equal(await panel.locator('.title').textContent(),'Sweet wine')
    await renderTo(21.8)
    await waiting.waitFor()
    assert.equal(await panel.locator('.title').textContent(),'In the beginning')
    assert.equal(await panel.locator('.time').textContent(),'4.43 s')
    await cue.press('ArrowRight')
    assert.equal(await host.evaluate(el=>el.voice.read().status),'waiting')
    assert.deepEqual(loaded,['audio/scripture/sweet-wine.mp3'])
    await cue.press('Home')
    await cue.press('End')
    await renderTo(23.1)
    await panel.getByText('Reading',{exact:true}).waitFor()
    await panel.getByText('In the beginning',{exact:true}).and(panel.locator('.title')).waitFor()
    assert.deepEqual(loaded,['audio/scripture/sweet-wine.mp3','audio/scripture/beginning.mp3'])
    await photo('cue')
    await host.evaluate(el=>{el.style.display='none'})
    await page.waitForTimeout(140)
    const reads = await host.evaluate(el=>el.log.reads)
    await page.waitForTimeout(155)
    assert.equal(await host.evaluate(el=>el.log.reads),reads)
    if (shots) console.log('SCRIPTURE',total,'cuts,',passages.length,'passages,',loaded.length,'requested MP3s, no hidden reads',reads)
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

/** The words over their bars: choosing one, what it does and what is saved. */
async function checkBars(page, host, panel, set, photo) {
  const bars = panel.locator('scripture-bars')
  const word = name => bars.locator('button.word').filter({hasText:new RegExp(`^${name}$`)})
  const saved = () => host.evaluate(el => [el.settings.scriptureWords,el.settings.audioScriptureLand])
  const group = name => panel.getByRole('radiogroup',{name,exact:true})
  const timing = group('Timing').getByRole('radio',{name:'In time',exact:true})
  const cadence = group('Cadence')
  const height = await panel.evaluate(el => el.clientHeight)
  assert.equal(await timing.getAttribute('aria-checked'),'false')
  assert.equal(await word('mountains').isDisabled(),true)
  assert.match(await cadence.getAttribute('aria-description'),/Choose In time/)
  assert.equal(await panel.getByRole('slider',{name:'Cadence amount',exact:true}).isDisabled(),true)
  assert.deepEqual(await host.evaluate(el => ['audioScripturePull','scriptureWords','audioScriptureGap']
    .map(key => window.model.instrumentEntry(key,el.settings).focus)),['audioScriptureTiming','audioScriptureTiming','audioScriptureGap'])
  await bars.getByRole('button',{name:'Read in time',exact:true}).click()
  assert.equal(await timing.getAttribute('aria-checked'),'true')
  await set({audioScriptureTurns:0,audioScripturePull:100})
  assert.equal(await panel.locator('.voice h4 span').textContent(),'Pause · 1–3 bars')
  assert.equal(await panel.getByRole('slider',{name:'Pause',exact:true}).isDisabled(),true)
  assert.equal(await panel.getByRole('slider',{name:'Left',exact:true}).isDisabled(),true)
  assert.match(await panel.locator('.times').textContent(),/L · 469 ms\s+R · 625 ms/)
  const leftNote = panel.getByRole('slider', {name:'Left echo',exact:true})
  const rightNote = panel.getByRole('slider', {name:'Right echo',exact:true})
  assert.equal(await leftNote.getAttribute('aria-valuetext'), '4 in 3 beats · 469 ms')
  assert.equal(await rightNote.getAttribute('aria-valuetext'), '1 beat · 625 ms')
  await leftNote.press('End')
  assert.equal(await leftNote.getAttribute('aria-valuetext'), '2 beats · 1250 ms')
  await leftNote.press('ArrowLeft')
  await leftNote.press('ArrowLeft')
  await leftNote.press('ArrowLeft')
  assert.equal(await leftNote.getAttribute('aria-valuetext'), '4 in 3 beats · 469 ms')
  assert.equal(await panel.evaluate(el => el.clientHeight),height,'Timing moves the window')
  // Thirteen words once each, "melt" on the first beat of its row.
  assert.equal(await bars.locator('.word').count(),13)
  assert.equal(await bars.locator('.landing').textContent(),'melt')
  assert.equal(await word('melt').evaluate(el => el.offsetLeft),0)
  // The next reading can arrive together with settings that move no word.
  const turned = await bars.evaluate(async el => {
    const first = () => el.renderRoot.querySelector('button.word').textContent.trim() + el.renderRoot.querySelectorAll('button.word').length
    const seen = []
    for (const index of [1,0]) {
      el.settings = {...el.settings}
      el.follow(index)
      await el.updateComplete
      seen.push(first())
    }
    return seen
  })
  assert.equal(turned[1],'And13')
  assert.notEqual(turned[0],turned[1],'The bars keep the words of the last reading')
  const onBar = bars.getByRole('button',{name:'Land on the bar',exact:true})
  await word('melt').click()
  assert.deepEqual([await onBar.getAttribute('aria-pressed'),await onBar.isDisabled()],['true',true],'Landing word put it there')
  await word('mountains').click()
  assert.equal(await panel.locator('scripture-matrix .active text').textContent(),'MOUNTAINS')
  await bars.getByRole('button',{name:'Repeat',exact:true}).click()
  assert.deepEqual(await saved(),['AAB',1])
  assert.equal(await bars.locator('.word',{hasText:'mountains'}).count(),2)
  await word('mountains').press('ArrowRight')
  assert.equal(await bars.locator('strong').textContent(),'shall')
  // The next key has to start from the word on show.
  const focused = () => bars.evaluate(el => el.renderRoot.activeElement?.textContent.trim())
  assert.equal(await focused(),'shall')
  for (const [key,name] of [['ArrowRight','drop'],['ArrowRight','sweet'],['ArrowLeft','drop'],['ArrowLeft','shall']]) {
    await page.keyboard.press(key)
    assert.deepEqual([await focused(),await bars.locator('strong').textContent()],[name,name],key)
  }
  // Choosing a chosen word again goes on from Play to Repeat to Rest.
  await word('shall').first().click()
  await word('shall').first().click()
  assert.deepEqual(await saved(),['AABg',1])
  assert.equal(await word('shall').first().evaluate(el => el.classList.contains('rest')),true)
  await panel.locator('scripture-matrix [data-index="5"]').click()
  assert.equal(await bars.locator('strong').textContent(),'sweet')
  await onBar.click()
  assert.deepEqual([await onBar.getAttribute('aria-pressed'),await onBar.isDisabled()],['true',false])
  assert.deepEqual(await saved(),['AGBg',2])
  assert.equal(await bars.locator('.landing').textContent(),'sweet')
  assert.equal(await group('Landing word').getByRole('radio',{name:'Picked word'}).getAttribute('aria-checked'),'true')
  await photo('bars')
  assert.equal(await panel.evaluate(el => el.clientHeight),height,'Editing moves the window')
  await bars.getByRole('button',{name:'Reset words',exact:true}).click()
  assert.deepEqual(await saved(),['',2])
  await cadence.getByRole('radio', {name:'Call and answer',exact:true}).click()
  assert.equal(await host.evaluate(el => el.settings.audioScriptureCadence),4)
  await panel.getByLabel('SCRIPTURE preset').selectOption('Night watch')
  assert.equal(await timing.getAttribute('aria-checked'),'false')
  await page.evaluate(() => document.activeElement?.blur())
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
    const soundscape = launcher.getByRole('group', { name: 'Soundscape', exact: true })
    const ids = await soundscape.getByRole('option').evaluateAll(rows => rows.map(row => row.dataset.app))
    assert.equal(ids[ids.indexOf('scripture') - 1], 'apollo')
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
