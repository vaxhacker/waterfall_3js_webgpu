/** Fade the output, never the player. A quick A → B → A move reuses the
 * still-fading edge. Retired edges are detached only after the audio clock
 * passes their ramp, and transport cleanup closes them synchronously. */
export function routedOutput(source: AudioNode, initial?: GainNode) {
  const ctx = source.context
  const edges = new Map<GainNode, GainNode>()
  let target = initial
  let timer: number | undefined
  const attach = (destination: GainNode, level: number) => {
    const edge = ctx.createGain()
    edge.gain.value = level
    source.connect(edge).connect(destination)
    edges.set(destination, edge)
  }
  if (initial) attach(initial, 1)
  const remove = (bus: GainNode, edge: GainNode) => {
    source.disconnect(edge)
    edge.disconnect()
    edges.delete(bus)
  }
  return {
    move(next?: GainNode) {
      if (target === next) return
      target = next
      const now = ctx.currentTime
      const end = now + 0.006
      if (next && !edges.has(next)) attach(next, 0)
      for (const [bus, edge] of edges) {
        const gain = edge.gain
        const held = gain.value
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(held, now)
        gain.linearRampToValueAtTime(bus === next ? 1 : 0, end)
      }
      clearTimeout(timer)
      const retire = () => {
        if (ctx.state !== 'closed' && ctx.currentTime < end) {
          timer = window.setTimeout(retire, 40)
          return
        }
        for (const [bus, edge] of edges) if (bus !== target) remove(bus, edge)
      }
      timer = window.setTimeout(retire, 20)
    },
    close() {
      clearTimeout(timer)
      for (const [bus, edge] of edges) remove(bus, edge)
    },
  }
}
