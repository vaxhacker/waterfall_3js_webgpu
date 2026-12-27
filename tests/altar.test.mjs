import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup, globalsLength, readGlobal } from './gpu-commands.mjs'

const alternate = {
  altar: true, altarForm: 'Moon arch', altarStone: 'Malachite', altarMark: 'Three moons', sigil: 1.75,
  altarScale: 0.83, altarStroke: 1.35, altarTrim: 0.52, altarGilt: 75, altarPulse: 31, altarHue: -91,
}
const sculpted = altarForm => ['Sacred grove','Moon chalice','Sopera','Chac Mool'].includes(altarForm)
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-6, `${x} ≠ ${y}`)

test('ALT4R migrates old banks, preserves its activation and round-trips all eleven edits', async () => {
  const camera = new m.CameraRig()
  const sim = new m.Simulation()
  const index = m.presets.findIndex(p => p.name === 'Black Mass')
  const old = m.preset(index)
  for (const key of Object.keys(m.altarDefaults)) delete old[key]
  const migrated = m.validateSettings(old)
  assert.equal(migrated.altar,true)
  assert.equal(migrated.sigil,1.6)
  for (const [key,value] of Object.entries(m.altarDefaults)) assert.equal(migrated[key],value)
  const design = {...m.applyPatch(migrated,alternate),routes:{...migrated.routes,altarHue:17}}
  const saved = m.sceneJSON(design,camera,sim,index)
  const restored = m.restoreScene(saved,new m.CameraRig(),new m.Simulation())
  const url = new URL(await m.shareURL(saved,'https://cascade.test/'))
  const linked = m.restoreScene(await m.readShare(url.hash),new m.CameraRig(),new m.Simulation())
  assert.equal(linked.settings.routes.altarHue,17)
  assert.equal(m.altarKeys.length,11)
  const quick = m.sceneRecipe(linked.settings).filter(key=>m.altarKeys.includes(key))
  assert.deepEqual(quick.sort(),[...m.altarKeys].sort())
  for (const key of m.altarKeys) {
    assert.equal(restored.settings[key],alternate[key],key)
    assert.equal(linked.settings[key],alternate[key],key)
    assert.equal(m.instrumentFor(key),'altar',key)
  }
  assert.equal(m.preset(0).altar,false)
  for (const key of ['altarMark','altarStone','altarForm']) assert.throws(() =>
    m.validateSettings({...design,[key]:'Unknown'}))
  for (const [key,[,a,b]] of Object.entries(m.altarDials.controls)) {
    assert.ok(m.assignable(key))
    for (const value of [a-1,b+1]) assert.throws(() => m.validateSettings({...design,[key]:value}))
  }
})

test('All inscriptions fit on the tablet with the sole north tip of the original star pointing up', () => {
  const unique = new Set()
  for (const mark of m.altarMarks) {
    const glyph = m.inscriptions[mark]
    unique.add(JSON.stringify(glyph))
    for (const [x,y,r] of glyph.rings) assert.ok(r > 0 && Math.hypot(x,y)+r <= m.outerRadius+1e-6)
    for (const [a,b] of glyph.lines) {
      assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1]) > 0.001)
      for (const v of [a,b]) assert.ok(Math.hypot(...v) <= m.outerRadius)
    }
  }
  assert.equal(unique.size,8)
  assert.deepEqual(m.inscriptions['Inverted star'].rings,[])
  assert.equal(m.inscriptions['Inverted star'].lines.length,5)
  const reversed = m.inscriptions['Inverted star'].lines.map(([a]) => a[1])
  assert.equal(reversed.filter(y => y < -.4).length,1)
  assert.ok(Math.max(...reversed) < .4)
  const points = m.inscriptions['Upright star'].lines.map(line => line[0])
  assert.equal(points.length,5)
  close(points[0][0],0)
  close(points[0][1],0.42)
  assert.equal(points.filter(([,y]) => y > 0.4).length,1)
  assert.equal(points.filter(([,y]) => y < -0.4).length,0)
})

