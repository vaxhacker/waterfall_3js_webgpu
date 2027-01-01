import type { AudioPreferences } from '@waterfallsim/studio/scene/audio-preferences'
import { logger } from '@waterfallsim/studio/scene/event-log'

const log = logger('Sound')

export const controllerOutput = (item: MediaDeviceInfo) => item.kind === 'audiooutput' &&
  !!item.deviceId && !['default', 'communications'].includes(item.deviceId) && /DualSense|Wireless Controller/i.test(item.label)

/** Ask only on an explicit user gesture. Some browsers expose only outputs
 * previously authorized in site settings. Never guess between two controllers. */
export async function selectPlaybackOutput() {
  const devices = navigator.mediaDevices as (MediaDevices & { selectAudioOutput?: () => Promise<MediaDeviceInfo> }) | undefined
  if (devices?.selectAudioOutput) return devices.selectAudioOutput()
  const pads = (await devices?.enumerateDevices())?.filter(controllerOutput)
  return pads?.length === 1 ? pads[0] : undefined
}

/** Change only the existing playback destination. No microphone request,
 * extra audio context, or feedback loop through capture. A host that remembers
 * the speaker passes its preferences. The choice is saved there, and the host's
 * own `speaker` listeners move every output. `current` finds the one that plays
 * by then, as another can open while the browser's list is on screen. */
export async function choosePlayback(ctx: AudioContext | undefined, useDefault: boolean, preferences?: AudioPreferences, current = () => ctx) {
  if (!ctx || ctx.state === 'closed') return 'Turn on sound first.'
  const output = ctx as Routable
  if (!output.setSinkId) return 'Choose a speaker in your system sound settings.'
  const choice = preferences?.choosing()
  try {
    const device = useDefault ? undefined : await selectPlaybackOutput()
    if (!useDefault && !device?.deviceId) return 'No controller speaker available. Try USB or system sound settings.'
    const id = device?.deviceId ?? ''
    if (!preferences) await output.setSinkId(id)
    else {
      if (!choice!.current()) return 'Speaker selection cancelled.'
      preferences.set({ speaker: device && { id, label: device.label } })
      let now: Routable | undefined
      do {
        now = current()
        if (now) await speakerReady(now)
      } while (now !== current())
      if ((preferences.value.speaker?.id ?? '') !== id) return 'Speaker selection cancelled.'
      if (!now || now.state === 'closed') return 'Turn on sound first.'
      if (now.sinkId !== id) return 'Could not switch speakers. Check the audio device.'
    }
    if (useDefault) return 'Using the system default.'
    return device!.label ? `Playing through ${device!.label}` : 'Playing through the chosen speaker.'
  } catch (error) {
    return (error as Error)?.name === 'NotAllowedError' ? 'Speaker selection cancelled.' :
      'Could not switch speakers. Check the audio device.'
  }
}

type Routable = AudioContext & { sinkId?: string, setSinkId?: (id: string) => Promise<void> }
/** Some browsers name their speakers but can't send Web Audio to one. */
export const canChooseSpeaker = () => typeof AudioContext === 'function' && 'setSinkId' in AudioContext.prototype

/** Firefox plays with a buffer of its own. It doesn't know the option for it, and so
 * never reads it. Both getters throw, one of them in every browser, so this opens
 * no output. Options are read in alphabetical order. */
export const canChooseBuffer = () => {
  let read = false
  try {
    new AudioContext({
      get latencyHint(): number { read = true; throw Error('read') },
      get sampleRate(): number { throw Error('read') },
    })
  } catch {
    // Expected. What counts is which one was asked for.
  }
  return read
}

// The speaker change that each output is still waiting for.
const switching = new WeakMap<BaseAudioContext, Promise<void>>()

/** Send an output to a speaker, or to the system default without an `id`. It
 * works before and during playback. A speaker that is unplugged, or that this
 * page may no longer use, leaves the system default playing. */
