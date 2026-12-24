import { once } from '../../sim/once'
import { scriptLines } from '../lettering/script'
import { follow, grow, lengthOf, patch, shade, smooth, step, type Paper } from './brushes'
import { drawn, even, standIn, type DrawnLine } from './drawn'
import { fitName, safeArea, stand, unitOf } from './layout'
import type { TitleStyle } from './style'
import { fontOf } from './type'

const tilt = -5 * Math.PI / 180
const pink = { glow: '#ff1fa8', tube: '#ff5cc8', core: '#fff1fb' }, blue = { glow: '#00c8ff', tube: '#45e4ff', core: '#f0feff' }
/** The light around a tube: strokes from wide to narrow, close enough to show no rings. */
const halo = Array.from({ length: 20 }, (_, i) => 8 * (1.15 / 8) ** (i / 19)).map((reach, i, all) => {
  const light = (at: number | undefined) => at === undefined ? 0 : Math.min(0.94, 1.45 * at ** -0.95 * (1 - at / 8.3))
  return { reach, alpha: 1 - (1 - light(reach)) / (1 - light(all[i - 1])) }
})

/** Pink glass tube bent into handwriting, over a blue line. It writes itself, stutters and stays lit. */
export const midnightMotel: TitleStyle = {
  name: 'Midnight Motel', note: 'Neon handwriting by the side of the road', home: 'Center', enter: 2.9, leave: 0.7, exit: 'fade',
  compose({ scene, tour }, { frame, place, scale }, ruler) {
    const u = unitOf(frame) * scale, area = safeArea(frame), cos = Math.cos(tilt), sin = Math.abs(Math.sin(tilt))
    const script = (text: string) => drawn(text, scriptLines, ruler), print = (text: string) => drawn(text, even, ruler)
    const leading = 1.42
    const name = fitName(scene, text => script(text).width + 0.3, { width: area.width * 0.9, height: area.height * 0.6, size: 13 * u, leading, lines: 4 })
    const under = tour ? fitName(tour, text => print(text).width, { width: area.width * 0.7, height: 7 * u, size: 2.9 * u, leading: 1.9, lines: 2 }) : undefined
    const { size } = name, lines = name.rows.map(({ text }) => script(text)), wide = name.wide
    const tall = (lines.length - 1) * leading * size + 1.5 * size
    const swash = Math.max(wide * 0.8, 18 * u), below = 2.2 * u + (under ? 1.6 * u + under.rows.length * 1.9 * under.size : 0)
    const w = Math.max(wide, swash), h = tall + below
    const shrink = Math.min(1, area.width / (w * cos + h * sin), area.height / (w * sin + h * cos))
    const box = stand(area, place, (w * cos + h * sin) * shrink, (w * sin + h * cos) * shrink)

    // Every tube once, with its place and how much glass lies before it.
    interface Tube { path: Path2D; from: number; length: number }
    const bend = (line: DrawnLine, x: number, y: number, em: number, start: number) => {
      const tubes: Tube[] = []
      let from = start
      for (const stroke of line.lines?.strokes ?? []) {
        const path = new Path2D(), points = stroke.map(([px, py]) => [x + px * em / 100, y + py * em / 100] as [number, number])
        follow(path, points)
        const length = lengthOf(points)
        tubes.push({ path, from, length })
        from += length
      }
      return { tubes, end: from }
    }
    const sign = once(() => {
      let glass = 0
      const tubes = lines.flatMap((line, i) => {
        const { tubes, end } = bend(line, -line.width * size / 2 - 0.1 * size, i * leading * size, size, glass)
        glass = end
        return tubes
      })
      const all = new Path2D()
      for (const { path } of tubes) all.addPath(path)
      return { tubes, glass, all }
    })
    const small = once(() => {
      const all = new Path2D()
      under?.rows.forEach(({ text, width }, i) => {
        for (const { path } of bend(print(text), -width / 2, tall + 3.4 * u + (i * 1.9 + 0.25) * under.size, under.size, 0).tubes) all.addPath(path)
      })
      return all
    })
    const line = once(() => {
      const path = new Path2D(), y = tall + 0.9 * u
      path.moveTo(-swash / 2, y + 0.9 * u)
      path.bezierCurveTo(-swash * 0.2, y - 1.4 * u, swash * 0.2, y - 1.2 * u, swash / 2, y - 0.5 * u)
      return path
    })
    const thick = 0.074 * size
    const light = (paper: Paper, draw: () => void, width: number, { glow, tube, core }: typeof pink) => {
      paper.lineCap = paper.lineJoin = 'round'
      for (const { reach, alpha, color } of [...halo.map(ring => ({ ...ring, color: glow })), { reach: 1, alpha: 1, color: tube }, { reach: 0.42, alpha: 1, color: core }]) {
        paper.globalAlpha = alpha
        paper.lineWidth = width * reach
        paper.strokeStyle = color
        draw()
      }
    }
    const lay = (paper: Paper) => {
      paper.translate(box.x + box.width / 2, box.y + box.height / 2)
      paper.rotate(tilt)
      paper.scale(shrink, shrink)
      paper.translate(0, -h / 2)
    }
    const typed = (paper: Paper, texts: readonly DrawnLine[], em: number, y: (i: number) => number) => texts.forEach((text, i) => {
      if (text.lines) return
      paper.font = fontOf({ ...standIn, italic: true }, em * 1.38)
      paper.fillText(text.text, -text.width * em / 2, y(i) + em)
    })
    const whole = (paper: Paper) => {
      light(paper, () => paper.stroke(sign().all), thick, pink)
      paper.fillStyle = pink.core
      typed(paper, lines, size, i => i * leading * size)
    }
    const cold = patch(grow(box, 8 * u), paper => {
      // Unlit glass and the shadow it throws, so the letters stand on white water too.
      lay(paper)
      paper.lineCap = paper.lineJoin = 'round'
      paper.shadowColor = 'rgb(12 0 24 / .9)'
      paper.shadowBlur = 2.2 * u
      paper.strokeStyle = 'rgb(28 4 40 / .8)'
      paper.lineWidth = thick * 2.3
      paper.stroke(sign().all)
      paper.lineWidth = 0.5 * u * 2.4
      paper.stroke(line())
      if (under) paper.lineWidth = under.size * 0.12 * 3.4
      paper.stroke(small())
    })
    const lit = patch(grow(box, 8 * u), paper => {
      lay(paper)
      whole(paper)
    })
    const rest = patch(grow(box, 8 * u), paper => {
      lay(paper)
      light(paper, () => paper.stroke(line()), 0.46 * u, blue)
      if (!under) return
      light(paper, () => paper.stroke(small()), under.size * 0.115, blue)
      paper.fillStyle = blue.core
      typed(paper, under.rows.map(({ text }) => print(text)), under.size, i => tall + 3.4 * u + (i * 1.9 + 0.25) * under.size)
    })
    return {
      box, lines: name.rows.map(({ text }) => text), size: size * shrink,
      paint(paper, now) {
        const dusk = smooth(step(now, 0, 0.8))
        shade(paper, grow(box, Math.max(box.width * 0.32, 15 * u), Math.max(box.height * 0.6, 12 * u)), '16 2 30', 0.8 * dusk)
        paper.globalAlpha = dusk
        cold(paper)
        paper.globalAlpha = 1
        const written = smooth(step(now, 0.35, 1.55))
        if (written < 1) {
          const { tubes, glass } = sign(), upTo = written * glass
          paper.save()
          lay(paper)
          // Whole tubes in one go, or the light would double where two meet.
          const done = new Path2D(), last = tubes.find(({ from, length }) => from + length > upTo)
          for (const { path, from, length } of tubes) if (from + length <= upTo) done.addPath(path)
          light(paper, () => {
            paper.setLineDash([])
            paper.stroke(done)
            if (!last || last.from >= upTo) return
            paper.setLineDash([upTo - last.from, last.length + thick * 9])
            paper.stroke(last.path)
          }, thick, pink)
          paper.restore()
          return
        }
        // The gas catches at the third try.
        const flicker = now < 2.02 ? 1 : now < 2.1 ? 0.25 : now < 2.2 ? 0.9 : now < 2.27 ? 0.4 : 1
        paper.globalAlpha = flicker
        lit(paper)
        const second = now < 2.35 ? 0 : now < 2.43 ? 0.8 : now < 2.52 ? 0.2 : 1
        paper.globalAlpha = second
        if (second) rest(paper)
      },
    }
  },
}
