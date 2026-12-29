import { html, svg, type TemplateResult } from 'lit'
import { listeningCages } from '@waterfallsim/studio/ui/mushikago-cages'

// Engraved strokes in groups rather than a live canvas. The scene is a
// single immutable Lit part. It doesn't run a clock while the window is open.
const moon = svg`
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#0b203d"/><stop offset=".29" stop-color="#315880"/>
      <stop offset=".53" stop-color="#6394a2"/><stop offset=".7" stop-color="#ffbc83"/>
      <stop offset=".85" stop-color="#955567"/><stop offset="1" stop-color="#21354c"/>
    </linearGradient>
    <linearGradient id="river" x2="0" y2="1">
      <stop stop-color="#f8b779"/><stop offset=".15" stop-color="#859298"/>
      <stop offset=".37" stop-color="#436579"/><stop offset="1" stop-color="#0d2535"/>
    </linearGradient>
    <radialGradient id="pearl">
      <stop stop-color="#fffde3"/><stop offset=".8" stop-color="#ffe2a3"/>
      <stop offset="1" stop-color="#ffcb84"/>
    </radialGradient>
    <radialGradient id="halo">
      <stop stop-color="#ffb363" stop-opacity=".65"/><stop offset="1" stop-color="#ffb765" stop-opacity="0"/>
    </radialGradient>
    <g id="maple">
      <path d="M0 1Q-2 5 -8 8L-6 4L-14 2L-11 1L-19 -4L-8 -3L-12 -8L-12 -15L-3 -9L-2 -14L0 -25L5 -9L15 -16L11 -4L20 -6L16 -1L9 2L12 5L5 4L7 8Z"/>
      <path fill="none" stroke="#64232b" stroke-width=".9" d="M-3 9L1 -3L0 -20M0 -1L-11 -13M1 -3L12 -11M0 0L-15 -3M3 -1L17 -4"/>
    </g>
  </defs>
  <path fill="url(#sky)" d="M0 0H900V254H0Z"/>
  <circle cx="454" cy="89" r="143" fill="url(#halo)"/>
  <circle cx="454" cy="89" r="58" fill="url(#pearl)"/>
  <path fill="#fffdda" opacity=".64" d="M410 50A58 58 0 0 1 507 64Q467 8 410 50"/>
  <g stroke-width="1" fill="none" stroke="#fed986">
    <circle cx="454" cy="89" r="62" opacity=".42"/>
    <circle cx="454" cy="89" r="66" opacity=".2"/>
  </g>
  <path fill="#f3ba85" opacity=".38" d="M278 79Q352 68 392 76H438L420 78H370Q358 81 278 79M464 101L515 99Q551 92 591 98H621L558 102ZM388 113H427L410 115L466 116L304 117Z"/>
  <path fill="#feebc1" opacity=".6" d="M350 69H397L392 70L438 72H314ZM482 92H601L550 95L577 96H501L518 93Z"/>
`

const hills = svg`
  <path fill="#60698a" d="M0 67L127 118L196 84L272 138L338 115L368 124L402 111L423 113L449 122L474 132L529 115L568 104L602 117L681 89L791 131L859 82L900 85V201H0Z"/>
  <path fill="#88909d" d="M355 138L402 111L423 113L441 120L415 118L399 121L402 117ZM502 135L568 104L584 113L564 109L557 118L550 115Z"/>
  <path fill="#4c6379" d="M0 144L121 102L184 125L261 114L365 160L420 144L481 154L549 129L631 137L743 95L800 106L900 73V197H0Z"/>
  <path fill="#ffd1a3" opacity=".51" d="M202 163L415 151H495L472 155H586L509 160L623 161L384 165Z"/>
  <path fill="#294562" d="M0 121L130 149L208 121L246 136L271 140L319 144L362 153L419 166L460 168L537 154L640 144L705 135L831 87L900 99V195H0Z"/>
  <path fill="#112f43" d="M0 130L188 139L303 160L359 157L387 164L433 170L464 179L513 169L559 164L614 146L701 156L768 146L900 122V185H0Z"/>
  <path fill="#192f47" d="M318 147L352 137L367 127H401L413 134L418 128L433 147L444 150L477 182H355Z"/>
  <path fill="#445573" d="M316 145L361 128L375 130L363 135L366 141L346 145L364 138L370 142L368 152L351 152L344 163Z"/>
  <path fill="#c9dbe1" d="M374 129L402 129L404 135Q402 157 420 165L419 170Q416 174 427 178L365 180Q380 161 376 146Q374 135 374 129"/>
  <path fill="#ffdbb1" d="M373 130H396L393 137L393 146L389 165L388 146L382 166L385 137L378 158V140Z"/>
  <path stroke="#687d97" fill="none" d="M385 131Q381 143 383 150M399 131Q398 149 408 162M394 136Q392 154 398 165M402 136L410 151"/>
  <path fill="#f5dcb5" d="M360 175Q368 163 376 169Q381 158 396 168Q402 162 410 168L420 166Q433 168 438 178H360Z"/>
  <path fill="url(#river)" d="M0 176H900V254H0Z"/>
  <path stroke="#ffd5a3" fill="none" d="M363 176H444M389 178H430M375 181H409M404 185H426"/>
  <path d="M0 152L147 149L262 166L371 179L402 187L364 191L293 193L337 200L403 216L356 220L390 228L408 253H0ZM900 136L708 144L595 162L563 174L511 178L491 181L560 188L677 189L574 193L547 199L556 201L510 212L590 215L611 224L530 240L513 254H900Z" fill="#10283b"/>
  <path fill="#081725" d="M0 148Q239 238 359 217L455 254H0ZM900 173L801 225L685 211L479 254H900Z"/>
`

