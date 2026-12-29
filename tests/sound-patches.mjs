import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { saveRecording } from './studio-listening.mjs'

const run = promisify(execFile)

// As in studio-levels.mjs, include the initial fade in the R128 check.
// The browser-only pass needs no external meter.
async function loudness(path) {
  const { stderr } = await run('ffmpeg', [
    '-hide_banner', '-nostats', '-threads', '1', '-filter_threads', '1', '-i', path,
    '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-',
  ])
  const lufs = Number(/I:\s+([-\d.]+) LUFS/.exec(stderr)?.[1])
  const truePeak = Number(/Peak:\s+([-\d.]+) dBFS/.exec(stderr)?.[1])
  assert.ok(Number.isFinite(lufs) && Number.isFinite(truePeak), `Missing R128 reading for ${path}`)
  return { lufs, truePeak }
}

// This function runs in Chrome. Keep the shared master, water recording,
// worklets and 40 ms note scheduler active on the offline clock.
async function render({ index, rate, seconds, listen, seed }) {
  const { SoundMixer, mixerBuses } = window.mixes
  const { name, dub, settings: s } = window.bank[index]
  const buses = mixerBuses.filter(b => b.sources.some(k => s[k] > 0)).map(b => b.id)
  const ctx = new OfflineAudioContext(2, rate * seconds, rate)
  const random = Math.random
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const convolver = ctx.createConvolver.bind(ctx)
  let count = 0, read = false
  ctx.createConvolver = () => {
    count++
    return convolver()
  }
  const mixer = new SoundMixer(ctx)
  const processors = new Set()
  const taps = ['TapeA', 'TapeB', ...buses]
  const readings = Object.fromEntries(taps.map(id => [id, []]))
  const db = x => Math.round(1000 * Math.log10(Math.max(1e-14, x))) / 100
  try {
    await window.checkStudio(mixer, processors)
    const tick = async i => {
      const t = i / 25
      if (name === 'Rainmaker / Hand pour' && !(i % 40)) s.audioRainmakerTilt = i % 80 ? -10 : 10
      mixer.update(13.6, 10, s, t)
      mixer.schedule(t)
      if (name === 'Steel / By hand' && !(i % 20)) mixer.playVoice('Steel', 2 * (i / 20 % 12), 0.85)
      if (name === 'Sankyoku / By hand' && !(i % 20)) mixer.playVoice('Sankyoku', i / 20 % 13, 0.85)
      await window.checkStudio(mixer, processors)
      read ||= mixer.readVoice('Scripture')?.status === 'speaking'
      if (i === 1) {
        if (s.audioApollo && mixer.readVoice('Apollo')?.status !== 'receiving') throw Error(`${name} missing speech`)
        // In time, a reading waits for its bar.
        if (s.audioScripture && !s.audioScriptureTiming && !read) throw Error(`${name} missing reading`)
        if (s.audioField && mixer.readField()?.take !== s.audioFieldTake) throw Error(`${name} missing recording`)
      }
      for (const id of taps) readings[id].push(Math.max(...mixer.meterLevels(id)))
    }
    await tick(0)
    // Wait for the selected impulse to replace the temporary gorge.
    const expected = s.audioRoom || s.audioSize !== 100 ? 2 : 1
    const deadline = performance.now() + 4500
    while (count < expected && performance.now() < deadline)
      await new Promise(resolve => setTimeout(resolve, 12))
    if (count !== expected) throw Error(`${name} failed to load its impulse on B`)
    const pending = []
    for (let i = 1; i < 25 * seconds; i++)
      pending.push(ctx.suspend(i / 25).then(() => tick(i)).finally(() => ctx.resume()))
    const [buffer] = await Promise.all([ctx.startRendering(), ...pending])
    if (s.audioScripture && !read) throw Error(`${name} missing reading`)
    if (listen) window.mixBuffer = buffer
    const master = window.statistics(buffer, 0, 1)
    const levels = Object.fromEntries(taps.map(id => [id, db(Math.max(...readings[id]) ** 2)]))
    // Median of each strip's 40 ms peak readings, excluding the opening fade.
    const typical = Object.fromEntries(taps.map(id => {
      const peaks = readings[id].slice(25).sort((a, b) => a - b)
      return [id, db(peaks[Math.floor(peaks.length / 2)] ** 2)]
    }))
    const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
    let left = 0, right = 0, mono = 0, peak = 0, floor = Infinity
    const size = rate / 10
    for (let i = 0; i < l.length; i += size) {
      let energy = 0
      for (let j = i; j < i + size; j++) {
        const a = l[j], b = r[j]
        peak = Math.max(peak, Math.abs(a), Math.abs(b))
        left += a * a
        right += b * b
        mono += ((a + b) / 2) ** 2
        energy += a * a + b * b
      }
      if (i >= rate) floor = Math.min(floor, energy / (2 * size))
    }
    // The five dub arrangements share A1. Project the mono fold-down onto
    // 55 Hz in one-second windows so each new bass attack can reset phase.
    let bassShare
    if (dub) {
      let note = 0, total = 0
      for (let start = rate; start < l.length; start += rate) {
        let sin = 0, cos = 0
        for (let i = 0; i < rate; i++) {
          const a = l[start + i], b = r[start + i]
          const x = (a + b) / 2
          const phase = 2 * Math.PI * 55 * i / rate
          sin += x * Math.sin(phase)
          cos += x * Math.cos(phase)
          total += (a * a + b * b) / 2
        }
        note += 2 * (sin * sin + cos * cos) / rate
      }
      bassShare = note / total
    }
    return {
      name, rate, seconds, master, levels, typical, bassShare, peak: db(peak ** 2), floor: db(floor),
      balance: db(right) - db(left), monoChange: db(mono) - db((left + right) / 2),
    }
  } finally {
    Math.random = random
    mixer.close()
  }
}