test('Every altar form meets the pool bed and casts a solid top at the original location', () => {
  const state = {...m.defaults,altar:true}
  const off = {...state,altar:false}
  const keys = new Set([m.fieldKey(off)])
  for (const altarForm of m.altarForms) {
    const s = {...state,altarForm}
    keys.add(m.fieldKey(s))
    assert.equal(m.fieldKey({...off,altarForm}),m.fieldKey(off))
    const values = []
    let top = -Infinity, low = Infinity
    m.altarMesh(s,(a,b,c,material,shade) => {
      assert.equal(material,4)
      assert.ok(shade>0)
      const [x,y,z] = b.map((v,i) => v-a[i])
      const [u,v,w] = c.map((n,i) => n-a[i])
      assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-8)
      for (const point of [a,b,c]) {
        assert.ok(point.every(Number.isFinite))
        assert.ok(Math.abs(point[0]+0.52)<1.4 && Math.abs(point[2]-3.14)<1)
        top=Math.max(top,point[1])
        low=Math.min(low,point[1])
        values.push(...point,0,1,0,material,shade)
      }
    })
    const vertices = new Float32Array(values)
    const terrain = new m.Terrain(vertices,values.length/8,s.basin,s.depth)
    // Tabletop sculptures occupy the collision surface at the centre.
    if (altarForm === 'Monolith') {
      close(top,3.84)
      close(low,.24)
      close(terrain.at(-.52,3.14),top)
      const span = axis => {
        const coordinates = values.filter((_,i) => i%8 === axis)
        return Math.max(...coordinates)-Math.min(...coordinates)
      }
      close(span(0)/span(2),4)
      close(span(1)/span(2),9)
      continue
    }
    if (altarForm === 'Black star') {
      // An empty tabletop in the visible mesh, collision field and shadow mesh.
      close(top,1.56)
      for (const x of [-.75,0,.75]) for (const z of [-.45,0,.45])
        close(terrain.at(-.52+x,3.14+z),top)
      assert.ok(low < -s.depth)
      continue
    }
    const dressed = sculpted(altarForm)
    if (dressed) {
      assert.ok(terrain.at(-0.52,3.14)>1.56)
      assert.ok(terrain.at(-0.52,4)>=.375-1e-6)
    } else {
      close(terrain.at(-0.52,3.14),1.56)
      close(terrain.at(-0.52,4),0.28)
    }
    assert.ok(terrain.at(-2.1,3.14)<0 && terrain.at(1.07,3.14)<0)
    assert.ok(low < -s.depth)
    if (altarForm==='Stepped') {
      close(top,2.05)
      assert.equal(values.length/24,432)
    } else if (dressed) {
      assert.ok(top>2.9 && top<=3.30 && values.length/24<(altarForm==='Chac Mool' ? 8200 : 4700),altarForm)
    } else assert.ok(top>2.9 && values.length/24<1800)
  }
  assert.equal(keys.size,m.altarForms.length+1)
  for (const [key,value] of Object.entries(alternate)) {
    if (key==='altarForm') continue
    assert.equal(m.fieldKey({...state,[key]:value}),m.fieldKey(state),key)
  }
})

test('the stone figures use a single finish and retain the Chac Mool contours and bowl', () => {
  for (const altarForm of m.altarForms.filter(sculpted)) {
    let water = 0, curved = 0
    m.altarMesh({...m.defaults,altarForm},(a,b,c,_,shade,...normals) => {
      assert.ok(shade>2 && shade<4)
      if (shade>=3) {
        water++
        assert.ok([a,b,c].every(p => p[1]>1.56))
      }
      for (const normal of normals) {
        if (!normal) continue
        close(Math.hypot(...normal),1)
        curved++
      }
    })
    assert.equal(water>0,altarForm==='Chac Mool')
    if (altarForm==='Chac Mool') assert.ok(curved>100)
  }
})

