import assert from 'node:assert/strict'
import { waitForDesk } from './empty-desk.mjs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Use real installed pages, including on browsers without a native registry.
// The observer calls exactly the tool objects handed to the browser.
async function withRegistry(browser, folder, checks) {
  const page = await browser.newPage({ offline:true, viewport:{width:360,height:780},hasTouch:true })
  const errors=[]
  page.on('pageerror', e=>errors.push(e.message))
  await page.addInitScript(()=>{
    window.registered = new Map()
    window.offered = new Set()
    Object.defineProperty(navigator, 'gpu', {value:undefined})
    Object.defineProperty(window, 'toolManager',{configurable:true,value:{
      registerTool(tool,{signal}){
        if(window.registered.has(tool.name)) throw Error('Duplicate registration')
        window.registered.set(tool.name,tool)
        window.offered.add(signal)
      },
      unregisterTool(name){window.registered.delete(name)},
    }})
  })
  const enter = async(name,prefix,min)=>{
    await page.goto(pathToFileURL(resolve(folder,name+'.html')).href)
    if (name === 'waterfallmusic') await waitForDesk(page)
    await page.waitForFunction(()=>window.waterfallAutomation && window.registered.size)
    const titles=await page.evaluate(()=>{
      const list=window.waterfallAutomation.list()
      return list.map(item=>{
        const actual=window.registered.get(item.name).naturalLanguageProperties
        if(actual.title!==item.title||!actual.description||actual.inputSchema.additionalProperties!==false)
          throw Error('Incomplete tool '+item.name)
        return item.name
      })
    })
    assert.ok(titles.length>=min, name+' tool count '+titles.length)
    assert.ok(titles.every(t=>t.startsWith(prefix+'_')))
    const connected = await page.evaluate(async () => {
      const client = window.waterfallAutomation.waterfallScript
      const session = client.session()
      await session.run('let saved = 17')
      const report = await session.run('saved + 1')
      const isolated = await client.session().run('saved').then(()=>false,()=>true)
      return { names:client.commands.map(c=>c.name), value:report.value, isolated }
    })
    assert.deepEqual(connected,{names:titles.map(id=>id.slice(prefix.length+1)),value:18,isolated:true})
    const request=(id,args={})=>page.evaluate(([name,input])=>window.registered.get(name).execute(input),[prefix+'_'+id,args])
    const run=async(id,args)=>{
      const result=await request(id,args)
      assert.equal(result.error,undefined, id+' · '+result.error)
      return result.result
    }
    const script=async source=>(await run('run_script',{source})).result
    // A tool listing alone cannot tell us whether the script adapter has
    // drifted. Exercise every advertised signature through the real host.
    const verbs = JSON.parse(await script('help()'))
    assert.ok(verbs.length > 0)
    assert.equal(new Set(verbs).size, verbs.length)
    for (const verb of verbs) {
      // Commands are add_device, layouts are splitView, as in WaterfallSim.
      assert.match(verb,/^[a-z][a-zA-Z0-9_]*$/)
      assert.ok((await script('help("' + verb + '")')).length > 8, name + ' · ' + verb)
    }
    for (const title of titles) {
      const id = title.slice(prefix.length+1)
      const pageOnly = prefix === 'music' && ['capture_pad','read_song','open_song','swap_song','find_apps'].includes(id)
      if (!pageOnly && !['run_script','transport','set_app','list_apps'].includes(id))
        assert.ok(verbs.includes(id), 'Missing WaterfallScript command for ' + title)
      assert.ok((await request(id,{unexpected:true})).error, 'Undeclared argument accepted by ' + title)
    }
    assert.ok((await request('run_script',{source:'document.body'})).error)
    return {run,request,script}
  }
  try {
    await checks(page,enter)
    assert.deepEqual(errors,[])
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
    assert.ok(await page.evaluate(()=>!!window.waterfallAutomation&&window.registered.size>0))
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')))
    assert.ok(await page.evaluate(()=>!window.waterfallAutomation&&window.registered.size===0&&
      Array.from(window.offered).every(signal=>signal.aborted)))
  } finally {
    await page.close()
  }
}

async function submit(page,source) {
  const launcher=page.getByRole('button',{name:'WaterfallScript',exact:true})
  const target=await launcher.boundingBox()
  assert.ok(target && target.width>=44 && target.height>=44, 'Script button touch target ' + JSON.stringify(target))
  await launcher.click()
  const dialog=page.getByRole('dialog',{name:'WaterfallScript'})
  const input=dialog.getByRole('textbox')
  await input.fill(source)
  await dialog.getByRole('button',{name:'Run',exact:true}).click()
  const result=await dialog.getByRole('status').innerText()
  assert.doesNotMatch(result,/Error|Line \d+, column/)
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await dialog.getByRole('button',{name:'Close',exact:true}).click()
  return result
}

