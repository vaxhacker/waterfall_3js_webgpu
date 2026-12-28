// Original two-bar takes. Each strip is a complete stereo slice with the
// preceding hit's release left on its own strip. The tails can overlap at
// any tempo. Printed at 24 kHz for the rounded top of a phrase sampler.
export const printRate = 24000
const takes = [
  [
    '9--- --4- --8- ---3 9--- ---6 --8- -3--',
    '---- 9--3 -2-- 8--2 ---2 9-3- -2-- 8-32',
    '6362 4463 6253 4362 7263 3463 5252 4363',
    '--6- ---- ---4 ---- --6- ---- ---5 --3-',
  ],
  [
    '9--- ---6 -7-- ---- 9-4- ---6 --7- ---4',
    '---2 8-3- --2- 9--2 ---- 8--2 -3-- 9-4-',
    '723- 4-52 6342 4-62 635- 4-32 624- 5-32',
    '---- --5- ---- -4-- ---- ---- --6- --3-',
  ],
].map(lines => lines.map(line => line.replaceAll(' ','')))

interface Cut { left: Float32Array; right: Float32Array }
const prints: Cut[][] = []

function print(index: number, step: number): Cut {
  const lane = takes[index]!
  const level = (i: number) => (Number(lane[i]![step]) || 0) / 9
  const kick = level(0), snare = level(1), hat = level(2), wash = level(3)
  const length = Math.ceil(printRate * (kick ? .345 : wash ? .32 : snare ? .245 : .102))
  const left = new Float32Array(length), right = new Float32Array(length)
  let seed = (step + 1) * 73 + index * 13439
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed/2147483648 - 1
  }
  const drift = (step % 2 ? 56 : 12) + Math.round(11 * random())
  const loose = snare && snare < .6 ? 102 : 0
  const root = (index ? 51 : 55) + random() * .55
  const shell = (index ? 178 : 199) + random() * 4 + (loose ? 21 : 0)
  const angle = Math.PI * 2 / printRate
  let bassPhase = 0, shellPhase = 0, air = 0, body = 0, wire = 0
  let slap = 0, thud = 0, tail = 0, skin = 0, buzz = 0, edge = 0, open = 0
  let l = 0, r = 0
  // After τ × rate samples these factors multiply to exp(−1) ≈ .368. At 24 kHz a
  // 12 ms time constant spans 288 samples.
  const fall = (seconds:number) => Math.exp(-1 / (seconds * printRate))
  const d1 = fall(.012), d2 = fall(.062), d3 = fall(.003), d4 = fall(.026)
  const d5 = fall(index ? .039 : .033), d6 = fall(.012), d7 = fall(.051)
  const pan = random() * .15 + (index ? -.19 : .21)
  const snap = kick * .14
  for (let i = 0; i < length; i++) {
    const n = random()
    air += .62 * (n - air)
    body += .088 * (n - body)
    wire += .3 * (air - wire)
    if (i === drift) {
      thud = kick * .63
      slap = snap
      tail = 112
      edge = hat * .3
      open = wash * .21
    }
    if (i === drift + loose + (index ? 132 : 80)) {
      skin = snare * .32
      buzz = snare * (index ? .62 : .54)
    }
    bassPhase += (root + tail) * angle
    shellPhase += (shell + 126 * skin) * angle
    const attack = Math.max(0,Math.min(1,(i-drift)/34))
    const beater = (Math.sin(bassPhase) * thud + slap * air) * attack
    const hit = Math.min(1, Math.max(0, (i - drift - loose - (index ? 132 : 80))/26))
    const head = skin * (Math.sin(shellPhase) + .28*Math.sin(1.53*shellPhase))
    const rattle = buzz * (air - body * .82) * (1 + .24 * Math.sin(shellPhase * .54))
    const drum = (head + rattle) * hit
    const tip = (n - air + .45*(air-wire)) * (edge + open) * attack
    // Short asymmetric room reflections. A soft ceiling and a single
    // low-pass polish the printed sound before any channel processing.
    // The opposite channel feeds back after 283 and 413 frames. One round trip
    // takes (283 + 413)/24000 = 29 ms with gain .102 × .087 ≈ .00887 before the
    // filters and soft ceilings.
    const a = beater + drum * .96 + tip * (1 - pan) + .102*(right[i - 283] ?? 0)
    const b = beater + drum + tip * (1 + pan) + .087*(left[i - 413] ?? 0)
    l += .81*(a-l)
    r += .81*(b-r)
    const fade = Math.min(1, (length-i)/256)
    left[i] = l/(1+.57*Math.abs(l))*fade
    right[i] = r/(1+.57*Math.abs(r))*fade
    thud *= d2
    slap *= d3
    tail *= d1
    skin *= d4
    buzz *= d5
    edge *= d6
    open *= d7
  }
  return { left, right }
}

export function loopCut(index: number, step: number) {
  const complete = prints[index] ?? []
  prints[index] = complete
  complete[step] ??= print(index, step)
  return complete[step]
}

// The unpowered display reads the same material as playback. Sum the
// overlapping tails at the reference speed before reducing to one path.
const paths: string[] = []
export function loopWave(index: number) {
  if (paths[index]) return paths[index]
  // At 160 BPM each sixteenth spans 2,250 samples at 24 kHz. The 32 slices occupy
  // 72,000 samples, exactly 150 per column of the 480-column display.
  const samples = printRate * 15 / 160
  const mono = new Float32Array(samples * 32)
  for (let i = 0; i < 32; i++) {
    const cut = loopCut(index,i)
    for (let j = 0; j < cut.left.length; j++) {
      // The first columns can still contain the previous turn's releases. Omitting
      // the wrap changed 14 peak columns in Night Swim at the reference speed.
      const position = (samples*i+j) % mono.length
      mono[position] = mono[position]! + (cut.left[j]! + cut.right[j]!) * .5
    }
  }
  let path = ''
  for (let x = 0; x < 480; x++) {
    let peak = .5
    for (let i = x*150; i < (x+1)*150; i++) peak = Math.max(peak, Math.abs(mono[i]!)*78)
    const h = Math.round(peak)
    path += 'M'+x+' '+(40-h)+'v'+h*2
  }
  paths[index] = path
  return path
}
