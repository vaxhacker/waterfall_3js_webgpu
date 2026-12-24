import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

const usual = { kind: 'Both', hold: 60 }
/** The same numbers in every run. */
const numbers = (seed = 99991) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

test('scenes and tours never repeat within the last twenty and never flash', () => {
  const picks = new m.RandomPicks(numbers())
  for (const [kind, name] of [['scene', ({ scene }) => scene], ['tour', ({ tour }) => tour.name]]) {
    const seen = []
    for (let i = 0; i < 400; i++) {
      const stop = picks[kind]()
      picks.saw(stop)
      assert.ok(!seen.slice(-m.memory).includes(name(stop)), `${kind} ${name(stop)} again`)
      assert.equal(kind === 'scene' ? m.sceneFlashes(m.presetView(stop.scene)) : m.tourFlashes(stop.tour), false)
      seen.push(name(stop))
    }
    assert.ok(new Set(seen).size > (kind === 'scene' ? 250 : 60), 'most of the library comes up')
  }
})

test('the button leaves out the scene on screen, also when that was opened by hand', () => {
  const picks = new m.RandomPicks(numbers(48271))
  picks.ready = picks.scene()
  const { scene } = picks.ready
  assert.notEqual(picks.take(scene).scene, scene)
  const { ready } = picks
  assert.equal(picks.take(0), ready, 'the one that was prepared')
  assert.ok(picks.scenes.length === 4 && picks.scenes.includes(0))
})

test('each kind shows what it says, and Both has a tour after every three scenes', () => {
  const shown = (kind, after) => {
    const random = new m.RandomMode(new m.RandomPicks(numbers(11)), { ...usual, kind }, after)
    return Array.from({ length: 12 }, () => (random.advance().scene === undefined ? 'T' : 's')).join('')
  }
  assert.equal(shown('Scenes'), 'ssssssssssss')
  assert.equal(shown('Tours'), 'TTTTTTTTTTTT')
  assert.equal(shown('Both'), 'sTsssTsssTss')
  assert.equal(shown('Both', m.tours[0]), 'sssTsssTsssT')
})

test('a scene stays for the time chosen, and another choice counts at once', () => {
  const random = new m.RandomMode(new m.RandomPicks(numbers()), { kind: 'Scenes', hold: 60 })
  assert.equal(random.stay(20), false)
  assert.equal(random.remaining, 40)
  const { next } = random
  random.choose({ kind: 'Scenes', hold: 30 })
  assert.deepEqual([random.remaining, random.next === next], [10, true])
  random.choose({ kind: 'Tours', hold: 30 })
  assert.equal(random.next.scene, undefined)
  assert.ok(random.stay(10))
  random.advance()
  assert.equal(random.remaining, 30)
})

test('stored choices are read, and anything else gives Both and one minute', () => {
  assert.deepEqual(m.readRandomChoices('{"kind":"Tours","hold":300}'), { kind: 'Tours', hold: 300 })
  for (const text of [null, '', 'null', '{', '[]', '{"kind":"All","hold":7}', '{"hold":"60"}'])
    assert.deepEqual(m.readRandomChoices(text), usual, String(text))
})

test('a tour keeps Random when it is saved or sent, and an older version still opens it', () => {
  const [tour] = m.tours
  const random = m.withEnding(tour, 'Random')
  assert.deepEqual(m.endings.map((ending) => m.tourEnding(m.withEnding(random, ending))), [...m.endings])
  assert.ok(m.sameTour(m.withEnding(random, 'Loop'), tour) && !m.sameTour(random, tour))
  for (const copy of [m.parseTour(JSON.stringify(random)), m.tourShelf(m.saveTour(null, random)).tours[0], m.readTourEntry(m.tourEntry(random))])
    assert.ok(m.sameTour(copy, random))
  // What an older version requires: a true or false for Loop. It leaves out the rest.
  const { random: _, ...older } = JSON.parse(JSON.stringify(random))
  assert.equal(m.tourEnding(m.parseTour(JSON.stringify(older))), 'Stop')
  assert.throws(() => m.parseTour(JSON.stringify({ ...older, random: 'yes' })))
  // Tours from before this open as they did, and the built-in ones all loop.
  assert.ok(m.tours.every((tour) => m.tourEnding(tour) === 'Loop' && !('random' in m.parseTour(JSON.stringify(tour)))))
})
