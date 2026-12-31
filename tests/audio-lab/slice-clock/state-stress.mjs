import assert from 'node:assert/strict'
import { copy, paste, select } from './patterns.mjs'

// The editor can be narrower than its backing cells. Keep the last cell
// distinguishable even when only the first few are visible.
function pattern(steps, width, tail) {
  return { steps, grid: { width, gates: [...Array(31).fill(.5), tail] } }
}

for (let steps = 2; steps <= 32; steps++) {
  for (let saved = 2; saved <= 32; saved++) {
    const width = steps === 32 ? 2 : steps + 1
    const bank = new Map([[0, pattern(saved, saved, 0)], [7, pattern(5, 5, .5)]])
    const loaded = { selected: 0, bank, live: pattern(steps, width, .25) }

    // Re-selecting at startup must neither recall stale data nor save early.
    const copied = copy(select(loaded, 0))
    assert.deepEqual(copied.live, pattern(steps, width, .25))
    copied.live.grid.gates[31] = .75
    assert.deepEqual(copied.bank.get(0), pattern(saved, saved, 0))

    const away = select(copied, 7)
    copied.live.grid.gates[31] = 0
    assert.deepEqual(copied.bank.get(0), pattern(saved, saved, 0))
    assert.deepEqual(away.bank.get(0), pattern(steps, width, .75))
    assert.deepEqual(away.live, pattern(5, 5, .5))
    away.live.grid.gates[31] = 1
    assert.deepEqual(away.bank.get(7), pattern(5, 5, .5))

    const pasted = paste(away)
    assert.deepEqual(pasted.live, pattern(steps, width, .75))
    pasted.live.grid.gates[31] = 1
    assert.deepEqual(pasted.bank.get(7), pattern(steps, width, .75))
    assert.deepEqual(pasted.bank.get(0), pattern(steps, width, .75))
    assert.notEqual(pasted.bank.get(0).grid.gates, pasted.bank.get(7).grid.gates)

    // A second paste still follows the source slot after another round trip.
    const back = select(pasted, 0)
    assert.deepEqual(back.live, pattern(steps, width, .75))
    back.live.grid.gates[31] = .125
    const again = select(back, 7)
    assert.deepEqual(again.live, pattern(steps, width, 1))
    assert.deepEqual(paste(again).live, pattern(steps, width, .125))
  }
}
