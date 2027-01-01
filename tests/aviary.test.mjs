import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['aviary', 'wildlife', 'recipe', 'settings', 'modulation', 'strip-catalog']
      .map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', minify: true,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Birds recipes cover each phrase and preserve all levels, wildlife, flock and routing', () => {
  const { sources } = m.mixerBuses.find(strip => strip.id === 'Birds')
  assert.deepEqual(sources, ['audioCalls', 'audioBirdsong', 'audioMacaw'])
  assert.equal(new Set(m.aviaryKeys).size, 14)
  const preserved = [...sources, 'audioNatureDistance', 'audioNatureSeed']
  const sound = m.aviaryKeys.filter(key => !preserved.includes(key)).sort()
  for (const key of m.aviaryKeys) assert.ok(m.assignable(key), key)
  const phrases = new Set()
  const before = { ...m.defaults, birds: 8, audioCalls: 85, audioBirdsong: 42, audioMacaw: 37,
    audioCrickets: 18, audioNatureDistance: 63, audioNatureSeed: 1522, routes: { audioSongPitch: 3 } }
  for (const { name, patch } of m.aviaryPresets) {
    assert.deepEqual(Object.keys(patch).sort(), sound, name)
    for (const [key, value] of Object.entries(patch)) {
      const [, min, max, step] = m.controls[key]
      assert.ok(value >= min && value <= max, key)
      const ticks = (value - min) / step
      assert.ok(Math.abs(ticks - Math.round(ticks)) < 1e-6, key)
    }
    assert.deepEqual(m.applyPatch(before, patch), { ...before, ...patch }, name)
    assert.ok(sources.every(key => m.applyPatch(m.defaults, patch)[key] === 0))
    phrases.add(patch.audioSongType)
  }
  assert.deepEqual([...phrases].sort(), m.songNames.map((_, i) => i + 1))
})

test('songbird and cricket distance change only their own gain and filter', () => {
  const group = () => ({ frequency: {}, gain: {}, connect(to) { to.from = this; return to } })
  const Birds = group(), Crickets = group()
  const voice = m.wildlifeVoices({ ctx: { sampleRate: 48000 }, filter: group, gain: group,
    set: (param, value) => { param.value = value },
  }, { Birds, Crickets })
  const read = bus => [bus.from.frequency.value, bus.from.from.gain.value]
  const play = (audioNatureDistance, audioCricketDistance) => {
    voice.update({ ...m.defaults, audioBirdsong: 40, audioCrickets: 31, audioNatureDistance, audioCricketDistance })
    return [read(Birds), read(Crickets)]
  }
  const [song, chirp] = play(0, 0)
  const [farSong, nearChirp] = play(100, 0)
  const [nearSong, farChirp] = play(0, 100)
  assert.deepEqual(nearSong, song)
  assert.deepEqual(nearChirp, chirp)
  assert.ok(farSong.every((value, i) => value < song[i]))
  assert.ok(farChirp.every((value, i) => value < chirp[i]))
})

test('Aviary displays the exact stereo positions used by the answering pair, including hard pan', () => {
  for (const audioSongPan of [-100, -87, -50, -1, 0, 34, 73, 100]) {
    for (const audioSongWidth of [0, 1, 50, 69, 100]) {
      const s = { ...m.wildlife.defaults, audioSongPan, audioSongWidth, audioSongReply: 100 }
      const { left, right } = m.songPerches(audioSongPan, audioSongWidth)
      assert.ok(left >= -100 && right <= 100 && left <= right)
      for (const index of [0, 1, 17, 63]) {
        const pan = m.songPhrase(s, index).map(n => n.pan * 100)
        assert.ok(Math.abs(Math.min(...pan) - left) < 1e-9)
        assert.ok(Math.abs(Math.max(...pan) - right) < 1e-9)
      }
    }
  }
})

