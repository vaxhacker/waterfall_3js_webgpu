import { html, svg } from 'lit'

// A small illustrated margin. Keep each sample face perfectly flat so the
// color the user clicks is exactly the RGB value that the editor receives.
function chalk(x: number, y: number, ink: string, count: number) {
  return svg`<g transform="translate(${x} ${y})" stroke=${ink} stroke-width="1.1">
    ${Array.from({ length: count }, (_, i) => {
      const a = i * 2,
        b = Math.cos(i * 5) * 2,
        c = Math.sin(i * 3) * 2
      return svg`<path d="M${a} ${b}l9 ${-14 + c} -3 ${8 - b} 5 ${-9 + c}"/>`
    })}
  </g>`
}

export const paintMark = html`<svg class="paint-mark" slot="artwork" viewBox="0 0 174 36"
    fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <path stroke="#ff596e" stroke-width="8" d="M10 26Q42 15 60 23T110 26"/>
  <path stroke="#ffacc1" stroke-width="1" d="M3 27Q27 18 51 20M7 30Q21 25 38 24"/>
  <circle cx="48" cy="13" r="10" fill="#ffbb39"/>
  <path stroke="#ffe177" stroke-width="1.5" d="M38 11a11 11 0 0 1 18-6M42 9q1-3 6-3"/>
  ${chalk(25, 26, '#ff7847', 7)}
  <path stroke="#886aff" stroke-width="8" d="M48 26L74 9l16 7 24-1 13 11"/>
  ${chalk(63, 26, '#db7fff', 10)}
  ${chalk(104, 26, '#3ee5bc', 10)}
  <path stroke="#00bfe8" stroke-width="8" d="M70 12Q86 8 92 14C98 21 85 29 99 30S133 22 159 26"/>
  <path stroke="#abf8ff" stroke-width="1.4" d="M72 11q21-4 20 5t-3 11M80 13q10-1 9 6l-2 6M94 14q3 2-1 9t10 7M88 31l33-3M129 23l34 1"/>
  <path stroke="#008dc9" stroke-width="1.4" d="M72 15q18-5 13 8M96 25q1 1 48-4"/>
  <path stroke="#8bfd77" stroke-width="2" d="M142 24q-5-16-9-13M143 23q3-17 9-18M144 21q8-12 13-8"/>
  <path stroke="#d2fcff" stroke-width="1.8" d="M91 31l-4-4m15 1 3-3m-24 5 7 2m6 1h4m7-1 3-1"/>
  <g fill="#00bcf5"><circle cx="166" cy="28" r="1.8"/><circle cx="171" cy="26" r="1"/><circle cx="109" cy="22" r="1.2"/></g>
</svg>`
