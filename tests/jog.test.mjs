import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({ entryPoints:['src/sim/jog-kernel.ts'], bundle:true, format:'esm', write:false, target:'es2022' })
const { jogKernel } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const rate = 8000
function desk() {
  const tape = jogKernel(rate, 2)
  tape.command({type:'start'})
  let frame = 0
  const render = (size, live = false) => {
    const a = Float32Array.from({length:size}, () => .1 * Math.sin(frame++ * Math.PI / 80))
    const b = a.map(x => -x / 2)
    const left = new Float32Array(size), right = new Float32Array(size)
    tape.process(a,b,left,right)
    if (live) assert.deepEqual(left,a)
    assert.ok(left.every((v,i) => v === -2*right[i] && Number.isFinite(v)))
    return left
  }
  return { ...tape, render }
}

test('tape runs backward at hand speed, coasts into forward playback and never captures itself', () => {
  const d = desk()
  d.render(rate*3,true)
  assert.equal(d.position().available,2)
  for (let i=0;i<25;i++) {
    d.command({type:'turn',seconds:-.02})
    d.render(80)
  }
  assert.ok(d.position().speed < -1.4 && d.position().speed > -2.6)
  d.command({type:'release', inertia: .2})
  d.render(rate/2)
  const t = d.position().behind
  assert.ok(t > .6 && t < 1.3)
  const played = d.render(rate*3)
  assert.ok(Math.abs(d.position().behind - t) < 1e-6)
  for(let i=0;i<played.length;i+=97)
    assert.ok(Math.abs(played[i] - .1*Math.sin((rate*3.75+i-rate*t)*Math.PI/80))<.001)
  d.command({type:'live'})
  d.render(256)
  d.render(200,true)
})

test('stop, oldest boundary, volume and pause all respect the speaker branch', () => {
  const d = desk()
  d.render(rate,true)
  d.command({type:'brake',strength:1})
  d.render(rate/2)
  assert.ok(d.render(32).every(x=>Math.abs(x)<.0001))
  d.command({type:'turn',seconds:-80})
  d.render(rate)
  assert.equal(d.position().behind,2)
  d.command({type:'release',inertia:0})
  d.render(1000)
  d.command({type:'level',value:0})
  d.render(1000)
  assert.ok(d.render(32).every(x=>Math.abs(x)<.0001))
  d.command({type:'sleep'})
  d.render(250)
  assert.equal(d.position().behind,0)
})
