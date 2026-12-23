// Mono in and out. All times are in seconds. No audio device or Node APIs.
export const takes = {
  full: new URL('./samples/darkblack_d2_f_rr1.wav', import.meta.url),
  stopped: new URL('./samples/darkblack_d2_stac_rr1.wav', import.meta.url),
};

const beat = 60 / 64;
export const lengthSeconds = 32 * beat;
// Keep the ~28 ms of finger movement before the string lets go in each take.
export const score = [
  { take: 'full',    at: 16 * beat + 0.016 }, // just behind bar 5
  { take: 'stopped', at: 20.5 * beat + 0.006 }, // the "and" of one in bar 6
];

function biquad(b0, b1, b2, a0, a1, a2) {
  let s1 = 0, s2 = 0;
  return x => {
    const y = (b0 * x + s1) / a0;
    s1 = b1 * x - a1 * y + s2;
    s2 = b2 * x - a2 * y;
    return y;
  };
}

function lowShelf(rate, hz, dB, q) {
  const k = Math.tan(Math.PI * hz / rate);
  const a = 10 ** (dB / 40);
  const c = Math.sqrt(a) * k / q;
  const r = k * k;
  return biquad(
    a * (1 + c + a*r), 2*a * (a*r - 1), a * (1 - c + a*r),
    a + c + r,         2 * (r - a),     a - c + r,
  );
}

function highPass(rate, hz) {
  const k = Math.tan(Math.PI * hz / rate);
  const c = Math.SQRT2 * k;
  return biquad(1, -2, 1, 1 + c + k*k, 2 * (k*k - 1), 1 - c + k*k);
}

function lowPass(rate, hz) {
  const weight = 1 - Math.exp(-2 * Math.PI * hz / rate);
  let y = 0;
  return x => (y += weight * (x - y));
}

function fade(t, from, to) {
  const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

// Pass in the original take at its decoded sample rate. No pitch shift or loop.
export function shapeNote(take, pcm, rate) {
  const short = take === 'stopped';
  const out = new Float32Array(Math.round(rate * (short ? 0.56 : 2.12)));
  if (pcm.length < out.length) throw new Error('Incomplete bass recording');
  const body = lowShelf(rate, 56, 9.4, 0.82);
  const rumbleCut = highPass(rate, 18);
  const top = lowPass(rate, 1250);
  const round = lowPass(rate, 390);

  // A slight bias softens one side of the waveform first. Keep silence at zero.
  const drive = 0.6;
  const bias = -0.08;
  const zero = Math.tanh(bias);
  const inputGain = short ? 10 ** (-8.5 / 20) : 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const x = body(pcm[i] * inputGain * fade(t, 0, 0.006));
    const warm = (Math.tanh(drive * x + bias) - zero) / drive;
    const wide = top(rumbleCut(warm));
    const dark = round(wide);
    // Keep the first 40 ms of contact clearer than the vibrating string.
    const touch = 0.72 * (1 - fade(t, 0.068, 0.115));
    const tone = dark + touch * (wide - dark);
    // The short take already contains the player stopping the string.
    const release = short ? fade(t, 0.37, 0.55) : fade(t, 1.62, 2.11);
    out[i] = 0.58 * tone * (1 - release);
  }
  return out;
}

// For Web Audio, prepare the two buffers once and reuse them on each trigger.
// This doesn't start a source or connect anything to an output.
export async function loadNote(context, take) {
  const url = takes[take];
  if (!(url instanceof URL)) throw new RangeError(`Unknown bass take: ${take}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (HTTP ${response.status})`);
  const raw = await context.decodeAudioData(await response.arrayBuffer());
  const pcm = shapeNote(take, raw.getChannelData(0), raw.sampleRate);
  const note = context.createBuffer(1, pcm.length, raw.sampleRate);
  note.copyToChannel(pcm, 0);
  return note;
}
