import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { inflateSync, crc32 } from 'node:zlib'
import { deviceForAudit, m, readGlobal, globalsLength, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const settings = { edge: 0, samples: 4, budget: 'Normal' }
const active = () => new AbortController().signal
const quiet = () => {}
const small = { maxTextureDimension2D: 64, maxStorageBufferBindingSize: 64 * 64 * 16, maxBufferSize: 1 << 20 }

test('photo plans cover screen through 16K on both axes within the per-submission limits', () => {
  for (const [w, h] of [
    [1920, 1080],
    [3, 4],
    [111, 111],
    [1231, 701],
    [21, 9],
    [17, 1],
    [1, 17],
  ]) {
    for (const edge of m.photoEdges)
      for (const budget of Object.keys(m.photoBudgets)) {
        for (const limits of [
          undefined,
          {
            ...small,
            maxTextureDimension2D: 1024,
            maxStorageBufferBindingSize: 2 ** 27,
            maxBufferSize: 2 ** 24,
          },
        ]) {
          const p = m.photoPlan(w, h, { ...settings, edge, budget }, limits)
          assert.equal(Math.max(p.width, p.height), edge || Math.max(w, h))
          assert.ok(Math.abs(p.width * h - p.height * w) <= Math.max(w, h) / 2)
          assert.ok(p.passWidth * p.passHeight <= m.photoBudgets[budget])
          if (limits) {
            assert.ok(Math.max(p.passWidth, p.passHeight) <= limits.maxTextureDimension2D)
            assert.ok(p.passWidth * p.passHeight * 16 <= limits.maxBufferSize)
          }
          assert.equal(p.exposures, p.stride ** 2 * settings.samples)
          assert.equal(p.passWidth, Math.ceil(p.width / p.stride))
          assert.equal(p.passHeight, Math.ceil(p.height / p.stride))
        }
      }
  }
  for (const options of [{ edge: 16400 }, { samples: 0 }, { budget: '__proto__' }, { samples: 4.5 }]) {
    assert.throws(() => m.photoPlan(640, 480, { ...settings, ...options }), /settings/)
  }
  for (const i of [0, -1, 1.3, NaN, Infinity]) assert.throws(() => m.photoPlan(i, 720, settings))
  assert.throws(() => m.photoPlan(16000, 9000, settings, small), /smaller/)
  assert.throws(() => m.photoPlan(1, 1, settings, { ...small, maxBufferSize: 1 }), /allocate/)
})

test('every subpixel has a different stratum on both axes and a centered projection, including padding', () => {
  const rig = new m.CameraRig()
  const s = { ...m.preset(0), roll: 19, inverted: true }
  rig.frame(s)
  rig.update(129 / 115, s.fov, 0.22, s)
  const original = rig.vp.toArray()
  for (const samples of m.photoSamples) {
    const p = m.photoPlan(129, 115, { ...settings, samples }, small)
    assert.equal(p.stride, 3)
    const delays = []
    for (let k = 0; k < 9; k++) {
      const points = Array.from({ length: samples }, (_, i) => m.photoSample(p, k, i))
      for (const [axis, center] of [
        ['x', (k % 3) - 1],
        ['y', Math.floor(k / 3) - 1],
      ]) {
        const offsets = points.map((z) => z[axis] - center)
        assert.ok(offsets.every((v) => v > -0.5 && v < 0.5))
        assert.equal(
          offsets.reduce((a, b) => a + b),
          0,
        )
        assert.equal(new Set(offsets.map((v) => Math.floor((v + 0.5) * samples))).size, samples)
      }
      for (const off of points) {
        const shot = rig.exposure(p, off)
        const pt = rig.target.clone().set(1 - 1 / p.passWidth, 1 - 1 / p.passHeight, 0.6)
        pt.applyMatrix4(shot.inverse).applyMatrix4(rig.vp)
        // The original pose maps the top-right pixel to its one position on the full film.
        const x = (pt.x + 1) * 0.5 * p.width,
          y = (1 - pt.y) * 0.5 * p.height
        const expectedX = (p.passWidth - 0.5) * p.stride + off.x
        assert.ok(Math.abs(x - expectedX) < 1e-8)
        assert.ok(Math.abs(y - (p.stride / 2 + off.y)) < 1e-8)
        assert.ok(Math.abs(pt.z - 0.6) < 1e-10)
        delays.push([x, y].join(','))
      }
    }
    assert.equal(new Set(delays).size, p.exposures)
    assert.deepEqual(rig.vp.toArray(), original)
    assert.throws(() => m.photoSample(p, p.stride ** 2, 0))
    assert.throws(() => m.photoSample(p, 0, p.samples))
  }
})

// Independent parser for the RGB+Sub writer. Check all CRCs and the full
// zlib stream rather than accepting the dimensions of a partial image.
async function pixels(file, plan) {
  const png = Buffer.from(await file.arrayBuffer())
  assert.equal(png.readUInt32BE(16), plan.width)
  assert.equal(png.readUInt32BE(20), plan.height)
  assert.equal(png.readUInt16BE(24), 0x0802)
  let offset = 8
  const names = [],
    compressed = []
  while (offset < png.length) {
    const n = png.readUInt32BE(offset)
    const type = png.toString('ascii', offset + 4, offset + 8)
    names.push(type)
    const chunk = png.subarray(offset + 4, offset + 8 + n)
    offset += 12 + n
    assert.equal(crc32(chunk), png.readUInt32BE(offset - 4))
    if (type === 'IDAT') compressed.push(chunk.subarray(4))
  }
  assert.deepEqual(names.slice(0, 3), ['IHDR', 'eXIf', 'sRGB'])
  assert.equal(names.at(-1), 'IEND')
  const data = inflateSync(Buffer.concat(compressed))
  const line = plan.width * 3 + 1
  assert.equal(data.length, line * plan.height)
  const rgb = Buffer.alloc(plan.width * 3 * plan.height)
  for (let r = 0, j = 0; r < data.length; r += line) {
    assert.equal(data[r], 1)
    for (let i = 1; i < line; i++, j++) rgb[j] = data[r + i] + (i > 3 ? rgb[j - 3] : 0)
  }
  return rgb
}

function layers(p) {
  return Array.from({ length: p.stride ** 2 }, (_, k) => {
    const layer = Buffer.alloc(p.passWidth * p.passHeight * 4)
    for (let y = 0; y < p.passHeight; y++)
      for (let x = 0; x < p.passWidth; x++) {
        const u = x * p.stride + (k % p.stride)
        const v = y * p.stride + Math.floor(k / p.stride)
        const i = (y * p.passWidth + x) * 4
        layer[i] = u
        layer[i + 1] = v
        layer[i + 2] = u ^ v
        layer[i + 3] = 255
      }
    return new Blob([layer])
  })
}

test('finished photo previews show exact print pixels at arbitrary pans and keep native edges', async () => {
  const signal = active()
  for (const [w, h] of [
    [1, 1],
    [163, 321],
    [1333, 799],
    [2371, 1227],
    [1221, 2303],
  ]) {
    const p = m.photoPlan(w, h, settings, w < 400 ? small : undefined)
    if (w > 400) {
      p.stride = 7
      p.passWidth = Math.ceil(w / 7)
      p.passHeight = Math.ceil(h / 7)
    }
    const files = layers(p)
    const proof = new m.PhotoProof(p, files)
    const file = await m.encodePhoto(p, files, '{}', signal, quiet, proof)
    const rgb = await pixels(file, p)
    assert.ok(proof.overview.width * proof.overview.height <= 1920 * 1080)
    assert.equal(proof.overview.pixels.at(-1), 255)
    if (w === proof.overview.width) {
      for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
        if (
          rgb[i] !== proof.overview.pixels[j] ||
          rgb[i + 1] !== proof.overview.pixels[j + 1] ||
          rgb[i + 2] !== proof.overview.pixels[j + 2]
        )
          assert.fail('Native fit pixel changed')
      }
    }
    for (const [x, y] of [
      [-400, -9],
      [157, 102],
      [w, h],
      [0, h],
      [w * 2, 0],
      [w / 2, h / 2],
    ]) {
      const r = m.cropAt(p, { width: 257, height: 517 }, x, y)
      const detail = await proof.detail(r, signal)
      for (let j = 0, o = 0; j < r.height; j++) {
        for (let i = 0, q = 3 * ((r.top + j) * w + r.left); i < r.width; i++, q += 3, o += 4) {
          if (
            rgb[q] !== detail.pixels[o] ||
            rgb[q + 1] !== detail.pixels[o + 1] ||
            rgb[q + 2] !== detail.pixels[o + 2] ||
            detail.pixels[o + 3] !== 255
          )
            assert.fail('Wrong pan at ' + [w, h, x, y, i, j])
        }
      }
    }
    const r = m.cropAt(p, { width: 47, height: 104 }, 255, 100)
    await assert.rejects(proof.detail({ ...r, left: w + 1 }), /crop/)
    const c = new AbortController()
    const request = proof.detail(r, c.signal)
    c.abort()
    await assert.rejects(request, { name: 'AbortError' })
  }
})

