// Native fixture extracted from tests/gallery-native.mjs at 90bd44a46.
// The project gallery entry point also runs the gallery at import time.
// This local copy changes only the bundle exports, directory and dimensions.
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { readFile, unlink } from 'node:fs/promises'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'

export async function bundle(dir) {
  const file = resolve(dir, 'scene-' + process.pid + '.mjs')
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      export { atlas, layers, streams, galaxy, MaterialStream, reliefFiles, hempMap, gorgeMap, mineralIndex, mineralFiles } from './src/gpu/materials'
      export { reliefZoom } from './src/sim/reliefs'
      export { Renderer } from './src/gpu/renderer'
      export { Stage } from './src/gpu/stage'
      export { compactLayers, compactGalaxy } from './src/gpu/material-files'
      export { preset, presets, controls } from './src/sim/settings'
      export { dyeRecipes } from './src/sim/dye'
      export { pngChunk, pngSignature } from './src/sim/png'
      export { liveSettings, advanceLive } from './src/sim/modulation'
      export { Sidechain } from './src/sim/sidechain'
    `,
    },
    bundle: true,
    target: 'es2022',
    platform: 'node',
    format: 'esm',
    outfile: file,
    loader: { '.wgsl': 'text', '.bin': 'binary' },
    plugins: [
      {
        name: 'review-materials',
        setup(b) {
          b.onLoad({ filter: /[.]webp$/ }, ({ path }) => ({ contents: path, loader: 'text' }))
          b.onLoad({ filter: /[/]gpu[/]materials[.]ts$/ }, async ({ path }) => ({
            contents: (await readFile(path, 'utf8')) + '\nexport {layers,streams,galaxy}',
            loader: 'ts',
          }))
        },
      },
    ],
  })
  try {
    return await import(pathToFileURL(file).href)
  } finally {
    await unlink(file)
  }
}

async function pixels(dir, path, w, h, patch) {
  const file = join(dir, 'surface-' + process.pid + '.rgba')
  try {
    const crop = patch ? ['-crop', `${patch.side}x${patch.side}+${patch.x}+${patch.y}`, '+repage'] : []
    execFileSync('convert', [path, ...crop, '-resize', w + 'x' + h + '!', '-depth', '8', 'rgba:' + file], {
      stdio: 'inherit',
    })
    const raw = await readFile(file)
    assert.equal(raw.length, w * h * 4, path)
    return raw
  } finally {
    await unlink(file).catch(() => {})
  }
}

export async function materials(m, device, dir, side = 2048) {
  const atlas = m.atlas(device, side)
  const layers = side === 2048 ? m.layers : m.compactLayers
  const panorama = side === 2048 ? 8192 : 2048
  const source = new m.MaterialStream(device, atlas, () => {})
  for (const [i, path] of layers.entries()) {
    device.queue.writeTexture(
      { texture: atlas, origin: [0, 0, i] },
      await pixels(dir, path, side, side),
      { bytesPerRow: side * 4 },
      [side, side],
    )
  }
  source.mipmaps(0, layers.length, 0)
  const gorge = source.gorgeTarget()
  device.queue.writeTexture(
    { texture: gorge }, await pixels(dir, m.gorgeMap, gorge.width, gorge.height),
    { bytesPerRow: gorge.width * 4 }, [gorge.width, gorge.height],
  )
  source.mipmaps(0, 1, 0, gorge)
  source.gorgeView = gorge.createView()
  const fan = source.hempTarget()
  device.queue.writeTexture(
    { texture: fan },
    await pixels(dir, m.hempMap, fan.width, fan.height * 2),
    { bytesPerRow: fan.width * 4, rowsPerImage: fan.height },
    [fan.width, fan.height, 2],
  )
  source.mipmaps(0, 2, 0, fan)
  source.hempView = fan.createView()
  const reliefs = source.reliefTarget()
  const tile = source.reliefSide
  for (const [i, path] of m.reliefFiles.entries()) {
    const extent = tile * m.reliefZoom(i)
    const offset = (extent - tile) / 2
    device.queue.writeTexture(
      { texture: reliefs, origin: [0, 0, i] },
      await pixels(dir, join('public', path), extent, extent),
      { bytesPerRow: extent * 4, offset: 4 * offset * (extent + 1) },
      [tile, tile],
    )
  }
  source.mipmaps(0, m.reliefFiles.length, 0, reliefs)
  source.reliefReady = 2 ** m.reliefFiles.length - 1
  // The browser updates this bitset when each full layer finishes. This
  // fixture uploads all layers directly and bypasses the network callbacks.
  source.mask = 2 ** layers.length - 1
  source.view = atlas.createView()
  source.request = () => {}
  // Native captures decode on demand too, before the first draw of this bed.
  source.prepareBed = async bed => {
    const index = m.mineralIndex(bed)
    if (index < 0 || source.mineralView(bed)) return
    await source.installMineral(index, async texture => {
      const n = texture.width
      for (const [z, { file, patch }] of m.mineralFiles[index].entries()) {
        const data = await pixels(dir, join('public', file), n, n, patch)
        device.queue.writeTexture({ texture, origin: [0, 0, z] }, data, { bytesPerRow: n * 4 }, [n, n])
      }
    })
  }
  const sky = device.createTexture({
    size: [panorama, panorama / 2],
    format: 'rgba8unorm',
    mipLevelCount: side === 2048 ? 13 : Math.log2(panorama) + 1,
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING,
  })
  device.queue.writeTexture(
    { texture: sky },
    await pixels(dir, side === 2048 ? m.galaxy : m.compactGalaxy, panorama, panorama / 2),
    { bytesPerRow: panorama * 4 },
    [panorama, panorama / 2],
  )
  source.mipmaps(0, 1, 0, sky)
  source.galaxyView = sky.createView()
  m.streams.set(atlas, source)
  await device.queue.onSubmittedWorkDone()
  return { atlas, sky }
}

export function png(m, rgba, w, h) {
  const stride = 4 * w
  const bytes = Buffer.alloc((1 + stride) * h)
  for (let y = 0; y < h; y++) {
    const at = y * stride
    bytes.set(rgba.subarray(at, at + stride), at + y + 1)
    // Save the RGB image as displayed on an opaque surface.
    for (let i = at + y + 4; i < at + y + stride + 1; i += 4) bytes[i] = 255
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head.set([8, 6], 8)
  return Buffer.concat([
    m.pngSignature,
    m.pngChunk('IHDR', head),
    m.pngChunk('IDAT', deflateSync(bytes, { level: 2 })),
    m.pngChunk('IEND', new Uint8Array()),
  ])
}

export async function readFrame(device, output, readback) {
  const { width, height } = output
  const cmd = device.createCommandEncoder()
  cmd.copyTextureToBuffer({ texture: output }, { buffer: readback, bytesPerRow: width * 4 }, [width, height])
  device.queue.submit([cmd.finish()])
  await readback.mapAsync(GPUMapMode.READ)
  try {
    return new Uint8Array(readback.getMappedRange()).slice()
  } finally {
    readback.unmap()
  }
}
