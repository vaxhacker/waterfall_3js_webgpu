import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup, globalSpan, globalsLength } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './packages/waterfall-core/src/placement/world'
    export { channelHorizon } from './packages/waterfall-core/src/placement/channel'
    export { openingShot } from './packages/waterfall-core/src/ui/herd-view'
    export * from './packages/waterfall-core/src/placement/session'
    export { riverPoint } from './packages/waterfall-core/src/sim/channel'
    export { solidLayers } from './packages/waterfall-core/src/sim/solid-cells'
    export { placeSpheres, fitSpheres, motions, room } from './packages/waterfall-core/src/ui/sphere-choices'
    export { EditHistory } from "./packages/waterfall-core/src/sim/edit-history"
    export { applyPatch } from "./packages/waterfall-core/src/sim/recipe"
    export { sphereAnchor } from './packages/waterfall-core/src/sim/suspended'
    export { pendingGroup } from './packages/waterfall-core/src/ui/sites'
    export { occupied } from './packages/waterfall-core/src/placement/scene'
    export { writeTrees } from './packages/waterfall-core/src/sim/placed-trees'
    export { writeDeer } from './packages/waterfall-core/src/sim/placed-deer'
    export * from './packages/waterfall-core/src/sim/placed-patches'
    export { rootedPatches } from './packages/waterfall-core/src/gpu/planting'
    export { patchBoard } from './packages/waterfall-core/src/ui/placement/patches'
    export { sphereBoard, sphereMoves } from './packages/waterfall-core/src/ui/placement/spheres'
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin':'empty', '.css':'empty', '.wgsl':'empty', '.webp':'empty' },
})
const p = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const root = { x: 0, z: 0 }

