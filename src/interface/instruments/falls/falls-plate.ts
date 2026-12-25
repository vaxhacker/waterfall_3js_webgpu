// The engraved plate is a picture of the three source controls. Its light
// and water stay put across resizes. No random draws on the audio stream.
type Ink = CanvasRenderingContext2D
const span = 640
const height = 320
const tau = 2 * Math.PI
const lip = (x: number) => 115 - (x - 316) ** 2 / 1360 + 3 * Math.sin(x / 13) + Math.cos(x / 3)
const foot = (x: number) => 244 + (x - 330) ** 2 / 2300

function sequence(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
function wash(c: Ink, top: number, bottom: number, ...colors: string[]) {
  const gradient = c.createLinearGradient(0, top, 0, bottom)
  for (const [i, color] of colors.entries()) gradient.addColorStop(i / (colors.length - 1), color)
  return gradient
}
function disc(c: Ink, x: number, y: number, w: number, h = w) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  c.fill()
}
function paint(canvas: HTMLCanvasElement) {
  canvas.width = span * 2
  canvas.height = height * 2
  const c = canvas.getContext('2d')
  c?.scale(2, 2)
  return c
}

function gorge(c: Ink) {
  const rand = sequence(114)
  for (let i = 0; i < 52; i++) {
    c.fillStyle = i % 3 ? '#ffe5bd56' : '#81395b30'
    disc(c, rand() * span, rand() * 96, 8 + rand() * 64, .25 + rand() * 1.7)
  }

  // The cone and a pair of ridges recede behind the caldera.
  c.fillStyle = wash(c, 22, 114, '#764663', '#db7471')
  c.fill(new Path2D('M30 113Q116 90 214 37L237 23L257 23Q313 63 497 111V135H30Z'))
  c.fillStyle = '#e89076'
  c.fill(new Path2D('M248 24L256 23Q308 59 424 93L326 67L310 66L286 53L298 65L265 36L280 59Z'))
  c.fillStyle = '#884e683e'
  for (let i = 0; i < 38; i++) {
    const x = 235 + rand() * 22
    c.beginPath()
    c.moveTo(x, 26 + rand() * 7)
    c.lineTo(x + (x - 246) * 7, 108)
    c.lineTo(x + (x - 248) * 7, 96)
    c.fill()
  }
  for (const [i, color] of ['#924c61', '#633b56', '#392f4b'].entries()) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, height)
    for (let x = 0; x <= span; x++) {
      const y = 87 + i * 9 - (x - 338) ** 2 / 1600 + 9 * Math.cos(x / 47 - i * 1.7) + 6 * Math.sin(x / 28 - i)
      c.lineTo(x, y - rand() * 5)
    }
    c.lineTo(span, height)
    c.fill()
  }

  c.fillStyle = wash(c, 65, 263, '#102032', '#164055', '#3d6b7b')
  c.beginPath()
  c.moveTo(0, height)
  for (let x = 0; x <= span; x++) c.lineTo(x, lip(x) - rand() * 8)
  c.lineTo(span, height)
  c.fill()
  for (let x = 0; x < span; x += 1 + rand() * 6) {
    const y = lip(x)
    c.fillStyle = rand() < .5 ? '#09253880' : '#85b0a62a'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + rand() * 8, y)
    c.lineTo(x - 3, y + 90 + rand() * 64)
    c.lineTo(x - rand() * 13, y + 40 + rand() * 90)
    c.fill()
  }
  // Patches of light on hanging moss and the green crown.
  for (let i = 0; i < 3300; i++) {
    const x = rand() * span
    const dy = rand() ** 3 * (48 + 36 * Math.sin(x / 13)) - 6
    c.fillStyle = dy < -5 ? '#477468a8' : dy > 2 ? '#0d3141aa' : '#1d5257b5'
    disc(c, x, lip(x) + dy, .7 + rand() * 3.4, .7 + rand() * 4)
  }
  c.fillStyle = wash(c, 236, height, '#91ddcd', '#269aa6', '#15556e', '#102740')
  c.beginPath()
  c.moveTo(0, height)
  for (let x = 0; x <= span; x++) c.lineTo(x, foot(x) - 7 - rand() * 4)
  c.lineTo(span, height)
  c.fill()
  for (let i = 0; i < 680; i++) {
    const y = rand() ** 1.7
    const x = rand() * span
    c.fillStyle = Math.abs(x - 416) < rand() * 107 ? '#ffdfa49c' : i % 2 ? '#e0f4dd7a' : '#16476177'
    disc(c, x, foot(x) - 6 + y * 80, 1 + rand() * (5 + y * 23), .2 + y * rand())
  }
}

