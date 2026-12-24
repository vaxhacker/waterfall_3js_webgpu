/**
 * The size of the picture that is drawn before it is scaled up to the screen.
 */
export function sceneSize(width: number, height: number, percent: number) {
  return {
    width: Math.max(1, Math.round((width * percent) / 100)),
    height: Math.max(1, Math.round((height * percent) / 100)),
  }
}
