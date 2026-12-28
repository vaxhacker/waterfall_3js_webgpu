import { maker } from '../maker-mark'
import { appTitles } from '../../app-titles'

// Hand-cut block letters. The notch in each slab is a small spur.
const h = 'M0 1H30V12H25V28H42V11H37V0H67V11H62V63H67V74H37V63H42V44H25V63H30V75H0V63H5V13H0Z'
const e = 'M0 0H58L60 25H45L42 16H24V29H45V44H24V59H43L46 49H60L58 75H0V64H5V12H0Z'
const y = 'M0 0H29V11L26 12L36 33L46 12L42 11V0H71V12L66 13L46 47V62H54V75H17V62H25V47L5 13L0 12Z'
const d = 'M0 0H37Q67 0 67 37T37 75H0V63H5V13H0ZM25 15V60H33Q46 60 46 37T33 15Z'
const u = 'M0 0H31V12H26V48Q26 60 35 60T44 48V12H39V0H70V12H65V49Q65 76 35 76T5 49V12H0Z'
const bang = 'M0 0H26L20 49H6ZM3 57L14 53L24 59L23 72L12 76L2 70Z'
const letters = [h, e, y, d, u, d, e, bang]
const positions = [14, 86, 149, 237, 309, 383, 455, 521]
const angles = [-6, 1, 4, -4, 2, -2, 3, 10]

/** A 574 × 122 painted plank, also used at the foot of a print. */
export function sign(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.lineJoin = 'round'
  const title = appTitles.heydude
  if (title.toUpperCase() !== 'HEY DUDE!') {
    ctx.font = '900 76px Georgia, serif'
    ctx.fillStyle = '#fff4cd'
    ctx.fillText(title, 12, 90, 544)
    ctx.restore()
    return
  }
  const paths = letters.map((letter, i) => {
    const path = new Path2D()
    const x = positions[i]!, y = 15 + 0.00014 * (x - 286) ** 2
    path.addPath(new Path2D(letter), new DOMMatrix().translate(x, y).rotate(angles[i]!))
    return path
  })
  for (const [offset, width, color] of [
    [9, 16, '#162c38'], [5, 12, '#903b29'], [0, 11, '#fff0b7'], [0, 4, '#242337'],
  ] as const) {
    ctx.save()
    ctx.translate(0, offset)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.fillStyle = color
    for (const path of paths) {
      ctx.stroke(path)
      ctx.fill(path, 'evenodd')
    }
    ctx.restore()
  }
  const paint = ctx.createLinearGradient(0, 18, 0, 98)
  paint.addColorStop(0, '#ffde62')
  paint.addColorStop(.45, '#ffae2d')
  paint.addColorStop(.46, '#ff8932')
  paint.addColorStop(1, '#ff5434')
  ctx.fillStyle = paint
  for (const path of paths) ctx.fill(path, 'evenodd')
  ctx.restore()
}

export function postcard(scene: HTMLCanvasElement, title: string) {
  const print = document.createElement('canvas')
  print.width = 1280
  print.height = 1000
  const ctx = print.getContext('2d')!
  ctx.fillStyle = '#fff1cf'
  ctx.fillRect(0, 0, 1280, 1000)
  ctx.fillStyle = '#173e44'
  ctx.fillRect(34, 34, 1212, 812)
  ctx.drawImage(scene, 40, 40, 1200, 800)
  ctx.translate(42, 851)
  sign(ctx)
  ctx.fillStyle = '#173e44'
  ctx.textAlign = 'right'
  ctx.font = 'bold 43px Georgia, serif'
  ctx.fillText(title, 1198, 61, 600)
  ctx.fillStyle = '#a33722'
  ctx.font = 'bold 25px sans-serif'
  ctx.fillText(`${maker.toUpperCase()}   ★   GUEST RANCH`, 1198, 106, 600)
  return print
}