test('attraction has a breakaway radius, a precision bypass and no hard grid', () => {
  const sites = [root, { x: .2, z: 0 }]
  for (const unit of [50,100]) {
    const drag = new p.Session({ sites, snap: 8, resolve: point => point.z < 1 ? { ...point, value: point } : undefined }, unit, root)
    assert.equal(drag.move({ x: 3 / unit, z: 0 }).result.value, root)
    assert.equal(drag.move({ x: 11 / unit, z: 0 }).result.value, root)
    assert.equal(drag.move({ x: .21, z: 0 }, true).snapped, false)
    assert.equal(drag.move({ x: .75, z: 0 }).result.x, .75)
    assert.equal(drag.move({ x: 0, z: 2 }).result, undefined)
  }
})
test('geometry queries distinguish space under a canopy, through it and above it', () => {
  const t = new m.Terrain(new Float32Array(), 0)
  t.heights.fill(0)
  const world = new p.World(t, .4, [{ ...root, top: 4, bottom: 1.5, radius: .5 }])
  const bounds = { wide: .2, high: .2, deep: .2 }
  assert.equal(world.sample(root).depth, .4)
  assert.equal(world.free(root, 1, bounds), true)
  assert.equal(world.free(root, 2, bounds), false)
  assert.equal(world.free(root, 5, bounds), true)
  assert.equal(world.floor(root, bounds), 4)
  assert.equal(world.free({x:1, z:0}, 2, bounds), true)
})
test('a sphere moves continuously, keeps motion and clears the same rock at a higher elevation', () => {
  const terrain = new m.Terrain(new Float32Array(), 0)
  terrain.rocks = [{ left: 3, right: 5, z: 2, deep: .7, top: 3 }]
  const sim = { time: 0, terrain, riverTravel: 0, spheres: { responses: [] } }
  const s = { ...m.defaults, orbCount: 1, orbLead: 1, orbRadius: .3, orbDrift: 0, orbY: 1, orbX: 0, orbZ: 1 }
  const low = p.sphereBoard(s, sim, 'Fixed')
  const above = { x: 4.17, z: 2.09 }
  assert.equal(low.resolve(above), undefined)
  const high = p.sphereBoard({ ...s, orbY: 6 }, sim, 'Fixed').resolve(above)
  assert.equal(high.value.orbX, above.x)
  assert.equal(high.value.orbZ, above.z)
  assert.equal(high.value.orbY, 6)
  assert.equal('orbRadius' in high.value, false)
  const follow = p.sphereBoard(s, sim, 'Follow')
  assert.ok(follow.resolve(above).value.orbY > 3)
  assert.equal(follow.resolve({ x: 13, z: 2 }), undefined)
  assert.equal(low.resolve({ x: -3.52, z: 2 }).value.orbX, -3.52)
})
test('patch identity, inherited slots, removed slots and local traits survive links and files', async () => {
  const list = []
  list[2] = null
  list[15] = { ...p.patchDefaults, kind: 9, scale: 15, glow: 12, count: 3, spread: 135, x: -3.25, z: 4.93 }
  const text = p.writePatches(list)
  assert.deepEqual(p.readPatches(text), list)
  assert.equal(p.writePatches([]), '')
  for (const bad of [null, 1, '1', '1ZZAAAAAAAA', '1ABAAAAAAAAABAAAAAAAA', text+'!']) assert.throws(() => p.readPatches(bad))
  const s = m.validateSettings({ ...m.preset(0), mushroomPatches: text, fungi: 52 })
  const file = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
  const link = await m.shareURL(file, m.playSite)
  for (const json of [file, await m.readShare(new URL(link).hash)]) {
    assert.equal(m.restoreScene(json, new m.CameraRig(), new m.Simulation()).settings.mushroomPatches, text)
  }
})
test('moving one root preserves neighbours and trees, respects the flood and returns to Auto exactly', () => {
  const terrain = new m.Terrain(new Float32Array(), 0)
  terrain.heights.fill(.5)
  const s = { ...m.defaults, fungi: 32 }
  const before = new Float32Array(128)
  p.rootedPatches(s, terrain, before)
  const { board } = p.patchBoard(s, terrain, 0, () => {})
  const site = board.resolve({ x: -6, z: 2 })
  assert.ok(site)
  const placed = { ...s, ...site.value }
  const data = new Float32Array(128)
  p.rootedPatches(placed, terrain, data)
  assert.deepEqual(data.slice(0,64), before.slice(0,64))
  assert.deepEqual(data.slice(68), before.slice(68))
  assert.equal(data[64], site.x)
  assert.equal(data[67], p.patchBits(p.patchDefaults))
  assert.equal(p.patchBoard(placed, terrain, 1, () => {}).board.resolve(site), undefined)
  p.rootedPatches({ ...placed, floodEnabled:true, floodBase:1 }, terrain, data, true)
  assert.ok(data[65] < -50)
  p.rootedPatches(s, terrain, data, true)
  assert.deepEqual(data, before)
})

const flat = (height = .35) => {
  const terrain = new m.Terrain(new Float32Array(), 0)
  terrain.heights.fill(height)
  return terrain
}
const simulation = terrain => ({ time: 0, terrain, riverTravel: 0, spheres: { responses: [] } })
const orbs = { ...m.defaults, orbAnchor: 0, orbCount: 1, orbLead: 1, orbX: 0, orbY: 1, orbZ: 2, orbRadius: .35, orbDrift: 0, orbPulse: 0 }
const grove = { ...m.defaults, fungi: 48 }
const mushroom = { ...p.patchDefaults, x: -5, z: 2 }

