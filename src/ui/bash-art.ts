import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html } from 'lit'

// Slanted stencil lettering with two slipped fields and offset color plates.
export const wordmark = html`<svg viewBox="0 0 272 28" role="img" aria-label=${appTitles.bash}>
  <defs>
    <g id="stencil" transform="translate(8 2) skewX(-11)" fill-rule="evenodd">
      <path d="M5 0H21V6H7V18H15V14H11V10H21V24H4L0 20V5Z
        M24 0H31V18H41V24H24Z M44 0H51V24H44Z
        M54 0H76V6H69V24H62V6H54Z M83 0H99V6H86V18H99V24H83L79 20V4Z"/>
      <path id="h" d="M102 0H109V9H117V0H124V24H117V15H109V24H102Z"/>
      <path transform="translate(3 0)" d="M133 1H146V6H137L144 13V10H150V16L148 18L154 24H146L144 22L142 24H132L128 20V14L133 10L130 7V4Z
        M136 14L134 16V19H141Z"/>
      <path transform="translate(7 0)" d="M156 0H174L178 4V9L175 12L178 15V20L174 24H156Z
        M163 5V10H171V5Z M163 14V19H171V14Z
        M181 24V5L186 0H198L203 5V24H196V17H188V24Z M188 6V12H196V6Z
        M210 0H227V6H213V9H223L227 13V20L223 24H206V18H220V15H210L206 11V4Z"/>
      <use href="#h" x="135"/>
    </g>
    <clipPath id="field"><path d="M0 0H272V7H0Z M0 9H272V18H0Z M0 20H272V28H0Z"/></clipPath>
    <clipPath id="upper"><path d="M0 7H272V9H0Z"/></clipPath>
    <clipPath id="lower"><path d="M0 18H272V20H0Z"/></clipPath>
    <linearGradient id="foil" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".56" stop-color="#f6f7fb"/>
      <stop offset=".58" stop-color="#bdc7d8"/><stop offset="1" stop-color="#fdfefe"/>
    </linearGradient>
  </defs>
  <use href="#stencil" fill="#ff4943" x="-2.2"/>
  <use href="#stencil" fill="#2deaff" x="2"/>
  <use href="#stencil" fill="url(#foil)" clip-path="url(#field)"/>
  <use href="#stencil" fill="#f5ffff" x="-2.5" clip-path="url(#upper)"/>
  <use href="#stencil" fill="#fff" x="2.5" clip-path="url(#lower)"/>
</svg>`
