import { randomStream } from '@sorcerersimulator/sdk/generate'
import type { Enemy, Tile } from '@sorcerersimulator/sdk/world'

export function surface(size = 128) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  return g
}
export function glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const q = g.createRadialGradient(x, y, 0, x, y, r)
  q.addColorStop(0, color)
  q.addColorStop(0.35, color + '77')
  q.addColorStop(1, color + '00')
  g.fillStyle = q
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
function tools(g: CanvasRenderingContext2D) {
  function p(col: string, ...xy: number[]) {
    g.fillStyle = col
    g.beginPath()
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i]!, xy[i + 1]!)
    g.closePath()
    g.fill()
  }
  function r(col: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  function ring(color: string, x: number, y: number, r: number, weight = 1) {
    g.strokeStyle = color
    g.lineWidth = weight
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.stroke()
  }
  function mirror(fn: () => void) {
    fn()
    g.save()
    g.translate(128, 0)
    g.scale(-1, 1)
    fn()
    g.restore()
  }
  return { p, r, ring, mirror }
}
const ink = '#0b0c1b',
  navy = '#1d2240',
  mid = '#383c63',
  steel = '#737ba0',
  bone = '#ffedbb',
  brass = '#dc9954',
  brown = '#764039',
  dark = '#39202d'
export function monster(m: Enemy) {
  const g = surface(),
    { p, r, ring, mirror } = tools(g),
    c = m.color
  const moth = m.shape === 'moth',
    knight = m.shape === 'sentinel'
  glow(g, 64, 61, 61, c)
  ring(c, 64, 44, 31)
  ring(bone, 64, 44, 27, 0.6)
  for (let i = 0; i < 16; i++) {
    const x = 64 + 31 * Math.cos((i * Math.PI) / 8),
      y = 44 + 31 * Math.sin((i * Math.PI) / 8)
    p(bone, x - 2, y, x, y - 3, x + 2, y, x, y + 3)
  }
  mirror(() => {
    if (moth) {
      p(ink, 64, 69, 45, 31, 5, 10, 10, 47, 20, 65, 5, 85, 14, 112, 53, 87)
      p(c, 52, 63, 42, 35, 10, 17, 17, 48, 26, 62, 12, 84, 17, 102, 45, 78)
      p(dark, 48, 59, 33, 36, 13, 23, 28, 55, 41, 63, 17, 86, 18, 96, 50, 75)
      ring(brass, 30, 42, 8, 4)
      ring(c, 30, 42, 4, 4)
      p(bone, 31, 35, 32, 41, 38, 43, 32, 44, 30, 50, 29, 44, 23, 43, 29, 41)
      p(c, 60, 43, 41, 11, 34, 6, 46, 12)
    } else {
      p(ink, 65, 48, 35, 51, 19, 92, 39, 81, 26, 115, 48, 99, 53, 119, 65, 105)
      p(navy, 56, 60, 39, 63, 27, 83, 43, 75, 35, 105, 51, 91, 57, 106)
      p(mid, 56, 51, 39, 67, 47, 64, 40, 92, 53, 80)
      if (knight) {
        p(ink, 63, 80, 40, 75, 39, 108, 27, 114, 27, 122, 53, 122, 56, 104, 63, 97)
        p(steel, 55, 89, 41, 92, 43, 101, 50, 108)
        p(mid, 53, 95, 44, 98, 44, 110, 32, 116, 51, 115)
        p(brass, 46, 105, 51, 108, 49, 114, 45, 112)
      } else {
        p(c, 60, 78, 50, 105, 53, 99, 61, 125, 65, 93)
        p(ink, 64, 53, 48, 79, 57, 95, 60, 111, 65, 95)
        p(mid, 59, 73, 53, 83, 61, 100)
        p(c, 43, 70, 26, 88, 23, 105, 21, 94, 14, 98, 22, 83)
      }
      p(ink, 48, 41, 32, 47, 19, 39, 25, 56, 18, 75, 33, 71, 42, 61, 56, 59)
      p(brass, 46, 44, 31, 50, 23, 45, 30, 56, 23, 69, 41, 58, 51, 55)
      p(bone, 23, 45, 32, 51, 45, 44, 37, 52, 29, 53)
      p(mid, 46, 49, 32, 54, 26, 65, 43, 57)
      p(steel, 42, 50, 30, 57, 26, 65, 37, 56)
      p(ink, 32, 64, 27, 78, 15, 67, 9, 71, 14, 82, 25, 91, 39, 73)
      p(mid, 33, 64, 25, 83, 15, 72, 16, 81, 25, 87, 36, 71)
      p(brass, 33, 66, 24, 77, 30, 80, 38, 68)
      for (let i = 0; i < 4; i++) p(bone, 11 + i * 3, 74 + i, 7 + i * 4, 64 + (i % 2) * 3, 14 + i * 3, 70)
    }
    p(ink, 64, 46, 43, 52, 48, 74, 64, 86)
    p(knight ? steel : mid, 64, 56, 47, 52, 51, 70, 64, 80)
    for (let i = 0; i < 3; i++) p(brass, 49 + i, 56 + i * 5, 62, 63 + i * 6, 62, 65 + i * 6, 52, 60 + i * 5)
    p(ink, 65, 15, 51, 19, 43, 37, 52, 52, 65, 60)
    p(mid, 64, 17, 52, 21, 46, 36, 55, 48, 54, 32)
    p(steel, 64, 16, 51, 20, 45, 37, 52, 29)
    p(ink, 64, 29, 50, 37, 56, 49, 64, 57)
    p(knight ? steel : bone, 64, 32, 53, 35, 54, 41, 57, 46, 59, 50, 64, 52)
    p(ink, 64, 41, 53, 36, 56, 43, 62, 44, 60, 47, 63, 46, 62, 51, 64, 53)
    p(c, 62, 41, 54, 38, 57, 42)
    r('#ffffff', 58, 40, 3, 2)
    p(brass, 64, 36, 50, 31, 40, 7, 52, 21, 53, 12, 59, 23, 64, 5)
    p(bone, 64, 32, 50, 29, 42, 12, 54, 26, 64, 8)
    p(brown, 64, 31, 52, 27, 58, 27, 64, 15)
  })
  p(ink, 64, 49, 73, 63, 64, 75, 55, 63)
  p(c, 64, 51, 70, 63, 64, 72, 58, 63)
  p('#ffffff', 64, 55, 65, 65, 61, 63)
  glow(g, 64, 62, 13, c)
  if (knight) {
    p(ink, 7, 21, 13, 12, 17, 24, 14, 103, 9, 103)
    p(steel, 9, 21, 13, 15, 15, 24, 12, 68, 9, 68)
    p(bone, 10, 22, 13, 15, 11, 67, 9, 67)
    r(brass, 2, 66, 21, 4)
    r(brass, 9, 93, 6, 6)
  }
  return g.canvas
}