test('two neighbouring targets do not fight over the pointer', () => {
  const a = root, b = { x: 1, z: 0 }, magnet = new p.Magnet()
  assert.equal(magnet.pick({x:.49,z:0}, [a,b], .6), a)
  for (let i = 0; i < 200; i++) assert.equal(magnet.pick({x:.5+.1*Math.sin(i), z:0}, [a,b], .6), a)
  assert.equal(magnet.pick({x:1.01,z:0}, [a,b], .6), b)
  assert.equal(magnet.pick(b, [a,b], 0), undefined)
})
test('a drag across an occupied print reaches the adjacent free print on a narrow bank map', () => {
  const occupied = { x: -3.65, z: -3.3 }, free = { x: -5, z: -3.3 }
  for (const width of [245, 370, 402]) for (const slack of [5, 9]) {
    const unit = width / 15.4, magnet = new p.Magnet()
    const pass = x => magnet.pick({ x, z: -3.3 }, [occupied, free], Math.max(.45, 17 / unit), 'markers')
    assert.equal(pass(occupied.x), occupied)
    for (const x of [-4.30, -4.37, -4.29]) assert.equal(pass(x), occupied)
    assert.equal(pass(free.x + slack / unit), free)
    assert.equal(pass(-4.31), free)
    assert.equal(pass(occupied.x - slack / unit), occupied)
  }
})
test('a bad suggestion cannot block an otherwise valid free drop', () => {
  const s = new p.Session({ sites: [root], snap: 16, resolve: pos => pos.x ? { ...pos, value: 1 } : undefined }, 100, 0)
  assert.equal(s.move(root).result, undefined)
  assert.equal(s.move({ x:.05, z:0 }).result.value, 1)
  assert.equal(s.move({ x:.05, z:0 }).snapped, false)
})
test('an empty sphere group can be picked up without silently resizing or retiming it', () => {
  const s = { ...orbs, orbCount: 0, orbRadius: .78, orbOrbit: .3 }
  const b = p.sphereBoard(s, simulation(flat()), 'Follow')
  const placed = b.resolve({x:2.79,z:1.98})
  assert.equal(placed.value.orbCount, 1)
  assert.equal(b.start.orbCount, 0)
  assert.equal(s.orbCount, 0)
  assert.deepEqual({ ...s, ...placed.value, ...b.start }, s)
  assert.equal('orbRadius' in placed.value || 'orbOrbit' in placed.value, false)
})
test('solid columns stay closed at every height even under the edge of a large footprint', () => {
  const t = flat()
  t.solid = new Uint8Array(t.heights.length)
  t.solid[t.cell(2, 1)] = 1
  for (const mode of ['Fixed', 'Follow', 'Water']) {
    const b = p.sphereBoard({ ...orbs, orbY: 12 }, simulation(t), mode)
    assert.equal(b.resolve({x:2.1,z:1}), undefined)
    assert.ok(b.resolve({x:3.5,z:1}))
  }
})
test('following the surface raises the group by exactly the change in footing then descends', () => {
  const t = flat(.5)
  t.rocks = [{ left: 3, right: 5, z: 2, deep: .6, top: 3.5 }]
  const b = p.sphereBoard({ ...orbs, orbY: 2 }, simulation(t), 'Follow')
  assert.equal(b.resolve({ x: 4, z: 2 }).value.orbY, 5)
  assert.equal(b.resolve({ x: -4, z: 2 }).value.orbY, 2)
})
test('water contact is intentional at fixed height, while follow stays above high water', () => {
  const t = flat(-2), s = { ...orbs, orbY: .12, floodEnabled: true, floodBase: .8, floodPulse: 0 }
  assert.equal(p.sphereBoard(s, simulation(t), 'Fixed').resolve(root).value.orbY, .12)
  assert.ok(p.sphereBoard(s, simulation(t), 'Follow').resolve(root).value.orbY > .8)
})
test('orbit envelope prevents a satellite sweeping through a rock even when the centre is clear', () => {
  const t = flat(-2)
  t.rocks = [{ left: 2, right: 3, z: 0, deep: .5, top: 4 }]
  assert.ok(p.sphereBoard(orbs, simulation(t), 'Fixed').resolve(root))
  const moving = { ...orbs, orbCount: 3, orbWidth: 3, orbOrbit: .3, orbYaw: 0, orbRoll: 0 }
  assert.equal(p.sphereBoard(moving, simulation(t), 'Fixed').resolve(root), undefined)
})
for (const mode of ['Water','Fixed','Follow']) test(`SPHERES ${mode} retains the curved river anchor after saving`, () => {
  const s = { ...orbs, orbAnchor: 2, riverEnabled: true, riverLength: 15, orbRide: .3, orbAlong: 4, orbAcross: 10, orbClear: 2.1 }
  const b = p.sphereBoard(s, simulation(flat()), mode)
  const old = p.sphereAnchor(s, 0)
  for (const d of [1.4, 3.25, 8, 13.8]) for (const u of [-.24, 0, .24]) {
    const pt = p.riverPoint(s, d, u), move = b.resolve(pt)
    assert.ok(move, `${d}, ${u}`)
    const next = m.validateSettings({ ...s, ...move.value })
    assert.equal(next.orbAnchor, 2)
    assert.equal(next.orbRide, 0)
    const at = p.sphereAnchor(next, 0)
    assert.ok(p.distance(pt, at) < .05)
    assert.ok(p.distance(move, at) < 1e-6)
    if (mode === 'Fixed') assert.ok(Math.abs(at.y - old.y) < .01)
    else assert.equal(next.orbClear, s.orbClear)
  }
  assert.equal(b.resolve({x:11,z:7}), undefined)
})
test('the spatial registry includes a trunk, crown and the moving deer path', () => {
  const terrain = flat()
  const s = { ...m.defaults, xmasTrees: p.writeTrees([{x:-4,z:2,height:4,turn:0}]),
    deer:p.writeDeer([{x:4,z:3,heading:0,stance:'Walking',role:'female'}]) }
  const objects = p.occupied(s, terrain)
  assert.ok(objects.length > 3)
  assert.ok(objects[0].radius < objects[1].radius)
  assert.equal(objects[0].top, objects[1].bottom)
  assert.ok(objects.slice(2).every(o => o.top > o.bottom))
})
test('all 16 slots round trip with distinct centimetres and no collisions in the shader payload', () => {
  const list = Array.from({length:16}, (_,i) => ({ x:(i-8)/100, z:(i+3)/100, kind:i%10, count:1+i%5, scale:1+i%15, glow:i, spread:i*17 }))
  assert.equal(p.writePatches(list).length,161)
  assert.deepEqual(p.readPatches(p.writePatches(list)),list)
  assert.throws(() => p.writePatches([...list, null]))
  for (let i=0;i<16;i++) {
    const patch = list[i], bits = Math.fround(p.patchBits(patch))
    assert.equal(bits & 511, patch.spread)
    assert.equal((bits >> 9) & 7, patch.count)
    assert.equal((bits >> 12) & 15, patch.kind)
    assert.equal((bits >> 16) & 15, patch.scale)
    assert.equal(bits >> 20, patch.glow)
  }
})
test('truncation, bad version, illegal slots, noncanonical order and reserved values never load', () => {
  const text = p.writePatches([mushroom, null])
  for (let i = 1; i < text.length; i++) if (i !== 11) assert.throws(() => p.readPatches(text.slice(0,i)))
  for (const bad of ['2'+text.slice(1), '1'+text.slice(11)+text.slice(1,11), text.repeat(9),
    '1ABAAAAAAAAABAAAAAAAA', '1ABAAAA____', '1ABAAAAAAAB', '1ABAAAAAA-A']) assert.throws(() => p.readPatches(bad))
})
test('a custom patch on a ledge has its spread limited without losing the original request', () => {
  const t=flat()
  t.heights[t.cell(mushroom.x + t.spacing, mushroom.z)] = -2
  const s={...grove,mushroomPatches:p.writePatches([mushroom])}, roots=new Float32Array(128)
  p.rootedPatches(s,t,roots)
  assert.ok(roots[65] > -50)
  assert.ok((roots[67] & 511) < 256)
  assert.equal(p.readPatches(s.mushroomPatches)[0].spread,256)
})
test('growing from an empty slot creates the right population and leaves the template alone', () => {
  const s={ ...grove, fungi:0 }, t=flat()
  const b=p.patchBoard(s,t,5,()=>{}).board
  const move=b.resolve({x:-6,z:2})
  assert.equal(move.value.fungi,6)
  assert.equal(p.readPatches(move.value.mushroomPatches)[5].x,-6)
  assert.equal(s.fungi,0)
  assert.equal(s.mushroomPatches,'')
})
for (const name of ['Ring','Cluster','Trail']) test(`${name} respects separation, repeats exactly and refuses submerged ground`, () => {
  const t=flat(), editor=p.patchBoard(grove,t,0,()=>{})
  const result=editor.arrange(name)
  assert.ok(result)
  assert.deepEqual(editor.arrange(name), result)
  const placed=p.patchBoard({...grove,...result},t,0,()=>{}).board.pieces
  assert.equal(placed.length,16)
  for (const a of placed) for (const b of placed) if (a!==b) assert.ok(p.distance(a,b) >= .30999)
  assert.equal(p.patchBoard(grove,flat(-3),0,()=>{}).arrange(name),undefined)
})
test('the renderer uploads custom roots on the next draw, suppresses removed roots and restores automatic roots', () => {
  const { s, renderer, sim, output, rig, maps } = setup({fungi: 48})
  const draw = mushroomPatches => {
    renderer.render(output, rig, sim, { ...s, mushroomPatches }, 0)
    return globalSpan(renderer.windowFrame.globals.subarray(0, globalsLength), 'roots').slice()
  }
  try {
    const auto = draw('')
    const slot = Array.from({length:16},(_,i)=>i).find(i=>auto[65+4*i]>-50)
    assert.notEqual(slot,undefined)
    const index=64+slot*4
    const patches=[]
    patches[slot]={...mushroom,x:auto[index],z:auto[index+2],kind:8,glow:15,scale:12}
    const moved=draw(p.writePatches(patches))
    assert.equal(moved[index+3]>>20,15)
    assert.deepEqual(moved.slice(0,index),auto.slice(0,index))
    assert.deepEqual(moved.slice(index+4),auto.slice(index+4))
    patches[slot]=null
    assert.ok(draw(p.writePatches(patches))[index+1]<-50)
    assert.deepEqual(draw(''),auto)
  } finally { renderer.destroy(); output.destroy(); maps.destroy() }
})

