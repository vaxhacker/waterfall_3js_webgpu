import type { MusicProject } from '@waterfallmusic/sdk/project'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { devicePanel as panel, deviceStyles } from '@waterfallmusic/sdk/elements'
import { html as fixedTag, unsafeStatic } from 'lit/static-html.js'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { LitElement } from 'lit'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/key'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { readScore } from '@waterfallmusic/sdk/constellation/scheduler'
import {
  devices,
  fresh,
  latestAttack,
  type Id,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import type { Settings } from '@waterfallsim/studio/scene/settings'

type MusicSettings = Settings & {
  constellation?: Rack
  readRack?: () => Rack
  barSteps?: number
  loopSteps?: number
  noteAttackAt?: (slot: Slot, tick: number) => ReturnType<typeof latestAttack>
  root?: number
  sampleRate?: number
}
/** These are readouts from the song and output device, never patch fields. */
export function panelSettings(project: MusicProject): MusicSettings {
  const { sequence } = project
  const loopSteps = sequence.length * sequence.bars
  let notes: ReturnType<typeof readScore> | undefined
  let previous = -1
  return {
    ...project.settings,
    loopSteps,
    // Read the same post-FX, swung and volume-scaled attacks as the rack.
    // Only a visible MIDI-triggered panel needs this, once per score edit or lap.
    noteAttackAt(slot, tick) {
      const lap = Math.floor(tick / loopSteps)
      if (!notes || previous !== lap || notes.version !== sequence.scheduleVersion) {
        notes = readScore(sequence, sequence.stepTime(tick), lap)
        previous = lap
      }
      return latestAttack(notes.lap(lap), slot.channel || 1, tick, slot.patch.noteFilter)
    },
    constellation: project.constellation,
    readRack: () => project.constellation,
    barSteps: project.sequence.length,
    root: project.readLive('audioRoot') * (project.receiver.tuning / standardA),
    sampleRate: project.audio.sampleRate,
  }
}
/** The strip that an instrument plays into. Null when it plays into none. */
type Output = { readonly bus: Bus; readonly title: string } | null

export function mount(id: Id) {
  if (!Object.hasOwn(devices, id) || !/^[a-z][a-z0-9-]*$/.test(id)) throw RangeError('Unknown device')
  const tag = 'music-' + id + '-studio'
  if (customElements.get(tag)) return tag
  const initial = fresh(id)
  class Studio extends LitElement {
    static override styles = deviceStyles
    static override properties = {
      readContext: { attribute: false },
      editor: { attribute: false },
      settings: { attribute: false },
      output: { attribute: false },
      stripName: { attribute: false },
      running: { type: Boolean },
      readTick: { attribute: false },
      titled: { type: Boolean },
    }
    declare readContext?: () => BaseAudioContext | undefined
    declare editor?: boolean
    declare settings: MusicSettings
    declare output?: Output | undefined
    declare stripName?: (id: Bus) => string
    declare running?: boolean
    declare readTick?: () => number | undefined
    declare titled?: boolean
    constructor() {
      super()
      new VisibleMeter(this, 50, () => !!this.running && !!this.deviceSlot.on)
    }

    private get deviceSlot(): Slot {
      return this.settings?.constellation?.[id] ?? initial
    }

    // The workstation supplies metering and a clock. All
    // editing behavior lives in the public, independently mountable panel.
    protected override render() {
      const slot = this.deviceSlot
      const { stripName = String } = this
      const tick = slot.on && this.running ? (this.readTick?.() ?? 0) : 0
      return panel(
        this.settings.constellation ?? {},
        id,
        constellation => {
          emit(this, 'tune', { constellation })
        },
        {
          context: this.readContext?.(),
          ...(this.settings.readRack && { readRack: this.settings.readRack }),
          running: !!this.running,
          tick,
          ...(this.settings.loopSteps && { loopSteps: this.settings.loopSteps }),
          noteEvent:
            slot.on && this.running && id === 'cascade8' && slot.patch.noteSource
              ? this.settings.noteAttackAt?.(slot, tick)
              : undefined,
          tempo: this.settings.audioTempo,
          swing: this.settings.audioSwing / 100,
          ...(this.settings.barSteps && { barSteps: this.settings.barSteps }),
          root: this.settings.root ?? this.settings.audioRoot,
          sampleRate: this.settings.sampleRate || 44100,
          editor: this.editor ?? true,
          titled: !!this.titled,
          stripName,
        },
      )
    }
  }
  customElements.define(tag, Studio)
  return tag
}

/** Render the Music editor. Apply bubbling tune events to the song's rack. */
export function devicePanel(
  id: Id,
  options: {
    settings: MusicSettings
    output?: Output | undefined
    editor?: boolean
    readContext?: () => BaseAudioContext | undefined
    running?: boolean
    readTick?: () => number | undefined
    /** The titlebar around it shows the power and the presets. */
    titled?: boolean
    /** Names a mixer strip in menus. Defaults to its ID. */
    stripName?: (id: Bus) => string
  },
) {
  const tag = unsafeStatic(mount(id))
  return fixedTag`<${tag} .settings=${options.settings} .output=${options.output} .editor=${options.editor ?? true}
    .readContext=${options.readContext}
    .running=${!!options.running} .readTick=${options.readTick} .titled=${!!options.titled}
    .stripName=${options.stripName}></${tag}>`
}
