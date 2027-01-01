// Optional authoring step, run with Node 22+ and ImageMagick from the repo root.
// No source photos, browser, GPU or network required. Each frame is rasterized
// from the mesh before the app composites the ranch and any measurement guides.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build, project } from './model.mjs'
import { render } from './finish.mjs'
import { poses, stride } from './poses.mjs'

const guides = new URL('../../packages/waterfall-core/src/ui/ranch/guides.json', import.meta.url)
const studies = JSON.parse(readFileSync(guides, 'utf8'))
const legs = [
  ['Near carpus', 'Near front fetlock', 'Near front sole'],
  ['Far carpus', 'Far front fetlock', 'Far front sole'],
  ['Near hock', 'Near hind fetlock', 'Near hind sole'],
  ['Near hip', 'Withers', 'Eye'],
  ['Withers', 'Eye', 'Lip'],
]

// Reproject the moving joints when changing the gait. The other guides
// are authored on the silhouettes of their individual stills.
function projectLegs(model, index) {
  const { crop, yaw, pitch } = model.config
  for (const [i, names] of legs.entries()) {
    studies[index][i].points = names.map(name => {
      const p = project(model.joints[name], yaw, pitch)
      return [0, 1].map(axis => Number(((p[axis] - crop[axis]) * 1000 / crop[2]).toFixed(2)))
    })
  }
}

// Print a soft contact shadow behind each hoof in straight alpha.
function contacts(model, { rgba, pr }, w, h) {
  if (model.config.water) return
  const scale = w / model.config.crop[2]
  for (const [x, lift, z] of model.feet) {
    const [cx, cy] = pr([x, 0, z])
    const radius = 57 * scale
    const opacity = .68 * Math.max(0, 1 - lift * 6)
    for (let j = Math.max(0, Math.floor(cy - radius)); j < Math.min(h, cy + radius); j++) {
      for (let i = Math.max(0, Math.floor(cx - radius)); i < Math.min(w, cx + radius); i++) {
        const r2 = ((i - cx) ** 2 + 28 * (j - cy) ** 2) / radius ** 2
        if (r2 >= 1) continue
        const k = 4 * (j * w + i)
        const a = rgba[k + 3] / 255
        const combined = a + opacity * (1 - a) * (1 - r2) ** 3
        if (combined <= a) continue
        for (let c = 0; c < 3; c++) rgba[k + c] = 27 + (rgba[k + c] - 27) * a / combined
        rgba[k + 3] = combined * 255
      }
    }
  }
}

function sheet(name, frames, columns, width) {
  const height = width * 2 / 3
  const w = columns * width, h = Math.ceil(frames.length / columns) * height
  const pixels = Buffer.alloc(w * h * 4)
  for (const [index, pose] of frames.entries()) {
    const model = build(pose)
    if (name === 'herd' && pose.pts) projectLegs(model, index)
    const image = render(model, width, height)
    contacts(model, image, width, height)
    const { rgba } = image
    const x = index % columns * width, y = Math.floor(index / columns) * height
    for (let row = 0; row < height; row++) {
      const start = row * width * 4
      pixels.set(rgba.subarray(start, start + width * 4), ((y + row) * w + x) * 4)
    }
  }
  const path = fileURLToPath(new URL(`../../packages/waterfall-core/src/ui/samples/ranch-${name}.webp`, import.meta.url))
  execFileSync('convert', [
    '-limit', 'thread', '1', '-size', `${w}x${h}`, '-depth', '8', 'rgba:-',
    '-define', 'webp:method=5', '-quality', '86', path,
  ], { input: pixels })
}

sheet('herd', poses, 3, 900)
sheet('motion', [
  ...stride.map(frame => ({ ...poses[1], ...frame })),
  ...Array.from({ length: 15 }, (_, i) => ({ ...poses[0], crop: [-55, -65.6, 1210], t: 0.65 + 2.6 * i / 14 })),
  ...Array.from({ length: 6 }, (_, i) => ({ ...poses[10], t: 1.14 + i * 0.04 })),
], 6, 480)
const groups = studies.map(group => '  [\n' + group.map(s => '    ' + JSON.stringify(s)).join(',\n') + '\n  ]')
writeFileSync(guides, '[\n' + groups.join(',\n') + '\n]\n')
