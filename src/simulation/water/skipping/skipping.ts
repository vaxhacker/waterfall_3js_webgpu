/**
 * Stones that skip by themselves: how many, how often and where they start.
 * What makes a stone skip is in stone.ts.
 */
import type { Settings } from '../../settings/settings'
import type { Terrain } from '../../land/terrain/terrain'
import type { SavedPart } from '../../core/state-part'
import { stoneDefaults } from '../../objects/stone'

export const skipPatterns = ['Wander', 'Sweep', 'Crossfire', 'Fan', 'Pinwheel'] as const
type Pattern = (typeof skipPatterns)[number]

const throwDefaults = {
  autoSkip: false,
  skipPattern: 'Wander' as Pattern,
  skipInterval: 5,
  skipJitter: 22,
  skipBurst: 1,
  skipGap: 0.2,
  skipSpeed: 8.2,
  skipVariation: 9,
  skipWidth: 2.2,
  skipReach: 7.5,
  skipAim: 0,
  skipSpread: 14,
  skipHeight: 0.28,
  skipRadius: 0.16,
  skipGlow: 0,
  skipHue: 185,
  skipCycle: 0,
  skipBands: 2,
}

// A pattern changes the launch and light show, keeping the chosen stone.
export const skipDefaults = { ...throwDefaults, ...stoneDefaults }

export const skipControls = {
  skipInterval: ['Group interval', 0.25, 20, 0.05, 's'],
  skipJitter: ['Timing variation', 0, 60, 1, '%'],
  skipBurst: ['Stones per group', 1, 6, 1, ''],
  skipGap: ['Throw spacing', 0.04, 1, 0.01, 's'],
  skipSpeed: ['Auto speed', 2, 24, 0.1, 'm/s'],
  skipVariation: ['Speed variation', 0, 40, 1, '%'],
  skipWidth: ['Launch width', 0, 5, 0.1, 'm'],
  skipReach: ['Downstream start', 2, 10, 0.1, 'm'],
  skipAim: ['Aim offset', -90, 90, 1, '°'],
  skipSpread: ['Fan angle', 0, 65, 1, '°'],
  skipHeight: ['Release height', 0.08, 0.65, 0.01, 'm'],
  skipRadius: ['Stone radius', 0.05, 0.3, 0.01, 'm'],
  skipEnglish: ['English', -100, 100, 1, '%'],
  skipGlow: ['Ripple glow', 0, 6, 0.05, '×'],
  skipHue: ['Starting hue', 0, 360, 1, '°'],
  skipCycle: ['Hue rotation', -2, 2, 0.01, 'Hz'],
  skipBands: ['Ring density', 0.5, 8, 0.1, '/m'],
} as const

export const skipAdvice: Record<keyof typeof skipDefaults, string> = {
  autoSkip: 'Send groups of stones across the pool. Pause freezes the schedule with the water.',
  skipPattern: 'Vary the launch points and directions. Changing the pattern starts a fresh group.',
  skipInterval: 'Seconds of simulation time between the starts of successive groups.',
  skipJitter: 'Vary each interval by up to this percentage, with a minimum of a quarter second.',
  skipBurst: 'Throw one stone at a time or send several in quick succession.',
  skipGap: 'Time between stones in a group. Short intervals tighten the spacing to fit.',
  skipSpeed: 'Set the launch speed for automatic throws. Slow stones can sink on contact.',
  skipVariation: 'Vary each launch speed by up to this percentage.',
  skipWidth: 'Set how far launch points can move to either side of the pool centre.',
  skipReach: 'Move the launch line downstream, away from the falls.',
  skipAim: 'Steer the entire pattern left or right. Zero aims along the pattern’s natural direction.',
  skipSpread: 'Set the maximum angle to either side of the throw direction.',
  skipHeight: 'Release stones higher for longer flights and steeper water entries.',
  skipRadius: 'Change the size of new stones and their contact with other objects.',
  skipShape: 'Choose a stone profile. Wider, flatter shapes skip more easily.',
  skipColor: 'Tint new stones without changing the color of their ripples.',
  skipEnglish: 'Turn left at negative values or right at positive values on each skip. Spin powers the turn.',
  skipGlow: 'Light up expanding impact rings. Zero restores natural water.',
  skipHue: 'Choose the first colour of the glowing ripples.',
  skipCycle: 'Turn the spectrum forward or backward. Zero holds the colour cycle still.',
  skipBands: 'Increase the number of glowing bands per metre.',
}

function recipe(name: string, description: string, patch: Partial<typeof throwDefaults>) {
  return { name, description, options: { ...throwDefaults, ...patch, autoSkip: true } }
}

