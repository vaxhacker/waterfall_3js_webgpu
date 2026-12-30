import '@waterfallmusic/sdk/browser'
import { devicePanel as panel, deviceStyles } from '@waterfallmusic/sdk/elements'
import { html as fixedTag, unsafeStatic } from 'lit/static-html.js'
import { busAudible, mixKey } from '@waterfallsim/studio/scene/mixer'
import { LitElement, html } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { devices, fresh, type Id, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import type { Settings } from '@waterfallsim/studio/scene/settings'

type MusicSettings = Settings & { constellation?: Rack }

export function mount(id: Id) {
  if (!Object.hasOwn(devices, id) || !/^[a-z][a-z0-9-]*$/.test(id)) throw RangeError('Unknown device')
  const tag = 'music-' + id + '-studio'
  if (customElements.get(tag)) return tag
  const spec = devices[id]!
  const initial = fresh(id)
  const mod = spec.kind === 'modulator'
  const effect = spec.kind === 'effect'
  class Studio extends LitElement {
    static override styles = deviceStyles
    static override properties = {
      editor: { attribute: false },
      settings: { attribute: false },
      running: { type: Boolean },
      readTick: { attribute: false },
    }
    declare editor?: boolean
    declare settings: MusicSettings
    declare running?: boolean
    declare readTick?: () => number | undefined
    constructor() {
      super()
      new VisibleMeter(this, 50, () => !!this.running && !!this.deviceSlot.on)
    }

    private get deviceSlot(): Slot {
      return this.settings?.constellation?.[id] ?? initial
    }

    // The workstation supplies metering, bus warnings and a clock. All
    // editing behavior lives in the public, independently mountable panel.
    protected override render() {
      const slot = this.deviceSlot
      const blocked = (channel: Slot['source'] | 'Grains') =>
        !busAudible(this.settings, channel)
          ? channel + ' muted or soloed out'
          : !slot.patch.beforeDry && this.settings[mixKey(channel, 'Dry')] <= -60
            ? channel + ' dry off'
            : ''
      const alert = slot.on
        ? (!mod ? blocked(effect ? 'Grains' : 'Synth') : '') ||
          (effect || spec.sense ? blocked(slot.source) : '')
        : ''
      const library = html`<music-programs model="voice" .device=${id} .patch=${slot.patch}
        .apply=${(patch: Slot['patch']) => {
          const next =
            mod && 'noteSource' in slot.patch ? { ...patch, noteSource: slot.patch.noteSource! } : patch
          emit(this, 'tune', {
            constellation: { ...this.settings.constellation, [id]: { ...slot, patch: next } },
          })
        }}></music-programs>`
      return html`${library}${panel(
        this.settings.constellation ?? {},
        id,
        constellation => {
          emit(this, 'tune', { constellation })
        },
        {
          running: !!this.running,
          tick: slot.on && this.running ? (this.readTick?.() ?? 0) : 0,
          tempo: this.settings.audioTempo,
          editor: this.editor ?? true,
          alert,
        },
      )}`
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
    editor?: boolean
    running?: boolean
    readTick?: () => number | undefined
  },
) {
  const tag = unsafeStatic(mount(id))
  return fixedTag`<${tag} .settings=${options.settings} .editor=${options.editor ?? true}
    .running=${!!options.running} .readTick=${options.readTick}></${tag}>`
}
