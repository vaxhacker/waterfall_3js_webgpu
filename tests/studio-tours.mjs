import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { saveRecording } from './studio-listening.mjs'

// Compare stable holds by averaging energy, including the tail on a loop.
// The first half second of playback fades in. Continuously morphing
// programmes have no stable hold and get only the full-signal checks.
export function measureHandoffs({ edges, levels }) {
  const energy = (blocks) => blocks.reduce((sum, db) => sum + 10 ** (db / 10), 0) / blocks.length
  const bin = (t) => Math.round(t * 10)
  const changes = []
  for (const [i, edge] of edges.entries()) {
    const start = bin(edge.start)
    const end = bin(edge.end)
    const previous = i ? bin(edges[i - 1].end) : 0
    const next = i + 1 < edges.length ? bin(edges[i + 1].start) : levels.length
    const before = levels.slice(Math.max(5, previous, start - 34), start)
    const after = levels.slice(end, Math.min(next, end + 34))
    if (i + 1 === edges.length && edge.to === edges[0].from && after.length < 34)
      after.push(...levels.slice(5, Math.min(bin(edges[0].start), 5 + 34 - after.length)))
    if (Math.min(before.length, after.length) < 5) continue
    const db = 10 * Math.log10(energy(after) / energy(before))
    changes.push({ from: edge.from, to: edge.to, db: Number(db.toFixed(2)) })
  }
  return changes
}

