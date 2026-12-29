import { once } from '@waterfallsim/studio/scene/once'
import { sheet, step, type Paper } from '@waterfallsim/studio/ui/titles/brushes'
import { drawn } from '@waterfallsim/studio/ui/titles/drawn'
import { capitals, fitName, safeArea, stand, unitOf, type Box } from '@waterfallsim/studio/ui/titles/layout'
import { pixelLines, pixelText, type Bitmap, type PixelPen } from '@waterfallsim/studio/ui/titles/pixels'
import type { TitleStyle } from '@waterfallsim/studio/ui/titles/style'

const pen: PixelPen = { capital: 13, stroke: 2.1, set: 0.98, track: 32, slant: 0 }
const write = (text: string) => pixelLines(text, pen)
const row = 19, margin = 4, wide = (pen.capital - pen.stroke) / 100

/** Tape keeps colours apart badly, so red runs ahead and blue behind. */
function glow(paper: Paper, bits: Bitmap, x: number, y: number) {
  bits.paint(paper, x - 2, y, () => 'rgb(255 40 70 / .75)')
  bits.paint(paper, x + 2, y, () => 'rgb(40 120 255 / .75)')
}

/** The white letters that a camcorder writes on its tape. */
export const holidayTape: TitleStyle = {
  name: 'Holiday Tape', note: 'The white letters a camcorder writes on its tape', home: 'Bottom left', enter: 1.5, leave: 0.35, exit: 'fade',
  compose(title, { frame, place, scale }, ruler) {
    const area = safeArea(frame), u = unitOf(frame) * scale
    const dots = (text: string) => {
      const { lines, width } = drawn(text, write, ruler)
      return lines ? width * 100 * wide + pen.stroke : width * pen.capital
    }
    // Whole pixels only: the biggest dot with which everything fits.
    const most = Math.max(1, Math.round(0.46 * u))
    const set = (dot: number) => {
      const across = Math.floor(area.width / dot) - 2 * margin
      const name = fitName(capitals(title), dots, { width: across, height: 1e4, size: 1, leading: 1, lines: 5 })
      const rows = name.rows.map(({ text }) => text)
      return { rows, dot, width: Math.ceil(Math.max(...rows.map(dots), 62)) + 2 * margin, height: (rows.length + 1) * row + 5 + 2 * margin, fits: name.size === 1 }
    }
    let page = set(most)
    while (page.dot > 1 && (!page.fits || page.height * page.dot > area.height * 0.92)) page = set(page.dot - 1)
    // A very small picture has no room for whole pixels. Then the dots shrink.
    const small = Math.min(1, area.width / (page.width * page.dot), area.height / (page.height * page.dot))
    const dot = page.dot * small, { rows } = page
    const free = stand(area, place, page.width * dot, page.height * dot)
    const box: Box = small < 1 ? free : { ...free, x: Math.round(free.x), y: Math.round(free.y) }
    const right = place.endsWith('right'), middle = !right && !place.endsWith('left')

    const letters = once(() => rows.map((text, i) => {
      const bits = pixelText(drawn(text, write, ruler), pen, margin), width = Math.ceil(dots(text))
      return { bits, edge: bits.wider(1), x: right ? page.width - 2 * margin - width : middle ? Math.floor((page.width - 2 * margin - width) / 2) : 0, y: (i + 1) * row + 5, width }
    }))
    const play = once(() => {
      const bits = pixelText(drawn('PLAY', write, ruler), pen, margin), width = Math.ceil(dots('PLAY')) + 14
      return { bits, edge: bits.wider(1), x: right ? page.width - 2 * margin - width : middle ? Math.floor((page.width - 2 * margin - width) / 2) : 0, width }
    })
    // The letters up to a column of each row, small, before they are blown up.
    const tape = (typed: number) => sheet(page.width, page.height, paper => {
      const head = play()
      glow(paper, head.bits, head.x, 0)
      head.edge.paint(paper, head.x, 0, () => 'rgb(0 0 0 / .8)')
      head.bits.paint(paper, head.x, 0, () => '#f3f5ee')
      const x = head.x + margin + head.width - 9
      paper.fillStyle = 'rgb(0 0 0 / .8)'
      for (let i = -1; i < 9; i++) paper.fillRect(x + i, margin + 1 + Math.max(0, i * 0.7 - 1), 1, Math.max(1, 11 - 2 * Math.max(0, i * 0.7 - 1)))
      paper.fillStyle = '#f3f5ee'
      for (let i = 0; i < 8; i++) paper.fillRect(x + i, margin + 2 + Math.round(i * 0.62), 1, 9 - 2 * Math.round(i * 0.62))
      let left = typed
      for (const { bits, edge, x, y, width } of letters()) {
        if (left <= 0) return
        paper.save()
        paper.beginPath()
        paper.rect(x, y - 2, Math.min(left, width + 2 * margin), row + 12)
        paper.clip()
        glow(paper, bits, x, y)
        edge.paint(paper, x, y, () => 'rgb(0 0 0 / .8)')
        bits.paint(paper, x, y, () => '#f3f5ee')
        paper.restore()
        // A block runs ahead of the letters.
        if (left < width) {
          paper.fillStyle = '#f3f5ee'
          paper.fillRect(x + margin + left, y + margin, 8, pen.capital)
        }
        left -= width
      }
    })
    const total = once(() => letters().reduce((sum, { width }) => sum + width, 0) + 1)
    const all = once(() => tape(Infinity))
    return {
      box, lines: rows, size: pen.capital * dot,
      paint(paper, now) {
        const typed = step(now, 0.3, 1), picture = typed < 1 ? tape(Math.floor(typed * total() / 7) * 7) : all()
        const w = page.width * dot, h = page.height * dot
        paper.imageSmoothingEnabled = false
        // The head finds the track: strips of the picture slip sideways once.
        const slip = 1 - step(now, 0, 0.5)
        if (slip > 0) {
          const rows = Math.ceil(page.height / 3)
          for (let i = 0; i < rows; i++) {
            const off = Math.round(Math.sin(i * 1.7 + 3) * Math.sin(i * 0.63) * slip * slip * 26) * dot
            paper.drawImage(picture, 0, i * 3, page.width, 3, box.x + off, box.y + i * 3 * dot, w, 3 * dot)
          }
          const band = Math.floor((1 - slip) * page.height)
          paper.fillStyle = 'rgb(240 244 255 / .75)'
          for (let i = 0; i < 26; i++) paper.fillRect(box.x + ((i * 97) % page.width) * dot, box.y + ((band + (i * 13) % 5) % page.height) * dot, (3 + (i * 7) % 12) * dot, dot)
        } else paper.drawImage(picture, box.x, box.y, w, h)
        paper.imageSmoothingEnabled = true
      },
    }
  },
}
