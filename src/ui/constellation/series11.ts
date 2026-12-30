import { html } from 'lit'
import type { Surface } from '@waterfallsim/studio/ui/constellation/surface'

// In the compact host a rotary or rail shares one row with its five sockets.
// Reserve the entire row even at widths where two unmapped controls would fit.
export const series: Record<string, Surface> = {
  lockstep: p => html`
    <section class="s11-lodge">
      <style>
        .s11-lodge {
          --hull:#122e29; --light:#ffdfa4; --seam:#826446; --letter:monospace; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:6px;
          background:linear-gradient(165deg,#23483d,#132e29 32%,#0d211f 80%,#32221a); padding:5px;
        }
        .s11-sign {display:flex; align-items:center; flex-wrap:wrap; gap:5px; padding:5px 3px 8px;
          border-bottom:3px double var(--seam); color:var(--light)}
        .s11-sign > svg {flex:0 1 36px; min-width:0}
        .s11-sign .instrument-name {flex:1 1 120px; font:700 clamp(19px,5cqi,27px)/1 Georgia,serif;
          text-shadow:0 2px #1a140b; overflow-wrap:anywhere}
        .s11-itinerary {display:flex; flex-wrap:wrap; gap:6px; align-items:center}
        .s11-itinerary > div {flex:2 1 320px; min-width:0}
        .s11-itinerary > div + div {flex:1 1 155px; --accent:#94ebcb; --light:#beffdf; --seam:#407465}
        .s11-stage {background:repeating-linear-gradient(90deg,#ca995b 0 1px,transparent 1px 6.25%) top/100% 4px no-repeat,
          linear-gradient(#683d26,#39231b); padding:8px 4px 4px; --hull:#32201a; --seam:#a27448}
        .s11-ticket {display:flex; flex-wrap:wrap; gap:6px; align-items:center; border-top:1px dashed #bd915b; padding-top:6px}
        .s11-ticket > nav {min-width:0; flex:1 1 245px}
        @container (max-width:340px) { .s11-lodge .cluster:has(parameter-routes) {grid-template-columns:minmax(0,1fr)} }
      </style>
      <div class="s11-sign">
        <svg aria-hidden="true" viewBox="0 0 42 27" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M1 24 16 4l8 11 6-8 11 17M9 13l5-1 3 3 4-4M4 25h34"/>
          <circle cx="36" cy="4" r="3" fill="currentColor" stroke="none"/>
        </svg>
        ${p.name}${p.power}
      </div>
      ${p.notice}
      <div class="s11-itinerary">
        <div role="group" aria-label="Stage range">${p.dials('first count', 'dial')}</div>
        <div>${p.dials('grid')}</div>
      </div>
      ${p.art}
      ${p.dials('direction seed')}
      <div class="s11-stage" role="group" aria-label="Stage output">${p.dials('target transpose gate')}</div>
      ${p.inlet}${p.performance}${p.outlets}
      <div class="s11-ticket">${p.brand}${p.programs}</div>
    </section>`,

  facets: p => html`
    <section class="s11-taps">
      <style>
        .s11-taps {
          --hull:#10313a; --light:#ccfff5; --seam:#497b80; --letter:system-ui; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:7px; padding:6px;
          background:linear-gradient(115deg,#264b51,#0e252d 38%,#15353d 70%,#133035);
        }
        .s11-jewels {display:flex; flex-wrap:wrap; align-items:center; gap:5px 10px; padding:5px 3px 10px;
          background:linear-gradient(#f2efe1,#567886 52%,#11252d 54%,#95b4b4) bottom/100% 5px no-repeat}
        .s11-jewels .instrument-name {font:italic 700 clamp(21px,5.5cqi,33px)/1.1 Georgia,serif;
          flex:1 1 140px; letter-spacing:-.04em; color:#fff3d5; overflow-wrap:anywhere}
        .s11-jewels .instrument-name::before {content:""; display:inline-block; inline-size:.51em;
          aspect-ratio:1; margin:0 .45em .06em .16em; transform:rotate(45deg);
          background:conic-gradient(#fa9b93 25%,#91a6fe 0 50%,#fbc566 0 75%,var(--accent) 0); outline:1px solid #ffeed5}
        .s11-valves {display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr)); gap:6px}
        .s11-valves .cluster {grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr)); gap:6px}
        .s11-valves .cluster > :first-child {grid-column:1/-1}
        .s11-valves > div {border-top:3px solid var(--accent); padding-top:4px; --accent:#ffa3a1; --light:#ffdad1;
          --hull:#36232d; --seam:#87535b}
        .s11-valves > div + div {--accent:#a7beff; --light:#dee5ff; --hull:#1e2d49; --seam:#546893}
        .s11-finish {--accent:#ffcf74; --hull:#223337; --seam:#88724b; --light:#fff3cb}
        .s11-stamp {display:flex; flex-wrap:wrap; align-items:center; gap:8px}
        .s11-stamp .cluster {flex:1 1 225px; min-width:0}
        .s11-stamp .connections {flex:1 1 165px; min-width:0}
        @container (max-width:340px) { .s11-taps .cluster:has(parameter-routes) {grid-template-columns:minmax(0,1fr)} }
      </style>
      <div class="s11-jewels">${p.name}${p.brand}</div>
      <div class="s11-stamp">${p.power}${p.inlet}${p.dials('$level')}</div>
      ${p.notice}
      ${p.art}${p.outlets}
      ${p.programs}
      ${p.dials('transpose detune glide', 'dial')}
      ${p.dials('pulse saw color')}
      ${p.dials('topology')}
      <div class="s11-valves">
        <div role="group" aria-label="Filter A">${p.dials('filterA cutA resA', 'dial')}</div>
        <div role="group" aria-label="Filter B">${p.dials('filterB cutB resB', 'dial')}</div>
      </div>
      <div class="s11-finish" role="group" aria-label="Saturation and chorus">${p.dials('drive chorus speed')}</div>
      ${p.performance}
    </section>`,

  millwheel: p => html`
    <section class="s11-mill">
      <style>
        .s11-mill {
          --hull:#302022; --letter:system-ui; --legend:700 12px var(--letter); --seam:#805439; --light:#ffe2ae;
          display:grid; grid-template-columns:minmax(0,1fr); gap:5px; padding:5px;
          background:radial-gradient(ellipse at 50% 30%,#6a3520,#2b1e1f 64%,#181416);
        }
        .s11-foundry {display:flex; flex-wrap:wrap; gap:9px; align-items:center; padding:6px 0;
          background:repeating-linear-gradient(120deg,#e9a553 0 5px,#191415 5px 10px) left bottom/100% 3px no-repeat}
        .s11-foundry .instrument-name {flex:1 1 145px; font:900 clamp(16px,4.9cqi,27px)/1 system-ui;
          text-transform:uppercase; letter-spacing:-.035em; color:#ffd07a; text-shadow:1px 2px #180d11;
          overflow-wrap:anywhere}
        .s11-gear {display:flex; flex-wrap:wrap; align-items:center; gap:6px}
        .s11-gear > .cluster {flex:2 1 320px; min-width:0}
        .s11-gear > .cluster:last-child {flex:1 1 155px; --light:#ffc3ca; --accent:#ff8499; --seam:#98535f}
        .s11-pour {display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:5px 0; border-bottom:2px solid #98673d}
        .s11-pour .cluster {flex:1 1 320px; min-width:0; --hull:#23191d}
        .s11-pour > nav {flex:1 1 210px; min-width:0}
        .s11-feed {display:flex; flex-wrap:wrap; gap:7px; align-items:center}
        .s11-feed .connections {flex:1 1 195px; min-width:0}
        @container (max-width:340px) { .s11-mill .cluster:has(parameter-routes) {grid-template-columns:minmax(0,1fr)} }
      </style>
      <div class="s11-foundry">${p.power}${p.name}</div>
      ${p.notice}
      <div class="s11-feed">${p.inlet}${p.brand}</div>
      <div class="s11-gear" role="group" aria-label="Step timing">
        ${p.dials('division reset')}${p.dials('glide', 'dial')}
      </div>
      ${p.art}
      <div class="s11-pour">${p.dials('trim $level', 'rail')}${p.programs}</div>
      ${p.performance}${p.outlets}
    </section>`,

  fourshores: p => html`
    <section class="s11-sunset">
      <style>
        .s11-sunset {
          --hull:#0c343b; --light:#cbffec; --seam:#467d79; --letter:system-ui; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:7px; padding:0 4px 6px;
          background:linear-gradient(165deg,#663846 0,#1a4f53 15%,#0b3840 42%,#0e2533 95%);
        }
        .s11-postcard {display:flex; align-items:center; flex-wrap:wrap; justify-content:space-between; gap:5px;
          padding:13px 4px 5px; color:#fff2ce;
          background:linear-gradient(#ff8962 40%,transparent 40% 65%,#f3c772 65%) top/100% 7px no-repeat}
        .s11-postcard .instrument-name {flex:1 1 170px; font:italic 700 clamp(23px,6.8cqi,39px)/1.02 Georgia,serif;
          letter-spacing:-.035em; text-shadow:0 2px #8a4546,0 4px #122937; overflow-wrap:anywhere; text-wrap:balance}
        .s11-course {display:flex; flex-wrap:wrap; align-items:center; gap:7px; --accent:#ff956f; --light:#fff4d5}
        .s11-course .cluster {flex:1 1 145px; min-width:0}
        .s11-orbit {background:linear-gradient(90deg,#ff956f,#ffe69a 45%,#78edca) top/100% 3px no-repeat; padding-top:5px}
        .s11-lagoon {display:flex; flex-wrap:wrap; align-items:center; gap:7px; --hull:#0c2833; --accent:#ffac85; --light:#ffe4b3}
        .s11-lagoon > * {flex:2 1 290px; min-width:0}
        .s11-lagoon > .cluster {flex:1 1 160px}
        @container (max-width:340px) { .s11-sunset .cluster:has(parameter-routes) {grid-template-columns:minmax(0,1fr)} }
      </style>
      <div class="s11-postcard">${p.name}${p.brand}</div>
      ${p.notice}${p.inlet}
      <div class="s11-course">${p.power}${p.dials('path')}</div>
      ${p.art}
      <div class="s11-orbit" role="group" aria-label="Loop geometry">${p.dials('period reach', 'dial')}</div>
      ${p.programs}
      <div class="s11-lagoon" role="group" aria-label="Modulation sends">
        ${p.dials('$level', 'rail')}${p.outlets}
      </div>
      ${p.performance}
    </section>`,

  bloomtap: p => html`
    <section class="s11-bloom">
      <style>
        .s11-bloom {
          --hull:#241f29; --seam:#855263; --light:#ffe3ab; --letter:system-ui; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:7px; padding:7px 4px;
          background:radial-gradient(ellipse at 50% 32%,#523139,#261f29 58%,#171921);
        }
        .s11-ring {display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px;
          font:700 clamp(24px,7cqi,39px)/1.15 Georgia,serif; letter-spacing:-.055em; color:#ffe0ac}
        .s11-ring::before,.s11-ring::after {content:""; inline-size:.69em; aspect-ratio:1/2;
          background:repeating-radial-gradient(circle at right,#ff7798 0 1px,transparent 2px 5px,#ffbe62 6px 7px,transparent 8px 11px)}
        .s11-ring::after {transform:scaleX(-1)}
        .s11-pre {display:flex; flex-wrap:wrap; align-items:center; gap:8px}
        .s11-pre .cluster {flex:1 1 225px; min-width:0; --accent:#ff8291}
        .s11-pre .cluster + .cluster {flex-basis:155px}
        .s11-echo {display:flex; flex-wrap:wrap; align-items:center; gap:6px}
        .s11-echo .cluster {flex:1 1 155px; min-width:0; --accent:#ffcd71}
        .s11-echo .cluster:last-child {flex:2 1 320px; --accent:#ff8d74}
        .s11-return {display:flex; align-items:center; flex-wrap:wrap; gap:7px;
          background:linear-gradient(90deg,#ff7998,#ffa64c,#ffe9ae) top/100% 2px no-repeat; padding-top:7px}
        .s11-return .cluster {flex:2 1 320px; min-width:0}
        @container (max-width:340px) { .s11-bloom .cluster:has(parameter-routes) {grid-template-columns:minmax(0,1fr)} }
      </style>
      <div class="s11-ring">${p.name}</div>
      ${p.inlet}${p.notice}
      <div class="s11-pre">${p.power}${p.dials('drive', 'dial')}${p.dials('span')}</div>
      ${p.art}
      <div class="s11-echo" role="group" aria-label="Repeats">
        ${p.dials('repeat')}${p.dials('feedback wobble', 'dial')}
      </div>
      ${p.programs}
      <div class="s11-return" role="group" aria-label="Echo output">${p.dials('cutoff $level')}${p.brand}</div>
      ${p.outlets}${p.performance}
    </section>`,

  sluice: p => html`
    <section class="s11-splice">
      <style>
        .s11-splice {
          --hull:#101f2b; --seam:#315a73; --light:#a7e4ff; --letter:monospace; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:5px; padding:5px;
          background:linear-gradient(90deg,#122b3a,#111c27 65%,#102533);
        }
        .s11-buffer {display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding-bottom:6px}
        .s11-buffer .instrument-name {font:900 clamp(21px,6cqi,35px)/1 system-ui; letter-spacing:.095em;
          text-transform:uppercase; color:#d7f4ff; padding:3px 8px 4px 22px;
          background:repeating-linear-gradient(90deg,var(--accent) 0 3px,transparent 3px 6px) left/15px 100% no-repeat}
        .s11-buffer .cluster {flex:1 1 320px; min-width:0}
        .s11-bus {display:flex; flex-wrap:wrap; gap:7px; align-items:center}
        .s11-bus .connections {flex:2 1 260px; min-width:0}
        .s11-join {--accent:#72ead4; --light:#c6fff3; --seam:#368887; padding:5px 0 3px;
          background:repeating-linear-gradient(90deg,var(--accent) 0 3px,transparent 3px 6.25%) top/100% 3px no-repeat}
        .s11-fills {display:flex; flex-wrap:wrap; gap:5px; align-items:center; --accent:#aeacff; --light:#dedaff; --seam:#645c9d}
        .s11-fills:not(:has(.cluster)) {display:contents}
        .s11-fills .cluster {flex:1 1 250px; min-width:0}
        .s11-fills .cluster:first-child {--accent:#64caff; --light:#bdedff; --seam:#315a73}
        .s11-send {display:flex; align-items:center; justify-content:space-between; gap:5px; flex-wrap:wrap}
        .s11-send .cluster {flex:1 1 225px; min-width:0}
        @container (max-width:340px) { .s11-splice .cluster:has(parameter-routes) {grid-template-columns:minmax(0,1fr)} }
      </style>
      <div class="s11-buffer">${p.name}${p.dials('bars steps')}</div>
      <div class="s11-bus">${p.inlet}${p.power}</div>
      ${p.notice}${p.art}
      <div class="s11-join">${p.dials('edge morph')}</div>
      <div class="s11-fills">${p.dials('divide alternate')}${p.dials('chance seed', 'dial')}</div>
      <div class="s11-send">${p.brand}${p.dials('$level')}</div>
      ${p.programs}${p.performance}${p.outlets}
    </section>`,

  luckycrate: p => html`
    <section class="s11-crate">
      <style>
        .s11-crate {
          --hull:#142832; --seam:#42656f; --light:#b8f7dc; --letter:system-ui; --legend:700 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:7px; padding:6px 4px;
          background:linear-gradient(155deg,#302939,#142632 24%,#102630 80%,#1d1929);
        }
        .s11-sleeves {display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding:0 2px 10px;
          background:linear-gradient(90deg,#ff996c 25%,#ffc663 25% 50%,#8de2d0 50% 75%,#a8afff 75%) bottom/100% 4px no-repeat}
        .s11-sleeves .instrument-name {flex:1 1 140px; font:italic 900 clamp(21px,6.8cqi,36px)/1.03 system-ui;
          letter-spacing:-.055em; color:#ffae81; text-shadow:1px 2px #9d5039,3px 4px #111420; overflow-wrap:anywhere}
        .s11-sleeves .instrument-name::before {content:""; display:inline-block; inline-size:.84em; aspect-ratio:1;
          border-radius:50%; margin:0 .26em -.04em 0; box-shadow:0 0 0 1px #86b2ba;
          background:radial-gradient(circle,#151a24 8%,#ff966b 10% 37%,transparent 38%),
            repeating-radial-gradient(circle,#10191f 0 2px,#405261 2px 3px)}
        .s11-strikes {display:flex; align-items:center; flex-wrap:wrap; gap:6px}
        .s11-strikes > .cluster {flex:2 1 320px; min-width:0; --accent:#ff976d; --light:#ffdaa5; --seam:#945b44}
        .s11-strikes > .cluster + .cluster {flex:1 1 155px; --accent:#a7b5ff; --light:#dadfff; --seam:#636c9d}
        .s11-label {display:flex; flex-wrap:wrap; align-items:center; gap:8px}
        .s11-label > nav {flex:1 1 275px; min-width:0}
        @container (max-width:340px) { .s11-crate .cluster:has(parameter-routes) {grid-template-columns:minmax(0,1fr)} }
      </style>
      <div class="s11-sleeves">${p.name}${p.power}</div>
      ${p.notice}
      <div class="s11-label">${p.programs}${p.brand}</div>
      ${p.inlet}${p.art}
      <div class="s11-strikes" role="group" aria-label="All pads">
        ${p.dials('velocity accent', 'rail')}${p.dials('gate', 'dial')}
      </div>
      ${p.performance}${p.outlets}
    </section>`,
}