export function feature(kind: Tile, torch: string) {
  const g = surface(),
    { p, r, ring, mirror } = tools(g)
  const cold = '#64ffe1'
  if (kind === 'door' || kind === 'lock') {
    r(ink, 0, 0, 128, 128)
    for (let i = 0; i < 14; i++) {
      r(i % 2 ? '#482429' : '#562f2c', 2 + i * 9, 4, 8, 124)
      r(brown, 2 + i * 9, 6, 1, 122)
    }
    for (const y of [22, 55, 98]) {
      r(ink, 0, y, 128, 9)
      r(steel, 0, y, 128, 1)
      for (let i = 5; i < 128; i += 13) r(brass, i, y + 3, 2, 2)
    }
    ring(ink, 64, 61, 20, 8)
    ring(brass, 64, 61, 19, 3)
    if (kind === 'lock') {
      ring(bone, 64, 56, 6, 3)
      r(brass, 54, 57, 20, 16)
      r(ink, 62, 62, 4, 7)
    } else ring(brass, 64, 64, 7, 3)
  } else if (kind === 'up' || kind === 'down') {
    for (let i = 0; i < 8; i++) {
      const y = kind === 'up' ? 122 - i * 10 : 74 + i * 7,
        x = kind === 'up' ? i * 4 : 28 - i * 4
      r(ink, x, y, 128 - x * 2, 10)
      r(steel, x, y, 128 - x * 2, 3)
      r(mid, x, y + 4, 128 - x * 2, 5)
    }
    glow(g, 64, 35, 32, cold)
    const d = kind === 'up' ? -1 : 1
    p(bone, 42, 35 - 10 * d, 64, 35, 86, 35 - 10 * d, 64, 35 + 12 * d)
  } else if (kind === 'cache' || kind === 'market') {
    r(ink, 17, 64, 94, 55)
    r(brown, 21, 68, 86, 46)
    r(dark, 23, 85, 82, 24)
    for (const y of [69, 83, 110]) r(brass, 20, y, 88, 4)
    for (const x of [29, 94]) r(brass, x, 67, 5, 47)
    r(bone, 57, 81, 14, 14)
    r(ink, 62, 86, 4, 6)
    if (kind === 'market') {
      r(brass, 19, 32, 4, 80)
      r(brass, 105, 32, 4, 80)
      for (let i = 0; i < 8; i++) r(i % 2 ? '#d24841' : bone, 8 + i * 14, 16, 14, 26 + (i % 2) * 5)
    }
  } else if (kind === 'inscription') {
    r(ink, 26, 24, 76, 100)
    r(mid, 29, 27, 70, 94)
    r(steel, 31, 28, 66, 5)
    for (let i = 0; i < 6; i++) r(brass, 40, 50 + i * 8, i % 2 ? 40 : 48, 3)
  } else if (kind === 'trap') {
    for (let i = 0; i < 6; i++) p(steel, 7 + i * 19, 112, 13 + i * 19, 74 + (i % 2) * 9, 22 + i * 19, 112)
  } else if (kind === 'key') {
    glow(g, 64, 64, 52, torch)
    ring(brass, 64, 40, 17, 9)
    ring(bone, 64, 40, 15, 2)
    r(brass, 60, 55, 9, 57)
    r(bone, 60, 55, 3, 57)
    r(brass, 65, 91, 17, 7)
    r(brass, 65, 104, 15, 7)
  } else {
    const c = kind === 'spring' ? cold : torch
    glow(g, 64, 54, 60, c)
    mirror(() => {
      p(ink, 64, 76, 23, 70, 34, 92, 50, 99, 43, 112, 26, 118, 26, 125, 64, 125)
      p(mid, 64, 84, 31, 77, 41, 91, 56, 98, 48, 116, 34, 120, 64, 120)
      p(brass, 64, 80, 28, 72, 32, 80, 64, 89)
    })
    if (kind === 'spring') {
      for (let i = 0; i < 9; i++) p(c, 62, 76, 34 + 8 * i, 37 + (i % 3) * 8, 65, 80)
    } else {
      ring(bone, 64, 43, 30)
      p(brass, 64, 8, 84, 43, 64, 75, 44, 43)
      p(bone, 64, 10, 64, 56, 47, 44)
    }
  }
  return g.canvas
}

