import { brush, mix, type Brush, type Point, type Surface } from '@waterfallsim/studio/ui/plate-brush'
import { local, path } from '@calastudio/sdk/coast'

function citrusLeaf(p: Brush, x: number, y: number, length: number, angle: number, dark = false) {
  const { c, rand, choose } = p
  local(c, x, y, length / 70, () => {
    c.rotate(angle)
    c.scale(1, rand(0.65, 1.24))
    const a = dark
      ? choose(['#0d4040', '#11504b', '#224f38'])
      : choose(['#176351', '#39764b', '#5e8c39', '#4a8537'])
    const b = dark
      ? choose(['#195049', '#1e604c', '#326f44'])
      : choose(['#438641', '#81a547', '#a1ae48', '#6b9944'])
    path(c, 'M0 0 Q20 -26 70 0 Q31 26 0 0', a)
    path(c, 'M0 0 Q20 -26 70 0 Q41 -1 0 0', b)
    path(c, 'M-3 1 Q20 -4 62 0', null, dark ? '#92a0518a' : '#cadd77ae', 1)
    if (rand(0, 1) > 0.42) path(c, 'M7 -2 Q22 -16 48 -7 Q26 -10 7 -2', '#f4e68b3f')
  })
}

function lemon(p: Brush, x: number, y: number, size: number, angle: number) {
  const { c, rad, dot, rand } = p
  local(c, x, y, size / 29, () => {
    c.rotate(angle)
    path(
      c,
      'M0 -34 C-8 -31 -24 -28 -25 -4 Q-27 22 -7 28 Q-4 29 -1 34 Q4 31 7 28 C20 20 26 10 24 -7Q23 -29 4 -31Z',
      rad(-13, -15, 47, '#fff59c', '#ffd440', '#f8a00e', '#c45b1e'),
      '#c77719',
      0.7,
    )
    path(c, 'M-19 -7 Q-18 -22 -6 -23Q-15 -15 -19 -7', '#fffce2a1')
    path(c, 'M-10 -30 L0 -35 8 -32 2 -30 3 -27 -1 -29 -6 -24 -4 -30Z', '#537128')
    for (let i = 0; i < 13; i++) dot(rand(-16, 17), rand(-15, 14), rand(0.25, 0.85), '#ce710e66')
  })
}

function pot(p: Brush, x: number, y: number, k: number, blue = false) {
  const { c, lin, dot, soft } = p
  local(c, x, y, k, () => {
    soft(0, 0, 156, 22, '#472620b0')
    dot(0, -1, 58, '#61412d', 8)
    const body = blue
      ? lin(-96, 0, 96, 0, '#143e58', '#5693a5', '#2a607e', '#153b52', '#102a47')
      : lin(-96, 0, 96, 0, '#97442f', '#e27b4b', '#f7a765', '#d96739', '#983929', '#77392f')
    path(
      c,
      'M-50 -5 Q-55 -21 -73 -45 C-103 -88 -105 -125 -63 -157 L-70 -181 H70 L63 -157 C105 -125 103 -88 73 -45 Q55 -21 50 -5 Q0 5 -50 -5Z',
      body,
    )
    path(
      c,
      'M-80 -130 Q0 -110 80 -130 M-87 -118 Q0 -98 87 -118 M-78 -61 Q0 -41 78 -61 M-60 -27 Q0 -14 60 -27',
      null,
      blue ? '#d7e6cfbb' : '#742c218a',
      3,
    )
    path(c, 'M-80 -106 Q0 -86 80 -106 M-73 -57 Q0 -37 73 -57', null, '#fff2cb70', 1.5)
    path(c, 'M-78 -153 C-113 -176 -127 -134 -90 -109 M79 -155 C113 -177 126 -134 90 -107', null, body, 13)
    path(c, 'M-74 -177 Q-81 -194 -69 -198 Q0 -207 69 -198 Q81 -192 74 -177 Q0 -162 -74 -177Z', body)
    dot(0, -194, 75, '#ffbf7e', 10)
    dot(0, -193, 68, blue ? '#0d2033' : '#592617', 7)
    path(c, 'M-67 -172 Q0 -161 66 -172 L63 -157 Q20 -145 -64 -164Z', '#55251b73')
    path(c, 'M-78 -78 Q-94 -113 -59 -145 Q-77 -114 -78 -78', '#fff7e837')
    for (let i = 0; i < 170; i++) {
      const b = p.rand(-152, -28)
      const a = Math.sqrt(1 - ((b + 95) / 108) ** 2) * 78
      dot(p.rand(-a, a), b, p.rand(0.2, 1.6), i % 3 ? '#873b243d' : '#ffdca43b')
    }
  })
}

