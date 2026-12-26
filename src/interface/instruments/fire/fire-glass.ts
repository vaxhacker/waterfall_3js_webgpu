import { html, svg } from 'lit'

// Fixed copper engravings. The heat and the brass index on each pane follow
// its level setting. Only the separate stereo meter represents audio.
export const badge = html`<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" aria-hidden="true">
  <path d="M28 2 51 15V41L28 54 5 41V15Z" stroke-width="1.5"/>
  <path d="m10 29 0-11 10-6m16 0 10 6v11M10 35v4l10 6m16 0 10-6v-4"/>
  <path fill="currentColor" stroke="none" fill-rule="evenodd"
    d="M27 9c3 13-12 14-7 21-2 0-4-1-5-4-3 20 25 23 26 4 0-4-2-7-4-10 1 6-3 8-4 8C39 18 30 16 27 9Z
       M29 23c-1 6-7 8-6 12 1 8 12 6 11-1-1 1-2 2-3 2 3-6-2-8-2-13Z"/>
</svg>`

const flame = svg`
  <defs>
    <linearGradient id="flame" x2="0" y2="1">
      <stop stop-color="#fbc85c"/><stop offset=".48" stop-color="#f75823"/>
      <stop offset="1" stop-color="#802c14"/>
    </linearGradient>
    <linearGradient id="heart" x2="0" y2="1">
      <stop stop-color="#ff822f"/><stop offset="1" stop-color="#fffaba"/>
    </linearGradient>
  </defs>
  <g fill="none" stroke="#fc9143" stroke-width=".85" stroke-linecap="round">
    <path d="M28 147Q9 133 17 101T15 60M14 118Q1 108 10 89M106 142Q131 122 114 90T113 48M77 9Q99 23 91 45M47 28Q49 13 59 6"/>
    <path d="M38 107C8 77 47 47 36 31M35 125C28 115 24 118 23 104M86 98C107 78 93 45 109 35M85 78Q80 65 90 51"/>
  </g>
  <path d="M54 151C12 137 12 103 22 83Q23 100 38 107C21 63 81 58 65 10C94 34 69 65 85 78Q96 86 86 98Q106 82 103 57C113 72 110 85 106 93Q134 138 77 153Z"
    fill="url(#flame)" stroke="#ffbd6c" stroke-width="1.3"/>
  <path d="M53 140C15 118 55 85 69 57C69 96 94 94 78 118Q96 105 101 90C117 119 91 143 74 148Z"
    fill="url(#heart)"/>
  <path fill="#fff7bb" d="M62 146C35 125 68 117 60 89Q80 109 66 133Q83 128 82 117Q90 136 70 147Z"/>
  <path d="M28 110Q23 149 67 156M42 95C46 68 76 62 75 33M84 139Q96 133 101 112"
    fill="none" stroke="#ffdb7e" stroke-width="1.3"/>
  <path fill="#ffd46a" d="M56 19C61 30 42 35 46 54C40 38 58 29 56 19M31 65Q22 56 25 40Q34 52 31 65M97 26Q92 18 94 9Q104 17 97 26"/>
`

