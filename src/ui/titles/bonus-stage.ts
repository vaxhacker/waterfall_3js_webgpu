import { once } from '../../sim/once'
import { clamp, settle, sheet, spring, step } from './brushes'
import { drawn } from './drawn'
import { capitals, fitName, safeArea, stand, unitOf } from './layout'
import { pixelLines, pixelText, type PixelPen } from './pixels'
import type { TitleStyle } from './style'

const big: PixelPen = { capital: 25, stroke: 5.4, set: 1.02, track: 45, slant: 9 }
const little: PixelPen = { capital: 11, stroke: 2, set: 1, track: 36, slant: 0 }
const writeBig = (text: string) => pixelLines(text, big), writeLittle = (text: string) => pixelLines(text, little)
const margin = 6, row = 34
const tagRow = 15
const fire = ['#fffbd0', '#fff7a0', '#fff26a', '#ffe93c', '#ffdc22', '#ffca18', '#ffb612', '#ffa010', '#ff8812', '#f96f16', '#ea5819', '#d6451c', '#c2361f']
const fireAt = (y: number) => fire[clamp(Math.floor((y - margin) / big.capital * fire.length), 0, fire.length - 1)]!

/** The card before a level of a 16-bit game: fat hot letters over a blue ribbon. */
export const bonusStage: TitleStyle = {
  name: 'Bonus Stage', note: 'Fat pixel letters over a ribbon, as before a level', home: 'Center', enter: 1.3, leave: 0.45, exit: 'back',
  compose({ scene, tour }, { frame, place, scale }, ruler) {
    const area = safeArea(frame), u = unitOf(frame) * scale
    const dots = (pen: PixelPen, write: typeof writeBig) => (text: string) => drawn(text, write, ruler).width * (pen.capital - pen.stroke) + pen.stroke + (pen.slant ? 3 : 0)
    const bigDots = dots(big, writeBig), littleDots = dots(little, writeLittle)
    const set = (dot: number) => {
      const across = Math.floor(area.width / dot) - 2 * margin
      const name = fitName(capitals(scene), bigDots, { width: across, height: 1e4, size: 1, leading: 1, lines: 5 })
      const under = tour ? fitName(capitals(tour), littleDots, { width: across - 12, height: 1e4, size: 1, leading: 1, lines: 2 }) : undefined
      // As wide as the pixels really are. A single long word does not get narrower here.
      const deep = name.rows.length * row + 3, wide = Math.max(...name.rows.map(({ text }) => bigDots(text)), ...under?.rows.map(({ text }) => littleDots(text) + 12) ?? [])
      return { name, under, dot, deep, width: Math.ceil(wide) + 2 * margin,
        height: deep + 9 + (under ? under.rows.length * tagRow + 7 : 0), fits: name.size === 1 && (under?.size ?? 1) === 1 }
    }
    let page = set(Math.max(1, Math.round(0.42 * u)))
    while (page.dot > 1 && (!page.fits || page.height * page.dot > area.height * 0.92)) page = set(page.dot - 1)
    const small = Math.min(1, area.width / (page.width * page.dot), area.height / (page.height * page.dot))
    const dot = page.dot * small, { name, under } = page
    const free = stand(area, place, page.width * dot, page.height * dot)
    const box = small < 1 ? free : { ...free, x: Math.round(free.x), y: Math.round(free.y) }
    const put = (width: number) => place.endsWith('right') ? page.width - width : place.endsWith('left') ? 0 : Math.floor((page.width - width) / 2)

    const words = once(() => name.rows.map(({ text }) => {
      const bits = pixelText(text, big, margin)
      return sheet(bits.width, bits.height + 3, paper => {
        const edge = bits.wider(2)
        edge.paint(paper, 0, 3, () => '#0a0a2c')
        edge.paint(paper, 0, 0, () => '#12124a')
        bits.wider(1).paint(paper, 0, 0, () => '#ffffff')
        bits.paint(paper, 0, 0, fireAt)
      })
    }))
    const plate = once(() => under ? under.rows.map(({ text }) => {
      const bits = pixelText(text, little, 2)
      return sheet(bits.width, bits.height, paper => {
        bits.wider(1).paint(paper, 0, 0, () => '#4a0a34')
        bits.paint(paper, 0, 0, () => '#ffffff')
      })
    }) : [])
    const across = Math.ceil(frame.width / dot) + 90, bandHigh = page.deep + 1
    const ribbon = once(() => sheet(across, bandHigh + 8, paper => {
      // Straight bands of one blue each, with the last row of dots between them.
      const blues = ['#0b1c78', '#1233a4', '#1a4fd0', '#2a72f0', '#2a72f0', '#1a4fd0', '#1233a4', '#0b1c78']
      paper.fillStyle = '#0a0a2c'
      paper.fillRect(0, 0, across, bandHigh + 6)
      for (let y = 0; y < bandHigh; y++) {
        const at = y / bandHigh * blues.length, k = Math.floor(at)
        for (let x = 0; x < across; x += 1) {
          const next = at - k > 0.62 && (x + y) % 2 === 0 ? Math.min(blues.length - 1, k + 1) : k
          paper.fillStyle = blues[next]!
          paper.fillRect(x, y + 2, 1, 1)
        }
      }
      paper.fillStyle = '#ffd21f'
      paper.fillRect(0, 1, across, 1)
      for (let x = 0; x < across; x += 8) {
        paper.fillStyle = '#ffd21f'
        paper.fillRect(x, bandHigh + 2, 4, 2)
        paper.fillRect(x + 4, bandHigh + 4, 4, 2)
      }
    }))
    return {
      box, lines: name.rows.map(({ text }) => text), size: big.capital * dot,
      paint(paper, now) {
        // Everything lands on whole pixels of the small picture.
        const whole = (x: number) => Math.round(x) * dot
        paper.save()
        paper.imageSmoothingEnabled = false
        const come = settle(step(now, 0, 0.45)), left = Math.ceil(box.x / dot)
        if (come > 0) {
          const shown = Math.ceil((frame.width / dot + bandHigh / 2 + 8) * come)
          // The ribbon is cut to steps at its running end.
          const high = bandHigh + 8, part = 4
          for (let y = 0; y < high; y += part) {
            const width = Math.min(across, shown - Math.floor(y / part) * 2)
            if (width > 0) paper.drawImage(ribbon(), 0, y, width, part, 0, box.y + y * dot, width * dot, part * dot)
          }
        }
        words().forEach((picture, i) => {
          const each = 6, slices = Math.ceil(picture.width / each), x = put(picture.width)
          for (let k = 0; k < slices; k++) {
            const drop = spring(step(now, 0.32 + i * 0.12 + 0.35 * k / slices, 0.38))
            if (drop <= 0) continue
            paper.drawImage(picture, k * each, 0, each, picture.height, box.x + whole(x + k * each), box.y + whole(i * row + 1 - (1 - drop) * 26), each * dot, picture.height * dot)
          }
        })
        const tag = settle(step(now, 0.75, 0.4))
        if (under && tag > 0) plate().forEach((picture, i) => {
          const width = picture.width + 10, x = put(width) + Math.round((1 - tag) * (left + page.width)), y = page.deep + 7 + i * tagRow
          paper.fillStyle = '#0a0a2c'
          paper.fillRect(box.x + (x - 1) * dot, box.y + (y - 1) * dot, (width + 2) * dot, (tagRow + 3) * dot)
          paper.fillStyle = '#d4146e'
          paper.fillRect(box.x + x * dot, box.y + y * dot, width * dot, (tagRow + 1) * dot)
          paper.fillStyle = '#ff5aa6'
          paper.fillRect(box.x + x * dot, box.y + y * dot, width * dot, dot)
          paper.drawImage(picture, box.x + (x + 5) * dot, box.y + y * dot, picture.width * dot, picture.height * dot)
        })
        paper.restore()
      },
    }
  },
}