function branch(p: Brush, a: Point, b: Point, sag: number, width: number) {
  const [x, y] = a,
    [u, v] = b
  const d = `M${x} ${y}Q${(x + u) * 0.5 + sag} ${(y + v) * 0.5} ${u} ${v}`
  path(p.c, d, null, width > 10 ? '#573a2a' : '#455636', width)
  if (width > 4) path(p.c, d, null, '#aa713f', width * 0.31)
}

export function lemonTree(c: Surface, x: number, y: number, k: number) {
  const p = brush(c, 3393)
  const { rand, rnd, dot } = p
  local(c, x, y, k, () => {
    pot(p, 0, 0, 1.02)
    path(c, 'M-21 -194 C37 -335 -68 -373 -8 -512 Q-39 -396 29 -330 L8 -196Z', '#533e2e')
    path(c, 'M-14 -194 C18 -290 -49 -364 -14 -465', null, '#9f6f36', 7)
    const canopy: Point[] = [
      [-147, -395],
      [-68, -344],
      [38, -364],
      [136, -366],
      [196, -436],
      [-132, -486],
      [-89, -535],
      [45, -471],
      [120, -491],
      [168, -555],
      [-58, -600],
      [44, -629],
      [78, -563],
      [3, -709],
      [-17, -566],
      [10, -430],
    ]
    for (const [i, end] of canopy.entries()) {
      branch(p, [-5, i < 6 ? -317 : -418], end, rand(-56, 54), rand(4, 11))
      dot(...end, rand(45, 72), '#214d3a', rand(26, 50), rand(-0.7, 0.7))
    }
    const fruit: Point[] = []
    for (const [x, y] of canopy) {
      for (let n = 0; n < 28; n++) {
        const a = rand(0, 6.28)
        const u = x + Math.cos(a) * rand(11, 58),
          v = y + Math.sin(a) * rand(11, 54)
        citrusLeaf(p, u, v, rand(35, 73), a * 0.82 + 0.56, n < 20 || u > 73)
      }
      const u = x + rand(-56, 55),
        v = y + rand(-43, 56)
      if (rnd() > 0.1) fruit.push([u, v])
    }
    for (const [x, y] of fruit) {
      branch(p, [x + 8, y - 56], [x, y], 12, 2)
      lemon(p, x, y, rand(23, 36), rand(-0.63, 0.63))
      citrusLeaf(p, x, y - 32, rand(33, 65), rand(0, 6.28))
    }
    for (let i = 0; i < 6; i++) citrusLeaf(p, 2, -287, rand(43, 66), rand(0, 6.28))
  })
}

