// Repeat the profile screen without a browser, network or reference files.
// Pixel landmarks and the choices behind these targets are in FIELD-NOTES.md.
import { build } from 'esbuild'

const paths = ['sim/felis/pose', 'sim/felis/coat', 'sim/felis/profile', 'ui/felis/plate', 'ui/felis/specimen']
const { outputFiles: [file] } = await build({
  stdin: { contents: paths.map(p => `export * from './packages/waterfall-core/src/${p}'`).join('\n'), resolveDir: process.cwd() },
  write: false, bundle: true, platform: 'node', format: 'esm',
})
const { Plate, point, catPose, drawCat, coats, home, manx, shapeTail, standard, motions, sideAngle, flickPeriod } =
  await import('data:text/javascript;base64,' + Buffer.from(file.contents).toString('base64'))

const w = 512, h = 320, plate = new Plate(w, h, true)
const col = Array.from({ length: h }, (_, i) => i)
const row = Array.from({ length: w }, (_, i) => i)
const occupied = (x, y) => plate.pixels[4 * (x + y * w) + 3] > 127
const round = x => +x.toFixed(4)
function fit(shape, id) {
  const cat = catPose(0, 'Stand', 0, .25, 0, 0, { ...shape, tailless: true })
  drawCat(plate, cat, { view: 'Clay', time: 0, coat: coats[4], length: .87, wet: 0,
    wind: .08, light: .8, claws: 0, close: 0, gaze: 0, eyes: 0xabbd67 },
  { ...home, yaw: 0, pitch: 0, frame: { center: point(0, 19), width: 66 } })
  const x = Math.round(plate.project(point((cat.hip.x + cat.rib.x) / 2, 0)).x)
  const back = col.filter(y => occupied(x, y))
  const H = plate.project(point(0, 0)).y - back[0], D = back.at(-1) - back[0]
  const line = row.filter(x => occupied(x, Math.round(back[0] + H / 3)))
  const W = line.at(-1) - line[0]
  return { id, ...shape, W, H: round(H), D, width: round(W / H), depth: round(D / H),
    error: round(Math.hypot(W / H - 1.42, 2 * (D / H - .60))) }
}
const trials = []
for (const length of [0, -1.25, -2.5, -3.75]) for (const croup of [0, .6, 1.2]) {
  for (const belly of [0, .7, 1.4]) trials.push(fit({ length, croup, belly }, trials.length))
}
console.table([...trials.sort((a, b) => a.error - b.error), fit(manx, 'studio')])

// Project only X and Y, matching a side view. Positive measures lift
// from the rearward horizontal. Time here is the model clock.
console.table(motions.map(motion => {
  const frames = motion === 'Tip flick' ? flickPeriod * 60 : 150
  const angles = Array.from({ length: frames }, (_, i) => {
    const cat = catPose(i / 60, 'Walk')
    shapeTail(cat, { ...standard(), motion })
    return sideAngle(cat.tail)
  })
  if (motion === 'Tip flick') console.log('Hook, Drop, Lift, Ease', [0, 15, 60, 105].map(i => round(angles[i])))
  return { motion, min: round(Math.min(...angles)), max: round(Math.max(...angles)),
    mean: round(angles.reduce((sum, x) => sum + x, 0) / angles.length) }
}))
