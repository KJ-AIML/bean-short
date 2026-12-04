const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { writeMix, readClip } = require('./sound.cjs');

const execute = promisify(execFile);
const RATE = 24000;
function file(name) {
  try { return Boolean(name) && fs.statSync(name).isFile(); } catch { return false; }
}
const directories = (folder) => {
  try { return fs.readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path.join(folder, entry.name)); }
  catch { return []; }
};

function onPath(name) {
  return (process.env.PATH || '').split(path.delimiter).map((dir) => path.join(dir, name)).filter(file);
}

function localSettings() {
  const config = path.join(__dirname, 'audio-runtime.local.json');
  const saved = file(config) ? JSON.parse(fs.readFileSync(config, 'utf8').replace(/^\uFEFF/, '')) : {};
  const setting = (env, key) => process.env[env] || (saved[key] && path.resolve(path.dirname(config), saved[key]));
  return { python: setting('BEAN_SHORT_PYTHON', 'python'), model: setting('BEAN_SHORT_MODEL', 'model'),
    explicit: Boolean(process.env.BEAN_SHORT_PYTHON || process.env.BEAN_SHORT_MODEL) };
}

function modelFiles(configured) {
  const home = os.homedir();
  const caches = [process.env.HF_HUB_CACHE, process.env.HUGGINGFACE_HUB_CACHE,
    path.join(process.env.HF_HOME || path.join(home, '.cache', 'huggingface'), 'hub')];
  const snapshots = caches.filter(Boolean).flatMap((cache) => directories(path.join(cache, 'models--hexgrad--Kokoro-82M', 'snapshots')));
  const roots = configured ? [configured] : [path.join(__dirname, '..', 'models', 'kokoro'), ...snapshots];
  for (const candidate of roots) {
    const root = file(candidate) ? path.dirname(candidate) : candidate;
    const weights = file(candidate) ? candidate : path.join(root, 'kokoro-v1_0.pth');
    const style = [path.join(root, 'voices', 'af_heart.pt'), path.join(root, 'af_heart.pt')].find(file);
    if (file(weights) && style && file(path.join(root, 'config.json'))) return { weights: path.resolve(weights), style: path.resolve(style) };
  }
  return null;
}

function discoverPythons() {
  const windows = process.platform === 'win32';
  const bin = windows ? ['Scripts', 'python.exe'] : ['bin', 'python'];
  const home = os.homedir();
  const roots = [process.cwd(), path.join(__dirname, '..'), ...(process.env.BEAN_SHORT_RUNTIME_ROOTS || '').split(path.delimiter).filter(Boolean)];
  const environments = [process.env.VIRTUAL_ENV, process.env.CONDA_PREFIX, path.join(home, '.venvs', 'kokoro'),
    path.join(home, '.virtualenvs', 'kokoro'), path.join(home, '.local', 'share', 'uv', 'tools', 'kokoro'),
    path.join(process.env.APPDATA || home, 'uv', 'tools', 'kokoro')];
  for (const root of roots) {
    for (const sub of ['.venv', 'venv', 'kokoro/.venv', 'engine/kokoro/.venv', 'tools/kokoro/.venv']) environments.push(path.join(root, sub));
  }
  const candidates = environments.filter(Boolean).map((env) => path.join(env, ...bin));
  candidates.push(...onPath(windows ? 'python.exe' : 'python3'), ...(!windows ? onPath('python') : []));
  return [...new Set(candidates.filter(file).filter((name) => !/[\\/]Microsoft[\\/]WindowsApps[\\/]/i.test(name)))];
}

async function run(executable, args, cwd, env) {
  try { return await execute(executable, args, { cwd, env, windowsHide: true, maxBuffer: 2 * 1024 * 1024 }); }
  catch (error) {
    const detail = String(error.stderr || error.stdout || error.message).trim().slice(-1600);
    throw new Error(`${path.basename(executable)}: ${detail}`);
  }
}

