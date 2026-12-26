import { svg } from 'lit'

// Original cut-metal illustrations of the command and service modules
// and the lunar module. Art follows the selected day, not live telemetry.
const command = svg`
  <defs>
    <linearGradient id="shell" x2="0" y2="1">
      <stop stop-color="#9baab3"/><stop offset=".21" stop-color="#fffff5"/>
      <stop offset=".47" stop-color="#a3acb4"/><stop offset=".67" stop-color="#46505f"/>
      <stop offset=".89" stop-color="#172634"/><stop offset="1" stop-color="#65808d"/>
    </linearGradient>
    <linearGradient id="bell" x2="0" y2="1">
      <stop stop-color="#805b41"/><stop offset=".22" stop-color="#ffce86"/>
      <stop offset=".78" stop-color="#513325"/><stop offset="1" stop-color="#332e28"/>
    </linearGradient>
  </defs>
  <g stroke-width=".7" stroke="#14202e" stroke-linejoin="round">
    <path d="M-55-13Q-42-10-35-5V5Q-42 10-55 13Z" fill="url(#bell)"/>
    <ellipse cx="-55" cy="0" rx="3.3" ry="13" fill="#0e171d" stroke="#cfb486"/>
    <path d="M-44-9V9m2-17V8m2-15V7M-35-16h6v32h-6Z" fill="#a4967e"/>
    <path d="M-31-21H17L43-2V2L17 21H-31Z" fill="url(#shell)" stroke="#d9ebf3"/>
    <path d="M17-21Q10 0 17 21M14-21Q7 0 14 21M-30-20Q-34 0-30 20M-25-20V20M-8-20V20M9-20V20"/>
    <path d="M17 19L43 2V-1L14 4Z" fill="#182c39" opacity=".6"/>
    <path d="M-31-12H11M-31 10H11M-31 14H11M22-8l6 2v5h-7zM29-4h3v2h-3Z" fill="#1a3040"/>
    <path d="M43-2h5v4h-5zM48 0h9M-23-21v-3h6v3M-23 21v3h6v-3M1-21v-2h4v2" fill="#e4d2aa" stroke="#d9cdb3"/>
    <path d="M-29-8h7V5h-7zM-17-7h6v10h-6zM-4-9H6V4H-4z" fill="#344555"/>
    <path d="M-27-6v9m2-9v9M-15-6v7M-2-8V3m2-11V3M2-8V3M4-8V3" stroke="#a4b4bb"/>
    <path d="M-21-12h4v4h-4zM-22-11h6M-21 10h5v3h-5zM-24 11h11" fill="#eac891"/>
    <g transform="translate(-28 19) rotate(33)" stroke="#c8d0ca">
      <path d="M0 0v16M-8 15h16M0 3l-5 12M1 4l5 11" fill="none"/>
      <path d="M-11 14q4 9 9 0h-9m10 0q4 9 9 0h-9M-5 9q4 9 9 0h-9" fill="#797d77"/>
    </g>
  </g>`

const eagle = svg`<g stroke-linecap="round" stroke-linejoin="round">
  <g stroke="#e9eeef" stroke-width="1">
    <path d="M-17 6V-9L-7-20H7L17-9V6Z" fill="#c2c8c4"/>
    <path d="M-11 5v-14l6-7h10l6 7V5ZM-17-9l6 4m22 0 6-4M0-19V6" fill="#4c5863" stroke="#28282a"/>
    <path d="M-10-7l7-6v8h-7ZM10-7l-7-6v8h7Z" fill="#101d24"/>
    <path d="M-14-14l-6-9M11-15v-7h6v-9M-24-2h7m34 0h7M-4 16l-4 8h16l-4-8" fill="none"/>
    <circle cx="-21" cy="-24" r="4" fill="#9eabae"/>
  </g>
  <g stroke="#f8c97d" stroke-width="1.1" fill="none">
    <path d="M-17 5H17V17H-17Z" fill="#ac632f"/>
    <path d="M-17 6l8 10 9-9 9 9 7-10M-15 14l5-8 10 10 8-10 7 8" fill="#eab269"/>
    <path d="M-17 8l-13 19m3-5 12-6M17 8l13 19m-3-5-12-6M-4 6v21H4V6M-4 11H4M-4 15H4M-4 19H4M-4 23H4"/>
    <path d="M-34 28h9m21 0h8m21 0h9" stroke-width="2.5"/>
  </g>
</g>`

export function craft(day: number) {
  return day === 5 ? svg`<g transform="translate(185 101) rotate(12) scale(1.35)">${eagle}</g>`
    : svg`<g transform=${day === 7 ? 'translate(180 97) scale(-1 1) rotate(-32)' : 'translate(181 101) rotate(-32)'}>
        ${command}
      </g>`
}
