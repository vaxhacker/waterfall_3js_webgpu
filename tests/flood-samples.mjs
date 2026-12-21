import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Keep camera, time and solver state fixed across samples. Integrate only
// the history reservoir. The two equal-level banks differ only in history.
export async function floodSamples(dir, scene, expose) {
  const results = {}
  const render = async (label, settings, age) => {
    const grab = {
      beforeDraw(sim, s) {
        const memory = sim.floodMemory
        memory.clear()
        if (age === undefined) return
        if (age >= 0) for (let i = 0; i < 360; i++) memory.step(s, 1.4, 1 / 120)
        if (age !== 0) memory.step(s, 0, Math.abs(age))
      },
    }
    await expose(settings, label, grab)
    return grab.reference
  }
  function check(name, a, b) {
    let pixels = 0, absolute = 0
    for (let p = 0; p < a.length; p += 4) {
      const distance = Math.abs(a[p] - b[p]) + Math.abs(a[p+1] - b[p+1]) + Math.abs(a[p+2] - b[p+2])
      if (distance > 3) pixels++
      absolute += distance
    }
    results[name] = { pixels, absolute }
    console.log(name, results[name])
    return results[name]
  }
  const off = { ...scene, floodEnabled: false }
  const low = { ...off, floodEnabled: true, floodBase: 0, floodPulse: 0, floodStain: 100, floodMoss: 100, floodDry: 1, floodPocket: 100 }
  const dry = await render('dry', off)
  const empty = await render('empty', low)
  const raised = await render('raised', { ...low, floodBase: .75 })
  const middle = await render('middle', { ...low, floodBase: .75 }, 0)
  const high = await render('high', { ...low, floodBase: 1.4 }, 0)
  const soaked = await render('soaked', low, 0)
  const neutral = await render('neutral', { ...low, floodStain: 0, floodMoss: 0 }, 0)
  const bare = await render('sheen', { ...low, floodMoss: 0 }, 0)
  const moss = await render('moss', { ...low, floodStain: 0 }, 0)
  const late = await render('pockets', low, 6)
  const exposed = await render('drained', { ...low, floodPocket: 0 }, 6)
  // The lowest band stays damp in a steady pool. Use an unflooded
  // shoreline with the same elapsed time for the dry comparison.
  const steady = await render('steady', low, -600)
  const old = await render('old', low, 600)
  const returned = await render('off', { ...off, floodBase: .75 }, 0)
  assert.equal(check('empty reservoir', empty, dry).absolute, 0)
  assert.equal(check('stain and moss off', neutral, dry).absolute, 0)
  assert.equal(check('dry again', old, steady).absolute, 0)
  assert.equal(check('bypass', returned, dry).absolute, 0)
  assert.ok(check('stage', raised, dry).pixels > 0)
  assert.ok(check('flooded pores', middle, raised).pixels > 0)
  assert.ok(check('last mark', high, middle).pixels > 0)
  const stamp = check('drawdown', soaked, dry)
  assert.ok(check('green', moss, dry).pixels > 0)
  assert.ok(check('glints', bare, dry).pixels > 0)
  const held = check('retained at 6s', late, dry)
  const drained = check('open at 6s', exposed, dry)
  assert.ok(held.absolute > drained.absolute && stamp.absolute > held.absolute)
  await writeFile(join(dir, 'flood.json'), JSON.stringify(results, null, 2))
}
