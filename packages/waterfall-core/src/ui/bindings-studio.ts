import { ControllerStudio } from '@waterfallsim/studio/ui/controller-studio'
import { outputName } from '@waterfallsim/studio/ui/binding-output'
import { routeReading, routeSearch } from '@waterfallsim/studio/ui/route-fields'
import '@waterfallsim/studio/ui/control-path'

/** WaterfallSim supplies the scene settings search, paths and live readouts. */
export class BindingsStudio extends ControllerStudio {
  protected override sceneFields = { outputName, routeReading, routeSearch }
}
customElements.define('bindings-studio', BindingsStudio)
