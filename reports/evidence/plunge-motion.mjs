// From the repository root, run node reports/evidence/plunge-motion.mjs > motion.csv
// Feed the guide and an angle plotter the same uninterrupted 120 Hz sequence.
// All lengths are metres. The projected measurements look down the +Z side.
import { build } from 'esbuild'
import { once } from 'node:events'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { diveTiming, diverPose, movement, phases } from './src/sim/diver'
      export { specimen } from './src/sim/dive-course'
      export { disturbance } from './src/sim/diving-party'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const { diveTiming, diverPose, movement, phases, specimen, disturbance } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

// Give all four swimmers enough space for a complete cycle before reaching shore.
const course = { ...specimen, distance: 16 }
const names = [
  'pelvis',
  'waist',
  'chest',
  'head',
  'shoulder',
  'elbow',
  'wrist',
  'hand',
  'thumb',
  'hip',
  'knee',
  'ankle',
  'toe',
]
const angles = ['spine', 'hip', 'knee', 'elbow', 'wrist']
const degrees = 180 / Math.PI
const rate = 120

function angle([a, b, c], projected) {
  const u = a.clone().sub(b)
  const v = c.clone().sub(b)
  if (projected) u.z = v.z = 0
  if (Math.min(u.length(), v.length()) < 1e-6) return ''
  return u.angleTo(v) * degrees
}

function measure(pose, side) {
  const { pelvis, waist, chest } = pose
  const arm = pose[side]
  const { hip, knee, ankle, shoulder, elbow, wrist, hand } = arm
  const joints = [
    [pelvis, waist, chest],
    [chest, hip, knee],
    [hip, knee, ankle],
    [shoulder, elbow, wrist],
    [elbow, wrist, hand],
  ]
  return [
    ...names.flatMap(k => (pose[k] ?? arm[k]).toArray()),
    ...joints.map(points => angle(points, false)),
    ...joints.map(points => angle(points, true)),
  ].map(x => (typeof x === 'number' ? x.toFixed(6) : x))
}

console.log(
  [
    'suit',
    'style',
    'frame',
    'seconds',
    'phase',
    'surface_event',
    'side',
    ...names.flatMap(k => ['x', 'y', 'z'].map(axis => k + '_' + axis + '_m')),
    ...angles.map(k => k + '_deg'),
    ...angles.map(k => k + '_projected_deg'),
  ].join(','),
)
for (let suit = 0; suit < 4; suit++) {
  const timing = diveTiming(course, 9.81, 0, suit)
  for (let frame = 0; frame / rate <= timing.end; frame++) {
    const time = frame / rate
    const pose = diverPose(course, time, timing)
    const phase = phases[movement(time, timing)]
    const hit = disturbance({ course, suit, time, timing }, 1 / rate)
    const event = hit ? (hit.entry ? 'entry' : 'stroke') : ''
    for (const side of ['near', 'far']) {
      const row = [suit + 1, timing.style, frame, time.toFixed(6), phase, event, side, ...measure(pose, side)]
      if (!process.stdout.write(row.join(',') + '\n')) await once(process.stdout, 'drain')
    }
  }
}
