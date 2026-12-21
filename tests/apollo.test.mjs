import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'sim/apollo-design','sim/apollo','sim/config','sim/modulation','sim/settings','sim/mixer',
      'ui/instrument-catalog','ui/app-directory','ui/mixer-address',
    ].map(file => `export * from './src/${file}'`).join('\n'),
  },
  platform:'node', format:'esm', bundle:true, write:false, minify:true, target:'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.apollo.defaults)
const reels = m.apolloReels

test('APOLLO shares Recording, stays off in legacy scenes, and supports saved routes and local presets', () => {
  const legacy = {...m.defaults}
  for (const key of keys) {
    delete legacy[key]
    assert.ok(m.assignable(key), key)
    assert.deepEqual(m.controls[key],m.apollo.controls[key])
    assert.equal(m.instrumentFor(key),'apollo')
    assert.deepEqual(m.mixerAddress(key),{track:'Field', device:'Source'})
  }
  assert.equal(m.validateSettings(legacy).audioApollo,0)
  assert.deepEqual(m.instrumentsOn('Field'),['field','apollo'])
  assert.deepEqual(m.mixerBuses.find(strip=>strip.id==='Field').sources,['audioField','audioApollo'])
  assert.deepEqual(m.findApps('houston').ids,['apollo'])
  const local = keys.filter(key=>!['audioApollo','audioApolloReel','audioApolloCall'].includes(key))
  for (const {name,patch} of m.apolloPresets) {
    assert.deepEqual(Object.keys(patch).sort(),local.sort(),name)
    const current = {...m.defaults,...patch,audioApollo:42,audioApolloReel:11,audioApolloCall:4,
      routes:{audioApollo:9,audioApolloScan:16}}
    assert.deepEqual(m.validateSettings(current),current)
  }
})

test('Every reel has source credit, six chronological entries, measured overview and compressed media', async () => {
  let duration = 0, bytes = 0
  const notice = await readFile('public/THIRD-PARTY-NOTICES.txt','utf8')
  const traces = JSON.parse(await readFile('src/sim/apollo-envelopes.json','utf8'))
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
