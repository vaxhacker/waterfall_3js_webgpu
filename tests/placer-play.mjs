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
      const cases = [
        ['01   Open pool', 'spheres', {}],
        ['02   Low banks', 'spheres', {orbCount:1,orbRadius:.3,orbDrift:0,orbPulse:0,orbY:.5}],
        ['03   River bend', 'spheres', {riverEnabled:true,riverLength:20,orbAnchor:2,orbRide:0,orbAlong:14,orbClear:3,orbCount:1,orbDrift:0,orbPulse:0,orbRadius:.25}],
        ['04   Six caps', 'shroomz', {fungi:6}],
        ['05   Full grove', 'shroomz', {fungi:16}],
        ['06   Blank bank', 'shroomz', {fungi:0}],
        ['07   Hoofprints', 'hush', {deer:'',xmasTrees:''}],
        ['08   Tree seats', 'tinsel', {deer:'',xmasTrees:''}],
        ['09   Palm pad', 'frondz', {palms:12}],
        ['10   Lamp aim', 'beamz', {keyPower:4.5}],
        ['11   Mic rail', 'mics', {}],
        ['12   Fire draft', 'campfire', {fire:true}],
        ['13   Stone shelf', 'boulder', {}],
      ]
      const pick = document.querySelector('#trial')
      const landscape = document.querySelector('#land')
      cases.forEach(([title],n)=>pick.add(new Option(title,n)))
      let current
      function open(id, reset=false) {
        current = id
        const tag = {beamz:'light-placement', mics:'field-stand-map'}[id] ?? id+'-studio'
        const el = document.createElement(tag)
        const name = id === 'boulder' ? 'Milkweed at Noon' : landscape.value
        landscape.disabled = id === 'boulder'
        const trial = +pick.value
        const key = name + '/' + trial
        const base = preset(presets.findIndex(p => p.name === name))
        const sim = { time:1, riverTravel:0, spheres:{responses:[]}, bodies:[] }
        const fresh = applyPatch(base,{fungi:6,orbCount:4,orbLead:1,orbRadius:.35,orbAnchor:0,orbX:0,orbZ:4,orbY:3,orbWidth:2.2,orbHeight:1,audioFieldMic1Model:5,mushroomPatches:'',...cases[trial][2]})
        function update(s) {
          if (id !== 'boulder') sim.terrain = landscapes.read(s).terrain
          states.set(key,s)
          el.settings=el.live=el.mix=s
        }
        update(!reset && states.get(key) || fresh)
        Object.assign(el,{running:false,scene:{},origin:base,pins:[],selected:1,lamp:'key',readTerrain:()=>sim.terrain,readLand:()=>sim.terrain,readSpheres:()=>sim})
        el.addEventListener('tune',e=>update(applyPatch(el.settings,e.detail)))
        el.addEventListener('choose-mic',e=>el.selected=e.detail)
        el.addEventListener('select-fixture',e=>el.lamp=e.detail)
        stage.replaceChildren(el)
        for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',b.id===id)
        el.updateComplete.then(async ()=>{
          if(id==='spheres')el.shadowRoot.querySelector('.map-switch')?.click()
          if(id==='shroomz')el.shadowRoot.querySelector('nav [data-setting=mushroomPatches]')?.click()
          if(id==='frondz' && trial===8)el.shadowRoot.querySelector('.position')?.click()
          await el.updateComplete
          if (id==='spheres' && trial===1) {
            const lift = el.shadowRoot.querySelector('select[aria-label="Height reference"]')
            if (lift) { lift.value='Fixed'; lift.dispatchEvent(new Event('change')) }
          }
          if (id==='shroomz' && trial===5) el.shadowRoot.querySelector('.modes button:nth-child(2)')?.click()
        })
      }
      const apps = ['spheres','shroomz','hush','tinsel','beamz','mics','frondz','campfire','boulder']
      for(const id of apps) {
        const b=document.createElement('button')
        b.id=id; b.textContent=id.toUpperCase(); b.onclick=()=>open(id)
        document.querySelector('nav').append(b)
      }
      pick.onchange=()=>open(cases[+pick.value][1])
      landscape.onchange=()=>open(current)
      document.querySelector('#reset').onclick=()=>open(current,true)
      document.querySelector('#size').onclick=()=>stage.classList.toggle('phone')
      const requested = location.hash.slice(1)
      if (/^[0-9]+$/.test(requested) && cases[+requested-1]) pick.value=String(+requested-1)
      open(apps.includes(requested) ? requested : cases[+pick.value][1])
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
    main:has(hush-studio,tinsel-studio,frondz-studio){width:min(920px,100%)}
    @media(max-width:839px){main:has(hush-studio,tinsel-studio,frondz-studio){width:min(660px,100%)}}
    </style><header><b>PLACER / 02</b><select id="trial" aria-label="Playtest"></select><select id="land" aria-label="Landscape"><option>Lunar Falls</option><option>Golden Hour</option></select>
    <button id="size">Wide / Phone</button><button id="reset">Reset scene</button></header><nav></nav><main></main>
    <footer>Apps share each trial · BOULDER uses its own shelf · No live video or sound</footer>
    <script>${outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')}</script></html>`)
  await replays()
  console.log(process.cwd() + '/.cache/PLACER-review.html')
  console.log(process.cwd() + '/.cache/PLACER.html')
}

