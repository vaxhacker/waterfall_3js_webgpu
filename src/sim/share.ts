import {Crossfader} from './crossfader'
import { preset, presets } from './settings'
import { presetPatch, restoreScene, sceneJSON } from './config'
import { Simulation } from './dynamics'
import { CameraRig } from './camera'

const prefix = '#scene=1.'
const invalid = () => new Error('Invalid shared scene')
const limit = 65536

async function transform(data: Uint8Array<ArrayBuffer>, encode: boolean) {
  const codec = encode ? new CompressionStream('deflate') : new DecompressionStream('deflate')
  const reader = new Blob([data]).stream().pipeThrough(codec).getReader()
  const output = new Uint8Array(limit)
  let used = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return output.slice(0, used)
    if (value.byteLength > limit - used) {
      await reader.cancel()
      throw invalid()
    }
    output.set(value, used)
    used += value.byteLength
  }
}

// Use the named scene as a dictionary. Keep exact numeric overrides, including
// those between slider steps after morphs. Bodies and grid data stay in files.
export async function shareURL(json: string, base: string) {
  const camera = new CameraRig(),
    simulation = new Simulation()
  const { index, settings } = restoreScene(json, camera, simulation)
  const patch = presetPatch(index, settings)
  const { preset: name, camera: view, physics } = JSON.parse(sceneJSON(settings, camera, simulation, index))
  const { time, signalTime, riverTravel, paused } = physics
  const mix:unknown=JSON.parse(json)?.crossfader
  const saved=mix===undefined?[]:[Crossfader.restore(mix).serialize()]
  const data = new TextEncoder().encode(
    JSON.stringify([name, patch, view, time, signalTime, riverTravel, paused,...saved]),
  )
  const bytes = await transform(data, true)
  const value = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
  const url = new URL(base)
  url.search = ''
  url.hash = prefix + value
  return url.href
}
export async function readShare(hash: string) {
  if (!hash.startsWith(prefix) || hash.length > 32768) throw invalid()
  const text = hash.slice(prefix.length)
  if (!/^[\w-]+$/.test(text)) throw invalid()
  const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
  const raw: unknown = JSON.parse(new TextDecoder().decode(await transform(bytes, false)))
  if (!Array.isArray(raw) || (raw.length!==7 && raw.length!==8)) throw invalid()
  const [name, patch, camera, time, signalTime, riverTravel, paused] = raw
  const index = presets.findIndex((p) => p.name === name)
  if (index < 0 || !patch || typeof patch !== 'object' || Array.isArray(patch)) throw invalid()
  const settings = preset(index)
  if (Object.keys(patch).some((key) => !Object.hasOwn(settings, key))) throw invalid()
  const rig = new CameraRig(),
    sim = new Simulation()
  const scene = JSON.parse(sceneJSON({ ...settings, ...patch }, rig, sim, index))
  const json = JSON.stringify({
    ...scene,
    crossfader:raw.length===8 ? Crossfader.restore(raw[7]).serialize() : undefined,
    camera,
    physics: { ...scene.physics, time, signalTime, riverTravel, paused },
  })
  restoreScene(json, rig, sim)
  return json
}
