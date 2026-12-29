import { Matrix4, OrthographicCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { lunarGain } from '@waterfallsim/studio/scene/illumination'
import { orbitalIrradiance } from '@waterfallsim/studio/scene/lighting'
import { orreryAt } from '@waterfallsim/studio/scene/orrery'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** The shadow camera and the sky must follow the same light, including
 * during an exposure between simulation steps. Keep the scratch matrices
 * with their renderer so a preview cannot move the live view's sun. */
export class SceneLighting {
  private readonly lamp = new OrthographicCamera(-15, 15, 15, -15, 0.1, 90)
  private readonly light = new Matrix4()
  private readonly sun = new Vector3()
  private readonly sunScreen = new Vector3()

  constructor() {
    this.lamp.coordinateSystem = WebGPUCoordinateSystem
    this.lamp.updateProjectionMatrix()
  }

  update(s: Settings, camera: CameraRig, time: number) {
    const { sun, lamp, light, sunScreen } = this
    const orbit = s.orreryEnabled ? orreryAt(s, time) : undefined
    const moonBounce =
      orbit?.moon.bounce ?? orbitalIrradiance(s.moon, s.moonPhase, s.moonLight, s.worldSunHeight)
    const moonGain = lunarGain(s, moonBounce, orbit?.moon.altitude ?? s.moonY, orbit?.moon.phase)
    const moonBeam = s.moonShafts * 0.01 * moonGain

    const azimuth = orbit?.star.azimuth ?? s.sun
    const altitude = orbit?.star.altitude ?? s.elevation
    if (orbit) sun.set(...orbit.star.axis)
    else sun.setFromSphericalCoords(1, ((90 - altitude) * Math.PI) / 180, ((180 - azimuth) * Math.PI) / 180)
    lamp.position.copy(sun).multiplyScalar(46)
    lamp.lookAt(0, 0, 0)
    lamp.updateMatrixWorld()
    light.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
    sunScreen.copy(sun).multiplyScalar(100).add(camera.camera.position).applyMatrix4(camera.vp)
    return { orbit, moonBounce, moonGain, moonBeam, azimuth, altitude, light, sun, sunScreen }
  }
}
