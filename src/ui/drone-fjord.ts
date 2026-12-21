// A still plate behind the two moving pitch markers. All the grain, stars and
// rock are drawn once, using a local sequence independent of the audio engine.
type Ink = CanvasRenderingContext2D
const width = 900
const height = 560
const shore = 442
const tau = Math.PI * 2

function random(seed: number) {
  return () => {
    seed = 16807 * seed % 2147483647
    return seed / 2147483647
  }
}

function sky(c: Ink) {
  const rand = random(457)
  const dusk = c.createLinearGradient(0, 0, 0, shore)
  dusk.addColorStop(0, '#060b1c')
  dusk.addColorStop(.29, '#112141')
  dusk.addColorStop(.58, '#294075')
  dusk.addColorStop(.77, '#865986')
  dusk.addColorStop(.87, '#e58882')
  dusk.addColorStop(.94, '#ffc292')
  dusk.addColorStop(1, '#ffe8bb')
  c.fillStyle = dusk
  c.fillRect(0, 0, width, shore)
  // Ribbons of light fold back over one another. Draw each as a curtain of
  // fine, slightly slanted rays, tapering into the night sky.
  const veil = document.createElement('canvas')
  veil.width = 540
  veil.height = 266
  const ink = veil.getContext('2d')
  if (!ink) return
  ink.scale(.6, .6)
  ink.globalCompositeOperation = 'lighter'
  for (const band of [0, 1]) {
    for (let x = -60; x < width + 90; x += 4) {
      const p = x / width
      const w = Math.sin(10 * p + band * 2.1) * Math.cos(3 * p - 2)
      const rim = 205 + w * 68 + Math.sin(18 * p + band) * 16 + band * 49 - 34 * p
      const top = rim - 135 - rand() * 68 - 48 * w
      const fall = ink.createLinearGradient(x, top, x, rim + 25)
      fall.addColorStop(0, '#6b6fff00')
      fall.addColorStop(.51, band ? '#7451b846' : '#4a66ed45')
      fall.addColorStop(.85, band ? '#78eaa899' : '#22cabfae')
      fall.addColorStop(.89, band ? '#84ffd690' : '#48efd77a')
      fall.addColorStop(1, '#28a5cc00')
      ink.globalAlpha = (.19 + .32 * rand()) * (.62 + .30 * Math.sin(12 * p + band) + .08 * Math.sin(88 * p))
      ink.strokeStyle = fall
      ink.lineWidth = 9.8
      ink.beginPath()
      ink.moveTo(x + 40 - 88 * p, top)
      ink.lineTo(x, rim + 25)
      ink.stroke()
    }
  }
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.drawImage(veil, 0, 0, width, shore)
  for (let i = 0; i < 1800; i++) {
    const x = rand() * width, y = rand() * 355
    const r = .25 + 1.35 * rand() ** 8
    c.fillStyle = i % 3 ? '#d3fff3' : '#ffd9b4'
    c.globalAlpha = (.2 + rand() * .72) * (1 - y / 450)
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
    if (r > 1.5) {
      c.fillRect(x - 4, y - .35, 8, .7)
      c.fillRect(x - .35, y - 4, .7, 8)
      const glow = c.createRadialGradient(x, y, 0, x, y, 11)
      glow.addColorStop(0, '#bcf2ff9f')
      glow.addColorStop(1, '#73baff00')
      c.fillStyle = glow
      c.fillRect(x - 11, y - 11, 22, 22)
    }
  }
  c.restore()
}

function mountains(c: Ink) {
  const rand = random(637)
  function ridge(heights: number[], rock: string, ice: string, light: number) {
    // Displace the skyline at successively shorter wavelengths. Each facet
    // faces either the pale horizon or the shaded side of the ridge.
    let points = heights
    for (let d = 18; points.length < width; d *= .61) {
      const next: number[] = []
      let last = 0
      for (const y of points) {
        if (next.length) next.push((last + y) * .5 + d * (rand() - .5))
        next.push(y)
        last = y
      }
      points = next
    }
    const dx = width / (points.length - 1)
    c.fillStyle = rock
    c.beginPath()
    c.moveTo(0, shore)
    for (const [i, y] of points.entries()) c.lineTo(i * dx, y)
    c.lineTo(width, shore)
    c.fill()
    c.fillStyle = ice
    for (const [i, y] of points.entries()) {
      const previous = points[i - 2]
      if (previous === undefined || i % 2) continue
      const x = i * dx
      const lit = x < width / 2 ? y > previous : y < previous
      if (!lit && rand() < .7) continue
      const h = Math.min(shore - y, (3 + rand() ** 2 * light) * (lit ? 1 : .35))
      c.globalAlpha = .16 + rand() * .68
      c.beginPath()
      c.moveTo(x - 2 * dx, previous)
      c.lineTo(x, y)
      c.lineTo(x - h * .25, y + h * .5)
      c.lineTo(x - h * .57, y + h)
      c.lineTo(x - h * .32, y + h * .39)
      c.fill()
    }
    c.globalAlpha = 1
  }
  ridge([335, 303, 347, 320, 359, 348, 394, 375, 400, 380, 385, 363, 320, 371, 352, 322, 351], '#a46687', '#fad1b6', 46)
  ridge([327, 348, 285, 342, 356, 311, 370, 392, 418, 398, 401, 373, 381, 304, 339, 268, 295], '#534478', '#eca5a5', 85)
  ridge([277, 341, 365, 341, 391, 404, 411, 427, 432, 416, 421, 389, 359, 374, 348, 334, 300], '#272958', '#8276af', 56)
  ridge([349, 370, 359, 415, 421, 434, 449, 454, 463, 459, 448, 438, 400, 395, 382, 370, 352], '#101934', '#584674', 34)
}

