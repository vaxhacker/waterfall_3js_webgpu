import { svg } from 'lit'
import { match, type Route } from '../sim/waterway'

// The section runs in the same order as the three controls below it.
// Draw the resolved choices, including old scenes that follow their basin.
const trees = (x: number, y: number, scale = 1) => svg`<g transform="translate(${x} ${y}) scale(${scale})">
  ${[0, 16, 35, 53, 70, 88].map((at, i) => svg`<use href="#fir" transform=${`translate(${at} ${i % 2 * 6}) scale(${[.87,.62,.96,.71,.84,.55][i]})`}
    fill=${['#296059','#1c4947','#50826a'][i % 3]!}/>`)}
</g>`
const rail = (x: number, y: number) => svg`<g transform="translate(${x} ${y})" stroke="#db9840" stroke-width="3">
  <path d="M0 0H104M0 7H104M0 0v20M26 0v20M52 0v20M78 0v20M104 0v20"/></g>`
function river(source: ReturnType<typeof match>['source']) {
  if (source === 'Hidden') return svg`<path fill="#30534e" d="M0 98L178 94 225 73 289 77 334 62 368 67 372 160H0Z"/>
    ${trees(193,85,.84)}<path d="M319 76H383" stroke="#78dcd5" stroke-width="12"/>`
  const forest = source === 'Forest river'
  return svg`
    ${forest ? svg`${trees(12,65,1.24)}${trees(176,62,.72)}${trees(273,64,.88)}` : ''}
    ${source === 'Underground river' ? svg`<path fill="#203e42" d="M0 0H320L340 67 304 39 266 43 218 23 162 41 126 21 66 43 0 22Z"/>` : ''}
    ${source === 'Liminal corridor' ? svg`<path fill="#416062" d="M0 0H320V24H0Z M0 21H10V64H0Z M111 21H120V64H111Z M227 21H236V64H227Z"/>
      <path stroke="#fffbd2" stroke-width="5" d="M24 25h66m47 0h70m46 0h46"/>` : ''}
    ${source === 'Industrial canal' ? svg`${rail(2,42)}${rail(110,42)}${rail(218,42)}` : ''}
    <path d="M0 61H357L391 83H0Z" fill="#208d96"/>
    <path d="M0 66H156L185 69H312M46 75H231L266 72H368" stroke="#b3f0db" stroke-width="2" fill="none"/>
    <path d="M0 82H362V99H0Z" fill=${forest ? '#507355' : '#9aaba0'}/>
    ${forest ? svg`<path fill="#92ad63" d="M0 79l83 4 43 -7 57 9 66 -7 57 5 48 -6v6H0Z"/>${trees(35,94,.65)}` :
      source === 'Aqueduct' ? svg`<path stroke="#bd9966" fill="none" stroke-width="12" d="M0 158V130a41 41 0 0 1 82 0v28-28a41 41 0 0 1 82 0v28-28a41 41 0 0 1 82 0v28-28a41 41 0 0 1 82 0v28"/>` :
      svg`<path stroke="#e5ead6" stroke-width="4" d="M0 84H356"/><path stroke="#536966" stroke-dasharray="1 20" stroke-width="11" d="M0 93H348"/>`}
  `
}
function portal(entry: ReturnType<typeof match>['entry']) {
  switch (entry) {
    case 'Rock ledge': return svg`<path fill="#807856" d="M314 84l19 -9 24 3 21 14 -16 10 -38 -4Z"/>`
    case 'Roman arch': return svg`<path fill="#42605a" d="M397 132l5 -43h26l16 41Z"/><path d="M316 89V55a50 46 0 0 1 100 0V90" stroke="#775a3e" stroke-width="17" fill="none"/>
      <path d="M316 89V55a50 46 0 0 1 100 0V90" stroke="#dcb577" stroke-dasharray="14 2" stroke-width="13" fill="none"/>
      <path d="M303 85h26M403 85h26M303 54h26M403 54h26" stroke="#efd3a1" stroke-width="6"/>`
    case 'Round tunnel': return svg`<circle cx="362" cy="48" r="41" fill="#284449" stroke="#758a86" stroke-width="11"/>
      <path fill="#32a5a4" d="M326 61h72l-13 23h-42Z"/>`
    case 'Drain pipes': return svg`${[327,365,403].map(x => svg`<circle cx=${x} cy="63" r="17" fill="#203739" stroke="#84938b" stroke-width="6"/>`)}`
    case 'Steel floodgate': return svg`<path d="M320 87V16H410V87" stroke="#304950" stroke-width="11" fill="none"/>
      <path d="M327 21h76V57H327Z" fill="#8a6249"/><path d="M332 27h66m-66 11h66m-66 11h66" stroke="#c09768" stroke-width="4"/>`
    case 'Concrete spillway': return svg`<path fill="#acb7b1" d="M310 76H384V92H401V108H416V124H431V142H310Z"/>`
    case 'Infinity edge': return svg`<path d="M300 80H388V144" stroke="#e8faff" stroke-width="7" fill="none"/>`
    case 'Open air': return ''
  }
}
function banks(to: Route['destination']) {
  switch (to) {
    case 'Gorge': return svg`${trees(540,126,.81)}${trees(630,111,1.2)}
      <path d="M456 132L520 111 568 119 612 96 655 102 688 70 720 65V142H456Z" fill="#35574d"/>
      <path d="M575 126l49 -21 26 12 40 -36 30 -2v63H562Z" fill="#173f40"/>`
    case 'Cavern': return svg`<path fill="#1e383b" d="M436 0H720V146L650 143 688 97 666 61 610 31 590 79 575 25 536 32 506 81 494 29Z"/>`
    case 'Liminal Spaces': return svg`<path fill="#537976" d="M451 0H720V139H451Z"/>
      ${[461,551,641].map(x=>svg`<path fill="#243f40" d=${`M${x} 135V75a35 36 0 0 1 70 0V135Z`}/>
        <path d=${`M${x} 19h69`} stroke="#fffdd4" stroke-width="5"/>`)}`
    case 'Flooded ruins': return svg`${[525,588,651].map((x,i)=>svg`<path fill="#977a52" d=${`M${x} 139V${i===1?82:46}h24V139Z`}/>
      <path stroke="#e5c386" stroke-width="9" d=${`M${x-6} ${i===1?82:46}h36`}/>`)}`
    case 'Lake': return svg`<path fill="#59aba9" d="M448 106H720V132H448Z"/><path d="M513 114H614M600 122H720" stroke="#eaffef" stroke-width="2"/>`
    case 'Riveria': return svg`<path d="M495 124H720" stroke="#f9dfb4" stroke-width="13"/>
      <path d="M604 122V60" stroke="#88634a" stroke-width="4"/><path fill="#e87747" d="M550 81Q600 27 660 81Z"/>
      <path fill="#fff4ca" d="M582 81Q604 27 628 81Z"/>`
    case 'Industrial basin': return svg`<path d="M464 126H720" stroke="#879492" stroke-width="14"/>${rail(498,98)}${rail(606,98)}`
  }
}

