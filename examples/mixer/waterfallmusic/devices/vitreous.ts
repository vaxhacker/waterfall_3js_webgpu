import { choiceMenu, keptMenu, type KeptMenu } from '@waterfallmusic/sdk/choice'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import {
  createDeck,
  loadPattern,
  loadSnapshot,
  loadSounds,
  type LoopLibrary,
} from '@waterfallmusic/sdk/devices/octaslice'
import type { Device, Face, Patch, Source } from '@waterfallmusic/sdk/devices/types'

const rate = 44100
const span = 5292
const total = 16 * span
const tau = 2 * Math.PI
const families = ['Bass', 'Pluck', 'Chime', 'Chord', 'Thump', 'Skin', 'Shaker', 'Dust']
const colors = ['#f8b67b', '#ffcda1', '#fff5b8', '#bdfbd4', '#9fe8ee', '#abc5ff', '#dab9ff', '#ffb2bf']
const names = ['Umber', 'Tidal', 'Frost', 'Hushed', 'Satin', 'Amber', 'Opal', 'Blue', 'Bright', 'Silver']
const places = ['Pier', 'Garden', 'Ledge', 'Tunnel', 'Dunes', 'Canopy', 'Island', 'Mirror', 'Harbour', 'Reef']
const channels = Array.from({ length: 8 }, (_, i) => i)
const rows = Array.from({ length: 16 }, (_, i) => i)
const snapshots = Array.from(
  { length: 100 },
  (_, i) => String(i + 1).padStart(3, '0') + '  ' + names[Math.floor(i / 10)]! + ' ' + places[i % 10]!,
)
const label = (index: number) => families[index >> 4]! + ' ' + String((index & 15) + 1).padStart(2, '0')
const cache = new Map<number, Source>()

function stream(seed: number) {
  let value = seed + 171951
  return () => {
    value ^= value << 13
    value ^= value >>> 17
    value ^= value << 5
    return (value >>> 0) / 4294967296
  }
}

// Alternate two independent masks in each pair. Rotation precedes the veto,
// so changing a sound never changes which sixteenths are already occupied.
function turn(mask: number, distance: number) {
  return ((mask << distance) | (mask >>> (16 - distance))) & 65535
}
function weave(candidates: number, occupied: number, shift: number, density: number, seed: number) {
  const allowed = turn(candidates, shift) & ~occupied
  const random = stream(seed)
  let mask = 0
  for (const i of rows) if (random() < density && allowed & (1 << i)) mask |= 1 << i
  return mask
}
const anchors = [
  [0x0307, 0x3113, 0x1047, 0x3301, 0x4831, 0x0187, 0x2c13, 0x3801, 0x4407, 0x121d],
  [0x0814, 0x2402, 0x4280, 0x0105, 0x4060, 0x4044, 0x1180, 0x0812, 0x800c, 0x2202],
  [0x1141, 0x0509, 0x4101, 0x1111, 0x4901, 0x0149, 0x4301, 0x0411, 0x0541, 0x4115],
  [0x4444, 0x888a, 0x2a2a, 0x4464, 0x2246, 0x440c, 0x8882, 0xaaaa, 0x888c, 0xa224],
]
const responses = [0xfeda, 0xffff, 0x9010, 0x9312]
function start(snapshot: number, lane: number) {
  const group = lane >> 1,
    order = snapshot % 10,
    color = Math.floor(snapshot / 10)
  const anchor = anchors[group]![(order + color * group) % 10]!
  const shape = group === 2 ? anchor : turn(anchor, (color * (group + 1)) % 16)
  let gates = shape
  if (lane % 2) {
    const width = group === 1 ? 1 : 0.7 + (color % 4) * 0.09
    gates = weave(responses[group]!, shape, group === 2 ? 0 : order, width, snapshot * 391 + lane * 173)
    if (!gates) gates = ~shape & (shape + 1) & 65535
  }
  const take = (snapshot * (2 * lane + 3) + lane * 7 + Math.floor(snapshot / 16) * (lane + 1)) & 15
  return { loop: lane * 16 + take, gates }
}