function reflection() {
  // Short broken horizontal strokes catch the moonlight on the water.
  const lines = Array.from({ length: 52 }, (_, i) => {
    const x = 454 + Math.sin(i * 42) * (6 + i * .67)
    const y = 176 + i * 1.52
    const w = 3 + (1 + Math.cos(i * 18)) * (12 + i * .15)
    return `M${x - w} ${y}l${w * 2} -.6l${-w * 1.2} 1.8Z`
  })
  return [0,1].map(k => svg`<path fill=${k ? '#fff2b7' : '#f5ad72'} opacity=${k ? .84 : .48}
    d=${lines.filter((_, i) => i % 2 === k).join('')}/>`)
}

function reeds() {
  const blades = Array.from({ length: 29 }, (_, i) => {
    const x = i * 13
    const dx = 15 + 61 * Math.sin(i * 15)
    const h = (27 + 45 * (1 + Math.sin(i * 25.6))) * (1 - i * .023)
    return `M${x} 260q${dx * .4} ${-h * .8} ${dx} ${-h}q${-dx * .7} ${h * .36} ${4 - dx} ${h}Z`
  })
  return svg`<g id="grasses">
    <path fill="#28494c" d=${blades.join('')}/>
    <path fill="#05141e" transform="translate(25 24)" d=${blades.join('')}/>
    ${[74,129,289,343,380].map((x,i) => svg`<g transform=${`translate(${x} 255) rotate(${i % 2 ? 25 : -19}) scale(${1.15 - i * .12})`}>
      <path stroke="#d88e45" stroke-width="1.25" fill="none" d="M0 6Q-5 -38 4 -66T56 -112"/>
      <path d="M3 -64Q10 -106 66 -114Q25 -101 3 -64" fill="#edba73"/>
      <path fill="none" stroke="#f8d495" stroke-width="1" d="M4 -66Q15 -98 45 -99M8 -77Q21 -107 50 -111M4 -72L13 -92M3 -68L30 -94M12 -86L30 -107"/>
    </g>`)}
  </g>`
}

const leaves = () => svg`<g id="canopy">
  <path d="M-20 65L56 39L105 45L151 65L103 40L65 36L108 18L173 19L266 -2L202 -4L149 11L117 10L142 -8L88 -7Z" fill="#260f1d"/>
  <path d="M15 47L89 17L145 17L193 6M34 40L73 34M110 41L136 57" stroke="#9b4629" fill="none"/>
  ${Array.from({length: 34}, (_, i) => {
    const x = 13 + 6 * i + Math.sin(12 * i) * 31
    const y = 37 + 24 * Math.sin(40 * i) - i * 1.35
    return svg`<use href="#maple" fill=${['#7f2227','#d8401f','#f77924','#a02124'][i % 4]}
      transform=${`translate(${x} ${y}) rotate(${61 * i}) scale(${.62 + .36 * Math.cos(i * 13)})`}/>`
  })}
</g>`

let garden: TemplateResult | undefined
export function moonGarden() {
  garden ??= html`<svg class="landscape" viewBox="0 0 900 254" aria-hidden="true">
    ${moon}
    ${hills}
    ${reflection()}
    <defs>${reeds()}${leaves()}</defs>
    <use href="#grasses"/><use href="#grasses" transform="translate(900 0) scale(-1 1)"/>
    <use href="#canopy"/><use href="#canopy" transform="translate(900 -4) scale(-1.3 1.2)"/>
    <use href="#maple" fill="#dc4e2a" transform="translate(361 54) rotate(-132) scale(.61)"/>
    <use href="#maple" fill="#f89247" transform="translate(544 109) rotate(-32) scale(.39)"/>
    <use href="#maple" fill="#ef5926" transform="translate(489 211) skewX(35) scale(.49 .22)"/>
    ${listeningCages()}
  </svg>`
  return garden
}
