import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modules } from './music-dsp.mjs'

const { inserts, rack, eq, moving } = await modules({
  inserts: '@waterfallsim/studio/scene/insert-design',
  rack: '@waterfallsim/studio/scene/insert-path',
  eq: '@waterfallsim/sdk/audio/eq/bands',
  moving: '@waterfallsim/sdk/audio/eq/moving-path',
})

const strips = [...inserts.channelIds, 'Master']
function compare(frame) {
  const plans = rack.movingEQCandidates(frame).filter(moving.isMovingPlan)
  assert.deepEqual(plans, rack.rackEQs(frame).filter(moving.isMovingPlan))
  return plans
}

test('static EQs still have their filters, but preparing worklets skips their full plans', () => {
  const frame = { audioEqCGain: 8, audioEqCSpectral: 1 }
  const [master] = rack.rackEQs(frame, ['Master'])
  assert.ok(master.lanes[0].filters.some(section => section.gain === 8))
  // Older patches can omit all Range fields. Detect expensive reads without a timing threshold.
  Object.defineProperty(frame, 'audioEqCGain', { get() { assert.fail('read a static filter') } })
  assert.deepEqual(rack.movingEQCandidates(frame), [])
  Object.assign(frame, inserts.localPatch('TapeA', { audioEqCRange: 3 }))
  assert.equal(rack.movingEQCandidates(frame).length, 1)
})

test('every strip, including both returns and Master, can open either lane independently', () => {
  for (const [i, strip] of strips.entries()) {
    const frame = inserts.localPatch(strip, {
      audioEqMode: 1, audioEqCThreshold: -18, audioEqCFirm: 1, audioEqCRange: .1,
      audioEqSideHOn: 1, audioEqSideHRange: -3, audioEqSideHSpectral: 1,
    })
    const plans = compare(frame)
    assert.equal(plans.length, 1, strip)
    assert.equal(plans[0].lanes[0].moving[0].firm, true)
    assert.equal(plans[0].lanes[1].spectral[0].range, -3)
    const keys = inserts.deviceKeys(strip)
    frame[keys.audioEqCRange] = 0
    frame[keys.audioEqMode] = i % 2 ? 2 : 1
    assert.equal(compare(frame).length, 1, strip)
  }
})

test('the readiness scan covers every band and keeps the moving plans in rack order', () => {
  for (const lane of [0, 1]) for (const { id } of eq.bands) {
    const field = 'audioEq' + eq.bandID(lane, id)
    const frame = {}
    for (const [i, strip] of strips.entries()) Object.assign(frame, inserts.localPatch(strip, {
      audioEqMode: lane ? 2 : 0, [field + 'On']: 1, [field + 'Spectral']: i % 2,
      [field + 'Range']: (i + 1) / 10,
    }))
    assert.equal(compare(frame).length, strips.length, field)
  }
})

test('a reused frame follows automation, bypass, removal, recall and lane changes', () => {
  const frame = { audioEqSideCRange: -6, audioEqSideCSpectral: 1 }
  const check = (patch, count) => {
    Object.assign(frame, patch)
    assert.equal(compare(frame).length, count)
  }
  check({}, 0)
  check({ audioEqMode: 1 }, 1)
  check({ audioEqBypass: 1 }, 0)
  check({ audioEqBypass: 0, audioEqMix: 0 }, 0)
  check({ audioEqMix: 100, audioEqScale: 0 }, 0)
  check({ audioEqScale: -100, audioEqSideCOn: 0 }, 0)
  check({ audioEqSideCOn: 1, audioEqSideCType: 3 }, 0)
  check({ audioEqSideCType: 0, effectChains: { Master: ['EQ+'] } }, 0)
  check({ effectChains: { Master: ['EQ'] } }, 1)
  check({ audioEqSideCRange: 0 }, 0)
  check({ audioEqSideCRange: .001 }, 1)
  delete frame.audioEqSideCRange
  check({}, 0)
})

test('a spectral edit during a whole-band load is prepared before playback and again on a fresh output', async () => {
  const frame = { audioEqCRange: -4 }
  let loads = 0
  const start = () => moving.readyToMove({
    sampleRate: 48000,
    audioWorklet: { async addModule() {
      loads++
      frame.audioEqCSpectral = 1
    } },
  }, () => rack.movingEQCandidates(frame))
  assert.equal(await start(), true)
  assert.equal(loads, 2)
  assert.equal(await start(), true)
  assert.equal(loads, 4)
  frame.audioEqCRange = 0
  assert.equal(await start(), false)
  assert.equal(loads, 4)
})

test('a second EQ can require a worklet while its strip has only static filters', () => {
  for (const id of ['Master', 'TapeA']) {
    const extra = inserts.localPatch(id, { audioEqCRange: -3, audioEqCSpectral: 1 })
    const entries = [{ model: 'GLUE' }, { equalizer: extra }]
    const frame = { hostedChains: { [id]: entries } }
    assert.equal(compare(frame).length, 1)
    // The original EQ can disappear independently of a hosted copy.
    frame.effectChains = { [id]: [] }
    assert.equal(compare(frame).length, 1)
    extra[inserts.deviceKeys(id).audioEqCRange] = 0
    assert.equal(compare(frame).length, 0)
    extra[inserts.deviceKeys(id).audioEqCRange] = 2
    assert.equal(compare(frame).length, 1)
    entries.pop()
    assert.equal(compare(frame).length, 0)
  }
})
