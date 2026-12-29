import { html } from 'lit'
import { ref } from 'lit/directives/ref.js'
import type { AppPreviewRenderer } from '@waterfallsim/studio/ui/app-preview'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'

export interface ModelMenu<T extends string> {
  options: readonly FaceChoice<T>[]
  preview: AppPreviewRenderer<T>
}

type Plot = (c: CanvasRenderingContext2D, width: number, height: number, index: number) => void

/** Paint a small diagram and an inert, full-size example from the same
 * drawing. FacePicker owns selection. No audio, observers or animation. */
export function modelMenu<T extends string>(
  title: string, names: readonly T[], caption: (index: number) => string, draw: Plot,
): ModelMenu<T> {
  function plot(index: number, small: boolean) {
    const w = small ? 128 : 850, h = small ? 68 : 240
    return html`<canvas width=${w} height=${h} aria-hidden="true"
      style=${small ? 'width:54px;height:29px;flex:none;border-radius:3px' : 'display:block;border-radius:6px'}
      ${ref(node => {
        if (!(node instanceof HTMLCanvasElement)) return
        const c = node.getContext('2d')
        if (!c) return
        c.fillStyle = '#081520'
        c.fillRect(0, 0, w, h)
        draw(c, w, h, index)
      })}></canvas>`
  }
  return {
    options: names.map((id, i) => ({ id, label: id, diagram: plot(i, true) })),
    preview(id) {
      const index = names.indexOf(id)
      return html`<figure class="insert-example">
        <figcaption><small>${title}</small><strong>${id}</strong>${caption(index)}</figcaption>
        ${plot(index, false)}
      </figure>`
    },
  }
}
