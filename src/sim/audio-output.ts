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

// The simulator has no saved speaker preference. Give its browser picker
// the same latest-choice rule as the Music settings panel, per context.
const picking = new WeakMap<AudioContext, object>()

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
  const retired = () => current() !== ctx || ctx.state === 'closed'
  const ticket = {}
  if (!preferences) picking.set(ctx, ticket)
  try {
    const device = useDefault ? undefined : await selectPlaybackOutput()
    if (choice ? !choice.current() : picking.get(ctx) !== ticket) return 'Speaker selection cancelled.'
    if (!useDefault && !device?.deviceId) return 'No controller speaker available. Try USB or system sound settings.'
    const id = device?.deviceId ?? ''
    if (!preferences) {
      if (retired()) return 'Turn on sound first.'
      const target: Destination = { id, fallback: false }
      routeSpeaker(output, target)
      await speakerReady(ctx)
      if (picking.get(ctx) !== ticket) return 'Speaker selection cancelled.'
      if (retired()) return 'Turn on sound first.'
      if ('error' in target) throw target.error
    } else {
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
  } finally {
    if (picking.get(ctx) === ticket) picking.delete(ctx)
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

type Destination = { id: string; fallback: boolean; error?: unknown }
type SpeakerChange = { target: Destination; waiting: Set<() => void> }
const switching = new WeakMap<BaseAudioContext, SpeakerChange>()

/** Keep one browser request and one replaceable destination per output. A
 * change can stay pending forever after close. Release all callers on close
 * and let a cancelled start withdraw without waiting for the browser. */
function routeSpeaker(ctx: Routable, target: Destination) {
  if (!ctx.setSinkId || ctx.state === 'closed') return
  const pending = switching.get(ctx)
  if (pending) {
    pending.target = target
    return
  }
  if (ctx.sinkId === target.id) return
  const change: SpeakerChange = { target, waiting: new Set() }
  switching.set(ctx, change)
  function finish() {
    if (!switching.delete(ctx)) return
    ctx.removeEventListener?.('statechange', closed)
    for (const done of change.waiting) done()
  }
  function closed() {
    if (ctx.state === 'closed') finish()
  }
  ctx.addEventListener?.('statechange', closed)
  async function move() {
    // Collapse choices made in the same turn, before contacting the driver.
    await Promise.resolve()
    try {
      while (ctx.state !== 'closed') {
        const requested = change.target
        if (ctx.sinkId === requested.id) break
        try {
          await ctx.setSinkId!(requested.id)
        } catch (error) {
          if (change.target !== requested) continue
          requested.error = error
          if (requested.fallback && requested.id && switching.has(ctx)) {
            log.info('The chosen speaker is not available. Trying the system default')
            change.target = { id: '', fallback: false }
            continue
          }
        }
        if (change.target === requested) break
      }
    } finally {
      finish()
    }
  }
  void move()
}

/** A missing saved speaker leaves the system default playing. Explicit
 * controller switches instead report refusal and keep the old output. */
export function chooseSpeaker(ctx: AudioContext, id = '') {
  const pending = switching.get(ctx)
  if (pending?.target.id === id && pending.target.fallback) return
  routeSpeaker(ctx, { id, fallback: true })
}

/** Chrome can start an output before the saved speaker is connected. Hold
 * scheduled sound until the last change has finished or the caller retires. */
export async function speakerReady(ctx: BaseAudioContext, signal?: AbortSignal) {
  while (!signal?.aborted && ctx.state !== 'closed') {
    const waiting = switching.get(ctx)?.waiting
    if (!waiting) return
    await new Promise<void>(resolve => {
      const done = () => {
        waiting.delete(done)
        signal?.removeEventListener('abort', done)
        resolve()
      }
      waiting.add(done)
      signal?.addEventListener('abort', done, { once: true })
    })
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
export async function openOutput(ctx: AudioContext, active: () => boolean, signal?: AbortSignal) {
  // Without a saved speaker nothing is waiting, and resume() below still runs
  // inside the listener's own click.
  if (switching.has(ctx)) {
    await speakerReady(ctx, signal)
    if (!active() || ctx.state === 'closed') return
  }
  if (failed.has(ctx)) {
    await ctx.suspend()
    // A mute, a newer attempt or a page freeze may have won the race.
    if (!active() || ctx.state === 'closed' || ctx.state === 'running') return
  }
  await ctx.resume()
  // The speaker can change again while the output starts.
  if (switching.has(ctx)) await speakerReady(ctx, signal)
}

/** A browser can leave resume() pending even after the caller has stopped
 * waiting. Release the caller and its listeners on cancellation or failure. */
export async function startOutput(ctx: AudioContext, signal: AbortSignal) {
  if (signal.aborted) return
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
    await Promise.race([openOutput(ctx, () => !signal.aborted && !over.signal.aborted, over.signal), running, stopped])
    if (switching.has(ctx)) await Promise.race([speakerReady(ctx, over.signal), stopped])
  } finally {
    over.abort()
  }
}
