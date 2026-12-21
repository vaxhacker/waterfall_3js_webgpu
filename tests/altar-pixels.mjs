import assert from 'node:assert/strict'

// Point the camera along the engraving normal. Comparing the same world with
// glow disabled removes smoke, the fire and background from the orientation check.
export async function compareAltar(m, capture, width, height) {
  const index = m.presets.findIndex(scene => scene.name === 'Black Mass')
  assert.ok(index >= 0)
  const s = {
    ...m.preset(index), altar:true, sigil:1.25,
    frameX:-0.52, frameY:0.88, frameZ:3.74, frameRadius:4, framePitch:0, frameYaw:0,
    fov:36, focus:4, settle:0,
  }
  const star = await capture(s,'upright')
  const dark = await capture({...s,sigil:0},'dark')
  const scale = height/(2*s.frameRadius*Math.tan(s.fov*Math.PI/360))
  const response = (y) => {
    let total = 0, count = 0
    const cx = width/2, cy = height/2-y*scale
    for (let row = Math.ceil(cy-0.023*scale); row <= cy+0.023*scale; row++)
      for (let x = Math.ceil(cx-0.077*scale); x <= cx+0.077*scale; x++) {
        const i = 4*(row*width+x)
        total += star[i]-dark[i]
        count++
      }
    return total/count
  }
  const north = response(0.29), south = response(-0.29)
  assert.ok(north > south+15,'Single tip must face up in the rendered scene')
  const counts = {}
  for (const [key,value] of Object.entries({
    altar:false, altarForm:'Moon arch', altarStone:'Malachite', altarMark:'Mountain', sigil:0,
    altarScale:0.52, altarStroke:2.17, altarHue:152, altarTrim:2.95, altarPulse:44, altarGilt:100,
  })) {
    const image = key === 'sigil' ? dark : await capture({...s,[key]:value},key)
    let changed = 0
    for (let i = 0; i < image.length; i += 4) {
      if (Math.abs(image[i]-star[i])+Math.abs(image[i+1]-star[i+1])+Math.abs(image[i+2]-star[i+2]) > 3)
        changed++
    }
    assert.ok(changed > 20,key)
    counts[key] = changed
  }
  return { north,south,counts }
}
