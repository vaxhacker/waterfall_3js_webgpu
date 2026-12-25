import { startWorker } from '../gpu/landscape-worker'
import { logger } from '../sim/event-log'
import { nextFrame } from './brushwork'
import { paintSheet, type Drawing } from './redwood-sheets'

/** Drawings that the helper still has to paint, the one it is painting included. */
const asked = new Map<Drawing, (sheet?: ImageBitmap) => void>()
let helper: Worker | undefined
let sent: Drawing | undefined
let alone = false

/** One drawing at a time, and the trees far away in the fog after all that stands before them. */
function send() {
  const all = [...asked.keys()]
  sent = all.find(({ subject }) => subject.of !== 'far tree') ?? all[0]
  if (sent) return helper?.postMessage({ drawing: sent })
  helper?.terminate()
  helper = undefined
}
/** Without the helper the page paints everything itself, a little in every frame. */
function fail(cause?: unknown) {
  logger('Performance').warn('Redwoods are drawn without the helper, so opening OLD GROWTH can stutter', cause)
  alone = true
  helper?.terminate()
  helper = sent = undefined
  for (const done of asked.values()) done()
  asked.clear()
}
function start() {
  try {
    helper = startWorker()
  } catch (error) {
    return fail(error)
  }
  if (!helper) return fail()
  helper.onerror = ({ message }) => fail(message)
  helper.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
    if (!sent) return
    asked.get(sent)?.(data)
    asked.delete(sent)
    send()
  }
}
function ask(drawing: Drawing) {
  return new Promise<ImageBitmap | undefined>(done => {
    if (alone) return done(undefined)
    asked.set(drawing, done)
    if (!helper) start()
    if (!sent) send()
  })
}

/** Paint a drawing on another thread. It takes thousands of strokes, and the page has to keep up with the falls. */
export function* sheetOf(drawing: Drawing): Generator<unknown, ImageBitmap | OffscreenCanvas> {
  let answer: { sheet?: ImageBitmap | undefined } | undefined
  void ask(drawing).then(sheet => { answer = { sheet } })
  while (!answer) yield nextFrame
  return answer.sheet ?? (yield* paintSheet(drawing))
}
