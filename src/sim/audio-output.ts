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

// Keep the requested route separate from transient device interruptions.
// A watchdog may resume the latter. Only an explicit choice or a successful
// retry can clear a refused route, even after the switch promise settled.
const switching = new WeakMap<BaseAudioContext, Promise<void>>()
// Wait for suspension before changing routes again. The caller that was
// just refused needs the error even if the device never finishes stopping.
const stopping = new WeakMap<AudioContext, Promise<void>>()
const refused = new WeakMap<BaseAudioContext, Error>()
const selected = new WeakMap<AudioContext, string>()

// A stopped desk can serve several pads and controller keys on one output.
// Notify them even when suspend() never settles or no state changes.
const owners = new WeakMap<AudioContext, Set<() => void>>()
export function onSpeakerFailure(ctx: AudioContext, stop: () => void) {
  const group = owners.get(ctx) ?? new Set<() => void>()
  owners.set(ctx, group)
  const listener = () => stop()
  group.add(listener)
  return () => { group.delete(listener) }
}

function blockSpeaker(ctx: AudioContext, cause: unknown) {
  if (ctx.state === 'closed') return
  const error = Error('The selected speaker is unavailable. Reconnect it or choose another output.', { cause })
  refused.set(ctx, error)
  log.error('The selected speaker is unavailable', cause)
  stopRefusedOutput(ctx)
  const group = owners.get(ctx)
  if (group) for (const stop of [...group]) {
    if (!group.has(stop)) continue
    try { stop() } catch (error) { log.error('Could not retire a refused output', error) }
  }
}

function stopRefusedOutput(ctx: AudioContext) {
  // A running preview or mixer may still be connected to the old output.
  // Stop it before accepting another switch. A failed suspension must not
  // leave sound playing on a destination the listener did not choose.
  if (ctx.state === 'running') {
    const task = ctx.suspend().catch(() => {
      if (refused.has(ctx)) return ctx.close()
    }).catch(reason => {
      log.error('Could not stop the unavailable audio output', reason)
    }).finally(() => {
      if (stopping.get(ctx) === task) stopping.delete(ctx)
    })
    stopping.set(ctx, task)
  }
}

export const speakerFailure = (ctx: BaseAudioContext) => refused.get(ctx)?.message

function checkSpeaker(ctx: BaseAudioContext) {
  const error = refused.get(ctx)
  if (error) throw error
}

/** An empty id means the listener selected the system default. A missing
 * speaker must never implicitly authorize that destination. */
export function chooseSpeaker(ctx: AudioContext, id = '') {
  const output = ctx as Routable
  if (ctx.state === 'closed') return
  if (!selected.has(ctx)) {
    // A device interruption can end or Chrome can start an output by itself
    // after the choice has already failed. Keep that context quiet.
    ctx.addEventListener('statechange', () => {
      if (refused.has(ctx)) void stopRefusedOutput(ctx)
    })
    ctx.addEventListener('sinkchange', () => {
      // Some hosts change to the default device when a cable is unplugged.
      // During our own switch, check the final sink once the promise resolves.
      if (switching.has(ctx) || refused.has(ctx)) return
      const expected = selected.get(ctx)
      if (expected && output.sinkId !== expected) void blockSpeaker(ctx, Error('Speaker disconnected'))
    })
  }
  selected.set(ctx, id)
  if (!switching.has(ctx) && !refused.has(ctx) && (output.sinkId === id || (!id && !output.setSinkId))) return
  const before = switching.get(ctx)
  // One at a time and in order. A newer choice replaces any still waiting.
  const latest = (): boolean => switching.get(ctx) === task
  const task: Promise<void> = (async () => {
    await before
    const stop = stopping.get(ctx)
    if (stop) await stop
    if (!latest()) return
    try {
      if (ctx.state === 'closed') return
      if (output.setSinkId) await output.setSinkId(id)
      else if (id) throw Error('This browser cannot select an audio output')
      if (!latest()) return
      if (output.sinkId !== undefined && output.sinkId !== id) throw Error('Speaker selection was ignored')
      refused.delete(ctx)
    } catch (cause) {
      if (latest()) blockSpeaker(ctx, cause)
    } finally {
      if (latest()) switching.delete(ctx)
    }
  })()
  switching.set(ctx, task)
}

/** Wait for the latest speaker change. Chrome can start an output by itself,
 * so reject a refused route before the first note is scheduled. */
export async function speakerReady(ctx: BaseAudioContext) {
  if (!switching.has(ctx)) return checkSpeaker(ctx)
  const over = new AbortController()
  // A change can stay pending for good after its output has closed.
  const closed = new Promise<void>(done => {
    ctx.addEventListener('statechange', () => { if (ctx.state === 'closed') done() }, { signal: over.signal })
  })
  try {
    while (switching.has(ctx) && ctx.state !== 'closed') await Promise.race([switching.get(ctx), closed])
    checkSpeaker(ctx)
  } finally {
    over.abort()
  }
}

// Outputs that failed and have not played since.
const failed = new WeakSet<BaseAudioContext>()
export const outputFailed = (ctx: BaseAudioContext) => failed.has(ctx) || refused.has(ctx)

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
  checkSpeaker(ctx)
  if (failed.has(ctx)) {
    await ctx.suspend()
    if (switching.has(ctx)) await speakerReady(ctx)
    checkSpeaker(ctx)
    // A mute, a newer attempt or a page freeze may have won the race.
    if (!active() || ctx.state === 'closed' || ctx.state === 'running') return
  }
  await ctx.resume()
  // The speaker can change again while the output starts.
  if (switching.has(ctx)) await speakerReady(ctx)
  checkSpeaker(ctx)
}

/** A browser can leave resume() pending even after the caller has stopped
 * waiting. Release the caller and its listeners on cancellation or failure. */
export async function startOutput(ctx: AudioContext, signal: AbortSignal) {
  const over = new AbortController(), options = { signal: over.signal }
  const running = new Promise<void>(done => {
    ctx.addEventListener('statechange', () => { if (ctx.state === 'running') done() }, options)
  })
  const stopped = new Promise<void>((done, reject) => {
    // A rejected switch need not change the state of a suspended context.
    const release = onSpeakerFailure(ctx, () => reject(refused.get(ctx)))
    over.signal.addEventListener('abort', release, { once: true })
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
    if (!signal.aborted) checkSpeaker(ctx)
  } finally {
    over.abort()
  }
}
