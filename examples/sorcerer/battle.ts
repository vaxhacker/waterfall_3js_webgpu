import { LitElement, css, html, nothing, svg } from 'lit'
import type { Book } from '@sorcerersimulator/sdk/project'
import { distance, target } from '@sorcerersimulator/sdk/rules'

const arrowSteps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

// Each seat keeps its own crest, even when the company changes ranks or equipment.
const crests = [
  ['#4fd9c8', 'M15 21 7 18 2 6 14 12 17 17 24 2 31 17 34 12 46 6 41 18 33 21Z'],
  ['#9cde76', 'M9 24Q4 13 16 4Q10 17 21 13L24 2 27 13Q38 17 32 4Q44 13 39 24Z'],
  ['#c59eff', 'M10 22 6 7 18 14 24 2 30 14 42 7 38 22Z'],
  ['#ff9479', 'M16 22Q0 20 5 3Q11 15 20 10L24 16 28 10Q37 15 43 3Q48 20 32 22Z'],
  ['#79baff', 'M12 22 5 12 16 15 9 5 20 10 24 3 28 10 39 5 32 15 43 12 36 22Z'],
  ['#f7c761', 'M12 22 4 14 15 15 17 8 24 2 31 8 33 15 44 14 36 22Z'],
] as const

function counter(seat: number, name: string, hp: number, used: boolean) {
  const [stone, crest] = crests[seat]!
  const letters = Array.from(name)
  return html`<span class="coin" aria-hidden="true" style=${'--stone:' + stone}>
    <svg viewBox="0 0 48 48">
      <path fill="#111221" stroke="#ce9656" stroke-width="1.6" d="M3 37Q5 29 17 28H31Q43 29 45 37L24 44Z"/>
      <path fill="currentColor" d="M5 36 9 31 16 30 21 38ZM43 36 39 31 32 30 27 38Z"/>
      <path fill="#b97a3d" stroke="#311914" stroke-width="2" d=${crest}/>
      <path fill="currentColor" stroke="#ffebac" stroke-width="1.4" d=${crest}/>
      <path fill="#101223" stroke="#301612" stroke-width="3" d="M12 19Q12 11 24 9Q36 11 36 19L33 32 24 38 15 32Z"/>
      <path fill="#ffe79b" d="M12 22Q11 13 24 9Q37 13 36 22L24 19ZM14 23 20 28 21 36 15 31ZM34 23 28 28 27 36 33 31Z"/>
      <path fill="#b27b45" d="M24 9Q36 12 36 22L24 19ZM28 28 34 23 33 31 27 36Z"/>
      <path fill="#fff8db" d="M13 19Q15 12 23 11L18 17Z"/>
      <path fill="#ffdb7e" d="M24 9 28 15 25 22 24 34 23 22 20 15Z"/>
      <path fill="currentColor" stroke="#12111e" d="M24 11 27 15 24 20 21 15Z"/>
      <path fill="currentColor" d="M14 21 22 23 22 26 18 25ZM34 21 26 23 26 26 30 25Z"/>
    </svg>
    ${!hp || used ? html`<i>${hp ? '✓' : '×'}</i>` : nothing}
  </span><span class="plate" aria-hidden="true"><b>${letters[0]}<span>${letters.slice(1, 3).join('')}</span></b>${hp}</span>`
}

const compass = html`<svg class="rose" viewBox="-100 -100 200 200" aria-hidden="true">
  <g stroke="#e3b671" fill="none">
    <circle r="85"/><circle r="80" stroke-width="4" stroke-dasharray="1 3.19"/>
    <circle r="74"/><circle r="53"/><circle r="35"/>
    ${Array.from(
      { length: 8 },
      (_, n) => svg`<g transform=${'rotate(' + n * 45 + ') scale(' + (n % 2 ? 0.7 : 1) + ')'}>
      <path d="M0 -97 14 -14 0 0 -14 -14Z" fill="#392014"/>
      <path d="M0 -97 14 -14 0 0Z" fill="#e3b671"/>
      <path d="M0 -97 4 -83 0 -79 -4 -83Z" fill="#f6d181"/>
    </g>`,
    )}
    <circle r="12" fill="#281a11"/><path d="M0 -8 6 0 0 8 -6 0Z" fill="#e3b671"/>
  </g>
</svg>`