function flower(p: Brush, x: number, y: number, r: number) {
  const { c, choose, dot, rand } = p
  local(c, x, y, r / 14, () => {
    c.rotate(rand(0, Math.PI))
    for (let i = 0; i < 3; i++) {
      c.rotate((Math.PI * 2) / 3)
      const main = choose(['#d82668', '#d43e75', '#f05d78', '#b5175b', '#cb1769', '#f78281'])
      path(c, 'M0 0Q-9 -7 0 -16Q10 -10 0 0Z', main)
      path(c, 'M0 0 Q1 -3 -1 -12 Q6 -9 0 0', '#ffb78d86')
    }
    dot(0, 0, 1.62, '#ffe2b7')
  })
}
export function bougainvillea(c: Surface, x: number, y: number, k: number, flip = false) {
  const p = brush(c, flip ? 319 : 937)
  const { rand, rnd } = p
  local(c, x, y, k, () => {
    if (flip) c.scale(-1, 1)
    for (let b = 0; b < 6; b++) {
      const x = rand(150, 520),
        y = rand(7, 130)
      branch(p, [0, 0], [x, y], rand(21, 88), rand(5, 12))
      for (let i = 0; i < 44; i++) {
        const u = rnd(),
          a = x * u,
          b = y * u + rand(-25, 30) + Math.sin(u * Math.PI) * 30
        citrusLeaf(p, a, b, rand(39, 73), rand(-1, 3.4), rnd() > 0.53)
      }
    }
    const pendant: [number, number][] = Array.from({ length: 11 }, (_, i) => [
      i * 40 + rand(-20, 20),
      rand(55, 240) * (1 - i * 0.048),
    ])
    for (const [x, v] of pendant) {
      path(c, `M${x} 50 Q${x - 37} ${v * 0.9} ${x} ${v}`, null, '#466138', 2.6)
      for (let n = 0; n < 20; n++) {
        const y = rand(18, v)
        citrusLeaf(p, x + rand(-21, 2), y, rand(22, 46), rand(0.1, 3.1), rnd() > 0.65)
      }
    }
    for (const [x, v] of pendant) {
      for (let i = 0; i < 12; i++) {
        const a = x + rand(-40, 30),
          b = rand(0, v)
        if (rnd() < 0.18) continue
        for (let j = 0; j < 6; j++) {
          flower(p, a + rand(-18, 17), b + rand(-10, 35), rand(8, 22))
        }
      }
    }
  })
}

export function agave(c: Surface, x: number, y: number, k: number, blue = false) {
  const p = brush(c, blue ? 943 : 523)
  const { lin, rand, choose } = p
  local(c, x, y, k, () => {
    pot(p, 0, 0, 0.69, blue)
    for (let i = 0; i < 21; i++) {
      const angle = rand(-1.38, 1.33)
      const j = rand(0.65, 1.35) * (1.16 - 0.026 * i)
      local(c, rand(-19, 20), -129, j, () => {
        c.rotate(angle)
        const tint = choose(['#247363', '#459a77', '#3b8c7c', '#328080', '#5b986a'])
        path(
          c,
          'M0 0 Q-25 -30 -27 -114 Q-24 -155 0 -246 Q23 -155 16 -94 Q17 -50 0 0',
          lin(-18, -120, 15, -135, '#497557', tint, '#1e5e54'),
          '#e6ca6799',
          2,
        )
        path(c, 'M-2 -3 Q-18 -115 0 -246 Q-4 -63 -2 -3', '#a6cc8866')
      })
    }
  })
}

/** Leaf silhouettes cast by the arbor outside the view. */
export function arbor(c: Surface, w: number, h: number, start: number) {
  const { rand, rnd, dot, segment } = brush(c, 441)
  c.save()
  c.globalAlpha *= 0.72
  for (let i = 0; i < 14; i++) {
    const v = rand(0, h * 0.42)
    const u = rand(start, w * 1.09)
    segment(w + 28, 0, u, v, '#43253b19', rand(3, 9))
    for (let j = 0; j < 24; j++) {
      const t = rnd()
      dot(
        mix(u, w, t) + rand(-44, 36),
        mix(v, 0, t) + rand(-41, 43),
        rand(20, 52),
        '#3015311b',
        rand(6, 18),
        rand(-1.5, 1.5),
      )
    }
  }
  c.restore()
}
