import type { ReactiveControllerHost } from 'lit'
import type { RackAudio } from '@waterfallsim/studio/scene/sound'
import { emit } from '@waterfallsim/studio/ui/events'

type Reader = () => RackAudio | undefined
const request = 'get-rack-audio'

/** Ask the nearest instrument or mixer once, across nested shadow roots.
 * Keep the reader, so a bank change can reuse the entire rack and its focus.
 * Standalone devices may receive audio directly from their host. */
export class RackConnection {
  private read: Reader | undefined
  constructor(private readonly host: Element & ReactiveControllerHost, private readonly lookup = RackConnection.find) {
    host.addController(this)
  }
  static provide(host: Element, read: Reader) {
    host.addEventListener(request, event => {
      event.stopPropagation()
      const answer = (event as CustomEvent<(reader: Reader) => void>).detail
      answer(read)
    })
  }
  /** Read the enclosing deck without asking to open a standalone audio connection. */
  static nearest(host: Element): Reader | undefined {
    let read: Reader | undefined
    emit(host, request, (reader: Reader) => { read = reader })
    return read
  }
  static find(host: Element): Reader | undefined {
    let read = RackConnection.nearest(host)
    if (!read) emit(host, 'get-audio', (audio: RackAudio) => { read = () => audio })
    return read
  }
  hostConnected() {
    this.read = this.lookup(this.host)
    this.host.requestUpdate()
  }
  hostDisconnected() {
    this.read = undefined
  }
  get current() { return this.read?.() }
}