// Keep both sets of placement cases when the gallery is reordered.
for (const name of [
  'Hidden Sanctuary', 'The Melt Line', 'Palm Spring', 'Golden Hour', 'Silver Meadow', 'Macaw Crossing',
  'First Snow', 'Paper Canyon', 'A Fire in the Snow', 'Storm Organ', 'Fish in the Monitor', 'Rose Plotter',
  'The Choir below the Dam', 'The White Causeway', 'A Room for Noon', 'Two Little Pines', 'Liquid Negative', 'Green Counterpoint',
]) {
  test(`SPHERES map agrees with committed coordinates at 81 points in ${name}`, () => {
    const index = m.presetIndex(name)
    assert.ok(index >= 0, name)
    const s = { ...m.preset(index), orbCount: 1, orbAnchor: 0, orbRadius: .42, orbLead: 1, orbY: 2 }
    const board = p.sphereBoard(s, simulation(m.landscapes.read(s).terrain), 'Follow')
    let valid = 0
    for (let i=0; i<81; i++) {
      const point={x: (i%9-4)*1.27, z: Math.floor(i/9)*1.05-.7}
      const result=board.resolve(point)
      if (!result) continue
      valid++
      const settings=p.applyPatch(s,result.value)
      const anchor=p.sphereAnchor(settings,0)
      assert.ok(p.distance(point,anchor)<.01)
      assert.equal(anchor.y,result.value.orbY)
      assert.ok(Number.isFinite(anchor.y) && anchor.y>=0 && anchor.y<=12)
      assert.equal(s.orbRadius,settings.orbRadius)
      assert.equal(s.orbSeed,settings.orbSeed)
      assert.equal(s.orbMaterial,settings.orbMaterial)
    }
    assert.ok(valid > 0)
  })
}

