import { html, svg } from 'lit'
import type { SaverDial } from '../../../simulation/picture/saver/saver-programs'

// The banner is drawn once at its native resolution. Snap the italic
// lettering to a five-ink ramp so it has the same hard edges as the art.
export function paintSaverLogo(canvas: HTMLCanvasElement) {
  canvas.width = 262
  canvas.height = 52
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const ink = (color: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
  const mask = document.createElement('canvas')
  mask.width = canvas.width
  mask.height = canvas.height
  const pen = mask.getContext('2d')
  if (!pen) return
  pen.font = 'bold italic 41px "Times New Roman", "Liberation Serif", serif'
  pen.fillText('Waterfall Co.', 30, 38, 172)
  const letters = pen.getImageData(0, 0, mask.width, mask.height).data
  const solid = (x: number, y: number) => (letters[4 * (x + mask.width * y) + 3] ?? 0) > 96
  ink('#000', 0, 0, canvas.width, canvas.height)

  let seed = 311
  const random = () => {
    seed = seed * 48271 % 2147483647
    return seed / 2147483647
  }
  const tintAt = (colors: string[], i: number) => colors[i % colors.length] ?? '#fff'
  const glint = (x: number, y: number, size: number, tint: string) => {
    for (let i = -size; i <= size; i++) {
      const c = Math.abs(i) < size * 0.55 ? '#fff' : tint
      ink(c, x, y + i)
      ink(c, x + i, y)
    }
  }
  for (let i = 0; i < 185; i++)
    ink(tintAt(['#2b1e88', '#434cc1', '#eca2ff', '#5bacff', '#fff'], i), 262 * random(), 52 * random())

  // Gold fireball with a dithered red wake.
  for (let x = 0; x <= 25; x++) {
    for (let y = -10; y <= 10; y++) {
      const glow = x / 27 - Math.abs(y) * .09 + random() * .3
      if (glow > .11) ink(glow > .91 ? '#ffffe7' : glow > .75 ? '#ffec00'
        : glow > .57 ? '#ff9412' : glow > .33 ? '#ff2928' : '#93094f', x, 37 - .64 * x + y)
    }
  }
  glint(25, 21, 10, '#fff100')
  glint(12, 8, 2, '#f9a5f6')
  glint(72, 11, 3, '#8bcdff')
  glint(120, 44, 2, '#cc6eff')
  glint(176, 8, 3, '#5baaff')
  glint(257, 25, 2, '#ff79ff')

  // Violet tail and stars behind the monitor.
  for (let i = 0; i < 770; i++) {
    const x = 202 + random() * 53
    const y = 25 + .32 * (x - 226) + (random() + random() - 1) * 25
    if (y > 2 && y < 50) ink(tintAt(['#310771', '#7816be', '#ef15ff'], i), x, y)
  }
  for (let i = 0; i < 6; i++) {
    for (let x = 0; x < 43; x++)
      ink(tintAt(['#6814cf', '#ed10d9', '#ffa2f2'], i), 207 + x, 11 + 5 * i + (x - 10) * .32)
  }

  const ice = ['#ffffff', '#defdff', '#79e1ff', '#3898ff', '#3444b5']
  const gold = ['#fffdd4', '#ffff41', '#ffd900', '#ff9015', '#af1a44']
  for (let y = 0; y < 49; y++) {
    for (let x = 28; x < 205; x++) {
      if (!solid(x, y)) continue
      const ramp = x < 54 - (y - 20) * .35 || x > 158 - (y - 20) * .35 ? gold : ice
      ink('#511aaa', x + 2, y + 2)
      ink('#232076', x + 1, y + 1)
      const edge = !solid(x + 1, y + 1)
      const level = !solid(x - 1, y - 1) ? 0 : edge ? 3 : y > 32 ? 2 : y > 22 ? 1 : 0
      ink(ramp[level] ?? '#fff', x, y)
    }
  }
  glint(56, 10, 3, '#fff821')
  glint(198, 37, 2, '#fff754')

  // A tiny 3/4 view of a beige CRT with a waterfall spilling out.
  ink('#08031c', 216, 10, 35, 27)
  ink('#b5a5be', 217, 10, 30, 25)
  ink('#fffcea', 217, 10, 27)
  ink('#f9efe1', 217, 11, 1, 22)
  for (let x = 0; x < 7; x++) {
    ink('#a59ab3', 244 + x, 10 + x / 2, 1, 25)
    ink('#615876', 244 + x, 13 + x / 2, 1, 22)
    ink('#342f58', 244 + x, 30 + x / 2, 1, 5)
    if (x % 2) ink('#21173d', 244 + x, 16 + x / 2, 1, 9)
  }
  ink('#e4dfdf', 218, 11, 25, 23)
  ink('#a39baa', 218, 32, 25, 2)
  ink('#463f54', 217, 34, 27, 2)
  ink('#373048', 221, 36, 21, 2)
  ink('#c3b8c5', 219, 38, 25, 2)
  ink('#04011b', 219, 40, 25, 1)
  ink('#615872', 219, 13, 22, 17)
  ink('#fff', 219, 30, 22, 1)
  ink('#0c0a24', 220, 14, 21, 16)
  ink('#0719a5', 221, 15, 19, 14)
  ink('#00a6fe', 221, 17, 19, 5)
  ink('#6ceaff', 221, 19, 19, 3)
  ink('#ffff8a', 234, 16, 3, 3)
  ink('#141154', 221, 22, 19, 7)
  ink('#483e64', 238, 32, 3, 1)
  ink('#39fe39', 239, 32)
  for (let x = 0; x < 13; x++) {
    const tone = tintAt(['#2a54ff', '#60bfff', '#00f4ff', '#fff'], x)
    for (let y = 0; y < 23; y++)
      ink(random() > .8 ? '#d6ffff' : tone, 224 + x - Math.floor(Math.sqrt(y) * 1.8), 22 + y)
  }
  for (let i = 0; i < 170; i++) {
    ink(tintAt(['#231a91', '#024cff', '#5befff', '#fff'], i), 207 + 31 * random(), 43 + random() * 5, 2)
  }
  glint(217, 10, 3, '#ffa7f1')
  glint(249, 42, 3, '#84d6ff')
}

// Sixteen-pixel emblems keep the program and the edited layer identifiable
// when the list scrolls. Each is a small, independent drawing.
const toast = svg`<path fill="#25223c" d="M3 5h10v8H3zM4 13h2v1H4zM10 13h2v1h-2z"/>
  <path fill="#9b4e07" d="M5 2h6v3H5z"/><path fill="#ffe379" d="M6 3h4v2H6z"/>
  <path fill="#72c9ff" d="M4 6h8v6H4z"/><path fill="#1471ae" d="M4 10h8v2H4z"/>
  <path fill="#fff" d="M0 3h1v1h2v1h2v2h1v3H4V9H2V8H1V6H0zM16 3h-1v1h-2v1h-2v2h-1v3h2V9h2V8h1V6h1z"/>
  <path fill="#74849a" d="M1 6h2v1H1zM2 8h2v1H2zM13 6h2v1h-2zM12 8h2v1h-2z"/>
  <path fill="#f30" d="M8 9h2v2H8z"/>`
const tube = svg`<path fill="#0e1629" d="M1 1h14v12H1zM4 13h8v2H4z"/>
  <path fill="#fff" d="M1 1h13v1H2v10H1z"/><path fill="#888" d="M2 2h12v10H2z"/>
  <path fill="#021143" d="M3 3h10v7H3z"/><path fill="#0df" d="M4 4h8v3H4z"/>
  <path fill="#fff" d="M6 6h4v4H9v2H6z"/><path fill="#4ae" d="M7 6h1v7H6v-2h1z"/>
  <path fill="#0f2" d="M11 11h2v1h-2z"/>`
const beam = svg`<path fill="#191230" d="M0 2h16v12H0z"/><path fill="none" stroke="#40ff88"
  d="M1 8h2l2-5 2 10 2-9 2 7 2-4h2"/><path fill="#fff" d="M5 5h1v1H5zM11 9h1v1h-1z"/>`
const star = svg`<path fill="#13134d" d="M0 0h16v16H0z"/>
  <path fill="#fd5" d="M7 2h2v4h1v1h4v2h-4v1H9v4H7v-4H6V9H2V7h4V6h1z"/>
  <path fill="#fff" d="M7 7h2v2H7zM12 2h1v1h-1zM3 12h1v1H3zM2 3h1v1H2zM12 12h1v1h-1z"/>`
const icons: Partial<Record<SaverDial, ReturnType<typeof svg>>> = {
  toasters: toast, crtCount: tube, crtScope: beam, saverStars: star,
  aquarium: svg`<path fill="#073377" d="M1 5h2v1h2V5h2V4h5v1h2v2h1v3h-2v1H7v1H4v-2H3v1H1z"/>
    <path fill="#f5720d" d="M2 6h1v1h3V6h2V5h4v1h1v2h1v1h-2v1H6V9H3v1H2z"/>
    <path fill="#fff" d="M7 6h1v4H7zM10 5h1v5h-1zM13 2h2v2h-2z"/><path fill="#000" d="M12 7h1v1h-1z"/>`,
  soap: svg`<circle cx="6" cy="10" r="5" stroke="#1258bb" fill="#8fefff"/>
    <circle cx="11" cy="5" r="4" stroke="#4b4088" fill="#e9a4ff"/>
    <path fill="#fff" d="M3 8h2V7h2v2H5v1H3zM9 3h2v2H9z"/>`,
  hypercube: svg`<path fill="#adffff" stroke="#100794" d="M1 4h10v10H1z"/>
    <path fill="none" stroke="#0a2687" d="M1 4l4-3h10v10l-4 3M11 4l4-3M1 14l4-3V1M5 11h10"/>
    <path fill="#eb6aff" d="M6 5h4v5H6z"/>`,
  interference: svg`<path fill="#6d0050" d="M0 1h16v14H0z"/><g fill="none" stroke="#0cf">
    <circle cx="6" cy="8" r="5"/><circle cx="6" cy="8" r="2"/></g>
    <g fill="none" stroke="#fb9"><circle cx="10" cy="8" r="5"/><circle cx="10" cy="8" r="2"/></g>`,
  saverCity: svg`<path fill="#191546" d="M1 7h4V3h2V1h1v2h2v3h5v9H1z"/>
    <path fill="#ffea66" d="M2 8h2v2H2zM6 5h2v2H6zM6 11h2v2H6zM11 7h2v2h-2zM11 10h2v2h-2z"/>`,
  saverRose: svg`<g fill="#ed559a" stroke="#5b0047"><circle cx="8" cy="5" r="4"/><circle cx="5" cy="9" r="4"/>
    <circle cx="11" cy="9" r="4"/><circle cx="8" cy="11" r="4"/></g><circle cx="8" cy="8" r="3" fill="#ffef45"/>`,
  saverSpot: svg`<path fill="#fff8ab" d="M0 1h9l3 10-4 2z"/><path fill="#2c2550" d="M6 11l6-4 3 5-6 3z"/>
    <path fill="#fff" d="M4 3l3-1 2 7z"/><path fill="#ff2440" d="M10 11h2v2h-2z"/>`,
  lattice: svg`<path fill="#0c1251" d="M0 0h16v16H0z"/>
    <path fill="none" stroke="#23f2e7" d="M1 8l4-6h6l4 6-4 6H5zM5 8l2-3h2l2 3-2 3H7z"/>
    <path fill="none" stroke="#d458fe" d="M1 8h4m6 0h4M5 2l2 3m2 6 2 3M11 2 9 5M5 14l2-3"/>`,
  ribbons: svg`<path fill="#16093a" d="M0 1h16v14H0z"/><g fill="none">
    <path stroke="#fc62eb" d="M0 8q4-12 8 0t8 0"/><path stroke="#ffb21c" d="M0 7q4-5 8 1t8 1"/>
    <path stroke="#72fff9" d="M0 12q4 4 8-4t8-4"/></g>`,
}

export function saverIcon(layer?: SaverDial) {
  return html`<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">${layer ? icons[layer] ?? star : tube}</svg>`
}
