/** Replay identical inputs through the two real implementations. This is
 * a deterministic input study, independent of paint timing or user skill.
 * Run node tests/placer-study.mjs in a clone containing the initial PR. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { build } from 'esbuild'

const out = '.cache/placer-study'
await mkdir(out,{recursive:true})
async function controls(revision) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { Session } from './src/placement/session'
      export { PressDrag } from './src/ui/press-drag'
      export { Detent } from './src/placement/feel'` },
    plugins: revision ? [{name:'baseline',setup(api) {
      api.onLoad({filter:/\.ts$/}, ({path})=>({
        contents:execFileSync('git',['show',revision+':'+relative(process.cwd(),path)]),loader:'ts'
      }))
    }}] : [],
    banner:{js:'const HTMLInputElement=class {}'},bundle:true,format:'esm',platform:'node',write:false,
  })
  return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
}
const before=await controls('91ac0b783'), after=await controls()
const zero={x:0,z:0}
const at=x=>({x,z:0})
const inputs=(n,point)=>Array.from({length:n},(_,i)=>point(i))
function sample(engine) {
  const fresh=engine===after
  function session(sites,valid=()=>true,origin,unit=1) {
    return new engine.Session({sites,snap:fresh?13:10,glide:15,
      resolve:p=>valid(p)?{...p,value:p}:undefined},unit,zero,origin)
  }
  const slots=inputs(20,i=>i+6).map(width=>{
    const s=session([zero,at(width)])
    const steps=inputs(width+1,i=>s.move(at(i)).result.x)
    return {width,landed:steps.at(-1)===width,steps}
  })
  const edges=[]
  for(const unit of [9,16,32,64]) for(const overshoot of [2,5,9,12,18,24]) {
    const s=session([],q=>q.x<=0,zero,unit)
    const path=inputs(41,i=>{
      const hand={x:overshoot/unit,z:i*2/unit}, hit=s.move(hand)
      if(hit.result) assert.ok(hit.result.x<=0)
      return hit.result ? hit.result.z*unit : null
    })
    edges.push({unit,overshoot,path})
  }
  const lift=['mouse','touch'].map(pointerType=>{
    const hand = new engine.PressDrag(), s=session([zero],undefined,zero)
    const event = {pointerId:1,isPrimary:true,pointerType,button:0,clientY:0,clientX:0,
      currentTarget:{setPointerCapture(){}}}
    let x=0
    hand.start(event,{absolute:true,move:dx=>{x=s.move(at(dx)).result.x}})
    const path=inputs(41,i=>{hand.move({...event,clientX:i});return x})
    hand.end({...event,clientX:40})
    return {pointerType,first:path.findIndex(n=>n>0),path}
  })
  const wheel = new engine.Detent()
  const dial = inputs(45,i=>Math.round((fresh?wheel.turn:wheel.track).call(wheel,45+i/2,45,4.95)))
  const trial = {slots,edges,lift,dial}
  const summary={slots:slots.filter(s=>s.landed).length,
    near:edges.filter(e=>e.overshoot<=12&&e.path.at(-1)===80).length,
    far:edges.filter(e=>e.overshoot>=18&&e.path.every(x=>x===null)).length,
    pickup:lift.map(l=>l.first),firstDegree:dial.find(v=>v>45)}
  return {trial,summary}
}
const a=sample(before), b=sample(after)
console.log({before:a.summary,after:b.summary})
await writeFile(out+'/study.json',JSON.stringify({before:a,after:b},null,2))
assert.deepEqual(b.summary,{slots:20,near:16,far:8,pickup:[5,9],firstDegree:46})

// A magnified replay of the recorded solver positions, separate from the
// browser movies. The white ring is the input hand in both columns.
function film(frame) {
  const ink='#f6f1ff', sub='#b4adc9'
  const t = Math.min(40,Math.max(0,Math.floor((frame-8)/2)))
  function text(x,y,value,size=18,fill=ink,weight=600) {
    return `<text x="${x}" y="${y}" fill="${fill}" font-family="DejaVu Sans" font-size="${size}" font-weight="${weight}">${value}</text>`
  }
  function circle(x,y,r,color,fill='none') {
    return `<circle cx="${x}" cy="${y}" r="${r}" stroke="${color}" stroke-width="2.5" fill="${fill}"/>`
  }
  function panel(x,data,title,color) {
    const {lift,edges,slots}=data.trial
    const edge=edges.find(e=>e.unit===16&&e.overshoot===9)
    const point=edge.path[t]??0
    const slot=slots.find(s=>s.width===12)
    const i=Math.min(12,Math.floor(t/2))
    return `<g transform="translate(${x} 84)">
      <rect width="494" height="512" rx="20" fill="#1f1b32" stroke="#443f59"/>
      ${text(30,42,title,22,color,700)}
      ${text(30,90,'01    Lift a cap from its seat',17)}
      <path d="M48 138h398" stroke="#615974" stroke-width="4"/>
      ${circle(48,138,19,sub)}${circle(48+lift[1].path[t]*9.6,138,13,color,color)}
      ${circle(48+t*9.6,138,22,ink)}
      ${text(30,194,'First response at '+lift[1].first+' px',16,sub)}
      ${text(30,244,'02    Cross to an adjacent seat',17)}
      <path d="M48 288h384" stroke="#615974" stroke-dasharray="3 6" stroke-width="2"/>
      ${circle(48,288,19,sub)}${circle(432,288,19,sub)}
      ${circle(48+slot.steps[i]*32,288,13,color,color)}
      ${circle(48+i*32,288,22,ink)}
      ${text(30,341,'Reached '+data.summary.slots+' of 20 second targets',16,sub)}
      ${text(30,390,'03    Skim a blocked edge',17)}
      <rect x="30" y="425" width="434" height="43" rx="4" fill="url(#stripe)"/>
      <path d="M30 425H464" stroke="#9b94af" stroke-width="2"/>
      ${circle(48+point*4.8,425,13,color,color)}${circle(48+2*t*4.8,449,17,ink)}
      ${text(30,495,'Tracks '+data.summary.near+' of 16 shallow passes',16,sub)}
    </g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="680" viewBox="0 0 1080 680">
    <defs><pattern id="stripe" width="10" height="10" patternUnits="userSpaceOnUse">
      <path d="M0 10L10 0" stroke="#645d78" stroke-width="2"/></pattern></defs>
    <rect width="1080" height="680" fill="#110e20"/>
    ${text(34,54,'PLACER    /    Input replay',29,ink,700)}
    ${circle(777,46,10,ink)}${text(799,52,'Hand',16)}
    ${circle(907,46,8,'#83ffd0','#83ffd0')}${text(926,52,'Piece',16)}
    ${panel(32,a,'01    Original draft','#fd95ae')}${panel(554,b,'02    Revised','#83ffd0')}
    ${text(34,639,'Identical scripted gestures   /   Magnified solver traces   /   No player timing data',16,sub)}
    <rect x="34" y="655" width="${Math.max(1,1012*t/40)}" height="3" fill="#83ffd0"/>
  </svg>`
}
await writeFile(out+'/comparison.svg',film(60))
if (process.argv.includes('--frames')) {
  for(let i=0;i<110;i++) await writeFile(out+'/frame-'+String(i).padStart(3,'0')+'.svg',film(i))
}
