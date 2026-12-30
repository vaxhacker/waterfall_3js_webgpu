import { html, svg } from 'lit'

function sky(fill: string) {
  return svg`<rect x="5" y="5" width="90" height="54" rx="11" stroke="none" fill=${fill}/>`
}

function glint(x: number, y: number, size = 1) {
  return svg`<path transform=${`translate(${x} ${y}) scale(${size})`} d="M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7" fill="#fff9cf" stroke="none"/>`
}

function reel(x: number, y: number, angle: number, hub: string) {
  return svg`<g transform=${`translate(${x} ${y}) rotate(${angle})`}>
    <circle r="13" fill="#e69047"/>
    <circle r="10" stroke="#ffe1a1" fill="#491927"/>
    <path d="M0-11Q6-8 1-2M10 3Q6 8 1 2M-9 6Q-10 0-3 0" stroke="#ffcf77" stroke-width="3.5"/>
    <circle r="4" fill=${hub}/>
  </g>`
}

// The host supplies the same sixteenth-note position as the rhythm strip.
function scene(id: string, tick: number) {
  const phase = (tick * Math.PI) / 8
  const sway = Math.sin(phase)
  const pulse = Math.sin(phase * 2)
  switch (id) {
    case 'glaciermill':
      return svg`${sky('#143c54')}
        <path d="M26 6H74L64 16H36Z" fill="currentColor"/>
        <path d="M40 10H60" stroke="#296485" stroke-width="4" stroke-dasharray="1 4"/>
        <g transform=${`translate(0 ${((tick + 2) % 4) * 2 - 4})`} stroke="#fffdea" fill="currentColor">
          <path d="M34 24l3-2 2 3-3 2Zm14-4 3-2 2 3-3 2Zm13 3 3-2 2 3-3 2Z"/>
        </g>
        <path d="M27 37Q29 26 39 28Q48 19 58 26Q69 25 73 37Z" fill="#fffced"/>
        <path d="M34 36Q37 30 43 32Q47 26 52 31Q60 28 67 36" fill="currentColor" stroke="none"/>
        <path d="M26 37H74L50 57Z" fill="#fff7cf"/>
        <path d="M32 41H56L41 48ZM48 54L65 42H68L50 57Z" fill="#fc6368" stroke="none"/>
        <rect x="23" y="35" width="54" height="6" rx="3" fill="#fc696f"/>
        <path d="M30 37H39" stroke="#fff7b4"/>
        ${glint(18, 27)}${glint(82, 34, 0.8)}`
    case 'glasslake':
      return svg`${sky('#367283')}
        <path d="M6 28L27 8 44 23 52 6 65 21 81 6 94 24V40H6Z" fill="#549398"/>
        <path d="M12 9L27 32M35 6L42 27M64 6L56 28M87 10L69 31M6 21L39 30M94 22L66 31"/>
        <circle cx="51" cy=${28 - 4 * sway} r="15" fill="#ffc271"/>
        <circle cx="51" cy=${28 - 4 * sway} r="10" fill="#ffecad" stroke="none"/>
        <path d="M6 30L20 23 37 36 57 27 74 35 94 26V45L83 56H17L6 46Z" fill="currentColor"/>
        <path d="M6 42L20 34 37 47 57 37 74 46 94 36V47Q94 58 82 58H18Q6 58 6 47Z" fill="#25869a"/>
        <path d="M20 23V57M37 36V57M57 27V57M74 35V57M6 45L37 57 57 48 74 55 92 45" stroke="#123e58"/>
        <path transform=${`translate(${4 * pulse} 0)`} d="M42 37H52M46 42H50M39 48H49" stroke="#fff4be"/>
        ${glint(80, 23, 0.8)}`
    case 'floodbell':
      return svg`${sky('#09243a')}
        <circle cx="50" cy="32" r="24" fill="#175261" stroke="#cf8740"/>
        <circle cx="50" cy="32" r="21.5" stroke="#fff2b9" stroke-dasharray="1 5.75"/>
        <g transform=${`rotate(${-11 * pulse} 50 13)`}>
          <circle cx="50" cy="15" r="4" fill="currentColor"/>
          <path d="M30 42C39 34 31 17 50 17S61 34 70 42Z" fill="#c77a2e"/>
          <path d="M35 39Q39 16 51 19Q58 21 56 38Z" fill="currentColor" stroke="none"/>
          <path d="M42 29Q43 24 47 23" stroke="#fff6cf" stroke-width="3"/>
          <path d="M36 34Q50 31 64 34" stroke="#864531"/>
          <ellipse cx="50" cy="42" rx="20" ry="4" stroke="#ffe49f" fill="#663330"/>
          <g transform=${`rotate(${40 * pulse} 50 41)`}>
            <path d="M50 42V50" stroke="currentColor" stroke-width="3"/>
            <circle cx="50" cy="51" r="4.5" fill="#ffa445"/>
          </g>
        </g>
        ${glint(16, 22)}${glint(83, 38)}
        <path d="M17 32Q14 38 20 43M79 19Q85 22 84 29" stroke="currentColor"/>`
    case 'eightings':
      return svg`${sky('#582e52')}
        <circle cx="47" cy="29" r="18" fill="currentColor" stroke="none"/>
        <path d="M30 29H65M32 34H64" stroke="#d95b66"/>
        <path d="M6 27L21 21 44 38 65 28 77 32 94 20V44H6Z" fill="#b85659" stroke="none"/>
        <path d="M6 36L23 30 42 42 62 36 89 30 94 36V47Q94 58 80 58H18Q6 58 6 46Z" fill="#43305c"/>
        <path d="M30 45H62M41 50H56M25 53H35" stroke="#65daca"/>
        <path d="M67 47Q75 30 70 21" stroke-width="4"/>
        <g transform=${`rotate(${8 * sway} 70 22)`} fill="#111a29" stroke-width="1">
          <path d="M70 22Q61 10 55 19Q62 17 70 22Q58 18 56 30Q63 23 70 22Q63 30 67 35Q69 25 70 22Q82 25 82 33Q87 23 70 22Q83 22 88 19Q79 14 70 22Q77 12 84 12Q70 9 70 22"/>
        </g>
        ${glint(18, 17, 1 + 0.2 * pulse)}${glint(80, 42, 0.75)}`
    case 'foldwater':
      return svg`${sky('#54223f')}
        <path d="M10 13H90M10 51H90" stroke="#fff0b3" stroke-width="5"/>
        <path d="M10 13H90M10 51H90" stroke="#ee5463" stroke-width="5" stroke-dasharray="6 7" stroke-linecap="butt"/>
        <g fill="#f8b063">
          <path d="M15 47L20 29H29L33 47ZM67 47L71 29H80L85 47Z"/>
        </g>
        <path d=${`M23 32C41 ${8 + 9 * sway} 59 ${56 - 9 * sway} 77 32`} stroke="currentColor" stroke-width="9"/>
        <path d=${`M23 31C41 ${7 + 9 * sway} 59 ${55 - 9 * sway} 77 31`} stroke="#fffee0" stroke-width="3" stroke-dasharray="3 8" stroke-dashoffset=${-tick * 2.75}/>
        ${[23, 77].map(
          (x, i) => svg`<g transform=${`translate(${x} 32) rotate(${(i ? -1 : 1) * tick * 11.25})`}>
          <circle r="12" fill="#fffcce"/>
          <path d="M-10 0Q-5-6 0 0Q5 6 10 0M0-10Q6-5 0 0Q-6 5 0 10" stroke=${i ? '#1ebaae' : '#fa526a'} stroke-width="4"/>
          <circle r="3" fill="#feb668"/>
        </g>`,
        )}`
    case 'beaconrock':
      return svg`${sky('#104356')}
        <path d="M78 9A10 10 0 1 0 88 20Q76 23 78 9Z" fill="#fff8c4" stroke="none"/>
        <path d=${`M36 18L92 ${16 + 7 * sway}V${32 + 7 * sway}Z`} fill="currentColor" opacity="0.65" stroke="none"/>
        <path d="M6 41L19 31 42 45 67 34 94 43V47Q94 58 82 58H18Q6 58 6 46Z" fill="#21727b"/>
        <path d="M15 48L32 39 52 42 65 50Z" fill="#172336"/>
        <path d="M27 44L31 22H41L45 44Z" fill="#fff4c9"/>
        <path d="M30 26L42 31 43 38 29 33Z" fill="#e84f3c" stroke="none"/>
        <path d="M30 22V15H42V22Z" fill="#ffdf77"/>
        <path d="M26 15L36 8 46 15ZM26 23H46" fill="#fa6845"/>
        <path d="M59 44H86L81 49H65ZM74 43V27" fill="#132439"/>
        <path d="M72 29L61 41H72Z" fill="currentColor"/>
        <path d="M13 51Q20 47 27 51T41 51T55 51T69 51T83 51" stroke="#96efe2"/>
        ${glint(16, 20, 0.65)}`
    case 'slatequarry':
      return svg`${sky('#ffdfa2')}
        <circle cx="76" cy="21" r="12" fill="#fd8245" stroke="none"/>
        <path d="M6 20H14L23 27H35L47 41 76 38 87 28H94V47Q94 58 82 58H18Q6 58 6 46Z" fill="#ab6851" stroke="none"/>
        <path d="M7 48L35 45 67 48 81 39 93 44Q93 58 80 58H18Q9 58 7 48Z" fill="#434353"/>
        <g transform=${`rotate(${8 * sway} 40 38)`} fill="currentColor">
          <path d="M34 33L54 11 65 13 81 32 75 35 59 19 41 40Z"/>
          <path d="M72 29L84 33 76 43 63 39Z"/>
          <path d="M68 40L72 36M73 41L77 37"/>
          <circle cx="59" cy="16" r="3" fill="#31333c"/>
        </g>
        <path d="M13 31H23V21H39L47 34V43H13Z" fill="currentColor"/>
        <path d="M27 25H37L41 32H27Z" fill="#346272"/>
        <path d="M17 36H23M34 36H42"/>
        <rect x="12" y="43" width="40" height="11" rx="6" fill="#202636"/>
        <path d="M18 48.5H48" stroke="currentColor" stroke-width="5" stroke-dasharray="0.1 8"/>`
    case 'facets':
      return svg`${sky('#14374a')}
        <path d="M19 49V30Q19 19 30 19H64Q76 19 76 33H66Q66 29 62 29H32Q29 29 29 32V49Z" fill="#8eafc2"/>
        <path d="M22 44V31Q22 22 30 22H62Q71 22 72 28" stroke="#fff9e0" stroke-width="3"/>
        <rect x="12" y="45" width="24" height="7" rx="3" fill="#dee8f4"/>
        <rect x="63" y="32" width="16" height="5" rx="2" fill="#dee8f4"/>
        <circle cx="43" cy="24" r="16" fill="#fbe5ad"/>
        <path d="M32 20L37 13H49L54 20 43 35Z" fill="currentColor"/>
        <path d="M32 20H54L43 35 40 20 37 13M49 13L46 20 43 35" fill="#1aada2" stroke-width="1.3"/>
        <path d="M36 18L39 15H43" stroke="#fff"/>
        <ellipse cx="71" cy="53" rx="15" ry="2.6" stroke="#429a9e"/>
        <path transform=${`translate(71 ${40 + 11 * (((tick + 5) % 8) / 8) ** 2})`} d="M0-4Q9 6 0 6Q-9 6 0-4Z" fill="currentColor"/>
        ${glint(56, 15)}${glint(85, 28, 0.8)}`
    case 'windover':
      return svg`${sky('#a6ddd1')}
        <circle cx="29" cy="24" r="12" fill="#ffcf6d" stroke="none"/>
        <path d="M9 24H18Q23 17 29 24H35M38 16H46" stroke="#fff7d8" stroke-width="3"/>
        <path d="M6 40Q19 34 33 40T61 40T94 40V47Q94 58 82 58H18Q6 58 6 46Z" fill="#278095"/>
        <path d="M21 45H37M40 51H62M75 47H83" stroke="#fff5cc"/>
        <path d="M6 46L38 45 57 58H18Q8 58 6 46Z" fill="#bc6642"/>
        <path d="M11 51H44M16 56H50M31 46V38M10 47V39M9 39H32" stroke="#4c3732"/>
        <path d=${`M31 39Q50 33 ${66 + 5 * sway} ${24 + 3 * pulse}`}/>
        <g transform=${`translate(${66 + 5 * sway} ${24 + 3 * pulse}) rotate(${18 + 8 * sway})`}>
          <path d="M0 15Q-2 26 11 21T19 25" stroke="#a84033"/>
          <path d="M0-15L14-3 0 16-14-3Z" fill="#fff7c7"/>
          <path d="M0-15L14-3H0V16L-14-3H0Z" fill="#ff5d3b"/>
          <circle cy="-3" r="3" fill="currentColor"/>
        </g>`
    case 'mouthriver':
      return svg`${sky('#581a38')}
        <path d="M8 13Q30 31 50 7Q71 30 92 13M13 51Q50 60 87 51" stroke="currentColor"/>
        <g transform=${`translate(50 33) scale(1 ${0.86 + 0.22 * pulse})`}>
          <path d="M-31-2Q-10-24 0-15Q11-24 31-2C22 1 21 20 0 20S-21 1-31-2Z" fill="#fe5c64"/>
          <path d="M-23-2Q0-12 23-2Q13 14 0 14Q-13 14-23-2Z" fill="#330f2d"/>
          <path d="M-21-2Q0-11 21-2Q0 6-21-2" fill="#fff9db" stroke="none"/>
          <path d="M-10 10Q0 5 10 10Q0 16-10 10" fill="#ff778a" stroke="none"/>
          <path d="M-16-10L-10-13M-5 17H2" stroke="#ffd8c3"/>
        </g>
        ${glint(15, 27)}${glint(85, 36)}`
    case 'mangrove':
      return svg`${sky('#503069')}
        <circle cx="69" cy="27" r="15" fill="#ffbf82" stroke="none"/>
        <path d="M6 35L21 29 45 34 58 30 74 34 94 29V48H6Z" fill="#191e46" stroke="none"/>
        <path d="M6 39H94V46Q94 58 81 58H19Q6 58 6 46Z" fill="#1c5262"/>
        <path d="M60 43H83M65 47H74" stroke="#ffaa94"/>
        <path d="M17 53H31M38 49H54M55 54H66" stroke="currentColor"/>
        <g transform=${`rotate(${6 * sway} 39 42)`}>
          <path d="M26 48Q28 41 39 39Q47 40 51 46M34 47L39 39 43 46M39 39Q38 29 48 24M40 32Q27 34 24 25M41 28L37 20" stroke="#ef865f" stroke-width="3"/>
          <path d="M26 29Q12 28 13 17Q26 16 26 29Q25 17 34 18Q36 28 26 29" fill="currentColor"/>
          <path d="M38 22Q25 21 25 10Q37 9 38 22Q37 10 49 10Q49 21 38 22" fill="#cced72"/>
          <path d="M46 28Q39 17 53 14L51 22Q55 16 64 21Q59 31 46 28" fill="currentColor"/>
          <circle cx="47" cy="26" r="4" fill="#ffac79"/>
        </g>
        ${glint(84, 15, 0.8)}`
    case 'cavern':
      return svg`${sky('#21605c')}
        <path d="M6 26L14 14 20 28 29 6 41 14 48 6 58 14 68 6 80 23 85 16 94 26V15Q94 6 82 6H18Q6 6 6 17Z" fill="#0c2436" stroke="#71949a"/>
        <path d="M6 42L22 53 29 45 38 51 44 44 53 53 70 46 75 51 94 38V47Q94 58 82 58H18Q6 58 6 46Z" fill="#0c2436"/>
        <path d="M23 40V49M13 31H22L33 24V45L22 38H13Z" fill="#ef9752"/>
        <ellipse cx="33" cy="34.5" rx="4" ry="11" fill="#6a3440" stroke="#ffe6ab"/>
        <path transform=${`translate(${3 * pulse} 0)`} d="M42 30Q46 34 42 39M48 26Q54 34 48 42" stroke="#ffcf74"/>
        <g transform=${`rotate(${10 * sway} 65 6)`}>
          <path d="M65 6V19" stroke="#ffc184" stroke-width="3"/>
          <rect x="56" y="17" width="18" height="25" rx="9" fill="currentColor" stroke-width="3"/>
          <path d="M61 24H69M61 29H69M61 34H69"/>
          <path d="M53 29V33A12 12 0 0 0 77 33V29" stroke="#ffc184"/>
        </g>`
    case 'threeweirs':
      return svg`${sky('#123442')}
        <path d="M6 33Q12 27 11 10Q32 27 50 6Q68 27 89 10Q88 28 94 33V16Q94 6 82 6H18Q6 6 6 16Z" fill="#bf2448" stroke="currentColor"/>
        <path d="M12 48L88 48M17 54H83" stroke="#d57144"/>
        ${reel(23, 35, tick * 15, '#59efd9')}
        ${reel(77, 35, tick * 22.5, 'currentColor')}
        ${reel(50, 31, -tick * 7.5, '#ff6776')}
        ${glint(50, 12, 0.7)}${glint(50, 51, 0.8)}`
    case 'opalfall':
      return svg`${sky('#332050')}
        <path d="M26 10Q6 10 12 36L22 43M74 10Q94 10 88 36L78 43" stroke="#d380fa" stroke-width="3"/>
        ${['#ff83b2', 'currentColor', '#ffd675'].map(
          (fill, i) => svg`<g transform=${`translate(${27 + i * 23} ${i === 1 ? 19 : 26})`}>
          <circle r="10" fill="#7963aa" stroke=${fill}/>
          <circle r="7" fill=${fill}/>
          <path d="M-4-1Q-3-4 0-4" stroke="#fff"/>
        </g>`,
        )}
        <path d="M22 43L41 51M78 43L59 51" stroke-width="10"/>
        <path d="M22 43L41 51M78 43L59 51" stroke="#d4baff" stroke-width="6"/>
        <path d="M22 42L41 50M78 42L59 50" stroke="currentColor"/>
        <g transform=${`translate(${50 + 10 * sway} ${40 + 4 * pulse})`}>
          <circle r="6" fill="#9ec8ff"/>
          <circle cx="-1.5" cy="-2" r="2.5" stroke="none" fill="white"/>
        </g>`
    case 'fourotters':
      return svg`${sky('#32234d')}
        ${glint(15, 21)}${glint(80, 45)}
        <g transform=${`translate(81 ${19 + 3 * sway}) rotate(-30)`}>
          <circle r="6" fill="#b07ee4"/>
          <ellipse rx="10" ry="2.5" stroke="#ffe7ee"/>
        </g>
        <g transform=${`rotate(${8 * sway} 47 32)`}>
          <circle cx="47" cy="32" r="23" stroke="currentColor" stroke-width="3" fill="#23365b"/>
          <rect x="20" y="27" width="7" height="15" rx="3" fill="currentColor"/>
          <rect x="67" y="27" width="7" height="15" rx="3" fill="currentColor"/>
          <path d="M32 19Q36 14 43 14" stroke="#f8fff2" stroke-width="3"/>
          <circle cx="33" cy="25" r="5" fill="#f69c65"/>
          <circle cx="61" cy="25" r="5" fill="#f69c65"/>
          <ellipse cx="47" cy="35" rx="18" ry="16" fill="#c67c46"/>
          <path d="M30 38Q37 31 47 36Q57 31 64 38Q60 51 47 51Q34 51 30 38" fill="#ffe5ac" stroke="none"/>
          <path d="M38 30V31M56 30V31" stroke-width="4"/>
          <path d="M44 34H50Q47 40 44 34M47 37Q43 42 41 38M47 37Q51 42 53 38" fill="#16192e"/>
          <path d="M36 38L28 36M36 41L29 43M58 38L66 36M58 41L65 43" stroke-width="1.6"/>
        </g>`
    case 'wildrice':
      return svg`${sky('#25716f')}
        <path d="M20 31H10L15 39H26M80 31H90L85 39H74M29 50V55H38V50M62 50V55H71V50" fill="#92503b"/>
        <path d="M18 29H82L77 48Q76 52 70 52H30Q24 52 23 48Z" fill="#fff1c5"/>
        <path d="M43 21V14H57V21" stroke="#562f29" stroke-width="5"/>
        <path d="M18 28C22 15 78 15 82 28Z" fill="#ff7135"/>
        <path d="M31 24Q38 21 47 21" stroke="#fffccf"/>
        <path d="M17 29H83" stroke-width="4"/>
        <rect x="41" y="33" width="18" height="15" rx="4" fill="#86422c"/>
        <rect x="45" y="37" width="10" height="7" rx="2" stroke="none" fill="currentColor"/>
        <path d="M27 42L32 48 37 42M63 42L68 48 73 42" stroke="#248d78" stroke-width="2.6"/>
        <path d="M29 35L35 41M35 35L29 41M65 35L71 41M71 35L65 41" stroke="#ef692d" stroke-width="5"/>
        <path d="M32 38h.1M68 38h.1" stroke="#ffe580" stroke-width="4"/>
        <path transform=${`translate(0 ${2 * pulse})`} d="M30 18Q33 15 29 13T29 9M70 18Q74 15 70 13T70 9" stroke="#e1fff4" stroke-width="3"/>
        ${glint(15, 19, 0.65)}${glint(85, 18, 0.75)}`
    default:
      return svg`${sky('#16334a')}
        <circle cx="64" cy=${29 - 4 * sway} r="14" fill="currentColor"/>
        <path d="M6 39L34 13 58 40 77 25 94 40V47Q94 58 82 58H18Q6 58 6 46Z" fill="#387884"/>
        <path d="M21 25L34 13 46 27 35 23 29 28Z" fill="#fcffeb"/>
        <path d="M13 42Q23 36 32 42T50 42T68 42T86 42M24 50Q33 44 42 50T60 50T78 50" stroke="currentColor" stroke-width="3"/>`
  }
}

export function medallion(id: string, tick: number, color: string) {
  return html`<svg width="76px" height="50px" viewBox="0 0 100 64" style="display:block;pointer-events:none"
      color=${color} aria-hidden="true" focusable="false" fill="none" stroke="#14172a" stroke-width="2.3"
      stroke-linejoin="round" stroke-linecap="round">
    <rect x="1" y="2" width="98" height="61" rx="15" fill="#88623d" stroke="#090e16"/>
    <rect x="2" y="2" width="96" height="59" rx="14" fill="currentColor" stroke="#fcdfac" stroke-width="1.3"/>
    ${scene(id, ((tick % 16) + 16) % 16)}
    <rect x="5" y="5" width="90" height="54" rx="11" stroke-width="2"/>
    <path d="M6 9Q9 3 17 3H32M37 3H41" stroke="#fff8d5" stroke-width="1.8"/>
  </svg>`
}
