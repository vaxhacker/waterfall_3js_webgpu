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
  const response = (y,pixels=star) => {
    let total = 0, count = 0
    const cx = width/2, cy = height/2-y*scale
    for (let row = Math.ceil(cy-0.023*scale); row <= cy+0.023*scale; row++)
      for (let x = Math.ceil(cx-0.077*scale); x <= cx+0.077*scale; x++) {
        const i = 4*(row*width+x)
        total += pixels[i]-dark[i]
        count++
      }
    return total/count
  }
  const north = response(0.29), south = response(-0.29)
  assert.ok(north > south+15,'Single tip must face up in the rendered scene')
  const inverted = await capture({...s,altarMark:'Inverted star'},'inverted')
  assert.ok(response(-.29,inverted)>response(.29,inverted)+15,'Sabbath tip must face down')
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
  // Back up far enough to see the crowns. With the lamp off, the
  // different tops must still read clearly against the same background.
  const wide = {...s, frameRadius:6, framePitch:9, frameYaw:13, frameY:1.48, frameZ:3.14,
    focus:6, sigil:0, altarStone:'Alabaster', altarGilt:65, fire:false}
  const stepped = await capture(wide,'stepped')
  const recut = await capture({...wide,altarMark:'Lotus'},'unlit-lotus')
  let engraving = 0
  for (let i=0; i<stepped.length; i+=4) {
    if (Math.abs(stepped[i]-recut[i])+Math.abs(stepped[i+1]-recut[i+1])+Math.abs(stepped[i+2]-recut[i+2])>12)
      engraving++
  }
  assert.ok(engraving>width*height*.0004,'An unlit tablet still shows its carving')
  const bare = await capture({...wide,altarForm:'Black star',altarMark:'Inverted star'},'black-star')
  const bareLit = await capture({...wide,altarForm:'Black star',altarMark:'Inverted star',sigil:1},'pentagram')
  assert.notDeepEqual(bare,bareLit,'the flat altar still takes the illuminated engraving')
  const crowns = {}
  for (const altarForm of ['Moon arch','Sun gate','Twin spires','Sacred grove','Moon chalice','Sopera','Chac Mool','Monolith']) {
    const image = await capture({...wide,altarForm},altarForm.toLowerCase().replace(' ','-'))
    let contrast = 0
    for (let y=0; y<height*.35; y++) {
      for (let x=Math.floor(width*.25); x<width*.75; x++) {
        const i = (y*width+x)*4
        if (Math.abs(image[i]-stepped[i])+Math.abs(image[i+1]-stepped[i+1])+Math.abs(image[i+2]-stepped[i+2])>36)
          contrast++
      }
    }
    assert.ok(contrast>width*height*.003,`${altarForm} must have a distinct unlit crown`)
    crowns[altarForm] = contrast
  }
  return { north,south,counts,crowns,engraving }
}
