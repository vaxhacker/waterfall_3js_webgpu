const fs = require('fs'),
  esbuild = require('esbuild'),
  assert = require('node:assert/strict')
const text = fs.readFileSync('reports/fog-and-mist.html', 'utf8')
const code = text.split('<script>')[1].split('// Drawing')[0]
const source = esbuild.buildSync({
  entryPoints: ['packages/waterfall-core/src/sim/nappe.ts'],
  format: 'cjs',
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text
const jets = {}
const obj = { exports: jets }
new Function('module', source)(obj)
Object.assign(jets, obj.exports)
const config = {
  liquid: 'Water',
  liquidMix: 0,
  gravity: 9.81,
  fluidity: 1,
  density: 1000,
  viscosity: 1,
  tension: 72,
  reach: 1,
  lip: 4.1 / 3.9,
  freeze: 0,
  jetAir: 24,
  gasPressure: 101325,
  fallStrength: 0,
}
eval(
  code +
    `
assert.ok(Math.abs(flight-jets.fallTime(config))<1e-10)
for(const flow of [.1,4,10.5,16,24])for(let i=0;i<=8;i++){
 const u=i/8,sample=jets.jetSection(config,u,flow),p=point(flow,u)
 assert.ok(Math.abs(sample.speed-Math.hypot(p.vx,p.vy))<1e-10)
 assert.ok(Math.abs(sample.distance-reach(flow))<1e-10)
 assert.ok(Math.abs(sample.depth-flow/(width*sample.speed))<1e-10)
}
console.log('WaterfallSim nominal water jet: all 45 combinations of discharge and travel matched at 1e-10. Flight',flight)
const all=[true,true,true]
function average(m,secs){
 const sums=[0,0,0],n=secs/dt
 let plume=0,dominant=0
 for(let t=0;t<n;t++){
  m.tick()
  const a=m.atLip(all)
  a.forEach((v,i)=>sums[i]+=v)
  if(a[2]>a[0]+a[1])dominant++
  plume+=m.particles.filter(p=>p.kind===2).reduce((x,p)=>x+p.weight,0)
 }
 const total=sums.reduce((a,b)=>a+b)
 return {poolPct:total?100*sums[2]/total:0,dominant:dominant/n,weight:sums.map(v=>v/n),plume:plume/n}
}
function trial(name){
 const m=new Gorge({...base,...cases[name]})
 for(let k=0;k<280;k++)m.tick()
 return m
}
const rough=average(trial('Rough lip'),12), smoothLip=average(trial('Smooth lip'),12)
assert.ok(rough.weight[0]>0 && smoothLip.weight[0]<.01)
assert.ok(Math.abs(rough.plume-smoothLip.plume)<1e-10)
console.log('Matched flow and wind trials, 12 seconds:',{rough,smoothLip})
const m=trial('Blowback'),before=average(m,12)
m.s.wind*=-1
for(let k=0;k<280;k++)m.tick()
const after=average(m,12)
console.log('12 s blowback and after reversal, 7 s settling time:',{before,after})
assert.ok(before.poolPct>85 && after.poolPct<5)
const d=trial('Rough lip')
d.s.flow=0
for(let i=0;i<360;i++)d.tick()
assert.equal(d.particles.length,0);assert.ok(d.fog>0)
console.log('No packets surviving 9s after shutoff. Fog still present.')
`,
)
