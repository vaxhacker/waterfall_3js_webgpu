import { html, nothing, type TemplateResult } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'
import { aboutApp } from '@waterfallmusic/sdk/about'
import type { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { phosphorBackdrop } from '@waterfallmusic/sdk/phosphor'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { appearanceKeys } from '@waterfallsim/studio/scene/appearance'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { defaults, palette, type Settings } from '@waterfallsim/studio/scene/settings'
import { appDirectory } from '@waterfallsim/studio/ui/app-directory'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/interface-studio'
import '@waterfallsim/studio/ui/tip'
import { wuxWindows } from '@waterfallsim/studio/ui/wux-window'
import { updateWindowStyle } from '@waterfallsim/studio/ui/window-theme'

export type DesktopPictures = Record<string, string | { src: string; preview: string }>
const storageKey = 'waterfallmusic.desktop.v1'
const allowed = new Set<string>(appearanceKeys)
const spectra = 'SPECTRASCOPE'
const phosphor = 'Phosphor'
const live = (name: string) => name === spectra || name === phosphor
const initial = 'Waterfall'

/** Preferences belong to the desk. A Song Files swap can replace every
 * instrument setting without replacing this desk's colors or wallpaper. */
export function installAppearance(
  shell: DuetDesktop,
  pictures: DesktopPictures,
  page: boolean,
  audio?: FallsAudio,
) {
  const stills = new Map(
    Object.entries(pictures).map(
      ([name, image]) => [name, typeof image === 'string' ? { src: image, preview: image } : image] as const,
    ),
  )
  const choices = [...new Set([initial, ...stills.keys(), phosphor, spectra])]
  let current = initial
  // Keep the original "still" storage key. SPECTRASCOPE can now cover Phosphor too.
  let previousPicture = initial
  let settings = defaults
  let resolution = ''
  let failed = false
  let temporary = false
  const projection = phosphorBackdrop(
    audio,
    () => shell.requestUpdate(),
    () => {
      if (current !== phosphor) return
      failed = true
      shell.requestUpdate()
    },
  )

  if (page) {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
      if (saved) {
        if (choices.includes(saved.picture)) current = saved.picture
        if (choices.includes(saved.still) && saved.still !== spectra) previousPicture = saved.still
        projection.restore(saved.phosphor)
        settings = Object.assign(draftFrame(defaults), readAppPatch(saved.appearance, allowed))
      }
    } catch {
      // Stale, damaged or unavailable storage must never block startup.
    }
  }
  const windows = wuxWindows(shell)
  const applyAppearance = () => {
    updateWindowStyle(shell.style, settings)
    if (!page) return
    // Follow the existing theme picker. Other themes keep their own frames.
    const chrome = shell.style.getPropertyValue('--desk-chrome')
    windows(chrome === 'platinum' ? 'platinum' : settings.theme === defaults.theme ? 'steel' : undefined)
  }
  applyAppearance()
  const values = () => Object.fromEntries(appearanceKeys.map(key => [key, settings[key]]))
  const commit = () => {
    if (page) {
      const appearance = values()
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            appearance,
            picture: current,
            still: previousPicture,
            phosphor: projection.preferences,
          }),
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
    applyAppearance()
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
      if (name === spectra && current !== spectra) previousPicture = current
      if (name !== current) resolution = ''
      current = name
      failed = false
      commit()
    },
  }
  const move = (step: number) =>
    wallpaper.show(choices[(choices.indexOf(current) + step + choices.length) % choices.length]!)
  const choose = async (name: string) => {
    wallpaper.show(name)
    // On a phone the new controls can be a whole screen above the tile.
    if (name === phosphor) {
      await shell.updateComplete
      projection.focusLook()
    }
  }
  const background = (scope: () => TemplateResult) => {
    const name = current
    const image = stills.get(name)
    if (name === spectra) return scope()
    if (name === phosphor) return failed ? html`` : projection.view()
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
    return image && !failed && !live(current)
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
      description: 'WaterfallSim wallpaper, backgrounds, Phosphor and SPECTRASCOPE',
      icon: 'scene',
      width: 854,
      view: () => html`<div class="pictures">
      <div class="picture-bar">
        <button aria-label="Previous picture" @click=${() => move(-1)}>${icon('left', 17)}</button>
        <strong aria-live="polite">${current}
          <small>${live(current) ? 'Live visualizer' : resolution}</small>
        </strong>
        <button aria-label="Next picture" @click=${() => move(1)}>${icon('right', 17)}</button>
      </div>
      ${current === phosphor ? projection.controls(commit) : nothing}
      ${notice()}
      ${failed ? html`<p role="alert">Picture unavailable. <button @click=${() => wallpaper.show(current)}>Try again</button></p>` : nothing}
      <div class="wallpapers">${choices.map(name => {
        const image = stills.get(name)
        const selected = current === name
        return html`<button type="button" aria-label=${name} aria-pressed=${selected}
          @click=${() => choose(name)}>
          ${
            name === phosphor
              ? html`<span class="phosphor-art"></span>`
              : name === spectra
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
    aboutApp,
  )
  return {
    wallpaper,
    background,
    close() {
      windows()
      projection.close()
    },
    /** Glass uses a small still. Never capture a live canvas on toolbar updates. */
    picture: () => (failed || live(current) ? undefined : stills.get(current)?.preview),
    tips: () => html`<control-tip scoped .settings=${settings}></control-tip>`,
    menuSettings: (song: Settings) =>
      song.theme === settings.theme ? song : Object.assign(draftFrame(song), { theme: settings.theme }),
    toggleScope: () => wallpaper.show(current === spectra ? previousPicture : spectra),
  }
}
