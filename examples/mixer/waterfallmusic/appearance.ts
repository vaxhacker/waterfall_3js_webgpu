import { html, nothing, type TemplateResult } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'
import type { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { appearanceKeys } from '@waterfallsim/studio/scene/appearance'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { defaults, palette, type Settings } from '@waterfallsim/studio/scene/settings'
import { appDirectory } from '@waterfallsim/studio/ui/app-directory'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/interface-studio'
import '@waterfallsim/studio/ui/tip'
import { updateWindowStyle } from '@waterfallsim/studio/ui/window-theme'

export type DesktopPictures = Record<string, string | { src: string; preview: string }>
const storageKey = 'waterfallmusic.desktop.v1'
const allowed = new Set<string>(appearanceKeys)
const visualizer = 'SPECTRASCOPE'
const initial = 'Waterfall'

/** Preferences belong to the desk. A Song Files swap can replace every
 * instrument setting without replacing this desk's colors or wallpaper. */
export function installAppearance(shell: DuetDesktop, pictures: DesktopPictures, page: boolean) {
  const stills = new Map(
    Object.entries(pictures).map(
      ([name, image]) => [name, typeof image === 'string' ? { src: image, preview: image } : image] as const,
    ),
  )
  const choices = [...new Set([initial, ...stills.keys(), visualizer])]
  let current = initial
  let previousStill = initial
  let settings = defaults
  let resolution = ''
  let failed = false
  let temporary = false

  if (page) {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
      if (saved) {
        if (choices.includes(saved.picture)) current = saved.picture
        if (choices.includes(saved.still) && saved.still !== visualizer) previousStill = saved.still
        settings = Object.assign(draftFrame(defaults), readAppPatch(saved.appearance, allowed))
      }
    } catch {
      // Stale, damaged or unavailable storage must never block startup.
    }
  }
  updateWindowStyle(shell.style, settings)
  const values = () => Object.fromEntries(appearanceKeys.map(key => [key, settings[key]]))
  const commit = () => {
    if (page) {
      const appearance = values()
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ appearance, picture: current, still: previousStill }),
        )
        temporary = false
      } catch {
        temporary = true
      }
    }
    shell.requestUpdate()
  }
  const notice = () =>
    temporary ? html`<p role="status">Preferences are available for this session only.</p>` : nothing
  const tune = (event: CustomEvent<Partial<Settings>>) => {
    event.stopPropagation()
    const patch = readAppPatch(event.detail, allowed)
    settings = Object.assign(draftFrame(defaults), values(), patch.theme ? palette(patch.theme) : {}, patch)
    updateWindowStyle(shell.style, settings)
    commit()
  }
  const wallpaper = {
    get current() {
      return current
    },
    get choices() {
      return [...choices]
    },
    show(name: string) {
      if (!choices.includes(name)) throw RangeError('Unknown desktop picture')
      if (name === visualizer && current !== visualizer) previousStill = current
      if (name !== current) resolution = ''
      current = name
      failed = false
      commit()
    },
  }
  const move = (step: number) =>
    wallpaper.show(choices[(choices.indexOf(current) + step + choices.length) % choices.length]!)
  const background = (scope: () => TemplateResult) => {
    const name = current
    const image = stills.get(name)
    if (name === visualizer) return scope()
    if (!image || failed) return html``
    return html`<img class="backdrop" alt="" src=${image.src}
      @load=${(event: Event) => {
        const img = event.currentTarget as HTMLImageElement
        resolution = img.naturalWidth + ' × ' + img.naturalHeight
        shell.requestUpdate()
      }}
      @error=${() => {
        if (name !== current) return
        failed = true
        shell.requestUpdate()
      }}>`
  }

  const preview = () => {
    const image = stills.get(current)
    return image && !failed && current !== visualizer
      ? 'url(' + JSON.stringify(image.preview) + ') center/cover'
      : 'linear-gradient(150deg,#468987,#104059)'
  }

  shell.desktop.install(
    {
      id: 'interface',
      title: appDirectory.interface.title,
      icon: 'sliders',
      width: 930,
      view: () => html`<interface-studio .settings=${settings} .localDials=${true}
      style=${styleMap({ '--wallpaper': preview() })}
      @check-sidechain-bank=${(e: Event) => e.preventDefault()} @tune=${tune}></interface-studio>${notice()}`,
    },
    {
      id: 'wallpaper',
      title: 'Desktop pictures',
      description: 'WaterfallSim wallpaper, backgrounds and SPECTRASCOPE',
      icon: 'scene',
      width: 854,
      view: () => html`<div class="pictures">
      <div class="picture-bar">
        <button aria-label="Previous picture" @click=${() => move(-1)}>${icon('left', 17)}</button>
        <strong aria-live="polite">${current}
          <small>${current === visualizer ? 'Live visualizer' : resolution}</small>
        </strong>
        <button aria-label="Next picture" @click=${() => move(1)}>${icon('right', 17)}</button>
      </div>
      ${notice()}
      ${failed ? html`<p role="alert">Picture unavailable. <button @click=${() => wallpaper.show(current)}>Try again</button></p>` : nothing}
      <div class="wallpapers">${choices.map(name => {
        const image = stills.get(name)
        const selected = current === name
        return html`<button type="button" aria-label=${name} aria-pressed=${selected}
          @click=${() => wallpaper.show(name)}>
          ${
            name === visualizer
              ? html`<span class="scope-art">${icon('meter', 36)}</span>`
              : image
                ? html`<img alt="" src=${image.preview} decoding="async">`
                : html`<span class="plain-art">${icon('scene', 32)}</span>`
          }
          <span class="picture-name">${name}</span>
          ${selected ? html`<span class="chosen">${icon('check', 16)}</span>` : nothing}
        </button>`
      })}</div>
    </div>`,
    },
  )
  return {
    wallpaper,
    background,
    /** A small copy of the picture on the desk, for glass that shows it. The visualizer has none. */
    picture: () => (failed || current === visualizer ? undefined : stills.get(current)?.preview),
    tips: () => html`<control-tip scoped .settings=${settings}></control-tip>`,
    menuSettings: (song: Settings) =>
      song.theme === settings.theme ? song : Object.assign(draftFrame(song), { theme: settings.theme }),
    toggleScope: () => wallpaper.show(current === visualizer ? previousStill : visualizer),
  }
}
