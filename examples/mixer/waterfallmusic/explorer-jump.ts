// Only visit the selected instance. Labels and even Studio keys can be the
// same on two strips, or on two copies of one device on a single strip.
import { duringVisit, JumpLine } from '@waterfallsim/studio/ui/jump-line'
import { explain, ringJump } from '@waterfallsim/studio/ui/setting-spotlight'
import {
  landOn,
  revealMarkedControl,
  revealOctopus,
  revealRackHeader,
  revealSequencer,
} from '@waterfallsim/studio/ui/instrument-jump'
import type { MidiSteps } from '@waterfallmusic/sdk/editors'
import type { MusicRouteMenu } from '@waterfallmusic/sdk/route-menu'
import type { MixStrip } from '@waterfallsim/studio/ui/mix-strip'
export { landOn }
import type { LitElement } from 'lit'

type Current = () => boolean
type Ready = HTMLElement & { updateComplete?: Promise<boolean> }

/** A later click or a new song must supersede a slow device, even when the
 * window stays open. The desktop also retires visits on close and fold. */
export class ExplorerJumps {
  private readonly line = new JumpLine(() => ringJump(false))
  run(id: string, go: (current: Current) => Promise<void>) {
    return this.line.run(id, async current => {
      ringJump(true)
      await go(current)
    })
  }
}

export async function inOwner(
  panel: LitElement | undefined,
  current: Current,
  reveal: () => Promise<boolean | string | void | undefined>,
) {
  if (!panel || !current()) return
  const found = await duringVisit({ panel, current }, reveal)
  if (typeof found === 'string' && current()) explain(found)
}

/** Input, output and their optional taps are separate keyboard targets. */
export async function stripControl(strip: HTMLElement, key: string, current: Current) {
  await (strip as Ready).updateComplete
  if (!strip.isConnected || !current()) return false
  const captions: Record<string, string> = {
    'midi-from': 'MIDI From',
    'midi-tap': 'MIDI From',
    'midi-to': 'MIDI To',
    'audio-from': 'Audio From',
    'audio-tap': 'Audio From',
    'audio-to': 'Audio To',
    'tape-to': 'Tape To',
  }
  const caption = captions[key]
  if (caption) {
    const menu = strip.querySelector<MusicRouteMenu>('music-route-menu[caption="' + caption + '"]')
    await menu?.updateComplete
    return landOn(menu?.choice(key.endsWith('-tap')), current)
  }
  if (key === 'send-mode') return landOn(strip.querySelector('mixer-send-mode'), current)
  if (strip.localName === 'mix-strip') return landOn((strip as MixStrip).controlFor(key), current)
  if (key === 'name') return landOn(strip.querySelector('mixer-channel-name'), current)
  if (key.startsWith('send-'))
    return landOn(strip.querySelector('.send-' + CSS.escape(key.split('-').at(-1)!)), current)
  const escaped = CSS.escape(key)
  return landOn(strip.querySelector(`[data-control="${escaped}"], [data-setting="${escaped}"]`), current)
}

type DeviceFace = LitElement & { openControl?(key: string): string | void }
const labels: Record<string, string> = {
  baseNote: 'MIDI note for pad 01',
  durationMs: 'Dur. ms',
  trackDelay: 'Delay ms',
  velocityScale: 'Velocity %',
  'layer-input': 'Layer input',
}

/** Native device parameters, including the active pad, step and bank.
 * Switching a view is allowed. Switching a sound mode to uncover a hidden
 * knob is a song edit. The owner can draw that field on its own instead. */
export async function deviceControl(row: LitElement, key: string, label: string, current: Current) {
  await row.updateComplete
  if (!current() || !row.isConnected) return false
  if (key === 'power' || key === 'preset') return revealRackHeader(row, key, current)
  const steps = row.querySelector<MidiSteps>('midi-step-editor')
  await steps?.updateComplete
  if (!current()) return false
  if (steps && (await revealSequencer(steps.sequencer, key, current))) return true
  const panel = row.querySelector<DeviceFace>('legowelt-drum, music-one-wave, music-avenue')
  await panel?.updateComplete
  if (!current()) return false
  const localKey = panel?.openControl?.(key) || key
  await panel?.updateComplete
  if (!current()) return false
  const name = key.includes('-step-')
    ? label.replace(' · Step ', ' step ')
    : (labels[localKey] ?? label).replace(' · ', ' ')
  return revealMarkedControl(row, localKey, name, current)
}

export function octopusControl(view: LitElement, address: string, key: string, current: Current) {
  return revealOctopus(view, key, current, {
    source: address.includes('/mix/') || address.includes('/mix#'),
    lane: address.match(/\/mix\/([ABC])#/i)?.[1],
    arm: Number(address.match(/\/arm(\d+)#/)?.[1]) - 1,
  })
}