test('the compact copy averages light including bright glints and does not crop the edges', () => {
  const p = m.photoPlan(3840, 2160, settings)
  const proof = new m.PhotoProof(p, [])
  const row = new Uint8Array(3 * 3840)
  for (let x = 0; x < row.length; x += 6) row.fill(255, x, x + 3)
  proof.scan(0, row, 0)
  proof.scan(1, row, 0)
  assert.equal(proof.overview.width, 1920)
  for (const i of [0, 7, 1024, 1919])
    assert.deepEqual([...proof.overview.pixels.slice(4 * i, 4 * i + 4)], [188, 188, 188, 255])
})

test('PNG reassembles the full raster across layer and row boundaries with recoverable metadata', async () => {
  const json = '{"scene":"Cascɐdè ◇ 🔆"}'
  for (const [w, h] of [
    [1, 1],
    [17, 65],
    [141, 170],
    [267, 122],
    [1081, 1021],
  ]) {
    const p = m.photoPlan(
      w,
      h,
      settings,
      w > 500
        ? {
            ...small,
            maxTextureDimension2D: 560,
            maxStorageBufferBindingSize: 1 << 25,
            maxBufferSize: 1 << 26,
          }
        : small,
    )
    const events = []
    const file = await m.encodePhoto(p, layers(p), json, active(), (e) => events.push(e.done))
    assert.deepEqual(JSON.parse(await m.sceneFromPNG(file)), JSON.parse(json))
    const rgb = await pixels(file, p)
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (rgb[i++] !== (x & 255) || rgb[i++] !== (y & 255) || rgb[i++] !== ((x ^ y) & 255))
          assert.fail('Wrong pixel at ' + [x, y])
      }
    assert.equal(events.at(-1), h)
    if (w > 500) assert.ok(events.length > 1)
  }
})