test('undo/redo restores a patch and a sphere move independently, including after a reload', () => {
  const s=m.preset(0), history=new p.EditHistory(0,s,0), line=history.line
  const patch=p.applyPatch(s,{mushroomPatches:p.writePatches([mushroom]),fungi:32})
  history.edit(line,patch)
  const moved=p.applyPatch(patch,{orbCount:1,orbX:4.2,orbY:2.4,orbZ:3.48})
  history.edit(line,moved)
  assert.equal(history.back(),1)
  history.go(line,1,patch)
  assert.equal(history.ahead(),2)
  const base=m.preset(0)
  assert.equal(history.state(0,base).mushroomPatches,'')
  assert.equal(history.state(1,base).mushroomPatches,patch.mushroomPatches)
  assert.equal(history.state(1,base).orbX,s.orbX)
  assert.equal(history.state(2,base).orbX,4.2)
  assert.equal(history.state(2,base).mushroomPatches,patch.mushroomPatches)
})
test('a removed slot stays absent after editing a neighbour, then Reset inherits its original root', () => {
  const t=flat(), original=p.patchBoard(grove,t,2,()=>{})
  const deleted={ ...grove,...original.change(null) }
  const moved=p.patchBoard(deleted,t,4,()=>{}).board.resolve({x:-6,z:2})
  const editor=p.patchBoard({...deleted,...moved.value},t,2,()=>{})
  assert.equal(editor.current,undefined)
  const restored=p.patchBoard({...deleted,...editor.change(undefined)},t,2,()=>{})
  assert.equal(restored.current.x,original.current.x)
  assert.equal(restored.current.z,original.current.z)
  assert.equal(p.readPatches(restored.board.start.mushroomPatches)[4].x,-6)
})
test('a grove cannot put a patch in a solid column or on another trunk',()=>{
  const t=flat(), s={...grove,xmasTrees:p.writeTrees([{x:-5,z:2,height:4,turn:0}])}
  t.solid=new Uint8Array(t.heights.length)
  t.solid[t.cell(6,3)]=1
  const board=p.patchBoard(s,t,0,()=>{}).board
  assert.equal(board.resolve({x:6,z:3}),undefined)
  assert.equal(board.resolve({x:-5,z:2}),undefined)
})