// The eight voices are printed as one-bar sources. The player can move the
// gates freely afterwards, including across tails that wrap around step 16.
function printLoop(index: number): Source {
  const part = index >> 4,
    take = index & 15
  const next = stream(73 + index * 19831)
  const left = new Float32Array(total),
    right = new Float32Array(total)
  // Decaying complex resonators. Each partial has a separate stereo position,
  // attack and loss, without a sample-rate oscillator allocation.
  function mode(
    step: number,
    frequency: number,
    gain: number,
    loss: number,
    pan: number,
    rise = 24,
    rotation = 0,
  ) {
    const omega = (tau * frequency) / rate
    const radius = Math.exp(-loss / rate)
    const c = radius * Math.cos(omega),
      s = radius * Math.sin(omega)
    const l = 1 - pan,
      r = 1 + pan
    let x = gain * Math.cos(rotation),
      y = gain * Math.sin(rotation)
    let pos = Math.round(step * span) % total
    const length = Math.min(total, Math.ceil((7 * rate) / loss))
    for (let n = 0; n < length; n++) {
      const a = Math.min(1, n / rise, (length - n) / 140) * y
      left[pos] = left[pos]! + l * a
      right[pos] = right[pos]! + r * a
      const old = x
      x = c * x - s * y
      y = s * old + c * y
      if (++pos === total) pos = 0
    }
  }
  function brush(step: number, gain: number, loss: number, color: number, pan: number) {
    let pos = Math.round(step * span) % total
    const length = Math.min(total, Math.ceil((rate * 6) / loss))
    const decay = Math.exp(-loss / rate)
    let body = 0,
      bass = 0
    for (let n = 0; n < length; n++) {
      body += color * (next() * 2 - 1 - body)
      bass += color * 0.45 * (body - bass)
      const sample = gain * (body - bass) * Math.min(1, n / 30)
      left[pos] = left[pos]! + sample * (1 - pan)
      right[pos] = right[pos]! + sample * (1 + pan)
      gain *= decay
      if (++pos === total) pos = 0
    }
  }
  const pitches = [0, 3, 5, 7, 10, 12, 15, 19]
  const cluster = [1, 1.5, 2.3784, 3.5636, 4.4949]
  const damp = 0.7 + 0.055 * take
  for (const i of rows) {
    const accent = (i % 4 === 0 ? 1 : 0.62) * (0.78 + next() * 0.22)
    const side = (2 * next() - 1) * 0.56
    const pitch = pitches[(i * 3 + take * 5 + Math.floor(4 * next())) % pitches.length]!
    const ratio = 2 ** (pitch / 12)
    // Recorded attack and decay excite the matching resonant layer.
    const sample = recording([2, 1, 12, 3, 4, 5, 6, 15][part]!)
    const speed = (sample.rate / rate) * (part < 4 ? ratio : 1) * (0.93 + take * 0.01)
    for (let n = 0; n < span; n++) {
      const x = readTake(sample, n * speed) * accent * Math.min(1, (span - 1 - n) / 90)
      const pos = i * span + n
      left[pos] = left[pos]! + x * (1 - side)
      right[pos] = right[pos]! + x * (1 + side)
    }
    if (part === 0) {
      // A stable first attack makes the bass a useful pitch reference.
      const degree = i % 4 ? [0, 7, 10, 12][(take + i + (i >> 2)) % 4]! : 0
      const f = (take % 4 === 3 ? 41.25 : 55) * 2 ** (degree / 12)
      mode(i, f, accent, 18 * damp, 0, 95)
      mode(i, f * 2, accent * (0.09 + take / 78), 25 * damp, side * 0.2, 70)
      mode(i, f * (3 + (take % 3)), accent * 0.15, 44 * damp, -side * 0.2)
    } else if (part === 1) {
      const f = 110 * ratio * (take % 3 === 2 ? 2 : 1)
      const length = 10 + 7 * next()
      for (let k = 1; k <= 5; k++) {
        const tension = 1 + k ** 2 * (take + 1) * 0.000013
        const level = Math.sin((0.22 + 0.038 * take) * k) / k
        mode(i, f * k * tension, accent * level, length * damp * Math.sqrt(k), side / k)
      }
      brush(i, 0.24, 440, 0.69, side)
    } else if (part === 2) {
      const f = 220 * ratio
      const levels = [1, 2.006, 3.013 + take * 0.03, 4.8 + take * 0.15]
      for (const [j, level] of levels.entries()) {
        mode(i, f * level, accent / (j + 1), (6 + j * 3) * damp, j % 2 ? side : -side, 77, next())
      }
    } else if (part === 3) {
      if (i % 4) continue
      const f = i % 12 === 0 ? 110 : take % 2 ? 82.5 : 146.833
      for (const [j, value] of cluster.entries()) {
        const center = f * value * (j === 2 && take >= 8 ? 1.05946 : 1)
        const pan = (j % 2 ? 1 : -1) * (0.24 + take / 56)
        mode(i, center, 0.43 / Math.sqrt(1 + j), 3.7, pan, 1200 + 80 * take)
        mode(i, center * (1.001 + take * 0.00024), 0.37 / Math.sqrt(1 + j), 4.1, -pan, 2800, next())
      }
    } else if (part === 4) {
      let pos = i * span
      let phase = 0,
        pitchDrop = 2.6 + take / 7,
        amp = i % 4 ? 0.7 : 1
      const loss = Math.exp(-(16 + take * 0.63) / rate),
        curve = Math.exp(-(64 + 4 * take) / rate)
      const base = (tau * (44 + 1.18 * take + 4 * next())) / rate
      for (let n = 0; n < span * 2; n++) {
        phase += base * (1 + pitchDrop)
        pitchDrop *= curve
        const thud = Math.sin(phase) * amp * Math.min(1, n / 22, (2 * span - n) / 150)
        left[pos] = left[pos]! + thud
        right[pos] = right[pos]! + thud
        amp *= loss
        if (++pos === total) pos = 0
      }
      brush(i, 0.45, 360, 0.73, side)
    } else if (part === 5) {
      mode(i, 166 + 5 * take, 0.4, 36, side * 0.28)
      mode(i, 277 + take * 8, 0.31, 45, -side)
      brush(i, 1.8, damp * 32, 0.54, side * 0.6)
      brush(i + 0.071, 1.1, 58, 0.85, -side)
      if (take % 2) brush(i + 0.14, 1.2, 90, 0.7, side)
    } else if (part === 6) {
      const loss = ((i + take) % 4 === 2 ? 22 : 85) * damp
      brush(i, accent, loss, 0.97, side)
      mode(i, 6170 + take * 97, accent * 0.18, loss, -side)
      mode(i, 8690 - take * 68, accent * 0.1, loss * 2, side)
      if ((i * 5 + take) % 7 === 2) brush(i + 0.49, 0.52, 120, 0.82, -side)
    } else {
      for (let j = 0; j < 2 + (take % 4); j++) {
        const at = i + next() * 0.91
        const pan = next() * 1.5 - 0.75
        const loss = 28 + next() * 134
        mode(at, 440 * ratio * (1 + 2 * next()), 0.22, loss, pan, 67)
        brush(at, 1.5, loss, 0.19 + next() * 0.41, -pan)
      }
    }
  }
  // Set per-family peak ceilings and taper the seam on both ends.
  let peak = 0
  for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(left[i]!), Math.abs(right[i]!))
  const gain = [0.76, 0.65, 0.55, 0.44, 0.83, 0.74, 0.64, 0.43][part]! / Math.max(1e-6, peak)
  for (let i = 0; i < total; i++) {
    const scale = gain * Math.min(1, i / 62, (total - 1 - i) / 62)
    left[i] = Math.round(32768 * left[i]! * scale) / 32768
    right[i] = Math.round(32768 * right[i]! * scale) / 32768
  }
  return { id: 'vitreous-' + index, rate, left, right }
}

