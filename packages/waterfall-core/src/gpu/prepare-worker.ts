import { makeSkin, type SkinJob } from '@waterfallsim/studio/graphics/deer-mesh'
import { decode, fieldKey, useScans, type Scans } from '@waterfallsim/studio/graphics/field'
import { beginPreparation, prepare } from '@waterfallsim/studio/graphics/preparation'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { paintSheet, type Drawing } from '@waterfallsim/studio/ui/redwood-sheets'

// Only the hosted worker has this build-time snapshot. The live request
// still owns the selection and is the only message that can return a mesh.
declare const __openingLand: Settings
const seed = typeof __openingLand === 'undefined' ? undefined : __openingLand
let finishBank: ReturnType<typeof beginPreparation> | undefined
let opening: ReturnType<typeof prepare> | undefined
let claimed = false
async function prepareOpening(stream: ReadableStream<Uint8Array>) {
  const bytes = await new Response(stream).arrayBuffer()
  if (claimed || !seed || opening) return
  useScans(decode(new Uint8Array(bytes)))
  const finish = finishBank
  finishBank = undefined
  opening = finish ? finish() : prepare(seed)
}

let scratch: Float32Array | undefined
self.onmessage = ({
  data,
}: {
  data:
    | { id: number; settings: Settings; miniature: boolean; compact?: boolean }
    | { scans: Scans }
    | { beginOpening: true }
    | { landscape: ReadableStream<Uint8Array> }
    | { deer: SkinJob; key: string }
    | { drawing: Drawing }
    | { leave: true }
}) => {
  if ('leave' in data) return self.close()
  if ('beginOpening' in data) {
    if (!claimed && seed && !finishBank && !opening) {
      try {
        finishBank = beginPreparation(seed)
      } catch {
        // Speculation is optional. The requested scene can still build normally.
      }
    }
    return
  }
  if ('landscape' in data) {
    // A slow or failed prediction cannot block the requested landscape.
    void prepareOpening(data.landscape).catch(() => {})
    return
  }
  if ('scans' in data) {
    claimed = true
    return useScans(data.scans)
  }
  if ('deer' in data) {
    const skin = makeSkin(data.deer)
    self.postMessage(
      { key: data.key, skin },
      { transfer: [skin.vertices, skin.indices.buffer as ArrayBuffer, ...(skin.hairs ? [skin.hairs] : [])] },
    )
    return
  }
  if ('drawing' in data) {
    const steps = paintSheet(data.drawing)
    let step = steps.next()
    while (!step.done) step = steps.next()
    const sheet = step.value.transferToImageBitmap()
    self.postMessage(sheet, { transfer: [sheet] })
    return
  }
  // The page may supply decoded scans before the stream has finished, or
  // instead of a stream altogether. Only the first matching request may
  // finish that bank. Discard a mismatch before allocating the next one.
  const matches =
    seed &&
    (opening || finishBank) &&
    !data.compact &&
    !data.miniature &&
    fieldKey(seed) === fieldKey(data.settings)
  let cached = matches ? opening : undefined
  if (matches && finishBank) {
    try {
      cached = finishBank()
    } catch {
      // Use the complete requested settings if the partial build fails.
    }
  }
  opening = undefined
  finishBank = undefined
  const { vertices, solidCount, withoutHemp, hemp, architecture, buildings, terrain, field } =
    cached ?? prepare(data.settings, data.miniature, scratch, data.compact)
  // On iOS transfer the backing store itself. Retaining the worker's full
  // mesh plus an upload copy doubles the peak on the very first frame.
  scratch = data.compact ? undefined : new Float32Array(vertices.buffer)
  const packed = data.compact ? vertices : vertices.slice()
  // With palms somebody is about to ask.
  const built = data.settings.palms >= 1 ? { cells: terrain.buildings?.space } : undefined
  self.postMessage(
    {
      id: data.id,
      reusedOpening: !!cached,
      vertices: packed,
      solidCount,
      withoutHemp,
      hemp,
      architecture,
      heights: terrain.heights,
      face: terrain.face,
      footing: terrain.footing,
      solid: terrain.solid,
      channelSolid: terrain.channelSolid,
      channelRocks: terrain.channelRocks,
      buildings,
      built,
      plants: terrain.plants,
      branches: terrain.branches,
      vines: terrain.vines,
      field,
    },
    {
      transfer: [
        packed.buffer,
        architecture.bounds.buffer,
        terrain.heights.buffer,
        field.values.buffer,
        ...(terrain.vines ? [terrain.vines.data] : []),
        ...[
          terrain.face,
          terrain.footing,
          terrain.solid,
          terrain.channelSolid,
          terrain.channelRocks,
          built?.cells,
        ].flatMap(cells => (cells ? [cells.buffer] : [])),
      ],
    },
  )
}
