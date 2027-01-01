import { html } from 'lit'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import { filters, looks, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Format } from '@waterfallsim/studio/scene/philter'
import displayFrames from './samples/formats.webp'
import textureFrames from './samples/textures.webp'
import '@waterfallsim/studio/ui/face-picker'

export const formatAdvice: Record<Format, string> = {
  None: 'Choose a format for the finished picture. Power starts CRT.',
  JPEG: 'Blocks share color. Fine edges show rings in brightness.',
  GIF: 'Ordered dithering with eight red and green levels and four blue levels.',
  Interlaced: 'Alternate odd and even scan lines at 59.94 fields per second.',
  'BBS ANSI': 'Each cell draws one of ten 5×7 glyphs in two colors from a 16-color palette.',
  CRT: 'Staggered RGB phosphors and scan lines. Pixel block sets stripe width.',
  'Game Boy': 'Four shades of green with ordered dithering on the pixel grid.',
  VHS: 'Tape jitter, head switching noise and color bleed. Bash seed sets the jitter.',
  DOS: 'Sixteen EGA colors. Set Pixel block to 4 for a 320×200 raster.',
  VGA: '216 colors and 40 grays. Set Pixel block to 4 for a 320×200 raster.',
  Halftone: 'Ink dots on a rotated grid darken warm paper.',
}

/** One picture of a sheet that has its pictures below each other. */
export const sheetFrame = (url: string, row: number, rows: number) =>
  `background-image:url("${url}");background-position:50% ${100 * row / (rows - 1)}%;background-size:100% ${100 * rows}%`

// Each row is the same paused view of Hidden Sanctuary. The native
// renderer produces these examples with tests/gallery-native.mjs.
export function examples<T extends string>(modes: readonly T[], url: string) {
  const picture = (mode: T) => html`<i class="still" aria-hidden="true" data-mode=${mode}
      style=${sheetFrame(url, modes.indexOf(mode), modes.length)}></i>`
  let options: FaceChoice<T>[] | undefined
  const choices = () => modes.map(id => {
    const frame = picture(id)
    return { id, label: id, thumbnail: frame, diagram: frame }
  })
  const preview = (mode: T) => html`<figure class="mode-example">
    ${picture(mode)}
    <figcaption>${mode}<small>Hidden Sanctuary</small></figcaption>
  </figure>`
  return {
    get options() {
      options ??= choices()
      return options
    },
    preview,
    picture,
  }
}

export const displays = examples<Format>(filters, displayFrames)
export const surfaces = examples<Settings['look']>(looks, textureFrames)
