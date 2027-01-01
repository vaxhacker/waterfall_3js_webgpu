// A busy transition can run two sets of inserts. Request readings only
// while a panel is looking at this instance. A short grace period avoids
// depending on the display frame rate or a final unsubscribe message.
const next = new WeakMap<AudioWorkletNode, number>()
export function watchMeter(node: AudioWorkletNode | undefined) {
  if (!node || 'startRendering' in node.context) return
  const now = node.context.currentTime
  if (now < (next.get(node) ?? 0)) return
  node.port.postMessage('watch')
  next.set(node, now + 0.2)
}

// AudioWorkletGlobalScope gives the position in the whole render even for
// processors that open partway through a song.
declare const currentFrame: number

// Serialized into the Tape, Glue and Converter processors. Stop sending readings
// if the main thread is busy. Offline renders finish between UI updates,
// so they retain the periodic reports used for measurements.
export function meterFeed(port: MessagePort, rate: number, fps: number, live = false, renderEnd = 0,
  command?: (message: unknown) => boolean) {
  let remaining = live ? 0 : Infinity
  let elapsed = 0
  // A watch buys .4 seconds of frames and can be renewed every .2 s. Zero means
  // idle and −1 means closed. Reports only leave at block boundaries. At 48 kHz in
  // 128-frame blocks, a 24 Hz request needs ceil(2000/128) = 16 blocks per report,
  // giving 23.4375 Hz.
  const interval = rate / fps
  function report(result: 'finished' | 'failed') {
    if (!renderEnd) return
    renderEnd = 0
    port.postMessage(result)
  }
  port.onmessage = event => {
    if (remaining >= 0 && command?.(event?.data)) return
    if (event?.data !== 'watch') {
      remaining = -1
      if (event?.data === 'close') report('finished')
    } else if (remaining >= 0) {
      if (!remaining) elapsed = interval
      remaining = rate * 0.4
    }
  }
  return {
    get closed() { return remaining < 0 },
    failed() {
      remaining = -1
      report('failed')
    },
    update(frames: number, reading?: object) {
      if (reading && remaining > 0) {
        remaining = Math.max(0, remaining - frames)
        elapsed += frames
        if (elapsed >= interval) {
          elapsed = 0
          port.postMessage(reading)
        }
      }
      // A silent program input still advances an offline render.
      if (renderEnd && currentFrame + frames >= renderEnd) report('finished')
    },
  }
}