test('recorded birds append to the five old choices and ship with paired takes and credits', async () => {
  const { readFile } = await import('node:fs/promises')
  const notices = await readFile('packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt', 'utf8')
  assert.equal(m.firstRecording, m.songNames.length + 1)
  assert.equal(m.controls.audioSongType[2], m.songNames.length + m.birdRecordings.length)
  assert.equal(new Set(m.birdRecordings.map(b => b.file)).size, m.birdRecordings.length)
  assert.ok(m.birdRecordings.length >= 14)
  for (const bird of m.birdRecordings) {
    const bytes = await readFile('packages/waterfall-core/public/audio/aviary/' + bird.file + '.mp3')
    assert.ok(bytes.length > 10000 && bytes.length < 180000, bird.name)
    assert.ok(notices.includes(bird.file + '.mp3') && notices.includes(bird.credit))
    const [a, b] = bird.takes
    assert.equal(a.offset, 0)
    assert.ok(b.offset > a.duration)
    assert.notDeepEqual(a.peaks, b.peaks)
    for (const take of bird.takes) {
      assert.ok(take.duration > 0.5)
      assert.ok(Math.max(...take.peaks) > 25 && Math.max(...take.peaks) <= 75)
    }
  }
})

test('recorded pairs exchange takes and perches without cutting into a slowed call', () => {
  for (const bird of m.birdRecordings) {
    for (const audioSongPitch of [-18, 0, 12]) {
      const s = { ...m.wildlife.defaults, audioSongPitch, audioSongPace: 2.5, audioSongReply: 100, audioSongWidth: 100 }
      const [lead, answer] = m.recordedPhrase(s, 0, bird)
      assert.equal(lead.pan, -answer.pan)
      assert.equal(Math.abs(lead.pan), 1)
      assert.equal(lead.length, lead.clip.duration / 2 ** (audioSongPitch / 12))
      assert.ok(answer.when > lead.length && answer.level < lead.level)
      assert.notEqual(lead.clip, answer.clip)
      assert.equal(answer.clip, m.recordedPhrase(s, 1, bird)[0].clip)
      assert.deepEqual(m.recordedPhrase({ ...s, audioSongReply: 0 }, 0, bird), [lead])
      assert.ok(m.recordedPhrase({ ...s, audioSongPace: 1 }, 0, bird)[1].when > answer.when)
      assert.ok(m.recordedPhrase({ ...s, audioSongPan: 100 }, 0, bird).every(n => n.pan === 1))
    }
  }
})

test('the scheduler borrows on demand, plays both regions, and releases the loan on silence', async () => {
  const starts = [], requests = [], releases = []
  const buffer = {}
  const shelf = {
    borrow(i) {
      requests.push(i)
      return { ready: Promise.resolve(buffer), release: () => releases.push(i) }
    },
  }
  const node = () => ({ gain: { setValueAtTime() {} }, pan: {}, connect: dest => dest })
  const ctx = {
    currentTime: 0, sampleRate: 44100,
    createBufferSource() {
      return { ...node(), playbackRate: {}, start(...args) {
        assert.equal(this.buffer, buffer)
        starts.push([...args, this.playbackRate.value])
      }, stop() {} }
    },
  }
  const voice = m.wildlifeVoices({ ctx, gain: node, filter: node, pan: node, set() {} }, { Birds: node(), Crickets: node() }, shelf)
  const state = { ...m.wildlife.defaults, audioSongType: m.firstRecording, audioSongGap: 45, audioSongReply: 100 }
  voice.update(state)
  assert.deepEqual(requests, [])
  state.audioBirdsong = 60
  voice.update(state)
  voice.schedule(state, 0, 0.14)
  await voice.ready
  for (let now = 0.04; now < 9; now += 0.04) {
    ctx.currentTime = now
    voice.update(state)
    voice.schedule(state, now, now + 0.14)
  }
  assert.deepEqual(requests, [0])
  assert.deepEqual(starts.map(a => a.slice(1)), m.recordedPhrase(state, 0, m.birdRecordings[0])
    .map(({ clip, rate }) => [clip.offset, clip.duration, rate]))
  voice.update({ ...state, audioBirdsong: 0 })
  voice.close()
  assert.deepEqual(releases, [0])
})
