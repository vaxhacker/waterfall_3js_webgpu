import { CameraRig } from './camera'
import { ShotPath, shotDestination, type ShotMove } from './shot'
import { cueView, sceneIndex, type Cue, type Tour } from './tours'
import { presetView } from './settings'
import type { Terrain } from './terrain'
import { tourTiming } from './tour-timing'
import { morphFlashes, sceneFlashes, washes } from './flashes'
import { playing } from './arrival'

const settingsOf = (cue: Cue) => cueView(cue) ?? presetView(sceneIndex(cue.scene))
const noKeys = new Set<string>()
const views = [16 / 9, 9 / 16] as const

// Sample the shot without advancing the live camera, renderer or audio.
export function inspectPath(cue: Cue, ground?: Terrain) {
  const s = settingsOf(cue), rig = new CameraRig(), path = new ShotPath()
  const at = cue.shot ? shotDestination(s, cue.shot.target, cue.shot.across * .01) : undefined
  const samples: { offset: number, edge: number, clearance?: number }[] = []
  for (const part of [0, .25, .5, .75, 1]) {
    const offset = cue.hold * part
    rig.frame(s)
    rig.advance(offset, s, noKeys)
    if (cue.shot && cue.hold > 0) path.advance(rig, s, cue.shot, 0, part)
    let edge = 0
    for (const aspect of views) {
      rig.update(aspect, s.fov, 0, s, ground)
      if (!at) continue
      const p = at.clone().applyMatrix4(rig.vp)
      const outside = !Number.isFinite(p.x + p.y + p.z) || p.z > 1 || p.z < 0
      edge = Math.max(edge, outside ? Infinity : Math.abs(p.x), Math.abs(p.y))
    }
    const eye = rig.camera.position
    samples.push({ offset, edge, ...(ground && { clearance: eye.y - ground.at(eye.x, eye.z) }) })
  }
  return samples
}

// Return one immutable draft, leave custom shots, active paths and rhythm alone.
export function direct(tour: Tour, strength = 60, reducedMotion = false) {
  if (reducedMotion || !Number.isFinite(strength) || strength < 1) return tour
  let changed = false
  const cues = tour.cues.map((cue, index) => {
    if (cue.shot || cue.hold < 4 || cue.wait) return cue
    const s = settingsOf(cue)
    if (s.diveEnabled || s.macroRatio || (s.path !== 'Manual' && s.drift !== 0) || s.flow <= 0) return cue
    const direction = index % 2 ? -1 : 1
    const scale = Math.min(1, strength / 100, cue.hold / 12)
    const targets = ([['Veil'], ['Lip', 'Veil'], ['Impact', 'Veil']] as const)[index % 3]!
    for (const target of targets) {
      const shot: ShotMove = {
        target, yaw: Math.round(14 * scale * direction),
        push: Math.round((index % 3 === 1 ? -9 : 17) * scale),
        strength: Math.round(60 * scale), tilt: Math.round((target === 'Lip' ? 7 : 2) * scale),
        across: 0, start: 8, finish: 92, ease: 100,
      }
      const result = { ...cue, shot }
      if (inspectPath(result).every(p => p.edge <= .91)) {
        changed = true
        return result
      }
    }
    return cue
  })
  return changed ? { ...tour, cues } : tour
}

export type RehearsalNote = { index: number; offset: number; why: string }
export function rehearse(tour: Tour, initialVolume: number, terrain?: (index: number) => Terrain | undefined) {
  const { intervals } = tourTiming(tour)
  const issues: RehearsalNote[] = []
  let volume = initialVolume
  // Dry level estimate only. A muted bus contributes no power.
  const mix = (s: ReturnType<typeof settingsOf>, master: number) =>
    master > 0 ? playing(s) + 20 * Math.log10(master / 100) : -Infinity
  const rows = tour.cues.map(c => {
    const s = settingsOf(c)
    if (!c.keepVolume) volume = s.audioLevel
    return { s, flashes: sceneFlashes(s), level: mix(s, volume) }
  })
  for (const { index, cue, next } of intervals) {
    const { s, flashes, level } = rows[index]!
    const warn = (offset: number, why: string) => issues.push({ index, offset, why })
    if (cue.wait) warn(0, 'Waits for presenter')
    if (flashes) warn(0, 'Possible lightning')
    if (cue.shot && !cue.hold) warn(0, 'No time for camera move')
    if (cue.shot && !s.diveEnabled && !s.macroRatio && cue.hold > 0) {
      const points = inspectPath(cue, terrain?.(index))
      const contact = points.find(p => p.clearance !== undefined && p.clearance < .1)
      if (contact) warn(contact.offset, 'Check bank clearance')
      const edge = points.find(p => p.edge > 1)
      if (edge) warn(edge.offset, 'Check framing in wide and portrait views')
    }
    if (next === undefined) continue
    const after = rows[next]!
    if (washes(cue) || (cue.mode.endsWith('morph') && !flashes && !after.flashes && morphFlashes(s, after.s)))
      warn(cue.hold, 'Possible flash on transition')
    const delta = (next === 0 && tour.cues[0]!.keepVolume ? mix(after.s, volume) : after.level) - level
    if (Math.abs(delta) > 6)
      warn(cue.hold, Number.isFinite(delta) ? 'Estimated mix step over 6 dB' : 'Sound switches on or off')
  }
  return issues
}