test('a partial or cancelled print never returns a valid-looking partial file', async () => {
  const p = m.photoPlan(149, 74, settings, small)
  const controller = new AbortController()
  await assert.rejects(m.encodePhoto(p, layers(p).slice(1), '{}', active(), quiet), /incomplete/)
  await assert.rejects(
    m.encodePhoto(p, layers(p), '{}', controller.signal, () => controller.abort()),
    { name: 'AbortError' },
  )
  await assert.rejects(m.encodePhoto(p, layers(p), '{}', controller.signal, quiet), { name: 'AbortError' })
  await assert.rejects(m.renderPhoto({}, p, quiet, '{}', controller.signal, quiet), { name: 'AbortError' })
})

function auditDevice() {
  const device = deviceForAudit()
  device.createComputePipelineAsync = async (info) => device.createComputePipeline(info)
  device.queue.onSubmittedWorkDone = async () => {}
  const scopes = []
  device.pushErrorScope = (scope) => scopes.push(scope)
  device.popErrorScope = async () => {
    scopes.pop()
    return null
  }
  return { device, scopes }
}
test('photo resources and validation scopes retire on cancellation, allocation failure and exceptions', async () => {
  const p = m.photoPlan(129, 73, settings, small)
  for (const mode of ['cancel', 'error', 'allocation', 'validation', 'success']) {
    const { device, scopes } = auditDevice()
    if (mode === 'allocation' || mode === 'validation') {
      const refused = mode === 'allocation' ? 'out-of-memory' : 'validation'
      device.popErrorScope = async () => (scopes.pop() === refused ? { message: 'refused' } : null)
    }
    const controller = new AbortController()
    let draws = 0
    const result = m.renderPhoto(
      device,
      p,
      () => {
        draws++
        if (mode === 'error') throw Error('test interrupted draw')
      },
      '{}',
      controller.signal,
      (event) => {
        if (mode === 'cancel' && event.phase === 'Rendering' && event.done === 3) controller.abort()
      },
    )
    if (mode === 'success') {
      assert.equal((await result).type, 'image/png')
      assert.equal(draws, p.exposures)
    } else {
      const expected = {
        cancel: { name: 'AbortError' },
        error: /interrupted/,
        allocation: /GPU memory/,
        validation: /refused/,
      }
      await assert.rejects(result, expected[mode])
      assert.equal(draws, mode === 'cancel' ? 3 : mode === 'error' ? 1 : 0)
    }
    assert.equal(device.log.live, 0)
    assert.deepEqual(scopes, [])
  }
})

