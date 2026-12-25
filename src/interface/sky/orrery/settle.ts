/** One step of a damped spring at rest around zero. The angle is in
 * degrees. Small fixed steps keep it stable after a slow frame. */
export interface Swing { angle: number, speed: number }
const stiffness = 210, damping = 13
export const swingLimit = 2.4
export function swing({ angle, speed }: Swing, seconds: number): Swing {
  for (let left = Math.min(seconds, .1); left > 1e-6; left -= 1 / 240) {
    const dt = Math.min(left, 1 / 240)
    speed -= (stiffness * angle + damping * speed) * dt
    angle += speed * dt
  }
  return { angle: Math.min(swingLimit, Math.max(-swingLimit, angle)), speed }
}
export const atRest = ({ angle, speed }: Swing) => Math.abs(angle) < .02 && Math.abs(speed) < .3

/** Give loose trim some weight after a real gesture. The owner nudges it
 * and receives an angle to draw. Values, scales and hit targets stay out of
 * its reach. It asks for frames only until the trim is still again. */
export class Settle {
  private state: Swing = { angle: 0, speed: 0 }
  private frame = 0
  private last = 0
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)')
  constructor(private readonly draw: (angle: number) => void) {}
  get moving() { return this.frame !== 0 }
  nudge(push: number) {
    if (this.calm.matches || !push) return
    const speed = this.state.speed + push
    this.state.speed = Math.min(30, Math.max(-30, speed))
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.step)
  }
  stop() {
    if (this.frame) cancelAnimationFrame(this.frame)
    this.frame = 0
    this.state = { angle: 0, speed: 0 }
    this.draw(0)
  }
  private readonly step = (now: number) => {
    this.state = swing(this.state, Math.max(0, now - this.last) / 1000)
    this.last = now
    if (this.calm.matches || atRest(this.state)) return this.stop()
    this.draw(this.state.angle)
    this.frame = requestAnimationFrame(this.step)
  }
}