function loop(index: number): Source {
  if (!Number.isInteger(index) || index < 0 || index >= 128) throw new RangeError('Unknown Vitreous source')
  const file = cache.get(index) ?? printLoop(index)
  cache.delete(index)
  cache.set(index, file)
  if (cache.size > 16) cache.delete(cache.keys().next().value!)
  return file
}

function swap(p: Patch, index: number, part: number) {
  const loader = part === 1 ? loadSounds : part === 2 ? loadPattern : loadSnapshot
  const changes = loader(library, index)
  for (const i of channels) {
    if (!p['lock' + i]) continue
    delete changes['loop' + i]
    delete changes['gates' + i]
  }
  return changes
}

function rotatePool(p: Patch) {
  const open = channels.filter(i => !p['lock' + i] && !p['pad' + i])
  const changes: Patch = {}
  open.forEach((i, k) => {
    changes['loop' + i] = p['loop' + open[(k + 1) % open.length]!]!
  })
  return changes
}

function reply(p: Patch, amount: number) {
  const out: Patch = { seed: (p.seed! + 1) & 65535 }
  for (const i of [1, 3, 5, 7]) {
    if (p['lock' + i]) continue
    const shape = amount === 1 ? 65535 : responses[i >> 1]!
    out['gates' + i] = weave(shape, p['gates' + (i - 1)]!, p.seed! % 16, amount, p.seed! + 283 * i)
  }
  return out
}

