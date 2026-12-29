import type { DeviceKey } from '@waterfallsim/studio/scene/insert-design'
import type { StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { InsertDevice } from '@waterfallsim/studio/ui/insert-device'

/** A meter asks the existing worklet for levels. Only a change in the
 * worklet's state needs to update the rest of the Lit panel. */
export abstract class MeteredInsert<Key extends DeviceKey> extends InsertDevice<Key> {
  static override properties = { ...super.properties, state: { state: true } }
  declare private state: StripReading['state'] | undefined
  protected abstract get unit(): { read(): StripReading } | undefined

  protected readonly sample = () => {
    const reading = this.unit?.read()
    this.state = reading?.state
    return reading
  }

  private readonly readValves = () => this.sample()?.valves
  protected get valveReader() { return this.active ? this.readValves : undefined }

  protected get status(): string {
    const reason = this.blocked
    if (reason) return reason
    switch (this.active ? this.state : undefined) {
      case 'active': return ''
      case 'unavailable': return 'No sound here'
      case 'loading': return 'Loading'
      default: return 'Input closed'
    }
  }
}
