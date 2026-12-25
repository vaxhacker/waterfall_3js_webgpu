import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'simulation/instruments/apollo/apollo-design','simulation/instruments/apollo/apollo','simulation/sound/audio-design','simulation/scenes/sharing/config','simulation/modulation/modulation','simulation/settings/settings','simulation/sound/mixer/mixer',
      'interface/apps/instrument-catalog','interface/apps/app-directory','interface/sound/mixer/mixer-address',
    ].map(file => `export * from './src/${file}'`).join('\n'),
  },
  platform:'node', format:'esm', bundle:true, write:false, minify:true, target:'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.apollo.defaults)
const reels = m.apolloReels

test('APOLLO has its own channel, stays off in legacy scenes, and supports saved routes and local presets', () => {
  const legacy = {...m.defaults}
  for (const key of keys) {
    delete legacy[key]
    assert.ok(m.assignable(key), key)
    assert.deepEqual(m.controls[key],m.apollo.controls[key])
    assert.equal(m.instrumentFor(key),'apollo')
    assert.deepEqual(m.mixerAddress(key),{track:'Apollo', device:'Source'})
  }
  assert.equal(m.validateSettings(legacy).audioApollo,0)
  assert.equal(m.instrumentOn('Apollo'), 'apollo')
  assert.equal(m.instrumentOn('Scripture'), 'scripture')
  assert.deepEqual(m.mixerBuses.find(strip=>strip.id==='Field').sources,['audioField'])
  assert.deepEqual(m.findApps('houston').ids,['apollo'])
  const local = keys.filter(key=>!['audioApollo','audioApolloReel','audioApolloCall','audioApolloGenesis'].includes(key))
  assert.equal(m.apolloPresets.length,5)
  for (const {name,patch} of m.apolloPresets) {
    assert.deepEqual(Object.keys(patch).sort(),local.sort(),name)
    const current = {...m.defaults,...patch,audioApollo:42,audioApolloReel:11,audioApolloCall:4,
      routes:{audioApollo:9,audioApolloScan:16}}
    assert.deepEqual(m.validateSettings(current),current)
  }
})

test('Apollo 8 is an explicit choice, separate from saved Apollo 11 reels and routes', () => {
  const saved = {...m.defaults,audioApollo:44,audioApolloReel:11,audioApolloCall:5,
    routes:{audioApolloReel:9,audioApolloScan:16}}
  delete saved.audioApolloGenesis
  assert.equal(m.validateSettings(saved).audioApolloGenesis,0)
  assert.equal(m.startingReel(m.validateSettings(saved)),11)
  assert.equal(reels.length,12)
  assert.equal(m.controls.audioApolloReel[2],11)
  assert.equal(m.defaults.audioApolloGenesis,0)
  assert.ok(Object.values(m.audioPresets).every(patch=>!patch.audioApolloGenesis))
  assert.deepEqual(m.findApps('genesis').ids,['apollo','scripture'])
  assert.deepEqual(m.findApps('sweet wine').ids,['scripture'])
  const {patch} = m.apolloGenesis
  const take = {...saved,...patch}
  assert.deepEqual(m.validateSettings(take),take)
  assert.equal(take.audioApollo,44)
  assert.equal(take.audioApolloReel,11)
  assert.equal(take.audioApolloCall,0)
  assert.equal(m.startingReel(take),m.genesisReel)
  assert.equal(m.startingReel({...take,audioApolloReel:0}),m.genesisReel)
  for (const key of ['audioApolloNoise','audioApolloFade','audioApolloScan','audioApolloNudge']) assert.equal(patch[key],0)
  assert.ok(Object.keys(patch).every(key=>keys.includes(key)))
})

