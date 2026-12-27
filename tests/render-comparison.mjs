import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'

// Distinct URLs give even a self-comparison two independent sets of module caches.
async function source(directory, slot) {
  const { outputFiles } = await build({
    stdin: {
      contents: [
        'gpu/renderer',
        'gpu/materials',
        'sim/settings',
        'sim/modulation',
        'sim/camera',
        'sim/environment',
        'sim/dynamics',
        'sim/photo',
      ]
        .map(file => `export * from "./src/${file}"`)
        .join('\n'),
      resolveDir: resolve(directory),
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'es2022',
    write: false,
    loader: { '.wgsl': 'text', '.bin': 'binary', '.webp': 'empty' },
  })
  return import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}#${slot}`
  )
}

function materials(m, device, CASCADE_MAPS) {
  const T = GPUTextureUsage
  if (!CASCADE_MAPS) {
    const maps = device.createTexture({
      size: [64, 64, 24],
      format: 'rgba8unorm',
      usage: T.TEXTURE_BINDING | T.COPY_DST,
    })
    const pixels = new Uint8Array(64 * 64 * 24 * 4)
    for (let i = 0; i < pixels.length; i += 4) {
      const layer = Math.floor(i / (64 * 64 * 4))
      pixels[i] = 49 + (i % 137)
      pixels[i + 1] = 100 + layer * 6
      pixels[i + 2] = 180
      pixels[i + 3] = layer >= 7 && layer < 10 ? (i % 3) * 127 : 255
    }
    device.queue.writeTexture({ texture: maps }, pixels, { bytesPerRow: 256, rowsPerImage: 64 }, [64, 64, 24])
    return maps
  }
  const maps = m.atlas(device)
  const layers = [
    'diff',
    'nor_gl',
    'arm',
    'rock_face_02',
    'rock_face_02-n',
    'rock_moss_set_01',
    'rock_moss_set_01-n',
    'fern_02',
    'shrub_02',
    'shrub_03',
    'canopy-0',
    'canopy-1',
    'earth',
    'sky0',
    'sky1',
    'sky2',
    'sky3',
    'sky4',
    'sky5',
    'jovian-0',
    'jovian-1',
    'mars-map-0',
    'mars-map-1',
    'atmosphere',
  ]
  for (const [i, name] of layers.entries()) {
    const pixels = readFileSync(resolve(CASCADE_MAPS, `${name}.rgba`))
    device.queue.writeTexture(
      { texture: maps, origin: [0, 0, i] },
      pixels,
      { bytesPerRow: 8192 },
      [2048, 2048],
    )
  }
  new m.MaterialStream(device, maps, () => {}).mipmaps(0, layers.length, 0)
  return maps
}

function images({ output, renderer, cube }) {
  const { opaque, color, depth, radiance, mirror, glow } = renderer.images
  return {
    output,
    opaque,
    color,
    depth,
    radiance,
    mirror,
    glow,
    shadow: renderer.shadow,
    cube,
    mirrorDepth: renderer.images.mirrorZ,
    solid: renderer.images.solid,
    horizontal: renderer.images.horizontalGlow,
    sun: renderer.sunMap,
    history: renderer.history,
    dry: renderer.masks?.dry,
    wet: renderer.masks?.wet,
    matte: renderer.masks?.matte,
    dye: renderer.dyeAtlas?.image,
    film: renderer.patterns?.textures[0],
    nextFilm: renderer.patterns?.textures[1],
  }
}

// Compare the cold frame first. Start the next draw with the same requested
// effects ready on both sides, even when one driver job finishes sooner.
export async function waitForLooks(players) {
  await Promise.all(players.map(player => player.renderer.looks.pending))
}

