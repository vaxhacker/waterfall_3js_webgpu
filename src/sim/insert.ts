import { createEqualizer, outputEQDefaults } from './equalizer'
import { glueInsert, type KeyReader } from './bus-glue'
import { glue } from './glue-design'
import { tape } from './tape-design'
import { tapeStage } from './tape-stage'
import {
  deviceKeys, deckFields, eqFields, glueFields, isReturn,
  type Binding, type ChannelId, type DeviceKey, type KeyMap,
} from './insert-design'

type Frame = Partial<Record<Binding, number>>

// Bind the parameter addresses once. Never build a second settings object
// or copy the simulation frame in the audio update loop. An isolated mixer
// or a 1.3 scene can supply just its original strip controls.
function reader<K extends DeviceKey, T extends Record<K,number>>(map: KeyMap, keys: readonly K[], defaults: T) {
  const ports = keys.map(key => map[key])
  const values = { ...defaults }
  return (state: Frame) => {
    for (let i=0; i<keys.length; i++) {
      const key = keys[i]!
      values[key] = (state[ports[i]!] ?? defaults[key]) as T[K]
    }
    return values
  }
}

/** The insert is upstream of pan and every send. The worklets supply
 * corrections to permanent dry paths. Master and return decks already
 * own their tape stages, so a return never feeds itself. */
export function createInsert(id: ChannelId, source: AudioNode, destination: AudioNode, key?: KeyReader) {
  const map = deviceKeys(id)
  const eq = createEqualizer(source.context, 'audio')
  source.connect(eq.input)
  const compressor = glueInsert(eq.output, destination, key)
  const deck = isReturn(id) ? undefined : tapeStage(source, eq.input, 'Tape')
  const readEQ = reader(map,eqFields,outputEQDefaults)
  const readGlue = reader(map,glueFields,glue.defaults)
  const readTape = reader(map,deckFields,tape.defaults)
  const mixKey = map.audioGlueMix
  const bypass = map.audioTapeBypass
  const amount = map.audioTapeMix
  let glueOn = false
  let tapeOn = false
  let glueRelease = 0
  let tapeRelease = 0
  function update(s: Frame, wait = 0) {
    compressor.align(wait)
    eq.update(readEQ(s))
    const now = source.context.currentTime
    const compress = (s[mixKey] ?? 0) > 0 && (s[map.audioGlueBypass] ?? 0) < 0.5
    if (compress || glueOn || now < glueRelease) {
      if (!compress && glueOn) glueRelease = now + 0.18
      compressor.update(readGlue(s), wait)
      glueOn = compress
    } else if (glueRelease) {
      compressor.retire()
      glueRelease = 0
    }
    if (!deck) return
    const wet = (s[bypass] ?? 1) < 0.5 ? s[amount] ?? 100 : 0
    if (wet || tapeOn || now < tapeRelease) {
      if (!wet && tapeOn) tapeRelease = now + 0.22
      deck.update(readTape(s),wet)
      tapeOn = wet > 0
    } else if (tapeRelease) {
      deck.stop()
      tapeRelease = 0
    }
  }
  function silence(){
    eq.scope.monitor()
    compressor.retire()
    deck?.stop()
    glueOn=tapeOn=false
    glueRelease=tapeRelease=0
  }
  return {
    update,
    silence,
    scope:eq.scope,
    get pendingGlue() { return compressor.ready },
    get processing() { return eq.processing || compressor.meter?.state === 'active' },
    get glue(){return compressor.meter},
    get tape(){return deck?.meter},
    get ready(){return Promise.all([compressor.ready,deck?.ready])},
    close(){
      source.disconnect(eq.input)
      compressor.close()
      deck?.close()
      eq.disconnect()
    },
  }
}
