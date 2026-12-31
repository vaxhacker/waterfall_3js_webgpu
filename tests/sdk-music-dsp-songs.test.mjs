import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MusicDocuments, MusicProject, MusicTransport, addDevice, studioApp } from './midi/workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return new MusicDocuments(project, transport)
}

test('songs store full patches for the chain, generator and rack, with independent app power', t => {
  const source = desk(t), target = desk(t)
  const { project } = source
  const track = project.addMidiTrack()
  addDevice(project, track, 'chain:turnstile')
  addDevice(project, track, 'constellation:floodbell')
  project.sequence.setGenerator(track, { active: 'junglegym', patches: {} })
  studioApp(project, 'lfo').setBypassed(true)
  const text = source.save()
  const data = JSON.parse(text)
  assert.ok(!text.includes('highQualityAudio'))
  assert.deepEqual(data.bypassedApps, ['lfo'])
  target.load(text)
  assert.equal(target.save(), text)
  assert.equal(target.project.frame(0).highQualityAudio, 1)
  const omitDial = patch => delete patch[Object.keys(patch)[0]]
  for (const corrupt of [
    song => omitDial(song.chains[0].patches.turnstile),
    song => omitDial(song.constellation.floodbell.patch),
    song => omitDial(song.tracks[0].generator.patches.junglegym),
    song => delete song.chains[0].patches,
    song => delete song.tracks[0].generator.patches.junglegym,
    song => delete song.tracks[0].effects,
    song => delete song.constellation.floodbell.channel,
    song => delete song.trackLayout,
    song => song.bypassedApps.push('lfo'),
    song => { song.settings.highQualityAudio = 0 },
  ]) {
    const song = structuredClone(data)
    corrupt(song)
    assert.throws(() => target.load(JSON.stringify(song)), String(corrupt))
    assert.equal(target.save(), text)
  }
  target.revert()
  assert.equal(target.save(), desk(t).save())
})