export async function comparison(
  base,
  { candidate = process.env.CANDIDATE ?? '.', historical = false, timed = false } = {},
) {
  const builds = [await source(base, 0), await source(candidate, 1)]
  const { gpu, globals } = nativeGpu(process.platform === 'linux' ? ['backend=vulkan'] : [])
  Object.assign(globalThis, globals)
  const adapter = await gpu.requestAdapter()
  const device = await adapter.requestDevice({ requiredFeatures: timed ? ['timestamp-query'] : [] })
  // Hold native binding owners through the last frame readback.
  const owners = [gpu, adapter]
  const errors = []
  device.addEventListener('uncapturederror', e => errors.push(e.error.message))
  const T = GPUTextureUsage,
    B = GPUBufferUsage
  // Add readback usage only on the test device. Compare the scene's own
  // intermediate textures too, so the display curve cannot hide an error.
  const allocate = device.createTexture.bind(device)
  if (!historical) device.createTexture = spec => allocate({ ...spec, usage: spec.usage | T.COPY_SRC })

  const maps = materials(builds[historical ? 1 : 0], device, process.env.CASCADE_MAPS)
  await device.queue.onSubmittedWorkDone()

  let staging
  async function read(texture, mipLevel) {
    const { format } = texture
    const width = Math.max(1, texture.width >> mipLevel)
    const height = Math.max(1, texture.height >> mipLevel)
    const bytes = { rgba16float: 8, r8unorm: 1, rgba8unorm: 4, depth32float: 4, r32float: 4 }[format]
    assert.ok(bytes, 'Unhandled texture format ' + format)
    const layers = texture.depthOrArrayLayers
    const row = width * bytes,
      bytesPerRow = Math.ceil(row / 256) * 256
    const size = bytesPerRow * height * layers
    return copy(
      size,
      (cmd, buffer) => {
        cmd.copyTextureToBuffer({ texture, mipLevel }, { buffer, bytesPerRow, rowsPerImage: height }, [
          width,
          height,
          layers,
        ])
      },
      row,
      bytesPerRow,
    )
  }

  async function copy(size, encode, row = size, pitch = row) {
    if (!staging || staging.size < size) {
      staging?.destroy()
      staging = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    }
    const cmd = device.createCommandEncoder()
    encode(cmd, staging)
    device.queue.submit([cmd.finish()])
    await staging.mapAsync(GPUMapMode.READ, 0, size)
    try {
      const data = Buffer.from(staging.getMappedRange(0, size))
      if (row === pitch) return Buffer.from(data)
      // Padding can still hold a previous readback on a narrower frame.
      const result = Buffer.allocUnsafe((row * size) / pitch)
      for (let y = 0; y < size / pitch; y++) data.copy(result, y * row, y * pitch, y * pitch + row)
      return result
    } finally {
      staging.unmap()
    }
  }

  // Report all changed RGBA pixels across a moving sequence before failing.
  // This mode is useful when calibrating a reference against itself.
  async function pixels(players) {
    const [before, after] = players.map(p => p.output)
    assert.equal(before.format, 'rgba8unorm')
    assert.equal(after.format, before.format)
    const a = await read(before, 0)
    const b = await read(after, 0)
    assert.equal(a.length, b.length)
    let changed = 0,
      max = 0
    for (let start = 0; start < a.length; start += 4) {
      let delta = 0
      for (let i = start; i < start + 4; i++) delta = Math.max(delta, Math.abs(a[i] - b[i]))
      if (delta) changed++
      max = Math.max(max, delta)
    }
    assert.deepEqual(errors, [])
    return { changed, max }
  }

  async function compareBuffers(players) {
    let count = 0
    const [a, b] = players.map(({ renderer }) => ({
      waves: renderer.grid.current,
      light: renderer.lightGrid?.cells,
      slide: renderer.slideKey ? renderer.slide.table : undefined,
      reflections: renderer.waterHistory?.buffer,
    }))
    for (const [key, buffer] of Object.entries(a)) {
      assert.equal(buffer?.size, b[key]?.size, key)
      if (!buffer) continue
      const readStorage = source =>
        copy(source.size, (cmd, target) => cmd.copyBufferToBuffer(source, 0, target, 0, source.size))
      const l = await readStorage(buffer),
        r = await readStorage(b[key])
      if (!l.equals(r)) assert.fail(key + ' differs at byte ' + l.findIndex((v, i) => v !== r[i]))
      count++
    }
    return count
  }

  async function compare(players, name, frame) {
    let readbacks = 0
    const [a, b] = players.map(images)
    assert.deepEqual(Object.keys(a), Object.keys(b))
    for (const key of Object.keys(a)) {
      assert.equal(!!a[key], !!b[key], key)
      if (!a[key]) continue
      const disabled =
        (key === 'mirror' || key === 'mirrorDepth') &&
        b[key].width === 1 &&
        b[key].height === 1 &&
        a[key].width > 1
      assert.equal(a[key].format, b[key].format, key)
      if (!disabled) {
        assert.equal(a[key].width, b[key].width, key)
        assert.equal(a[key].height, b[key].height, key)
      }
      assert.equal(a[key].mipLevelCount, b[key].mipLevelCount, key)
      assert.equal(a[key].depthOrArrayLayers, b[key].depthOrArrayLayers, key)
      for (let level = 0; level < a[key].mipLevelCount; level++) {
        const l = await read(a[key], level),
          r = await read(b[key], level)
        if (disabled) {
          // A disabled full-size target and the new single black texel.
          assert.ok(l.every(v => !v) && r.every(v => !v))
          readbacks++
          continue
        }
        assert.equal(l.length, r.length, key)
        if (!l.equals(r)) {
          const first = l.findIndex((v, i) => v !== r[i])
          assert.fail(
            `${name} frame ${frame} ${key} mip ${level} first byte ${first}: ${l[first]} vs ${r[first]}`,
          )
        }
        readbacks += a[key].depthOrArrayLayers
      }
    }
    assert.deepEqual(errors, [])
    return readbacks
  }

  function destroy() {
    staging?.destroy()
    maps.destroy()
    device.destroy()
    owners.length = 0
  }
  return {
    builds,
    device,
    maps,
    errors,
    compare,
    compareBuffers,
    pixels,
    destroy,
    description: adapter.info.description,
  }
}
