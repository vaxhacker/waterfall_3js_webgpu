import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html } from 'lit'

// Two original die cuts for the matte faceplate.
const ribbon = 'M51 24C38 8 28 5 19 9C7 14 6 31 18 36C30 41 40 33 51 23C61 13 71 5 82 9C95 14 94 31 82 36C73 40 63 37 51 24Z'
export const infinitySticker = html`<svg class="logo decal" viewBox="0 0 103 49" role="img" aria-label=${appTitles.infinity}>
  <g fill="none" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 1) skewX(-7)">
    <path d=${ribbon} stroke="#fff" stroke-width="16"/>
    <path d=${ribbon} stroke="#62e1e3" stroke-width="10" transform="translate(3 2)"/>
    <path d=${ribbon} stroke="#171b57" stroke-width="10"/>
    <path d="M44 24L51 32M52 15L59 23" stroke="#fff" stroke-width="2"/>
    <path d="M18 11C28 5 38 14 45 21M60 30C70 39 79 39 85 32" stroke="#838eff" stroke-width="1.8"/>
  </g>
</svg>`

export const raySticker = html`<svg class="ray decal" viewBox="0 0 174 60" aria-hidden="true">
  <defs><linearGradient id="fin" x2=".27" y2="1">
    <stop stop-color="#605fed"/><stop offset=".5" stop-color="#17256c"/>
    <stop offset=".85" stop-color="#2988cd"/><stop offset="1" stop-color="#45dadb"/>
  </linearGradient></defs>
  <path d="M7 46Q43 54 81 36L49 39Q64 30 71 14Q96 15 110 18Q131 1 157 6L149 17Q166 20 167 30L152 28Q145 50 115 56L119 41L100 48L92 41Q42 59 7 46Z"
    fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
  <path d="M9 47Q68 52 100 26L72 35Q84 23 73 16Q99 15 114 22Q132 6 150 8L142 18Q161 19 165 27L148 25Q142 44 119 52L124 37Q104 40 96 36Q56 57 9 47Z"
    fill="url(#fin)" stroke="#161955" stroke-width="2"/>
  <path d="M74 17Q110 18 124 33Q102 26 74 17M118 40Q139 34 149 24Q141 39 118 40"
    fill="#54e2df"/>
  <path d="M53 38L76 32L70 37Z" fill="#516bc5"/>
  <g fill="#fff"><circle cx="144" cy="19" r="2"/><circle cx="132" cy="22" r="1.6"/>
    <circle cx="127" cy="25" r="1.2"/><circle cx="127" cy="20" r="1"/>
    <circle cx="120" cy="28" r="1.1"/><circle cx="112" cy="32" r="1.2"/></g>
</svg>`