function banks(c: Ink) {
  const rand = sequence(266)
  for (const side of [1, -1]) {
    c.save()
    if (side < 0) {
      c.translate(span, -8)
      c.scale(-1, 1.05)
    }
    c.fillStyle = '#0f2f40'
    c.fill(new Path2D('M0 0L43 23L58 81L50 115L67 133L72 184L48 230L76 258L138 272L146 279L0 290Z'))
    c.fillStyle = '#0b1d30'
    c.fill(new Path2D('M0 98L51 241L90 270L164 292L177 299L229 308L238 330H0Z'))
    for (let i = 0; i < 720; i++) {
      const x = rand() * 190
      const rim = x < 60 ? x * 3.4 - 2 : 249 + (x - 60) * .41
      const y = rim + rand() * 44
      c.fillStyle = y - rim < 10 ? '#236465ad' : '#0b2434bc'
      disc(c, x, y, 3 + rand() * 6, 4 + rand() * 7)
    }
    for (let i = 0; i < 10; i++) {
      c.save()
      c.translate(rand() * 171, 301 + rand() * 35)
      c.rotate(rand() * 1.9 - 1)
      c.scale(.4 + rand() * .8, .48 + rand() * .5)
      c.fillStyle = i % 2 ? '#081627' : '#0a2133'
      c.fill(new Path2D('M0 0Q0 -36 21 -78Q3 -35 2 0Z'))
      for (let j = 1; j < 11; j++) {
        const x = .17 * j ** 2
        const y = -j * 7
        for (const sign of [-1, 1]) {
          c.beginPath()
          c.moveTo(x, y)
          c.quadraticCurveTo(x + sign * 10, y + 1, x + sign * (21 - j) + 4, y - 14)
          c.quadraticCurveTo(x + sign * 2, y - 8, x, y)
          c.fill()
        }
      }
      c.restore()
    }
    c.restore()
  }
}

// Falling sheets start on the curved lip, spreading as they reach the pool.
// Each layer is painted once. The faders only change layer opacity.
const streams = [[52, 48], [118, 9], [151, 22], [182, 63], [248, 11], [278, 20], [328, 8],
  [344, 25], [378, 49], [439, 13], [460, 6], [477, 23], [529, 11], [560, 34]] as const

function curtain(c: Ink) {
  const rand = sequence(933)
  for (const [left, size] of streams) {
    const peach = Math.abs(left - 400) < 64
    c.fillStyle = wash(c, lip(left), 254, ...(peach
      ? ['#fff9c6', '#ffb67a', '#f8806a', '#ffc391']
      : ['#c0ffed', '#dffafa', '#79c7e6', '#f6ffff']))
    for (let i = 0; i < size * 1.6; i++) {
      const x = left + rand() * size
      const y = lip(x)
      const bottom = foot(x)
      const bend = (312 - x) / 20
      const drift = 14 * (rand() - .5)
      c.globalAlpha = .19 + .6 * rand()
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + bend, y, x + bend + drift, bottom)
      c.bezierCurveTo(x + bend + 7, bottom - 56, x + bend + 2, y + 7, x + rand() * 3 + .3, y)
      c.fill()
    }
  }
  c.globalAlpha = 1
  // Each jet fans out into a narrow ring of whitewater before the mist.
  for (let i = 0; i < 2900; i++) {
    const x = rand() * 500 + 70
    const dy = rand() ** 3 * (11 + 8 * Math.sin(x / 25))
    c.fillStyle = i % 4 ? '#eaffff8e' : '#c2ecff8f'
    disc(c, x, foot(x) - dy + 2 * rand(), 1 + rand() * 3, .25 + rand())
  }
}

