import { miniature, type Miniature } from '@waterfallsim/studio/encyclopedia/models/miniature'
import { bevel, dot, fade, line, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { deep, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { wood } from '@waterfallsim/studio/ui/encascada/pictures/retreat'

export const example = miniature(25, 5)
export const size = { width: 680, height: 358, margin: 34 }
const half = size.width / 2
const lip = 66
const top = 78
const pool = 298
const drop = pool - top

export function labels({ river, model, n }: Miniature) {
  const inlet = size.margin + top - drop * river.depth / river.height / 2
  const waterline = size.margin + pool
  const landing = half + lip + drop * model.landing / model.height
  return [
    { id: 'river', name: 'Full size', at: [lip, inlet], tag: [126, 16] },
    { id: 'model', name: `Model 1:${n}`, at: [half + lip, inlet], tag: [466, 16] },
    { id: 'shelf', name: 'Rock shelf', at: [lip + drop * river.shelf / river.height, waterline + 2], tag: [148, 410] },
    { id: 'landing', name: 'Landing point', at: [landing, waterline], tag: [540, 410] },
  ] as const
}

/** Both side views fill their half of the plate. A meter on the left and
 * five centimeters on the right are the large divisions of the two grids. */
export function paintMiniature(c: Ink, view: Miniature, seconds: number) {
  for (const section of [view.river, view.model]) {
    const small = section === view.model
    const scale = drop / section.height
    const shelf = lip + section.shelf * scale
    const travel = section.landing * scale
    const end = lip + travel
    const depth = section.depth * scale
    c.save()
    c.translate(small ? half : 0, 0)
    c.beginPath()
    c.rect(0, 0, half, size.height)
    c.clip()
    if (small) {
      c.fillStyle = fade(c, [0, 0], [half, pool], [[0, '#104657'], [1, '#092536']])
      c.fillRect(0, 0, half, pool)
      const pitch = scale * 0.05
      c.fillStyle = '#b5f1ea38'
      for (let x = lip; x < half; x += pitch) c.fillRect(x, 0, 1, pool)
      for (let y = pool; y > 0; y -= pitch) c.fillRect(0, y, half, 1)
    } else {
      c.fillStyle = fade(c, [0, 0], [0, pool], [[0, '#4282a2'], [0.47, '#dce6cc'], [1, '#0d4350']])
      c.fillRect(0, 0, half, pool)
      wood(c, 0, half, 194, 86, 20, 18, '#94b8bf99')
      wood(c, 0, half, pool, 158, 4, 2, '#1c465566')
    }

    // The shelf ends at pool level. A thin brass edge marks the clearance test.
    c.fillStyle = deep(c, pool, size.height)
    c.fillRect(0, pool, half, size.height - pool)
    const wall = shape([[0, top], [lip, top], [lip, pool], [shelf, pool], [shelf, size.height], [0, size.height]])
    if (small) {
      c.fillStyle = fade(c, [0, 0], [lip, 0], [[0, '#837455'], [0.86, '#dac8a0'], [1, '#ad8559']])
      c.fill(wall)
    } else {
      texture(c, wall, rock('shale'), 0.6, lip, top)
      bevel(c, wall, '#d6cda6', '#112530', 3)
      for (let y = top; y <= pool; y += scale) {
        c.fillStyle = '#fff2ca'
        c.fillRect(lip - 12, y, 12, 2)
      }
    }
    c.fillStyle = '#f1bb58'
    c.fillRect(lip, pool, shelf - lip, 5)
    c.fillRect(shelf - 4, pool, 4, 18)
    stream(c, [[0, top - depth], [lip, top - depth], [lip, top], [0, top]], seconds, -section.speed * scale)

    // A horizontal launch traces a parabola. Its inner edge is the path
    // used in the calculation. The bright flecks travel in real seconds.
    const arc = (t: number, layer: number): Point => [lip + t * travel, top + t * t * drop - layer * depth]
    // Water at the top of the channel has one extra depth to fall.
    const flight = (layer: number) => Math.sqrt(1 + layer * depth / drop)
    const edge = (layer: number) => Array.from({ length: 49 }, (_, i) => arc(i / 48 * flight(layer), layer))
    const jet = shape([...edge(0), ...edge(1).reverse()])
    c.fillStyle = fade(c, [lip, top], [end, pool], [[0, '#378eaf'], [0.55, '#91d9e6'], [1, '#f3ffff']])
    c.fill(jet)
    c.lineWidth = 2
    c.strokeStyle = '#ecffff'
    c.stroke(line(edge(1)))
    for (let i = 0; i < 48; i++) {
      const layer = 0.5 + 0.46 * Math.sin(i * 23)
      const t = (seconds / section.time + i * 0.618) % flight(layer)
      c.strokeStyle = i % 3 ? '#ffffffbc' : '#08667977'
      c.stroke(line([arc(Math.max(0, t - 0.04), layer), arc(t, layer)]))
    }
    mist(c, { x: end, y: pool, spread: 32, rise: 35, size: 26, time: seconds, amount: 0.75 })
    c.fillStyle = '#123a4b'
    dot(c, end, pool, 7)
    c.fillStyle = '#fff4ba'
    dot(c, end, pool, 4)

    c.fillStyle = '#0b2635c9'
    c.fillRect(half - 137, 12, 122, 36)
    c.textAlign = 'center'
    c.fillStyle = '#fff7dc'
    c.font = 'bold 21px Georgia, serif'
    c.fillText(small ? `${+(100 * section.height).toFixed(1)} cm` : `${section.height} m`, half - 76, 37)
    c.restore()
  }
  c.fillStyle = '#fff7dc'
  c.fillRect(half - 2, 0, 4, size.height)
}
