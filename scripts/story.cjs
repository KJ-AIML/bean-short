'use strict';

const catalog = {
  sets: 'harbor workshop forest night space village desert snow lab ocean kitchen diagram'.split(' '),
  cameras: 'wide push pull left right detail'.split(' '),
  effects: 'none sparkle rain snow splash streak dust'.split(' '),
  sounds: 'chime tap splash whoosh thump rustle quack click whistle'.split(' '),
  styles: 'kid maker scholar explorer robot duck'.split(' '),
  props: 'jar cup jug bowl key lantern gear book letter leaf seed tree star moon cloud drop umbrella kite balloon coin clock bell mirror prism crystal box rocket planet boat bridge flower magnet wheel feather light snowflake rope'.split(' '),
  motions: 'still bob float bounce slide spin pulse shake rise fall swing roll'.split(' '),
  poses: 'idle point wave think reach cheer surprise sad'.split(' '),
  transitions: 'dissolve cut whip fade'.split(' '),
  parts: 'face body feet'.split(' '),
  eases: 'smooth snap linear'.split(' '),
};

function fail(at, message) { throw new Error(`${at}: ${message}`); }
function record(value, at) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(at, 'expected a JSON object');
  return value;
}
function text(value, at, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail(at, `expected text between 1 and ${max} characters`);
  return value.trim().replace(/\s+/gu, ' ');
}
function array(value, at, max) {
  if (!Array.isArray(value) || value.length > max) fail(at, `expected an array with at most ${max} entries`);
  return value;
}
function number(value, at, low, high) {
  if (!Number.isFinite(value) || value < low || value > high) fail(at, `expected a number from ${low} to ${high}`);
  return value;
}
function choice(value, at, allowed) {
  if (!allowed.includes(value)) fail(at, `unknown ${JSON.stringify(value)}. Choose from ${allowed.join(', ')}`);
  return value;
}
function flag(value, at) {
  if (typeof value !== 'boolean') fail(at, 'expected true or false');
  return value;
}
function id(value, at) {
  if (typeof value !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/u.test(value)) fail(at, 'use a lowercase ID such as paper-crane');
  return value;
}
function color(value, at, allowNone = false) {
  if (allowNone && value === 'none') return value;
  if (typeof value !== 'string' || !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/iu.test(value)) fail(at, 'use a hex color such as #edaa52');
  return value;
}
function unique(entries, at) {
  const seen = new Set();
  for (const item of entries) {
    if (seen.has(item.id)) fail(at, `duplicate ID ${item.id}`);
    seen.add(item.id);
  }
  return entries;
}
function keys(obj, allowed, at) {
  for (const key of Object.keys(obj)) if (!allowed.includes(key)) fail(at, `unrecognized field ${key}`);
}

function wordKey(word) {
  return word.normalize('NFKC').toLocaleLowerCase('en-US').replace(/[^\p{L}\p{N}]/gu, '');
}
function cueIndex(words, cue) {
  if (!cue) return 0;
  const needle = cue.split(/\s+/u).map(wordKey).filter(Boolean);
  if (!needle.length) return -1;
  const hay = words.map((w, index) => ({ key: wordKey(w.text), index })).filter(w => w.key);
  for (let i = 0; i + needle.length <= hay.length; i++) {
    if (needle.every((word, j) => word === hay[i + j].key)) return hay[i].index;
  }
  return -1;
}
function cueTime(beat, cue) {
  const i = cueIndex(beat.words, cue);
  if (i < 0) throw new Error(`Cue ${JSON.stringify(cue)} is missing from its timed narration`);
  return beat.words[i]?.start ?? beat.start;
}
function checkCue(value, words, at) {
  const cue = text(value, at, 128);
  if (cueIndex(words, cue) < 0) fail(at, `the cue ${JSON.stringify(cue)} must be spoken in this shot`);
  return cue;
}

function validateArt(value, at) {
  const a = record(value, at);
  keys(a, ['id','paths'], at);
  const paths = array(a.paths, `${at}.paths`, 200).map((entry, index) => {
    const p = record(entry, `${at}.paths[${index}]`);
    keys(p, ['d','fill','stroke','width'], `${at}.paths[${index}]`);
    const d = text(p.d, `${at}.paths[${index}].d`, 20000);
    if (!/^[Mm]/u.test(d) || /[^\d.,+\-\sMmLlHhVvCcSsQqTtAaZzEe]/u.test(d)) fail(at, 'use SVG path geometry in d, starting with M');
    const clean = { d, stroke: color(p.stroke ?? 'none', at, true), width: number(p.width ?? 2, at, 0, 30) };
    if (p.fill !== undefined) clean.fill = color(p.fill, at, true);
    if (clean.fill === 'none' && (clean.stroke === 'none' || !clean.width)) fail(at, 'a path needs a visible fill or stroke');
    return clean;
  });
  if (!paths.length) fail(at, 'supply at least one drawn path');
  return { id: id(a.id, `${at}.id`), paths };
}

