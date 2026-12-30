import {instrument,setup,run,prepare,code,refs} from './compare-base.mjs'
import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
const bundle=await code(refs.pr)
const next=await code(null)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-gpu','--disable-dev-shm-usage','--disk-cache-size=1']})
console.log('Browser',browser.version())
try {
for(const test of ['baseline','next','flat','customBase','customFlat','custom']){
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 page.on('pageerror',e=>console.log('ERROR',e.message))
 await page.route('**/*',route=>route.request().url()==='https://cascade.test/'?route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0;background:#14252e"><main></main></body>'}):route.abort())
 await page.goto('https://cascade.test/')
 await page.evaluate(instrument)
 await page.addScriptTag({content:test==='baseline'||test==='customBase'?bundle:next})
 await page.evaluate(setup)
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Performance.enable')
 const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
 if(test=='resize')await page.evaluate(prepare,'stack')
 const target=['stack','resize'].includes(test)?test:'mixer'
 await page.evaluate(prepare,target)
 const counts=await page.evaluate(async test=>{
   const mixer=root.querySelector('#mixer')
   const bank=mixer.querySelector('sound-mixer').shadowRoot
   const tally={}
   const stripBank=bank.querySelector('.console')
   if(test==='customFlat'||test==='flat')stripBank.style.willChange='auto'
   let n=0
   const walk=node=>{
     for(const d of node.querySelectorAll('pad-dial')){
       if(test.startsWith('custom')) d.value=-43.2+(n++)*.3
       tally[d.value]=(tally[d.value]||0)+1
     }
     for(const el of node.querySelectorAll('*'))if(el.shadowRoot)walk(el.shadowRoot)
   }
   walk(stripBank)
   await waitFrames(6)
   for(const k in window.counts)window.counts[k]=0
   return tally
 },test)
 let layers=[]
 cdp.on('LayerTree.layerTreeDidChange',({layers:l})=>{layers=l||layers})
 await cdp.send('DOM.enable')
 await cdp.send('LayerTree.enable')
 await page.evaluate(()=>waitFrames(3))
 const reasons={}
 for(const layer of layers){
   const info=await cdp.send('LayerTree.compositingReasons',{layerId:layer.layerId}).catch(()=>null)
   const keys=info?.compositingReasonIds?.join('+')??'unknown'
   reasons[keys]=(reasons[keys]||0)+1
 }
 await cdp.send('LayerTree.disable')
 await cdp.send('DOM.disable')
 const ev=[]
 cdp.on('Tracing.dataCollected', ({value})=>ev.push(...value))
 await cdp.send('Tracing.start',{categories:'devtools.timeline,v8.execute,blink.user_timing,disabled-by-default-devtools.timeline',options:'record-as-much-as-possible',transferMode:'ReportEvents'})
 const before=await metrics()
 const row=await page.evaluate(run,['still','style','translate','shift3d','matrix','translatehint','animate'].includes(test)?test:target)
 const after=await metrics()
 const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
 await cdp.send('Tracing.end')
 await done
 const m={}
 for(const key of ['LayoutCount','RecalcStyleCount','LayoutDuration','ScriptDuration','RecalcStyleDuration','ThreadTime','TaskDuration'])m[key]=Math.round(100*(after[key]-before[key])*(key.endsWith('Count')?1:1000))/100
 console.log(JSON.stringify({test,reasons,counts,...row,...m}))
 await page.close()
 await writeFile('.cache/recheck-125/dial-'+test+'.json.gz',gzipSync(JSON.stringify({traceEvents:ev}),{level:1}))
}
}finally{await browser.close()}


