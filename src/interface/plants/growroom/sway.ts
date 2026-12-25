// One slow gust and its echoes. The lean at each step is a share of --bend.
const gust = [0, 0.5, 1, 0.38, -0.45, -0.12, 0.33, 0.1, 0]
const frames = gust.map(lean => ({ transform: `skewX(calc(${lean} * var(--bend, 0deg)))`, easing: 'ease-in-out' }))

/**
 * Leans a stack of layers in the wind, each one a little after the last. The
 * speed changes without a jump and a pause holds the pose. Set `--bend` for
 * the reach. Nothing moves when the system asks for less motion.
 */
export class Sway {
  private moves: Animation[] = []

  update(layers: Iterable<HTMLElement>, moving: boolean, speed: number) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return this.stop()
    if (!moving) {
      for (const move of this.moves) move.pause()
      return
    }
    if (!this.moves.length) this.moves = Array.from(layers, (layer, i) =>
      layer.animate(frames, { duration: 5200 + i * 430, iterations: Infinity, delay: i * -1170 }))
    for (const move of this.moves) {
      if (move.playbackRate !== speed) move.updatePlaybackRate(speed)
      if (move.playState !== 'running') move.play()
    }
  }
  stop() {
    for (const move of this.moves.splice(0)) move.cancel()
  }
}
