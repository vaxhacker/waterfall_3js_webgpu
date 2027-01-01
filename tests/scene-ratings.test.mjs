import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({ entryPoints: ['packages/waterfall-core/src/sim/star-ratings.ts'], bundle: true, format: 'esm', write: false })
const { appCriteria, rate, ratingsJSON, readRatings, sceneCriteria, wholeStars, writeRatings } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const criterionIds = Object.keys(sceneCriteria), appIds = Object.keys(appCriteria)
const scenes = [{ name: 'Rain', group: 'One' }, { name: 'Ice', group: 'Two' }, { name: 'Fire', group: 'Two' }]
const apps = [{ id: 'infinity', name: '∞', group: 'Rhythm' }, { id: 'agate', name: 'Agate', group: 'Rhythm' }]
const exported = (sceneRatings, appRatings) => JSON.parse(ratingsJSON(
  { ratings: sceneRatings, criteria: sceneCriteria, catalog: scenes }, { ratings: appRatings, criteria: appCriteria, catalog: apps }, '1.5.0', '2026-12-23'))

test('stars are kept per scene and category, and can be taken away', () => {
  const none = new Map()
  const some = rate(rate(rate(none, 'Ice', 'water', 5), 'Ice', 'sound', 2), 'Rain', 'overall', 4)
  assert.equal(none.size, 0)
  assert.deepEqual(some.get('Ice'), { water: 5, sound: 2 })
  assert.deepEqual(readRatings(writeRatings(some), criterionIds), some)
  const fewer = rate(rate(some, 'Ice', 'water', 0), 'Ice', 'sound', 0)
  assert.deepEqual([...fewer.keys()], ['Rain'], 'a scene without stars is not kept')
})

test('damaged stars are left out and renamed scenes keep theirs', () => {
  for (const data of [null, '', '{', '[]', '7', 'null']) assert.equal(readRatings(data, criterionIds).size, 0)
  const saved = JSON.stringify({ Old: { overall: 3 }, Bad: { overall: 9, water: 2.5, sound: '4', other: 3 }, Ice: null })
  assert.deepEqual([...readRatings(saved, criterionIds, new Map([['Old', 'Rain']]))], [['Rain', { overall: 3 }]])
})

test('the export has only rated scenes, in the order of the library', () => {
  let ratings = new Map()
  for (const id of criterionIds.toReversed()) ratings = rate(ratings, 'Fire', id, 3)
  ratings = rate(rate(ratings, 'Rain', 'picture', 1), 'Gone', 'overall', 5)
  const data = exported(ratings, new Map())
  assert.deepEqual([data.version, data.exported, data.stars], ['1.5.0', '2026-12-23', '1 to 5'])
  assert.deepEqual(data.scenes[0], { name: 'Rain', group: 'One', picture: 1 })
  assert.deepEqual(Object.keys(data.scenes[1]), ['name', 'group', ...criterionIds])
  assert.equal(data.scenes.length, 2)
  assert.deepEqual(data.apps, [])
})

test('apps have their own part of the export, and their own categories', () => {
  let ratings = new Map()
  for (const id of appIds.toReversed()) ratings = rate(ratings, 'agate', id, 2)
  ratings = rate(rate(ratings, 'infinity', 'fun', 5), 'gone', 'overall', 1)
  assert.deepEqual(readRatings(writeRatings(ratings), appIds), ratings)
  assert.equal(readRatings(writeRatings(ratings), criterionIds).get('infinity'), undefined)
  const data = exported(rate(new Map(), 'Ice', 'overall', 3), ratings)
  assert.deepEqual(data.scenes, [{ name: 'Ice', group: 'Two', overall: 3 }])
  assert.deepEqual(data.apps[0], { name: '∞', id: 'infinity', group: 'Rhythm', fun: 5 })
  assert.deepEqual(Object.keys(data.apps[1]), ['name', 'id', 'group', ...appIds])
  assert.equal(data.apps.length, 2)
})

test('Overall stands for a scene, or else the average of the other stars', () => {
  assert.equal(wholeStars(undefined), 0)
  assert.equal(wholeStars({ overall: 2, water: 5 }), 2)
  assert.equal(wholeStars({ water: 5, sound: 4, camera: 4 }), 4)
})