const timber = svg`
  <defs>
    <linearGradient id="bark" x2="0" y2="1">
      <stop stop-color="#f79546"/><stop offset=".22" stop-color="#a2441b"/>
      <stop offset=".7" stop-color="#572818"/><stop offset="1" stop-color="#1c1210"/>
    </linearGradient>
    <radialGradient id="split">
      <stop stop-color="#fff4aa"/><stop offset=".28" stop-color="#f77322"/>
      <stop offset="1" stop-color="#883820"/>
    </radialGradient>
  </defs>
  <g stroke="#ffb04d" stroke-linecap="round" fill="none">
    <path d="m57 66-9-16m13 10 2-10m7 4 4-16m0 20 10-12m5-4 8-11m-57 39-20-8m89-1 9-3M39 36l-7-14"/>
    <path d="M26 53 50 66 15 33Q25 50 26 53Zm22-15 9 9L44 14Zm20 3L87 3l-6 20ZM85 58l26-11 5-7Z" fill="#ea7927"/>
    <path d="M9 85Q42 80 59 65M90 43q-12 20-29 23M15 127q2 17 24 23M66 144l47-25"/>
  </g>
  <g transform="rotate(-26 65 103)" stroke-linejoin="round">
    <path d="M31 69 69 69 76 78 86 69 113 70Q128 72 130 106L123 110 129 112Q127 136 112 137H32Z"
      fill="url(#bark)" stroke="#ffbc70" stroke-width="1.5"/>
    <g fill="none" stroke="#ff9b43" stroke-width="1.3">
      <path d="M33 73h28l7 4 8 5 17-7h23M41 80l17 2M51 86l17 1M46 114l49-2 13 4 16-1M50 128h22l9-4h25M45 133h61"/>
      <path d="M106 103q-18-10-24-4-10 3 6 4ZM82 94l-18 5M111 97h13M89 88l26-2M63 120h7"/>
    </g>
    <path d="M67 61 80 76 91 61 80 87 99 80 76 94 68 110 70 94 48 92 72 85Z" fill="#ffd461"/>
    <path d="M22 73Q35 65 49 77L45 84 53 80Q64 92 57 117T27 136Q5 133 5 104T22 73Z"
      stroke="#ffc773" stroke-width="1.5" fill="url(#split)"/>
    <g stroke="#652416" stroke-width="1.4" fill="none">
      <ellipse cx="31" cy="105" rx="20" ry="26"/>
      <ellipse cx="32" cy="104" rx="15" ry="19"/>
      <ellipse cx="33" cy="104" rx="10" ry="14"/>
      <ellipse cx="33" cy="104" rx="5" ry="7"/>
    </g>
    <path d="M13 130 34 107 24 123 24 137ZM47 80l-4 12-10 9 6-12z" fill="#411713"/>
    <path d="M22 125 32 110M82 76l-6 12 3-6-13 5" stroke="#fff8be" stroke-width="2.3"/>
  </g>
`

const sparks = svg`
  <defs>
    <linearGradient id="trail" x2="0" y2="1">
      <stop stop-color="#ffd97c"/><stop offset=".36" stop-color="#ff9929"/>
      <stop offset="1" stop-color="#cb360e" stop-opacity=".2"/>
    </linearGradient>
    <path id="spark" d="M0-11Q1-1 7 0Q1 1 0 11Q-1 1-7 0Q-1-1 0-11"/>
  </defs>
  <g fill="none" stroke="url(#trail)" stroke-linecap="round">
    <path stroke-width="1.5" d="M65 159C9 100 119 82 88 16M48 145C-2 99 79 76 45 38M76 155C97 128 133 99 111 63M44 156Q29 117 24 109"/>
    <path d="M61 139C51 102 95 94 95 60M39 115Q39 101 64 77M58 52Q66 34 57 20M23 97Q14 72 25 61M95 159Q125 121 121 113M79 144Q75 114 94 104"/>
  </g>
  <g fill="#ffe09b">
    <use href="#spark" transform="translate(88 16) scale(1.3)"/>
    <use href="#spark" transform="translate(44 39) scale(1.05)"/>
    <use href="#spark" transform="translate(72 83) scale(1.9)"/>
    <use href="#spark" transform="translate(112 63) scale(.7)"/>
    <use href="#spark" transform="translate(24 110) scale(.7)"/>
    <use href="#spark" transform="translate(55 123)"/>
    <use href="#spark" transform="translate(104 108)"/>
  </g>
  ${Array.from({ length: 48 }, (_, i) => svg`<circle
    cx=${13 + i * 41 % 105} cy=${16 + i * i * 17 % 138}
    r=${.7 + (i % 4) * .36} fill=${i % 3 ? '#ff7e30' : '#ffe799'}/>`)}
  <path fill="#ff8529" d="m18 52 7-13-2 9zm39-41 5 11-5-5zm12 47 4-14-1 12zm11 45 16-18-9 15zm-2 30 12-8-6 8zm-47 6 17 7-12 1z"/>
`

export const panes = {
  audioFlame: flame,
  audioTimber: timber,
  audioEmbers: sparks,
}
