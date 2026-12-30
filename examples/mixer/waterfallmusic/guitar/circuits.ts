// Family order: 5E3, AB763, AC30 Top Boost, late 1959 Super Lead.
// These surrounding voicings and interstage gains are design choices.
export const voicings = [
  { inputHz: 38, presenceHz: 2150, resonanceHz: 97, drive: 2.4 },
  { inputHz: 52, presenceHz: 3250, resonanceHz: 83, drive: 1.7 },
  { inputHz: 87, presenceHz: 2850, resonanceHz: 91, drive: 2.5 },
  { inputHz: 110, presenceHz: 1950, resonanceHz: 112, drive: 3 },
] as const

/** Compile a loaded RC network once per patch. A capacitor from a to b
 * draws g * (Va - Vb - h) with trapezoidal conductance g = 2 f C. The
 * four right-hand sides solve for the input and three history voltages.
 * Each tick then needs just one four-by-four matrix times a vector. */
export function vintageTone(rate: number, family: number, bass: number, middle: number, treble: number) {
  const ground = -1,
    source = 0,
    out = 1,
    bright = 2,
    low = 3,
    mid = 4,
    slope = 5
  const nodes = family === 0 ? 5 : 6
  const rows = Array.from({ length: nodes }, () => new Float64Array(nodes + 4))
  const caps: [number, number][] = []
  function stamp(a: number, b: number, g: number) {
    const u = rows[a]!
    u[a] = u[a]! + g
    if (b === ground) return
    const v = rows[b]!
    u[b] = u[b]! - g
    v[a] = v[a]! - g
    v[b] = v[b]! + g
  }
  function resistor(a: number, b: number, ohms: number) {
    // Leave a small contact resistance at the ends of a pot's travel.
    stamp(a, b, 1 / Math.max(10, ohms))
  }
  function capacitor(a: number, b: number, farads: number) {
    const g = 2 * rate * farads
    const col = nodes + caps.push([a, b])
    stamp(a, b, g)
    rows[a]![col] = g
    if (b !== ground) rows[b]![col] = -g
  }
  // Norton equivalent. Plate source on the two US models, low-impedance
  // cathode follower on the two British ones.
  const sourceR = family === 0 ? 24000 : family === 1 ? 38000 : 650
  resistor(source, ground, sourceR)
  rows[source]![nodes] = 1 / sourceR
  const b = bass * bass // approximate audio taper
  if (family === 0) {
    // 5E3 bright channel. The signal goes to the volume wiper. A 500 pF
    // bypass and a 5 nF shunt meet at opposite ends of the Tone control.
    // Treble is Tone. Bass varies the coupling capacitor up to 100 nF,
    // Middle varies the loading from the unused channel. Both are extensions.
    capacitor(source, low, 100e-9 * 100 ** (bass - 1))
    resistor(low, ground, 550000)
    resistor(low, out, 450000)
    capacitor(low, bright, 500e-12)
    resistor(bright, out, 1e6 * (1 - treble))
    resistor(out, mid, 1e6 * treble)
    capacitor(mid, ground, 5e-9)
    resistor(out, ground, 100000 + 900000 * middle)
  } else {
    const vox = family === 2,
      lead = family === 3
    const pot = vox ? 1e6 : 250000
    const t = lead ? treble : treble * treble
    resistor(source, slope, lead ? 33000 : 100000)
    capacitor(source, bright, vox ? 50e-12 : lead ? 500e-12 : 250e-12)
    resistor(bright, out, pot * (1 - t))
    resistor(out, low, pot * t)
    resistor(out, ground, vox ? 440000 : 1e6)
    capacitor(slope, low, family === 1 ? 100e-9 : 22e-9)
    capacitor(slope, mid, family === 1 ? 47e-9 : 22e-9)
    if (vox) {
      // OS/010 grounds the far lug. Middle extends the fixed 10 kΩ foot.
      resistor(low, mid, b * 1e6)
      resistor(mid, ground, (1 - b) * 1e6)
      resistor(mid, ground, 10000 * 4 ** (2 * middle - 1))
    } else if (lead) {
      // The mid cap meets the wiper. Bass sees the entire 25 kΩ track.
      resistor(low, mid, b * 1e6 + (1 - middle) * 25000)
      resistor(mid, ground, middle * 25000)
    } else {
      // AB763 with a Mid knob. Bass and Mid are both rheostats.
      resistor(low, mid, b * 250000)
      resistor(mid, ground, middle * middle * 10000)
    }
  }

  // Positive definite nodal conductance matrix from the grounded network.
  for (let i = 0; i < nodes; i++) {
    const pivot = rows[i]!,
      scale = 1 / pivot[i]!
    for (let j = i + 1; j < pivot.length; j++) pivot[j] = pivot[j]! * scale
    for (let k = 0; k < nodes; k++) {
      if (k === i) continue
      const row = rows[k]!,
        factor = row[i]!
      for (let j = i + 1; j < row.length; j++) row[j] = row[j]! - factor * pivot[j]!
    }
  }
  // Constant recovery gain preserves the level changes from moving a pot.
  const gain = [1.9, 5.5, 5, 2.4][family]!
  const output = rows[out]!.slice(nodes)
  const state = caps.map(([a, b], i) => {
    const h = rows[a]!.slice(nodes)
    for (let j = 0; j < 4; j++) h[j] = 2 * (h[j]! - (b === ground ? 0 : rows[b]![nodes + j]!))
    h[i + 1] = h[i + 1]! - 1
    return h
  })
  let u = 0,
    v = 0,
    w = 0
  function dot(row: Float64Array, x: number) {
    return row[0]! * x + row[1]! * u + row[2]! * v + row[3]! * w
  }
  function tick(x: number) {
    const y = dot(output, x)
    const nextU = dot(state[0]!, x),
      nextV = dot(state[1]!, x)
    w = dot(state[2]!, x)
    u = nextU
    v = nextV
    return gain * y
  }
  return { tick }
}