export class BattleGrid extends LitElement {
  static override properties = { book: { attribute: false } }
  declare book: Book | undefined
  static override styles = css`
    :host{display:block;min-width:0;container-type:inline-size;color:#ffe4b0;font:13px Georgia,serif}
    .rim{
      padding:clamp(4px,1.7cqw,8px);border:1px solid #2a1309;border-radius:5px;
      background:var(--grain,none),linear-gradient(128deg,#693618,#f6d087 15%,#754521 35%,#d0a461 59%,#48250f 84%,#dda75f);
      box-shadow:inset 0 1px #ffecb9,inset 0 0 0 2px #663619,inset 0 0 0 3px #f1c57780,0 3px 6px #080300c7;
    }
    .board{
      position:relative;isolation:isolate;background:
        radial-gradient(ellipse at 50% 45%,#ffc86919,#130b0966),
        repeating-conic-gradient(#4d4237 0 25%,#302b29 0 50%) 0 0/28.57143% 33.33333%;
      box-shadow:0 0 0 2px #1d0f07,inset 0 0 12px #130900;
    }
    .rose{position:absolute;width:62%;top:50%;left:50%;transform:translate(-50%,-50%);opacity:.28;pointer-events:none}
    .field{position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
    button{
      display:grid;place-items:center;position:relative;box-sizing:border-box;min-width:0;width:100%;aspect-ratio:1;
      padding:0;border:1px solid #110c0ac9;border-radius:2px;touch-action:manipulation;cursor:pointer;
      background:var(--grain,none),linear-gradient(145deg,#ffe2aa0c,#130b070c);
      box-shadow:inset 1px 1px #ffde9b33,inset -1px -2px #110b084d;
    }
    button:disabled{opacity:1;cursor:default}
    button:enabled:hover,button:focus-visible{z-index:3;outline:2px solid #fff4cb;outline-offset:-2px;filter:brightness(1.2)}
    button:enabled:active{filter:brightness(.92);box-shadow:inset 0 2px 6px #0e0401}
    .step{background:radial-gradient(#52ceab59,#13352f 78%);border:1px solid #82d4b8}
    .step::before{content:'';width:48%;aspect-ratio:1;transform:rotate(45deg);background:#092e2855;border:1px solid #7af4ce69}
    .plus,.danger{display:inline-grid;place-items:center;font:bold 18px/1 Georgia,serif;color:#9ffde0}
    .field .plus,.field .danger{position:absolute;inset:0;font-size:clamp(20px,7.2cqw,32px);text-shadow:0 2px 1px #100603,0 0 6px #45d7bc}
    .danger{color:#ff9e7e}
    .field .danger{text-shadow:0 2px 1px #170604,0 0 7px #ff6336}
    [data-danger]{background:radial-gradient(#75262398,#501a1894);border-color:#ac5d42}
    [data-danger].step{background:radial-gradient(#ab503a,#53221b);border-color:#9cf5d3}
    :is(.step,.hero) .danger{font-size:clamp(14px,4.6cqw,20px);inset:-2px auto auto 0;z-index:2;background:#531611;border-radius:50%}
    .foe{background:radial-gradient(#ff764d,#570b0d);border-color:#ff9463;box-shadow:0 0 10px #ff6136;z-index:1}
    creature-portrait{position:absolute;inset:0;border:1px solid #ffbb7a;border-radius:50%;background:radial-gradient(#67392e,#130d15)}
    .hero[aria-pressed=true]{z-index:1;border-color:#fff2ad;box-shadow:inset 0 0 0 2px #7c450e,0 0 6px 1px #ffce64;background:#efb749}
    .coin{
      position:absolute;inset:3%;display:grid;border-radius:50%;color:var(--stone);box-shadow:0 2px 4px #080503;
      background:conic-gradient(from 60deg,#6b371b,#eba756,#fff4ae,#8e5321,#ffdd87,#ffefbf,#6b371b);
    }
    .coin::before{content:'';position:absolute;inset:6%;border-radius:50%;background:radial-gradient(at 42% 33%,var(--stone),#141722 65%);box-shadow:0 0 0 1px #3e1f11}
    .coin svg{position:absolute;inset:0;width:100%;filter:drop-shadow(0 1px 1px #060507)}
    .hero:disabled .coin{filter:grayscale(.92)}
    .coin i{position:absolute;right:-5%;top:-5%;background:#160f09;border:1px solid #ac8752;border-radius:50%;width:1em;color:#ffe4ab;font:bold 14px/1 system-ui}
    .plate{
      position:absolute;inset:auto 0 0;margin:auto;width:max-content;max-width:100%;box-sizing:border-box;display:flex;gap:2px;align-items:center;
      font:600 clamp(10px,2.95cqw,13px)/1.2 system-ui;font-variant-numeric:tabular-nums;
      color:#fff4da;background:#130d09;border-radius:3px;box-shadow:0 0 0 1px #c78b46;padding:0 2px;
    }
    .plate b{color:#ffda8d;font-family:Georgia,serif;overflow:hidden;white-space:nowrap}
    @container(max-width:355px){.plate b span{display:none}}
    footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-evenly;gap:1px 6px;margin-top:6px;line-height:1.45;font-size:clamp(12px,3.65cqw,15px)}
    footer span{display:inline-flex;align-items:center;gap:3px}
  `

