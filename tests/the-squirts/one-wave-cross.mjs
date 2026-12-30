// The Squirts · One Wave patch grid. The two ID halves identify the recording.
// Test every individual tick and all pairs at all discrete choices or three
// points on longer scales. Don't turn an impossible region into a passing case.
import assert from 'node:assert/strict'

const count = d => 1 + Math.round((d.max - d.min) / d.step)
const tick = (d, i) => +(d.min + i * d.step).toFixed(4)
function points(d) {
  const n = count(d)
  return (n <= 11 ? Array.from({ length: n }, (_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1]).map(i =>
    tick(d, i),
  )
}

const regions = [
  ['start', 'end', 1],
  ['loopStart', 'loopEnd', 2],
]
function legal(changes) {
  for (const [a, b, gap] of regions) {
    if (a in changes && b in changes && changes[a] > changes[b] - gap + 1e-8) return false
  }
  return true
}

// Independent indices except for two triangular domains. Enumerate by right
// edge, then left edge. This lets a failure anywhere be replayed in isolation.
export function patchGrid(dials) {
  const axes = []
  for (const d of dials) {
    const region = regions.find(([a, b]) => d.key === a || d.key === b)
    const n = count(d)
    if (!region) {
      axes.push({ size: BigInt(n), read: i => ({ [d.key]: tick(d, i) }) })
      continue
    }
    const [a, b, gap] = region
    if (a !== d.key) continue
    const end = dials.find(f => f.key === b)
    assert.deepEqual([end.min, end.step, end.max], [d.min + gap, d.step, d.max + gap])
    axes.push({
      size: BigInt((n * (n + 1)) / 2),
      read: i => {
        const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2)
        return { [a]: tick(d, i - (row * (row + 1)) / 2), [b]: tick(end, row) }
      },
    })
  }
  const size = axes.reduce((total, axis) => total * axis.size, 1n)
  const at = index => {
    if (index < 0n || index >= size) throw RangeError('One Wave patch index out of bounds')
    const patch = {}
    for (const axis of axes) {
      Object.assign(patch, axis.read(Number(index % axis.size)))
      index /= axis.size
    }
    return patch
  }
  return { size, at }
}

function audioProbe(kit, audio) {
  const tableCache = new Map()
  const empty = { table: new Float32Array(0), usable: false }
  const reader = new kit.Reader(48000)
  const left = new Float32Array(384),
    right = left.slice()
  const attack = [left.subarray(0, 128), right.subarray(0, 128)]
  const block = (l, r) => {
    reader.render(l, r)
    let peak = 0
    for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
    assert.ok(Number.isFinite(peak), 'Nonfinite stereo output')
    return peak
  }
  return patch => {
    const s = kit.settingsFor(patch, 123)
    let bank = empty
    if (s.mode === 'wave') {
      const key = [s.start, s.end, s.root, s.tune, s.reverse, s.snap].join(',')
      if (!tableCache.has(key)) {
        if (tableCache.size === 96) tableCache.delete(tableCache.keys().next().value)
        tableCache.set(key, kit.buildTable(audio, 48000, s))
      }
      bank = tableCache.get(key)
    }
    reader.receive({ type: 'load', audio, bank, s })
    reader.receive({ type: 'expression', bend: 35, wheel: 85, pressure: 0.8 })
    reader.receive({ type: 'down', key: 'test', midi: 57, velocity: 110 })
    // A stretched attack may start later than one worklet quantum. Probe
    // quiet starts for up to another quarter second before reporting silence.
    let peak = block(...attack)
    let extraBlocks = 0
    while (!peak && extraBlocks < 32) {
      peak = block(left, right)
      extraBlocks++
    }
    reader.receive({ type: 'stop' })
    block(left, right)
    assert.equal(reader.voices.length + reader.tail.length, 0, 'Stuck voice after stop')
    assert.equal(block(...attack), 0, 'Output after silence')
    return { peak, extraBlocks }
  }
}

