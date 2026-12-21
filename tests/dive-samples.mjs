import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function diveSamples(dir, index, scene, expose, shot) {
  const settings = { ...scene, diveEnabled: true, diveLoop: false, diveEase: 0, diveHeight: -.88 }
  const audit = {}
  const frame = async (name, patch = {}, age) => {
    const grab = age === undefined ? {} : { dive: { progress: 1, phase: 0, age, touched: true } }
    const view = await expose({ ...settings, ...patch }, index + '-' + name, grab)
    console.log(name, view.picture.mean.toFixed(2), view.eye.map(v => v.toFixed(2)))
    audit[name] = view
    return grab.reference
  }
  function compare(name, a, b) {
    let mean = 0, changed = 0, largest = 0
    for (let i = 0; i < a.length; i += 4) {
      const delta = Math.abs(a[i] - b[i]) + Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2])
      mean += delta
      if (delta > 3) changed++
      largest = Math.max(delta, largest)
    }
    audit[name] = { changed, mean: mean * 4 / (3 * a.length), largest }
    return largest
  }
  const off = await frame('dry', { diveEnabled: false })
  const beneath = await frame('beneath', { diveBubbles: 0 })
  const bubbles = await frame('air', { diveBubbles: 100 })
  const thin = await frame('clear', { absorption: .05, clearWater: 3.8, diveBubbles: 0 })
  const deep = await frame('deep', { diveHeight: -2.2 })
  const b = await frame('shallow', { diveHeight: -.23 })
  for (const y of [-.06, -.03, 0, .03, .06]) await frame('line'+Math.round(y*100), { diveHeight: y, diveWet: 0 })
  // Approach the impact so small air cells resolve at laptop scale.
  const near = {
    path: 'Manual', frameRadius: 4.5, frameYaw: 0, framePitch: 0, frameY: .18, frameZ: -.7,
    frameX: -.53, absorption: .26, clearWater: 2.4, diveHeight: -.72,
    diveBubbles: 100, aperture: 0, ripple: 48, leafFall: 0, spray: 0, jetSpray: 0,
  }
  const nearDry = await frame('quiet', { ...near, diveBubbles: 0 })
  const nearFine = await frame('fine', { ...near, foamCell: 7 })
  const nearLarge = await frame('coarse', { ...near, foamCell: 32 })
  const upward = await frame('upward', { ...near, frameY: 5, diveHeight: -1.4 })
  if (shot.title === 'The Fourteenth Mark' && shot.frames === 1 && shot.width >= 384) {
    // The mossy arch should cross the middle third of the refracted window.
    // A short ray produced blue sky across the entire stone span on Low.
    const { width, height } = shot
    let stone = 0, count = 0
    for (let y = Math.round(height * .19); y < Math.round(height * .30); y++) {
      for (let x = Math.round(width * .36); x < Math.round(width * .64); x++) {
        const i = (y * width + x) * 4
        if (upward[i + 1] > upward[i + 2] + 8) stone++
        count++
      }
    }
    audit.arch = { stone, count }
    assert.ok(stone > count * .75, 'Missing stone arch on ' + scene.quality)
  }
  await frame('rolled', { ...near, diveHeight: 0, roll: 25, diveWet: 0 })
  compare('entry', nearDry, nearFine)
  compare('size', nearFine, nearLarge)
  const high = { diveHeight: .61, diveWet: 100, diveDry: 4 }
  const clean = await frame('clean', high)
  const wet = await frame('wet', high, .22)
  const late = await frame('late', high, 3.3)
  const expired = await frame('expired', high, 5)
  const noFilm = await frame('disabled', { ...high, diveWet: 0 }, .22)
  const again = await frame('again', { diveEnabled: false, diveHeight: -1.3, diveWet: 100, diveBubbles: 100 })
  compare('submerge', beneath, off)
  compare('density', bubbles, beneath)
  compare('absorption', thin, beneath)
  compare('different depths', deep, b)
  compare('drip', wet, clean)
  compare('residue', late, clean)
  compare('dry again', expired, clean)
  compare('no film', noFilm, clean)
  compare('bypass', off, again)
  await writeFile(join(dir, index+'-dive.json'), JSON.stringify(audit, null, 2))
  for (const key of ['no film', 'dry again', 'bypass']) assert.equal(audit[key].largest, 0, key)
  for (const key of ['submerge', 'density', 'absorption', 'different depths', 'drip', 'entry', 'size']) assert.ok(audit[key].changed, key)
  assert.ok(audit.residue.mean < audit.drip.mean)
}
