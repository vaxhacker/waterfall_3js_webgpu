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
 * extra audio context, feedback loop through capture, or persisted device ID. */
export async function choosePlayback(ctx: AudioContext | undefined, useDefault: boolean) {
  if (!ctx || ctx.state === 'closed') return 'Turn on sound first.'
  const output = ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> }
  if (!output.setSinkId) return 'Choose a speaker in your system sound settings.'
  try {
    if (useDefault) {
      await output.setSinkId('')
      return 'Using the system default.'
    }
    const device = await selectPlaybackOutput()
    if (!device?.deviceId) return 'No controller speaker available. Try USB or system sound settings.'
    await output.setSinkId(device.deviceId)
    return device.label ? `Playing through ${device.label}` : 'Playing through the chosen speaker.'
  } catch (error) {
    return (error as Error)?.name === 'NotAllowedError' ? 'Speaker selection cancelled.' :
      'Could not switch speakers. Check the audio device.'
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
  if (failed.has(ctx)) {
    await ctx.suspend()
    // A mute, a newer attempt or a page freeze may have won the race.
    if (!active() || ctx.state === 'closed' || ctx.state === 'running') return
  }
  await ctx.resume()
}

/** A browser can leave resume() pending even after the caller has stopped
 * waiting. Release the caller and its listeners on cancellation or failure. */
export async function startOutput(ctx: AudioContext, signal: AbortSignal) {
  const over = new AbortController()
  const stopped = new Promise<void>((done, reject) => {
    const options = { signal: over.signal }
    signal.addEventListener('abort', () => done(), options)
    ctx.addEventListener('error', () => done(), options)
    ctx.addEventListener('statechange', () => {
      if (ctx.state === 'closed') reject(Error('The sound output closed during startup'))
      if (ctx.state === 'running') done()
    }, options)
  })
  try {
    // Resolving stopped releases this caller. The suspend inside openOutput can
    // still finish later. The active check there sees the aborted signal and
    // prevents that old attempt from resuming a now-muted context.
    await Promise.race([openOutput(ctx, () => !signal.aborted && !over.signal.aborted), stopped])
  } finally {
    over.abort()
  }
}
