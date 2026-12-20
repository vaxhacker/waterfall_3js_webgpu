import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { m, setup } from './gpu-commands.mjs'

// Capture the real control stream before rendering the sound. Chrome can
// then run a complete offline concert on a machine without a display.
// The control and physics clocks still run at 120 Hz at normal speed.
export const reportRate = 25

export async function withPatternDevice(run) {
  const source =
    process.env.CASCADE_DAWN ?? (process.argv.includes('--sensors') ? '.cache/dawn.node' : undefined)
  if (!source) return run()
  const { create, globals } = createRequire(import.meta.url)(resolve(source))
  process.env.LP_NUM_THREADS ??= '1'
  const native = create([])
  const device = await (await native.requestAdapter()).requestDevice()
  const keys = ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']
  const before = keys.map((key) => globalThis[key])
  for (const name of keys) globalThis[name] = globals[name]
  device.pushErrorScope('validation')
  try {
    return await run(device)
  } finally {
    const error = await device.popErrorScope()
    device.destroy()
    for (const [index, key] of keys.entries()) globalThis[key] = before[index]
    assert.equal(error, null, error?.message)
  }
}

function survey(device, sim) {
  assert.ok(device, 'Set CASCADE_DAWN to the local Dawn binding to include Wet patterns.')
  const heights = sim.terrain.heights
  const bed = device.createBuffer({
    size: heights.byteLength,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
  })
  device.queue.writeBuffer(bed, 0, heights)
  const grid = new m.WaveGrid(device, 128, bed)
  const film = new m.WetFilm(device, m.patternSide(0, false))
  return {
    async next(state, steps, reset) {
      const cmd = device.createCommandEncoder()
      if (reset) grid.clear(cmd)
      grid.advance(cmd, sim, state, steps)
      film.advance(cmd, grid, state, sim, steps, reset)
      device.queue.submit([cmd.finish()])
      film.submitted()
      await device.queue.onSubmittedWorkDone()
    },
    release() {
      film.destroy()
      grid.destroy()
      bed.destroy()
    },
  }
}

export async function sampleSensors(s, seconds, device) {
  const mask = m.sceneMask(s)
  if (!mask) return []
  const { sim, renderer, rig } = setup(s)
  const chain = new m.Sidechain(() => undefined)
  renderer.syncTerrain(s, sim)
  chain.syncWater(sim, s)
  chain.observeArea(s, sim, rig.camera)
  const wet = chain.listens(24) ? survey(device, sim) : undefined
  const lanes = m.sceneSensors
    .filter(({ level }) => chain.listens(level))
    .map(({ level, trigger }) => ({
      level,
      trigger,
      values: [],
      fires: [],
      notes: [],
      peak: 0,
    }))
  const clock = new m.SceneClock((id) => chain.scene?.trigger(id))
  try {
    for (let i = 0; i < Math.ceil(seconds * reportRate); i++) {
      const state = m.liveSettings(s, sim, chain)
      const steps = m.advanceLive(sim, 1 / reportRate, s, state, chain)
      if (wet) await wet.next(state, steps, i === 0)
      clock.update(state, () => lanes.find((l) => l.trigger === s.chainLanes.audioSynth)?.notes.push(i))
      for (const track of lanes) {
        const sensor = chain.scene.trigger(track.trigger)
        track.peak = Math.max(track.peak, sensor.level)
        // Preserve counter and age, including multiple contacts in one frame.
        if (sensor.count !== (track.fires.at(-1)?.[1] ?? 0)) track.fires.push([i, sensor.count, sensor.age])
        track.values.push(sensor.level, sensor.trigger, chain.scene.depth)
      }
    }
    return lanes
  } finally {
    wet?.release()
    chain.disconnect()
    renderer.destroy()
  }
}

export function surveyTour(name, full) {
  const tour = m.tours.find((t) => t.name === name)
  assert.ok(tour, name)
  return withPatternDevice(async (device) => {
    const traces = []
    for (const [i, cue] of tour.cues.entries()) {
      const previous = tour.cues.at(i - 1)
      const seconds =
        (full ? cue.hold : Math.min(2.4, cue.hold)) +
        m.transitionDuration(previous) +
        m.transitionDuration(cue) +
        1
      const lanes = await sampleSensors(m.cueSettings(cue, m.preset(0)), seconds, device)
      traces.push(lanes)
    }
    return { rate: reportRate, traces }
  })
}
