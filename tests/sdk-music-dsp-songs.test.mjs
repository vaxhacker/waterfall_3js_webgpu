import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults } from './music-dsp.mjs'
import { MusicDocuments, MusicProject, MusicTransport, deviceBank, constellation, fresh, generators } from './midi/workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return new MusicDocuments(project, transport)
}

test('only new devices opt in, including after saving an old song', t => {
  const source = desk(t), target = desk(t)
  const changed = d => d.dials.some(f => f.key === 'soundVersion')
  const chain = [...deviceBank.values()].filter(changed)
  const rack = Object.values(constellation).filter(changed)
  const seq = source.project.sequence
  for (const [i, d] of chain.entries()) seq.editChain(i + 1, { add: d.id })
  seq.setGenerator(1, { active: 'junglegym', patches: { junglegym: defaults(generators.junglegym) } })
  source.project.setConstellation(Object.fromEntries(rack.map(d => [d.id, fresh(d.id)])))
  const song = JSON.parse(source.save())
  function patches(song) {
    return [
      ...chain.map((d, i) => song.chains[i].patches[d.id]),
      ...rack.map(d => song.constellation[d.id].patch),
      song.tracks[0].generator.patches.junglegym,
    ]
  }
  for (const p of patches(song)) assert.equal(p.soundVersion, 1)
  target.load(JSON.stringify(song))
  assert.deepEqual(patches(JSON.parse(target.save())), patches(song))
  assert.equal(target.project.frame(0).soundVersion, 1)
  assert.equal(song.soundVersion, 1)
  assert.throws(() => target.load(JSON.stringify({ ...song, soundVersion: 2 })))
  delete song.soundVersion
  for (const p of patches(song)) delete p.soundVersion
  target.load(JSON.stringify(song))
  assert.equal(target.project.frame(0).soundVersion, 0)
  const restored = target.save()
  assert.equal(JSON.parse(restored).soundVersion, 0)
  for (const p of patches(JSON.parse(restored))) assert.equal(p.soundVersion, 0)
  source.load(restored)
  assert.deepEqual(patches(JSON.parse(source.save())), patches(JSON.parse(restored)))
  source.project.sequence.editChain(16, { add: 'turnstile' })
  assert.equal(source.project.sequence.chain(16).patches.turnstile.soundVersion, 1)
  const bad = structuredClone(song)
  const p = patches(bad)[0]
  delete p[Object.keys(p)[0]]
  assert.throws(() => target.load(JSON.stringify(bad)))
  patches(song)[0].soundVersion = 2
  assert.throws(() => target.load(JSON.stringify(song)))
  delete song.chains[0].patches
  delete song.tracks[0].generator.patches.junglegym
  target.load(JSON.stringify(song))
  for (const p of patches(JSON.parse(target.save()))) assert.equal(p.soundVersion, 0)
})