test('Christmas Eve has one credited tape, six speaker cues and its own repeat in Flight and Scan', async () => {
  const reel = m.genesisReel
  const tape = m.apolloTapes[reel]
  assert.equal(tape.mission,8)
  assert.equal(tape.duration,115.6)
  assert.equal(tape.calls.length,6)
  const notice = await readFile('public/THIRD-PARTY-NOTICES.txt','utf8')
  const path = `audio/apollo/${tape.file}.mp3`
  const bytes = (await stat(`public/${path}`)).size
  assert.ok(Math.abs(bytes / 5000 - tape.duration) < 1 && bytes < 600_000)
  assert.ok(notice.includes('ap8_xmas_eve.mp3') && notice.includes(path))
  const traces = JSON.parse(await readFile('src/simulation/instruments/apollo/apollo-envelopes.json','utf8'))
  assert.match(traces[tape.file],/^[0-9a-z]{384}$/)
  for (const [call,mark] of tape.calls.entries()) {
    assert.ok(mark.name.startsWith(['Anders','Lovell','Borman'][Math.floor(call/2)]))
    assert.ok(mark.stop <= tape.duration && mark.stop - mark.start >= 5)
    assert.ok(call ? mark.start >= tape.calls[call-1].stop : mark.start === 0)
    for (const scan of [true,false]) {
      const entry = m.segment({reel,call,scan})
      assert.equal(entry.offset,mark.start)
      assert.equal(entry.end,scan ? mark.stop : tape.duration)
      assert.deepEqual(m.following(entry),m.segment({reel,call:scan ? (call + 1) % 6 : 0,scan}))
    }
  }
})

test('Every reel has source credit, six chronological entries, measured overview and compressed media', async () => {
  let duration = 0, bytes = 0
  const notice = await readFile('public/THIRD-PARTY-NOTICES.txt','utf8')
  const traces = JSON.parse(await readFile('src/simulation/instruments/apollo/apollo-envelopes.json','utf8'))
  const time = t=>[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
  for (const [i,reel] of reels.entries()) {
    const path = 'audio/apollo/'+reel.file+'.mp3'
    const size = (await stat('public/'+path)).size
    assert.ok(Math.abs(size / 5000 - reel.duration) < 1)
    assert.ok(notice.includes(time(reel.from)+'–'+time(reel.from+reel.duration)+'  '+path))
    assert.ok(notice.includes('Apollo-11_Day-0'+reel.day+'-Highlights.mp3'))
    assert.match(traces[reel.file],/^[0-9a-z]{384}$/)
    assert.ok(reel.duration >= 180)
    assert.equal(reel.calls.length,6)
    assert.equal(reel.calls[0].start,0)
    for (const [j,call] of reel.calls.entries()) {
      assert.ok(call.stop <= reel.duration && call.stop - call.start >= 5)
      if (j) assert.ok(call.start >= reel.calls[j-1].stop)
    }
    if (i) assert.ok(reel.day > reels[i-1].day || reel.from >= reels[i-1].from+reels[i-1].duration)
    bytes += size
    duration += reel.duration
  }
  assert.equal(duration,3993)
  assert.ok(bytes < 20_000_000)
})

test('Flight preserves complete reels. Scan advances through 72 exchanges and wraps only after the last one', () => {
  for (const scan of [false,true]) {
    let cursor = m.segment({reel:0,call:0,scan})
    const first = cursor
    let count = 0
    do {
      const reel = reels[cursor.reel]
      const mark = reel.calls[cursor.call]
      assert.equal(cursor.offset,mark.start)
      assert.equal(cursor.end,scan ? mark.stop : reel.duration)
      cursor = m.following(cursor)
      count++
    } while ((cursor.reel || cursor.call) && count < 80)
    assert.deepEqual(cursor,first)
    assert.equal(count,scan ? 72 : 12)
  }
  const jump = m.segment({reel:1,call:3,scan:false})
  assert.ok(jump.offset>0 && jump.end===reels[1].duration)
})

test('beat assistance defaults off, acts only toward the nearest beat and cannot quantize a start', () => {
  for (let at=50;at<=51;at+=.001) {
    const nearest = Math.round(at*2)/2
    assert.equal(m.nudge(at,m.defaults.audioApolloNudge,0,.5),at)
    for (const amount of [1,9,24]) {
      const nudged = m.nudge(at,amount,0,.5)
      assert.ok(Math.abs(nudged-at)<=amount/1000+1e-9)
      assert.ok(Math.abs(nudged-nearest)<=Math.abs(at-nearest)+1e-9)
      assert.ok(Math.abs(nudged-nearest)>=.799*Math.abs(at-nearest)-1e-9)
    }
  }
})