// The 42 column heights of each factory waveform, one base-36 digit per
// column. The panel must not print eight stereo buffers on the UI thread
// or evict the player's loops. tests/music-devices/vitreous.mjs checks all
// 128 charts against the sources and prints replacements with --charts.
const charts = [
  'jihhcgeegdkiggfhfeggdkgihehedgfljffdggcgfc',
  'ligfehfegdjieheegdffclhgfcfdhhfkjghehfdfdc',
  'jgjhdhefgekjfgdfhehebmifgcgdggekjegehhfigd',
  'jgigdgffhdkhefeghdgecmghhdfdggdljegfgfchfc',
  'mghhehcfgdkjfhdhgegfckghheiffhfliffdfgchfd',
  'ifhgceefgdjgdfchfdfdblggdbfdgfbliehdigdhec',
  'lgihdhfgfelhffdiidjgdligecjffheljgjegheigd',
  'mhhgdifffdkhehegfbhdcmhigdheigdjhegdigdgfc',
  'kgfgdgdefckjfgdgebgdajhfdbgcfgbkgcfchfcgda',
  'lggfdifghdkifhdgfcgfbkggebfdfhdjidgdeebhda',
  'jfgebfdefcmiefbgebfcakgfgbfcfgckhefcgebfeb',
  'jegecgefgckgdhcffbiecjegeafcghelgegcfebhea',
  'lghgbhdehcjieidggchebkgggdgbfeckgdgcfgcgca',
  'jfheaecfecjiefeggcgcalffeahdfgbkhdebfebheb',
  'lefeagcigbigbhdggbgd9jdffbgcfebjhcfbgebfc9',
  'keifbgegfbliehcgfagecmegfbidjgblidhdjfbgeb',
  'ehfcbdceddhjggddcbccdefddcdacdegiededcddcc',
  'jhgeefeehfighfdffgfddjifeeecegejghgggfeecb',
  'ghffbdbedbheccddgcfedhgffcdceddheaebcedede',
  'geeddddcddhheddddcdebfdccbdedeaihcebcddce9',
  'jhgfadefgekhgefgfbhecihihcgfefdkieggdedfed',
  'jhfedecffchffebbeddddhgffcecfecihdddccbeda',
  'hefeegddhgjgfgeefefhdjefedfeeecigdedeeceeb',
  'jfggdgdffcifffcfdcgfdjhgfbedbddiheebedbgfb',
  'jedcaeeefeighgcedaddbjjgcbfcee9hebfbedahcd',
  'jhfdceeddajffebecbecajeecceedebhedebebbeeb',
  'khgdcfdffehffedddbfcdgbfdcecfediidcbfedgee',
  'hghedeaggdjiggdgdcfcbihfccgceedjhfebfdcfbb',
  'ieedbfddcbkieebgeeedbkgeccfcfhehfddcee9eec',
  'jefcbdbfecifeededbfccjdebaedffcjgffdddafeb',
  'kfdbbfbddchebgehffgfakfeedfceccigcfcdfdffc',
  'hfecaedffcifggdgecgcbkhebbdaefchcdfcebbgbb',
  'hfghffeeifhhggffgdeddhehfdfedgejgefecddfdc',
  'jhefdfdcccihffeggdgeeifggffededgfdfgghdgdd',
  'gdfedeedfdhhggfdeddecgggfegfgedhifgfgedfdc',
  'jeedcdcefehhdedffdfecigefdgfdeceecfccedeec',
  'ifefeffdfdhgfgeeeceddfdfedfdddbhfffeggdfed',
  'igeecddcdchgefdcebccbgdgedefbcbefdfedecedb',
  'hffedfeeedgfcgddeeedbiegfdcbbdcihefeefdeec',
  'geefdddcdbhgdfdfgeffchfgfdfedecggegdffcfdb',
  'gdfdceceecihffdfdcecdgfgedfedfehgcecddbcc9',
  'heeechecebigeedgdcfdbifefdheegchfdfedfcfdb',
  'heefbddedcggdfcffcfebhdfecfddedhhfgfgebeea',
  'igggdedefdhfdgeffbfdbhfedceddecifdfdegceeb',
  'jffgdeebdchececdgcfdbheifdgdbfdhgddcgebeca',
  'hffecdcdebfhdfeefddcahfddaebddbgfcebecbdca',
  'hdfgcfdfdchfchddcbedahdbfbfcdgchfdedgdcedb',
  'heeebeceechidgdedcedahefdcfdedaghdecfeaedb',
  'ggedccabb9degfdccbbaafedecbbaa9dfgedcbaa99',
  'hfhedcaba9bggeccca999fgddcdba99dgfeedcab99',
  'gggdddcbbabffeeccba99gfffccbab9dhgfdcbaa98',
  'fgfecba999bfeddbbaa99fgfdcbbaaacgfddcbba98',
  'egfdcbaa9abffedcba998egeecbaa98dgfecdbac9a',
  'egddcbaaa9cggedccaaaafgeebcbaaadffedcaaa88',
  'ggfdcbaaa9agfddbcba99fedecca9a9bhfddbbaa98',
  'feeccbaa99afhedbcbaa9fgedccba98ahfecbbaaa9',
  'fhgdddaba9cfgeebaaa99efeebaaa98bffedbbaa99',
  'ehgedcbaaadfghdccb9a9dfgeccab99cfgfdcbaa99',
  'egfdccaaaaafhfdca9a98dffdba9aaacfgddcab998',
  'egfcccaaabaggedbcb999dfgeccba99aegeecb9a99',
  'fhfecbaa99cfeecbaa998ceedaa9999aefedbaa998',
  'ehfedcaa99bfgfdeca999dffeccba99bfffebcaaaa',
  'dgeddbba99cfffdbbbaa9ddedba9a9abffedcba99a',
  'dgffdcca99bghgedcbaa9dfgecdbaa9aghgddba99a',
  'kihhcjiigdkncjfhiehhbkihhciijhfkncjghhejib',
  'nhijchhhhfkkeigiieigbngkibjjiidlmejgiidiib',
  'njjjcihhifmickhjidifamjjicigiheljcjhiifhfa',
  'khjgbhehgdkjdifhgchfakihhchgihekgbifhichda',
  'jhifcigjickhbhfhgdhfaneigbichidmjbiehjbihb',
  'jhigcifhiajhbhgiibib8lhggchfhhdmjbicjjajc8',
  'nghhbiejiclkaifhj9jb8mejhahbhj9nhbjbgjahe9',
  'kdgi9ibih9ml9j9gi9hd8lfhh9ibgh9lgaj9hi9ic8',
  'mchi9jcjialmbh9hi9je9meii9jchi9lk9jahi9ib8',
  'lchh8jagj8llbjdhi8ia8lbii9hafi9mnajagi9jb8',
  'ndijaicikbmlajajk9jfamaijajdgi9nmajbkjbid8',
  'lchhajehi8lnbjdghahc8nefg9icfh9knchdihaif9',
  'meiibkegjcjmbjfijaif9kahjahbgjclncidhh9hd9',
  'ngih9hehibmlbhdghaih8mfgi9hdgjdlnbidhgaie9',
  'kfgjahfgjakmbifhjbhh7mfhjajehibkmbhbhiahh8',
  'jejg9ifgidkj8jehgaii8mejh9gffgdmk9gfghbih8',
  'fcihafbhickdbiejfbgdagcifbhcghbjgckdhhbhd9',
  'iddebfaggagdaechf9icagcfc9hbgeafecfbehafe9',
  'icifbhbfh9hfcgegf9jc9idgfbkefgclgehdhfbjeb',
  'hcgf9hdchcidahchhafdaidig9gcfgaffcjbegcjbb',
  'kehf9idgf9hdcgbdfahd9hdheahaeg9ihekcgfagc9',
  'fdgdafbehbifcidhjbhebhcheagehjbhecidhiagca',
  'jcigaiccibfgbhckgbjdagdjdahdffckgdhdjhaidb',
  'hchd9gdegaggcibgf9heaheffahbhldifcgcjg9iea',
  'hdgd9idddagdahbhibgdbhciebhbch9heaibhiaibb',
  'idfe9gdgiajhdhchhbgc9idggahegf9gebichfahda',
  'idfdajcfibhfdmdgfagd9fcidagbgfbeeclcfdahdb',
  'kejfaicghbhgegbghaicckegfbgbggbkgdjbhhbhca',
  'gcegbhcjiahdcfbgfagb9hchdbhdfeahcbhbgf9ic9',
  'idiebicijbiebfafgajgahchfbidfjcjhbibifaiea',
  'idhdaecigbggdhbee9ge9hefc9gdegaghckchechc9',
  'iehebgbiibiddhbfe9gb8idgeagdihbggbhaieagd9',
  'e6da5cabb5ba4e7bb9a74e7d85cabc5dc4ebee9a74',
  'd7bb8d6ccbc94c9ca5f74e7ed9ecab5g94c9ca5h84',
  'd9a95a6ac5fc8c5ba4da6fb9a5a6cc6gb9c6cc9d64',
  'g6da5a6cd8fa6e6ba4ca6g6c85d5efaf95c6ea4d97',
  'c6b98fb995d84b5dc7c74fbb74bada5a74c6bc8ba5',
  'e6cc7a6gb5c74c8cb5a64f5db6e6e95fa6eaba5b64',
  'gba75d9bc5ff8a59a5a63e9ba8b4995gb8d5c85e83',
  'e7b74d5ba8c8494fdad97d7e84a5fc8e85eacb4c96',
  'e6c64d8cc9g9595db7a53c6a73c9a94d74b5fa6d63',
  'eafc6g7gc5d85gafb4ab5e6db7g7dc5j85e9cbba73',
  'f9a95c5ed4da7c5b84b73e9d95a5ab9gf7b5d84a73',
  'd6ebab5bc6d94a4ba4d96cba74a5ib8f94c59a4fb6',
  'g5c94d7a84e95b9ca6c63c5a94d8895d97c5da6b73',
  'g5da6cbab4g94e8e84c83e5cb8c7cc4g94f7b94a83',
  'h8a84d59a4gb6c5c9ad73e8974f5e94eb6cafa5c73',
  'c6a74b5caae94a4a84c95e7a6398db6h94b4d74a75',
  'dgcaacbacbadccbaaaab9adddc9dbd9acec9ada8ac',
  'bcedccbd9ecbeb9aeba9babbcccacdb9ada9acabbb',
  'daccgccdca8fccadeccbdacbcbcbedd8adbafbbace',
  'cdbadabccaaddbcbcccb9cabbb9dcbbbccaacddcc9',
  'cdcecbdfbab9deecfac8fedb8gbeededdddbced9bd',
  '9bbcc9ac79c9c9a8dbb9baccabb9cbda9baeaafa9b',
  '7c9cb9ccbaaced89bcdaabbcfa9cdd88be9cacabab',
  'babacc9ebaacabac9bcbdcbc7dcdcbaed9abaea8be',
  'accab9adbcbcbbcddb9fdacbaa8bc8b9cbb9bfa98a',
  '9dcacabefb9cfdd9acdc99cdbacccceedddbbcaddc',
  'cgdbbadeef9egbed9cfbddebab9feabddcgc9bdcbg',
  'aca9bdc9bdcbd9bcccbacbdacecbeceebcadabebcb',
  '9db7bac97d8adbab9c98babab98b9cc8cd9ab7aadb',
  '7ebbdbb9eabcbbebbc9b9ceac9cbbdcahdb9c9eca9',
  'ddcdb9cbbb8bfdadaaadbcbd9ddb98bedcdacbd9bc',
  'cdcbcabc9abedbbaddccdbeccd8ccbdadcbabbbdbe',
]
const outlines = new Map<number, string>()
function overview(index: number) {
  const stored = outlines.get(index)
  if (stored) return stored
  const chart = charts[index]
  if (!chart) throw new RangeError('Unknown Vitreous source')
  const y = Array.from(chart, value => parseInt(value, 36))
  const top = y.map((v, i) => (i ? 'L' : 'M') + (i * 2 + 1) + ' ' + (27 - v)).join('')
  const bottom = y
    .reverse()
    .map((v, i) => 'L' + (83 - i * 2) + ' ' + (28 + v))
    .join('')
  const path = top + bottom + 'Z'
  outlines.set(index, path)
  return path
}

