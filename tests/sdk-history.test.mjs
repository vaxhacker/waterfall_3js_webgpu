import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { metafile, outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/sdk/history.ts'], bundle: true, write: false,
  format: 'esm', target: 'es2022', platform: 'neutral', metafile: true,
})
const { DocumentHistory } = await import('data:text/javascript;base64,' +
  Buffer.from(outputFiles[0].contents).toString('base64'))

function text(value) {
  if (typeof value !== 'string') throw new TypeError('Expected text')
  return value
}

test('document history only imports the shared tree', () => {
  assert.deepEqual(Object.keys(metafile.inputs).sort(), ['packages/waterfall-core/sdk/history.ts', 'packages/waterfall-core/src/sim/history-tree.ts'])
})

test('typing groups, commits and ungrouped changes each have their own undo boundary', () => {
  const notes = new DocumentHistory('')
  notes.undo()
  assert.equal(notes.canUndo, false)
  notes.edit('h', 'typing')
  notes.edit('hi', 'typing')
  notes.commit()
  notes.edit('hi!', 'typing')
  notes.edit('Hi!', 'case')
  notes.edit('Hi')
  notes.edit('Hello')
  for (const expected of ['Hi', 'Hi!', 'hi!', 'hi', '']) {
    assert.ok(notes.canUndo)
    notes.undo()
    assert.equal(notes.value, expected)
  }
  assert.equal(notes.canUndo, false)
  for (const expected of ['hi', 'hi!', 'Hi!', 'Hi', 'Hello']) {
    assert.ok(notes.canRedo)
    notes.redo()
    assert.equal(notes.value, expected)
  }
  assert.equal(notes.canRedo, false)
  notes.redo()
  assert.equal(notes.value, 'Hello')
})

test('a gesture that returns to its starting value leaves the previous step alone', () => {
  const level = new DocumentHistory(0)
  level.edit(1)
  level.edit(2, 'drag')
  level.edit(1, 'drag')
  level.edit(1)
  level.undo()
  assert.equal(level.value, 0)
  level.redo()
  assert.equal(level.value, 1)
  assert.equal(level.canRedo, false)
})

test('undo and redo finish the group, and a new edit replaces only the remaining redo path', () => {
  const notes = new DocumentHistory('a')
  notes.edit('ab', 'typing')
  notes.undo()
  notes.redo()
  notes.edit('abc', 'typing')
  notes.edit('old')
  notes.undo()
  notes.undo()
  assert.equal(notes.value, 'ab')
  notes.edit('ab', 'typing')
  assert.ok(notes.canRedo)
  notes.edit('new', 'typing')
  notes.redo()
  assert.equal(notes.value, 'new')
  assert.equal(notes.canRedo, false)
  notes.undo()
  assert.equal(notes.value, 'ab')
  assert.deepEqual(notes.snapshot().values, ['a', 'ab', 'new'])
})

test('two documents keep independent groups, saved values and restore positions', () => {
  const a = new DocumentHistory('first')
  const b = new DocumentHistory('second')
  a.edit('one', 'typing')
  b.edit('two', 'typing')
  a.edit('one!', 'typing')
  a.edit('one more')
  a.undo()
  const saved = a.snapshot()
  const reopened = DocumentHistory.restore(JSON.parse(JSON.stringify(saved)), text)
  a.edit('replacement')
  b.edit('two!', 'typing')
  b.undo()
  assert.equal(b.value, 'second')
  assert.equal(reopened.value, 'one!')
  reopened.undo()
  assert.equal(reopened.value, 'first')
  reopened.redo()
  reopened.redo()
  assert.equal(reopened.value, 'one more')
  assert.equal(a.value, 'replacement')
  assert.deepEqual(saved.values, ['first', 'one!', 'one more'])
})

test('invalid snapshots, including bad redo values, leave the active document untouched', () => {
  let active = new DocumentHistory('live')
  active.edit('typing', 'typing')
  const saved = active.snapshot()
  for (const bad of [
    null, [], {}, Object.create(saved), { ...saved, version: 2 },
    ...[-1, 0.5, 2, NaN, Infinity, '1'].map(at => ({ ...saved, at })),
    { ...saved, values: [] }, { ...saved, values: 'no' },
    { ...saved, values: [1, 'ok'] }, { ...saved, at: 0, values: ['ok', 1] },
  ]) {
    assert.throws(() => { active = DocumentHistory.restore(bad, text) }, TypeError)
    assert.deepEqual(active.snapshot(), saved)
  }
  active.edit('done', 'typing')
  active.undo()
  assert.equal(active.value, 'live')
})
