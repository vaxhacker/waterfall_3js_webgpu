import { css, html, nothing, type LitElement, type TemplateResult } from 'lit'
import type { Desktop } from '@waterfallsim/studio/ui/desktop'
import type { DesktopWindow } from '@waterfallsim/studio/ui/desktop-window'
import { icon } from '@waterfallsim/studio/ui/icons'

export const windowStyles = css`
  .history .window-toggle{position:relative;width:38px;padding:0}
  .window-toggle b{position:absolute;right:0;top:0;min-width:15px;padding:0 3px;
    border-radius:8px;background:#86f8de;color:#092331;font:700 10px/15px system-ui}
  .window-toggle:has(+ :popover-open){background:#86f8de18}
  #window-switcher {
    --panel:min(322px,100vw - 16px);
    position:fixed;margin:0;width:var(--panel);inset:auto;
    left:clamp(8px,var(--anchor) - var(--panel),100vw - var(--panel) - 8px);
    top:var(--below);max-height:calc(100dvh - var(--below) - 8px);
    padding:8px;overscroll-behavior:contain;scrollbar-width:thin;
    border:1px solid #98c3eb50;border-radius:13px;background:linear-gradient(155deg,#152a40,#091526);
    color:#eaf5ff;box-shadow:0 16px 48px #0009,inset 0 1px #ffffff0c;white-space:normal
  }
  #window-switcher:popover-open{display:flex;flex-direction:column;gap:5px}
  #window-switcher header,.window-item,.window-layout{display:flex;align-items:center;gap:4px}
  #window-switcher header{padding-left:9px;justify-content:space-between}
  #window-switcher h2{font:650 15px system-ui;letter-spacing:0}
  #window-switcher small{font-size:12px;color:#ffd995}
  #window-switcher p{margin:4px 9px 8px;color:#bdd3e6;font-size:13px}
  #window-switcher button{width:auto;padding:0 9px;min-height:38px;gap:8px}
  #window-switcher button:focus-visible,.window-toggle:focus-visible{box-shadow:inset 0 0 0 2px #86f8de}
  #window-switcher .window-list{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;
    scrollbar-color:#567591 transparent;min-height:44px;max-height:55dvh}
  #window-switcher .window-item{border-radius:8px;margin:1px 0}
  #window-switcher .window-item:has([aria-current=true]){background:#63ffe614;color:#9cf7e6}
  #window-switcher .window-show{flex:1;justify-content:flex-start;text-align:left}
  #window-switcher .window-show svg:last-child:not(:first-child){margin-left:auto;color:inherit}
  #window-switcher .window-close:hover{background:#ff977029;color:#ffc0a7}
  #window-switcher .window-close:hover svg{color:inherit}
  .window-layout{border-top:1px solid #9dbdd72e;padding-top:8px}
  #window-switcher .window-layout button{flex:1;padding:0 4px;background:#c2dcff0f;gap:5px}
  #window-switcher .window-layout button:enabled:hover{background:#98d8ff24}
  @media(max-width:575px){.history .window-toggle{width:32px}}
  @media(pointer:coarse){#window-switcher button{min-height:44px;padding-inline:12px}}
`

type Layout = 'tile' | 'cascade' | 'reset'

function room(host: LitElement) {
  const height = Math.max(80, host.clientHeight - 16)
  const columns = Math.max(1, Math.floor((host.clientWidth - 8) / 328))
  return { height, columns, capacity: columns * Math.max(1, Math.floor((height + 8) / 204)) }
}

// Change only the mounted frames. The grip's size-window-end event belongs to
// the user's manual resizes, so an arrangement never overwrites saved sizes.
function arrange(host: LitElement, view: ParentNode, layout: Layout) {
  const panels = Array.from(view.querySelectorAll<DesktopWindow>('desktop-window.desktop-app'))
  const { columns, capacity, height } = room(host)
  if (!panels.length || (layout === 'tile' && panels.length > capacity)) return
  const tile = layout === 'tile'
  const cols = Math.min(columns, panels.length)
  const rows = Math.ceil(panels.length / cols)
  const stride = (host.clientWidth - 8) / cols
  const step = (height + 8) / rows
  if (!tile) panels.sort((a, b) => Number(a.hasAttribute('front')) - Number(b.hasAttribute('front')))
  panels.forEach((panel, i) => {
    panel.dispatchEvent(new CustomEvent('size-window', { detail: null }))
    panel.style.removeProperty('--arranged-height')
    if (tile) panel.folded = false
    if (layout === 'reset') {
      panel.removeAttribute('floating')
      panel.style.removeProperty('left')
      panel.style.removeProperty('top')
      return
    }
    const offset = (i % 7) * Math.min(30, Math.floor(Math.max(0, height - 200) / 6))
    const y = tile ? Math.floor(i / cols) * step : offset
    const limit = tile ? step - 8 : height - offset
    if (tile)
      panel.style.setProperty('--window-width', `min(var(--desktop-width), ${Math.floor(stride - 8)}px)`)
    panel.style.setProperty('--arranged-height', Math.floor(limit) + 'px')
    // Leave the center of the map exposed between a pair of inspectors.
    const align = cols === 1 ? 0.5 : (i % cols) / (cols - 1)
    const x = tile ? 8 + (i % cols) * stride + (stride - 8 - panel.offsetWidth) * align : 12 + offset
    panel.restorePosition(
      x / Math.max(1, host.clientWidth - panel.offsetWidth),
      (8 + y) / Math.max(1, host.clientHeight - panel.offsetHeight),
    )
  })
}

