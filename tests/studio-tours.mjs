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
          if (saveAudio) window.mixBuffer = buffer
          return { name, full, seconds, rate, edges, exits, master, min, max, delta, levels, processors: [...processors] }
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
    assert.equal(report.edges.length, report.exits, name)
    assert.ok(Number.isFinite(report.min) && report.min > -100, `${name} dropped out`)
    assert.ok(report.master.peak < -3.36, `${name} hit the safety limiter`)
  }
  const measured = reports.flatMap((r) => r.handoffs)
  const jumps = measured.filter(({ db }) => Math.abs(db) > 6)
  console.log(jumps.length, 'of', measured.length, 'stable handoffs differ by more than 6 dB', jumps)
}
