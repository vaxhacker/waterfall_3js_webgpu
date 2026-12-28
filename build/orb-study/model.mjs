import { Vector3 } from 'three'

// Keep the same ModelKit, geometry helpers and palette as the live pavilion.
export function orbStudyModel(m, w, layout, { move, turn, surface, tau, slate, limestone, brass, lapis, plaster }) {
  function post(x, z, height) {
    const [base, shaft, cap, lip, top] = w.layers
    m.group(move(x, 0, z).scale(new Vector3(w.scale[0] * girth, w.scale[1] * height, w.scale[2] * girth)), () => {
      m.box(base, w.sizes[0], slate)
      m.column(shaft, w.radius, w.radius, w.height, limestone, 0, 20)
      m.group(move(...cap), () => m.add(surface(w.capital), brass))
      m.box(lip, w.sizes[1], brass)
      m.box(top, w.sizes[2], slate)
    })
  }

  function bay(x, y, z, span = 1, alongZ = false) {
    m.group(move(x, y, z).scale(new Vector3(alongZ ? 1 : span, span, alongZ ? span : 1)), () => {
      for (let i = 0; i < 4; i++) {
        m.group(turn(i * tau / 4), () => {
          m.add(surface(w.vault), lapis)
          m.group(move(...w.inset), () => m.add(surface(w.rib), brass))
        })
      }
    })
  }

  // The course model is intended to be walked through. Shorten the
  // outer bays to keep its footprint within the 4:3 title shot.
  const wings = layout !== 'bay'
  const cross = layout === 'cross'
  // Leave a clear radius of 1.38 around the rotating rings at full size.
  const girth = wings ? .77 : 1
  const span = cross ? .27 : .38
  const scale = new Vector3(cross ? 1.12 : wings ? .94 : 1.23, .97, cross ? 1.12 : 1.23)
  const reach = cross ? 1.75 : 1.4
  const width = cross ? 1.75 : wings ? 2.08 : 1.4
  m.group(move(0, .46, 0).scale(scale), () => {
    m.box([0, -.8, 0], [width * 2, 1.6, reach * 2], slate)
    m.box([0, -.105, 0], [width * 2 + .018, .035, reach * 2 + .018], brass)
    for (const [x, y, z] of w.bays) {
      if (!x && !z) bay(x, y, z)
      else if ((wings && x) || (cross && z)) {
        bay(Math.sign(x) * (1 + span), y * .72, Math.sign(z) * (1 + span), span, !!z)
      }
    }
    for (const [x, , z] of w.posts) {
      if (Math.abs(x) === 1 && Math.abs(z) === 1) post(x, z, 1)
      else if (wings && Math.abs(x) === 3) post(Math.sign(x) * (1 + 2 * span), z, .72)
      else if (cross && Math.abs(z) === 3) post(x, Math.sign(z) * (1 + 2 * span), .72)
    }
    for (const side of [-1, 1]) {
      const x = side * width * .94
      m.box([x, .026, 0], [.064, .05, 2.02], brass)
    }
  })
  for (let i = 0; i < 4; i++) {
    const edge = reach * scale.z + .11 + i * .22
    const width = 1.46 + i * .14
    const y = .37 - .103 * i
    m.box([0, y - .45, edge], [width, .9, .22], slate)
    m.box([0, y, edge], [width + .015, .029, .22], plaster)
    m.box([0, y - .017, edge + .11], [width, .025, .018], brass)
  }
}
