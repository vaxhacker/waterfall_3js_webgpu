import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { appIcon } from './app-activity'
import { appDirectory, families, familyOf, type AppId } from './app-directory'
import type { AppPreset } from './app-presets'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/app-folders.css'

export interface Folder {
  name: string
  ids: AppId[]
}
export interface Peek {
  id: AppId
  folder?: Folder
  preset?: AppPreset
}

// Split long folders while keeping new apps visible without another registration.
const sections: Partial<Record<AppId, string>> = {
  designer: 'Falls & rivers', waterway: 'Falls & rivers', headworks: 'Falls & rivers', flood: 'Falls & rivers',
  river: 'Falls & rivers', whitewater: 'Falls & rivers', stacks: 'Falls & rivers',
  foam: 'Pool & currents', ripplez: 'Pool & currents', fathomz: 'Pool & currents', hydro: 'Pool & currents',
  chroma: 'Pool & currents', resort: 'Pool & currents',
  spheres: 'Drops & ice', icicle: 'Drops & ice', tension: 'Drops & ice', droplets: 'Drops & ice',
  liquid: 'Other liquids', gallium: 'Other liquids', caldera: 'Other liquids', walker: 'Other liquids',
  mudd: 'Other liquids', toxic: 'Other liquids',
  boulder: 'Rock & structures', cliffz: 'Rock & structures', openwide: 'Rock & structures',
  altar: 'Rock & structures', wrlds: 'Rock & structures', hall: 'Rock & structures',
  growroom: 'Plants & trees', opium: 'Plants & trees', frondz: 'Plants & trees', shroomz: 'Plants & trees',
  oldgrowth: 'Plants & trees', pelt: 'Plants & trees', tinsel: 'Plants & trees',
  hush: 'Wildlife & fire', campfire: 'Wildlife & fire',
  dryft: 'Sky & light', beamz: 'Sky & light', orrery: 'Sky & light', suno: 'Sky & light',
  moonbeamz: 'Sky & light', forecast: 'Sky & light', skybox: 'Sky & light',
}

function split(group: Folder): Folder[] {
  if (group.name !== 'Water' && group.name !== 'Scene') return [group]
  const buckets = new Map<string, AppId[]>()
  for (const id of group.ids) {
    const section = sections[id] ?? 'More ' + group.name.toLowerCase()
    const ids = buckets.get(section) ?? []
    ids.push(id)
    buckets.set(section, ids)
  }
  return [...buckets].map(([name, ids]) => ({ name, ids }))
}

