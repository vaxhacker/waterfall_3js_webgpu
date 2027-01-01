// TheSquirts renders the same stateful stereo kernels as the inserts. Each stage
// owns its history. Only immutable interpolation tables are shared between runs.
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

async function kernels() {
  const names = [
    'jog-kernel', 'blkhole-design', 'blkhole-processor',
    'hardware', 'converter-design', 'converter-kernel', 'audiowarmer-catalog', 'audiowarmer-processor',
    'glue-design', 'glue-processor', 'space-design', 'space-echo', 'tape-design', 'tape-kernel',
    'fumarole-design', 'fumarole-processor', 'reverb-design', 'room-network',
  ]
  const { outputFiles } = await build({
    stdin: {
      resolveDir: fileURLToPath(new URL('../../packages/waterfall-core/src/sim/', import.meta.url)),
      contents: names.map(name => `export * from './${name}'`).join('\n'),
    },
    bundle: true, minify: true, target: 'es2022', format: 'esm', platform: 'node', write: false,
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}

// Resolve by saved machine number. Reordering a menu must not silently relabel
// a stored measurement. Tape uses bare field names inside the two-channel head.
function machines(labels, field, presets, defaults) {
  const list = Array.isArray(presets) ? presets : Object.entries(presets).map(([name, patch]) => ({ name, patch }))
  return labels.slice(1).map((model, index) => {
    const preset = list.find(({ patch }) => patch[field] === index + 1)
    if (!preset) throw Error(`Missing ${field} preset for ${model}`)
    const initial = { ...defaults, ...preset.patch }
    const changes = Object.fromEntries(Object.entries(initial).filter(([key, value]) => value !== defaults[key]))
    return { model, field, initial, settings: { preset: preset.name, changes } }
  })
}

// These are the six wet networks. Preserve the brief's reference order even
// though the hall precedes the plate in the saved room menu. Predelay, external
// tone controls and width live in the browser's surrounding reverb graph.
function rooms(m) {
  const references = ['PCM 70', '480L', 'SPX90', 'Quadraverb', 'Midiverb II', 'SRV-2000']
  return ['silk', 'wander', 'chamber', 'prism', 'dusk', 'steel'].map((program, i) => {
    const room = m.rooms.find(r => r.program === program)
    const s = m.reverbPresets[room?.name]
    if (!s || m.rooms[s.audioRoom] !== room) throw Error(`Mismatched room preset for ${program}`)
    const { audioSize, audioDamping, audioDiffusion, audioEarly, audioWander, audioWanderRate } = s
    const initial = { program, seconds: s.audioTail || room.seconds, audioSize, audioDamping,
      audioDiffusion, audioEarly, audioWander, audioWanderRate }
    return { model: references[i], field: 'program', initial, settings: { preset: room.name, changes: initial } }
  })
}

// Move only continuous controls, except when exercising the DAT clock switch.
// The absolute target depends solely on t, even after a mid-sweep reversal.
const motion = {
  converter(s, t) {
    const clock = s.audioConverterBank ? 'audioConverterWideHz' : 'audioConverterRate'
    s[clock] = Math.round(2000 * (s.audioConverterBank ? 22 : 16) ** t)
    s.audioConverterPitch = (t - .5) * 24
  },
  warm(s, t) {
    s.audioWarmDrive = 32 * t
    s.audioWarmHP = 20 + 230 * t
  },
  glue(s, t) {
    s.audioGlueThreshold = -4 - 42 * t
    s.audioGlueColor = 100 * t
  },
  echo(s, t) {
    s.audioEchoTime = 25 + 350 * t
    s.audioEchoFeedback = 91 * t
    s.audioEchoAge = 100 * t
    if (s.audioEchoMachine === 4) s.audioEchoPitch = 100 * t - 50
  },
  tape(s, t) {
    if (s.Machine >= 7) {
      s.Record = 24 * t - 6
      s.ShellFlutter = 250 * t
    } else if (s.Machine === 6) s.Digital = Math.round(2 * t)
    else {
      s.Speed = 1.875 * 16 ** t
      s.Saturation = 85 * t
    }
  },
  vent(s, t) {
    s.audioVentHzA = Math.round(42 * 400 ** t)
    s.audioVentPeakA = 95 * t
  },
  room(s, t) {
    s.audioSize = 30 + 170 * t
    s.audioDamping = 400 * 40 ** t
  },
}

// The regression comparison borrows the first patch in each bank. Only the
// circuit (or room program) may differ when checking for duplicate processors.
// `hosted` holds what an app sets for every device beside the dials.
export async function prepare({ lockControls = false, hosted = {} } = {}) {
  const m = await kernels()
  const h = m.hardware
  const tempo = 164
  const catalog = {
    converter: machines(h.audioConverterMachine, 'audioConverterMachine', m.converterPresets, m.converter.defaults),
    warm: machines(h.audioWarmMachine, 'audioWarmMachine', m.warmPresets, m.audiowarmer.defaults),
    glue: machines(h.audioGlueMachine, 'audioGlueMachine', m.gluePresets, m.glue.defaults),
    // The six reference delay units stop before the native six-stage phaser.
    echo: machines(h.audioEchoMachine.slice(0, 7), 'audioEchoMachine', m.echoPresets, m.spaceDefaults),
    tape: machines(h.audioTapeMachine, 'Machine', m.tapePresets, m.headDials.defaults),
    vent: machines(h.audioVentMachine, 'audioVentMachine', m.ventPresets, m.fumarole.defaults),
    room: rooms(m),
  }
  const banks = Object.fromEntries(Object.entries(catalog).map(([key, list]) => [key, list.map(p => p.model)]))
  const tables = new Map()
  const create = {
    converter(rate) {
      if (!tables.has(rate)) tables.set(rate, m.converterTables(rate, { bandlimitClock: hosted.bandlimitClock }))
      return m.converterKernel(rate, tables.get(rate))
    },
    warm: m.makeWarmth,
    glue: m.glueKernel,
    echo: (rate, s) => m.echoKernel(rate, s, m.echoTime, m.transport),
    tape: (rate, s, seed) => m.createTapeDeck(rate, {
      mode: 'insert', seed, extraOversampling: !!s.extraOversampling, differentialCrosstalk: !!s.differentialCrosstalk,
    }),
    vent: m.makeVents,
    // The rack seed belongs to Tape. Rooms select their host from the frame.
    room: (rate, s) => m.roomNetwork(rate, s),
  }

  function stage(family, id, rate, seed = 1973, wetOnly = false) {
    const entry = catalog[family]?.[id - 1]
    if (!entry || !Number.isInteger(id)) throw RangeError(`Unknown stage ${family} #${id}`)
    const base = lockControls ? catalog[family][0] : entry
    const settings = { ...base.settings, changes: { ...base.settings.changes } }
    if (lockControls) settings.changes[entry.field] = entry.initial[entry.field]
    if (family === 'converter') settings.changes.audioConverterBypass = 0
    if (family === 'tape') {
      settings.changes.Mix = 100
      settings.seed = 'trial.seed'
    }
    if (family === 'echo') Object.assign(settings.changes, { audioDubModel: 2, audioDubCut: 0, audioTempo: tempo })
    if (family === 'vent') Object.assign(settings.changes, { beatStep: 0, beatTime: 0, beatSeconds: 15 / tempo })
    // Keep the recorded patch independent from control edits made while rendering.
    const s = { ...base.initial, ...settings.changes, ...hosted }
    const unit = create[family](rate, s, seed)
    // Three processors return only a correction to a permanent dry wire.
    // The two time effects return wet alone. Retain some attack for the next
    // stage, with no limiter or normalization to hide gain or feedback faults.
    const delta = family === 'converter' || family === 'tape' || family === 'glue'
    const wet = family === 'room' || family === 'echo' ? (wetOnly ? 1 : .56) : 0
    if (wet) settings.wet = wet
    function process(l, r, outL, outR, frame = 0) {
      if (family === 'glue') unit.process(s, -1, l, r, outL, outR)
      else if (delta) unit.process(s, l, r, outL, outR)
      else unit.process(frame / rate, l, r, outL, outR)
      if (delta) {
        for (let i = 0; i < l.length; i++) {
          outL[i] += l[i]
          outR[i] += r[i]
        }
      } else if (wet && wet !== 1) {
        for (let i = 0; i < l.length; i++) {
          outL[i] = l[i] + wet * (outL[i] - l[i])
          outR[i] = r[i] + wet * (outR[i] - r[i])
        }
      }
    }
    function move(t) {
      if (!Number.isFinite(t) || t < 0 || t > 1) throw RangeError('Motion must be in [0, 1]')
      motion[family](s, t)
      unit.update?.(s)
    }
    return { settings, process, move }
  }
  const { jogKernel, holeSource, holePresets, blkhole } = m
  return { banks, stage, jogKernel, holeSource, holePresets, blkhole }
}
