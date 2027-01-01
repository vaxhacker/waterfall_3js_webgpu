import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: [
    "export * from '@waterfallsim/sdk/geometry'",
    "export * from '@waterfallsim/sdk/sweep'",
    "export { SweepClock as StudioClock } from '@waterfallsim/studio/scene/sweep'",
  ].join('\n'), resolveDir: resolve('packages/waterfall-core/src') },
  bundle: true, write: false, format: 'esm', platform: 'neutral', target: 'es2022',
})
const {
  glideStep, SweepClock, StudioClock, fullSweep, sweepPatterns, mirrorSweep, validSweep, threePointArc, polygon3, sightLine, angle3, distance, measureCurve, cross,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('the Studio A/B transport and the standalone Core clock share one implementation', () => {
  assert.equal(StudioClock,SweepClock)
  for (const pattern of sweepPatterns) {
    const trim = {pattern,from:200,to:800,delay:.25}
    assert.ok(validSweep(trim))
    assert.deepEqual(mirrorSweep(mirrorSweep(trim)),trim)
    const clock = new SweepClock(trim,4,pattern === 'Reverse' ? .8 : .2)
    const p = clock.advance(.75)
    assert.ok(p>.2 && p<.8)
    clock.retime(2)
    assert.ok(Math.abs(p-clock.advance(0))<1e-12)
    assert.ok(Number.isFinite(clock.advance(10000)))
  }
  assert.equal(new SweepClock(fullSweep,4,0).advance(2),.5)
  assert.equal(validSweep({...fullSweep,to:0}),false)
})

test('3D measuring tools distinguish a full path from its chord and flag a collapsed angle', () => {
  const origin = [0,0,0]
  assert.equal(distance(origin,[3,0,4]),5)
  assert.equal(angle3([1,0,0],origin,[0,1,0]),90)
  assert.equal(angle3(origin,origin,[0,0,1]),null)
  assert.deepEqual(cross([1,0,0],[0,1,0]),[0,0,1])
  const line = measureCurve(t => [3*t,4*t,0])
  assert.equal(line.length,5)
  assert.equal(line.change,0)
  const circle = t => [Math.cos(2*Math.PI*t),Math.sin(2*Math.PI*t),0]
  const arc = measureCurve(circle,1024)
  assert.ok(arc.chord < 1e-12)
  assert.ok(Math.abs(arc.length-2*Math.PI)<1e-5)
  assert.ok(arc.change < measureCurve(circle,512).change)
  assert.throws(() => measureCurve(circle,3),RangeError)
  assert.throws(() => measureCurve(() => [1,2,NaN]),RangeError)
})

test('a critically damped fader glides 95% in 110 ms and does not overshoot after a reversal', () => {
  const single = glideStep(0,0,1,.11)
  let travel = {position:0,velocity:0}
  for (let i=0; i<11; i++) travel = glideStep(travel.position,travel.velocity,1,.01)
  assert.ok(Math.abs(single.position-.95)<1e-7)
  assert.ok(Math.abs(travel.position-single.position)<1e-12)
  const back = glideStep(travel.position,travel.velocity,0,.02)
  assert.ok(back.position >= 0 && back.position < travel.position)
  assert.deepEqual(glideStep(0,0,1,.01,0),{position:1,velocity:0,settled:true})
})

test('three points determine a planar arc through the middle point, including the long arc', () => {
  const a = [3,2,3], b = [1,2,5], c = [-1,2,3]
  const r = threePointArc(a,b,c)
  assert.deepEqual(r.circle.center,[1,2,3])
  assert.equal(r.circle.radius,2)
  assert.equal(r.circle.length,2*Math.PI)
  assert.equal(r.circle.sector,2*Math.PI)
  assert.equal(r.area,4)
  assert.equal(r.angle,90)
  assert.equal(threePointArc(a,c,b).circle.length,3*Math.PI)
  assert.equal(threePointArc(a,a,b).circle,null)
  assert.equal(threePointArc(a,[1,2,3],c).circle,null)
  assert.equal(threePointArc(a,[1,2+1e-12,3],c).circle,null)
  const q = sightLine([1,2,3],[1,5,7])
  assert.equal(q.azimuth,90)
  assert.equal(q.chord,5)
  assert.deepEqual(q.midpoint,[1,3.5,5])
  assert.equal(sightLine(a,a).elevation,null)
  assert.equal(sightLine(a,[3,2,4]).grade,null)
})

test('a tilted rectangle has a signed projection, chord perimeter and fan area', () => {
  const points = [[1,2,3],[3,2,3],[3,5,7],[1,5,7]]
  const p = polygon3(points)
  assert.equal(p.perimeter,14)
  assert.equal(p.fanArea,10)
  assert.deepEqual(p.vector,[0,-8,6])
  assert.equal(p.projectedArea,10)
  assert.equal(polygon3(points.reverse()).vector[2],-6)
  const crossed = polygon3([[0,0,0],[1,1,0],[0,1,0],[1,0,0]])
  assert.equal(crossed.projectedArea,0)
  assert.equal(crossed.fanArea,1)
})
