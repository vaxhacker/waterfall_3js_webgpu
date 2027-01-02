import type { MusicProject } from '@waterfallmusic/sdk/project'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { devicePanel as panel, deviceStyles } from '@waterfallmusic/sdk/elements'
import { html as fixedTag, unsafeStatic } from 'lit/static-html.js'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { LitElement, type TemplateResult } from 'lit'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/key'
import '@waterfallsim/studio/ui/tape-label'
import { emit } from '@waterfallsim/studio/ui/events'
import { sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import type { NoteGrid } from '@waterfallmusic/sdk/constellation/types'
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

type NoteReader = (slot: Slot, tick: number) => ReturnType<typeof latestAttack>
type MusicSettings = Pick<Settings, 'audioTempo' | 'audioSwing' | 'audioRoot'> & {
  constellation?: Rack
  readRack?: () => Rack
  barSteps?: number
  loopSteps?: number
  noteAttackAt?: NoteReader
  root?: number
  sampleRate?: number
}

// A panel redraw or a second view of the same song can reuse the rack's
// post-FX, swung and volume-scaled attacks. Keep only the displayed lap.
const readers = new WeakMap<MusicProject['sequence'], NoteReader>()
function noteReader(sequence: MusicProject['sequence']): NoteReader {
  const saved = readers.get(sequence)
  if (saved) return saved
  let cached:
    | { lap: number; version: number; played: boolean; queuedBar?: number; grid: NoteGrid }
    | undefined
  const read: NoteReader = (slot, tick) => {
    const { length, bars } = sequence
    const lap = Math.floor(tick / (length * bars))
    const played = sequence.hasPlayedBars()
    // A restart can drop previously played pages without an edit. A seek
    // can move the bar line where a queued recall will enter this lap.
    if (
      !cached ||
      cached.version !== sequence.scheduleVersion ||
      cached.lap !== lap ||
      cached.played !== played ||
      (cached.queuedBar !== undefined && cached.queuedBar !== Math.floor(tick / length))
    ) {
      const notes = readScore(sequence, sequence.stepTime(tick), lap)
      cached = { lap, version: notes.version, played, grid: notes.lap(lap) }
      if (bars > 1 && sequence.recallQueued) cached.queuedBar = Math.floor(tick / length)
    }
    return latestAttack(cached.grid, slot.channel || 1, tick, slot.patch.noteFilter)
  }
  readers.set(sequence, read)
  return read
}

/** These are readouts from the song and output device, never patch fields. */
export function panelSettings(project: MusicProject): MusicSettings {
  const { sequence, settings } = project
  return {
    audioTempo: settings.audioTempo,
    audioSwing: settings.audioSwing,
    audioRoot: settings.audioRoot,
    loopSteps: sequence.length * sequence.bars,
    barSteps: sequence.length,
    noteAttackAt: noteReader(sequence),
    constellation: project.constellation,
    readRack: () => project.constellation,
    // The face's own visible clock reads these even between song edits.
    get root() {
      return project.readLive('audioRoot') * (project.receiver.tuning / standardA)
    },
    get sampleRate() {
      return project.audio.sampleRate
    },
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
      inlet: { attribute: false },
      running: { type: Boolean },
      readTick: { attribute: false },
      titled: { type: Boolean },
    }
    declare readContext?: () => BaseAudioContext | undefined
    declare editor?: boolean
    declare settings: MusicSettings
    declare output?: Output | undefined
    declare stripName?: (id: Bus) => string
    declare inlet?: TemplateResult | undefined
    declare running?: boolean
    declare readTick?: () => number | undefined
    declare titled?: boolean
    constructor() {
      super()
      new VisibleMeter(
        this,
        50,
        () => !!this.running && !!this.deviceSlot.on,
        undefined,
        undefined,
        sampleTogether,
      )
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
          inlet: this.inlet,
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
    /** The menu for what the device listens to. Only the host knows its strips. */
    inlet?: TemplateResult | undefined
  },
) {
  const tag = unsafeStatic(mount(id))
  return fixedTag`<${tag} .settings=${options.settings} .output=${options.output} .editor=${options.editor ?? true}
    .readContext=${options.readContext}
    .running=${!!options.running} .readTick=${options.readTick} .titled=${!!options.titled}
    .stripName=${options.stripName} .inlet=${options.inlet}></${tag}>`
}