test('sculptures have a plain front and the original reliefs leave the inscription unobstructed', () => {
  for (const altarForm of m.altarForms) {
    const sides = new Set()
    let tablet = 0, clearance = Infinity
    m.altarMesh({...m.defaults,altarForm},(a,b,c) => {
      const points = [a,b,c]
      if (points.every(p => Math.abs(p[2]-3.74)<1e-6)) {
        const area = (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1])
        if (area>0) tablet += area/2
      }
      // Only consider the friezes beside the seal. The coping above it
      // and foundation below it extend across the whole width.
      if (points.some(p => p[1]>0.41 && p[1]<1.33) && points.some(p => p[2]>3.75)) {
        const side = Math.sign(a[0]+0.52)
        sides.add(side)
        for (const [x,,z] of points) {
          // At either limit of the turntable, project the relief back
          // along the viewer's line of sight onto the inscription plane.
          const reach = Math.max(0,z-3.74)*Math.tan(48*Math.PI/180)
          clearance = Math.min(clearance,side*(x+0.52)-reach)
        }
      }
    })
    if (altarForm === 'Monolith') continue
    const plain = sculpted(altarForm) || altarForm === 'Black star'
    assert.equal(sides.size,plain ? 0 : 2,altarForm)
    if (plain) assert.ok(tablet > 1.56,altarForm)
    assert.ok(clearance>m.outerRadius,altarForm)
    assert.ok(tablet >= (2*m.outerRadius)**2,altarForm)
  }
})

test('ALT4R changes only the intended uniform vectors, leaving the camera tail and pulse phase intact', () => {
  const { s,device,output,maps,renderer,rig,sim } = setup({...alternate,reflection:100})
  try {
    const draw = (settings) => {
      device.log.uniforms.length = 0
      renderer.render(output,rig,sim,settings,0)
      const data = device.log.uniforms.filter(u => u.length === globalsLength)
      assert.ok(data.length)
      return data
    }
    const original = draw(s)
    for (const u of original) {
      assert.deepEqual(readGlobal(u,'nocturne'),[s.batSpeed,s.batSize,s.sigil,1].map(Math.fround))
      assert.deepEqual(readGlobal(u,'altarCut'),[2,1.35,0.83,0.31].map(Math.fround))
      assert.deepEqual(readGlobal(u,'altarFinish'),[-91/360,0.52,0.75,2].map(Math.fround))
      assert.deepEqual(readGlobal(u,'stability'),m.stabilityBank.fields.map(k=>Math.fround(s[k])))
      assert.deepEqual(readGlobal(u,'photoUV').map(x=>x||0),[1,1,0,0])
    }
    const geometry = renderer.field
    const time = readGlobal(original[0],'eye')[3]
    const edited = draw({...s,altarPulse:0,altarMark:'Lotus',altarStone:'Bronze',altarHue:30})
    assert.equal(renderer.field,geometry)
    assert.equal(readGlobal(edited[0],'eye')[3],time)
    assert.deepEqual(readGlobal(edited[0],'altarCut'),[3,1.35,0.83,0].map(Math.fround))
    const restored = draw(s)
    assert.deepEqual(readGlobal(restored[0],'altarFinish'),readGlobal(original[0],'altarFinish'))
    assert.deepEqual(readGlobal(restored[0],'altarCut'),readGlobal(original[0],'altarCut'))
    assert.equal(readGlobal(restored[0],'eye')[3],time)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live,0)
})

