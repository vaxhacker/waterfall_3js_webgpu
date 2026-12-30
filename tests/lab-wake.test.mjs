import { test } from 'node:test'
// Isolated CPU test for an actual placed boulder. No app, camera or audio.
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { placeRocks } from './src/gpu/placed-rocks'
      export { preset, presets } from './src/sim/settings'
      export { Terrain } from './src/sim/terrain'
      export { seatRocks } from './src/sim/rock-seat'
      export { labWake, wakeVelocity } from './src/sim/lab-wake'
      export { poolFlow, evenTransit } from './src/sim/pool-flow'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
test('the first waterline rock turns the current only downstream', () => {
  const index = m.presets.findIndex(s => s.name === 'The Stone Says No')
  assert.ok(index >= 0)
  const settings = {
    ...m.preset(index), rocks: '2BA', riverEnabled: false, rockSpray: 1, flow: 10.5, lip: 1.4,
    current: 1.2, foamDrift: 1.4, foamCurl: .4, foamFeed: 1.5, foamLife: 6, labWake: 1, timeScale: 1,
  }
  const bed = new m.Terrain(new Float32Array(), 0, settings.basin)
  const { terrain } = m.placeRocks(m.seatRocks(settings), bed)
  assert.equal(terrain.rocks?.length, 1)
  const wake = m.labWake(settings, terrain)
  const [x, z, d, strength] = wake
  assert.equal(strength, 1)
  assert.ok(d > 4 * terrain.spacing)
  assert.ok(terrain.at(x,z)>0)
  const off = [0, 0, 0, 0]
  const rock = terrain.rocks[0]
  for (const patch of [{ labWake: 0 }, { labWake: -1 }, { hardFloor: true }, { riverEnabled: true },
    { rocks: '' }, { freeze: 100 }, { space: 'Klein bottle' }, { space: 'Möbius strip' }]) {
    assert.deepEqual(m.labWake({ ...settings, ...patch }, terrain), off)
  }
  assert.deepEqual(m.labWake(settings, terrain, rock.top), off)
  assert.deepEqual(m.labWake(settings, terrain, Math.min(...rock.under)), off)
  assert.deepEqual(m.labWake(settings, bed), off)
  assert.deepEqual(m.labWake(settings), off)
  assert.equal(m.labWake({ ...settings, labWake: 10 }, terrain)[3], 1)
  assert.deepEqual(m.wakeVelocity(x,z+d,0,0,wake), { vx: 0, vz: 0 })
  const close = (a,b) => assert.ok(Math.abs(a-b)<1e-10, String(a)+' vs '+String(b))
  let peak = 0, min = Infinity, upstream = 0
  for (const [vx,vz] of [[0,1],[0,-1],[1,0],[-1,0],[3,4]]) {
    const U = Math.hypot(vx,vz)
    const zero = m.wakeVelocity(x+vx*d/U,z+vz*d/U,vx,vz,wake)
    close(zero.vx,.4375*vx)
    close(zero.vz,.4375*vz)
    for (let i=-40;i<=40;i++) for (let j=-40;j<=40;j++) {
      const px=x+i*d/20,pz=z+j*d/20
      const w=m.wakeVelocity(px,pz,vx,vz,wake)
      peak=Math.max(peak,Math.hypot(w.vx-vx,w.vz-vz)/U)
      min=Math.min(min,(w.vx*vx+w.vz*vz)/(U*U))
      if (vx*i+vz*j<=0) upstream=Math.max(upstream,Math.hypot(w.vx-vx,w.vz-vz))
    }
  }
  assert.ok(peak<.573 && min>.427 && upstream<1e-10)
  const transit = m.evenTransit(settings)
  const baseSettings = { ...settings, labWake: 0 }
  const base = m.poolFlow(baseSettings,transit,1,terrain)
  const changed = m.poolFlow(settings,transit,1,terrain)

  let changedWet=0, maxDiff=0
  for(let i=0;i<64;i++) for(let j=0;j<64;j++){
    const px=x+(i-32)*d/16,pz=z+(j-16)*d/16
    if(terrain.at(px,pz)>0)continue
    const a=base.velocity(px,pz)
    const b=changed.velocity(px,pz)
    const expected=m.wakeVelocity(px,pz,a.vx,a.vz,wake)
    close(expected.vx,b.vx)
    close(expected.vz,b.vz)
    const diff=Math.hypot(b.vx-a.vx,b.vz-a.vz)
    if(diff>1e-6)changedWet++
    maxDiff=Math.max(maxDiff,diff)
  }
  assert.ok(changedWet>300 && maxDiff>.25)
})