function panel({ html, svg, patch: p, change, tick }: Face) {
  const current = p.snapshot!
  const apply = (e: Event, id: number) => {
    const owner = (e.currentTarget as HTMLElement).closest('.vt-body')
    const part = Number(owner?.querySelector<KeptMenu>('.vt-load')?.value ?? 0)
    change(swap(p, id, part))
  }
  const slice = (i: number) => {
    const source = p['loop' + i]!
    const pad = p['pad' + i]!
    const locked = !!p['lock' + i]
    const title = pad ? 'Pad ' + pad : label(source)
    const changeTake = () => {
      if (locked || pad) return
      change({ ['loop' + i]: (source & 112) + ((source + 1) & 15), lane: i })
    }
    return html`<button type="button" class="vt-pane" style=${`--vt-hue:${colors[source >> 4]}`}
        ?disabled=${locked || !!pad} title=${locked ? 'Lane locked' : pad ? 'Pad override' : 'Next take of ' + families[source >> 4]}
        aria-label=${'Lane ' + (i + 1) + ' ' + title + (locked ? ', locked' : pad ? ', pad override' : ', next take')}
        @click=${changeTake}>
      <span class="vt-ordinal">${locked ? 'LOCK' : String(i + 1).padStart(2, '0')}</span>
      <svg viewBox="0 0 84 56" preserveAspectRatio="none" aria-hidden="true">
        ${
          pad
            ? null
            : svg`<path d=${overview(source)} stroke="currentColor" stroke-width=".7" fill="currentColor" fill-opacity=".74"/>
          <path d="M1 27.5H83" stroke="white" opacity=".7"/>
          <path d=${`M${Math.max(0, tick % 16) * 5.25} 1v54`} stroke="#fff6d9" stroke-width="1.7"/>`
        }
      </svg>
      <span class="vt-caption">${title}</span>
    </button>`
  }
  return html`<style>
    .vt-body {
      container-type:inline-size;
      position:relative;
      isolation:isolate;
      padding:clamp(6px,1cqi,12px);
      background:
        linear-gradient(112deg,#fff5da30,transparent 33%,#fff9e019 66%,transparent),
        repeating-linear-gradient(0deg,#ffffff17 0 1px,#0001 1px 3px),
        linear-gradient(175deg,#e4e0c8,#aba294 54%,#d8d6c8 55%,#bfb7a9);
      color:#25282c;
      font:700 12px/1.2 system-ui,sans-serif;
      border:1px solid #141917;
      border-radius:13px 13px 5px 5px;
      box-shadow:inset 0 2px 1px #fff9df,inset 0 -3px 3px #443b30,0 4px 8px #0008;
      margin-bottom:5px;
    }
    .vt-body * {box-sizing:border-box;min-width:0}
    .vt-body :is(select, music-dropdown),.vt-body button {
      color:#221f1e;cursor:pointer;min-height:34px;max-width:100%;padding:4px 8px;
      border:1px solid #524d43;border-radius:5px;
      font:700 12px/1.2 system-ui,sans-serif;
      background:linear-gradient(#fffefa,#cbc4b7 49%,#b0aa9d 51%,#e5dcce);
      box-shadow:0 1px 1px #fff8da,inset 0 1px #fff,inset 0 -1px 1px #605d50
    }
    .vt-body :is(select, music-dropdown) {--drop-focus:#933d11;
      background:linear-gradient(#151f29,#243643);
      border:1px solid #8b8574;color:#ffedc4;
      box-shadow:inset 0 2px 4px #050d13,0 1px #f5ebd5
    }
    .vt-body option {color:#fff4d6;background:#14232d}
    .vt-body button:hover {border-color:#9f5429}
    .vt-body button:active {box-shadow:inset 0 1px 3px #14313d99}
    .vt-body button:focus-visible,.vt-body :is(select, music-dropdown):focus-visible {outline:3px solid #933d11;outline-offset:1px}
    .vt-title {display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding-bottom:8px}
    .vt-title label,.vt-lower label {display:flex;align-items:center;gap:6px}
    .vt-title strong {
      display:flex;align-items:center;gap:6px;
      font:italic 900 18px/1.1 Arial,sans-serif;letter-spacing:-.035em;
      color:#313433;text-shadow:0 1px #fffcec
    }
    .vt-title strong::before {
      content:"";display:block;flex:0 0 22px;height:22px;
      clip-path:polygon(0% 45%,40% 0%,100% 17%,75% 100%);
      background:conic-gradient(from 36deg,#9f5650,#fea680,#5c434e,#497483,#9a5851)
    }
    .vt-browser {display:grid;gap:4px;grid-template-columns:36px minmax(0,1fr) 36px}
    .vt-browser :is(select, music-dropdown) {font:700 14px/1.1 monospace}
    .vt-browser button {font-size:18px}
    .vt-body .vt-wall {
      padding:5px;gap:3px;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));
      border-radius:8px;border:1px solid #504933;
      box-shadow:inset 0 0 8px #090d15,0 1px #fafff0;
      background:linear-gradient(90deg,#13192cb5,#0a1c3330 42%,#10223095),var(--cascade) center 45%/cover
    }
    .vt-body button.vt-pane {
      padding:5px 3px 0;
      display:grid;grid-template-rows:auto 1fr auto;
      position:relative;
      isolation:isolate;
      background:
        linear-gradient(110deg,#151d30c9,#15233540 47%,#d8f6ff25 48%,#14213340 78%),
        linear-gradient(0deg,#0e1a27ba,transparent 55%,#0b131e83);
      border:1px solid color-mix(in srgb,var(--vt-hue),#27333b 45%);
      border-radius:3px 3px 12px 12px;
      color:var(--vt-hue);
      box-shadow:inset 0 2px 1px #ffffff75,inset 0 -3px 2px #0a1119,0 1px 2px #03090f;
    }
    .vt-body button.vt-pane::before {
      position:absolute;inset:0;content:"";z-index:-1;pointer-events:none;
      clip-path:polygon(0 0,100% 36%,55% 100%,16% 80%);
      background:linear-gradient(160deg,#fff4,transparent 35%,var(--vt-hue));opacity:.42
    }
    .vt-body button.vt-pane:hover {border-color:#fff;box-shadow:inset 0 1px 8px var(--vt-hue)}
    .vt-body button.vt-pane:disabled {filter:saturate(.45);cursor:default}
    .vt-pane svg {width:100%;height:clamp(45px,8cqi,76px);filter:drop-shadow(0 1px 3px #030912)}
    .vt-ordinal {display:block;text-align:left;font:700 11px monospace;letter-spacing:.08em;text-shadow:0 1px 2px #030b11}
    .vt-caption {
      padding:5px 0;margin:0 -3px;
      text-align:center;align-self:stretch;border-top:1px solid #ffffee4d;
      border-radius:0 0 10px 10px;font:700 11px/1.2 system-ui,sans-serif;
      background:#13202de8;
    }
    .vt-lower {display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px}
    .vt-lower label {margin-left:auto}
    .vt-lower .vt-matrix {flex:1;display:flex;align-items:center;min-width:120px;gap:6px}
    .vt-lower .vt-matrix :is(select, music-dropdown) {flex:1}
    .vt-body .vt-action {background:linear-gradient(#ffdeaa,#ec994f 49%,#db8649 51%,#ffc286)}
    .unit[data-model="vitreous"] .octaslice {
      background:linear-gradient(112deg,#5f625c22,#2e3345cc),linear-gradient(#253843,#141f2a);
      border-color:#968875;
    }
    .unit[data-model="vitreous"] .octaslice .octa-head {border:1px solid #bcb398;background:#101d28}
    .unit[data-model="vitreous"] .octaslice .octa-row {border-radius:4px}
    @container (width < 640px) {
      .vt-title {grid-template-columns:1fr auto}
      .vt-browser {grid-area:2 / 1 / 3 / 3}
      .vt-body .vt-wall {grid-template-columns:repeat(4,minmax(0,1fr))}
      .vt-caption {font-size:11px}
      .vt-lower label {margin-left:0;flex:1 1 140px}
      .vt-lower :is(select, music-dropdown) {flex:1}
      .vt-lower button {flex:1 1 96px}
    }
    @container (width < 395px) {
      .vt-title strong {font-size:15px}
      .vt-title strong::before {display:none}
      .vt-title label,.vt-lower label {font-size:11px;gap:3px}
      .vt-title .vt-load {padding-inline:3px}
      .vt-caption {font-size:10px;min-height:34px;display:grid;align-content:center}
      .vt-body .vt-wall {padding:3px;gap:2px}
      .vt-lower .vt-matrix {flex:1 1 100%}
    }
    @container (width < 226px) {
      .vt-body .vt-wall {grid-template-columns:repeat(2,minmax(0,1fr))}
      .vt-title strong {display:none}
      .vt-title label {grid-column:1/-1}
      .vt-title :is(select, music-dropdown) {flex:1}
    }
  </style>
  <div class="vt-body">
    <div class="vt-title">
      <strong>PRISM</strong>
      <div class="vt-browser">
        <button type="button" aria-label="Previous Vitreous snapshot" @click=${(e: Event) => apply(e, current - 1)}>−</button>
        ${choiceMenu(html, { label: 'Vitreous snapshot', choices: snapshots }, current, (n, e) => apply(e, n))}
        <button type="button" aria-label="Next Vitreous snapshot" @click=${(e: Event) => apply(e, current + 1)}>+</button>
      </div>
      <label>Load ${keptMenu(html, { class: 'vt-load', label: 'Vitreous snapshot contents' }, [
        { id: '0', label: 'Both' },
        { id: '1', label: 'Sounds' },
        { id: '2', label: 'Pattern' },
      ])}</label>
    </div>
    <div class="vt-wall">${channels.map(slice)}</div>
    <div class="vt-lower">
      <button type="button" @click=${(e: Event) => apply(e, current)}>Recall</button>
      <button type="button" @click=${() => change(rotatePool(p))}>Rotate sounds</button>
      <label class="vt-matrix">Replies
        ${keptMenu(html, { class: 'vt-reply', label: 'Reply density' }, [
          { id: '0.54', label: 'Sparse' },
          { id: '0.84', label: 'Busy' },
          { id: '1', label: 'All gaps' },
          { id: '0', label: 'Silent' },
        ])}
      </label>
      <button class="vt-action" type="button" aria-label="Weave Gates 09. Rewrite even lanes in odd lane gaps"
        @click=${(e: Event) => {
          const root = (e.currentTarget as HTMLElement).closest('.vt-lower')
          const amount = Number(root?.querySelector<KeptMenu>('.vt-reply')?.value ?? 0.54)
          change(reply(p, amount))
        }}>Weave Gates 09</button>
    </div>
  </div>`
}

export const library: LoopLibrary = {
  id: 'vitreous',
  title: 'Vitreous',
  accent: '#ffd9a1',
  surface: '#1e2c3a',
  help: 'Tap a waveform for another take. Load sounds or patterns independently. Weave edits Gates 09 and places even lanes in gaps left by their odd partners.',
  snapshots: 100,
  loop,
  label,
  start,
  panel,
}

export const device: Device = createDeck(library)
for (const preset of device.presets) preset.name = snapshots[preset.patch.snapshot!]!