function cloud(c: Ink) {
  const rand = sequence(188)
  c.save()
  c.translate(0, 250)
  c.scale(1, .52)
  for (let i = 0; i < 116; i++) {
    const x = rand() * 424 + 108
    const y = (foot(x) - 250) * 2 - rand() * (59 + 49 * Math.sin(x / 24))
    const r = 12 + rand() ** 2 * 73
    const mist = c.createRadialGradient(x, y, 0, x, y, r)
    mist.addColorStop(0, x > 360 && x < 458 ? '#ffeadde8' : '#e7ffffde')
    mist.addColorStop(1, '#b1f9fd00')
    c.fillStyle = mist
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  c.restore()
  c.fillStyle = '#e1ffffbe'
  for (let i = 0; i < 1250; i++) {
    const x = rand() * 540 + 64
    disc(c, x, foot(x) + 2 - rand() ** 1.8 * (70 + 27 * Math.sin(x / 22)), .25 + rand())
  }
}

export function paintBasin(canvas: HTMLCanvasElement) {
  const c = paint(canvas)
  if (!c) return
  gorge(c)
  banks(c)
}
export function paintCurtain(canvas: HTMLCanvasElement) {
  const c = paint(canvas)
  if (c) curtain(c)
}
export function paintMist(canvas: HTMLCanvasElement) {
  const c = paint(canvas)
  if (c) cloud(c)
}

export function shimmer(canvas: HTMLCanvasElement, roar: number, spray: number, bubbles: number, time: number, peak: number) {
  const c = canvas.getContext('2d')
  if (!c) return
  c.clearRect(0, 0, span, height)
  const rand = sequence(137)
  const light = Math.min(1, peak * 3)
  c.strokeStyle = '#edffff'
  c.lineWidth = 1
  if (time && roar) {
    c.globalAlpha = (.22 + light * .62) * roar / 100
    c.beginPath()
    for (const [left, size] of streams) {
      for (let i = 0; i < 10; i++) {
        const x = left + rand() * size
        const t = (rand() + time * (.6 + rand() * .44)) % 1
        const u = x + (312 - x) * t / 20
        const v = lip(x) + t * t * (foot(x) - lip(x))
        c.moveTo(u, v)
        c.lineTo(u, v + t * 17)
      }
    }
    c.stroke()
  }
  if (time && spray) {
    c.globalAlpha = (.3 + light * .5) * spray / 100
    c.fillStyle = '#fffce3'
    for (let i = 0; i < 156; i++) {
      const t = (rand() + time * (.4 + rand() * .7)) % 1
      const x = 75 + rand() * 500
      const y = foot(x) - 4 * t * (1 - t) * rand() * 70
      disc(c, x + (rand() - .5) * t * 60, y, .4 + rand())
    }
  }
  const ripple = sequence(984)
  for (let i = 0; i < bubbles * .68; i++) {
    const t = (ripple() + time * (.35 + ripple() * .58)) % 1
    const x = 154 + ripple() * 318
    const y = 261 + ripple() * 42
    const r = 2 + ripple() * 18
    c.globalAlpha = (1 - t) * (.64 + light * .36)
    c.beginPath()
    c.ellipse(x, y, r * t, r * t * .3, 0, 0, tau)
    c.stroke()
    c.fillStyle = '#f3fffe'
    disc(c, x, y - t * 29, 1 + ripple() * 2)
  }
}
