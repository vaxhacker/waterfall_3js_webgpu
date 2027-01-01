import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { svg } from 'lit'

/** The RiPPLEZ name as a silver throw-up with orange overspray. */
export const ripplezMark = svg`<svg class="mark" viewBox="0 0 488 205" role="img" aria-label=${appTitles.ripplez}>
 <defs>
  <linearGradient id="paint" x1="0" y1="0" x2=".13" y2="1">
   <stop stop-color="#fff"/>
   <stop offset=".23" stop-color="#e3eae8"/>
   <stop offset=".48" stop-color="#b4bdc7"/>
   <stop offset=".50" stop-color="#778089"/>
   <stop offset=".67" stop-color="#a3afb3"/>
   <stop offset=".88" stop-color="#f6f9ed"/>
   <stop offset="1" stop-color="#a4acb6"/>
  </linearGradient>
  <linearGradient id="drip" x1="0" y1="0" x2=".32" y2=".97">
   <stop stop-color="#ee421a"/><stop offset=".53" stop-color="#ff7836"/><stop offset="1" stop-color="#f24916"/>
  </linearGradient>
  <g id="letters" fill-rule="evenodd" stroke-linejoin="round">
   <path d="M17 49 Q69 20 110 32 Q138 42 93 78 L75 89 135 152 85 131 61 99 51 135 14 149 32 124 49 62 30 67 Z
    M68 74 Q86 65 92 54 L75 56Z"/>
   <path d="M117 76 L147 65 130 121 103 128 Z M117 49 131 21 158 19 146 41Z"/>
   <path d="M152 51 L149 39 Q206 22 222 37 Q243 64 172 96 L163 132 125 141 140 125 163 51 Z M184 71 Q198 63 201 52 L190 53 Z"/>
   <path d="M217 50 L214 37 Q258 21 281 36 Q308 57 235 95 L222 125 185 144 202 118 225 49 Z M245 70 Q262 60 260 51 L251 52 Z"/>
   <path d="M288 44 L320 29 287 108 344 97 316 128 242 143Z"/>
   <path d="M318 80 L338 47 330 37 409 30 390 58 358 59 347 73 386 68 368 90 339 94 331 107 371 103 356 124 299 132 312 96 302 98 Z"/>
   <path d="M400 46 L470 28 462 48 400 105 466 97 443 134 437 123 346 141 365 112 421 63 387 70 Z"/>
  </g>
 </defs>
 <g transform="translate(0,10) rotate(-5 244 86)">
  <path fill="#06080b" d="M22 53 101 35 159 35 180 40 230 36 276 37 321 32 339 38 466 35 435 96 460 108 438 133 274 146 248 150 199 140 124 153 36 148 57 93Z"/>
  <g fill="url(#drip)">
   <path d="M35 86 1 74 12 93 48 101 6 102 36 112ZM79 139 28 171 189 153 62 183 278 148 245 155 399 141 195 139ZM252 37 316 13 284 42ZM436 130 480 106 474 124 453 137Z"/>
   <path d="M62 132Q69 156 65 172C62 183 72 183 69 171L72 130 M164 128L166 173 Q162 186 170 179L169 130 M350 135 L352 155Q355 160 355 151L354 135Z" transform="rotate(5 203 143)"/>
  </g>
  <path d="M75 152L215 142 151 154 403 133 246 156 261 151 120 168 157 154 69 157Z" fill="#06070a"/>
  <use href="#letters" fill="#ff602f" stroke="url(#drip)" stroke-width="20" transform="translate(1 4)"/>
  <use href="#letters" fill="#07090e" stroke="#08090c" stroke-width="13.5" transform="translate(-2 5)"/>
  <use href="#letters" fill="#333942" stroke="#06080d" stroke-width="11" transform="translate(0 1.2)"/>
  <use href="#letters" fill="url(#paint)" stroke="#07080d" stroke-width="7.5"/>
  <path d="M123 43 134 24 152 23 144 38Z" fill="#ff602f"/><g fill="#fbfff8">
   <path d="M25 50 Q66 28 103 35 L73 39 33 57Z M40 113 50 77 51 86Z M61 88 80 105 68 99Z M135 26 150 24 132 31Z M119 79 139 72 121 83 111 105Z
    M157 40 Q198 29 211 37 L173 41 158 46Z M167 54 170 54 148 115Z M219 40 Q250 27 273 38 L246 38 220 44Z M228 55 231 52 220 78Z M290 47 313 36 292 52 278 77Z
    M339 41 402 34 391 43 352 44Z M327 79 371 74 353 80Z M403 48 462 33 449 41 399 56Z M386 98 427 65 401 89Z M418 107 460 101 453 109Z"/>
   <path d="M18 39 26 46 37 45 29 48 31 60 25 51 13 52 23 48Z M276 24 281 34 295 32 284 38 286 50 279 40 265 42 276 36Z M377 51 381 56 390 56 383 59 382 66 378 60 370 59 377 57Z"/>
  </g>
  <path fill="#333644" opacity=".75" d="M23 141 37 126 50 119 46 131Z M74 112 97 129 111 140 88 130Z M141 133 168 104 159 128Z M209 119 225 109 218 123 202 132Z M253 136 288 118 314 125Z M308 126 354 113 349 121Z M368 132 436 114 404 124Z"/>
  <g fill="#090b10">
   <path d="M293 124 L305 94 299 126Z M80 144 Q211 131 252 128 L206 140 128 145Z M400 139 455 128 445 136 391 141Z M117 142 117 176 Q111 181 117 187 120 189 120 180L121 142 M338 132L336 155 Q335 161 340 160 L341 133" />
   <path d="M55 101l-13 6 16 -3M83 89l-9 -3 9 1M134 95l-11 5 14 -3M201 88l-16 2 12 -4M287 103l-15 6 17 -3M408 86l19 -6 -14 9"/>
  </g>
  <path d="M164 157 244 138 226 148 338 139 238 155 251 149Z" fill="#eff3e8"/>
 </g>
</svg>`
