import { clamp, slab, smooth, spring, step, type Paper } from '@waterfallsim/studio/ui/titles/brushes'
import { capitals, fitName, safeArea, stand, unitOf, type Box, type Face } from '@waterfallsim/studio/ui/titles/layout'
import type { TitleStyle } from '@waterfallsim/studio/ui/titles/style'
import { fontOf } from '@waterfallsim/studio/ui/titles/type'

const face: Face = {
  family: `Impact, Haettenschweiler, 'Avenir Next Condensed', 'Franklin Gothic Heavy', 'League Spartan', 'Arial Black', Inter, Roboto, 'Helvetica Neue', 'Noto Sans', 'Liberation Sans', sans-serif`,
  weight: 900,
}
const tilt = -4.5 * Math.PI / 180, sample = 'ABCDEGHILMNOPRSTUW'

/** Fat black letters on slabs of loud colour, slapped on at an angle. */
export const heavyRotation: TitleStyle = {
  name: 'Heavy Rotation', note: 'Fat letters on loud slabs, slapped on at an angle', home: 'Bottom left', enter: 0.95, leave: 0.4, exit: 'back',
  compose(title, { frame, place, scale }, ruler) {
    const u = unitOf(frame) * scale, area = safeArea(frame), cos = Math.cos(tilt), sin = Math.abs(Math.sin(tilt))
    // Whatever heavy face there is gets the proportions of a poster.
    const press = clamp(0.5 / (ruler(sample, face) / sample.length), 0.55, 1.1)
    const em = (text: string) => ruler(text, face) * press
    const pad = 0.2, leading = 1.12
    const name = fitName(capitals(title), text => em(text) + 2 * pad + 0.5,
      { width: area.width * 0.94, height: area.height * 0.58, size: 12.5 * u, leading, lines: 4 })
    const { size } = name, row = size * leading, height = size * 0.99
    const slabs = name.rows.map(({ text, width }, i) => ({ text, width, x: (i % 2) * size * 0.34, y: i * row }))
    const wide = Math.max(...slabs.map(({ x, width }) => x + width)), tall = name.rows.length * row
    // The corners of a tilted block reach further than the block.
    const shrink = Math.min(1, area.width / (wide * cos + tall * sin), area.height / (wide * sin + tall * cos))
    const box: Box = stand(area, place, (wide * cos + tall * sin) * shrink, (wide * sin + tall * cos) * shrink)

    const board = (paper: Paper, { x, y, width, text }: (typeof slabs)[number], shown: number) => {
      const lean = height * 0.16, body = { x, y, width: width - lean, height }, off = Math.max(1, 0.055 * size)
      paper.fillStyle = 'rgb(0 0 0 / .8)'
      slab(paper, { ...body, x: x + off * 1.6, y: y + off * 1.7 }, lean)
      paper.fill()
      paper.fillStyle = '#12d9f5'
      slab(paper, { ...body, x: x - off * 1.1, y: y - off * 0.7 }, lean)
      paper.fill()
      paper.fillStyle = '#ffef0a'
      slab(paper, body, lean)
      paper.fill()
      paper.save()
      paper.clip()
      // Ink dots run out towards the far end, as on cheap print.
      paper.fillStyle = '#ff9d00'
      const pitch = size * 0.075
      for (let i = 0; i < 9; i++) for (let j = 0; j * pitch < height + pitch; j++) {
        paper.beginPath()
        paper.arc(x + width - i * pitch, y + (j + (i % 2) / 2) * pitch, pitch * 0.46 * (1 - i / 9), 0, 7)
        paper.fill()
      }
      paper.font = fontOf(face, size)
      paper.fillStyle = paper.strokeStyle = '#0b0b0e'
      paper.lineJoin = 'round'
      paper.lineWidth = size * 0.022
      // Fill the slab with the letters, whichever face it is, accents too.
      const capital = paper.measureText('H').actualBoundingBoxAscent
      const accent = Math.max(0, paper.measureText(text).actualBoundingBoxAscent - capital * 1.06)
      const lift = Math.min(1.25, height * (accent ? 0.9 : 0.8) / (capital + accent))
      paper.translate(x + lean * 0.5 + (width - lean - em(text) * size) / 2, y + (height + (capital + accent) * lift) / 2 + (1 - shown) * height)
      paper.transform(press, 0, -0.1, lift, 0, 0)
      paper.fillText(text, 0, 0)
      paper.strokeText(text, 0, 0)
      paper.restore()
    }
    return {
      box, lines: name.rows.map(({ text }) => text), size: size * shrink,
      paint(paper, now) {
        paper.save()
        paper.translate(box.x, box.y + wide * sin * shrink)
        paper.rotate(tilt)
        paper.scale(shrink, shrink)
        slabs.forEach((item, i) => {
          const start = i * 0.13, come = step(now, start, 0.42)
          if (!come) return
          paper.save()
          paper.translate(-(box.x + wide * 1.15) / shrink * (1 - spring(come)), 0)
          board(paper, item, smooth(step(now, start + 0.12, 0.3)))
          paper.restore()
        })
        paper.restore()
      },
    }
  },
}