async function windowsVoice(lines, pace, work, env, ffmpeg) {
  fs.writeFileSync(path.join(work, 'sapi-lines.txt'), lines.map((line) => Buffer.from(line, 'utf8').toString('base64')).join('\n'));
  const hosts = [...onPath('pwsh.exe'), path.join(process.env.ProgramFiles || 'C:\\Program Files', 'PowerShell', '7', 'pwsh.exe'),
    path.join(os.homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'native', 'powershell', 'pwsh.exe'),
    path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')];
  const source = path.join(__dirname, 'WindowsNarrator.cs');
  const command = [
    "$ErrorActionPreference='Stop'", 'Add-Type -AssemblyName System.Speech',
    "if ($PSVersionTable.PSEdition -eq 'Core') { $refs = @(Get-ChildItem -LiteralPath (Join-Path $PSHOME 'ref') -Filter '*.dll' | ForEach-Object FullName) + @([System.Speech.Synthesis.SpeechSynthesizer].Assembly.Location) } else { $refs = @('System.Speech','System.Core') }",
    'Add-Type -ReferencedAssemblies $refs -Path $env:BEAN_NARRATOR_SOURCE', '[WindowsNarrator]::Record($env:BEAN_VOICE_WORK, [int]$env:BEAN_VOICE_RATE)'
  ].join('; ');
  const errors = [];
  for (const exe of new Set(hosts.filter(file))) {
    try {
      await run(exe, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', command], work, {
        ...env, BEAN_NARRATOR_SOURCE: source, BEAN_VOICE_WORK: work, BEAN_VOICE_RATE: String(Math.round(2 + 8 * Math.log(pace)))
      });
      for (let i = 0; i < lines.length; i++) {
        await run(ffmpeg, ['-nostdin', '-v', 'error', '-y', '-i', `${i}-native.wav`, '-ar', String(RATE), '-c:a', 'pcm_s16le', `${i}.wav`], work, env);
      }
      return;
    } catch (error) { errors.push(error.message); }
  }
  throw new Error(`Windows narration failed. ${errors.join('\n')}`);
}

async function record(lines, pace, work, ffmpeg) {
  const settings = localSettings();
  const env = { ...process.env, TMPDIR: work, TEMP: work, TMP: work, PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1',
    HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1', TOKENIZERS_PARALLELISM: 'false', TORCH_HOME: work,
    XDG_CACHE_HOME: work, MPLCONFIGDIR: work };
  fs.writeFileSync(path.join(work, 'request.json'), JSON.stringify({ lines, pace }));
  const model = modelFiles(settings.model) || (settings.model && !process.env.BEAN_SHORT_MODEL && modelFiles());
  const failures = [];
  if (model) {
    const pythons = process.env.BEAN_SHORT_PYTHON ? [settings.python] : [...new Set([settings.python, ...discoverPythons()].filter(Boolean))];
    const imports = "import importlib.util as u,sys; sys.exit(0 if all(u.find_spec(m) for m in ('kokoro','torch','spacy','en_core_web_sm')) else 1)";
    for (const python of pythons) {
      try {
        await run(python, ['-B', '-c', imports], work, env);
        await run(python, ['-B', path.join(__dirname, 'record-voice.py'), work, model.weights, model.style], work, env);
        return 'Kokoro';
      } catch (error) { failures.push(error.message); }
    }
  }
  if (settings.explicit) throw new Error(`The configured Kokoro runtime could not narrate. ${model ? failures.join('\n') || 'Set BEAN_SHORT_PYTHON to a Python containing Kokoro.' : 'The model directory needs config.json, kokoro-v1_0.pth and voices/af_heart.pt.'}`);
  if (process.platform === 'win32') {
    try { await windowsVoice(lines, pace, work, env, ffmpeg); return 'Windows Speech'; }
    catch (error) { failures.push(error.message); }
  }
  throw new Error(`A local English voice is required. Set BEAN_SHORT_PYTHON and BEAN_SHORT_MODEL to an installed offline Kokoro runtime and model. ${failures.join('\n')}`);
}

