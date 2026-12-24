import { blend, settle, smooth, step, type Paper } from './brushes'
import { capitals, fitName, safeArea, stand, unitOf, type Box, type Face } from './layout'
import type { TitleStyle } from './style'
import { fontOf } from './type'

const family = `'Franklin Gothic Medium', 'Helvetica Neue', Helvetica, Arial, 'Nimbus Sans', 'Liberation Sans', 'Noto Sans', sans-serif`
const face: Face = { family, weight: 700 }, small: Face = { family, weight: 700 }

const down = (paper: Paper, { y, height }: Box, colors: readonly [number, string][]) => {
  const light = paper.createLinearGradient(0, y, 0, y + height)
  for (const [at, color] of colors) light.addColorStop(at, color)
  return light
}

/** The lower third of an evening news programme: a white bar on a blue one. */
export const eveningBulletin: TitleStyle = {
  name: 'Evening Bulletin', note: 'The white bar and red tab of the evening news', home: 'Bottom left', enter: 1.25, leave: 0.5, exit: 'back',
  compose({ scene, tour }, { frame, place, scale }, ruler) {
    const u = unitOf(frame) * scale, area = safeArea(frame)
    const pad = 2.2 * u, badge = 8.4 * u, foot = 1.5 * u
    const name = fitName(scene, text => ruler(text, face), { width: area.width - badge - 2 * pad, height: area.height * 0.4, size: 6.2 * u, leading: 1.14, lines: 3 })
    const under = tour ? fitName(capitals(tour), text => ruler(text, small) + 0.05 * [...text].length,
      { width: area.width - badge - 2 * pad, height: 5 * u, size: 2.7 * u, leading: 1.2, lines: 1 }) : undefined
    const { size } = name, bar = name.rows.length * 1.14 * size + 2 * (0.46 * size), tab = under ? 4.7 * u : 0
    const wide = Math.min(area.width, Math.max(name.wide + badge + 2.6 * pad, (under?.wide ?? 0) + badge + 3 * pad, 58 * u))
    const box = stand(area, place, wide, tab + bar + foot)
    const main: Box = { x: box.x, y: box.y + tab, width: wide, height: bar }
    const strip: Box = { x: box.x, y: main.y + bar, width: wide, height: foot }
    const label: Box = { x: box.x + badge, y: box.y, width: (under?.wide ?? 0) + 2 * pad, height: tab }
    const inside = (paper: Paper, { x, y, width, height }: Box, draw: () => void) => {
      paper.save()
      paper.beginPath()
      paper.rect(x, y, width, height)
      paper.clip()
      draw()
      paper.restore()
    }
    return {
      box, lines: name.rows.map(({ text }) => text), size,
      paint(paper, now) {
        const run = settle(step(now, 0, 0.5)), rise = settle(step(now, 0.28, 0.42)), written = settle(step(now, 0.5, 0.5)), flap = settle(step(now, 0.7, 0.4))
        const shadow = (x: number, y: number, width: number, height: number) => {
          paper.save()
          paper.shadowColor = 'rgb(0 6 20 / .6)'
          paper.shadowBlur = 2.4 * u
          paper.shadowOffsetY = 0.6 * u
          paper.fillStyle = '#08204d'
          paper.fillRect(x, y, width, height)
          paper.restore()
        }
        const top = main.y + bar * (1 - rise)
        if (run) shadow(box.x, top, wide * run, bar * rise + foot)
        // The red tab stands up from behind the bar.
        if (under && flap) inside(paper, { ...label, x: label.x - u, width: label.width + 2 * u }, () => {
          const y = label.y + tab * (1 - flap)
          paper.fillStyle = down(paper, { ...label, y }, [[0, '#ee2b3a'], [0.48, '#d3122a'], [0.5, '#c00a22'], [1, '#a4061b']])
          paper.fillRect(label.x, y, label.width, tab)
          paper.fillStyle = '#fff'
          paper.font = fontOf(small, under.size)
          let x = label.x + pad
          for (const letter of under.rows.map(({ text }) => text).join(' ')) {
            paper.fillText(letter, x, y + tab / 2 + under.size * 0.36)
            x += paper.measureText(letter).width + 0.05 * under.size
          }
        })
        if (rise) {
          paper.fillStyle = down(paper, main, [[0, '#ffffff'], [0.5, '#f2f5f9'], [0.52, '#e6ebf2'], [1, '#d5dde8']])
          paper.fillRect(main.x, top, wide, bar * rise)
          // The station's mark is water: three waves on blue.
          paper.fillStyle = down(paper, main, [[0, '#1e5fc4'], [0.5, '#0f469f'], [0.52, '#0a3a8a'], [1, '#062a68']])
          paper.fillRect(main.x, top, badge, bar * rise)
          inside(paper, { x: main.x, y: top, width: badge, height: bar * rise }, () => {
            paper.strokeStyle = '#fff'
            paper.lineWidth = 0.8 * u
            paper.lineCap = 'round'
            for (const row of [-1, 0, 1]) {
              const y = main.y + bar / 2 + row * 2.05 * u, x = main.x + badge * 0.2, half = badge * 0.3
              paper.beginPath()
              paper.moveTo(x, y)
              paper.bezierCurveTo(x + half * 0.5, y - 1.7 * u, x + half * 0.5, y - 1.7 * u, x + half, y)
              paper.bezierCurveTo(x + half * 1.5, y + 1.7 * u, x + half * 1.5, y + 1.7 * u, x + 2 * half, y)
              paper.stroke()
            }
          })
          inside(paper, { ...main, x: main.x + badge, width: wide - badge, y: top, height: bar * rise }, () => {
            paper.fillStyle = '#0a1c40'
            paper.font = fontOf(face, size)
            name.rows.forEach(({ text }, i) => {
              paper.fillText(text, main.x + badge + pad, main.y + 0.46 * size + (i + 0.83) * 1.14 * size + (1 - written) * bar)
            })
          })
        }
        const long = wide * run
        const blue = paper.createLinearGradient(box.x, 0, box.x + wide, 0)
        blue.addColorStop(0, '#0b3a8c')
        blue.addColorStop(0.6, '#1660c9')
        blue.addColorStop(1, '#5fb2ff')
        paper.fillStyle = blue
        paper.fillRect(strip.x, strip.y, long, foot)
        paper.fillStyle = '#e2182f'
        paper.fillRect(strip.x, strip.y, Math.min(badge, long), foot)
        // One glint runs along the bar as it settles.
        const glint = step(now, 0.6, 0.65)
        if (glint > 0 && glint < 1) inside(paper, { ...main, height: bar + foot }, () => {
          const at = blend(main.x - bar, main.x + wide + bar, smooth(glint)), light = paper.createLinearGradient(at - bar * 0.6, 0, at + bar * 0.6, 0)
          light.addColorStop(0, 'rgb(255 255 255 / 0)')
          light.addColorStop(0.5, 'rgb(255 255 255 / .55)')
          light.addColorStop(1, 'rgb(255 255 255 / 0)')
          paper.fillStyle = light
          paper.fillRect(at - bar * 0.6, main.y, bar * 1.2, bar + foot)
        })
      },
    }
  },
}
