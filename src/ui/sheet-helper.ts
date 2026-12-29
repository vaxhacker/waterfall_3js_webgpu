import { startWorker } from '@waterfallsim/studio/graphics/landscape-worker'
import { logger } from '@waterfallsim/studio/scene/event-log'
import { nextFrame } from '@waterfallsim/studio/ui/brushwork'
import { paintSheet, type Drawing } from '@waterfallsim/studio/ui/redwood-sheets'

/** Drawings that the helper still has to paint, the one it is painting included. */
const asked = new Map<Drawing, (sheet?: ImageBitmap) => void>()
let helper: Worker | undefined
let sent: Drawing | undefined
let alone = false
let leaving: ReturnType<typeof setTimeout> | undefined
/** A slider asks for new drawings at every step, so the helper waits this long for more, in ms. */
const patience = 20_000

/** One drawing at a time, and the trees far away in the fog after all that stands before them. */
function send() {
  const all = [...asked.keys()]
  sent = all.find(({ subject }) => subject.of !== 'far tree') ?? all[0]
  if (sent) return helper?.postMessage({ drawing: sent })
  // It ends itself. To end it from here would hold the page while shaders compile.
  leaving = setTimeout(() => {
    helper?.postMessage({ leave: true })
    helper = undefined
  }, patience)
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
    clearTimeout(leaving)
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