// A cinematic framing: where the virtual lens points inside the 720x1280 stage.
function frame(raw, at, targets) {
  const f = record(raw, at);
  keys(f, ['x','y','on','part','zoom','roll','at'], at);
  const out = {};
  if (f.on !== undefined) out.on = choice(f.on, `${at}.on`, targets);
  if (f.part !== undefined) { if (!out.on) fail(`${at}.part`, 'part needs an on target'); out.part = choice(f.part, `${at}.part`, catalog.parts); }
  for (const k of ['x','y']) if (f[k] !== undefined) out[k] = number(f[k], `${at}.${k}`, 0, 1);
  if (f.zoom !== undefined) out.zoom = number(f.zoom, `${at}.zoom`, 1, 6);
  if (f.roll !== undefined) out.roll = number(f.roll, `${at}.roll`, -25, 25);
  if (f.at !== undefined) {
    const a = array(f.at, `${at}.at`, 2);
    if (a.length !== 2) fail(`${at}.at`, 'expected [screenX, screenY]');
    out.at = a.map((v, i) => number(v, `${at}.at[${i}]`, 0, 1));
  }
  return out;
}

function cinematicCamera(raw, words, targets, at) {
  if (typeof raw === 'string') return choice(raw, at, catalog.cameras);
  const c = record(raw, at);
  keys(c, ['base','start','end','moves','shake'], at);
  const out = { base: choice(c.base ?? 'wide', `${at}.base`, catalog.cameras), shake: number(c.shake ?? 0, `${at}.shake`, 0, 1) };
  if (c.start !== undefined) out.start = frame(c.start, `${at}.start`, targets);
  if (c.end !== undefined) out.end = frame(c.end, `${at}.end`, targets);
  out.moves = array(c.moves ?? [], `${at}.moves`, 12).map((m, i) => {
    const p = `${at}.moves[${i}]`, mv = record(m, p);
    keys(mv, ['cue','cut','duration','ease','x','y','on','part','zoom','roll','at'], p);
    const { cue, cut, duration, ease, ...rest } = mv;
    return { cue: checkCue(cue, words, `${p}.cue`), cut: flag(cut ?? false, `${p}.cut`),
      duration: number(duration ?? .9, `${p}.duration`, .05, 8), ease: choice(ease ?? 'smooth', `${p}.ease`, catalog.eases),
      ...frame(rest, p, targets) };
  });
  return out;
}

function validateSet(value, at, artIds) {
  const s = record(value, at);
  keys(s, ['id','sky','dark','layers'], at);
  const setId = id(s.id, `${at}.id`);
  if (catalog.sets.includes(setId)) fail(`${at}.id`, `${setId} is a built-in setting; choose a new ID`);
  const sky = array(s.sky ?? ['#f4dca6','#f8ecc9'], `${at}.sky`, 2).map((c, i) => color(c, `${at}.sky[${i}]`));
  if (sky.length !== 2) fail(`${at}.sky`, 'expected [topColor, bottomColor]');
  const layers = array(s.layers ?? [], `${at}.layers`, 40).map((raw, i) => {
    const p = `${at}.layers[${i}]`, l = record(raw, p);
    keys(l, ['art','x','y','w','h','depth','scroll','repeat','front','bob'], p);
    const layer = { art: choice(l.art, `${p}.art`, artIds), x: number(l.x ?? .5, `${p}.x`, -1, 2), y: number(l.y ?? .5, `${p}.y`, -1, 2),
      w: number(l.w ?? 1, `${p}.w`, .01, 6), depth: number(l.depth ?? .5, `${p}.depth`, 0, 1),
      scroll: number(l.scroll ?? 0, `${p}.scroll`, -6, 6), repeat: flag(l.repeat ?? false, `${p}.repeat`),
      front: flag(l.front ?? false, `${p}.front`), bob: number(l.bob ?? 0, `${p}.bob`, 0, 40) };
    layer.h = number(l.h ?? layer.w * 720 / 1280, `${p}.h`, .01, 6);
    return layer;
  });
  return { id: setId, sky, dark: flag(s.dark ?? false, `${at}.dark`), layers };
}

