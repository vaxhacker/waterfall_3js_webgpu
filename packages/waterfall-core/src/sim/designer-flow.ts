import { transportWeight } from '@waterfallsim/studio/scene/transit-tube'
import { envelope, type CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { gorgePath } from '@waterfallsim/studio/scene/gorge-flow'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import { slidePath } from '@waterfallsim/studio/scene/slide-flow'
import { sheetWind, airLoad, dragTravel } from '@waterfallsim/studio/scene/decompression'
import { besideScale, designerUniforms, dividerUniforms } from '@waterfallsim/studio/scene/designer'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { lipCut } from '@waterfallsim/studio/scene/lip-cut'
import { lipSites } from '@waterfallsim/studio/scene/lip-rapids'
import { fallTime, jetReach, jetSection, LIP, tallTime } from '@waterfallsim/studio/scene/nappe'
import { clearCore, sprayDirection } from '@waterfallsim/studio/scene/nozzle'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { sideSprings } from '@waterfallsim/studio/scene/side-springs'

export type DesignTransit = Pick<CascadeTransit, 'seconds' | 'cycles' | 'profile'> & Partial<Pick<CascadeTransit, 'stretch'>>
const tau = 2 * Math.PI
export const fract = (n: number) => n - Math.floor(n)
const mix = (a: number, b: number, u: number) => a + (b - a) * u
export const smooth = (a: number, b: number, n: number) => {
  const t = Math.min(1, Math.max(0, (n - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Free outlets relative to the main crest, as in landing.wgsl. In a river
// all five slots already share a single outlet. The last number is the share
// of the sheet's swing. The low spring has less height for it.
const slots = [
  [0, 3.63, 0, 1],
  [-3.14, 0.78, 0.01, 1],
  [2.35, 0.69, 0.02, 1],
  [-1.7, 0.52, 0.008, 1],
  [-3.14, 1.05, 0.59, (2.64 / 6.48) ** 2],
] as const

/** How far the brink of the wide shapes leaves a straight line, in metres
 * across and towards the viewer. x runs from -.5 to .5 along the lip. */
export function brinkCurve(design: ReturnType<typeof designerUniforms>, x: number): readonly [across: number, out: number] {
  const strength = design[0], horseshoe = design[12], victoria = design[13]
  return [
    strength * (horseshoe * (Math.sin(2.73 * x) - 1.75 * x + 17.6 * x ** 5) + victoria * 3.1 * x),
    strength * (horseshoe * (1 - Math.cos(2.73 * x)) + victoria * (0.23 * Math.sin(12 * x) + 0.17 * Math.sin(27 * x))),
  ]
}

/** A section drawing in metres. Sample the simulator's transport strip once
 * per flight station and project the mean paths, without terrain readback,
 * camera transforms or a second GPU device. As in sculptFall, waist and
 * twist use drop height while transport and launch use time of flight. */
export function designSurface(s: Settings, time: number, transit?: DesignTransit) {
  const design = designerUniforms(s)
  const [
    strength,
    width,
    waist,
    focus,
    bands,
    gap,
    twist,
    pleat,
    bend,
    arch,
    wave,
    gather,
    horseshoe,
    victoria,
    multnomah,
    latourell,
  ] = design
  const [irregular, notch, fray, trickle] = dividerUniforms(s)
  const discharge = riverFlow(s)
  const flight = fallTime(s) * (transit?.stretch ?? tallTime(s))
  const seconds = transit?.seconds ?? time * s.fallDirection
  const cycles = transit?.cycles ?? seconds / flight
  const ice = s.freeze / 100
  const reach = jetReach(s, discharge) * (1 - 0.48 * Math.sqrt(ice))
  const wind = 0.19 + 0.38 * sheetWind(s)
  const side = sideSprings(s) * (1 - smooth(0.32, 0.87, strength * gather))
  const landing = jetSection(s, 1, discharge)
  const lip = jetSection(s, 0, discharge)
  const rock = slides(s) ? slidePath(s) : hasGorge(s) ? gorgePath(s, discharge) : undefined
  const breakup = s.breakup * (1 - ice) * (0.31 + landing.voidFraction) * s.fallFlutter

  // Common.wgsl arrivalFlow followed by flowPulse. The profile holds
  // transient water already in flight even when the tap is now closed.
  function feed(t: number, age = 0) {
    let q = discharge
    if (transit) {
      const u = 15 * Math.min(1, t + age / flight)
      const i = Math.min(14, Math.floor(u))
      const carried = mix(transit.profile[i] ?? q, transit.profile[i + 1] ?? q, u - i)
      q = mix(q, carried, transportWeight(s))
    }
    return q * envelope(seconds - t * flight - age, s)
  }

  function station(t: number) {
    const h = t * t,
      speed = Math.sqrt(feed(t) / 10.5)
    const spread = smooth(0, 0.34, h)
    const angle = tau * twist * h
    const scale = Math.min(2.5, 1 + (waist - 1) * smooth(0, focus, h) + (width - waist) * smooth(focus, 1, h))
    const span = s.lip * mix(1, mix(0.13 + 0.87 * speed, 1, ice) * (0.94 + h * s.fallSpread), smooth(0, 0.32, t))
    const clear = clearCore(h, s)
    const b = 4 * h * (1 - h)
    const dx = strength * (bend * b + wave * Math.sin(tau * h))
    const across = Math.cos(angle)
    const into = Math.sin(angle)
    // The path of the side streams, as in sculptFall.
    const beside = besideScale(scale, gather, strength)
    const distance = reach * (1.48 + 0.75 * speed)
    const cuts = gap * strength * smooth(0.015, 0.31, h)
    let drop = h,
      z = distance * t + strength * arch * b
    if (horseshoe) z += strength * Math.min(1.92, distance) * t * (1 - t) * (2 - t)
    if (latourell) z += strength * 1.42 * (1 - Math.exp(-6 * t)) * (1 - t)
    const ledge = Math.min(1, Math.max(0, (t - 0.6) / 0.14))
    if (multnomah) {
      const a = Math.min(1, t / 0.6),
        c = Math.max(0, (t - 0.74) / 0.26)
      drop = mix(h, (4.79 * a * a + 0.05 * ledge + 1.64 * c * c) / 6.48, strength)
      z += strength * (1.07 * a + 1.11 * ledge + 0.84 * c - t * distance)
    }
    const wobble = breakup * (1 - 0.97 * clear) * (0.05 + 0.32 * h)
    const ripple = clear * s.laminarRipple * 0.00032 * Math.sin((t - cycles) * 67)
    return { t, h, drop, speed, spread, span, clear, dx, scale, beside, across, into, cuts, z, ledge, wobble, ripple }
  }

  // The divider pattern uses the same two triangular waves as ribbonBreak.
  // Compute the time-invariant part once per filament, including the rim.
  function filament(x: number, slot = 0, seed?: readonly [number, number, number, number]) {
    const [offset, slotWidth, origin, swing] = slots[slot] ?? slots[0]
    const lane = (x + 0.5) * bands
    const index = Math.floor(lane + 0.5)
    const pattern = (value: number) => 2 * smooth(0, 1, Math.abs(2 * fract(value) - 1)) - 1
    const a = pattern(index * 0.618034 + notch),
      b = pattern(index * 0.414214 + 0.19 - notch)
    const phase = tau * lane,
      fold = (Math.sin(phase) * gap) / (tau * bands)
    const depth = pleat * Math.cos(phase) * Math.min(1, slotWidth / 3.63)
    const at = lane - index,
      inner = index > 0 && index < bands
    const [rimX, rimZ] = brinkCurve(design, x)
    const slit = Math.min(
      Math.abs(x + 0.29) * 27,
      Math.abs(x + 0.087) * 66,
      Math.abs(x - 0.125) * 33,
      Math.abs(x - 0.337) * 49,
    )
    const grain = x * 37 + slot * 5
    return (row: ReturnType<typeof station>) => {
      const { t, h, spread, dx, cuts, speed } = row
      if (rock) {
        // Measured from the middle of the lip, as everything here.
        const p = rock(x, t)
        return { x: p.x + .72, y: LIP - p.y, z: p.z + 3.26, cover: slot ? 0 : smooth(.01, .24, speed) }
      }
      const moving = Math.sin(15 * (t - cycles) + grain) * 0.62 + Math.sin(27 * (t - cycles) - grain * 0.6) * 0.38
      const span = row.span * (slot ? slotWidth : mix(3.9, slotWidth, smooth(0, 0.32, t)))
      const away = offset * (1 - strength * gather)
      const u = away + x * span
      const distance = (x + spread * fold) * span * row.scale + away * row.beside
      let lateral = wind * h + mix(u, row.across * distance, strength) + swing * dx + rimX * (1 - 0.62 * h)
      lateral += row.wobble * moving + row.ripple * x
      if (multnomah) lateral += strength * (0.17 + 0.7 * x) * Math.sin(Math.PI * row.ledge)
      if (latourell) lateral += strength * (0.14 * Math.sin(5 * t) * t + 0.09 * h * Math.sin(23 * x))
      const z =
        row.z + rimZ * (1 - 0.38 * h) + strength * (1.36 * Math.tanh(0.72 * distance * row.into) + depth * spread)
      // Side jets already control how often mist lands in a side lane.
      // Only gathering attenuates that particle, as in moteVS.
      const sideCover = seed ? 1 - strength * gather : side
      let cover = smooth(0.01, 0.24, speed) * (slot ? sideCover : 1)
      if (cuts > 0) {
        const half = Math.min(0.36, 0.39 * cuts * (1 + irregular * (0.65 * b - 0.08)) - 0.025)
        const center = inner ? irregular * a * Math.min(0.153, 0.415 - half) : 0
        if (seed && (irregular || fray || trickle)) {
          // Each mist particle uses the same sample of ribbonCoverage
          // as the shader. The designer previews a moving sheet.
          const [u, v, w] = seed
          const tear = fray * Math.min(1, cuts * 3.4) * smooth(.14, .78, t)
          const streak = (u - .5) * .42 + (v - .5) * .24 + (w - .5) * .095
          const pitch = at - center
          const edge = Math.abs(pitch - tear * streak)
          const softness = .025 + .034 * tear
          const frayed = half + tear * .115 * (v - w)
          let wet = Math.max(smooth(frayed - softness, frayed + softness, edge), smooth(.425, .498, Math.abs(at)))
          if (inner && trickle > 0) {
            const feed = trickle * smooth(.015, .102, half)
            const pulse = smooth(.47, .84, w * .64 + u * .36 + .48 * feed)
            const distance = Math.abs(pitch - half * (.39 * a - .18 * b) - (.028 + .46 * tear) * streak)
            const core = Math.min(.44 * half, (.014 + .067 * feed) * (.23 + .77 * pulse))
            const strand = 1 - smooth(core - .014, core + .014, distance)
            wet = Math.max(wet, strand * pulse * Math.sqrt(feed))
          }
          cover *= wet
        } else {
          const edge = Math.abs(at - center - moving * fray * 0.093 * spread)
          const strand = inner && Math.abs(at - center - half * (0.39 * a - 0.18 * b)) < 0.07 * trickle
          cover *= Math.max(smooth(half - 0.025, half + 0.025, edge), strand ? trickle * (0.65 + 0.35 * moving) : 0)
        }
      }
      if (victoria && bands > 1) cover *= mix(1, smooth(0.34, 1, slit), strength * smooth(0, 0.24, t))
      return { x: lateral, y: LIP * mix(origin, 1, row.drop), z, cover }
    }
  }
  // Share the launch volume with Fit, including the hidden part of an
  // upward arc that clears the top edge of the current projection.
  function cone() {
    const release = Math.sqrt(0.01 * s.jetRelease)
    const origin = filament(0)(station(release))
    const beta = s.jetDrag * airLoad(s)
    const gravity = s.gravity
    const duration = Math.min(2.8, Math.sqrt((2 * (LIP - origin.y)) / gravity) + (2 * s.jetSpeed) / gravity)
    const trace = (angle: number, aperture: number, age: number) => {
      const [vx, vy, vz] = sprayDirection(angle, aperture, s)
      const travel = dragTravel(beta, age)
      const fall = gravity * (beta > 0.0001 ? (age - travel) / beta : (age * age) / 2)
      const speed = travel * s.jetSpeed
      return { x: origin.x + vx * speed, y: origin.y + fall - vy * speed, z: origin.z + vz * speed }
    }
    return { release, duration, trace }
  }
  // Draw the emerged part of each rock in the same local metres as the
  // sheet. The waterline and the two ribs stay legible from above or below.
  const stones = lipSites(s).filter(site => site.top > 0).map(site => {
    const { x, y, z, wide, deep, top } = site
    const cut = lipCut(site)
    const point = (a: number, b: number, h = 0) =>
      ({ x: x + .72 + a * wide, y: 6.48 - y - h * top, z: z + 3.26 + b * deep })
    const rim = cut.rim.map(([a, b]) => point(a, b))
    const peak = point(...cut.peak, 1)
    return [[...rim, rim[0]!], [rim[0]!, peak, rim[4]!], [rim[2]!, peak, rim[6]!]]
  })
  return { station, filament, feed, flight, seconds, cycles, lip, landing, side, stones, cone, spraying: s.jetSpray > 0 }
}