export function checkCross(kit, device, audio, shard) {
  const dials = device.dials.filter(d => !['assetHi', 'assetLo'].includes(d.key))
  const grid = patchGrid(dials)
  const probe = audioProbe(kit, audio)
  const report = {
    patchCount: String(grid.size),
    controls: dials.length,
    ticks: 0,
    pairs: 0,
    invalid: 0,
    renders: 0,
    nonzero: 0,
    delayed: 0,
    silentExamples: [],
    groups: {},
    fields: {},
  }
  const run = (changes, label) => {
    try {
      // Leave the other edge free. In particular loopEnd=2 and loopStart=98
      // are each legal, even though neither fits the initial loop.
      const wave = ['unison', 'handoff', 'motion', 'position', 'width', 'detune'].some(k => k in changes)
      const patch = kit.patchFor(device, {
        root: 57,
        mode: wave ? 2 : 'gate' in changes ? 0 : 1,
        loopStart: 0,
        loopEnd: 100,
        filter: 1,
        cutoff: 2200,
        fm: 1,
        filterEnv: 1,
        fmEnv: 1,
        pitchEnv: 1,
        warp: 1,
        handoff: 0,
        attack: 1,
        ...changes,
      })
      const { peak, extraBlocks } = probe(patch)
      if (extraBlocks && peak) report.delayed++
      if (peak > 0) report.nonzero++
      else if (report.silentExamples.length < 8) report.silentExamples.push({ label, changes })
      report.renders++
    } catch (e) {
      throw Error(label + ' ' + JSON.stringify(changes) + ' ' + e.message, {
        cause: e,
      })
    }
  }
  if (shard) {
    const { start, length } = shard
    if (start < 0n || length < 1n || start + length > grid.size) throw RangeError('Shard outside patch grid')
    for (let i = start; i < start + length; i++) run(grid.at(i), 'patch ' + i)
    return { ...report, first: String(start), next: String(start + length) }
  }
  for (const i of [0n, grid.size / 2n, grid.size - 1n]) run(grid.at(i), 'patch ' + i)
  for (const [index, d] of dials.entries()) {
    const values = points(d)
    for (let i = 0; i < count(d); i++) {
      const value = tick(d, i)
      const patch = kit.patchFor(device, {
        loopStart: 0,
        loopEnd: 100,
        [d.key]: value,
      })
      assert.equal(patch[d.key], value, d.key + ' tick ' + i)
      report.ticks++
    }
    report.fields[d.key] = { ticks: count(d), pairValues: values, pairs: 0 }
    for (const other of dials.slice(0, index)) {
      for (const x of values)
        for (const y of points(other)) {
          const changes = { [d.key]: x, [other.key]: y }
          if (!legal(changes)) {
            assert.throws(() => kit.patchFor(device, changes), RangeError)
            report.invalid++
          } else run(changes, 'pair')
        }
      report.fields[d.key].pairs++
      report.fields[other.key].pairs++
      report.pairs++
    }
  }
  report.pairRenders = report.renders - 3
  assert.equal(report.pairs, (dials.length * (dials.length - 1)) / 2)
  for (const d of dials) assert.equal(report.fields[d.key].pairs, dials.length - 1)
  function group(label, base, keys) {
    const before = report.renders
    const visit = (i, p) => {
      if (i === keys.length) return run(p, label)
      const key = keys[i]
      const d = dials.find(x => x.key === key)
      const values = Array.from({ length: count(d) }, (_, n) => tick(d, n))
      for (const v of values) visit(i + 1, { ...p, [key]: v })
    }
    visit(0, base)
    report.groups[label] = report.renders - before
  }
  group('sample', { mode: 0 }, ['gate', 'snap', 'reverse', 'retrigger', 'warp', 'warpStyle'])
  group('loop', { mode: 1 }, ['reverse', 'snap', 'pingPong', 'linkStart', 'playTail', 'warp', 'warpStyle'])
  group('wave', { mode: 2 }, ['position', 'reverse', 'snap', 'unison', 'voices', 'retrigger'])
  group('tone', {}, [
    'mode',
    'filter',
    'filterType',
    'slope',
    'filterEnv',
    'fm',
    'fmFixed',
    'fmShape',
    'fmEnv',
  ])
  group(
    'lfos',
    {
      route1Source: 1,
      route1Depth: 22,
      route2Source: 2,
      route2Depth: -15,
      route2Target: 5,
    },
    [1, 2].flatMap(n => ['Shape', 'Sync', 'Division', 'Retrig'].map(k => 'lfo' + n + k)),
  )
  for (let n = 1; n <= 6; n++)
    group(
      'route' + n,
      { mode: 2 },
      ['Source', 'Target', 'Depth'].map(k => 'route' + n + k),
    )
  assert.ok(report.nonzero > 0)
  return report
}