for (const mode of ['Ring', 'Trail', 'Cluster']) {
  test(mode + ' preserves individual traits without copying the selected species to automatic neighbours', () => {
    const chosen = { ...mushroom, kind: 8, glow: 1, count: 2, spread: 10, scale: 14 }
    const s = { ...grove, mushroomPatches: p.writePatches([chosen]) }
    const result = p.patchBoard(s, flat(), 0, () => {}).arrange(mode)
    const [first, ...rest] = p.readPatches(result.mushroomPatches)
    assert.ok(first)
    assert.deepEqual(first, { ...chosen, x: first.x, z: first.z })
    assert.ok(rest.some(Boolean))
    for (const item of rest.filter(Boolean)) {
      assert.deepEqual(item, { ...p.patchDefaults, x: item.x, z: item.z })
    }
  })
}

const desired = { ids: ['pair', 'line'], look: { deerSize: 1 }, scene: 'lake' }
const pair = { id: 'pair', text: 'two' }, line = { id: 'line', text: 'three' }, single = { id: 'single', text: 'one' }
const surveying = { groups: [single, line], done: false }
const finished = { ...surveying, done: true }
const pending = (offer, screen = 1) => p.pendingGroup(desired, desired.look, 'lake', [], '', offer, screen)

test('bank suggestions wait for the survey before accepting the second choice', () => {
  assert.equal(pending(undefined), 'wait')
  assert.equal(pending(surveying), 'wait')
  assert.equal(pending(finished), line)
})
test('the preferred arrangement can be placed before the survey ends', () => {
  assert.equal(pending({ ...surveying, groups: [...surveying.groups, pair] }), pair)
})
test('a portrait window can fall back to a single animal even when a wider group fits', () => {
  assert.equal(pending(finished, .56), single)
})
test('an exhausted empty survey ends the pending look', () => {
  assert.equal(pending({ groups: [], done: true }), 'empty')
})
test('scene replacement, undo and manual placement each supersede a queued group', () => {
  assert.equal(p.pendingGroup(desired, desired.look, 'next', [], '', finished), 'cancel')
  assert.equal(p.pendingGroup(desired, { deerSize: .5 }, 'lake', [], '', finished), 'cancel')
  assert.equal(p.pendingGroup(desired, desired.look, 'lake', [], 'existing', undefined), 'cancel')
})
test('a pinned setting can differ while waiting for places', () => {
  assert.equal(p.pendingGroup(desired, { deerSize: .5 }, 'lake', ['deerSize'], '', finished), line)
})

