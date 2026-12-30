import { appAutomation, command } from '@waterfallsim/sdk/automation'
import { nativeUV } from '@waterfallsim/donut/math/deform'
import { readPoint, transition, type DonutDocument } from '@waterfallsim/donut/scene'

export const openingScript = 'sample({u: 0.25, v: 0})'

/** Only the standalone launcher offers these tools to the page. */
export function donutAutomation(model: DonutDocument, prefix = 'donut') {
  const fraction = { type: 'number', minimum: 0, maximum: 1 }
  function reading(point?: { u: number; v: number }) {
    const scene = model.value
    const morph = transition(scene.mix)
    const source = morph?.source ?? scene.shapeId
    const at = point ? nativeUV(source, point) : scene.probe
    const { x, y } = readPoint(scene, at)
    return {
      source, target: morph?.target ?? source, blend: morph?.t ?? 0,
      u: at.u, v: at.v, x, y, length: Math.hypot(x, y),
    }
  }
  return appAutomation({
    prefix,
    commands: [
      command('probe', 'Inspect the probe',
        'Read the current surfaces, blend, native coordinates and wave vector at the probe.',
        {}, [], () => reading(), { readOnly: true }),
      command('sample', 'Sample the surface',
        'Read a vector without moving the probe. Give u and v as fractions of the source chart from 0 to 1. The result uses native coordinates.',
        { u: fraction, v: fraction }, ['u', 'v'],
        ({ u, v }) => reading({ u: Number(u), v: Number(v) }), { readOnly: true }),
    ],
  })
}
