export function calderaRandom(seed: number) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223
    return (seed >>> 0) / 4294967296
  }
}

/** A relief of the caldera behind the moving material sample. Mountains,
 * broken basalt columns and the lit rims share the same fixed coordinates. */
export function calderaLandscape(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const rand = calderaRandom(4001)
  const path = (color: string, data: string) => {
    ctx.fillStyle = color
    ctx.fill(new Path2D(data))
  }
  function flare(x: number, y: number, r: number, color: string) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, '#ff410000')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function ridge(y: number, size: number, color: string, rough: number) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, height)
    let level = y
    for (let x = 0; x < width + 10; x += 3) {
      const target = y + size * (Math.sin(x * .021) * .5 + Math.sin(x * .049) * .22)
      level += (target - level) * .19 + (rand() - .5) * rough
      ctx.lineTo(x, level)
    }
    ctx.lineTo(width, height)
    ctx.fill()
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 132)
  sky.addColorStop(0, '#210f20')
  sky.addColorStop(.38, '#873342')
  sky.addColorStop(.72, '#ec603b')
  sky.addColorStop(1, '#5d2934')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  flare(496, 92, 365, '#ff814f96')
  flare(668, 70, 140, '#ffb262b0')
  for (let i = 0; i < 80; i++) {
    const x = rand() * width, y = rand() * 100
    ctx.fillStyle = i % 3 ? '#41203730' : '#ffc97338'
    ctx.beginPath()
    ctx.ellipse(x, y, 20 + rand() * 120, rand() * 2.7, -.032, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fillStyle = '#ffe3a8'
  ctx.beginPath()
  ctx.arc(671, 61, 31, 0, 2 * Math.PI)
  ctx.fill()
  ridge(69, 40, '#843141', 7)
  path('#692539', 'M462 92L573 74L680 70L729 53L753 49L781 33L798 19L805 21L814 18L835 35L898 62L960 70V132H462Z')
  path('#b73e34', 'M799 21L784 46L771 47L728 76L759 53L785 33L794 30Z')
  ridge(93, 56, '#562335', 9)
  ridge(117, 40, '#321c2d', 8)
  path('#3f2031', 'M0 66L76 51L123 37L145 19L157 21L177 18L202 37L274 57L322 65L378 73H0Z')
  path('#8f3539', 'M177 20L197 35L241 54L203 44L181 34L193 45L170 26Z')
  path('#ec6123', 'M83 58L144 25L145 19L176 18L195 35L237 57L195 39L183 34L174 21L167 22L172 35L163 25L161 29L126 56L136 44L151 30L152 22L143 30Z')
  path('#fff6af', 'M142 20L151 17L165 19L179 18L173 22H150Z')
  flare(161, 15, 70, '#ff692aa6')
  ridge(149, 89, '#231926', 12)
  ridge(185, 65, '#171522', 15)
  for (let i = 0; i < 76; i++) {
    const x = 160 + (rand() - .5) * 56, y = rand() * 22
    ctx.fillStyle = i % 2 ? '#ff943a' : '#ffde91'
    ctx.fillRect(x, y, rand() * 1.7, 1 + rand() * 2)
  }

  const basalt = (x: number, y: number, w: number, lit: boolean) => {
    const slope = (rand() - .5) * 12
    const h = 3 + rand() * 6, l = w * (.23 + rand() * .47)
    ctx.save()
    ctx.translate(x, y)
    const body = ctx.createLinearGradient(0, 0, 0, height - y)
    body.addColorStop(0, lit ? '#753834' : '#3b2837')
    body.addColorStop(1, '#0c0b12')
    ctx.fillStyle = body
    ctx.fill(new Path2D(`M0 0L${w} 0L${w + slope} 240H${slope}Z`))
    path(lit ? '#2d1521dd' : '#12101ccc', `M0 0L${l} ${h}L${l + slope} 240H${slope}Z`)
    path('#130f1788', `M${w - 5} 4L${w} 1L${w + slope} 220H${w + slope - 2}Z`)
    path(lit ? '#c05534' : '#624050', `M0 0L6 -4L${l} -6L${w} 0L${l} ${h}Z`)
    path(lit ? '#ff9c4c' : '#bd6e59', `M0 0L${l} ${h - 2}L${w} 0L${l} ${h}Z`)
    for (let j = 0; j < 10; j++) {
      ctx.fillStyle = j % 3 ? '#ff865b22' : '#12071366'
      ctx.fillRect(rand() * w, rand() * 129 + h, .4 + rand(), 3 + rand() * 19)
    }
    ctx.restore()
  }

  for (let x = 0; x < 380;) {
    const w = 12 + rand() * 14
    basalt(x, 121 + rand() * 14, w, true)
    x += w - 1
  }
  for (let x = 644; x < width;) {
    const w = 13 + rand() * 23
    basalt(x, 208 - (x - 644) * .32 + 32 * Math.sin(x * .042) + rand() * 27, w, false)
    x += w - 1
  }
  for (let x = -9; x < 360;) {
    const w = 14 + rand() * 28
    basalt(x, 162 + x * .19 + 23 * Math.sin(x * .063) + rand() * 45, w, x > 232)
    x += w - 2
  }
  for (let x = -15; x < 305;) {
    const w = 17 + rand() * 30
    basalt(x, 245 + x * .22 + rand() * 30, w, false)
    x += w - 2
  }
  flare(304, 129, 159, '#f94b1259')
  flare(697, 252, 176, '#fa522582')
  for (let i = 0; i < 460; i++) {
    const x = width * rand(), y = height * rand()
    ctx.fillStyle = i % 4 ? '#ff9d6366' : '#ffe199'
    ctx.fillRect(x, y, .4 + rand() * 1.4, .6 + rand() * 2)
  }
}