/** Use the directory's existing taxonomy and order, including newly registered apps. */
export class AppFolders extends LitElement {
  static override properties = {
    groups: { attribute: false }, selected: { attribute: false }, banks: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare groups: Folder[]
  declare selected?: string
  declare banks?: ReadonlyMap<AppId, readonly AppPreset[]>
  private readonly expanded = new Set<string>()

  private peek(event: PointerEvent | FocusEvent, peek: Peek) {
    if (event instanceof PointerEvent && event.pointerType === 'touch') return
    emit(this, 'peek-app', peek)
  }

  private async toggle(event: MouseEvent, key: string, folder?: Folder) {
    const target = event.currentTarget as HTMLButtonElement
    const open = !this.expanded.has(key)
    if (open) this.expanded.add(key)
    else this.expanded.delete(key)
    if (folder) emit(this, 'pick-folder', open ? folder : undefined)
    this.requestUpdate()
    await this.updateComplete
    if (!open) return
    // Reveal children below a low branch while keeping its title in sight.
    const branch = target.closest('li')
    if (!branch) return
    const box = this.getBoundingClientRect()
    const item = branch.getBoundingClientRect()
    this.scrollTop += Math.max(0, Math.min(item.bottom - box.bottom + 4, item.top - box.top - 4))
  }

  private navigate(event: KeyboardEvent) {
    const target = event.target as HTMLButtonElement
    const buttons = [...this.renderRoot.querySelectorAll('button')]
    const at = buttons.indexOf(target)
    const row = target.closest('li')
    const toggle = row?.querySelector<HTMLButtonElement>(':scope > button[aria-expanded]')
    if (at < 0) return
    switch (event.key) {
      case 'Home': buttons[0]?.focus(); break
      case 'End': buttons.at(-1)?.focus(); break
      case 'ArrowUp': buttons[at - 1]?.focus(); break
      case 'ArrowDown': buttons[at + 1]?.focus(); break
      case 'ArrowRight':
        if (toggle?.ariaExpanded === 'false') toggle.click()
        else row?.querySelector<HTMLButtonElement>('ul button')?.focus()
        break
      case 'ArrowLeft':
        if (toggle?.ariaExpanded === 'true') toggle.click()
        else row?.parentElement?.closest('li')?.querySelector('button')?.focus()
        break
      default: return
    }
    event.preventDefault()
  }

  private app(id: AppId) {
    const title = appDirectory[id].title
    const items = this.banks?.get(id)
    const open = this.expanded.has(id)
    return html`<li>
      <button class="app" @pointerenter=${(e: PointerEvent) => this.peek(e, { id })} data-leaf=${id} title=${title} @focus=${(e: FocusEvent) => this.peek(e, { id })}
        @click=${() => emit(this, 'open-app', id)}>${appIcon(id, 16)}<span>${title}</span></button>
      ${items?.length ? html`<button class="bank" @pointerenter=${(e: PointerEvent) => this.peek(e, { id })} data-bank=${id} aria-expanded=${open}
        aria-label=${title + ' presets'} title=${title + ' presets'} @focus=${(e: FocusEvent) => this.peek(e, { id })}
        @click=${(e: MouseEvent) => this.toggle(e, id)}>${items.length}${icon('right', 14)}</button>
        ${open ? html`<ul><li><button class="manage" @click=${() => emit(this, 'manage-presets', id)}>
          ${icon('layers', 14)} Manage presets</button></li>${items.map(preset => html`<li>
          <button ?data-saved=${!!preset.saved} data-preset=${preset.name} title=${'Apply ' + preset.name + ' and open ' + title}
            @pointerenter=${(e: PointerEvent) => this.peek(e, { id, preset })}
            @focus=${(e: FocusEvent) => this.peek(e, { id, preset })}
            @click=${() => emit(this, 'apply-preset', preset)}><span>${preset.name}</span></button>
        </li>`)}</ul>` : nothing}` : nothing}
    </li>`
  }

  private folder(folder: Folder, children?: Folder[]): TemplateResult | typeof nothing {
    const { name, ids } = folder
    const id = ids[0]
    if (!id) return nothing
    const open = this.expanded.has(name)
    return html`<li style=${`--family:${families[familyOf(id)]}`}>
      <button class="folder" data-folder=${name} aria-expanded=${open} aria-pressed=${this.selected === name}
        @pointerenter=${(e: PointerEvent) => this.peek(e, { id, folder })}
        @focus=${(e: FocusEvent) => this.peek(e, { id, folder })}
        @click=${(e: MouseEvent) => this.toggle(e, name, folder)}>
        ${icon('right', 14)}${children ? appIcon(id, 17) : icon('folder', 17)}<span>${name}</span><small>${ids.length}</small>
      </button>
      ${open ? html`<ul>${children ? children.map(child => this.folder(child)) : ids.map(app => this.app(app))}</ul>` : nothing}
    </li>`
  }

  protected override render() {
    return html`<nav data-no-tips aria-label="App folders" @keydown=${this.navigate}>
      <button class="all" aria-pressed=${!this.selected} @click=${() => emit(this, 'all-apps', undefined)}>
        ${icon('gallery', 16)} All apps</button>
      <ul>${Object.keys(families).map(name => {
        const groups = this.groups.filter(group => group.ids[0] && familyOf(group.ids[0]) === name)
        const ids = groups.flatMap(group => group.ids)
        return this.folder({ name, ids }, groups.flatMap(split))
      })}</ul>
    </nav>`
  }
}
customElements.define('app-folders', AppFolders)