test('the full pool and both outer banks are reachable without rounding back into the map', () => {
  const board = p.sphereBoard(orbs, simulation(flat(-1)), 'Fixed')
  for (const x of [-12, -11.99, -8, 0, 8, 11.99, 12]) {
    for (const z of [-6, 0, 3, 12, 18]) {
      const result = board.resolve({ x, z })
      assert.deepEqual([result.value.orbX, result.value.orbZ], [x, z])
    }
  }
  for (const point of [{x: -12.01,z: 0}, {x:12.01,z: 0}, {x:0,z: -27.01}, {x:0,z:34.01}]) {
    assert.equal(board.resolve(point), undefined)
  }
})
test('Follow blocks a sweep above the elevation ceiling instead of clipping the orbit', () => {
  const terrain = flat()
  terrain.rocks = [{ left: 2, right: 4, z: 0, deep: 1, top: 12 }]
  const board = p.sphereBoard(orbs, simulation(terrain), 'Follow')
  assert.equal(board.resolve({ x: 3, z: 0 }), undefined)
  assert.ok(board.resolve({ x: -3, z: 0 }))
})
test('a fixed group cannot pass through the crown of a tree but can go over it', () => {
  const terrain = flat()
  const s = { ...orbs, xmasTrees: p.writeTrees([{ x: -4, z: 2, height: 4, turn: 0 }]) }
  const crown = p.occupied(s, terrain)[1]
  const board = y => p.sphereBoard({ ...s, orbY: y }, simulation(terrain), 'Fixed')
  assert.equal(board((crown.top + crown.bottom) / 2).resolve(crown), undefined)
  assert.ok(board(crown.top + 2).resolve(crown))
})

test('a river surface can support a floating object without unblocking the ground or a wall in the same cell', () => {
  const t = flat(0)
  const face = (y, kind) => [-1,y,-1, 0,1,0,kind,-1, 0,y,1, 0,1,0,kind,-1, 1,y,-1, 0,1,0,kind,-1]
  const bed = face(1, .01), wall = face(1.5, 5)
  const box = { wide: .1, deep: .1 }
  for (const other of [[], wall]) {
    const mesh = new Float32Array([...bed, ...other])
    Object.assign(t, p.solidLayers(t, mesh, mesh.length / 8, { start: 0, end: 3 }))
    assert.equal(p.floorAt(t, 0, 0, box), Infinity)
    assert.equal(p.floorAt(t.copy(), 0, 0, box, true), other.length ? Infinity : -Infinity)
  }
})

test('a high river still covers the ground when the last distant wall is removed', () => {
  const t = flat(0), box = { wide: .1, deep: .1 }
  const face = (x, y, kind) => [x-1,y,-1, 0,1,0,kind,-1, x,y,1, 0,1,0,kind,-1, x+1,y,-1, 0,1,0,kind,-1]
  const river = face(0, 3, .01), wall = face(5, 1.5, 5)
  for (const [before, after] of [[[], []], [wall, []], [[], wall]]) {
    const mesh = new Float32Array([...before, ...river, ...after])
    const start = before.length / 8
    Object.assign(t, p.solidLayers(t, mesh, mesh.length / 8, { start, end: start + 3 }))
    assert.equal(p.floorAt(t, 0, 0, box), Infinity)
    assert.equal(p.floorAt(t.copy(), 0, 0, box, true), -Infinity)
  }
})