test('Film, display format and scene blend occupy independent GPU slots before and during a print', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({ stock: 'CineStill 800T' })
  const plan = m.photoPlan(output.width, output.height, { ...settings, budget: 'Large' })
  try {
    for (const camera of [rig, rig.exposure(plan, m.photoSample(plan, 0, 1))]) {
      device.log.uniforms.length = 0
      renderer.render(output, camera, sim, s, 0)
      const frames = device.log.uniforms.filter((u) => u.length === globalsLength)
      assert.ok(frames.length)
      for (const frame of frames) {
        // A moved block can pass a byte-count check and turn a raster
        // size into a mix weight, saturating entire rows of the image.
        for (const [key, values] of Object.entries({
          film: [m.stocks.indexOf(s.stock), s.iso, s.grainSize, s.grainColor],
          emulsion: [s.filmRate, s.contrast, s.halation, s.filmMix],
          damage: [s.glitch, s.tear, s.split, s.blockLoss],
          signal: [s.scramble, s.glitchSeed, s.dither, 0],
          game: [s.rasterLines, s.vertexSnap, s.gilding, s.veil],
          canopy: [s.leafSize, s.leafCurl, s.leafSpread, s.leafGold],
        }))
          assert.deepEqual(readGlobal(frame, key), values.map(Math.fround), key)
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('A/B exposures retain the poses, wave grids, motion history and both simulation clocks', () => {
  const { s, device, sim, rig, output, maps, renderer } = setup({ quality: 'High', shutter: 0.3 })
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const mix = new m.Crossfader({ index: 0, settings: s }, 0)
  const plan = m.photoPlan(127, 121, settings, small)
  const image = device.createTexture({ size: [plan.passWidth, plan.passHeight], format: 'rgba16float' })
  const snapshot = (st) => m.sceneJSON(s, st.camera, st.sim, 0)
  try {
    for (const fraction of [0.4, 0.7, 0.2]) {
      mix.seek(fraction)
      const frame = mix.frame()
      stage.scrub(frame)
      stage.draw(output, frame.settings, 0, 1 / 30, 0)
      const other = stage.arriving
      assert.ok(other)
      const before = [snapshot(stage), snapshot(other)]
      const retained = [stage, other].map((st) => [st.renderer.grid, st.renderer.history])
      for (let k = 0; k < plan.stride ** 2; k++) {
        device.log.uniforms.length = 0
        const offset = m.photoSample(plan, k, 2)
        stage.draw(image, frame.settings, 0, 0, 0, 1, undefined, { plan, offset, detail: 'Ultra' })
        const uniforms = device.log.uniforms.filter((u) => u.length === globalsLength)
        assert.ok(uniforms.length >= 2)
        for (const u of uniforms) {
          assert.deepEqual([...readGlobal(u, 'screen')].slice(0, 2), [plan.width, plan.height])
          assert.equal(readGlobal(u, 'sampling')[0], 1 / plan.stride)
          assert.equal(readGlobal(u, 'sampling')[1], plan.samples)
          const [sx, sy, dx, dy] = readGlobal(u, 'photoUV')
          assert.ok(Math.abs(sx - plan.width / (2 * plan.passWidth)) < 1e-6)
          assert.ok(Math.abs(sy - plan.height / (2 * plan.passHeight)) < 1e-6)
          assert.ok(Math.abs(dx + offset.x / (2 * plan.passWidth)) < 1e-6)
          assert.ok(Math.abs(dy + offset.y / (2 * plan.passHeight)) < 1e-6)
        }
        assert.deepEqual([snapshot(stage), snapshot(other)], before)
      }
      // The partner may be capped in normal playback, but the photo
      // settings must resolve both worlds at the very same ray positions.
      const big = m.photoPlan(2560, 1440, { ...settings, budget: 'Large' })
      const target = device.createTexture({ size: [2560, 1440], format: 'rgba16float' })
      stage.draw(target, frame.settings, 0, 0, 0, 1, undefined, {
        plan: big,
        offset: m.photoSample(big, 0, 0),
        detail: 'Current',
      })
      for (const st of [stage, other]) assert.equal(st.renderer.images.color.width, 2560)
      target.destroy()
      stage.releasePhoto()
      for (const [i, st] of [stage, other].entries()) {
        assert.equal(st.renderer.images, undefined)
        assert.equal(st.renderer.grid, retained[i][0])
        assert.equal(st.renderer.history, retained[i][1])
      }
      stage.draw(output, frame.settings, 0, 0, 0)
      assert.deepEqual(
        [stage.renderer.images.color.width, other.renderer.images.color.width].sort((a, b) => a - b),
        [1920, output.width],
      )
    }
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
    image.destroy()
  }
  assert.equal(device.log.live, 0)
})

if (process.env.CASCADE_DAWN)
  test('WebGPU averages linear light at full precision before exporting the photo', async (t) => {
    const { gpu, globals } = nativeGpu()
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    // The Node binding can collect its native instance between shutter passes.
    // Hold both owners until the device has finished shutting down.
    const owners = [gpu, adapter]
    t.after(() => { owners.length = 0 })
    const names = ['GPUTextureUsage', 'GPUBufferUsage', 'GPUMapMode']
    const previous = names.map((name) => globalThis[name])
    for (const key of names) globalThis[key] = globals[key]
    try {
      const previews = []
      const p = m.photoPlan(137, 117, { ...settings, pathTracing: true }, small)
      let i = 0
      const blob = await m.renderPhoto(
        device,
        p,
        (image) => {
          const v = i++ % 2
          const encoder = device.createCommandEncoder()
          encoder
            .beginRenderPass({
              colorAttachments: [
                {
                  view: image.createView(),
                  loadOp: 'clear',
                  storeOp: 'store',
                  clearValue: [v, 1, v * 0.5, 1],
                },
              ],
            })
            .end()
          device.queue.submit([encoder.finish()])
        },
        '{}',
        active(),
        quiet,
        undefined,
        (pixels, w, h, sample) => {
          assert.equal(pixels.length, 4 * w * h)
          assert.equal(pixels[1], 255)
          previews.push(sample)
        },
      )
      assert.deepEqual(previews, [1, 2, 4, 8])
      const rgb = await pixels(blob, p)
      for (let j = 0; j < rgb.length; j += 3) {
        assert.equal(rgb[j], 188)
        assert.equal(rgb[j + 1], 255)
        assert.equal(rgb[j + 2], 92)
      }
      for(const curve of m.shutterCurves){
        const plan=m.photoPlan(70,11,{...settings,shutter:'1/8 s',curve},small)
        let frame=0
        const file=await m.renderPhoto(device,plan,(image)=>{
          const x=frame++%plan.samples===plan.samples-1 ? 1:0
          const cmd=device.createCommandEncoder()
          cmd.beginRenderPass({colorAttachments:[{view:image.createView(),loadOp:'clear',storeOp:'store',clearValue:[x,.5,1,1]}]}).end()
          device.queue.submit([cmd.finish()])
        },'{}',active(),quiet)
        const values=await pixels(file,plan)
        const weights=Array.from({length:plan.samples},(_,i)=>m.shutterWeight(plan,i))
        const energy=weights.at(-1)/weights.reduce((a,b)=>a+b,0)
        const srgb=energy<=.0031308 ? energy*12.92:1.055*energy**(1/2.4)-.055
        for(let j=0;j<values.length;j+=3){
          assert.ok(Math.abs(values[j]-Math.round(srgb*255))<=1,curve)
          assert.ok(Math.abs(values[j+1]-127.5)<1)
          assert.equal(values[j+2],255)
        }
      }
    } finally {
      names.forEach((name, i) => {
        globalThis[name] = previous[i]
      })
      // The last mapped image can be readable before Dawn has retired the
      // queue. Keep the binding alive through the device-loss callback.
      try {
        await device.queue.onSubmittedWorkDone()
      } finally {
        const lost = device.lost
        device.destroy()
        await lost
      }
    }
  })

test('interleaved exposures share a centered secondary image and invalidate it on motion, target replacement or a new photo',()=>{
  const {s,device,sim,rig,output,maps,renderer}=setup({quality:'High',model:'Physical',reflection:1})
  const plan=m.photoPlan(127,121,settings,small)
  const image=device.createTexture({size:[plan.passWidth,plan.passHeight],format:'rgba16float'})
  const pose=Float32Array.from(rig.vp.elements)
  function sample(batch,layer,expected) {
    const film=rig.exposure(plan,{...m.photoSample(plan,layer,1),batch})
    device.log.uniforms.length=0
    renderer.render(image,film,sim,s,0,undefined,'rgba8unorm')
    const uniforms=device.log.uniforms.filter(row=>row.length===globalsLength)
    const mirrors=uniforms.filter(row=>readGlobal(row,'detail')[2]===1)
    const main=uniforms.find(row=>readGlobal(row,'detail')[2]===0)
    assert.equal(mirrors.length,expected)
    assert.equal(readGlobal(main,'sampling')[3],1)
    assert.deepEqual([...main.slice(0,16)],[...Float32Array.from(film.vp.elements)])
    if(expected){
      assert.deepEqual([...mirrors[0].slice(0,16)],[...pose])
      assert.deepEqual([...readGlobal(mirrors[0],'photoUV')],[1,1,0,0])
      assert.equal(readGlobal(mirrors[0],'sampling')[0],1)
    }
  }
  try{
    const batch=Symbol('first')
    sample(batch,0,1)
    for(let i=1;i<plan.stride**2;i++)sample(batch,i,0)
    sim.time+=.05
    sample(batch,0,1)
    const next=Symbol('second')
    sample(next,1,1)
    sample(next,2,0)
    renderer.render(output,rig,sim,s,0)
    sample(next,3,1)
  }finally{
    image.destroy()
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live,0)
})


test('shutter curves repeat exact time strata and bound every integration interval', () => {
  for(const [shutter,duration] of Object.entries(m.photoShutters)){
    for(const curve of m.shutterCurves) {
      for(const samples of [1,4,16,128]){
        const plan=m.photoPlan(103,62,{...settings,samples,shutter,curve},small)
        assert.ok((plan.duration ?? 0)===duration && plan.samples>=samples)
        let total=0
        const weights=[]
        for(let j=0;j<plan.samples;j++){
          const frame=m.photoSample(plan,0,j)
          if(!duration){ assert.equal(frame.motion,undefined); continue }
          assert.equal(frame.motion.first, j===0)
          assert.ok(frame.motion.elapsed<=.0625)
          total+=frame.motion.elapsed
          assert.ok(Math.abs(total-duration*(j+.5)/plan.samples)<1e-10)
          assert.deepEqual(m.photoSample(plan,2,j).motion,frame.motion)
          weights.push(m.shutterWeight(plan,j))
        }
        if(!duration)continue
        if(curve==='Front sync')assert.ok(weights[0]>weights.at(-1))
        if(curve==='Rear sync')assert.ok(weights.at(-1)>weights[0])
        if(curve==='Soft edges')assert.ok(weights[0]<weights.at(plan.samples/2))
        if(curve==='Strobe')assert.equal(weights.filter(v=>v===1).length,4)
      }
    }
  }
  for(const invalid of [{shutter:'Forever'},{shutter:'toString'},{curve:'maybe'}])
    assert.throws(()=>m.photoPlan(640,480,{...settings,...invalid}))
})

test('motion integrates a disposable private trajectory for each layer and both sides of A/B',()=>{
  const { s,device,sim,rig,output,maps,renderer }=setup({
    quality:'High',shutter:.3,checkerBall:.48,autoSkip:true,skipInterval:1,gravity:25,travel:2,basin:24,fallDirection:1,
  })
  const stage=new m.Stage()
  stage.sim=sim
  stage.camera=rig
  stage.attach(renderer)
  const plan=m.photoPlan(97,85,{...settings,samples:2,shutter:'1/4 s'},small)
  const image=device.createTexture({size:[plan.passWidth,plan.passHeight],format:'rgba16float'})
  const mix=new m.Crossfader({index:0,settings:s},0)
  try{
    for(const fraction of [0,.32,.76]){
      let current=s
      if(fraction) {
        mix.seek(fraction)
        const frame=mix.frame()
        stage.scrub(frame)
        current=frame.settings
      }
      stage.draw(output,current,0,0,0)
      const both=stage.arriving ? [stage,stage.arriving] : [stage]
      const readout=st=>JSON.stringify([m.sceneJSON(s,st.camera,st.sim,0),st.renderer.optics,st.sim.rainBudget,st.sim.impacts])
      const saved=both.map(st=>{
        st.sim.paused=true
        st.sim.waterInput={impact(){throw Error('no live events during a print')}}
        return {state:readout(st), grid:st.renderer.grid.current, t:st.sim.time}
      })
      const times=[]
      for(let layer=0;layer<2;layer++){
        const frames=[]
        for(let sample=0;sample<plan.samples;sample++){
          device.log.waveCopies.length=0
          const offset={...m.photoSample(plan,layer,sample),batch:Symbol()}
          stage.draw(image,current,0,0,0,1,undefined,{plan,offset,detail:'Ultra'})
          const frame=both.map((st,i)=>{
            assert.equal(st.renderer.grid.current,saved[i].grid)
            const shadow=st.shutter
            assert.notEqual(shadow,st.sim)
            assert.notEqual(shadow.hearth.tip,st.sim.hearth.tip)
            assert.equal(shadow.hearth.wood.p,shadow.hearth.tip)
            assert.equal(shadow.waterInput,undefined)
            assert.ok(Math.abs(shadow.time+shadow.fractionalTime-saved[i].t-plan.duration*(sample+.5)/plan.samples)<1e-8)
            if(!sample){
              const copy=device.log.waveCopies.find(c=>c.from===saved[i].grid)
              assert.ok(copy && copy.bytes===16*st.renderer.grid.n**2)
              assert.notEqual(copy.to,copy.from)
            }
            assert.equal(readout(st),saved[i].state)
            return m.sceneJSON(s,st.camera,shadow,0)
          })
          frames.push(frame)
        }
        times.push(frames)
      }
      assert.deepEqual(times[0],times[1])
      assert.notEqual(times[0][0][0],times[0].at(-1)[0])
      stage.releasePhoto()
      for(const st of both){
        assert.equal(st.shutter,undefined)
        assert.equal(st.renderer.darkroom,undefined)
      }
    }
  }finally{
    stage.destroy()
    output.destroy()
    maps.destroy()
    image.destroy()
  }
  assert.equal(device.log.live,0)
})

test('pool paths freeze the shutter, repeat strata across tiles and leave live rays off after capture', () => {
  const plan = m.photoPlan(127, 121, { ...settings, shutter: '2 s', pathTracing: true }, small)
  assert.equal(plan.samples, 8)
  assert.equal(plan.duration, undefined)
  assert.equal(plan.bounces, 3)
  assert.equal(m.photoPlan(64, 64, { ...settings, pathTracing: true, bounces: 6 }).bounces, 6)
  assert.equal(m.photoPlan(64, 64, { ...settings, bounces: 6 }).bounces, undefined)
  assert.throws(() => m.photoPlan(64, 64, { ...settings, pathTracing: true, bounces: 7 }))
  assert.throws(() => m.photoPlan(64, 64, { ...settings, pathTracing: 'false' }))
  const { s, device, sim, rig, output, maps, renderer } = setup({ quality: 'High', trace: true })
  const budget = new m.DeviceBudget()
  budget.rays.mode = 'Off'
  const stage = new m.Stage(budget)
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const image = device.createTexture({ size: [plan.passWidth, plan.passHeight], format: 'rgba16float' })
  const draw = (film) => {
    device.log.uniforms.length = 0
    stage.draw(film ? image : output, s, 0, 0, 0, 1, undefined, film)
    const frame = device.log.uniforms.find(u => u.length === globalsLength && !readGlobal(u, 'detail')[2])
    assert.deepEqual(readGlobal(frame, 'paths'), film ? [0, 1, 192, 3] : [0, 1, 0, 1])
    return readGlobal(frame, 'fx')[3]
  }
  try {
    assert.equal(draw(), 0)
    const time = sim.time
    for (let i = 0; i < plan.samples; i++) {
      const offset = m.photoSample(plan, 0, i)
      assert.equal(offset.motion, undefined)
      assert.equal(m.photoSample(plan, 1, i).pathSample, i)
      assert.equal(draw({ plan, offset, detail: 'Current' }), 4 + i)
    }
    stage.releasePhoto()
    assert.equal(draw(), 0)
    assert.equal(sim.time, time)
    assert.equal(s.trace, true)
  } finally {
    stage.destroy()
    output.destroy()
    image.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('offline camera paths start from the held lens, ease at both ends and never move the live rig', () => {
  const { renderer, rig, output, maps } = setup()
  try {
    const start = rig.camera.position.clone()
    for (const move of m.moves) {
      const sample = t => m.moviePose(rig, move, t).camera.position
      assert.ok(sample(0).distanceTo(start) < 1e-8)
      if (move === 'Hold') assert.equal(sample(1).distanceTo(start), 0)
      else {
        const mid = sample(.5).distanceTo(sample(.51))
        assert.ok(sample(.01).distanceTo(start) < mid * .01)
        assert.ok(sample(.99).distanceTo(sample(1)) < mid * .01)
      }
      assert.equal(rig.camera.position.distanceTo(start), 0)
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('offline video advances once per frame at 24, 30 and 60 fps across layers and samples', async () => {
  const saved = { VideoEncoder: globalThis.VideoEncoder, VideoFrame: globalThis.VideoFrame }
  const plan = m.photoPlan(80, 45, { ...settings, samples: 2 }, { ...small, maxTextureDimension2D: 48 })
  assert.ok(plan.stride > 1)
  try {
    for (const fps of m.movieRates) {
      const { device, scopes } = auditDevice()
      const stamps = []
      let closed = 0, draws = 0, elapsed = 0
      globalThis.VideoFrame = class {
        constructor(pixels, { timestamp }) {
          assert.equal(pixels.length, plan.width * plan.height * 4)
          this.timestamp = timestamp
        }
        close() { closed++ }
      }
      globalThis.VideoEncoder = class {
        static async isConfigSupported(config) {
          assert.equal(config.framerate, fps)
          return { supported: true }
        }
        constructor({ output }) { this.output = output }
        configure() {}
        encode({ timestamp }, { keyFrame }) {
          const i = stamps.length
          assert.equal(keyFrame, i % fps === 0)
          assert.equal(timestamp, Math.round(i * 1e6 / fps))
          assert.ok(Math.abs(elapsed - i / fps) < 1e-9)
          stamps.push(timestamp)
          this.output({ timestamp, type: keyFrame ? 'key' : 'delta', byteLength: 1, copyTo() {} })
        }
        async flush() {}
        close() { closed++ }
      }
      const movie = { edge: 1920, fps, seconds: 1, move: 'Hold' }
      const blob = await m.renderMovie(device, plan, new m.CameraRig(), movie, active(), quiet, (_, { motion }) => {
        assert.equal(motion.first, draws === 0)
        assert.equal(motion.elapsed, draws && draws % plan.exposures === 0 ? 1 / fps : 0)
        elapsed += motion.elapsed
        draws++
      })
      assert.equal(draws, plan.exposures * fps)
      assert.equal(stamps.length, fps)
      const data = Buffer.from(await blob.arrayBuffer())
      assert.ok(data.includes('V_VP9'))
      // The frame duration in nanoseconds fits in three bytes at 60 fps.
      const duration = data.indexOf(Buffer.from('23e383', 'hex'))
      assert.ok(duration > 0)
      const length = data.readUInt32BE(duration + 3) & 0x0fffffff
      assert.equal(data.readUIntBE(duration + 7, length), Math.round(1e9 / fps))
      assert.equal(closed, fps + 1)
      assert.equal(device.log.live, 0)
      assert.deepEqual(scopes, [])
    }
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[name]
      else globalThis[name] = value
    }
  }
})
