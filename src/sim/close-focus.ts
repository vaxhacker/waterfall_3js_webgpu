import { activeProfile, focalLength } from '@waterfallsim/studio/scene/lens-profiles'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const closeFocus = defineDials({
  macroRatio: [
    0,
    'Macro magnification',
    0,
    2,
    0.005,
    '×',
    'Move the lens toward the camera target. At 1× a subject the height of the sensor fills the frame. Pin a point with Probe to choose the target. Zero returns to the wide view.',
  ],
  macroRail: [
    0,
    'Camera rail',
    -300,
    500,
    0.1,
    'mm',
    'Move the camera away from or toward the subject without changing lens extension. Negative positions bring the camera closer.',
  ],
  macroFocus: [
    0,
    'Fine focus',
    -600,
    600,
    0.1,
    'mm',
    'Move the sharp plane relative to the nominal working distance. Positive values focus beyond the target.',
  ],
  macroSweep: [
    0,
    'Focus travel',
    0,
    120,
    0.1,
    'mm',
    'Sweep focus in front of and behind the subject. Pull rate sets the number of cycles per second.',
  ],
  macroStack: [
    0,
    'Sharp depth',
    0,
    160,
    0.1,
    'mm',
    'Hold a band around the focus plane sharp in the depth pass. Increase to simulate a focus stack on a curved or moving subject.',
  ],
  macroComp: [
    100,
    'Extension compensation',
    0,
    100,
    1,
    '%',
    'A 1× lens loses two stops at the sensor. Restore brightness as the lens extends. Zero preserves the exposure loss.',
  ],
  macroVignette: [
    0.24,
    'Cat-eye bokeh',
    0,
    1,
    0.01,
    '',
    'Clip the outer part of the aperture toward the edges of the frame, giving defocused highlights a crescent shape.',
  ],
})

export const macroKit = [
  {
    name: 'Off',
    patch: { macroRatio: 0 },
    description: 'Return to the normal camera distance and focusing controls.',
  },
  ...(
    [
      ['1∶12', 1 / 12],
      ['1∶4', 0.25],
      ['1∶2', 0.5],
      ['1∶1', 1],
      ['2∶1', 2],
    ] as const
  ).map(([name, ratio]) => ({
    name,
    patch: { ...closeFocus.defaults, macroRatio: ratio },
    description: `Move to ${name} reproduction at the current focal length and reset the focus rail.`,
  })),
]

export type Magnification = Pick<Settings, 'macroRatio'>
export function macroAmount({ macroRatio }: Magnification) {
  const t = Math.min(1, macroRatio / 0.05)
  return t * t * (3 - 2 * t)
}

/** Principal plane to object, in metres. The existing 70 mm near plane
 * requires a little clearance. Ease the first 5% of reproduction so LFOs
 * can start from zero without travelling through infinity. */
export function workingDistance(s: Magnification, mm: number) {
  // With object distance u, image distance v and m = v/u, the thin lens equation
  // 1/f = 1/u + 1/v gives u = f(1 + 1/m). The 85 mm floor can change the achieved
  // ratio. A 17 mm lens set to 1× reaches 17/(85−17) = .25× here.
  return Math.max(0.085, (mm * (1 + 1 / Math.max(0.035, s.macroRatio))) / 1000)
}

export function reproduction(s: Magnification, mm: number) {
  if (!s.macroRatio) return 0
  return (macroAmount(s) * mm) / (1000 * workingDistance(s, mm) - mm)
}

export function extensionLoss(s: Magnification, mm: number) {
  // At 1× with a 100 mm lens both distances are 200 mm. Spreading the same light
  // across twice the image width and height costs a factor of four, or two stops.
  return 2 * Math.log2(1 + reproduction(s, mm))
}

export function focusPlane(s: Settings, mm: number, time: number) {
  const phase = Math.sin(time * s.pullRate * 2 * Math.PI)
  const normal = Math.max(0.5, s.focus + s.focusPull * phase)
  if (!s.macroRatio) return normal
  const goal = workingDistance(s, mm) + (s.macroFocus + s.macroSweep * phase) / 1000
  return Math.max(0.071, (mm + 1) / 1000, normal + (goal - normal) * macroAmount(s))
}

export function railDistance(s: Settings, mm: number, wide: number, zoom: number) {
  const close = Math.max(0.085, (workingDistance(s, mm) + s.macroRail / 1000) * zoom)
  return Math.min(37, wide + (close - wide) * macroAmount(s))
}

export function focusPatch(s: Settings, meters: number): Partial<Settings> {
  const focus = Math.min(35, Math.max(0.5, meters))
  if (!s.macroRatio) return { focus, focusPull: 0, followFocus: false }
  const mm = focalLength(s)
  const aim = (meters - focus) / macroAmount(s) + focus
  return {
    focus,
    followFocus: false,
    focusPull: 0,
    macroSweep: 0,
    macroFocus: Math.max(-600, Math.min(600, (aim - workingDistance(s, mm)) * 1000)),
  }
}

/** Depth picking gives a new orbit pivot. Keep the original eye-to-pivot
 * distance as the reproducible wide frame and leave the lens free to zoom. */
export function macroPatch(
  position: readonly number[],
  eye: readonly number[],
  s?: Settings,
): Partial<Settings> | undefined {
  const [x, y, z] = position
  if (
    x === undefined ||
    y === undefined ||
    z === undefined ||
    !position.every(Number.isFinite) ||
    Math.abs(x) > 10 ||
    Math.abs(z) > 10 ||
    y < 0 ||
    y > 12
  )
    return
  const dx = eye[0]! - x,
    dy = eye[1]! - y,
    dz = eye[2]! - z
  const distance = Math.hypot(dx, dy, dz)
  if (!Number.isFinite(distance) || distance < 0.085) return
  const pitch = (Math.asin(dy / distance) * 180) / Math.PI
  return {
    ...closeFocus.defaults,
    macroRatio: 0.125,
    // Keep the underlying FOV available when a profile owns the focal length.
    ...(s && activeProfile(s) !== 'Original' ? { lensProfile: '100 mm Macro' as const } : { lensMm: 100 }),
    frameX: x,
    frameY: y,
    frameZ: z,
    framePitch: Math.max(-31, Math.min(88, pitch)),
    frameYaw: (Math.atan2(dx, dz) * 180) / Math.PI,
    frameRadius: Math.max(0.45, Math.min(37, distance)),
    path: 'Manual',
    intro: 0,
    breath: 0,
    aperture: 55,
    fStop: 8,
    followFocus: false,
    focusPull: 0,
    focus: Math.max(0.5, Math.min(35, distance)),
  }
}