  private pick(seat: number, square: number) {
    const type = seat >= 0 ? 'hero-pick' : 'battle-step'
    this.dispatchEvent(
      new CustomEvent(type, { detail: seat >= 0 ? seat : square, bubbles: true, composed: true }),
    )
  }

  private navigate(e: KeyboardEvent, square: number) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const delta = arrowSteps[e.key]
    if (!delta) return
    e.preventDefault()
    const field = (e.currentTarget as HTMLButtonElement).parentElement!
    for (let i = square + delta; i >= 0 && i < 42; i += delta) {
      if (distance(i, i - delta) !== 1) break
      const next = field.children[i] as HTMLButtonElement
      if (!next.disabled) {
        next.focus()
        break
      }
    }
  }

  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book
    const b = r.battle,
      foe = target(w, r)
    if (!b || !foe) return nothing
    const from = b.positions[r.active]!
    const ready = (seat: number) => !!r.party[seat]!.hp && !b.used[seat]
    const count = b.positions.filter((_, seat) => ready(seat)).length
    return html`<div class="rim"><div class="board">${compass}
      <div class="field" role="group" aria-label="Battlefield, seven columns and six rows">
      ${Array.from({ length: 42 }, (_, i) => {
        const seat = b.positions.indexOf(i)
        const hero = w.heroes[seat],
          hp = r.party[seat]?.hp
        const enemy = i === b.foe,
          reach = distance(i, b.foe)
        const step = !hero && !enemy && ready(r.active) && distance(from, i) === 1
        const kind = enemy ? 'foe' : hero ? 'hero' : step ? 'step' : ''
        const location = 'Column ' + ((i % 7) + 1) + ', row ' + (Math.floor(i / 7) + 1)
        const description = hero
          ? hero.name + ' · ' + hp + ' HP · ' + (!hp ? 'Down' : b.used[seat] ? 'Acted' : 'Ready')
          : enemy
            ? foe.enemy.name
            : step
              ? 'Step here · Range ' + reach
              : 'Out of reach'
        const label = description + ' · ' + location + (reach === 1 ? ' · Within foe reach' : '')
        return html`<button type="button" class=${kind} title=${label} aria-label=${label}
          ?disabled=${hero ? !ready(seat) : !step} ?data-danger=${reach === 1}
          aria-pressed=${seat === r.active} @click=${() => this.pick(seat, i)}
          @keydown=${(e: KeyboardEvent) => this.navigate(e, i)}>
          ${
            enemy
              ? html`<creature-portrait .creature=${foe.enemy}></creature-portrait>`
              : hero
                ? counter(seat, hero.name, hp!, b.used[seat]!)
                : step
                  ? html`<span class="plus" aria-hidden="true">+</span>`
                  : nothing
          }
          ${reach === 1 ? html`<span class="danger" aria-hidden="true">×</span>` : nothing}
        </button>`
      })}
      </div></div></div>
      <footer><span><b class="plus">+</b> Step</span><span><b class="danger">×</b> Foe reach</span>
        <span role="status">${count} ready · ${ready(r.active) ? 'Range ' + distance(from, b.foe) : 'Pick a hero'}</span>
      </footer>`
  }
}