// Print ice-fed ribbons into the mountain plate before taking the lake
// reflection. Keep the interactive sky and the waterline readouts clear.
function cataract(c: Ink, x: number, y: number, w: number, drift: number) {
  const rand = random(x)
  const height = shore - y
  c.save()
  c.translate(x, y)
  const glow = c.createLinearGradient(0, 0, 0, height)
  glow.addColorStop(0, '#fbcbbe')
  glow.addColorStop(.32, '#babdf0')
  glow.addColorStop(.84, '#6987c6')
  glow.addColorStop(1, '#e4d4dc')
  c.strokeStyle = glow
  for (let i = 0; i < w * 1.5; i++) {
    const dx = (rand() - .5) * w
    const lip = dx * .72
    c.globalAlpha = .16 + rand() * .48
    c.lineWidth = .4 + rand() * 1.4
    c.beginPath()
    c.moveTo(lip, rand() * 6)
    c.bezierCurveTo(lip, height * .48, dx + drift * .6, height * .61,
      dx * 1.7 + drift, height - rand() * 3)
    c.stroke()
  }
  c.fillStyle = glow
  for (let i = 0; i < 75; i++) {
    c.globalAlpha = rand() * .45
    const u = rand() - .5
    c.fillRect(u * w * 3 + drift, height - (1 - Math.abs(u)) * rand() * 11, 1 + rand() * 4, 1.7)
  }
  c.restore()
}

function lake(c: Ink) {
  const rand = random(787)
  // Sample each reflected strip above the waterline. Keep the horizon
  // straight while the lower reflection breaks into progressively larger waves.
  const scale = c.canvas.width / width
  // Copy the ridge once. Sampling from the destination canvas directly
  // can force the browser to snapshot the entire picture for each ripple.
  const reflection = document.createElement('canvas')
  reflection.width = c.canvas.width
  reflection.height = 224 * scale
  reflection.getContext('2d')?.drawImage(c.canvas, 0, reflection.height - shore * scale)
  for (let y = 0; y < height - shore; y += .5) {
    const source = reflection.height - (y * 1.8 + rand() * 3) * scale
    const dx = (.5 - rand()) * (2 + y / 2)
    c.drawImage(reflection, 0, source, reflection.width, 2, dx, shore + y, width, 1.2)
  }
  const shade = c.createLinearGradient(0, shore, 0, height)
  shade.addColorStop(0, '#383a712d')
  shade.addColorStop(1, '#050a1ee3')
  c.fillStyle = shade
  c.fillRect(0, shore, width, height - shore)
  for (let i = 0; i < 900; i++) {
    const x = rand() * width, y = rand()
    c.fillStyle = Math.abs(x - 450) < rand() * 95 ? '#ffba9d8a' : i % 2 ? '#a190da54' : '#14163288'
    c.fillRect(x, shore + y * 116, 2 + rand() * (9 + y * 54), .3 + rand() * .9)
  }
  // Forested headlands frame the water.
  for (const side of [0, 1]) {
    c.save()
    if (side) {
      c.translate(width, 33)
      c.scale(-1.16, 1)
    }
    c.fillStyle = '#070e1d'
    c.beginPath()
    c.moveTo(0, height)
    c.lineTo(0, 382)
    c.lineTo(202, 477)
    c.lineTo(239, 482)
    c.lineTo(18, 508)
    c.lineTo(133, height)
    c.fill()
    for (let i = 0; i < 130; i++) {
      const x = rand() * 201, y = 387 + x * .47
      const h = (4 + rand() ** 2 * 71) * (1 - x / 204)
      c.fillRect(x, y - h, 1.3, h)
      for (let b = 0; b < 6; b++) {
        const tip = y - h + h * b * .12
        const r = h * (.035 + .012 * b)
        c.beginPath()
        c.moveTo(x, tip)
        c.lineTo(x + r, tip + h * .28)
        c.lineTo(x - r, tip + h * .28)
        c.fill()
      }
    }
    c.restore()
  }
}

export function paintFjord(canvas: HTMLCanvasElement) {
  canvas.width = width * 1.5
  canvas.height = height * 1.5
  const c = canvas.getContext('2d')
  if (!c) return
  c.scale(1.5, 1.5)
  sky(c)
  mountains(c)
  cataract(c, 126, 368, 25, 17)
  cataract(c, 149, 374, 8, 13)
  cataract(c, 707, 384, 18, -8)
  lake(c)
}