// Keep the research and prompts outside the working instruments. The local
// review page uses the checked-in films even when Chrome capture isn't installed.
async function replays() {
  const films = [
    ['spheres', '01', 'SPHERES', 'Catch a ring. Lift off it and stop in open water.'],
    ['shroomz', '04', 'SHROOMZ', 'Cross the pool and catch a seat on the other bank.'],
    ['hush', '07', 'HUSH', 'Add a deer. Slide it locally, then transfer it to a print.'],
    ['tinsel', '08', 'TINSEL', 'Add a tree. Aim for a star close to the edge.'],
  ]
  const stations = ['Open pool','Low banks','River bend','Six caps','Full grove','Blank bank','Hoofprints',
    'Tree seats','Palm pad','Lamp aim','Mic rail','Fire draft','Stone shelf']
  await writeFile('.cache/PLACER-review.html', `<!doctype html><html lang="en">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>PLACER • Playback</title>
    <style>
      *{box-sizing:border-box} body{margin:auto;padding:clamp(16px,4vw,44px);max-width:1100px;background:#101320;color:#f0f2fc;font:16px/1.45 system-ui}
      header{color:#a9fbde;font:bold 14px monospace;letter-spacing:2px} h1{font-size:clamp(28px,5vw,44px);margin:.3em 0;line-height:1.1}
      h2{font-size:18px;letter-spacing:1px;margin:0}p{color:#bbc3d9;margin:.4em 0 1em}
      main,nav,.compare{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr))}
      article{padding:18px;background:linear-gradient(#23293c,#191d2f);border:1px solid #393e54;border-radius:18px;display:flex;flex-direction:column}
      video{display:block;width:100%;border-radius:8px;background:#131729;margin:8px auto 16px}
      main video{height:clamp(230px,40vw,370px)}a{border-radius:8px;text-decoration:none;color:#071f25;background:#8bead5;padding:.6em 1em;font-weight:700}
      button{cursor:pointer;border:0;border-radius:8px;font:inherit;font-weight:bold;color:#11182d;background:#a9fbde;padding:9px 18px}
      figure{margin:0;text-align:center}figure video{max-height:392px}figcaption{font-weight:bold}
      article a{align-self:start;margin-top:auto}a:hover,a:focus-visible{background:white;color:#11182d}
      nav{grid-template-columns:repeat(auto-fit,minmax(152px,1fr));gap:6px;margin-top:16px}
      nav a{color:#e4e8fc;background:#252c43;font-size:14px}b{color:#83ddc7;font-family:monospace;padding-right:.6em}
      section{margin-block:30px}section video{max-width:760px}section h2{margin-bottom:10px}
    </style>
    <header>PLACER / PLAYBACK</header><h1>Watch a move. Try it yourself.</h1>
    <p>The white ring follows the pointer. Each clip replays real panel frames at a fixed speed. Open a numbered scene to play at your own pace.</p>
    <main>${films.map(([id,no,label,task])=>`<article><h2><b>${no}</b>${label}</h2>
      <video controls loop muted playsinline preload="metadata" aria-label="${label} placement" src="../docs/media/placer-${id}.mp4"></video>
      <p>${task}</p><a href="PLACER.html#${no}">Play ${label} ↗</a></article>`).join('')}</main>
    <section><h2>Practice scenes</h2><p>Try the other landscape, then the phone layout. Reset scene returns to the start.</p>
    <nav>${stations.map((name,i)=>`<a href="PLACER.html#${i+1}"><b>${String(i+1).padStart(2,'0')}</b>${name}</a>`).join('')}</nav></section>
    <section><h2>04 / Where the cap got stuck</h2>
    <p>Follow the white ring to the lower right. In the first recording the cap stops after crossing the water. The second repeats the path with the redraw fix.</p>
    <div class="compare">
      <figure><video controls muted playsinline src="../docs/media/placer-shroomz-stall.mp4" poster="../docs/media/placer-shroomz-stall.png" aria-label="Stalled cap"></video><figcaption>First capture</figcaption></figure>
      <figure><video controls muted playsinline src="../docs/media/placer-shroomz.mp4" poster="../docs/media/placer-shroomz-catch.png" aria-label="Cap on target"></video><figcaption>After the fix</figcaption></figure>
    </div><button type="button">Replay both</button>
    <script>document.querySelector('button').onclick=()=>{for(const video of document.querySelectorAll('.compare video')){video.currentTime=0;video.play()}}</script></section>
    <section><h2>Under the pointer</h2><p>Same input in both drafts. These traces show the engine on a controlled course.</p>
    <video controls loop muted playsinline preload="metadata" aria-label="Comparison of two gesture engines" src="../docs/media/placer-input.mp4"></video></section>
    <p>For feedback, mention the scene number, input, what you aimed for and where it landed.</p></html>`)
}
