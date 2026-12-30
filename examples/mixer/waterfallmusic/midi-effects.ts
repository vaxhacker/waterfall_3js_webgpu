/** Each track owns its rack, even when several tracks share a MIDI channel. */
export interface MidiEffects {
  bypass: boolean
  lowNote: number
  highNote: number
  /** Signed velocity response. Positive values lift quiet hits. */
  curve: number
  /** Percentage of the existing note duration. */
  gateScale: number
  /** Milliseconds, independent of the song tempo. */
  offsetMs: number
}

export interface MidiHit {
  note: number
  velocity: number
  /** Absolute seconds from the start of the cycle, before and after processing. */
  start: number
  end: number
}

export const midiEffectFields = {
  lowNote: {
    label: 'Low note',
    min: 0,
    max: 127,
    unit: '',
    tip: 'Lowest accepted MIDI note after transpose',
  },
  highNote: {
    label: 'High note',
    min: 0,
    max: 127,
    unit: '',
    tip: 'Highest accepted MIDI note after transpose',
  },
  curve: {
    label: 'Curve',
    min: -100,
    max: 100,
    unit: '',
    tip: 'Negative values soften hits. Positive values lift quiet hits.',
  },
  gateScale: {
    label: 'Gate',
    min: 10,
    max: 200,
    unit: '%',
    tip: 'Scale each step’s gate length by this percentage',
  },
  offsetMs: {
    label: 'Offset',
    min: -100,
    max: 100,
    unit: 'ms',
    tip: 'Negative values play early. Positive values play late.',
  },
} as const satisfies Record<
  Exclude<keyof MidiEffects, 'bypass'>,
  {
    label: string
    min: number
    max: number
    unit: string
    tip: string
  }
>
export type MidiEffectField = keyof typeof midiEffectFields
const keys = Object.keys(midiEffectFields) as MidiEffectField[]
// Browser hosts share the same descriptors as the validator. An editor must
// never change another consumer's accepted range through a mutable reference.
for (const key of keys) Object.freeze(midiEffectFields[key])
Object.freeze(midiEffectFields)

export function defaultMidiEffects(): MidiEffects {
  return { bypass: false, lowNote: 0, highNote: 127, curve: 0, gateScale: 100, offsetMs: 0 }
}

function integer(label: string, value: number, min: number, max: number) {
  if (!Number.isInteger(value) || value < min || value > max)
    throw new RangeError(`${label} must be an integer from ${min} to ${max}`)
}

function validate(effects: MidiEffects) {
  if (typeof effects.bypass !== 'boolean') throw new TypeError('MIDI effects bypass must be a switch')
  for (const key of keys) {
    const { label, min, max } = midiEffectFields[key]
    integer(label, effects[key], min, max)
  }
  if (effects.lowNote > effects.highNote) throw new RangeError('Low note must not exceed high note')
}

/** Update both endpoints in one patch to move a window past its previous edge. */
export function editMidiEffects(current: MidiEffects, changes: Partial<MidiEffects>): MidiEffects {
  for (const fields of [current, changes]) {
    if (!fields || typeof fields !== 'object' || Array.isArray(fields))
      throw new TypeError('Expected a MIDI effects object')
    for (const key of Object.keys(fields))
      if (key !== 'bypass' && !Object.hasOwn(midiEffectFields, key))
        throw new RangeError('Unknown MIDI effect ' + key)
  }
  const next = { ...current, ...changes }
  validate(next)
  return next
}

/** Shared by the rack display and wire processor. Never convert a played note
 * into velocity zero, which MIDI receivers interpret as a release. */
export function curveVelocity(velocity: number, curve: number): number {
  integer('Velocity', velocity, 0, 127)
  integer('Curve', curve, midiEffectFields.curve.min, midiEffectFields.curve.max)
  if (!velocity || !curve) return velocity
  return Math.max(1, Math.round(127 * (velocity / 127) ** (2 ** (-curve / 100))))
}

/** Transform a single paired hit after track transpose and velocity scale.
 * The caller keeps the voice ID and schedules both events together. No effects
 * touch channel setup, CCs, the source score or the playback clock. */
export function applyMidiEffects(
  effects: MidiEffects,
  hit: MidiHit,
  cycleSeconds: number,
): MidiHit | undefined {
  validate(effects)
  integer('Note', hit.note, 0, 127)
  integer('Velocity', hit.velocity, 0, 127)
  if (
    !Number.isFinite(cycleSeconds) ||
    cycleSeconds <= 0 ||
    !Number.isFinite(hit.start) ||
    !Number.isFinite(hit.end) ||
    hit.start < 0 ||
    hit.end <= hit.start
  )
    throw new RangeError('Expected a positive cycle and a valid note interval in seconds')
  if (!hit.velocity || hit.start >= cycleSeconds) return

  // Returning untouched times matters for back-to-back notes. Even a neutral
  // subtract-and-add can move a release past the next onset by a fraction of a sample.
  if (effects.bypass) return { ...hit }
  if (hit.note < effects.lowNote || hit.note > effects.highNote) return
  const velocity = curveVelocity(hit.velocity, effects.curve)
  if (effects.gateScale === 100 && effects.offsetMs === 0) return { ...hit, velocity }

  // Pin an early attack to the downbeat without shortening it. Never wrap a late
  // attack into the next loop or leave a note on without its matching release.
  const delta = effects.offsetMs / 1000
  const shifted = hit.start + delta
  const start = Math.max(0, shifted)
  if (start >= cycleSeconds) return
  // With an unscaled gate, use the same addition on both sides of an adjacent
  // release and retrigger so their tie order survives a timing offset.
  const release =
    shifted >= 0 && effects.gateScale === 100
      ? hit.end + delta
      : start + ((hit.end - hit.start) * effects.gateScale) / 100
  const end = Math.min(cycleSeconds, release)
  if (end <= start) return
  return { note: hit.note, velocity, start, end }
}