export function chooseSpeaker(ctx: AudioContext, id = '') {
  const output = ctx as Routable
  if (!output.setSinkId || !switching.has(ctx) && output.sinkId === id) return
  const before = switching.get(ctx)
  // One at a time and in order. A newer choice replaces any still waiting.
  const latest = (): boolean => switching.get(ctx) === task
  const task: Promise<void> = (async () => {
    await before
    if (!latest()) return
    try {
      await output.setSinkId!(id)
    } catch {
      if (ctx.state === 'closed' || !latest()) return
      log.info('The chosen speaker is not available. Playing through the system default')
      await output.setSinkId!('').catch(() => {})
    } finally {
      if (latest()) switching.delete(ctx)
    }
  })()
  switching.set(ctx, task)
}

/** Wait for the last speaker change to work or to be given up. Chrome starts a
 * new output by itself, so sound scheduled before this can come from the wrong
 * speaker. openOutput() and startOutput() include it. */
export async function speakerReady(ctx: BaseAudioContext) {
  if (!switching.has(ctx)) return
  const over = new AbortController()
  // A change can stay pending for good after its output has closed.
  const closed = new Promise<void>(done => {
    ctx.addEventListener('statechange', () => { if (ctx.state === 'closed') done() }, { signal: over.signal })
  })
  try {
    while (switching.has(ctx) && ctx.state !== 'closed') await Promise.race([switching.get(ctx), closed])
  } finally {
    over.abort()
  }
}

// Outputs that failed and have not played since.
const failed = new WeakSet<BaseAudioContext>()
export const outputFailed = (ctx: BaseAudioContext) => failed.has(ctx)

/** Remember when an output fails, as it does when the computer's sound system
 * starts again. Chrome then stays silent for good unless it is asked anew. */
export function noticeFailure(ctx: AudioContext) {
  ctx.addEventListener('error', () => {
    if (!failed.has(ctx)) log.warn('The sound output was lost. The app keeps trying to open it again')
    failed.add(ctx)
  })
  ctx.addEventListener('statechange', () => {
    if (ctx.state === 'running' && failed.delete(ctx)) log.info('The sound output is back')
  })
  return ctx
}

/** After a failed start Chrome counts the dead output as playing, and every
 * later resume() waits forever. suspend() closes it and settles them. */
export async function openOutput(ctx: AudioContext, active: () => boolean) {
  // Without a saved speaker nothing is waiting, and resume() below still runs
  // inside the listener's own click.
  if (switching.has(ctx)) {
    await speakerReady(ctx)
    if (!active() || ctx.state === 'closed') return
  }
  if (failed.has(ctx)) {
    await ctx.suspend()
    // A mute, a newer attempt or a page freeze may have won the race.
    if (!active() || ctx.state === 'closed' || ctx.state === 'running') return
  }
  await ctx.resume()
  // The speaker can change again while the output starts.
  if (switching.has(ctx)) await speakerReady(ctx)
}

/** A browser can leave resume() pending even after the caller has stopped
 * waiting. Release the caller and its listeners on cancellation or failure. */
export async function startOutput(ctx: AudioContext, signal: AbortSignal) {
  const over = new AbortController(), options = { signal: over.signal }
  const running = new Promise<void>(done => {
    ctx.addEventListener('statechange', () => { if (ctx.state === 'running') done() }, options)
  })
  const stopped = new Promise<void>((done, reject) => {
    signal.addEventListener('abort', () => done(), options)
    ctx.addEventListener('error', () => done(), options)
    ctx.addEventListener('statechange', () => {
      if (ctx.state === 'closed') reject(Error('The sound output closed during startup'))
    }, options)
  })
  try {
    // Resolving either one releases this caller. The suspend inside openOutput can
    // still finish later. The active check there sees the aborted signal and
    // prevents that old attempt from resuming a now-muted context.
    await Promise.race([openOutput(ctx, () => !signal.aborted && !over.signal.aborted), running, stopped])
    if (switching.has(ctx)) await Promise.race([speakerReady(ctx), stopped])
  } finally {
    over.abort()
  }
}
