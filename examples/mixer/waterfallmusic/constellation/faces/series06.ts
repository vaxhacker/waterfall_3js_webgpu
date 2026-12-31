import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  forklight: p => html`
    <section class="s06fiesta" style="--accent:#75efcc;--light:#fff1bc;--hull:#063f43;--seam:#408880;
      --letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:6px;
      background:radial-gradient(ellipse at 50% 0,#237d70,transparent 44%),linear-gradient(#093c41,#03282e)">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding-inline:4px">
        ${p.brand}
        <div aria-hidden="true" style="flex:1 1 0;padding-block:4px;
          background:radial-gradient(circle,#ffdf8d 1px,#723b21 2px,transparent 3px) center / 14px 100%"></div>
        ${p.power}
      </div>
      <div style="background:linear-gradient(#b64338,#852327);border-block:3px double #ffce78;
        border-radius:50% 50% 8px 8px / 42% 42% 8px 8px;box-shadow:0 3px 0 #092a30,inset 0 2px #ff906660;
        padding:10px 6px 6px;text-align:center;font:italic 900 clamp(21px,7cqi,31px)/1.12 Georgia,serif;
        color:#fff1b7;letter-spacing:.01em;text-shadow:0 2px #5f151a,0 3px #40151a;overflow-wrap:anywhere">
        ${p.name}
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.art}
      ${p.programs}
      <div style="background:linear-gradient(#041f24,#082e34);padding:6px;border-block:1px solid #368981">
        ${p.performance}
      </div>
      ${p.outlets}
    </section>`,

  floodbell: p => html`
    <style>
      .s06belfry:has([data-bell-single]) .channel:has([data-key=wheel],[data-key=depth]) {display:none}
    </style>
    <section class="s06belfry" style="--hull:#102737;--accent:#ffd17b;--light:#ffe6b5;--seam:#856744;
      --letter:Georgia,serif;--legend:bold 13px var(--letter);padding:5px;
      background:radial-gradient(ellipse at 50% 5%,#285068,transparent 33%),linear-gradient(#091929,#123441 55%,#0e222a)">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:4px 3px 9px">
        <div style="flex:1 1 134px;min-width:0;text-align:center">
          <svg aria-hidden="true" viewBox="0 0 176 15" style="display:block;width:min(100%,185px);margin:auto">
            <path fill="#dcad63" d="M0 11L74 9L84 10ZM176 11L102 9L92 10ZM88 0L90 7L96 8L90 10L88 15L86 10L80 8L86 7Z"/>
            <path fill="#ffedbe" d="M66 6l2 -2l2 2l-2 2ZM106 6l2 -2l2 2l-2 2Z"/>
          </svg>
          <div style="display:block;font:700 clamp(19px,5.5cqi,28px)/1.1 Georgia,serif;
            color:var(--light);letter-spacing:.015em;text-shadow:0 2px #060e17;text-wrap:balance;
            overflow-wrap:anywhere">${p.name}</div>
        </div>
        ${p.power}
      </div>
      ${p.inlet}${p.notice}
      ${p.art}
      ${p.performance}
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 0">
        <div role="group" aria-label="Strike and harmonics" style="min-width:0;flex:1 1 182px">
          ${p.dials('pattern spread transpose', 'dial')}
        </div>
        <div role="group" aria-label="Bell envelope" style="min-width:0;flex:2 1 225px;
          background:linear-gradient(135deg,#261e1c,#5c3a2a 65%,#34201a);padding:5px;
          border-block:3px double #ba8c53;--hull:#432b22">
          ${p.dials('attack decay', 'slide')}
        </div>
      </div>
      ${p.programs}
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:7px 0">
        <div role="group" aria-label="Harmonic wheel and pitch bend" style="min-width:0;flex:3 1 260px;
          --hull:#123339;--light:#b5ffeb;--accent:#82e4d0;--seam:#416674">
          ${p.dials('wheel depth bend span', 'rail')}
        </div>
        <div style="flex:1 1 157px;min-width:0;text-align:center">
          ${p.dials('$level', 'dial')}
          <div style="display:flex;justify-content:center;padding-top:6px">${p.brand}</div>
        </div>
      </div>
      ${p.outlets}
    </section>`,

  spillway: p => html`
    <section class="s06drive" style="--hull:#26182d;--seam:#98546a;--light:#ffe3ae;--accent:#ffb773;
      --letter:system-ui,sans-serif;--legend:700 12px var(--letter);
      background:linear-gradient(155deg,#4f2441,#21152f 42%,#131629);padding:5px;
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;
        padding:7px 4px 10px;background:linear-gradient(90deg,#ec6e77,#ffb068 45%,transparent) bottom / 100% 2px no-repeat">
        <div style="flex:1 1 152px;min-width:0;overflow-wrap:anywhere;font:italic 900 clamp(19px,5.1cqi,30px)/1 system-ui;
          text-wrap:balance;text-transform:uppercase;color:#ffeccc;letter-spacing:-.035em;
          text-shadow:1px 2px #d13455,2px 4px #421c3b,0 0 11px #f9497b81">${p.name}</div>
        ${p.power}
      </div>
      ${p.notice}
      <div style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center">
        <div style="min-width:0;flex:1 1 170px">${p.inlet}</div>
        <div role="group" aria-label="Echo loop" style="min-width:0;flex:2 1 274px">
          ${p.dials('repeat feedback', 'dial')}
        </div>
      </div>
      ${p.art}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:7px;align-items:center">
        <div role="group" aria-label="Splice and gate">
          ${p.dials('edge soften', 'slide')}
        </div>
        <div role="group" aria-label="Echo filters" style="--hull:#152432;--light:#a5ffe8;--accent:#76e3ca;--seam:#42787b">
          ${p.dials('lowCut highCut', 'dial')}
        </div>
      </div>
      ${p.performance}
      <div style="padding-block:11px;
        background:radial-gradient(ellipse,#ebbb79 1.8px,transparent 2.6px) center top / 13px 7px repeat-x,
        radial-gradient(ellipse,#ebbb79 1.8px,transparent 2.6px) center bottom / 13px 7px repeat-x,#160f20">
        ${p.programs}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;--hull:#282039">
        <div role="group" aria-label="Sidechain dynamics" style="min-width:0;flex:3 1 302px;display:grid;
          grid-template-columns:minmax(0,1fr);gap:5px;--light:#ffd4d9;--accent:#ff949e">
          ${p.dials('duck')}
          ${p.dials('threshold ratio', 'slide')}
          ${p.dials('attack release', 'dial')}
        </div>
        <div style="min-width:0;flex:1 1 157px;--light:#a5ffe8;--accent:#76e3ca;--hull:#152432">
          ${p.dials('$level', 'rail')}
          <div style="display:flex;justify-content:center;padding-top:8px">${p.brand}</div>
        </div>
      </div>
      ${p.outlets}
    </section>`,

  compassrose: p => html`
    <section class="s06royale" style="--hull:#07312f;--accent:#f6cc78;--light:#ffeebd;--seam:#9c8052;
      --letter:Georgia,serif;--legend:bold 13px var(--letter);padding:4px;
      background:repeating-linear-gradient(55deg,#c2fcdf05 0 1px,transparent 1px 4px),
        radial-gradient(ellipse at 50% 24%,#125647,#062429 72%)">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:7px;padding:5px">
        ${p.brand}
        <svg viewBox="0 0 94 28" aria-hidden="true" style="width:20%;max-width:88px;flex:1 1 0">
          <path d="M2 14H35M59 14H92" stroke="#c89d55"/>
          <path fill="#f9ba75" d="M47 0L50 11L61 14L50 17L47 28L44 17L33 14L44 11Z"/>
          <path fill="#a0e9d8" d="M39 6L47 12L55 6L49 14L55 22L47 16L39 22L45 14Z"/>
          <circle cx="47" cy="14" r="2.4" fill="#ae4243" stroke="#ffe4aa"/>
        </svg>
        ${p.power}
      </div>
      <div style="padding:5px 4px 10px;text-align:center;font:small-caps 700 clamp(19px,5.6cqi,30px)/1.12 Georgia,serif;
        text-wrap:balance;letter-spacing:.04em;color:#ffdf9b;text-shadow:0 1px #815228,0 3px #021c1f;
        overflow-wrap:anywhere">${p.name}</div>
      ${p.inlet}${p.notice}${p.art}${p.performance}
      <div role="group" aria-label="Output depth and destinations"
        style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:10px 4px">
        <div style="min-width:0;flex:1 1 158px;--hull:#351e24;--seam:#a27153;
          padding-block:5px;border-block:3px double #c8995e">
          ${p.dials('$level', 'dial')}
        </div>
        <div style="min-width:0;flex:2 1 254px;--accent:#7fe7cd;--light:#c7ffeb;--seam:#466f64">
          ${p.outlets}
        </div>
      </div>
      ${p.programs}
    </section>`,

  cairn: p => html`
    <section class="s06cairn" style="--hull:#192326;--accent:#b7e781;--light:#e1fcbd;--seam:#435957;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);
      background:linear-gradient(135deg,#303f40,#141d21 40%,#172324);
      display:grid;grid-template-columns:minmax(0,1fr);gap:9px;padding:7px">
      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center">
        <svg aria-hidden="true" viewBox="0 0 50 40" style="width:13%;max-width:46px">
          <path fill="#b8e780" d="M20 6L25 1H31L35 6L32 9H21Z"/>
          <path fill="#61d9c6" d="M11 14L19 10L31 11L36 16L33 18H13Z"/>
          <path fill="#f8be71" d="M10 23L17 20L39 19L44 24L39 27L14 28Z"/>
          <path fill="#bfadff" d="M2 35L11 30L39 29L48 35L43 39H5Z"/>
        </svg>
        <div style="min-width:0;flex:1 1 90px;font:900 clamp(19px,6.8cqi,32px)/1 system-ui;
          letter-spacing:.12em;color:#e5efde;text-transform:uppercase;overflow-wrap:anywhere">${p.name}</div>
        ${p.power}
      </div>
      ${p.programs}
      ${p.notice}${p.inlet}
      <div role="group" aria-label="Snapshot recall" style="border-inline-start:4px solid #b8e780;padding-inline-start:4px">
        ${p.dials('order gaps glide', 'slide')}
      </div>
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px">
        <div role="group" aria-label="Snapshot variation" style="flex:2 1 280px;min-width:0;--accent:#f8be71;
          --light:#ffdaac;--hull:#302820;--seam:#897155">${p.dials('spread seed', 'dial')}</div>
        <div style="flex:1 1 160px;min-width:0;--accent:#61d9c6;--light:#a5fff3">
          ${p.dials('$level', 'rail')}
        </div>
      </div>
      ${p.performance}
      <div style="display:flex;gap:8px;align-items:center;color:#b8cbc8;font:var(--legend);letter-spacing:.13em">
        <span>OUTPUTS</span>
        <span aria-hidden="true" style="flex:1;padding-block:3px;
          background:repeating-linear-gradient(110deg,#6f8984 0 2px,transparent 2px 6px)"></span>
        ${p.brand}
      </div>
      ${p.outlets}
    </section>`,

  spawning: p => html`
    <section class="s06pool" style="--hull:#17262b;--light:#f9edc0;--seam:#756a48;--accent:#eacf83;
      --letter:system-ui,sans-serif;--legend:600 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:9px;padding:7px;
      border-radius:22px 4px 24px 5px;background:radial-gradient(ellipse at 90% 0,#47334a,transparent 28%),
        radial-gradient(ellipse at 30% 58%,#21443d,transparent 60%),#101c22">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:4px">
        ${p.power}
        <div style="flex:1 1 107px;min-width:0;font:italic 700 clamp(20px,6.6cqi,33px)/1.06 Georgia,serif;
          letter-spacing:-.015em;text-wrap:balance;overflow-wrap:anywhere;color:#faeab6">${p.name}</div>
        <svg aria-hidden="true" viewBox="0 0 54 39" style="width:15%;max-width:51px">
          <path d="M8 12Q28 0 39 19T51 12M6 26Q12 36 30 17T48 9" stroke="#ebdfb2" fill="none" stroke-width="1.6"/>
          <circle cx="9" cy="12" r="6" fill="#efd692"/><circle cx="14" cy="29" r="5" fill="#a6e1be"/>
          <circle cx="38" cy="8" r="6" fill="#cfacdf"/><circle cx="43" cy="26" r="8" fill="#88cce3"/>
        </svg>
      </div>
      ${p.inlet}${p.notice}
      <div role="group" aria-label="Breeding" style="--accent:#e2b0ed;--light:#f7dff7;--hull:#342438;--seam:#886487">
        ${p.dials('method mutation', 'slide')}
      </div>
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <div role="group" aria-label="New pool" style="min-width:0;flex:1 1 235px;--accent:#a6e1be;--light:#dcf7e4;
          --hull:#17342d;--seam:#557464;padding:5px 0;border-block:1px solid #569573">
          ${p.dials('seed spread', 'dial')}
        </div>
        <div style="min-width:0;flex:1 1 204px">${p.programs}</div>
      </div>
      ${p.performance}
      <div role="group" aria-label="Sweep and output depth" style="--hull:#102535;--accent:#88cce3;
        --light:#caf5ff;--seam:#456f85">${p.dials('period ease $level', 'slide')}</div>
      ${p.outlets}
      <div style="display:flex;justify-content:center;padding-block:4px">${p.brand}</div>
    </section>`,

  gritmill: p => html`
    <section class="s06mill" style="--hull:#112f34;--light:#fff3c9;--seam:#597777;--accent:#ffb54d;
      --letter:ui-monospace,monospace;--legend:bold 12px var(--letter);
      padding:5px;background:linear-gradient(145deg,#294a4a,#142b2e 49%,#0e2126);display:grid;
      grid-template-columns:minmax(0,1fr);gap:7px">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;
        background:linear-gradient(100deg,#ffc56f,#ed942e);box-shadow:inset 0 2px #ffefb6,inset 0 -2px #9e5c21;
        padding:7px;border-radius:3px">
        <div style="min-width:0;flex:1 1 132px;color:#192829;text-transform:uppercase;overflow-wrap:anywhere;
          text-wrap:balance;font:900 clamp(19px,5.8cqi,31px)/.98 system-ui;letter-spacing:-.045em">
          ${p.name}
        </div>
        <div style="padding:3px;background:#133137;border-radius:6px;--accent:#92f6cf">
          ${p.power}
        </div>
      </div>
      ${p.inlet}${p.notice}
      <div role="group" aria-label="Read head and feed" style="--hull:#12252c;--accent:#8ce5cf;--light:#b8fce8">
        ${p.dials('position hop beats', 'slide')}
      </div>
      ${p.art}
      ${p.performance}
      <div role="group" aria-label="Grain window and scatter" style="--accent:#83f5d7;--light:#beffeb">
        ${p.dials('morphX morphY scatter seed', 'dial')}
      </div>
      ${p.programs}
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;
        color:#ffd091;font:var(--legend);letter-spacing:.09em">
        <span>GRAIN RANGES</span>
        <span aria-hidden="true" style="flex:1;padding-block:4px;background:repeating-linear-gradient(120deg,
          #fdb959 0 4px,#132529 4px 8px)"></span>
        ${p.brand}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:7px;align-items:start">
        <div role="group" aria-label="Pitch and length" style="min-width:0;display:grid;grid-template-columns:minmax(0,1fr);
          gap:5px;--hull:#382d20;--seam:#92704d">
          ${p.dials('pitchA pitchB', 'rail')}
          ${p.dials('sizeA sizeB', 'dial')}
        </div>
        <div role="group" aria-label="Delay and filter" style="min-width:0;display:grid;grid-template-columns:minmax(0,1fr);
          gap:5px;--hull:#13252f;--seam:#4b7984;--accent:#8be1e8;--light:#b1f8ff">
          ${p.dials('lateA lateB', 'rail')}
          ${p.dials('cutA cutB', 'dial')}
        </div>
      </div>
      <div role="group" aria-label="Stereo output" style="border-top:2px solid #73948a;padding-top:5px">
        ${p.dials('width $level', 'slide')}
      </div>
      ${p.outlets}
    </section>`,
}