// Render real transitions, including the wrap, through the two studio decks.
// By default shorten long holds to keep the full pass affordable. --full
// retains the written pace. --tour=Name selects one or more exact titles.
export async function checkSoundTours(page) {
  const selected = process.argv.filter((x) => x.startsWith('--tour=')).map((x) => x.slice(7))
  const full = process.argv.includes('--full')
  const titles = await page.evaluate(() => window.mixes.tours.map((t) => t.name))
  const reports = []
  const capture = process.argv.includes('--sensors') ? (await import('./studio-sensors.mjs')).surveyTour : undefined
  const saveAudio = process.argv.includes('--listen')
  const suffix = (full ? '-full' : '') + (capture ? '-sensors' : '')
  const directory = '.cache/listening-tours' + suffix
  await mkdir(saveAudio ? directory : '.cache', { recursive: true })
  const path = '.cache/sound-tours' + suffix + '.json'
  for (const name of selected.length ? selected : titles) {
    assert.ok(titles.includes(name), `Unknown tour ${name}`)
    const survey = await capture?.(name, full)
    const report = await page.evaluate(
      async ({ name, full, saveAudio, survey }) => {
        const {
          tours,
          TourPlayer,
          cueSettings,
          preset,
          SlideTrack,
          isBlend,
          transitionDuration,
          SoundMixer,
          areaResponse,
          liveSettings,
          riverFlow,
          ForgeDrive,
          SensorPlayback,
          detectorLanes,
        } = window.mixes
        const tour = tours.find((t) => t.name === name)
        const cues = tour.cues.map((c) => ({
          ...c,
          wait: false,
          hold: full ? c.hold : Math.min(c.hold, 2.4),
        }))
        const display = preset(0)
        const settings = cues.map((c) => cueSettings(c, display))
        const player = new TourPlayer({ ...tour, cues })
        const track = new SlideTrack()
        const exits = cues.length - Number(!tour.loop)
        const total = cues.reduce((n, c, i) => n + c.hold + (i < exits ? transitionDuration(c) : 0), 0)
        const seconds = Math.ceil(total + 1)
        const rate = 32000
        const ctx = new OfflineAudioContext(2, rate * seconds, rate)
        const original = ctx.createConvolver.bind(ctx)
        let impulses = 0
        ctx.createConvolver = () => {
          impulses++
          return original()
        }
        const random = Math.random
        let seed = 77
        Math.random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed / 4294967296
        }
        // The incoming simulation starts at the beginning of a morph or
        // at the swap in a fade. Its LFO clock runs at normal speed.
        const starts = new Map([[settings[0], 0]])
        // The stored forge runs at a constant speed. ForgeDrive can read
        // its strike directly at either deck's elapsed time.
        const forge = new ForgeDrive()
        const sample = (base) => {
          const signalTime = ctx.currentTime - (starts.get(base) ?? ctx.currentTime)
          const time = signalTime * base.timeScale
          const settings = liveSettings(base, { signalTime, time }, clock)
          return {
            settings,
            impact: forge.sound(settings, time),
            time,
            distance: base.frameRadius || 10,
            area: base.audioArea ? areaResponse(base) : undefined,
          }
        }
        const clock = new SensorPlayback(survey, () => mixer.readTick(), detectorLanes)
        const mixer = new SoundMixer(ctx, sample, clock.key, clock.trigger)
        const processors = new Set()
        const edges = []
        try {
          await mixer.ready
          let current = settings[0]
          let owner = 0
          let start = 0
          async function tick(i) {
            const before = i === 0 ? 0 : impulses
            const step = i > 0 && edges.length < exits ? player.tick(0.04) : undefined
            let entering = current
            if (step !== undefined) {
              const pos = player.position
              const next = (pos + 1) % cues.length
              const from = settings[pos]
              entering = settings[next]
              if (!track.active) {
                start = i / 25
                starts.delete(entering)
              }
              const frame = track.advance(step, pos, from, { ...player.current, hold: 0 }, next, entering)
              if (!starts.has(entering) && (isBlend(frame.mode) || frame.swap))
                starts.set(entering, ctx.currentTime)
              if (frame.swap) owner = next
              mixer.transition(from, frame)
              current = frame.complete ? entering : frame.settings
              if (frame.complete) {
                edges.push({ from: player.current.scene, to: player.next.scene, start, end: i / 25 })
                player.advance()
              }
            }
            // Both decks follow the visible stage's pickup through a
            // morph. At swap the incoming stage owns a fresh detector.
            clock.frame(owner,ctx.currentTime - starts.get(settings[owner]))
            const { settings: s, time, distance, area, impact } = sample(current)
            mixer.update(riverFlow(s) * (1 - s.freeze / 100), distance, s, time, area, undefined, impact)
            mixer.schedule(i / 25)
            // Recorded instruments fetch their takes when the first scene opens.
            if (!i) await mixer.ready
            await window.checkStudio(mixer, processors)
            // Hold the offline clock while the room response decodes.
            if (impulses === before + 1 && (entering.audioRoom || entering.audioSize !== 100) &&
                entering.audioTapeBLevel > -60 && entering.audioArea < 100) {
              const deadline = performance.now() + 4500
              while (impulses === before + 1 && performance.now() < deadline)
                await new Promise((resolve) => setTimeout(resolve, 12))
              if (impulses === before + 1) throw Error(`${name} room did not load`)
            }
          }
          await tick(0)
          const pending = []
          for (let i = 1; i < seconds * 25; i++) {
            pending.push(
              ctx.suspend(i / 25).then(async () => {
                try {
                  await tick(i)
                } finally {
                  await ctx.resume()
                }
              }),
            )
          }
          const [buffer] = await Promise.all([ctx.startRendering(), ...pending])
          const master = window.statistics(buffer, 0, 0)
          // Compare adjacent 100 ms blocks away from the initial fade-in.
          const block = rate / 10
          const l = buffer.getChannelData(0)
          const r = buffer.getChannelData(1)
          let min = Infinity,
            max = -Infinity,
            delta = 0,
            last
          const levels = []
          for (let i = 0; i < l.length; i += block) {
            let total = 0
            for (let k = i; k < i + block; k++) total += l[k] * l[k] + r[k] * r[k]
            const level = 10 * Math.log10(total / (block * 2))
            levels.push(Number(level.toFixed(2)))
            if (i < rate / 2) continue
            min = Math.min(min, level)
            max = Math.max(max, level)
            delta = Math.max(delta, Math.abs(level - (last ?? level)))
            last = level
          }
          // Locate the actual printed kicks in the stereo master. Grid
          // arithmetic by itself cannot catch a deck starting one frame late.
          let breaks
          if (name === '∞' && full && !survey) {
            const { loopCut, printRate } = window.mixes
            const mono = (i) => l[i] + r[i]
            const kick = (at, s) => {
              const { left, right } = loopCut(s.audioInfinityLoop, 0)
              const sample = (i) => left[i] + right[i]
              // Differentiate the first 40 ms to reject the sustained bass.
              const attack = new Float32Array(rate * .04)
              let last = sample(0), norm = 0
              for (let i = 0; i < attack.length; i++) {
                const pos = (i + 1) * printRate / rate
                const j = Math.floor(pos)
                const v = sample(j) + (sample(j + 1) - sample(j)) * (pos - j)
                attack[i] = v - last
                norm += attack[i] ** 2
                last = v
              }
              let score = 0, offset = 0
              for (let i = Math.round((at - .05) * rate); i < (at + .06) * rate; i++) {
                let dot = 0, energy = 0
                for (let k = 0; k < attack.length; k++) {
                  const y = mono(i + k + 1) - mono(i + k)
                  dot += y * attack[k]
                  energy += y * y
                }
                const fit = dot / Math.sqrt(norm * energy)
                if (fit > score) {
                  score = fit
                  offset = i / rate - at
                }
              }
              return { score, offset }
            }
            const first = kick(480 / settings[0].audioTempo, settings[0])
            let downbeat = 0
            breaks = cues.map((cue, i) => {
              downbeat += cue.hold + transitionDuration(cue)
              const hit = kick(downbeat, settings[(i + 1) % cues.length])
              return { confidence: Math.min(hit.score, first.score), errorMs: (hit.offset - first.offset) * 1000 }
            })
          }
          if (saveAudio) window.mixBuffer = buffer
          return { name, full, seconds, rate, edges, exits, master, min, max, delta, levels, breaks, processors: [...processors] }
        } finally {
          mixer.close()
          Math.random = random
        }
      },
      { name, full, saveAudio, survey },
    )
    if (survey) report.pickups = survey.traces.map(lanes => lanes.map(({ level, peak, fires, notes }) =>
      ({ level, peak, triggers: fires.length, notes: notes.length })))
    report.index = titles.indexOf(name)
    if (saveAudio) await saveRecording(page, `${directory}/${report.index}.wav`, report)
    report.handoffs = measureHandoffs(report)
    if (saveAudio) await writeFile(`${directory}/${report.index}.json`, JSON.stringify(report))
    reports.push(report)
    await writeFile(path, JSON.stringify(reports, null, 2))
    console.log(name, report.edges.length, 'exits', report.seconds, 's', report.master.peak, 'dBFS peak')
    if (report.breaks) {
      console.log('Infinity kick offsets in ms', report.breaks.map(hit => hit.errorMs.toFixed(3)))
      for (const hit of report.breaks) {
        assert.ok(hit.confidence > .2, 'Missing Infinity kick')
        assert.ok(Math.abs(hit.errorMs) < 1, 'Infinity downbeat drifted during the transition')
      }
    }
    assert.equal(report.edges.length, report.exits, name)
    assert.ok(Number.isFinite(report.min) && report.min > -100, `${name} dropped out`)
    assert.ok(report.master.peak < -3.36, `${name} hit the safety limiter`)
  }
  const measured = reports.flatMap((r) => r.handoffs)
  const jumps = measured.filter(({ db }) => Math.abs(db) > 6)
  console.log(jumps.length, 'of', measured.length, 'stable handoffs differ by more than 6 dB', jumps)
}
