import { html } from 'lit'
import type { Galaxy } from '@4xsimulator/sdk/model'
import { children, living, spouse, years } from '@4xsimulator/sdk/lineage'
import { face } from '@4xsimulator/sdk/court'
import { choose } from '@4xsimulator/sdk/leaders'

export function familyChart(g: Galaxy, id: number, select: (id: number) => void) {
  const a = g.archive!,
    person = a.people[id]!,
    partner = spouse(a, id)
  const parents = [...new Set([...person.parents, ...person.adopted])]
  const kids = children(a, id).sort((i, j) => a.people[i]!.born - a.people[j]!.born)
  const card = (k: number, role: string) => {
    const p = a.people[k]!
    return html`<button type="button" ?data-focus=${k === id} ?data-late=${!living(p)}
      title=${p.name + ' · ' + g.factions[p.realm]!.name} @click=${() => select(k)}>
      ${face(g, k, k === id ? 46 : 38)}
      <span><em>${role}</em>${p.name}
        <small>${living(p) ? 'Age ' + years(g, p) : 'Died at ' + years(g, p)}</small>
      </span>
    </button>`
  }

  // Both generations connect to the selected person. A current spouse may
  // have different parents and may not be the other parent of these children.
  const branch = (ids: number[], above: boolean) => {
    if (!ids.length) return null
    const focus = partner < 0 ? 50 : 25
    const line = ids.length === 2 ? 'M25 26V13H75V26' : 'M50 26V13'
    const joint = html`<svg width="100%" height="26" viewBox="0 0 100 26" preserveAspectRatio="none"
        aria-hidden="true" class=${above ? 'up' : 'down'}>
        <path d=${'M' + focus + ' 0V13H50' + line} stroke="currentColor" stroke-width="1.5"
          stroke-linejoin="round" vector-effect="non-scaling-stroke" fill="none"/>
      </svg>`
    const pairs = []
    for (let i = 0; i < ids.length; i += 2) {
      const pair = ids.slice(i, i + 2)
      pairs.push(html`<div class="bough">
        ${pair.map(k =>
          above
            ? card(k, person.adopted.includes(k) ? 'Adoptive parent' : 'Parent')
            : card(k, a.people[k]!.adopted.includes(id) ? 'Adopted child' : 'Child'),
        )}
      </div>`)
    }
    return html`${above ? null : joint}
      <div class="branches" ?data-many=${ids.length > 2} ?data-above=${above}>${pairs}</div>
      ${above ? joint : null}`
  }

  return html`<style>
    .genealogy .family-chart{min-width:0;color:#73c7c1;--stem:linear-gradient(currentColor,currentColor)}
    .family-chart>svg{display:block}
    .family-chart .up{transform:scaleY(-1)}
    .family-chart .bough{display:flex;justify-content:center;position:relative}
    .family-chart .bough>button{
      flex:0 0 45%;min-width:0;margin:0 2.5%;display:flex;align-items:center;justify-content:start;
      text-align:left;white-space:normal;padding:7px;gap:9px;line-height:1.3;box-shadow:none;
      background:#102439;color:#f1f8ff;border-color:#54818e
    }
    .family-chart .bough>button:is(:hover,:focus-visible){border-color:#92ffe8;background:#183d50}
    .family-chart .bough>button[data-focus]{background:#323043;color:#ffe4ad;border-color:#efc788}
    .family-chart [data-late] svg{filter:grayscale(1)}
    .family-chart span{min-width:0;max-width:100%;overflow-wrap:anywhere}
    .family-chart small{display:block}
    .family-chart em{display:block;color:#91e8da;font:550 11px/1.45 system-ui;letter-spacing:.04em}
    .family-chart [data-focus] em{color:#efc788}
    .family-chart .couple:has(button+button)::before{
      content:'';position:absolute;left:47.5%;width:5%;top:calc(50% - 2px);border-top:4px double #efc788
    }
    .family-chart [data-many] .bough{padding-block:3px;background:var(--stem) center/1px 100% no-repeat}
    .family-chart [data-many] .bough:has(button+button)::before{
      content:'';position:absolute;left:47.5%;width:5%;top:50%;border-top:1px solid
    }
    .family-chart [data-many][data-above] .bough:first-child{background-position:bottom;background-size:1px 50%}
    .family-chart [data-many]:not([data-above]) .bough:last-child{background-position:top;background-size:1px 50%}
    @container(max-width:400px){
      .family-chart .bough>button{flex-direction:column;text-align:center;gap:3px;padding:6px 3px}
    }
  </style>
  <div class="family-chart" role="group" aria-label="Family of ${person.name}">
    ${branch(parents, true)}
    <div class="bough couple">${card(id, 'Selected')}${partner < 0 ? null : card(partner, 'Spouse')}</div>
    ${branch(kids.slice(0, 10), false)}
    ${
      !parents.length && partner < 0 && !kids.length
        ? html`<small>No recorded parents, current spouse or children.</small>`
        : null
    }
  </div>
  ${
    kids.length > 10
      ? choose(
          'More children',
          ['Choose a child', ...kids.slice(10).map(k => a.people[k]!.name + ' · #' + k)],
          0,
          n => {
            if (n) select(kids[n + 9]!)
          },
        )
      : null
  }`
}
