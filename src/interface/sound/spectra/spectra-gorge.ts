/** One original landscape plate, seen close up in the nameplate and
 * through smoked glass under the scale. Nothing here animates. */
export function paintGorge(canvas: HTMLCanvasElement, banner: HTMLCanvasElement) {
  const w = 920, h = 304
  canvas.width = banner.width = w * 2
  canvas.height = banner.height = h * 2
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  let seed = 817
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function wash(top: number, bottom: number, ...stops: string[]) {
    const gradient = c.createLinearGradient(0, top, 0, bottom)
    for (const [i, stop] of stops.entries()) gradient.addColorStop(i / (stops.length - 1), stop)
    return gradient
  }
  function oval(x: number, y: number, a: number, b: number, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, a, b, angle, 0, Math.PI * 2)
    c.fill()
  }
  function pine(x: number, y: number, size: number) {
    c.fillRect(x - size * .014, y - size, size * .028, size)
    c.beginPath()
    for (const side of [-1, 1]) {
      c.moveTo(x, y - size)
      for (let i = 1; i < 16; i++) {
        const t = i / 16, r = side * size * (.02 + t * .16) * (.55 + .55 * rand())
        const v = y + size * (.87 * t - 1)
        c.lineTo(x + r * .54, v - size * .08)
        c.lineTo(x + r * .74, v - size * .018)
        c.lineTo(x + r, v + size * .02 * rand())
        c.lineTo(x + r * .42, v - size * .007)
      }
      c.lineTo(x, y - size * .15)
    }
    c.fill()
  }

  c.fillStyle = wash(0, 155, '#53a196', '#ffcc7b', '#ffebb4')
  c.fillRect(0, 0, w, h)
  const light = c.createRadialGradient(518, 67, 0, 518, 67, 217)
  for (const [p, color] of [[0,'#fffedd'], [.126,'#fff5bd'], [.13,'#ffbb49'], [.38,'#ffb646b5'], [1,'#ffebbd00']] as const)
    light.addColorStop(p, color)
  c.fillStyle = light
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fff2bd77'
  for (let i = 0; i < 63; i++) oval(265 + rand() * 432, rand() * 124, rand() * 73, rand() * 1.6, -.03)
  c.fillStyle = wash(42, 146, '#9e9369', '#f0bd74')
  c.fill(new Path2D('M100 46L360 8L415 52L441 67L458 66L488 91L530 104L566 78L581 63L610 53L671 5L890 60V160H100Z'))
  c.fillStyle = '#ffda84a0'
  c.fill(new Path2D('M441 67L458 66L488 91L467 79L462 79L452 73L425 64Z M581 63L626 35L602 57L587 62L577 73L560 88Z'))
  // Small silhouettes in the gap between ridges.
  c.strokeStyle = '#4f5340'
  c.lineWidth = 1.35
  for (const [x, y, r] of [[458,37,8],[472,28,5],[480,43,4]] as const) {
    c.beginPath()
    c.moveTo(x - r, y - r * .36)
    c.quadraticCurveTo(x - 2, y - r * .35, x, y + r * .23)
    c.quadraticCurveTo(x + 1, y - r * .42, x + r, y - r * .61)
    c.stroke()
  }

  function ridge(crest: (x: number) => number, color: string | CanvasGradient, trees: number) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 2) c.lineTo(x, crest(x) - rand() * 3)
    c.lineTo(w, h)
    c.fill()
    for (let x = 0; x < w; x += 1 + rand() * trees * .24)
      pine(x, crest(x) + 2, trees * (.3 + rand() ** 2))
  }
  ridge(x => 118 - Math.abs(x - 493) * .35 + 9 * Math.sin(x * .046),
    wash(32, 148, '#466659', '#adad70', '#ffda8c'), 13)
  ridge(x => 156 - Math.abs(x - 502) * .44 + 9 * Math.sin(x * .032),
    wash(67, 184, '#29584e', '#528474', '#cdd894'), 23)
  const lip = (x: number) => 108 - (x - 585) * .24 + 5 * Math.sin(x / 12) + Math.cos(x / 4)
  ridge(x => Math.min(206 - Math.abs(x - 506) * .38, lip(x) + 2),
    wash(32, 230, '#123e37', '#2c6853', '#275961', '#6daba1'), 32)
  for (let x = 480; x < w; x += rand() * 8 + 1) {
    const y = lip(x)
    c.fillStyle = rand() < .5 ? '#193c3d95' : '#0d292c78'
    c.fillRect(x, y + 1, rand() * 12, rand() * (230 - y))
    c.fillStyle = '#83a3489a'
    for (let j = 0; j < 11; j++) oval(x + rand() * 9, y + rand() ** 3 * 37 - 5, rand() * 4, rand() * 3)
  }
  c.fillStyle = wash(223, h, '#89d9bc', '#3c9488', '#125565', '#0b3540')
  c.fillRect(0, 223, w, h - 223)
  for (let j = 0; j < 470; j++) {
    const y = 223 + rand() * 93
    c.fillStyle = rand() < .45 ? '#b1eac443' : '#19464960'
    oval(330 + rand() * 545, y, rand() * 29, rand() * .86)
  }
  // Sheets of water split into threads over a stepped basalt face.
  for (const [x, width] of [[487,4],[511,11],[530,2],[550,3],[565,5],[593,36],
    [631,17],[653,7],[660,22],[691,8],[721,5],[750,19],[780,4],[814,15]] as const) {
    const y = lip(x + width / 2), length = 225 - y
    const fall = wash(y, 229, '#f9fbd5', '#aff6d8', '#89f1e2', '#9de6cd')
    c.fillStyle = fall
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x - 11, y + 10, x - 3, 188, x - 18, 225)
    c.lineTo(x + width - 7, 225)
    c.bezierCurveTo(x + width - 10, 186, x + width + 6, y + 7, x + width, y)
    c.fill()
    for (let i = 0; i < width * 2; i++) {
      const u = x + rand() * width, drop = rand() * .72
      c.lineWidth = .25 + rand() * 2
      c.strokeStyle = rand() < .5 ? '#ffffd9cc' : '#23899750'
      c.beginPath()
      c.moveTo(u, y + drop * length)
      c.quadraticCurveTo(u - 1, y + (.18 + drop) * length, u - rand() * 10, y + (drop + .3) * length)
      c.stroke()
    }
    c.fillStyle = '#e9ffcc24'
    for (let i = 0; i < 23; i++) oval(x - 5 + rand() * width, 213 + rand() * 21, rand() * 31, rand() * 11)
    c.fillStyle = '#ebffea99'
    for (let i = 0; i < 97; i++) oval(x + rand() * (width + 25) - 27, 227 - rand() ** 2 * 42, rand() * 1.1, rand())
  }
  // Shafts over the spray, reflected light and forested headlands.
  c.fillStyle = wash(64, 244, '#ffde8b70', '#ffdf8f04')
  c.fill(new Path2D('M491 67L517 71L371 239L293 236Z M527 71L535 65L479 236L425 236Z'))
  c.fillStyle = '#d6fff084'
  for (let i = 0; i < 78; i++) oval(445 + rand() * 288, 225 + rand() ** 2 * 51, 2 + rand() * 19, rand() * .84)
  for (const [x, y, r] of [[507,240,31],[545,241,14],[624,273,30],[593,278,14],[410,285,60]] as const) {
    c.fillStyle = '#a3e3c972'
    oval(x, y + .4, 1.48 * r, 2.1)
    c.fillStyle = '#173c37'
    oval(x, y - 3, r, r * .23)
    c.fillStyle = '#77995c'
    oval(x - r * .28, y - 4 - r * .14, r * .62, r * .078, -.06)
  }
  ridge(x => 296 - Math.abs(x - 521) * .44 + 14 * Math.sin(x * .04),
    wash(31, h, '#123a35', '#29654d', '#164843', '#0a2c2d'), 55)
  ridge(x => 353 - Math.abs(x - 560) * .64 + 12 * Math.sin(x * .04),
    wash(17, h, '#082b2c', '#103c35', '#051f22'), 87)
  c.fillStyle = '#061d21'
  pine(338, 268, 191)
  pine(384, 268, 125)
  pine(834, 242, 197)
  pine(863, 218, 263)
  for (let i = 0; i < 52; i++) {
    const x = rand() < .5 ? 330 + 163 * rand() : 736 + 181 * rand()
    const y = 306 - rand() * 48
    c.fillStyle = rand() < .48 ? '#39765d' : '#061e1d'
    const f = (x < 520 ? 1 : -1) * (.6 + rand() * .6)
    for (let j = 0; j < 9; j++) {
      oval(x + j * 3 * f, y - j * 4, (11 - j) * .83, (12 - j) * .25, -.3 * f)
      oval(x + j * 3 * f - f * 7, y - j * 4 - 7, (11 - j) * 1.1, (12 - j) * .24, f * 1.24)
    }
  }
  banner.getContext('2d')!.drawImage(canvas, 0, 0)
}