test('Hidden Sanctuary permits Lip and Bend after the river is built, including repeat moves and reload', () => {
  const base = m.preset(m.presetIndex('Hidden Sanctuary'))
  const dry = m.landscapes.read(base).terrain
  const first = p.placeSpheres(base, 'Bend', dry)
  assert.equal(first.patch.riverEnabled, true)
  let s = p.applyPatch(base, first.patch)
  const wet = m.landscapes.read(s).terrain
  assert.notEqual(wet, dry)
  const point = p.riverPoint(s, .36 * s.riverLength)
  assert.ok(wet.solid[wet.cell(point.x, point.z)], 'ground users still see the river')
  for (const name of ['Pool','Lip','Bend','Pool','Lip','Bend']) {
    const result = p.placeSpheres(s, name, wet)
    assert.ok(result, name)
    s = m.validateSettings(p.applyPatch(s, result.patch))
    assert.equal(s.orbAnchor, name === 'Bend' ? 2 : name === 'Lip' ? 1 : 0)
  }
  const board = p.sphereBoard(s, simulation(wet), 'Follow')
  assert.ok(board.resolve(p.sphereAnchor(s)))
  for (let i = 0; i <= 120; i++) assert.ok(board.resolve(p.riverPoint(s, i / 10)), 'river at ' + i / 10)
  const rock = wet.copy()
  rock.rocks = [{ left: -4, right: 4, z: point.z, deep: 2, top: 30 }]
  assert.equal(p.placeSpheres(s, 'Bend', rock), undefined)
  assert.equal(p.sphereBoard(s, simulation(rock), 'Follow').resolve(point), undefined)
})

test('a moving bank has a finite top in river coordinates, including past the pool raster', () => {
  const s = { ...orbs, riverEnabled: true, riverLength: 16, orbAnchor: 2, orbClear: .3, meander: 2.4 }
  const t = flat()
  t.channelSolid = new Uint8Array(t.heights.length)
  const station = p.riverPoint(s, 10)
  assert.ok(t.cell(station.x, station.z) < 0)
  // A rock at the centre of the straight reference strip, four metres above it.
  t.channelRocks = new Float32Array([-.84,-.6,-13.4,-13.1,10.48])
  const follow = p.sphereMoves(s, t, 'Follow')
  assert.ok(follow.river(10, 0).value.orbClear > 2)
  assert.equal(follow.river(10, 0, .3), undefined)
  assert.equal(follow.river(10, 0, 5).value.orbClear, 5)
  assert.ok(follow.river(7, 0, .3))
  assert.equal(p.sphereBoard(s, simulation(t), 'Water').resolve(station), undefined)
})

test('the same orbit fits a landmark, a river drag and exact edits without changing its position', () => {
  const s = { ...m.preset(m.presetIndex('Hidden Sanctuary')), ...p.motions.Orbit, orbCount: 1, riverEnabled: true }
  const t = m.landscapes.read(s).terrain
  assert.ok(t.channelRocks.length)
  for (const name of ['Lip', 'Bend', 'Source']) {
    const result = p.placeSpheres(s, name, t)
    assert.ok(result, name)
    const placed = { ...s, ...result.patch }
    const next = p.sphereBoard(placed, simulation(t), 'Water').resolve(p.sphereAnchor(placed))
    assert.ok(next, name)
    assert.equal(next.value.orbClear, result.patch.orbClear)
    const added = p.placeSpheres({ ...placed, orbCount: 2 }, 'Here', t)
    assert.deepEqual([added.patch.orbAlong, added.patch.orbAcross], [placed.orbAlong, placed.orbAcross])
  }
  const rock = t.copy()
  rock.rocks = [{left:-6, right:6, z:-7.6, deep:2.5, top:30}]
  assert.equal(p.fitSpheres(s, rock, undefined, 'Bend'), undefined)
  assert.ok(p.fitSpheres(s, rock, undefined, 'Pool'))
})

test('fitting Bend clears the downstream crest and keeps the shot and landmark', () => {
  const s = { ...m.preset(m.presetIndex('Hidden Sanctuary')), riverEnabled: true, orbCount: 1 }
  const terrain = m.landscapes.read(s).terrain
  for (const aspect of [1366 / 768, 390 / 844]) {
    const view = p.openingShot(s, terrain, aspect), before = view.vp.toArray()
    const fit = p.fitSpheres(s, terrain, view, 'Bend')
    assert.equal(fit.name, 'Bend')
    assert.equal(fit.patch.orbAnchor, 2)
    const placed = { ...s, ...fit.patch }, at = p.sphereAnchor(placed)
    const horizon = p.channelHorizon(placed, at, view.camera.position)
    assert.ok(Number.isFinite(horizon) && at.y - p.room(placed).high >= horizon)
    assert.deepEqual(view.vp.toArray(), before)
  }
})