function placement(raw, kind, index, count, shotWords, accepted, at) {
  const obj = record(raw, at), actor = kind === 'actor', key = actor ? 'id' : 'kind';
  const common = ['x','y','size','toX','toY','toSize','cue','enter','motion','facing'];
  keys(obj, [...common,key,...(actor ? ['pose'] : ['color','label'])], at);
  const defaultX = count > 1 ? .2 + .6 * index / (count - 1) : (actor ? .30 : .61);
  const result = {
    [key]: choice(obj[key], `${at}.${key}`, accepted),
    x: number(obj.x ?? defaultX, `${at}.x`, 0, 1), y: number(obj.y ?? (actor ? .54 : .57), `${at}.y`, 0, 1),
    size: number(obj.size ?? (actor ? .70 : .31), `${at}.size`, .015, 2),
    motion: choice(obj.motion ?? 'still', `${at}.motion`, catalog.motions),
    facing: choice(obj.facing ?? ((obj.x ?? defaultX) > .52 && actor ? 'left' : 'right'), `${at}.facing`, actor ? ['left','right','away'] : ['left','right']),
    enter: flag(obj.enter ?? false, `${at}.enter`),
  };
  if (actor) result.pose = choice(obj.pose ?? 'idle', `${at}.pose`, catalog.poses);
  if (obj.cue !== undefined) result.cue = checkCue(obj.cue, shotWords, `${at}.cue`);
  for (const f of ['toX','toY','toSize']) if (obj[f] !== undefined) result[f] = number(obj[f], `${at}.${f}`, f === 'toSize' ? .015 : 0, f === 'toSize' ? 2 : 1);
  if (obj.color !== undefined) result.color = color(obj.color, `${at}.color`);
  if (obj.label !== undefined) result.label = text(obj.label, `${at}.label`, 64);
  return result;
}

function validateStory(input) {
  const s = record(input, 'story');
  keys(s, ['version','title','cast','art','sets','shots','pace','music'], 'story');
  if (s.version !== 1) fail('version', 'expected 1');
  const title = text(s.title, 'title', 150);
  const art = unique(array(s.art ?? [], 'art', 120).map((a,i) => validateArt(a, `art[${i}]`)), 'art');
  const artIds = art.map(a => a.id);
  const cast = unique(array(s.cast ?? [], 'cast', 60).map((raw,i) => {
    const at = `cast[${i}]`, actor = record(raw, at);keys(actor, ['id','name','style','color','accent'], at);
    const result = { id: id(actor.id, at), style: choice(actor.style, `${at}.style`, [...catalog.styles,...artIds]) };
    if (actor.name !== undefined) result.name = text(actor.name, `${at}.name`, 100);
    if (actor.color !== undefined) result.color = color(actor.color, `${at}.color`);
    if (actor.accent !== undefined) result.accent = color(actor.accent, `${at}.accent`);
    return result;
  }), 'cast');
  const sets = unique(array(s.sets ?? [], 'sets', 30).map((raw,i) => validateSet(raw, `sets[${i}]`, artIds)), 'sets');
  const setIds = [...catalog.sets, ...sets.map(x => x.id)];
  const ids = cast.map(a => a.id), props = [...catalog.props, ...artIds];
  const shots = array(s.shots, 'shots', 60).map((raw,i) => {
    const at = `shots[${i}]`, sh = record(raw, at);
    keys(sh, ['say','set','camera','transition','focusX','focusY','label','actors','props','sounds','effect','cue'], at);
    const say = text(sh.say, `${at}.say`, 3000);
    if (!wordKey(say)) fail(`${at}.say`, 'include spoken words');
    const words = say.split(' ').map(text=>({text}));
    const actors = array(sh.actors ?? [], `${at}.actors`, 20), objects = array(sh.props ?? [], `${at}.props`, 60);
    const shot = {
      say, set: choice(sh.set, `${at}.set`, setIds),
      transition: choice(sh.transition ?? 'dissolve', `${at}.transition`, catalog.transitions),
      effect: choice(sh.effect ?? 'none', `${at}.effect`, catalog.effects),
      actors: actors.map((a,j) => placement(a,'actor',j,actors.length,words,ids,`${at}.actors[${j}]`)),
      props: objects.map((a,j) => placement(a,'prop',j,objects.length,words,props,`${at}.props[${j}]`)),
      sounds: array(sh.sounds ?? [], `${at}.sounds`, 30).map((entry,j) => {
        const p=`${at}.sounds[${j}]`, obj = record(entry,p);keys(obj,['type','cue'],p);
        const sound = { type: choice(obj.type, `${p}.type`, catalog.sounds) };
        if (obj.cue !== undefined) sound.cue = checkCue(obj.cue,words,`${p}.cue`);
        return sound;
      }),
    };
    const targets = [...shot.actors.map(a => a.id), ...shot.props.map(p => p.kind)];
    shot.camera = cinematicCamera(sh.camera ?? 'push', words, targets, `${at}.camera`);
    for (const f of ['focusX','focusY']) if (sh[f] !== undefined) shot[f]=number(sh[f],`${at}.${f}`,0,1);
    if (sh.label !== undefined) shot.label=text(sh.label,`${at}.label`,80);
    if (sh.cue !== undefined) shot.cue=checkCue(sh.cue,words,`${at}.cue`);
    return shot;
  });
  if (!shots.length) fail('shots','supply at least one narrated shot');
  return { version: 1, title, pace: number(s.pace ?? 1.06,'pace',.75,1.35), music: flag(s.music ?? true,'music'), cast, art, sets, shots };
}

module.exports = { catalog, validateStory, wordKey, cueTime, cueIndex };