export const skipRecipes = [
  recipe('Still pond', 'A single low throw every few seconds, with natural ripples.', {
    skipInterval: 6,
    skipHeight: 0.16,
    skipRadius: 0.12,
    skipSpeed: 7.4,
  }),
  recipe('Fireflies', 'Pairs of softly glowing wakes sweep from bank to bank.', {
    skipPattern: 'Sweep',
    skipInterval: 3.4,
    skipBurst: 2,
    skipGap: 0.48,
    skipJitter: 12,
    skipHeight: 0.2,
    skipGlow: 0.85,
    skipHue: 42,
    skipBands: 0.8,
  }),
  recipe('Counterpoint', 'Alternating throws cross the pool in groups of three.', {
    skipPattern: 'Crossfire',
    skipInterval: 2.4,
    skipBurst: 3,
    skipGap: 0.35,
    skipJitter: 0,
    skipSpread: 25,
    skipSpeed: 10,
    skipGlow: 1.6,
    skipHue: 202,
    skipCycle: -0.1,
    skipBands: 1.4,
  }),
  recipe('Neon fan', 'Four quick throws spread out under moving bands of colour.', {
    skipPattern: 'Fan',
    skipInterval: 1.6,
    skipBurst: 4,
    skipGap: 0.14,
    skipJitter: 0,
    skipSpread: 28,
    skipWidth: 0.7,
    skipGlow: 2.8,
    skipHue: 310,
    skipCycle: 0.24,
    skipBands: 2.8,
  }),
  recipe('Prism storm', 'Rapid, rotating throws fill the pool with rainbow rings.', {
    skipPattern: 'Pinwheel',
    skipInterval: 0.8,
    skipBurst: 5,
    skipGap: 0.12,
    skipJitter: 8,
    skipSpeed: 10.6,
    skipVariation: 16,
    skipHeight: 0.13,
    skipRadius: 0.12,
    skipSpread: 18,
    skipWidth: 3.1,
    skipGlow: 5,
    skipHue: 265,
    skipCycle: 0.62,
    skipBands: 4.2,
  }),
]

// Indexed noise keeps the launch sequence independent of spray and rain particle counts.
function noise(index: number, salt: number) {
  let x = Math.imul(index + salt, 0x9e3779b1)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  return ((x ^ (x >>> 15)) >>> 0) / 0x80000000 - 1
}

function launch(s: Settings, group: number, shot: number, count: number, terrain?: Terrain) {
  const i = group * count + shot
  const fan = count > 1 ? (2 * shot) / (count - 1) - 1 : Math.sin((group * Math.PI) / 4)
  const turn = Math.PI / 180
  let lane = noise(i, 71)
  let spread = noise(i, 241)
  let z = s.skipReach
  switch (s.skipPattern) {
    case 'Sweep':
      lane = Math.sin((i * Math.PI) / 6)
      spread = -lane
      break
    case 'Crossfire':
      lane = i % 2 ? 1 : -1
      spread = -lane
      break
    case 'Fan':
      lane = Math.sin((group * Math.PI) / 3)
      spread = fan
      break
    case 'Pinwheel': {
      const angle = i * Math.PI * 0.4 + group * 0.27
      lane = Math.sin(angle)
      z *= 0.6 + 0.4 * Math.cos(angle)
      spread = Math.cos(angle)
      break
    }
  }
  let x = lane * s.skipWidth
  // Try positions closer to the centre on narrow banks. Skip an obstructed launch.
  if (terrain) {
    const start = x
    for (let j = 1; j <= 8 && terrain.at(x, z) > 0; j++) x = start * (1 - j / 8)
    if (terrain.at(x, z) > 0) return
  }
  const inward = s.skipPattern === 'Pinwheel' ? Math.atan2(-x, z - s.skipReach * 0.6) : 0
  const heading = inward + (s.skipAim + spread * s.skipSpread) * turn
  const speed = s.skipSpeed * (1 + (noise(i, 853) * s.skipVariation) / 100)
  return { x, z, heading, speed }
}

interface Schedule {
  pattern: Pattern | null
  group: number
  phase: number
  emitted: number
}

function readSkipSchedule(value: unknown): Schedule {
  if (value === undefined) return { pattern: null, group: 0, phase: 0, emitted: 0 }
  if (!value || typeof value !== 'object') throw Error('Invalid skip schedule')
  const { pattern, group, phase, emitted } = value as Schedule
  if (
    (pattern !== null && !skipPatterns.includes(pattern)) ||
    !Number.isSafeInteger(group) ||
    group < 0 ||
    !Number.isFinite(phase) ||
    phase < 0 ||
    phase >= 1 ||
    !Number.isInteger(emitted) ||
    emitted < 0 ||
    emitted > skipControls.skipBurst[2]
  )
    throw Error('Invalid skip schedule')
  return { pattern, group, phase, emitted }
}

export class SkipSchedule implements SavedPart<Schedule> {
  private state = readSkipSchedule(undefined)

  clear() {
    this.state = readSkipSchedule(undefined)
  }

  copy(from: SkipSchedule) {
    this.restore(from.state)
  }

  snapshot() {
    return { ...this.state }
  }

  read(value: unknown) {
    return readSkipSchedule(value)
  }

  restore(saved = readSkipSchedule(undefined)) {
    this.state = { ...saved }
  }

  // Advance once per physics step. Integrating phase lets tempo edits take effect
  // immediately without queuing throws or replaying earlier groups.
  tick(dt: number, s: Settings, terrain?: Terrain) {
    if (!s.autoSkip) {
      if (this.state.pattern !== null) this.clear()
      return
    }
    if (this.state.pattern !== s.skipPattern) {
      this.clear()
      this.state.pattern = s.skipPattern
    }
    const state = this.state
    const count = Math.round(s.skipBurst)
    const interval = Math.max(0.25, s.skipInterval * (1 + (noise(state.group, 409) * s.skipJitter) / 100))
    const gap = Math.min(1 / count, s.skipGap / interval)
    const due = state.emitted < count && state.phase + 1e-10 >= state.emitted * gap
    const stone = due ? launch(s, state.group, state.emitted++, count, terrain) : undefined
    state.phase += dt / interval
    if (state.phase + 1e-10 >= 1) {
      state.phase = Math.max(0, state.phase - 1)
      state.group++
      state.emitted = 0
    }
    return stone
  }
}