export function staff(c: string) {
  const g = surface(192),
    { p, r, ring } = tools(g)
  g.translate(72, 50)
  g.rotate(-0.19)
  g.translate(-64, -55)
  glow(g, 64, 48, 48, c)
  p(ink, 54, 68, 72, 68, 77, 210, 52, 210)
  p(brown, 56, 70, 68, 70, 70, 210, 55, 210)
  p(dark, 63, 70, 69, 70, 72, 210, 61, 210)
  for (let i = 0; i < 18; i++) {
    const y = 86 + i * 7
    p(i % 4 === 0 ? brass : ink, 54, y, 71, y + 4, 71, y + 7, 54, y + 3)
    r(brass, 56, y + 3, 2, 3)
  }
  ring(ink, 64, 48, 32, 7)
  ring(brass, 64, 48, 33, 3)
  ring(bone, 64, 48, 29, 1)
  for (let k = 0; k < 12; k++) {
    const x = 64 + 33 * Math.cos((k * Math.PI) / 6),
      y = 48 + 33 * Math.sin((k * Math.PI) / 6)
    p(brass, x - 4, y, x, y - 6, x + 4, y, x, y + 6)
    r(bone, x - 1, y - 2, 2, 3)
  }
  for (let i = 0; i < 2; i++) {
    g.save()
    if (i) {
      g.translate(128, 0)
      g.scale(-1, 1)
    }
    p(ink, 65, 106, 52, 94, 49, 80, 28, 62, 22, 29, 37, 54, 54, 62, 65, 84)
    p(brass, 63, 97, 54, 84, 53, 76, 31, 59, 25, 36, 37, 55, 55, 65, 63, 81)
    p(bone, 25, 36, 35, 57, 53, 69, 56, 75, 32, 59)
    p(brown, 34, 61, 57, 75, 62, 94, 55, 84, 55, 78)
    g.restore()
  }
  p(ink, 64, 9, 85, 46, 64, 80, 43, 46)
  p(c, 64, 12, 82, 46, 64, 76, 46, 46)
  p('#ffffff', 64, 15, 61, 47, 50, 42)
  p('#fffbed', 61, 49, 75, 38, 66, 62)
  p('#13174088', 65, 73, 79, 43, 81, 47)
  glow(g, 64, 42, 18, c)
  ring(brass, 64, 86, 8, 3)
  r(c, 61, 83, 6, 6)
  p(ink, 42, 143, 53, 127, 75, 126, 89, 138, 101, 165, 149, 196, 53, 210)
  p(mid, 56, 172, 95, 151, 148, 193, 118, 206, 62, 195)
  p(steel, 67, 175, 95, 156, 114, 178, 92, 172, 84, 193)
  for (let i = 0; i < 4; i++) {
    const y = 128 + 10 * i,
      x = 46 - (i % 2) * 4
    p(brown, x, y + 4, x + 11, y, 75, y, 83, y + 8, 67, y + 10, x + 4, y + 11)
    p(brass, x + 2, y + 5, x + 11, y, 71, y + 1, 62, y + 3, x + 10, y + 4)
    p(dark, x + 4, y + 8, 73, y + 4, 83, y + 9, 56, y + 11)
  }
  p(brass, 52, 176, 97, 151, 102, 158, 59, 184)
  p(bone, 52, 176, 97, 151, 98, 153, 55, 178)
  return g.canvas
}

