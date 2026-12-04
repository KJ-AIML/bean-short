const fs = require('node:fs');
const path = require('node:path');
const { cueTime } = require('./story.cjs');

const RATE = 24000;
const TAU = Math.PI * 2;
const clamp = (number, low, high) => Math.max(low, Math.min(high, number));

function readClip(filename) {
  const wav = fs.readFileSync(filename);
  if (wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') throw new Error('The narrator returned an invalid WAV file.');
  let pcm, format;
  for (let offset = 12; offset + 8 <= wav.length;) {
    const size = wav.readUInt32LE(offset + 4), head = offset + 8;
    const tag = wav.toString('ascii', offset, offset + 4);
    if (head + size > wav.length) throw new Error('The narrator WAV was truncated.');
    if (tag === 'fmt ') format = { type: wav.readUInt16LE(head), channels: wav.readUInt16LE(head + 2), rate: wav.readUInt32LE(head + 4), bits: wav.readUInt16LE(head + 14) };
    if (tag === 'data') pcm = wav.subarray(head, head + size);
    offset = head + size + (size % 2);
  }
  if (!pcm || !format || format.type !== 1 || format.channels !== 1 || format.rate !== RATE || format.bits !== 16) throw new Error('Expected 24 kHz, 16-bit mono speech.');
  const samples = new Float32Array(Math.floor(pcm.length / 2));
  let first = -1, last = -1;
  const window = Math.round(RATE * .005);
  for (let i = 0; i < samples.length; i += window) {
    let sum = 0;
    const end = Math.min(samples.length, i + window);
    for (let j = i; j < end; j++) { samples[j] = pcm.readInt16LE(j * 2) / 32768; sum += samples[j] ** 2; }
    if (sum / (end - i) > .005 ** 2) { if (first < 0) first = i; last = end; }
  }
  if (first < 0) throw new Error(`The narrator produced no audible speech for ${path.basename(filename)}.`);
  return { samples, start: Math.max(0, first - Math.round(.045 * RATE)), end: Math.min(samples.length, last + Math.round(.057 * RATE)) };
}

function randomSource(title) {
  let state = 2166136261;
  for (const c of title) state = Math.imul(state ^ c.codePointAt(0), 16777619);
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}

function wave(seconds, sample) {
  const output = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < output.length; i++) output[i] = sample(i / RATE);
  return output;
}

function pluck(pitch) {
  const hz = 440 * 2 ** ((pitch - 69) / 12);
  return wave(.95, (t) => {
    const p = TAU * hz * t;
    const core = (.72 * Math.sin(p) + .22 * Math.sin(1.002 * p - .4)) * Math.exp(-5.6 * t);
    return (1 - Math.exp(-460 * t)) * (core + .31 * Math.sin(2 * p) * Math.exp(-10 * t) + .12 * Math.sin(3 * p) * Math.exp(-14 * t));
  });
}

function tone(freq, t, decay) { return Math.sin(TAU * freq * t) * Math.exp(-decay * t); }

function foley(kind, random) {
  const variation = .94 + random() * .12;
  const noise = () => random() * 2 - 1;
  let smooth = 0, phase = 0;
  switch (kind) {
    case 'tap': return wave(.37, (t) => (1 - Math.exp(-800 * t)) * (.60 * tone(694 * variation, t, 20) + .31 * tone(1150 * variation, t, 24) + .14 * tone(1780 * variation, t, 28)));
    case 'chime': return wave(.90, (t) => (1 - Math.exp(-370 * t)) * (.67 * tone(926 * variation, t, 6.5) + .21 * tone(1852 * variation, t, 9) + .15 * tone(2520 * variation, t, 12)));
    case 'thump': return wave(.23, (t) => (1 - Math.exp(-520 * t)) * Math.exp(-23 * t) * Math.sin(TAU * (72 * t + 1.5 * (1 - Math.exp(-46 * t)))));
    case 'click': return wave(.09, (t) => (1 - Math.exp(-1600 * t)) * (.40 * noise() * Math.exp(-120 * t) + .59 * tone(1420 * variation, t, 100)));
    case 'whistle': return wave(.39, (t) => Math.sin(Math.PI * t / .39) ** 1.5 * Math.sin(TAU * variation * (660 * t + 280 * t * t)));
    case 'whoosh': return wave(.41, (t) => { smooth += (.05 + .19 * (t / .41)) * (noise() - smooth); return 2.7 * smooth * Math.sin(Math.PI * t / .41) ** 1.7; });
    case 'rustle': return wave(.43, (t) => { const n = noise(); smooth += .25 * (n - smooth); return (n - smooth) * (.26 + .23 * Math.sin(t * 74) ** 2) * Math.sin(Math.PI * t / .43) ** 1.2; });
    case 'quack': return wave(.24, (t) => {
      const hz = variation * (215 + 119 * Math.exp(-(((t - .052) / .041) ** 2)) - 38 * t / .24);
      phase += TAU * hz / RATE;
      const nasal = .15 * Math.sin(phase) + .37 * Math.sin(3 * phase) + .30 * Math.sin(4 * phase) + .13 * Math.sin(6 * phase) + .09 * noise();
      return Math.sin(Math.PI * t / .24) ** .8 * nasal;
    });
    case 'splash': {
      const length = .63;
      const splash = wave(length, (t) => {
        const n = noise(); smooth += .21 * (n - smooth);
        return (n - smooth) * .24 * Math.sin(Math.PI * t / length) ** .8 * Math.exp(-2.5 * t);
      });
      for (let i = 0; i < 25; i++) {
        const start = Math.round((random() ** 1.5) * .48 * RATE), hz = 420 + random() * 1150;
        const drop = wave(.10, (t) => .42 * (1 - Math.exp(-950 * t)) * Math.exp(-50 * t) * Math.sin(TAU * hz * (t + 1.7 * t * t)));
        for (let j = 0; j < drop.length && start + j < splash.length; j++) splash[start + j] += drop[j];
      }
      return splash;
    }
    default: throw new Error(`Unknown sound effect ${kind}.`);
  }
}