function alignWords(text, marks, clip) {
  const duration = (clip.end - clip.start) / RATE;
  const trim = clip.start / RATE;
  const words = [...text.matchAll(/\S+/gu)].map((hit) => ({ text: hit[0], left: hit.index, right: hit.index + hit[0].length }));
  const events = marks.map(([left, right, start, stop], index) => ({ left, right, start: start - trim,
    end: (stop ?? marks[index + 1]?.[2] ?? clip.end / RATE) - trim }));
  for (const word of words) {
    for (const event of events) {
      const left = Math.max(word.left, event.left), right = Math.min(word.right, event.right);
      if (left >= right) continue;
      const span = (event.end - event.start) / (event.right - event.left);
      const start = event.start + (left - event.left) * span;
      word.start = Math.min(word.start ?? duration, start);
      word.end = Math.max(word.end ?? 0, event.start + (right - event.left) * span);
    }
  }
  // Punctuation-only tokens and abbreviations may not receive a native mark.
  // Distribute a missing run between its two nearest time anchors.
  let i = 0;
  while (i < words.length) {
    if (words[i].start != null) { i++; continue; }
    let next = i + 1;
    while (next < words.length && words[next].start == null) next++;
    const left = i ? words[i - 1].end : 0, right = next < words.length ? words[next].start : duration;
    for (let j = i; j < next; j++) words[j].start = left + Math.max(0, right - left) * (j - i) / (next - i);
    i = next;
  }
  const epsilon = Math.min(.004, duration / (words.length + 1));
  let previous = -epsilon;
  for (let j = 0; j < words.length; j++) {
    words[j].start = Math.min(duration - (words.length - j) * epsilon, Math.max(previous + epsilon, words[j].start));
    previous = words[j].start;
  }
  return words.map((word, index) => {
    const next = words[index + 1]?.start ?? duration;
    return { text: word.text, start: word.start, end: Math.min(next, Math.max(word.start + epsilon, word.end ?? next)) };
  });
}

async function buildAudio(story, runDir, tools) {
  const root = path.resolve(runDir);
  fs.mkdirSync(root, { recursive: true });
  const work = fs.mkdtempSync(path.join(root, 'voice-'));
  try {
    const lines = story.shots.map((shot) => shot.say);
    const backend = await record(lines, story.pace ?? 1, work, tools.ffmpeg);
    const marks = JSON.parse(fs.readFileSync(path.join(work, 'marks.json'), 'utf8'));
    const clips = [];
    const beats = [];
    let cursor = 0;
    for (let index = 0; index < lines.length; index++) {
      const clip = readClip(path.join(work, `${index}.wav`));
      const start = cursor / RATE;
      const lead = index ? 0 : Math.round(.15 * RATE);
      const offset = (cursor + lead) / RATE;
      const words = alignWords(lines[index], marks[index], clip).map((word) => ({ text: word.text, start: offset + word.start, end: offset + word.end }));
      const tail = Math.round((index === lines.length - 1 ? .85 : .09) * RATE);
      clips.push({ start: clip.start, end: clip.end, lead, tail, index, frame: cursor });
      cursor += lead + clip.end - clip.start + tail;
      beats.push({ start, end: cursor / RATE, words });
    }
    const timeline = { duration: cursor / RATE, beats };
    const stageMix = path.join(work, 'mix.wav');
    writeMix(story, timeline, clips, work, stageMix);
    const soundtrack = path.join(root, 'soundtrack.wav');
    await run(tools.ffmpeg, ['-nostdin', '-v', 'error', '-y', '-i', stageMix, '-ar', '48000', '-c:a', 'pcm_s16le', soundtrack], work, process.env);
    fs.writeFileSync(path.join(root, 'timing.json'), JSON.stringify(timeline, null, 2));
    return { ...timeline, backend, soundtrack };
  } finally {
    // This private directory was created by mkdtemp directly under the requested job directory.
    if (path.dirname(work) === root && path.basename(work).startsWith('voice-')) fs.rmSync(work, { recursive: true, force: true, maxRetries: 2, retryDelay: 80 });
  }
}

module.exports = { buildAudio };
