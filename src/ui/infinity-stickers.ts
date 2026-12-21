import { html } from 'lit'

// Original die cuts. Keep both faces static when the transport advances.
const ribbon = 'M95 49C72 17 40 17 40 49S72 81 95 49S150 17 150 49S118 81 95 49Z'
export const infinitySticker = html`<svg class="logo decal" viewBox="0 0 180 98" role="img" aria-label="∞">
  <g stroke-linejoin="round" stroke-linecap="round">
    <path fill="#fffef9" stroke="#fffef9" stroke-width="7"
      d="M6 48H18V36H9V26H36Q60 5 92 28Q131-5 158 23Q169 32 168 54Q167 72 153 81Q127 97 94 74Q63 95 40 81L17 81V70H9V60H20Z"/>
    <path d=${ribbon} transform="translate(0 5)" fill="none" stroke="#ff5b1c" stroke-width="21"/>
    <path d="M13 35H42M8 49H32M19 63H43" stroke="#171819" stroke-width="5"/>
    <path d=${ribbon} stroke="#171819" stroke-width="20" fill="#fffef9"/>
    <path d="M83 49L95 64M95 34L107 49" stroke="#fffef9" stroke-width="3"/>
    <path d="M142 9L150 21L165 15L159 30L173 36L158 42L155 57L147 44L132 51L138 37L125 30L140 26Z"
      fill="#fffef9" stroke="#fffef9" stroke-width="6"/>
    <path d="M144 15L149 26L159 21L154 32L166 36L155 39L153 49L147 40L137 44L142 35L132 31L143 29Z"
      fill="#ff601f" stroke="#171819" stroke-width="2"/>
  </g>
</svg>`

export const fallsSticker = html`<svg class="falls decal" viewBox="0 0 138 134" aria-hidden="true">
  <path d="M12 64A56 56 0 0 1 124 64Q124 73 121 82L130 85L123 92L133 103H116L120 114L99 113L100 120L83 118L70 127L55 120L40 127L32 115L12 116L19 104L6 98L17 91L7 84L15 77Z"
    fill="#fffdf1" stroke="#fffef9" stroke-width="10" stroke-linejoin="round"/>
  <path d="M13 66A56 56 0 1 1 114 96L77 109L29 102Q13 86 13 66Z" fill="#144eea"/>
  <path d="M18 63A51 51 0 0 1 120 63Z" fill="#fff7dc"/>
  <circle cx="70" cy="46" r="27" fill="#ff5c16"/>
  <path d="M28 38H60L52 41H30M76 31H107L99 33H76M77 48H115L99 51H77" fill="#fff7dc"/>
  <path d="M16 63L36 50L44 54L56 46L75 60L94 43L114 54L120 64V74H15Z" fill="#174ae0"/>
  <path d="M82 39L88 41L92 38M94 32L98 34L101 30" fill="none" stroke="#101822" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M15 62H119L113 90L79 104L27 96Z" fill="#111924"/>
  <path d="M17 68L28 37L36 66L43 42L51 69M83 70L94 46L103 68L111 34L123 70Z" fill="#111924"/>
  <path d="M33 62H92L86 67L84 74L90 93L51 110L45 94L55 69Z" fill="#fffdf0"/>
  <path d="M43 62H80L77 72L82 94L53 101L61 72L60 68Z" fill="#154ffa"/>
  <path d="M56 60Q67 62 65 76L63 91L70 89L70 72Q70 65 73 60M84 70L90 83L89 89L86 83ZM51 74L47 83L46 94L51 85Z" fill="#fffdf0"/>
  <path d="M8 97L21 92L15 85Q30 82 40 93Q41 80 53 85Q61 74 72 87Q85 79 95 93Q109 75 129 85L117 95L132 102L110 104L120 114L90 110L99 119L80 115L69 125L54 115L39 124L33 111L14 115L24 103Z" fill="#174ae0"/>
  <path d="M16 96L39 99Q35 90 29 88Q45 87 47 98Q48 84 57 89Q63 82 71 93Q84 86 87 97Q97 98 107 87L114 87L103 99L124 101L91 103L83 107H52L47 103Z" fill="#fffdf0"/>
  <path d="M52 111H85L71 115ZM42 103L59 98L82 101Z" fill="#fffbdf"/>
  <path d="M32 110L41 105L59 109ZM72 120L82 110L100 111L83 115Z" fill="#111924"/>
  <g fill="#fffdf0"><circle cx="36" cy="81" r="2"/><circle cx="94" cy="77" r="2.4"/><circle cx="101" cy="82" r="1.5"/></g>
</svg>`
