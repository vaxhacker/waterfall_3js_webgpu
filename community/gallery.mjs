import pkg from '../package.json' with { type: 'json' }
// Build an offline, keyboard-friendly index beside the original PNGs.
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
const dir = process.env.SHOTS || '.cache/community-screens'
const shots = JSON.parse(await readFile(join(dir,'shots.json'),'utf8'))
const live = (await readdir(dir)).filter(file => /^live-.+\.png$/.test(file)).sort()
const names = ['Waterfall before opening Share','Share and Open controls','The Community tab',
  'Reviewing a publication','Published scene','One anonymous five-star rating','A library listing',
  'Use scene and Back to mine','The built-in library','Opening Community from the scene browser',
  'One click changes a rating on the tile','Editing tags beside the library','The updated listing keeps its rating and counts']
const all = [...live.map(file=>({file,kind:'simulator',caption:names[Number(file.split('-')[1])-1] ?? file})),...shots]
for (const {file} of all) {
  const img=await readFile(join(dir,file))
  if (img.toString('ascii',1,4)!=='PNG' || img.length<2000) throw Error('Missing image '+file)
}
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WaterfallSim · Community walkthrough</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#071819;color:#effbf6;font:16px/1.55 system-ui,sans-serif}
main{width:min(1460px,94%);margin:4vh auto 12vh}header{max-width:890px}h1{font-size:clamp(32px,5vw,68px);letter-spacing:-.055em;line-height:1.05;margin:8px 0 16px}header small{letter-spacing:.14em;text-transform:uppercase;color:#81d8c8}
p{color:#b0c9c7;margin:8px 0 16px}nav{display:flex;gap:6px;flex-wrap:wrap;margin:22px 0}
button,a{font:inherit;color:inherit;cursor:pointer}button{border:1px solid #345c59;background:#0f2a2b;border-radius:8px;padding:8px 14px}
button[aria-pressed=true],button:hover{color:#092726;background:#93ead8}
section{display:grid;gap:28px 18px;grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr))}
section.phone{grid-template-columns:repeat(auto-fill,minmax(min(100%,252px),1fr))}
a{text-decoration:none}img{display:block;max-width:100%}a img{width:100%;height:auto;border:1px solid #315357;border-radius:10px}
@media(max-width:650px){#caption{order:1;text-align:center;width:100%}}
a:hover img{border-color:#93ead8}a small{color:#93ead8;padding-top:8px;display:block;font-size:12px;letter-spacing:.07em;text-transform:uppercase}
#viewer{width:100%;height:100dvh;background:#041012;color:white;padding:10px}
#viewer:not([hidden]){display:flex;flex-direction:column;align-items:center;gap:8px}#viewer img{object-fit:contain;flex:1;min-height:0}
footer{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center}#caption{max-width:80ch}h2{font-weight:550;margin-bottom:0}
</style></head><body><main><header><small>WaterfallSim ${pkg.version} · Local review</small><h1>Community scenes</h1>
<p>${all.length} screenshots of anonymous publishing, ratings, saving a copy, and getting back to your own scene. Select a picture to enlarge it. Use the arrow keys to step through the flow.</p></header><nav></nav><div id="groups"></div></main>
<div hidden id="viewer"><img alt=""><footer><button id="prev">← Previous</button><div aria-live="polite" id="caption"></div><button id="next">Next →</button><button id="close">Close</button></footer></div>
<script>
const all=${JSON.stringify(all)}, kinds={simulator:'Simulator',desktop:'Desktop',phone:'Phone'}
const notes={simulator:'Full app using software WebGPU with a reduced rendering viewport. The controls are full size.',desktop:'1366 × 900. Actual sharing controls in the test harness with Waterfall’s static preview backdrop. Example scenes and ratings are local test data.',phone:'390 × 844 touch viewport captured at 2×. Same controls and test data, with a static preview backdrop.'}
const $=s=>document.querySelector(s), viewer=$('#viewer')
const tour=['desktop-12a-library','desktop-13-newest','live-11-quick-rating','desktop-13a-tags','desktop-13b-publish','desktop-15-detail','desktop-16-use','desktop-17f-read-only','phone-13-newest','phone-15-detail','phone-20-offline']
 .map(key=>all.find(row=>row.file===key+'.png')).filter(Boolean)
let origin, savedY=0
let seq=all, current=0
function show(n){
 current=(n+seq.length)%seq.length
 const row=seq[current]
 $('#viewer img').src=row.file
 $('#viewer img').alt=row.caption
 $('#caption').textContent=(current+1)+' / '+seq.length+' · '+kinds[row.kind]+' · '+row.caption
 if(viewer.hidden){
  savedY=window.scrollY
  origin=document.activeElement
  $('main').hidden=true
  viewer.hidden=false
  $('#close').focus()
 }
}
function choose(kind){
 seq=all.filter(s=>!kind||s.kind===kind)
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)))
 $('#groups').replaceChildren()
 for(const k of Object.keys(kinds)){
  const list=seq.filter(r=>r.kind===k)
  if(!list.length)continue
  const h=document.createElement('h2'),p=document.createElement('p'),s=document.createElement('section')
  h.textContent=kinds[k]+' · '+list.length
  p.textContent=notes[k]
  s.className=k
  for(const r of list){
   const a=document.createElement('a'),im=document.createElement('img'),small=document.createElement('small')
   a.href=r.file;im.loading='lazy';im.src=r.file;im.alt=r.caption;small.textContent=kinds[k]+' '+String(list.indexOf(r)+1).padStart(2,'0')
   a.append(im,small,document.createTextNode(r.caption))
   a.onclick=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();show(seq.indexOf(r))}
   s.append(a)
  }
  $('#groups').append(h,p,s)
 }
}
if(tour.length){
 const start=document.createElement('button')
 start.textContent='Quick tour · '+tour.length
 start.onclick=()=>{seq=tour;show(0)}
 $('nav').append(start)
}
for(const [k,label] of Object.entries({'':'All screenshots',...kinds})){
 if(k&&!all.some(s=>s.kind===k))continue
 const b=document.createElement('button');b.dataset.kind=k;b.textContent=label;b.onclick=()=>choose(k);$('nav').append(b)
}
$('#prev').onclick=()=>show(current-1);$('#next').onclick=()=>show(current+1);$('#close').onclick=()=>{
 viewer.hidden=true
 $('main').hidden=false
 const kind=$('nav [aria-pressed=true]').dataset.kind
 seq=all.filter(s=>!kind||s.kind===kind)
 origin?.focus({preventScroll:true})
 window.scrollTo(0,savedY)
}
document.addEventListener('keydown',e=>{
 if(viewer.hidden)return
 if(e.key==='ArrowRight')show(current+1)
 if(e.key==='ArrowLeft')show(current-1)
 if(e.key==='Escape')$('#close').click()
})
choose('')
</script></body></html>`
await writeFile(join(dir,'index.html'),page)
console.log('Gallery contains',all.length,'screenshots')
