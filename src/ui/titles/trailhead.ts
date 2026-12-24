import { dice } from '../lettering/pen'
import { follow, grow, patch, spring, step, type Paper } from './brushes'
import { drawn, even, standIn, type DrawnLine } from './drawn'
import { capitals, fitName, safeArea, stand, unitOf, type Box } from './layout'
import type { TitleStyle } from './style'
import { fontOf } from './type'

/** A plank with the name cut into it by a router and filled with cream paint. */
export const trailhead: TitleStyle = {
  name: 'Trailhead', note: 'A wooden sign with the name cut into it', home: 'Bottom right', enter: 1.15, leave: 0.5, exit: 'back',
  compose({ scene, tour }, { frame, place, scale }, ruler) {
    const u = unitOf(frame) * scale, area = safeArea(frame), leading = 1.46
    const wood = (text: string) => drawn(text, even, ruler)
    const name = fitName(capitals(scene), text => wood(text).width + 1.5, { width: Math.min(area.width, 116 * u), height: area.height * 0.55, size: 6.4 * u, leading, lines: 4 })
    const under = tour ? fitName(capitals(tour), text => wood(text).width + 3.6, { width: area.width * 0.92, height: area.height * 0.16, size: 2.9 * u, leading: 1.5, lines: 2 }) : undefined
    const { size } = name, wide = Math.max(name.wide, 30 * u), tall = (name.rows.length - 1) * leading * size + 2.15 * size
    const second = under ? { width: Math.max(under.wide, wide * 0.62), height: (under.rows.length - 1) * 1.5 * under.size + 2.3 * under.size } : undefined
    const between = 0.55 * u, height = tall + (second ? between + second.height : 0)
    const spot = place, foot = place.startsWith('Bottom') ? 4.5 * u : 0
    const box = stand({ ...area, height: area.height - foot }, spot, Math.max(wide, second?.width ?? 0), height)
    const main: Box = { x: box.x + (box.width - wide) / 2, y: box.y, width: wide, height: tall }
    const lower: Box | undefined = second && { x: box.x + (box.width - second.width) / 2, y: box.y + tall + between, ...second }

    const outline = (paper: Paper, { x, y, width, height }: Box, seed: string) => {
      // Sawn by hand: no edge is quite straight and the corners are worn.
      const random = dice(seed), wear = 0.28 * u, round = 0.9 * u, steps = Math.max(4, Math.round(width / (7 * u)))
      const near = () => (random() - 0.5) * wear
      paper.beginPath()
      paper.moveTo(x + round, y)
      for (let i = 1; i < steps; i++) paper.lineTo(x + width * i / steps, y + near())
      paper.quadraticCurveTo(x + width, y, x + width + near(), y + round)
      paper.lineTo(x + width + near(), y + height - round)
      paper.quadraticCurveTo(x + width, y + height, x + width - round, y + height)
      for (let i = steps - 1; i > 0; i--) paper.lineTo(x + width * i / steps, y + height + near())
      paper.quadraticCurveTo(x, y + height, x + near(), y + height - round)
      paper.lineTo(x + near(), y + round)
      paper.quadraticCurveTo(x, y, x + round, y)
      paper.closePath()
    }
    const plank = (paper: Paper, plate: Box, seed: string, lines: readonly DrawnLine[], em: number, gap: number) => {
      const { x, y, width, height } = plate, random = dice(seed)
      paper.save()
      paper.shadowColor = 'rgb(8 4 0 / .75)'
      paper.shadowBlur = 2.6 * u
      paper.shadowOffsetY = 0.9 * u
      paper.fillStyle = '#4a2a14'
      outline(paper, plate, seed)
      paper.fill()
      paper.restore()
      paper.save()
      outline(paper, plate, seed)
      paper.clip()
      const light = paper.createLinearGradient(0, y, 0, y + height)
      for (const [at, color] of [[0, '#99632f'], [0.16, '#835023'], [0.8, '#6e411b'], [1, '#4f2c11']] as const) light.addColorStop(at, color)
      paper.fillStyle = light
      paper.fillRect(x - u, y - u, width + 2 * u, height + 2 * u)
      // Grain runs along the plank and bends around two knots.
      const knots = [0, 1].map(i => ({ x: x + width * (0.08 + 0.42 * i + random() * 0.4), y: y + height * (0.2 + random() * 0.6), r: (0.8 + random()) * u }))
      const rows = Math.ceil(height / (0.42 * u))
      for (let i = 0; i < rows; i++) {
        const base = y + (i + random()) * height / rows, wave = random() * 7, dark = random()
        paper.strokeStyle = dark > 0.35 ? `rgb(42 20 6 / ${0.1 + dark * 0.3})` : `rgb(212 154 92 / ${0.12 + dark * 0.4})`
        paper.lineWidth = (0.05 + random() * 0.16) * u
        paper.beginPath()
        for (let k = 0; k <= 60; k++) {
          const px = x + width * k / 60
          let py = base + Math.sin(k * 0.12 + wave) * 0.35 * u
          for (const knot of knots) {
            const dx = (px - knot.x) / (3.4 * u), dy = base - knot.y
            py += Math.exp(-dx * dx) * Math.sign(dy || 1) * knot.r * Math.exp(-Math.abs(dy) / (2.6 * u))
          }
          if (k) paper.lineTo(px, py)
          else paper.moveTo(px, py)
        }
        paper.stroke()
      }
      for (const knot of knots) for (const [r, color] of [[0.9, '#4c2a10'], [0.6, '#6a3f1c'], [0.32, '#2e1706']] as const) {
        paper.fillStyle = color
        paper.beginPath()
        paper.ellipse(knot.x, knot.y, knot.r * r * 1.4, knot.r * r * 0.72, 0, 0, 7)
        paper.fill()
      }
      // Light on the upper edge, shade on the lower.
      paper.lineWidth = 0.42 * u
      paper.strokeStyle = 'rgb(255 214 150 / .5)'
      paper.beginPath()
      paper.moveTo(x, y + 0.25 * u)
      paper.lineTo(x + width, y + 0.25 * u)
      paper.stroke()
      paper.strokeStyle = 'rgb(20 8 0 / .55)'
      paper.beginPath()
      paper.moveTo(x, y + height - 0.2 * u)
      paper.lineTo(x + width, y + height - 0.2 * u)
      paper.stroke()
      paper.restore()

      const block = (lines.length - 1) * gap * em + em, top = y + (height - block) / 2
      const cut = (width: number, color: string, dx: number, dy: number) => lines.forEach((line, i) => {
        const left = x + (plate.width - line.width * em) / 2 + dx * em, up = top + i * gap * em + dy * em
        paper.strokeStyle = paper.fillStyle = color
        paper.lineCap = paper.lineJoin = 'round'
        paper.lineWidth = width * em
        if (!line.lines) {
          paper.font = fontOf(standIn, em * 1.38)
          paper.fillText(line.text, left, up + em)
          return
        }
        paper.save()
        paper.translate(left, up)
        paper.scale(em / 100, em / 100)
        paper.lineWidth = width * 100
        for (const stroke of line.lines.strokes) {
          paper.beginPath()
          follow(paper, stroke)
          paper.stroke()
        }
        paper.restore()
      })
      cut(0.215, '#c48a4e', 0.012, 0.022)
      cut(0.2, '#1f0e04', 0, 0)
      cut(0.142, '#d8c48e', 0.004, 0.016)
      cut(0.124, '#fbf0cb', 0.008, 0.026)
    }
    const bolt = (paper: Paper, x: number, y: number) => {
      for (const [r, color, dy] of [[0.95, 'rgb(20 8 0 / .6)', 0.16], [0.78, '#6f7274', 0], [0.6, '#a7abad', -0.08], [0.24, '#55585a', 0]] as const) {
        paper.fillStyle = color
        paper.beginPath()
        paper.arc(x, y + dy * u, r * u * 0.72, 0, 7)
        paper.fill()
      }
    }
    const shorter = lower ?? main, inset = lower && under ? 0.95 * under.size : 0.16 * main.width
    const posts = [shorter.x + inset, shorter.x + shorter.width - inset]
    // It stands on posts, or hangs on chains from the top of the picture. Both
    // go on outside it, for the moment when the sign springs too far.
    const hung = place.startsWith('Top')
    const deep = frame.height + 14 * u, all = grow(box, 5 * u), over = -14 * u
    const chain = (paper: Paper, x: number, to: number) => {
      const link = 1.5 * u
      for (let i = 0, y = to; y > over; i++, y -= link * 0.78) {
        paper.beginPath()
        paper.ellipse(x, y - link / 2, i % 2 ? link * 0.12 : link * 0.36, link / 2, 0, 0, 7)
        for (const [width, color] of [[0.62, '#191b1c'], [0.36, '#8d9295']] as const) {
          paper.lineWidth = width * u
          paper.strokeStyle = color
          paper.stroke()
        }
      }
    }
    const sign = patch(hung ? { ...all, y: over, height: all.y + all.height - over } : { ...all, height: deep - all.y }, paper => {
      for (const x of posts) {
        if (hung) {
          chain(paper, x, main.y + 1.4 * u)
          if (lower) {
            paper.save()
            paper.beginPath()
            paper.rect(0, main.y + main.height - u, frame.width, between + 3 * u)
            paper.clip()
            chain(paper, x, lower.y + 1.2 * u)
            paper.restore()
          }
          continue
        }
        const w = 2.7 * u, y = main.y - 2 * u
        const light = paper.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
        for (const [at, color] of [[0, '#2f1a0b'], [0.3, '#6b4522'], [0.6, '#51311a'], [1, '#231207']] as const) light.addColorStop(at, color)
        paper.save()
        paper.shadowColor = 'rgb(8 4 0 / .6)'
        paper.shadowBlur = 1.8 * u
        paper.fillStyle = light
        paper.beginPath()
        paper.moveTo(x - w / 2, y + 0.7 * u)
        paper.lineTo(x, y)
        paper.lineTo(x + w / 2, y + 0.7 * u)
        paper.lineTo(x + w / 2, deep)
        paper.lineTo(x - w / 2, deep)
        paper.fill()
        paper.restore()
      }
      plank(paper, main, scene, name.rows.map(({ text }) => wood(text)), size, leading)
      if (lower && under) plank(paper, lower, `${tour}/2`, under.rows.map(({ text }) => wood(text)), under.size, 1.5)
      for (const x of posts) {
        // Only where the letters leave room.
        if (size > 3.6 * u) {
          bolt(paper, x, main.y + 1.35 * u)
          bolt(paper, x, main.y + main.height - 1.35 * u)
        }
        if (lower) bolt(paper, x, lower.y + lower.height / 2)
      }
    })
    return {
      box, lines: name.rows.map(({ text }) => text), size,
      paint(paper, now) {
        const up = step(now, 0, 0.8)
        if (!up) return
        const rock = Math.sin(now * 13) * Math.exp(-now * 4.2) * 0.02
        paper.save()
        // It is pushed into the picture and rocks where it is fixed.
        const foot = hung ? 0 : frame.height, away = hung ? -(box.y + box.height + 6 * u) : frame.height - box.y + 6 * u
        paper.translate(box.x + box.width / 2, foot)
        paper.rotate(now >= 1.15 ? 0 : rock)
        paper.translate(-(box.x + box.width / 2), -foot + (1 - spring(up)) * away)
        sign(paper)
        paper.restore()
      },
    }
  },
}
