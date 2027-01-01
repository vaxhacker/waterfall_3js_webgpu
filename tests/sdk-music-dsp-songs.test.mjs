// Every device in one song: what a file holds of its settings, and what a reader refuses.
import assert from 'node:assert/strict'
import { test } from 'node:test'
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

test('a song keeps the settings of every device and refuses a value out of range', t => {
  const source = desk(t), target = desk(t)
  const { sequence } = source.project
  const chain = [...deviceBank.values()]
  const track = i => 1 + i % 16
  for (const [i, d] of chain.entries()) sequence.editChain(track(i), { add: d.id })
  for (const [i, g] of Object.values(generators).entries()) {
    const n = track(i)
    const { patches } = sequence.generator(n)
    const patch = Object.fromEntries(g.dials.map(d => [d.key, d.value]))
    sequence.setGenerator(n, { active: g.id, patches: { ...patches, [g.id]: patch } })
  }
  // The effects share the Master, each in its own place.
  const effects = Object.keys(constellation).filter(id => constellation[id].kind === 'effect')
  const rack = Object.fromEntries(Object.keys(constellation).map(id =>
    [id, effects.includes(id) ? fresh(id, 'Master', effects.indexOf(id)) : fresh(id)]))
  source.project.setConstellation(rack)

  const text = source.save()
  target.load(text)
  assert.equal(target.save(), text)
  for (const [i, d] of chain.entries()) {
    const { [d.id]: patch } = target.project.sequence.chain(track(i)).patches
    const start = { ...Object.fromEntries(d.dials.map(f => [f.key, f.value])), ...d.start }
    assert.deepEqual(patch, start, d.id)
  }
  for (const [i, g] of Object.values(generators).entries())
    assert.deepEqual(target.project.sequence.generator(track(i)).patches[g.id],
      sequence.generator(track(i)).patches[g.id], g.id)
  for (const [id, slot] of Object.entries(rack)) assert.deepEqual(target.project.constellation[id], slot, id)

  // One dial past its end is enough to refuse the file, and the open song stays.
  const over = {
    chain: song => { song.chains[0].patches[chain[0].id][chain[0].dials[0].key] = chain[0].dials[0].max + 1 },
    generator: song => {
      const [g] = Object.values(generators)
      song.tracks[0].generator.patches[g.id][g.dials[0].key] = g.dials[0].max + 1
    },
    constellation: song => {
      const [d] = Object.values(constellation)
      song.constellation[d.id].patch[d.dials[0].key] = d.dials[0].max + 1
    },
  }
  for (const [name, spoil] of Object.entries(over)) {
    const song = JSON.parse(text)
    spoil(song)
    assert.throws(() => target.load(JSON.stringify(song)), name)
    assert.equal(target.save(), text)
  }
})

test('Cabinet adds only the missing response switch to older songs', t => {
  const source = desk(t), target = desk(t)
  source.project.sequence.editChain(1, { add: 'cabinet' })
  source.project.sequence.editChain(1, { add: 'cabinet~2' })
  const song = JSON.parse(source.save())
  const patch = song.chains[0].patches.cabinet
  assert.equal(Object.keys(patch).at(-1), 'audioCabResponse')
  assert.equal(patch.audioCabResponse, 0)
  delete patch.audioCabResponse
  delete song.chains[0].patches['cabinet~2'].audioCabResponse
  target.load(JSON.stringify(song))
  assert.deepEqual(target.project.sequence.chain(1).patches.cabinet, source.project.sequence.chain(1).patches.cabinet)
  patch.audioCabResponse = 1
  target.load(JSON.stringify(song))
  const saved = target.save()
  assert.equal(JSON.parse(saved).chains[0].patches.cabinet.audioCabResponse, 1)
  assert.equal(JSON.parse(saved).chains[0].patches['cabinet~2'].audioCabResponse, 0)
  patch.audioCabResponse = .5
  assert.throws(() => target.load(JSON.stringify(song)))
  delete patch.audioCabResponse
  delete patch.audioCabMic1Aim
  assert.throws(() => target.load(JSON.stringify(song)))
  assert.equal(target.save(), saved)
})