export function windowSwitcher(
  host: LitElement,
  view: ParentNode,
  desktop: Desktop,
  open: (id: string) => void,
  masked: boolean,
): TemplateResult {
  const apps = desktop.apps.filter(app => desktop.isOpen(app.id))
  const count = apps.length
  const trigger = () => view.querySelector<HTMLButtonElement>('.window-toggle')!
  const popup = () => view.querySelector<HTMLElement>('#window-switcher')!
  const place = (e: ToggleEvent) => {
    if (e.newState !== 'open') return
    const rect = trigger().getBoundingClientRect()
    popup().style.setProperty('--anchor', rect.right + 'px')
    popup().style.setProperty('--below', rect.bottom + 12 + 'px')
    host.requestUpdate()
  }
  const show = (id: string) => {
    popup().hidePopover()
    open(id)
  }
  const close = async (id: string, index: number) => {
    desktop.close(id)
    await host.updateComplete
    const items = popup().querySelectorAll<HTMLButtonElement>('.window-show')
    if (items.length) items[Math.min(items.length - 1, index)]!.focus()
    else {
      popup().hidePopover()
      trigger().focus()
    }
  }
  const layout = async (kind: Layout) => {
    const active = desktop.active ?? apps[0]?.id
    if (!active) return
    popup().hidePopover()
    if (masked) open(active)
    await host.updateComplete
    arrange(host, view, kind)
  }
  const capacity = room(host).capacity
  return html`<button class="window-toggle" aria-label="Windows" aria-description=${count + ' open'}
      title="Switch or arrange windows" popovertarget="window-switcher" aria-haspopup="dialog">
      ${icon('layers', 18)}${count ? html`<b aria-hidden="true">${count}</b>` : nothing}
    </button>
    <div id="window-switcher" popover="auto" role="dialog" aria-label="Open windows" @beforetoggle=${place}>
      <header><h2>Open windows <small>${count}${masked && count ? ' hidden' : ''}</small></h2>
        <button aria-label="Dismiss window list" popovertarget="window-switcher" popovertargetaction="hide"
          ?autofocus=${!count}>${icon('close', 16)}</button></header>
      ${
        !count
          ? html`<p>Windows appear here as you open apps.</p>`
          : html`
        <div class="window-list">${apps.map(
          ({ id, title, icon: glyph }, index) => html`
          <div class="window-item">
            <button class="window-show" aria-label=${'Show ' + title} aria-current=${!masked && desktop.active === id}
              ?autofocus=${desktop.active === id} @click=${() => show(id)}>
              ${icon(glyph, 17)}${title}${!masked && desktop.active === id ? icon('check', 16) : nothing}
            </button>
            <button class="window-close" aria-label=${'Close ' + title + ' window'} title=${'Close ' + title}
              @click=${() => close(id, index)}>${icon('close', 16)}</button>
          </div>`,
        )}
        </div>
        <div class="window-layout">
          <button ?disabled=${count < 2 || count > capacity} title="Fit windows side by side or in rows"
            @click=${() => layout('tile')}>${icon('gallery', 15)}Tile</button>
          <button ?disabled=${count < 2} title="Stagger open windows"
            @click=${() => layout('cascade')}>${icon('copy', 15)}Cascade</button>
          <button title="Restore default sizes and positions"
            @click=${() => layout('reset')}>${icon('reset', 15)}Reset</button>
        </div>
        ${count > capacity ? html`<p>${capacity === 1 ? 'More space is needed to tile windows.' : 'Tile fits up to ' + capacity + ' windows at this screen size.'}</p>` : nothing}
      `
      }
    </div>`
}
