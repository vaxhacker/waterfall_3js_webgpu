// Paired Mr. Stokes render and timing checks. Run from the checkout root.
// CASCADE_DAWN=... node tests/lab-capture.mjs --out=../artifacts --case=eddy,modal,floor,wake,mist,sheet
// --same disables both sides. --order=on,off reverses which variant starts.
// --isolate holds all supporting effects fixed and toggles only the named study control.
// --close frames the landing plume and lower sheet, and dials the wake to 40%.
// Each draw waits for completion. Timings exclude readback and image encoding.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { showcase, studyInputs } from './lab-showcase.mjs'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { nativeGpu } from './native-gpu.mjs'
import { frameStudy } from './render-pass-study.mjs'
import { bundle, materials, png, readFrame } from './lab-capture-fixture.mjs'

const option = (key, fallback) =>
  process.argv.find(a => a.startsWith('--' + key + '='))?.slice(key.length + 3) ?? fallback
const flag = key => process.argv.includes('--' + key)
const width = Number(option('width', 832)), height = width * 9 / 16
const frames = Number(option('frames', 60)), warm = Number(option('warm', 24))
const burst = Number(option('burst', 4)), side = Number(option('side', 1024))
const order = option('order', 'off,on')
const cases = option('case', 'eddy,modal,floor,wake,mist,sheet').split(',')
const quality = option('quality', 'High')
const patch = JSON.parse(option('patch', '{}'))
const dir = resolve(option('out', '.cache/lab-capture'))
assert(width >= 128 && width <= 3840 && width % 64 === 0 && [512,1024,2048].includes(side))
assert(Number.isInteger(frames) && frames > 0 && Number.isInteger(warm) && warm >= 0)
assert(Number.isInteger(burst) && burst >= 0)
assert(['off,on', 'on,off'].includes(order) && ['High','Low','Ultra'].includes(quality))
await mkdir(dir, { recursive: true })
const m = await bundle(dir)
const { controls, dye, eddy } = studyInputs(m.dyeRecipes.Kingfisher, quality)
const experiments = {
  ...showcase(eddy),
  eddy: ['labEddy', 1, 2, eddy],
  modal: ['labEddy', 2, 2, eddy],
  floor: ['labFloor', 1, 3, { ...dye, hardFloor: true, floorDrain: 0, floorRelief: 12, frameRadius: 7.2 }],
  wake: ['labWake', 1, 3, {
    space: 'Gorge', pattern: 'None', rockSpray: 1, rocks: '2BA', current: 1.2, foamCurl: .4,
    foamLife: 5, foamDrift: 1.4, foamFeed: 1.5, lip: 1.4,
    frameX: -1, frameY: .3, frameZ: 1.5, framePitch: 60, frameRadius: 6.5,
  }],
  mist: ['labMist', 1, .1, {
    realPlume: 1.35, realVeil: 0, realPuffs: 1, mist: 40, flow: 13, plumeHeight: 1.25,
    plumeSpread: 1.25, impactMist: 0, mistfall: 0,
    frameY: .8, frameZ: -.8, framePitch: 7, frameYaw: 39, frameRadius: 5,
  }],
  sheet: ['labSheet', 1, .5, {
    look: 'Photorealistic', lip: 1.1, fallFlutter: 1, breakup: 1.05, fallChunks: 1.1,
    airPath: .92, airPockets: 1.28,
    frameX: -.72, frameY: 3.7, frameZ: -1.8, frameYaw: 9, framePitch: 0, frameRadius: 8.5,
  }],
}
const close = {
  wake: { value: .4 },
  mist: { pre: 1.5, settings: {
    bankGuard: 0, frameYaw: 22, framePitch: 6, frameRadius: 4.2, frameY: .7, foam: 25, realPlume: 2,
  } },
  sheet: { pre: .5, settings: {
    mist: 0, flow: 6.5, jetAir: 46, frameY: 3.25, frameRadius: 6.7, frameYaw: 18,
  } },
}
function config(name) {
  assert(Object.hasOwn(experiments,name), name)
  const [key, value, pre, settings, extras] = experiments[name]
  const detail = flag('close') ? close[name] : undefined
  const overrides = { ...controls, ...settings, ...detail?.settings, ...patch }
  const before = Math.round(60 * Number(option('pre', detail?.pre ?? pre)))
  assert(Number.isInteger(before) && before >= 0)
  const base = m.preset(0)
  for (const k of Object.keys(overrides)) assert(k in base, 'Unknown setting ' + k)
  return { key, extras, value: flag('same') ? 0 : (detail?.value ?? value), before, overrides }
}
const plans = cases.map(config)
if (flag('list')) {
  console.log(JSON.stringify({width,height,frames,warm,side,order,cases,plans},null,2))
} else {
  await main()
}

