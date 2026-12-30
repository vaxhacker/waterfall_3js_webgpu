import { columns, rows, sourceCell } from '@calastudio/sdk/grid'
import { mouth, rim, type Point } from '@calastudio/sdk/flow'

export function frame(width: number, height: number) {
  if (!Number.isFinite(width + height) || width <= 0 || height <= 0)
    throw new RangeError('A room needs a positive size.')
  const aspect = width / height
  const tall = aspect < 1.07
  const w = tall ? 820 : 1000 * aspect,
    h = tall ? 820 / aspect : 1000
  const panelW = tall ? Math.min(w * 0.835, h * 0.71) : Math.min(w * 0.523, 815)
  const panelH = (panelW * rows) / columns
  const x = tall ? (w - panelW) / 2 : w * 0.565 - panelW / 2
  const y = tall ? (h - panelH) * 0.474 : h * 0.179
  const water = tall ? Math.max(h * 0.766, y + panelH + 92) : 819
  return { w, h, tall, x, y, panelW, panelH, water }
}
export type Frame = ReturnType<typeof frame>
/** Client fractions, independent of device pixel ratio and letterboxing. */
export function cellAt(f: Frame, u: number, v: number) {
  const x = Math.floor(((u * f.w - f.x) * columns) / f.panelW)
  const y = Math.floor(((v * f.h - f.y) * rows) / f.panelH)
  if (!(x >= 0 && x < columns && y >= 0 && y < rows)) return
  return { wall: y * columns + x, bench: sourceCell(x, y) }
}

export interface Drain {
  readonly stones: readonly Point[]
  readonly x: number
  readonly start: number
  readonly landing: number
}

/** Follow the outside of the frame. No drain ever runs across the artwork. */
export function drain(f: Frame, outlet: number): Drain {
  const end = mouth(outlet)
  const [u, v] = rim(end)
  const sourceX = f.x + (u * f.panelW) / columns,
    sourceY = f.y + (v * f.panelH) / rows
  const right = u > columns / 2
  const lane = right ? f.x + f.panelW + 21 : f.x - 21
  const bottom = f.y + f.panelH + 21
  const margin = f.panelW * (f.tall ? 0.24 : 0.016)
  const x = Math.max(f.x + margin, Math.min(f.x + f.panelW - margin, sourceX))
  const stones: Point[] = [[sourceX, sourceY]]
  if (end.edge === 0) {
    stones.push([sourceX, f.y - 21], [lane, f.y - 21], [lane, bottom])
  } else if (end.edge === 2) {
    stones.push([sourceX, bottom])
  } else {
    stones.push([lane, sourceY], [lane, bottom])
  }
  if (stones[stones.length - 1]![0] !== x) stones.push([x, bottom])
  return { stones, x, start: bottom + 13, landing: f.water + Math.min(46, (f.h - f.water) * 0.29) }
}
