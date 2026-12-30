import type { OrbArtwork } from '@waterfallsim/studio/ui/desktop'

/** A lemon and two leaves on a cobalt cabochon. Both finishes travel with the desktop. */
export function studioMark(): OrbArtwork & { readonly tile: string } {
  const image = (inside: string) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${inside}</svg>`,
    )}`
  const emblem = `<g transform="rotate(-31 50 52)">
    <path fill="#fef5d8" d="M15 48A36 36 0 0 1 85 48L80 48A31 31 0 0 0 20 48ZM15 56A36 36 0 0 0 85 56L80 56A31 31 0 0 1 20 56Z"/>
    <path fill="#ffbb30" d="M23 55Q27 53 29 50C38 35 62 36 71 50Q73 54 77 55C74 56 72 59 70 62C59 77 40 75 30 62Q28 57 23 55"/>
    <path fill="#4ccab1" d="M62 39Q63 26 40 24Q43 36 62 39M66 41Q74 36 66 25Q62 33 66 41"/>
    <path d="M34 52Q39 45 50 45" stroke="#fff8ce" fill="none" stroke-width="3" stroke-linecap="round"/>
    </g>`
  return {
    glass: image(`<defs>
      <radialGradient id="sea" cx=".4" cy=".24" r=".73"><stop stop-color="#2085b3"/><stop offset=".46" stop-color="#095989"/><stop offset=".87" stop-color="#092e58"/><stop offset="1" stop-color="#08879b"/></radialGradient>
      <linearGradient id="shine" x2="0" y2="1"><stop stop-color="white" stop-opacity=".64"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
      </defs>
      <circle cx="50" cy="50" r="48.5" fill="url(#sea)" stroke="#f9df9d" stroke-width="2"/>
      ${emblem}<ellipse cx="48" cy="26" rx="34" ry="21" fill="url(#shine)"/>
      <path fill="none" stroke="#fffa" stroke-width="2" stroke-linecap="round" d="M12 35Q19 15 42 8M68 89Q81 83 86 72"/>
    `),
    tile: image(
      `<rect x="2" y="2" rx="7" width="96" height="96" fill="#0a4a7c" stroke="#ffe3a2" stroke-width="4"/>${emblem}`,
    ),
  }
}