async function clips(page,api) {
  const {run,request,script}=api
  const read=()=>page.getByLabel('Track 1 Level',{exact:true}).inputValue()
  await run('mix_clip',{track:1,level:58,pan:-5})
  assert.equal(await read(),'58')
  await script('mix_clip({track:1,level:31})')
  assert.equal(await read(),'31')
  await run('clip_history',{track:1,direction:'undo'})
  assert.equal(await read(),'58')
  await run('apply_eq',{track:1,name:'Wide banks'})
  await script('tune_eq({track:1,values:{audioEqTrim:-3}})')
  assert.equal((await run('clip_eq',{track:1})).audioEqTrim,-3)
  assert.ok((await request('tune_eq',{track:1,values:{audioEqTrim:0,unknown:4}})).error)
  assert.equal((await run('clip_eq',{track:1})).audioEqTrim,-3)
  assert.equal((await run('clips')).tracks[1].level,40)
  assert.ok((await request('clip_playback',{action:'play'})).error)
}

export async function coreAutomationChecks(browser,folder){
  await withRegistry(browser,folder,async(page,enter)=>{
    const gradient=await enter('controls','gradient',7)
    await gradient.run('pair',{name:'Lagoon'})
    await submit(page,'edit({midpoint:33,angle:90})')
    assert.match(await page.locator('#css').innerText(),/90deg, #2843ef, 33%/)
    assert.equal((await gradient.run('design')).midpoint,33)
    assert.ok((await gradient.request('edit',{midpoint:5,start:'badcolor'})).error)
    assert.equal((await gradient.run('design')).midpoint,33)
    await gradient.script('swap()')
    assert.equal((await gradient.run('design')).end,'#2843ef')

    const notes=await enter('notes','daybook',8)
    await notes.run('select_note',{note:'ideas'})
    await page.locator('#editor').fill('Local words')
    await notes.script('append({note:"ideas",text:"."})')
    assert.equal(await page.locator('#editor').inputValue(),'Local words.')
    assert.doesNotMatch(JSON.stringify(await notes.run('history')),/Local words/)
    await submit(page,'undo()')
    assert.equal(await page.locator('#editor').inputValue(),'Local words')
    await notes.run('redo')
    assert.equal(await page.locator('#editor').inputValue(),'Local words.')
    assert.ok((await notes.request('append',{note:'list',text:'wrong tab'})).error)
    assert.ok((await notes.request('visit',{revision:99999})).error)
    assert.equal(await page.locator('#editor').inputValue(),'Local words.')

    const duet=await enter('mixer','duet',10)
    await clips(page,duet)
    await submit(page,'mix_clip({track:1,pan:60})')
    assert.equal((await duet.run('clips')).tracks[0].pan,60)

    const pad=await enter('input','pad',5)
    await submit(page,'dead_zone({percent:23})')
    assert.equal(await page.locator('#zone').inputValue(),'23')
    const quiet=await pad.run('simulate',{x:0.12,y:0})
    assert.deepEqual(quiet.active,{})
    const pressed=await pad.run('simulate',{x:1,y:0,pressed:true})
    assert.equal(pressed.active['pad:b0'],1)
    await pad.script('stop()')
    assert.equal((await pad.run('calibration')).live,false)
  })
  console.log('Passed installed editor, WebMCP and WaterfallScript checks for all four Core examples')
}

export async function phosphorAutomationChecks(browser,folder) {
  await withRegistry(browser,folder,async(page,enter)=>{
    const p=await enter('phosphor','phosphor',6)
    await page.locator('#play:enabled').waitFor()
    const before=await p.run('picture')
    assert.ok((await p.run('catalog')).looks.includes('Split geode'))
    await submit(page,'look({name:"Split geode"})\nresponse({model:"Ricochet",strength:92})')
    const active=await p.run('picture')
    assert.equal(active.look,'Split geode')
    assert.equal(active.model,'Ricochet')
    assert.equal(active.strength,92)
    assert.ok((await p.request('sculpt',{drift:101})).error)
    assert.deepEqual(await p.run('picture'),active)
    await page.getByRole('button',{name:'Undo',exact:true}).click()
    assert.deepEqual(await p.run('picture'),before)
    assert.equal(await page.getByRole('button',{name:'Play',exact:true}).count(),1)
  })
}

export async function studioAutomationChecks(browser,folder) {
  await phosphorAutomationChecks(browser,folder)
  await withRegistry(browser,folder,async(page,enter)=>{
    const video=await enter('video','video',8)
    assert.match(await video.script('help("adjust","vtMosaic")'),/maximum/)
    await video.run('apply_look',{name:'Clean'})
    await submit(page,'adjust({vtFeedback:35,vtMosaic:71})')
    assert.equal(await page.getByLabel('Mosaic',{exact:true}).inputValue(),'71')
    assert.ok((await video.request('adjust',{vtFeedback:7,vtMosaic:2000})).error)
    assert.equal((await video.run('signal')).values.vtFeedback,35)
    assert.equal((await video.run('signal')).running,false)

    const viewer=await enter('waterfall','waterfall',6)
    await page.getByText(/WebGPU is unavailable/).waitFor()
    const next=(await viewer.run('catalog')).items[1]
    await viewer.script('choose({scene:2})')
    assert.equal(await page.locator('h2').innerText(),next.name)
    await submit(page,'navigate({direction:"previous"})')
    assert.equal((await viewer.run('scene')).scene,1)
    assert.ok((await viewer.request('step')).error)

    const duet=await enter('duet','duet',10)
    await clips(page,duet)
    await page.getByRole('button',{name:'Apps',exact:true}).click()
    const scriptItem=page.getByRole('dialog',{name:'Apps'}).getByRole('button',{name:/WaterfallScript/})
    assert.match(await scriptItem.innerText(), /Control clips and EQ/)
    await scriptItem.click()
    await page.locator('#desktop-script').getByRole('button',{name:'Run',exact:true}).click()
    assert.match(await page.locator('#desktop-script').getByRole('status').innerText(),/tracks/)

    await page.setViewportSize({width:1280,height:800})
    // The Music host keeps the score, sampler and controller tools. Only
    // Duet exposes clip and EQ commands to WebMCP and WaterfallScript.
    const {run,request,script}=await enter('waterfallmusic','music',102)
    const local=source=>page.evaluate(s=>window.waterfallMusic.script.run(s),source)
    assert.equal((await run('get_status')).tempo,120)
    assert.equal('midiOutput' in await run('get_status'), false)
    assert.equal((await run('get_channels')).length,16)
    await run('set_clock',{tempo:132,length:24,swing:35})
    assert.equal(await local('clock().swing'),'35')
    const clock = await page.evaluate(async () => {
      const client = window.waterfallMusic.automation.waterfallScript
      return (await client.session().run('clock()')).value
    })
    assert.deepEqual(clock,{tempo:132,length:24,swing:35})
    assert.ok((await request('set_clock',{tempo:134,swing:51})).error)
    assert.equal((await run('get_status')).tempo,132)
    await run('set_track',{track:16,channel:14,transpose:2})
    await run('set_channel',{channel:14,pan:91,volume:102})
    await run('set_step',{track:16,step:24,note:61,velocity:110,gate:70})
    assert.equal(await local('channel(14).pan'),'91')
    assert.equal(await local('track(16).channel'),'14')
    await run('set_effects',{track:16,gateScale:40})
    await run('set_pattern',{track:16,division:8})
    assert.ok((await request('set_pattern',{track:16,swing:35})).error)
    await run('set_lane',{track:16,lane:1,layered:true,values:Array(24).fill(41)})
    const row=await run('get_track',{track:16})
    assert.equal(row.pattern.lanes[0].values[21],41)
    assert.equal(row.effects.gateScale,40)
    assert.equal(row.steps[23].velocity,110)
    assert.equal(await script('step(16,24).velocity'),'110')
    assert.ok((await request('run_script',{source:'step(16,24,{velocity:9});channel(17)'})).error)
    assert.equal(await local('step(16,24).velocity'),'110')
    await run('set_input',{bus:'Wf33',channel:14})
    assert.equal(await local('receive("Wf33")'),'14')
    await run('modulate',{key:'audioWf33X',source:'SC',enabled:true})
    assert.equal(await local('route("audioWf33X","SC")'),'true')
    await run('set_tuning',{hz:442})
    assert.equal(await local('tuning()'),'442')
    await run('repeat',{loop:true})
    assert.equal(await local('loop()'),'true')
    await run('cue',{seconds:0.25})
    assert.equal(await local('position()'),'0.25')
    assert.equal((await run('transport',{action:'stop'})).position,0)
    const matches=await run('find_dials',{search:'@studio.audioWf33X'})
    assert.ok(matches.items.some(item=>item.id==='@studio.audioWf33X'))
    assert.ok((await run('find_dials')).count>20000)
    await run('set_dial',{id:'@studio.audioWf33X',value:39})
    assert.equal(await local('get("audioWf33X")'),'39')
    assert.ok((await request('set_dial',{id:'@midi1.volume',value:128})).error)
    assert.match(await script('help("set_channel","volume")'),/minimum/)
    await script('set_channel({channel:1,volume:45})')
    assert.equal((await run('get_channels'))[0].volume,45)
    assert.equal((await run('find_dials',{search:'@track1.level'})).count,0)
    assert.ok((await request('set_dial',{id:'@track1.level',value:45})).error)
    const tools = await page.evaluate(() => Array.from(window.registered.keys()))
    const verbs=JSON.parse(await script('help()'))
    for(const name of ['load_bank','load_sound','sample_banks','bank_sounds','clips','mix_clip',
      'clip_eq','eq_presets','apply_eq','tune_eq','sampler_history','clip_history','cue_clip','clip_playback']) {
      assert.ok(!tools.includes('music_'+name),name)
      assert.ok(!verbs.includes(name),name)
    }
    assert.ok((await request('run_script',{source:'mix_clip({track:1,level:45})'})).error)
    assert.ok((await request('run_script',{source:'load_bank({bank:"dust-circuit"})'})).error)
    assert.deepEqual(await run('pad_source',{pad:1}),{settings:null})
    await script('route_sampler({channel:14,keyPad:0,baseNote:45})')
    assert.equal((await run('sampler_bank')).baseNote,45)
    assert.ok((await request('run_script',{source:'channel(14,{pan:88}); route_sampler({channel:3})'})).error)
    assert.equal((await run('sampler_bank')).channel,14)
    assert.equal(await local('channel(14).pan'),'91')
    const revision=(await run('bindings')).revision
    const edits=['key:j','pad:b9','midi:1:4:cc74'].map(source=>({action:'set',source,target:'+@midi1.volume',mode:'Absolute'}))
    await run('edit_bindings',{revision,edits})
    assert.ok((await request('edit_bindings',{revision,edits})).error)
    const links=await run('bindings',{search:'+@midi1.volume'})
    for(const {source} of edits) assert.ok(links.items.some(row=>row.source===source))
    const apps=await run('list_apps')
    assert.ok(apps.some(a=>a.id==='script'))
    // The global branching history has its own window, independent of Duet.
    assert.ok(apps.some(a=>a.id==='history'))
    assert.ok((await run('find_commands',{search:'@open.history'})).count>0)
    assert.deepEqual(await run('set_app',{id:'history',open:true}),{id:'history',open:true})
    await page.locator('#desktop-history music-history').waitFor()
    assert.deepEqual(await run('set_app',{id:'history',open:false}),{id:'history',open:false})
    for(const id of ['clips','eq']) {
      assert.ok(!apps.some(a=>a.id===id),id)
      assert.equal((await run('find_commands',{search:'@open.'+id})).count,0)
      assert.ok((await request('set_app',{id,open:true})).error)
    }
    await run('set_app',{id:'script',open:true})
    await page.locator('#desktop-script').waitFor()
    await run('set_app',{id:'script',open:false})
    assert.ok((await request('set_app',{id:'bogus',open:true})).error)
    const {json}=await run('read_song')
    await run('set_clock',{tempo:144,bars:4,unit:8,length:12})
    const branch=(await run('read_history')).at
    await run('open_song',{json})
    assert.equal((await run('get_status')).tempo,132)
    await run('go_to_step',{step:branch})
    assert.equal((await run('get_status')).tempo,144)
    await page.evaluate(()=>window.waterfallMusic.close())
    assert.equal(await page.evaluate(()=>window.registered.size),0)
    // Switch to a second host to check page ownership and teardown.
    const map=await enter('map','map',27)
    assert.equal((await map.run('list_kinds')).kinds.length,7)
    await map.script('generate({kind:"stars",seed:17})')
    assert.equal((await map.run('get_status')).kind,'stars')
  })
  console.log('Passed installed WebMCP and WaterfallScript checks for Phosphor, Signal desk, waterfall viewer, Duet, WaterfallMusic and MapSimulator')
}
