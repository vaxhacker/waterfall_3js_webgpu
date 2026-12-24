import { grow, settle, shade, smooth, spaced, step, type Paper } from './brushes'
import { capitals, fitName, safeArea, spacedWidth, stand, unitOf, type Face } from './layout'
import type { TitleStyle } from './style'

const face: Face = {
  family: `'Segoe UI Light', 'Segoe UI', 'Helvetica Neue', 'Avenir Next', Inter, Roboto, 'Open Sans', Cantarell, 'Noto Sans', 'Nimbus Sans', 'Liberation Sans', sans-serif`,
  weight: 300,
}
const spacing = 0.52, tourSpacing = 0.62

/** Thin white capitals far apart, between the black bars of a wide screen. */
export const wideRelease: TitleStyle = {
  name: 'Wide Release', note: 'Thin white capitals between the black bars of a wide screen', home: 'Center', enter: 3.4, leave: 1.2, exit: 'fade',
  compose({ scene, tour }, { frame, place, scale }, ruler) {
    const { width, height } = frame, u = unitOf(frame) * scale
    // Down to 2.39 to 1. A tall window keeps most of its picture.
    const bar = Math.max(0.05 * height, Math.min(0.128 * height, (height - width / 2.39) / 2))
    const area = safeArea({ ...frame, top: Math.max(frame.top ?? 0, bar), bottom: Math.max(frame.bottom ?? 0, bar) })
    const name = fitName(capitals(scene), text => spacedWidth(text, face, spacing, ruler),
      { width: area.width * 0.84, height: area.height * 0.6, size: 7.2 * u, leading: 1.62, lines: 4 })
    const under = tour ? fitName(capitals(tour), text => spacedWidth(text, face, tourSpacing, ruler),
      { width: area.width, height: area.height * 0.14, size: 2.5 * u, leading: 1.7, lines: 2 }) : undefined
    const { size } = name, tall = (name.rows.length - 1) * 1.62 * size + 0.74 * size, gap = Math.max(0.62 * size, 2.4 * u)
    const below = gap + (under ? gap * 0.8 + under.rows.length * 1.7 * under.size : 0)
    const box = stand(area, place, Math.max(name.wide, under?.wide ?? 0, Math.min(area.width, 34 * u)), tall + below)
    const cx = box.x + box.width / 2, line = box.y + tall + gap
    // Lights come on in no order that anyone could guess, and always the same one.
    const turn = (index: number) => (index * 0.618034 + 0.31) % 1

    const streak = (paper: Paper, y: number, at: number, reach: number, strength: number) => {
      // A round light pressed flat has soft edges on every side.
      for (const [long, thick, alpha] of [[0.8, 3.4 * u, 0.34], [0.9, 0.9 * u, 0.5], [1, 0.16 * u, 1]] as const) {
        paper.save()
        paper.translate(at, y)
        paper.scale(reach * long, thick)
        const light = paper.createRadialGradient(0, 0, 0, 0, 0, 1)
        for (const [stop, color] of [[0, '225 242 255 / 1'], [0.25, '120 180 255 / .62'], [0.5, '70 145 255 / .28'], [0.75, '60 130 255 / .08'], [1, '60 130 255 / 0']] as const)
          light.addColorStop(stop, `rgb(${color})`)
        paper.globalAlpha = alpha * strength
        paper.fillStyle = light
        paper.fillRect(-1, -1, 2, 2)
        paper.restore()
      }
    }
    return {
      box, lines: name.rows.map(({ text }) => text), size,
      paint(paper, now) {
        const close = settle(step(now, 0, 1.1)) * bar
        paper.fillStyle = '#000'
        paper.fillRect(0, 0, width, close)
        paper.fillRect(0, height - close, width, close)
        shade(paper, grow(box, Math.max(width * 0.22, box.width * 0.2), Math.max(box.height * 1.1, 17 * u)), '2 6 12', 0.8 * smooth(step(now, 0.2, 1.2)))
        // A lamp sweeps past and leaves a fine line under the name.
        const pass = smooth(step(now, 0.35, 1.7)), glare = Math.sin(Math.PI * step(now, 0.35, 1.9))
        if (glare > 0) streak(paper, line, width * (pass * 1.3 - 0.15), width * 0.75, 0.9 * glare)
        const open = settle(step(now, 1.1, 1.6))
        if (open > 0) streak(paper, line, cx, Math.max(12 * u, name.wide * 0.42) * open, 0.75 * open)
        paper.fillStyle = '#fff'
        paper.shadowColor = 'rgb(0 10 25 / .85)'
        paper.shadowBlur = 0.9 * u
        // The letters move apart a little for as long as they light up.
        const wide = 1 - 0.05 * (1 - settle(step(now, 0.5, 2.9)))
        name.rows.forEach(({ text, width }, i) => {
          spaced(paper, text, cx - width / 2, box.y + (0.74 + i * 1.62) * size, face, size, spacing, (letter, x, y, index) => {
            paper.globalAlpha = smooth(step(now, 0.7 + 1.1 * turn(index + i * 7), 0.9))
            paper.fillText(letter, cx + (x - cx) * wide, y)
          })
        })
        if (under) {
          paper.globalAlpha = 0.86 * smooth(step(now, 2.2, 1.1))
          under.rows.forEach(({ text, width }, i) => {
            const y = line + gap * 0.8 + (i + 0.62) * 1.7 * under.size
            spaced(paper, text, cx - width / 2, y, face, under.size, tourSpacing, (letter, x, y) => paper.fillText(letter, x, y))
          })
        }
      },
    }
  },
}