/** Stone relief baked once. Mortar, fractured slabs and lintel trim share the same light field. */
export function masonry(seed: number, floor = false) {
  const g = surface(),
    rng = randomStream(seed),
    { r, p } = tools(g)
  r('#10121c', 0, 0, 128, 128)
  for (let row = 0; row < (floor ? 4 : 6); row++) {
    const y = floor ? row * 32 : Math.floor((row * 128) / 6),
      h = floor ? 31 : 20
    for (let x = floor ? 0 : -Math.floor(rng() * 36); x < 128; ) {
      const w = floor ? 32 : 26 + Math.floor(30 * rng()),
        v = 58 + Math.floor(42 * rng())
      const color = (k: number) => `rgb(${v * k * 0.87} ${v * k} ${v * k * 1.14})`
      r(color(0.52), x, y, w - 1, h)
      p(
        color(1),
        x + 1,
        y + 3,
        x + 4,
        y,
        x + w - 4,
        y,
        x + w - 2,
        y + 3,
        x + w - 3,
        y + h - 4,
        x + w - 8,
        y + h - 2,
        x + 3,
        y + h - 2,
      )
      r(color(1.53), x + 4, y + 1, w - 10, 1)
      r(color(1.25), x + 2, y + 3, 1, h - 8)
      for (let j = 0; j < 70; j++)
        r(
          color(0.7 + rng() * 0.51),
          x + 2 + rng() * (w - 6),
          y + 2 + rng() * (h - 6),
          1 + rng() * 4,
          1 + rng() * 2,
        )
      if (rng() < 0.45) {
        const a = x + 6 + rng() * (w - 12)
        p(color(0.42), a, y, a - 4, y + 6, a - 2, y + 8, a - 5, y + 15, a, y + 8, a - 2, y + 6, a + 2, y)
      }
      x += w
    }
  }
  if (!floor) {
    for (const y of [5, 108]) {
      r('#252a39', 0, y, 128, 12)
      r('#717076', 0, y, 128, 2)
      r('#514952', 0, y + 4, 128, 5)
      for (let i = 0; i < 128; i += 16)
        p(
          '#ac835b',
          i,
          y + 6,
          i + 8,
          y + 2,
          i + 16,
          y + 6,
          i + 8,
          y + 10,
          i + 2,
          y + 6,
          i + 8,
          y + 8,
          i + 14,
          y + 6,
          i + 8,
          y + 4,
        )
    }
  } else {
    for (const x of [1, 125]) {
      r('#947854', x, 0, 1, 128)
      r('#947854', 0, x, 128, 1)
    }
    for (let i = 0; i < 4; i++) {
      g.translate(128, 0)
      g.rotate(Math.PI / 2)
      p('#b28c5f', 3, 3, 24, 3, 12, 7, 6, 15)
    }
  }
  return g.getImageData(0, 0, 128, 128).data
}
