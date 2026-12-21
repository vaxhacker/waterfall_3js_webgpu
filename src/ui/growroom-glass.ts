/** A static glasshouse behind the editable banks. All coordinates are in a
 * 280-unit-high plate so the glass and the sun stay round at any width. */
export const height = 280
export const turn = 2 * Math.PI
export type Brush = CanvasRenderingContext2D

export function sequence(seed: number) {
  return () => {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
}
export function gradient(ink: CanvasGradient, ...colors: string[]) {
  for (const [i, color] of colors.entries()) ink.addColorStop(i / (colors.length - 1), color)
  return ink
}
export function circle(c: Brush, x: number, y: number, radius: number, ink: string | CanvasGradient) {
  c.fillStyle = ink
  c.beginPath()
  c.arc(x, y, radius, 0, turn)
  c.fill()
}
export const lensRadius = (width: number) => Math.min(117, width * 0.214)
export const streamAxis = (width: number) => (width - 2 * lensRadius(width)) * 0.53

export function glasshouse(c: Brush, width: number) {
  const random = sequence(4489)
  const x = streamAxis(width)
  const wash = (...colors: string[]) => gradient(c.createLinearGradient(0, 0, 0, height), ...colors)
  c.fillStyle = wash('#15504e', '#70c3a0', '#ffcb70', '#399486', '#163736')
  c.fillRect(0, 0, width, height)
  const halo = gradient(c.createRadialGradient(x, 81, 0, x, 81, 250),
    '#fffdd6', '#ffd26dea', '#ffc86584', '#e0f4ae22', '#03646200')
  circle(c, x, 81, 250, halo)
  // Shards of reflected sky in glass panels.
  for (let i = -15; i < 16; i++) {
    c.fillStyle = i % 3 ? '#f4fabc0a' : '#faf8cf24'
    const dx = 65 * i
    c.beginPath()
    c.moveTo(x + dx, 0)
    c.lineTo(x + dx + 51, 0)
    c.lineTo(x + dx * 1.7 + 27, 188)
    c.lineTo(x + dx * 1.7, 188)
    c.fill()
  }
  circle(c, x, 81, 32, '#fffde2')
  // Forest and waterfall seen through a humid window.
  const hills = ['#759b6b', '#3d8770', '#0c6260', '#093e41']
  for (const [index, color] of hills.entries()) {
    c.fillStyle = gradient(c.createLinearGradient(0, 75, 0, 225), color, '#86ce9b')
    c.beginPath()
    c.moveTo(-1, 210)
    for (let i = 0; i <= width + 3; i += 1.8) {
      const distance = Math.abs(i - x)
      const y = 118 + index * 21 - Math.min(88, distance * 0.36)
        + 11 * Math.sin(i * 0.035 + index * 1.9) + 7 * Math.cos(i * 0.064 + index) + 4 * Math.sin(i * 0.089)
      c.lineTo(i, y - random() * (4 + index * 1.9))
    }
    c.lineTo(width + 1, 210)
    c.fill()
  }
  const mist = gradient(c.createLinearGradient(0, 130, 0, 211), '#fff8c6', '#d5fbde', '#9cebdc65')
  c.fillStyle = mist
  for (let i = 0; i < 56; i++) {
    const distance = (random() - 0.5) * 60
    const y = 131 + Math.abs(distance * 0.32) + random() * 5
    c.globalAlpha = 0.4 + random() * 0.45
    c.fillRect(x + distance, y, 0.55 + random() * 2.5, 212 - y)
  }
  c.globalAlpha = 1
  c.fillStyle = wash('#186959', '#3e9b94', '#75c3ac', '#1c7a76')
  c.fillRect(0, 206, width, 74)
  for (let i = 0; i < 205; i++) {
    const y = random()
    const offset = (random() - 0.5) * (68 + y * 183)
    c.fillStyle = i % 3 ? '#cbf3d483' : '#ffe480da'
    c.fillRect(x + offset, 206 + y * 74, random() * 14 + 1, 0.55 + y * random() * 1.9)
  }
  for (let i = 0; i < 62; i++)
    circle(c, x + (random() - 0.5) * 91, 205 - random() * 15, random() * 10, '#d9fbdf23')

  // Narrow dark iron ribs, a brass sunburst and a distant set of rails.
  c.save()
  c.translate(x, 80)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    for (let i = 0; i < 7; i++) {
      const a = i * 126
      const path = new Path2D()
      path.moveTo(a, -74)
      path.bezierCurveTo(a + 62, -56, a + 117, -25, a + 117, 35)
      path.lineTo(a + 117, 159)
      c.lineWidth = 5.5
      c.strokeStyle = '#0a3533'
      c.stroke(path)
      c.lineWidth = 1.1
      c.strokeStyle = '#d1ac5c'
      c.stroke(path)
      for (const y of [33, 37, 94]) {
        c.fillStyle = '#153e35'
        c.fillRect(a + 109, y, 16, 3.3)
        c.fillStyle = '#d1ac5c'
        c.fillRect(a + 108, y, 18, 0.9)
      }
      if (!i) continue
      c.beginPath()
      c.moveTo(a - 63, -89)
      c.lineTo(a + 61, 29)
      c.lineTo(a + 61, 147)
      c.strokeStyle = '#0b493f95'
      c.lineWidth = 2
      c.stroke()
    }
    c.restore()
  }
  for (const radius of [58, 63]) {
    c.beginPath()
    c.arc(0, 0, radius, Math.PI, turn)
    c.lineWidth = 1.8
    c.strokeStyle = '#585b32'
    c.stroke()
  }
  for (let j = 1; j < 10; j++) {
    const a = Math.PI + j * Math.PI / 10
    const dx = Math.cos(a), dy = Math.sin(a)
    const end = 116 - 44 * Math.abs(dy)
    c.beginPath()
    c.moveTo(dx * 63, dy * 63)
    c.lineTo(dx * end, dy * end)
    c.stroke()
    circle(c, dx * 60, dy * 60, 1.45, '#fff8a3')
  }
  c.restore()
  for (const y of [82, 87, 173, 177]) {
    c.fillStyle = '#123e33ad'
    c.fillRect(0, y, x - 59, 2)
    c.fillRect(x + 59, y, width, 2)
  }

  // Low terraces anchor the plants and leave a channel for reflected light.
  const terraceShades = ['#457756', '#335138', '#214434', '#14332c', '#0b2623']
  for (const side of [-1, 1]) {
    for (const [i, shade] of terraceShades.entries()) {
      const y = 193 + 16 * i
      const edge = x + (39 + i * 14) * side
      c.fillStyle = shade
      c.beginPath()
      c.moveTo(edge, y)
      for (let d = 2; d < width; d += 7)
        c.lineTo(edge + d * side, y - 11 * Math.sin(d * 0.035 + i) - random() * 9)
      c.lineTo(edge + width * side, 280)
      c.lineTo(edge + 36 * side, 280)
      c.fill()
    }
  }
  const shade = gradient(c.createLinearGradient(0, 0, width, 0), '#032f32a6', '#04544b00', '#07534800', '#052022d6')
  c.fillStyle = shade
  c.fillRect(0, 0, width, height)
  for (let i = 0; i < 20; i++) {
    const dx = (random() - 0.5) * 270
    c.fillStyle = '#fff7b210'
    c.beginPath()
    c.moveTo(x + dx, 0)
    c.lineTo(x + dx + random() * 20, 0)
    c.lineTo(x + dx - 150, 280)
    c.lineTo(x + dx - 196, 280)
    c.fill()
  }
  for (let i = 0; i < 208; i++) {
    const radius = random() ** 3 * 3.8 + 0.2
    circle(c, random() * width, random() * 186, radius, radius > 2 ? '#f5ffce31' : '#ffffdfa6')
  }
}