test('Monolith presets survive share links and only shape edits rebuild the solid', async () => {
  const classic = {...m.defaults, altar:true, altarForm:'Monolith'}
  assert.equal(m.validateSettings({...classic,altarForm:'Horned skull'}).altarForm,'Black star')
  assert.equal(m.readTourPatch({$mix:1,altarForm:'Horned skull'}).altarForm,'Black star')
  const old = {...classic,altarForm:'Horned skull'}
  for (const key of m.slabKeys) delete old[key]
  const migrated = m.validateSettings(old)
  for (const key of m.slabKeys) assert.equal(migrated[key],m.slabDefaults[key])
  assert.equal(m.slabKeys.length,24)
  for (const key of m.slabKeys) {
    const [,lo,hi] = m.controls[key]
    const changed = {...classic,[key]:classic[key] === hi ? lo : hi}
    assert.equal(m.instrumentFor(key),'altar')
    assert.equal(m.fieldKey(changed)!==m.fieldKey(classic),m.slabShape.includes(key),key)
    assert.equal(m.fieldKey({...changed,altar:false}),m.fieldKey({...classic,altar:false}))
    assert.throws(() => m.validateSettings({...classic,[key]:hi+1}))
  }
  for (const look of Object.values(m.slabLooks)) {
    const design = m.validateSettings({...classic,...look})
    const saved = m.sceneJSON(design,new m.CameraRig(),new m.Simulation(),0)
    const url = new URL(await m.shareURL(saved,'https://cascade.test/'))
    const {settings} = m.restoreScene(await m.readShare(url.hash),new m.CameraRig(),new m.Simulation())
    assert.equal(settings.altarForm,'Monolith')
    for (const key of m.slabKeys) assert.equal(settings[key],design[key],key)
  }
})

test('Monolith scan and pulse advance by the time since a speed edit, even in a year-old scene', () => {
  const s = { ...m.defaults, altarForm: 'Monolith', slabSpeed: -.07, slabRate: .32 }
  const turns = x => x - Math.floor(x)
  for (const age of [10.25, 3600.25, 86400.25, 365 * 86400 + .25]) {
    const clock = new m.OpticalClock()
    clock.tick(age, s)
    let scan = turns(age * s.slabSpeed), pulse = turns(age * s.slabRate)
    const check = () => {
      close(clock.slabTurns[0], scan)
      close(clock.slabTurns[1], pulse)
      const data = m.slabUniforms(s, clock.slabTurns)
      assert.equal(data.length, 24)
      close(data[18], scan)
      close(data[22], pulse)
    }
    check()
    const photo = clock.fork(), snapshot = [...photo.slabTurns]
    let time = age
    for (let i = 1; i <= 240; i++) {
      const next = age + i / 60
      const live = { ...s, slabSpeed: Math.sin(i / 20), slabRate: .02 + i / 125 }
      clock.tick(time, live)
      check()
      scan = turns(scan + (next - time) * live.slabSpeed)
      pulse = turns(pulse + (next - time) * live.slabRate)
      clock.tick(next, live)
      check()
      time = next
    }
    assert.deepEqual(photo.slabTurns, snapshot)
    clock.tick(.5, s)
    scan = turns(.5 * s.slabSpeed)
    pulse = turns(.5 * s.slabRate)
    check()
    clock.reset()
    clock.tick(age, s)
    scan = turns(age * s.slabSpeed)
    pulse = turns(age * s.slabRate)
    check()
  }
})

test('the Monolith picture uploads both phases unchanged when a paused scene is edited', () => {
  const { s, device, output, maps, renderer, rig, sim } = setup({
    altar: true, altarForm: 'Monolith', slabSpeed: -.07, slabRate: .32, slabSweep: 1, slabBeat: 75,
  })
  try {
    sim.time = 3600.25
    sim.paused = true
    const draw = settings => {
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, settings, 0)
      const data = device.log.uniforms.find(u => u.length === globalsLength)
      const slab = readGlobal(data, 'slab')
      assert.equal(slab[23], 1)
      return [slab[18], slab[22]]
    }
    const initial = draw(s)
    close(initial[0], .9825)
    close(initial[1], .08)
    const changed = { ...s, slabSpeed: .18, slabRate: .72 }
    assert.deepEqual(draw(changed), initial)
    sim.time += .25
    const after = draw(changed)
    close(after[0], .0275)
    close(after[1], .26)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})