function summary(rows) {
  const stats = {}
  for (const key of ['elapsedMs','cpuMs','prepareMs','gpuMs']) {
    const values = rows.map(r => r[key]).filter(Number.isFinite).sort((a,b) => a-b)
    const n = values.length
    if (n) stats[key] = { n, median: (values[(n-1)>>1]+values[n>>1])/2, p95: values[Math.ceil(.95*n)-1] }
  }
  return stats
}
function changes(a,b) {
  let sum=0, max=0, pixels=0, visible=0
  for(let i=0; i<a.length; i+=4) {
    let d=0
    for(let c=i; c<i+3; c++){
      const x=Math.abs(a[c]-b[c])
      sum+=x
      d=Math.max(x,d)
    }
    max=Math.max(max,d)
    pixels+=Number(d>0)
    visible+=Number(d>=8)
  }
  return {rgbMAE:sum/(3*width*height),max,pixels,atLeast8:visible}
}

async function main() {
  assert(process.env.CASCADE_DAWN,'Provide CASCADE_DAWN')
  const {gpu,globals}=nativeGpu(process.platform==='linux'?['backend=vulkan']:[])
  Object.assign(globalThis,globals)
  const adapter=await gpu.requestAdapter()
  assert(adapter, 'No WebGPU adapter')
  const timestamps=!flag('no-timestamps') && adapter.features.has('timestamp-query')
  const hardware={vendor:adapter.info?.vendor, architecture:adapter.info?.architecture,
    device:adapter.info?.device, description:adapter.info?.description, fallback:adapter.info?.isFallbackAdapter}
  console.log({hardware,timestamps,width,height,frames,warm,burst,side,order,cases})
  const device=await adapter.requestDevice({requiredFeatures:timestamps?['timestamp-query']:[]})
  const errors=[]
  device.addEventListener('uncapturederror',e=>{errors.push(e.error.message);console.error(e.error.message)})
  const {atlas,sky}=await materials(m,device,dir,side)
  const readback=device.createBuffer({size:width*height*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  const study=timestamps?frameStudy(device):undefined
  const players=['off','on'].map(label=>{
    study?.begin()
    const renderer=new m.Renderer(device,'rgba8unorm',atlas,m.preset(0))
    renderer.finishTrees=true
    const output=device.createTexture({size:[width,height],format:'rgba8unorm',
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
    return {label,renderer,output}
  })
  try {
    for (const [idx,name] of cases.entries()) {
      const plan=plans[idx]
      const base={...m.preset(0),...plan.overrides}
      console.log('Preparing', name, plan.key, plan.value)
      study?.begin()
      await m.streams.get(atlas).prepareBed(base.bed)
      const start=order==='off,on'?0:1
      const pair=players.map((player,slot)=>{
        const fields={...plan.extras, [plan.key]:plan.value}
        if(!slot || flag('same')) {
          if(flag('isolate')) fields[plan.key]=0
          else for (const k of Object.keys(fields)) fields[k]=0
        }
        const scene={...base,...fields}
        const stage=new m.Stage()
        const {renderer}=player
        stage.attach(renderer)
        stage.fixedRays=true
        renderer.clear()
        const {sim,camera}=stage
        camera.frame(scene)
        camera.reducedMotion=true
        camera.arrival=scene.settle
        const detector=new m.Sidechain(()=>undefined)
        return {...player,stage,sim,camera,detector,scene,fields,raw:[]}
      })
      // A single encoder keeps the two views synchronized, including on seek.
      // Stack each pair vertically. The web player crops the two halves.
      const film=flag('film')?spawn('ffmpeg',[
        '-nostdin','-n','-loglevel','error','-threads','1','-f','rawvideo','-pixel_format','rgba',
        '-video_size',width+'x'+(height*2),'-framerate','30','-i','pipe:0','-filter_threads','1',
        '-c:v','libx264','-preset','veryfast','-crf','14','-threads','1','-an','-pix_fmt','yuv420p',
        '-movflags','+faststart',join(dir,name+'.mp4'),
      ], {stdio:['pipe','inherit','inherit']}):null
      const exit=film && once(film,'close')
      const images=[]
      async function draw(player, ticks, timing, capture) {
        const {renderer,stage,camera,sim,scene,detector,output}=player
        study?.begin()
        const t0=performance.now()
        const s=m.liveSettings(scene,sim,detector)
        Object.assign(s,player.fields) // Pin the six study controls after modulation.
        detector.syncWater(sim,s)
        renderer.syncTerrain(s,sim)
        detector.observeArea(s,sim,camera.camera)
        const dt=ticks/120
        const steps=m.advanceLive(sim,dt,scene,s,detector)
        camera.update(width/height,s.fov,0,s,sim.terrain,sim)
        const prepared=performance.now()
        stage.draw(output,s,steps,dt,0)
        const submitted=performance.now()
        await device.queue.onSubmittedWorkDone()
        const done=performance.now()
        assert.equal(steps,ticks)
        if (renderer.looks.busy) await renderer.looks.pending
        if (timing) {
          const gpu=await study?.read()
          player.raw.push({frame:Math.round(sim.time*60),prepareMs:prepared-t0,cpuMs:submitted-t0,
            elapsedMs:done-t0,gpuMs:gpu?.frame,passes:gpu})
        }
        assert.deepEqual(errors,[])
        if(capture) return readFrame(device,output,readback)
      }
      try {
        let serial=0
        async function step(ticks,timing,capture){
          const first=(start+serial++)%2
          const result=[]
          for(const slot of [first,1-first]) result[slot]=await draw(pair[slot],ticks,timing,capture)
          const [a,b]=pair
          assert.equal(a.sim.time,b.sim.time)
          assert.deepEqual(a.camera.vp.elements,b.camera.vp.elements,'Unmatched camera')
          if(capture){
            const frame=Math.round(a.sim.time*60)
            if(film){
              for(const pixels of result) if(!film.stdin.write(pixels)) await once(film.stdin,'drain')
              if(images.length && !flag('sequence'))return
            }
            const files=pair.map(p=>name+'-'+p.label+'-'+String(frame).padStart(4,'0')+'.png')
            for(const [i,file] of files.entries()) await writeFile(join(dir,file),png(m,result[i],width,height))
            images.push({frame,time:a.sim.time,files,...changes(...result)})
          }
        }
        for(let todo=plan.before;todo>0;todo-=4)await step(Math.min(todo,4)*2,false,false)
        for(let f=0;f<warm;f++)await step(2,false,false)
        for(let f=0;f<frames;f++)await step(2,true,!!film||(flag('poster')&&f===Math.floor(frames/2))||f<burst||f>=frames-burst||flag('sequence'))
        const report={name,hardware,timestamps,width,height,frames,warm,side,order,quality,plan,images,
          isolate:flag('isolate'),fields:pair.map(({fields})=>fields)}
        for(const {label,sim,camera,raw} of pair){
          const rocks=sim.terrain?.rocks??[]
          if((name==='wake'||name==='shoal') && !patch.rocks)assert.equal(rocks.length,1,'Expected single boulder')
          if(base.dyeEnabled && base.riverEnabled && plan.extras)assert(sim.dye.rows.length>0,'No dye')
          report[label]={stats:summary(raw),raw,eye:camera.camera.position.toArray(),time:sim.time,
            rocks:rocks.map(({left,right,z,top})=>({left,right,z,top})),dyeRows:sim.dye.rows.length}
        }
        await writeFile(join(dir,name+'.json'),JSON.stringify(report,null,2))
        console.log(JSON.stringify({name,off:report.off.stats,on:report.on.stats,images:images.map(x=>x.rgbMAE)}))
      } finally {
        for(const p of pair)p.detector.disconnect()
        if(film){
          film.stdin.end()
          assert.deepEqual(await exit,[0,null])
        }
      }
    }
  } finally {
    for(const {renderer,output} of players){renderer.destroy();output.destroy()}
    study?.destroy()
    readback.destroy()
    m.streams.get(atlas).stop()
    atlas.destroy()
    sky.destroy()
    device.destroy()
  }
}
