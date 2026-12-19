import type { SlideFrame } from '../sim/slides'

// Apply the same compositor effects to the live canvas and the isolated audition.
export function present(canvas: HTMLCanvasElement, frame?: SlideFrame) {
  const style = canvas.style
  style.clipPath = style.opacity = style.filter = style.maskImage = ''
  if (!frame || frame.complete) return
  const { mode, visibility: visible, shape, incoming } = frame
  const darkness = 1 - visible
  if (mode === 'Fade') {
    style.opacity = String(visible ** shape.fadeCurve)
    if (shape.fadeBlur || shape.fadeColor !== 100)
      style.filter = `blur(${shape.fadeBlur * darkness}px) saturate(${100 + darkness * (shape.fadeColor - 100)}%)`
  } else if (mode === 'Iris') {
    const { irisX: x, irisY: y, irisEdge: edge } = shape
    if (!edge && x === 50 && y === 50) {
      style.clipPath = `circle(${72 * visible}% at center)`
    } else {
      const radius = visible * (100 + edge)
      style.maskImage = `radial-gradient(circle farthest-corner at ${x}% ${y}%, black ${radius - edge}%, transparent ${radius}%)`
    }
  } else if (mode === 'Wipe') {
    const { wipeAngle, wipeEdge, wipeSlats } = shape
    if (!wipeAngle && !wipeEdge && wipeSlats === 1) {
      style.clipPath = `inset(0 ${incoming ? darkness * 100 : 0}% 0 ${incoming ? 0 : darkness * 100}%)`
    } else if (visible < 1) {
      // Reverse the gradient for departure so both edges travel in the same direction.
      const angle = wipeAngle + (incoming ? 90 : 270)
      const width = 100 / wipeSlats
      const soft = (wipeEdge / 100) * Math.min(visible, darkness)
      const lo = width * (visible - soft)
      const hi = width * (visible + soft)
      style.maskImage = `repeating-linear-gradient(${angle}deg, black 0%, black ${lo}%, transparent ${hi}%, transparent ${width}%)`
    }
  }
}
