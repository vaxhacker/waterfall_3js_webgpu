import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, modules } from '../music-dsp.mjs'
import { MusicDocuments, MusicProject, MusicTransport, addStripDevice, stripDevices } from '../midi/workstation.mjs'

const { map, live } = await modules({ map: 'constellation/riffle-map', live: 'constellation/rifflelive' })
const key = 'constellation:rifflelive'
const widths = [2, 17, 31, 4, 11, 19, 7, 32, 23, 5]
const heights = [32, 32, 3, 3, 32, 21, 25, 21, 21, 21]

// Generate the expected cells independently of packing, song fields and recall.
// In the second pass edit just the first visible cell of each lane.
function grid(slot, edited) {
  return heights.map((height, lane) => Array.from({ length: 32 }, (_, column) => {
    const count = lane < 2 && column === 0 ? widths[slot - 1] : height
    return (slot + 5 * lane + 7 * column + Number(edited && column === 0)) % count
  }))
}

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return { project, docs: new MusicDocuments(project, transport) }
}

test('Riffle retains all ten insert grids through two song loads and edits at shorter widths', t => {
  const source = desk(t)
  const bus = source.project.addAudioTrack()
  addStripDevice(source.project, bus, key)
  const settings = project => stripDevices(project, bus).find(d => d.entry.key === key).settings
  const original = settings(source.project)
  for (let slot = 1; slot <= 10; slot++) {
    const shape = { steps: 32, link: 0, rows4: 32, rows5: 21, rows6: 25, rows7: 21, rows8: 21, rows9: 21 }
    const rows = grid(slot, false).map((row, lane) => map.writeRows(shape, lane, row))
    original.write({ ...map.selectPattern(original.read(), slot), ...shape, ...Object.assign({}, ...rows), steps: widths[slot - 1] })
  }

  // Each save leaves one working edit ahead of its stored slot. Load into
  // a fresh project so leftover rack state cannot supply a missing field.
  let song = source.docs.save()
  for (const edited of [false, true]) {
    const copy = desk(t)
    copy.docs.load(song)
    const { read, write } = settings(copy.project)
    assert.equal(read().slot, edited ? 1 : 10)
    for (let slot = 10; slot >= 1; slot--) {
      write(map.selectPattern(read(), slot))
      const patch = read()
      const steps = widths[slot - 1]
      assert.deepEqual([patch.slot, patch.steps, patch.link], [slot, steps, 0])
      const expected = grid(slot, edited)
      const plan = map.livePlan(patch)
      for (const [lane, row] of expected.entries()) {
        const visible = row.slice(0, steps).map(x => lane < 2 ? x % steps : x)
        const label = 'slot ' + slot + ', lane ' + lane
        assert.deepEqual(plan.lines[lane].row, visible, label)
        assert.deepEqual(map.rowsFor({ ...patch, steps: 32 }, lane), row, label)
      }
      if (!edited) {
        const edits = grid(slot, true).map(([value], lane) => map.writeRows(patch, lane, [value]))
        write(Object.assign({}, ...edits))
      }
    }
    if (!edited) song = copy.docs.save()
  }
})

test('Riffle updates playback when only the recalled pattern changes', t => {
  const node = () => ({ connect() {}, disconnect() {} })
  const script = node()
  const ctx = { sampleRate: 8000, createGain: node, createScriptProcessor: () => script }
  const effect = live.device.create(ctx, node())
  t.after(() => effect.close())
  const straight = { ...defaults(map), ...map.resetLive(), steps: 4, beats: 1, smooth: 0 }
  function recall(gate) {
    const first = { ...straight, ...map.writeRows(straight, 5, [gate]) }
    const second = { ...first, ...map.selectPattern(first, 2), recall: 1 }
    effect.update(second, 440, 120)
  }

  // Same selected slot and recall address. Only the saved Gate lane differs.
  // A cycle is 4000 frames, so frames 4200 and 8400 both land in step one.
  const inputBuffer = { length: 512, getChannelData: () => new Float32Array(512).fill(.25) }
  const out = [new Float32Array(512), new Float32Array(512)]
  const outputBuffer = { getChannelData: side => out[side] }
  recall(0)
  for (let start = 0; start < 8500; start += 512) {
    if (start === 5120) recall(8)
    script.onaudioprocess({ inputBuffer, outputBuffer, playbackTime: (start + 512) / ctx.sampleRate })
    if (start === 4096) assert.equal(out[0][4200 - start], 0)
    if (start === 8192) assert.equal(out[0][8400 - start], .25)
  }
})
