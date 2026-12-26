/** Isolated instrument controls for trying a gesture without changing a session. */
import { writeFile, mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

export async function playground() {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      import './src/ui/shroomz'
      import './src/ui/spheres-studio'
      import './src/ui/hush'
      import './src/ui/boulder-studio'
      import './src/ui/tinsel'
      import './src/ui/frondz'
      import './src/ui/campfire'
      import './src/ui/light-placement'
      import './src/ui/field-stand-map'
      import { preset, presets } from './src/sim/settings'
      import { landscapes } from './src/gpu/cache'
      import { applyPatch } from './src/sim/recipe'
      const stage = document.querySelector('main')
      const states = new Map()
      let current
      function open(id, reset=false) {
        current = id
        const tag = {beamz:'light-placement', mics:'field-stand-map'}[id] ?? id+'-studio'
        const el = document.createElement(tag)
        const name = id === 'boulder' ? 'Milkweed at Noon' : document.querySelector('select').value
        document.querySelector('select').disabled = id === 'boulder'
        const key = name + '/' + id
        const base = preset(presets.findIndex(p => p.name === name))
        const terrain = id === 'boulder' ? undefined : landscapes.read(base).terrain
        const sim = { terrain, time:1, riverTravel:0, spheres:{responses:[]}, bodies:[] }
        const fresh = applyPatch(base,{fungi:32,orbCount:4,orbLead:1,orbRadius:.35,orbAnchor:0,orbX:0,orbZ:5,orbY:5,orbWidth:2.2,orbHeight:1,fire:true,audioFieldMic1Model:5})
        function update(s) { states.set(key,s); el.settings=el.live=el.mix=s }
        update(!reset && states.get(key) || fresh)
        Object.assign(el,{running:false,scene:{},origin:base,pins:[],selected:1,lamp:'key',readTerrain:()=>terrain,readLand:()=>terrain,readSpheres:()=>sim})
        el.addEventListener('tune',e=>update(applyPatch(el.settings,e.detail)))
        el.addEventListener('choose-mic',e=>el.selected=e.detail)
        el.addEventListener('select-fixture',e=>el.lamp=e.detail)
        stage.replaceChildren(el)
        for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',b.id===id)
        el.updateComplete.then(()=>{
          if(id==='spheres')el.shadowRoot.querySelector('.map-switch')?.click()
          if(id==='shroomz')el.shadowRoot.querySelector('nav [data-setting=mushroomPatches]')?.click()
        })
      }
      for(const id of ['spheres','shroomz','hush','tinsel','beamz','mics','frondz','campfire','boulder']) {
        const b=document.createElement('button')
        b.id=id; b.textContent=id.toUpperCase(); b.onclick=()=>open(id)
        document.querySelector('nav').append(b)
      }
      document.querySelector('select').onchange=()=>open(current)
      document.querySelector('#reset').onclick=()=>open(current,true)
      document.querySelector('#size').onclick=()=>stage.classList.toggle('phone')
      open('spheres')
    ` },
    plugins:[litStyles],bundle:true,minify:true,write:false,loader:{'.bin':'binary','.wgsl':'text','.webp':'dataurl'}
  })
  await mkdir('.cache',{recursive:true})
  await writeFile('.cache/PLACER.html', `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>PLACER • Instrument check</title>
    <style>
    body{margin:0;background:radial-gradient(ellipse at top,#283044,#101020 70%) fixed;color:#edf3ff;font:14px system-ui;--desk-font:system-ui}
    header,nav,footer{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;padding:9px}
    header{margin-top:14px;letter-spacing:2px} b{color:#80ffe4;margin-right:16px}
    footer{font-size:12px;color:#b6bacd} button,select{cursor:pointer;font:700 12px system-ui;background:#22293b;border:1px solid #505774;color:inherit;border-radius:6px;padding:10px}
    button[aria-pressed=true]{color:#122322;background:#80ffe4;box-shadow:0 0 18px #54f8dc35}
    main{width:min(680px,100%);margin:16px auto;box-shadow:0 18px 38px #08091789}main.phone{max-width:340px} main>*{width:100%}
    </style><header><b>PLACER / 01</b><select aria-label="Landscape"><option>Lunar Falls</option><option>Golden Hour</option></select>
    <button id="size">Wide / Phone</button><button id="reset">Reset</button></header><nav></nav><main></main>
    <footer>Control preview · No live video or sound · Reload to reset controls</footer>
    <script>${outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')}</script></html>`)
  console.log(process.cwd() + '/.cache/PLACER.html')
}
