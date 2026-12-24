import { blend, grow, patch, settle, shade, smooth, spaced, step, type Paper, type WriteLetter } from './brushes'
import { capitals, fitName, safeArea, spacedWidth, stand, unitOf, type Face } from './layout'
import type { TitleStyle } from './style'

const face: Face = {
  family: `'Palatino Linotype', Palatino, P052, 'URW Palladio L', 'TeX Gyre Pagella', 'Book Antiqua', Cambria, 'Noto Serif', 'Liberation Serif', Georgia, serif`,
  weight: 400,
}
const spacing = 0.13, tourSpacing = 0.36
const gold = [[0, '#fffbee'], [0.42, '#f6e4b4'], [0.74, '#d9b46b'], [1, '#bd8f49']] as const

/** Pale gold capitals between two hairlines, as if a land had just been found. */
export const lostKingdom: TitleStyle = {
  name: 'Lost Kingdom', note: 'Gold capitals between fine rules, for a land just found', home: 'Center', enter: 3, leave: 1.1, exit: 'fade',
  compose({ scene, tour }, { frame, place, scale }, ruler) {
    const u = unitOf(frame) * scale, area = safeArea(frame), room = area.width * 0.96
    const name = fitName(capitals(scene), text => spacedWidth(text, face, spacing, ruler),
      { width: room, height: area.height * 0.62, size: 9.4 * u, leading: 1.16, lines: 4 })
    const under = tour ? fitName(capitals(tour), text => spacedWidth(text, face, tourSpacing, ruler),
      { width: room, height: area.height * 0.14, size: 3 * u, leading: 1.4, lines: 2 }) : undefined
    const { size } = name, gap = 0.36 * size
    const tall = name.rows.length * 1.16 * size, below = under ? under.rows.length * 1.4 * under.size + gap * 0.9 : 0
    const width = Math.max(name.wide, under?.wide ?? 0, Math.min(room, 46 * u))
    const box = stand(area, place, width, tall + 2 * gap + below)
    const cx = box.x + box.width / 2, top = box.y + gap, rule = top + tall + gap * 0.55
    const reach = Math.min(room, name.wide * 1.08 + 4 * u) / 2

    const ruleAt = (paper: Paper, y: number, open: number) => {
      const wide = reach * open, thick = Math.max(0.6, 0.13 * u), gem = 0.75 * u
      paper.fillStyle = '#e8cf95'
      for (const side of [-1, 1]) {
        paper.beginPath()
        paper.moveTo(cx + side * gem * 2.1, y - thick)
        paper.lineTo(cx + side * Math.max(gem * 2.1, wide), y)
        paper.lineTo(cx + side * gem * 2.1, y + thick)
        paper.fill()
      }
      paper.beginPath()
      paper.moveTo(cx, y - gem)
      paper.lineTo(cx + gem, y)
      paper.lineTo(cx, y + gem)
      paper.lineTo(cx - gem, y)
      paper.closePath()
      paper.fill()
      for (const side of [-1, 1]) {
        paper.beginPath()
        paper.arc(cx + side * gem * 1.65, y, gem * 0.22, 0, 7)
        paper.fill()
      }
    }
    const nameLine = (at: number) => top + (at + 0.86) * 1.16 * size
    const letters = (paper: Paper, write: WriteLetter) => name.rows.forEach(({ text, width }, i) => {
      spaced(paper, text, cx - width / 2, nameLine(i), face, size, spacing, write)
    })
    const tourLines = (paper: Paper, write: WriteLetter) => under?.rows.forEach(({ text, width }, i) => {
      spaced(paper, text, cx - width / 2, rule + gap * 0.9 + (i + 0.95) * 1.4 * under.size, face, under.size, tourSpacing, write)
    })

    const halo = patch(grow(box, 4 * u), paper => {
      paper.shadowColor = 'rgb(20 10 0 / .9)'
      paper.shadowBlur = 0.9 * u
      paper.lineJoin = 'round'
      paper.lineWidth = 0.42 * u
      paper.strokeStyle = 'rgb(28 15 3 / .72)'
      letters(paper, (letter, x, y) => paper.strokeText(letter, x, y))
    })
    const bloom = patch(grow(box, 12 * u), paper => {
      paper.shadowColor = '#ffc861'
      paper.shadowBlur = 3.4 * u
      paper.fillStyle = '#ffdf9a'
      letters(paper, (letter, x, y) => paper.fillText(letter, x, y))
    })
    return {
      box, lines: name.rows.map(({ text }) => text), size,
      paint(paper, now) {
        const dark = smooth(step(now, 0, 1))
        shade(paper, grow(box, Math.max(box.width * 0.34, 16 * u), Math.max(box.height * 0.75, 9 * u)), '9 6 3', 0.78 * dark)
        paper.save()
        // The whole card drifts a little closer while it lights up.
        const near = blend(0.965, 1, settle(step(now, 0, 3)))
        paper.translate(cx, top + tall / 2)
        paper.scale(near, near)
        paper.translate(-cx, -(top + tall / 2))
        const lit = smooth(step(now, 0.35, 1.5))
        paper.globalAlpha = lit
        halo(paper)
        paper.globalAlpha = lit * blend(0.95, 0.2, smooth(step(now, 1.2, 1.8)))
        bloom(paper)
        letters(paper, (letter, x, y) => {
          // Lit from the middle outwards.
          paper.globalAlpha = smooth(step(now, 0.35 + 0.8 * Math.abs(x + size * 0.3 - cx) / (box.width / 2), 0.9))
          const fill = paper.createLinearGradient(0, y - 0.74 * size, 0, y + 0.02 * size)
          for (const [at, color] of gold) fill.addColorStop(at, color)
          paper.fillStyle = fill
          paper.fillText(letter, x, y)
        })
        paper.globalAlpha = smooth(step(now, 1.5, 1))
        paper.fillStyle = '#eddcb2'
        paper.shadowColor = 'rgb(20 10 0 / .95)'
        paper.shadowBlur = 0.7 * u
        // Twice, for a shadow that holds small letters over white water.
        for (let i = 0; i < 2; i++) tourLines(paper, (letter, x, y) => paper.fillText(letter, x, y))
        paper.shadowBlur = 0
        paper.shadowColor = 'transparent'
        const open = settle(step(now, 0.2, 1.7))
        paper.globalAlpha = smooth(step(now, 0.2, 0.5))
        ruleAt(paper, box.y + gap * 0.3, open)
        ruleAt(paper, rule, open)
        paper.restore()
      },
    }
  },
}