export function waterwayMap(r: Route) {
  const { source, entry, destination } = match(r)
  const direct = source === 'Hidden' && r.entry === 'Match'
  return svg`<svg class="section" viewBox="0 0 720 158" aria-hidden="true" preserveAspectRatio="none">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#8ab7ae"/><stop offset=".57" stop-color="#ffe6af"/></linearGradient>
      <linearGradient id="water" x2="0" y2="1"><stop stop-color="#eefadd"/><stop offset=".72" stop-color="#5bc9cb"/><stop offset="1" stop-color="#e6ffff"/></linearGradient>
      <path id="fir" d="M-2 0v-9h-13l9-12h-6l8-11h-5l9-20 9 20H4l8 11H6l9 12H2V0Z"/>
    </defs>
    <path fill="url(#sky)" d="M0 0H720V158H0Z"/>
    <circle cx="495" cy="43" r="26" fill="#fff9d7"/>
    <path fill="#87a898" d="M0 22L59 39 135 19 215 57 285 32 450 86 523 50 547 55 621 13 720 42V158H0Z"/>
    <path fill="#557d72" d="M0 42L65 26 163 59 234 43 443 104 553 73 589 77 690 36 720 44V158H0Z"/>
    <path fill="#234846" d="M0 82H364L389 87 385 114 411 128 412 158H0Z"/>
    <path fill="#17383b" d="M0 116L126 103 189 117 270 103 365 110 397 158H0Z"/>
    ${banks(destination)}${river(source)}${direct ? '' : portal(entry)}
    <path d="M389 130Q422 125 470 130H720V158H389Z" fill="#1b8792"/>
    <path d="M314 70Q362 66 382 78Q401 89 419 130H474L500 139H366Q378 82 314 82Z" fill="url(#water)"/>
    <path d="M326 73Q381 70 395 131M354 78Q374 81 381 117M462 135h113m10 11h97m-232 3h74" stroke="#edffed" stroke-width="2" fill="none"/>
    <path fill="#cdf7ee" d="M347 140q12 -16 23 -10 9 -18 20 -7 26 -14 31 8 16 -11 28 1 12 -2 22 8Z"/>
    ${[120,360,600].map((x,i)=>svg`<path d=${`M${x} ${[69,77,138][i]}V158`} stroke="#142f32" stroke-width="4"/>
      <path d=${`M${x} ${[69,77,138][i]}V158`} stroke="#ffde9d" stroke-width="2"/>
      <circle cx=${x} cy=${[69,77,138][i]} r="5" fill="#ffde9d" stroke="#17393a" stroke-width="2"/>`)}
  </svg>`
}
