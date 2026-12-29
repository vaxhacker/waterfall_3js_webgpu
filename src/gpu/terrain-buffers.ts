import type { Settings } from '@waterfallsim/studio/scene/settings'
import { landscapes } from '@waterfallsim/studio/graphics/cache'
import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'

// The same mesh is drawn as stone and searched for places where moss hangs.
const usage = () => GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.STORAGE

interface Upload {
  vertices: Float32Array
  cursor: number
}

interface Edit extends Upload {
  area: string
  land: LandscapeData
  buffer: GPUBuffer
}

// A smaller landscape can reuse the front of a buffer. Never address the
// unused tail, and give the memory back if more than half would go unused.
function fits(buffer: GPUBuffer, size: number) {
  return size <= buffer.size && buffer.size <= 2 * size
}

/** A transition can stage its first mesh over the hold. A live edit instead
 * uploads beside the visible mesh. Only the latter needs a second buffer. */
export class TerrainBuffers {
  private current: GPUBuffer
  private opening?: Upload
  private incoming?: Edit
  private spare?: GPUBuffer
  private idle = 0

  constructor(
    private readonly device: GPUDevice,
    private readonly assets: RenderAssets,
    vertices: Float32Array,
    staged: boolean,
  ) {
    if (staged) {
      this.current = device.createBuffer({ size: vertices.byteLength, usage: usage() })
      this.opening = { vertices, cursor: 0 }
    } else {
      this.current = assets.upload(vertices, usage())
    }
  }

  get stone() {
    return this.current
  }

  get uploading() {
    return !!this.opening
  }

  private write(buffer: GPUBuffer, upload: Upload, limit: number) {
    const { vertices, cursor } = upload
    const count = Math.min(vertices.length - cursor, limit)
    this.device.queue.writeBuffer(buffer, cursor * vertices.BYTES_PER_ELEMENT, vertices, cursor, count)
    upload.cursor += count
  }

  /** With one frame left, flush the whole staged mesh before its first draw. */
  stage(frames: number) {
    if (!this.opening) return
    const { vertices, cursor } = this.opening
    const limit = Math.max(256 * 1024, Math.ceil((vertices.length - cursor) / frames))
    this.write(this.current, this.opening, limit)
    if (this.opening.cursor === vertices.length) delete this.opening
  }

  bring(s: Settings, area: string) {
    this.idle = 0
    if (this.incoming?.area !== area) {
      const land = landscapes.read(s)
      const { vertices } = land
      const size = vertices.byteLength
      const previous = this.incoming?.buffer ?? this.spare
      const buffer =
        previous && fits(previous, size) ? previous : this.device.createBuffer({ size, usage: usage() })
      if (previous !== buffer) previous?.destroy()
      this.incoming = { area, land, vertices, buffer, cursor: 0 }
      delete this.spare
    }
    const edit = this.incoming
    if (edit.cursor === edit.vertices.length) return true
    // Up to four chunks, each at least 4 MiB except for the last.
    this.write(edit.buffer, edit, Math.max(1024 * 1024, Math.ceil(edit.vertices.length / 4)))
    return false
  }

  ready(area: string) {
    const edit = this.incoming
    if (edit?.area === area && edit.cursor === edit.vertices.length) return edit
  }

  /** Publish the replacement only after its upload succeeds. Queue writes
   * to the current buffer follow all previously submitted draws. */
  replace(vertices: Float32Array, edit: Edit | undefined) {
    if (edit) {
      this.spare = this.current
      this.current = edit.buffer
      delete this.incoming
    } else if (fits(this.current, vertices.byteLength)) {
      this.device.queue.writeBuffer(this.current, 0, vertices)
    } else {
      const next = this.assets.upload(vertices, usage())
      this.current.destroy()
      this.current = next
    }
    delete this.opening
  }

  retireIdle() {
    if ((this.incoming || this.spare) && ++this.idle > 120) this.releaseSpare()
  }

  private releaseSpare() {
    this.incoming?.buffer.destroy()
    this.spare?.destroy()
    delete this.incoming
    delete this.spare
  }

  destroy() {
    this.current.destroy()
    this.releaseSpare()
    delete this.opening
  }
}
