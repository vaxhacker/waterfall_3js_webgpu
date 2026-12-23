import { svg, html } from 'lit'

/** The name in high contrast letters, with a cut sapphire for the dot. */
export const iceTitle = html`<svg viewBox="0 0 164 64" role="img" aria-label="Icicle">
  <defs>
    <linearGradient id="ink" x1="0" x2=".26" y1="0" y2="1">
      <stop stop-color="#423772"/><stop offset=".34" stop-color="#151b40"/><stop offset=".82" stop-color="#131b47"/><stop offset="1" stop-color="#39387c"/>
    </linearGradient>
  </defs>
  <g fill="url(#ink)">
    <path d="M1 5h25v1.7h-7.3v49.6H26V58H1v-1.7h7.3V6.7H1Z"/>
    ${[29, 83].map(x => svg`<path transform=${`translate(${x})`} d="M29 48C27 53 23.4 58.8 15.7 58.8 5.7 58.8 0 51.3 0 40.9 0 30.6 6.5 22.7 16.6 22.7 23.8 22.7 28.8 27.1 28.8 32 28.8 35.4 27 37.2 24.4 37.2 21.8 37.2 19.7 35.5 19.7 32.6 19.7 28.5 23 28.6 23 27 23 25.8 20.6 24.1 16.8 24.1 10.2 24.1 9.2 30.7 9.2 40.9 9.2 52.7 11.7 57 17 57 22 57 25.4 53.9 27.5 47.5Z"/>`)}
    <path d="M61 24.1c6.6 0 10.4-.4 14-1.6V56.4H80.3V58H61v-1.6h5.7V25.7H61Z"/>
    <path d="M70.8 3 77 10l-6.2 7-6.2-7z"/>
    <path d="M114 4.5c6.9 0 11.2-.8 14.4-1.8v53.7h5.3V58H114v-1.6h5.9V6.1H114Z"/>
    <path fill-rule="evenodd" d="M144 39.7c0 11 1.4 17.3 8.1 17.3 5 0 8.3-3.7 10.1-9.1l1.6.4c-1.4 5-5.4 10.6-13.4 10.6C140.6 58.9 135 51 135 41c0-9.4 5.9-18.3 15.4-18.3 9.8 0 13.6 9.1 13.6 17zM144 38h11.7c.1-9.7-.9-13.9-5.6-13.9-4.8 0-6 5-6.1 13.9Z"/>
  </g>
  <path d="M70.8 3 77 10l-6.2 1-6.2-1Z" fill="#7156ca"/><path d="m70.8 3-1.3 8-4.9-1z" fill="#699ced"/>
</svg>`
