import { logger } from '../events/event-log'

const log = logger('Sound')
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
export function openOutput(ctx: AudioContext) {
  return failed.has(ctx) ? ctx.suspend().then(() => ctx.resume()) : ctx.resume()
}

/** Settles when the output plays, or when it fails and the watch in
 * audio-lifecycle.ts takes over. */
export async function startOutput(ctx: AudioContext) {
  const over = new AbortController()
  const lost = new Promise<void>((done) => ctx.addEventListener('error', () => done(), { signal: over.signal }))
  try {
    await Promise.race([openOutput(ctx), lost])
  } finally {
    over.abort()
  }
}
