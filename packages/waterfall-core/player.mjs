import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { openingLand } from './opening-land.mjs'

// Bake the opening landscape only. The WASM simplifier and the generation
// code never run on the visitor's machine.
async function landscape(preview, seed, { alias = {}, plugins = [] }) {
  const { MeshoptSimplifier: mesh } = await import('meshoptimizer')
  const { outputFiles } = await build({
    alias, plugins,
    stdin: {
      resolveDir: fileURLToPath(new URL('.', import.meta.url)),
      contents: `
        export {CameraRig} from '@waterfallsim/studio/scene/camera'
        export {prepare} from '@waterfallsim/studio/graphics/preparation'
        export {loadingWater} from '@waterfallsim/studio/graphics/loading-view'
        export {skyAxis} from '@waterfallsim/studio/scene/orrery'
        export {liquidTint} from '@waterfallsim/studio/scene/water-stain'
        export {waterMark} from '@waterfallsim/studio/scene/shot'
        export {riverFlow} from '@waterfallsim/studio/scene/discharge'
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'empty' },
  })
  const m = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
  const s = structuredClone(seed)
  const { terrain, vertices } = m.prepare(s, true)
  const rig = new m.CameraRig()
  rig.update(1, s.fov, 0, s, terrain)
  const u = new Float32Array(36)
  u.set(rig.camera.position.toArray(), 16)
  u[19] = s.fallDirection * (1 - s.freeze / 100)
  u.set(m.skyAxis(s.sun, s.elevation), 20)
  u[23] = Math.min(1, Math.max(0, 0.14 + u[21]) * s.sunlight)
  u.set(m.liquidTint(s, s.liquid), 24)
  u.set(m.waterMark(s, 'Impact').toArray(), 28)
  u[31] = Math.min(1, m.riverFlow(s) * 0.16)
  u.set([1, 1, 1, 0], 32)
  u.set(rig.target.toArray())
  u[3] = s.fov

  await mesh.ready
  const original = mesh.generatePositionRemap(vertices, 8)
  const [indices] = mesh.simplify(original, vertices, 8, preview ? 18000 : 78000, preview ? 0.04 : 0.014, ['Prune'])
  const [remap, count] = mesh.compactMesh(indices)
  const bank = new Float32Array(count * 8)
  for (let i = 0; i < remap.length; i++) {
    const id = remap[i]
    if (id >= count) continue
    for (let j = 0; j < 7; j++) {
      const scale = j < 3 ? 512 : j < 6 ? 128 : 4
      bank[id * 8 + j] = Math.round(vertices[i * 8 + j] * scale) / scale
    }
  }
  const water = m.loadingWater(s)
  const header = new Uint32Array([bank.length, indices.length, water.length, 1])
  const data = [header, u, bank, indices, water].map(a => Buffer.from(a.buffer, a.byteOffset, a.byteLength))
  return gzipSync(Buffer.concat(data), { level: 9 })
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 16)
async function writeLandscape(dir, preview, seed, settings) {
  await mkdir(dir, { recursive: true })
  const data = await landscape(preview, seed, settings)
  const file = 'ravine-' + hash(data) + '.bin'
  console.log(file, data.length)
  await writeFile(dir + '/' + file, data)
  return file
}

// Only the two desktop budgets request these assets. Keep the module
// independent of the standalone player's controls and the editor bundle.
export async function openingAssets(dir, includePlayer, settings = {}) {
  return bakeOpening(dir, includePlayer, settings, await openingLand(settings))
}

export async function bakeOpening(dir, includePlayer, settings, seed) {
  const { alias = {}, plugins = [] } = settings
  const file = await writeLandscape(dir, true, seed, settings)
  const { outputFiles } = await build({
    alias, plugins,
    stdin: {
      resolveDir: fileURLToPath(new URL('.', import.meta.url)),
      contents: "export * from '@waterfallsim/studio/graphics/opening-player'",
    },
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    minify: true,
    loader: { '.wgsl': 'text', '.bin': 'empty' },
  })
  const code = outputFiles[0].contents
  const script = 'opening-' + hash(code) + '.js'
  await writeFile(dir + '/' + script, code)
  const extra = includePlayer ? await writePlayer(dir, false, settings, seed) : undefined
  return { file, script, files: [...new Set([script, file, ...(extra?.files ?? [])])], fingerprint: extra?.fingerprint }
}

export async function buildPlayer(dir, standalone = false, settings = {}) {
  return writePlayer(dir, standalone, settings, await openingLand(settings))
}

async function writePlayer(dir, standalone, settings, seed) {
  const { alias = {}, plugins = [], title = 'WaterfallSim' } = settings
  const file = await writeLandscape(dir, false, seed, settings)
  const { outputFiles } = await build({
    alias, plugins,
    entryPoints: [fileURLToPath(new URL('./src/player.ts', import.meta.url))],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    minify: true,
    loader: { '.wgsl': 'text', '.bin': 'empty' },
    define: { PLAYER_LAND: JSON.stringify(file) },
  })
  const js = outputFiles[0].contents
  const script = 'player-' + hash(js) + '.js'
  const name = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  let page = (await readFile(new URL('./src/player.html', import.meta.url), 'utf8'))
    .replace('src="player.js"', 'src="' + script + '"')
    .replaceAll('WaterfallSim', () => name)
  if (standalone) page = page.replace('<a href="./?lite=1">Open editor</a>', '')
  await writeFile(dir + '/' + script, js)
  await writeFile(dir + '/player.html', page)

  console.log(script, gzipSync(js).length, 'bytes gzip')

  return { files: ['player.html', script, file], fingerprint: hash(page) }
}