function verify(item, previous) {
  const { name, mode, levels, master, peak, floor, monoChange, balance, lufs, truePeak } = item
  const title = `${mode} ${name}`
  assert.equal(levels.TapeA, -140, `${title} unexpectedly opened Echo`)
  if (name === 'Birds / Quiet banks') {
    assert.equal(peak, -140, title)
    return
  }
  assert.ok(peak < -7 && peak > -60 && Number.isFinite(master.rms), `${title} peak or master`)
  for (const [id, level] of Object.entries(levels)) {
    // PAN•FORD has a private echo. Its send to the shared room starts off.
    if (id === 'TapeB' && mode === 'voice' && 'PanFord' in levels)
      assert.equal(level, -140, `${title} unexpectedly opened the shared room`)
    else if (id !== 'TapeA') assert.ok(level > -70, `${title} missing ${id}`)
  }
  if (mode === 'voice') {
    if (name === 'Synth / Tape chords' || name === 'Synth / Hollow keys')
      assert.ok(master.p90 - master.p10 > 5, `${title} needs space between chords`)
    return // Individual instruments can rest between notes.
  }
  const { typical, bassShare } = item
  assert.ok(typical.TapeB > -40, `${title} reverb`)
  assert.ok(Math.max(typical.Falls ?? -140, typical.Field ?? -140, typical.Grains ?? -140, typical.NoiseMachine ?? -140) > -40, `${title} water`)
  if (bassShare !== undefined)
    assert.ok(bassShare > 0.04 && bassShare < 0.5, `${title} A1 bass balance`)
  assert.ok(master.rms > -30 && master.rms < -20 && floor > -50, `${title} level or dropout`)
  assert.ok(master.high < -32 && master.upper < -29, `${title} upper bands`)
  assert.ok(Math.abs(balance) < 2.5 && monoChange > -4, `${title} stereo balance or mono loss`)
  if (lufs !== undefined)
    assert.ok(lufs > -27 && lufs < -19 && truePeak < -7, `${title} R128 or true peak`)
  if (previous?.mode === mode) {
    const step = `${previous.name} → ${title}`
    assert.ok(Math.abs(master.rms - previous.master.rms) < 6, `${step} RMS step`)
    if (lufs !== undefined) assert.ok(Math.abs(lufs - previous.lufs) < 5, `${step} loudness step`)
  }
}

export async function checkSoundPatches(page) {
  const voices = process.argv.includes('--voices')
  const listen = process.argv.includes('--listen')
  const cd = process.argv.includes('--rate=44100')
  const long = cd || process.argv.includes('--long-listen')
  const rate = cd ? 44100 : long ? 48000 : 32000
  const seconds = long ? 36 : voices ? 12 : 14
  const directory = `.cache/sound-patches/${rate}${voices ? '/voices' : ''}`
  await mkdir(directory, { recursive: true })
  const results = []
  for (const mode of voices ? ['voice'] : ['mix', 'picker']) {
    const names = await page.evaluate(mode => {
      window.bank = window.mixes.soundBank(mode)
      return window.bank.map(p => p.name)
    }, mode)
    assert.equal(new Set(names).size, names.length, 'duplicate sound names')
    assert.ok(names.length, `empty ${mode} bank`)
    for (const index of names.keys()) {
      const params = { index, rate, seconds, listen, seed: long ? 911 : 77 }
      const item = { mode, index, ...await page.evaluate(render, params) }
      if (listen) {
        const path = `${directory}/${mode}${index}.wav`
        await saveRecording(page, path, item)
        if (item.peak > -140) Object.assign(item, await loudness(path))
      }
      results.push(item)
      console.log(mode, item.name, item.master.rms, item.peak, item.floor, item.levels.TapeB)
    }
  }
  await writeFile(`${directory}/report.json`, JSON.stringify(results, null, 2))
  for (const [i, item] of results.entries()) verify(item, results[i - 1])
}