function scoreEvents(story, timeline) {
  const events = [];
  const random = randomSource(story.title || story.shots[0].say);
  const emit = (start, samples, gain, pan) => {
    const angle = (pan + 1) * Math.PI / 4;
    events.push({ start: Math.max(0, Math.round(start * RATE)), samples, left: gain * Math.cos(angle), right: gain * Math.sin(angle) });
  };
  if (story.music !== false) {
    const root = [48, 50, 53, 55][Math.floor(random() * 4)];
    const barLength = 1.68 / (story.pace ?? 1);
    const progression = [[0,7,12,15], [-2,5,10,14], [-5,2,7,10], [-7,0,5,9]];
    const cache = new Map();
    const note = (midi) => { if (!cache.has(midi)) cache.set(midi, pluck(midi)); return cache.get(midi); };
    for (let bar = 0; bar * barLength < timeline.duration - .7; bar++) {
      const chord = progression[bar % progression.length];
      for (const [step, index] of [[0,0],[.25,1],[.42,2],[.73,3]]) {
        const start = (bar + step) * barLength + .04;
        if (start > timeline.duration - .76) break;
        if (step === .42 && random() > .55) continue;
        const samples = note(root + chord[index]);
        const gain = index ? .044 : .062;
        emit(start, samples, gain, index ? .23 : -.29);
        emit(start + .068, samples, .14 * gain, index ? -.16 : .25);
      }
    }
    const last = timeline.beats.at(-1).words.at(-1).end;
    for (const [delay, interval] of [[0,0],[.12,7],[.27,12]]) emit(last + delay, note(root + interval), .05, .20);
  }
  for (let i = 0; i < story.shots.length; i++) {
    for (const sound of story.shots[i].sounds || []) {
      const at = cueTime(timeline.beats[i], sound.cue);
      const samples = foley(sound.type, random);
      const gain = { splash:.24, quack:.21, click:.14, thump:.19, rustle:.20, whistle:.10, whoosh:.16, tap:.15, chime:.12 }[sound.type];
      const pan = random() * .48 - .24;
      emit(at, samples, gain, pan);
      emit(at + .052, samples, gain * .12, -pan);
    }
  }
  return events.sort((a, b) => a.start - b.start);
}

function wavHeader(frames) {
  const h = Buffer.alloc(44), bytes = frames * 4;
  h.write('RIFF', 0); h.writeUInt32LE(bytes + 36, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(bytes, 40);
  return h;
}

function writeMix(story, timeline, clips, work, output) {
  const events = scoreEvents(story, timeline);
  const frames = Math.round(timeline.duration * RATE);
  const fd = fs.openSync(output, 'w');
  try {
    fs.writeSync(fd, wavHeader(frames));
    for (const clip of clips) {
      const { samples } = readClip(path.join(work, `${clip.index}.wav`));
      const count = clip.lead + clip.end - clip.start + clip.tail;
      const left = new Float32Array(count), right = new Float32Array(count);
      let energy = 0, voiced = 0;
      for (let j = clip.start; j < clip.end; j++) if (Math.abs(samples[j]) > .025) { energy += samples[j] ** 2; voiced++; }
      const gain = clamp(.188 / Math.sqrt(energy / Math.max(1, voiced)), .65, 3.0);
      for (let j = clip.start; j < clip.end; j++) {
        const t = j - clip.start + clip.lead;
        const edge = Math.min(1, (j - clip.start) / 90, (clip.end - j) / 90);
        const sample = samples[j] * gain * edge;
        left[t] = right[t] = Math.sign(sample) * (.49 < Math.abs(sample) ? .49 + (Math.abs(sample) - .49) * .52 : Math.abs(sample));
      }
      for (const event of events) {
        const offset = event.start - clip.frame;
        if (offset >= count) break;
        const from = Math.max(0, -offset), until = Math.min(event.samples.length, count - offset);
        for (let k = from; k < until; k++) { left[k + offset] += event.samples[k] * event.left; right[k + offset] += event.samples[k] * event.right; }
      }
      const pcm = Buffer.allocUnsafe(count * 4);
      for (let j = 0; j < count; j++) {
        const tail = Math.min(1, (frames - clip.frame - j) / (.12 * RATE));
        pcm.writeInt16LE(Math.round(32767 * clamp(left[j] * tail, -.90, .90)), j * 4);
        pcm.writeInt16LE(Math.round(32767 * clamp(right[j] * tail, -.90, .90)), j * 4 + 2);
      }
      fs.writeSync(fd, pcm);
    }
  } finally { fs.closeSync(fd); }
}

module.exports = { readClip, writeMix };
