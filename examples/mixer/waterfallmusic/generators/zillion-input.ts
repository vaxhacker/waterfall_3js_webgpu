import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

type Panel = {
  readonly isConnected: boolean
  readonly sequence: StepSequence
  readonly transport: { project: MusicProject }
  readonly model: string
  readonly track?: number | undefined
  readonly channel?: number | undefined
  requestUpdate(): void
}

type Capture = {
  panel: Panel
  owner: string
  track: number
  accept: (pitch: number) => boolean
}

// A single armed Program field per desk. Listen belongs to the open editor,
// so closing the window or loading a song never leaves a note binding armed.
const capture = new WeakMap<StepSequence, Capture>()

function selectedTrack(panel: Panel) {
  const { sequence, channel, track } = panel
  return track ?? sequence.sourceOn(channel ?? sequence.selectedChannel)
}

function enabled(sequence: StepSequence, track: number) {
  if (!sequence.hasTrack(track)) return false
  const state = sequence.generator(track)
  return state.active === 'zillion' || !!state.stages?.some(stage => stage.id === 'zillion' && !stage.bypass)
}

function current(sequence: StepSequence) {
  const target = capture.get(sequence)
  if (!target) return
  const { panel, track, owner } = target
  if (
    !panel.isConnected ||
    panel.sequence !== sequence ||
    panel.model !== 'zillion' ||
    selectedTrack(panel) !== track ||
    panel.transport.project.trackId(track) !== owner ||
    !enabled(sequence, track)
  ) {
    capture.delete(sequence)
    return
  }
  return target
}

export function isZillionInput(panel: Panel) {
  return current(panel.sequence)?.panel === panel
}

export function releaseZillionInput(panel: Panel) {
  if (capture.get(panel.sequence)?.panel !== panel) return
  capture.delete(panel.sequence)
  panel.requestUpdate()
}

export function bindZillionInput(sequence: StepSequence, panel: Panel, accept?: Capture['accept']) {
  if (!accept) return releaseZillionInput(panel)
  const track = selectedTrack(panel)
  if (!track || !panel.isConnected || panel.model !== 'zillion' || !enabled(sequence, track)) return
  const previous = capture.get(sequence)
  if (previous && previous.panel !== panel) previous.panel.requestUpdate()
  capture.set(sequence, { panel, owner: panel.transport.project.trackId(track), track, accept })
  panel.requestUpdate()
}

/** A mapped controller pinned to another channel must keep playing it.
 * Preview is unassigned and can still program a field explicitly armed. */
export function programZillion(sequence: StepSequence, pitch: number, channel?: number) {
  const target = current(sequence)
  if (!target) return false
  const owner = target.panel.channel ?? sequence.track(target.track).channel
  if (channel !== undefined && channel !== owner) return false
  return target.accept(pitch)
}
