#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { getCanvas, getMediaTools } = require('./runtime.cjs');
const { validateStory } = require('./story.cjs');
const { makeTextStory } = require('./plain-story.cjs');

const help = `Render a narrated bean-head cartoon\n\n  node render.cjs story.json --out-dir .\n  node render.cjs story.txt --out-dir .\n\n  --title TEXT       Override a plain-text story title\n  --out-dir DIR      Default: your Videos/Bean Shorts folder\n  --width N          360, 540, 720 or 1080 (default 1080)\n  --fps N            12, 24 or 30 (default 30)\n  --check            Validate the story and exit\n  --contact-sheet    Save a PNG of representative frames beside the MP4\n  --help             Show these options`;

function argumentsFor(argv) {
  const opts = { width: 1080, fps: 30, outDir: path.join(os.homedir(), 'Videos', 'Bean Shorts') };
  const values = { '--out-dir':'outDir','--width':'width','--fps':'fps','--title':'title' };
  for (let i=0;i<argv.length;i++) {
    const arg=argv[i];
    if (arg==='--help' || arg==='-h') return { help:true };
    if (arg==='--check') {opts.check=true;continue;}
    if (arg==='--contact-sheet') {opts.contactSheet=true;continue;}
    if (Object.hasOwn(values,arg)) {
      const value=argv[++i];if(!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
      opts[values[arg]]=value;continue;
    }
    if(arg.startsWith('--') || opts.input) throw new Error(`Unexpected argument ${arg}`);
    opts.input=arg;
  }
  if(!opts.input)throw new Error('Pass a storyboard JSON or a UTF-8 text file. Double-click Render a Short.cmd to paste a story.');
  opts.width=Number(opts.width);opts.fps=Number(opts.fps);
  if(![360,540,720,1080].includes(opts.width))throw new Error('Width must be 360, 540, 720 or 1080.');
  if(![12,24,30].includes(opts.fps))throw new Error('Frame rate must be 12, 24 or 30.');
  return opts;
}

function loadStory(filename,title) {
  const ext=path.extname(filename).toLowerCase();
  if(!['.json','.txt','.md'].includes(ext))throw new Error('Choose a .json storyboard or a .txt or .md narration file.');
  const input=fs.readFileSync(filename,'utf8').replace(/^\uFEFF/u,'');
  if(ext!=='.json')return validateStory(makeTextStory(input,title));
  let raw;try {raw=JSON.parse(input);} catch(e){throw new Error(`Invalid JSON in ${path.basename(filename)}. ${e.message}`);}
  return validateStory(raw);
}

function validateTiming(story, timeline) {
  if(!Number.isFinite(timeline.duration) || timeline.duration<=0 || timeline.beats?.length!==story.shots.length)throw new Error('The narrator returned an incomplete timeline.');
  let previousEnd=0;
  timeline.beats.forEach((beat,i)=>{
    const words=beat.words || [];
    if(!Number.isFinite(beat.start)||!Number.isFinite(beat.end)||beat.start<previousEnd-.002||beat.end<=beat.start || !words.length)throw new Error(`Invalid timing for shot ${i+1}`);
    if(words.map(w=>w.text).join(' ')!==story.shots[i].say)throw new Error(`Caption words differ from the narration in shot ${i+1}`);
    let previous=beat.start;
    for(const w of words){
      if(!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.start<previous-.002||w.end<w.start||w.end>beat.end+.002)throw new Error(`Out-of-order word timing in shot ${i+1}`);
      previous=w.end;
    }
    previousEnd=beat.end;
  });
  if(Math.abs(previousEnd-timeline.duration)>.05)throw new Error('Narration and timeline end at different times.');
}

function paint(canvas,story,timeline,time) {
  const ctx=canvas.getContext('2d'),scale=canvas.width/720;
  ctx.save();ctx.scale(scale,scale);
  try{require('./stage.cjs').drawFrame(ctx,story,timeline,time);}finally{ctx.restore();}
}

async function encode(story,timeline,dir,opts,tools) {
  const height=opts.width*16/9, frames=Math.ceil(timeline.duration*opts.fps);
  const canvas=getCanvas().createCanvas(opts.width,height);
  const dest=path.join(dir,'encoded.mp4');
  const args=['-hide_banner','-loglevel','error','-nostdin','-y','-f','rawvideo','-pixel_format','rgba','-video_size',`${opts.width}x${height}`,'-framerate',String(opts.fps),'-i','pipe:0','-i',path.join(dir,'soundtrack.wav'),'-map','0:v:0','-map','1:a:0','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','17','-threads','6','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-metadata',`title=${story.title}`,dest];
  const child=spawn(tools.ffmpeg,args,{stdio:['pipe','ignore','pipe'],windowsHide:true});
  let diagnostic='';child.stderr.on('data',d=>{diagnostic=(diagnostic+d.toString()).slice(-5500);});
  const exited=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve():reject(new Error(`FFmpeg exited ${code}. ${diagnostic.trim()}`)));});
  function* pixels(){
    for(let i=0;i<frames;i++){
      paint(canvas,story,timeline,i/opts.fps);
      yield Buffer.from(canvas.data());
      if(i>0 && i%(opts.fps*8)===0)console.log(`Rendered ${Math.round(i/frames*100)}%`);
    }
  }
  try { await Promise.all([pipeline(Readable.from(pixels(),{objectMode:false}),child.stdin),exited]); }
  catch(error){child.kill();await exited.catch(()=>{});throw new Error([error.message,diagnostic.trim()].filter(Boolean).join('\n'));}
  const probe=spawnSync(tools.ffprobe,['-v','error','-show_streams','-show_format','-of','json',dest],{encoding:'utf8',windowsHide:true});
  if(probe.status!==0)throw new Error(`The output movie could not be read. ${probe.stderr||''}`);
  const info=JSON.parse(probe.stdout),v=info.streams.find(s=>s.codec_type==='video'),a=info.streams.find(s=>s.codec_type==='audio');
  if(v?.codec_name!=='h264'||v.width!==opts.width||v.height!==height||Number(v.nb_frames)!==frames||a?.codec_name!=='aac'||Math.abs(Number(a.duration)-timeline.duration)>.15)throw new Error('The encoded video or audio failed its delivery check.');
  return dest;
}

function contactSheet(story,timeline) {
  const indices=Array.from({length:Math.min(12,story.shots.length)},(_,i)=>Math.round(i*(story.shots.length-1)/Math.max(1,Math.min(11,story.shots.length-1))));
  const cols=Math.min(4,indices.length),width=216,height=384;
  const {createCanvas}=getCanvas(),sheet=createCanvas(cols*width,Math.ceil(indices.length/cols)*height),ctx=sheet.getContext('2d');
  ctx.fillStyle='#243440';ctx.fillRect(0,0,sheet.width,sheet.height);
  indices.forEach((index,i)=>{const b=timeline.beats[index],frame=createCanvas(width,height);paint(frame,story,timeline,b.start+(b.end-b.start)*.59);ctx.drawImage(frame,i%cols*width,Math.floor(i/cols)*height);});
  return sheet.toBuffer('image/png');
}

function fileStem(title){
  let slug=title.normalize('NFKD').replace(/\p{M}+/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/gu,'').slice(0,85).replace(/-+$/u,'')||'cartoon-short';
  if(/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/iu.test(slug))slug=`short-${slug}`;
  return slug;
}
async function publish(source,dir,name,ext) {
  for(let i=1;;i++){
    const target=path.join(dir,`${name}${i>1?`-${i}`:''}.${ext}`);
    try{await fsp.link(source,target);return target;}
    catch(err){
      if(err.code==='EEXIST')continue;
      if(!['EPERM','EOPNOTSUPP','ENOTSUP','ENOSYS','EXDEV','EACCES'].includes(err.code))throw err;
      try {await fsp.copyFile(source,target,fs.constants.COPYFILE_EXCL);return target;}catch(copyError){if(copyError.code!=='EEXIST')throw copyError;}
    }
  }
}

async function run(opts) {
  if(opts.help){console.log(help);return;}
  const story=loadStory(path.resolve(opts.input),opts.title);
  console.log(`${story.title} · ${story.shots.length} shots · ${story.shots.reduce((n,s)=>n+s.say.split(' ').length,0)} words`);
  if(opts.check)return;
  const tools=getMediaTools();getCanvas();
  const out=path.resolve(opts.outDir);await fsp.mkdir(out,{recursive:true});
  const dir=await fsp.mkdtemp(path.join(out,'.bean-short-'));
  try{
    console.log('Recording narration and timing the captions…');
    await require('./audio.cjs').buildAudio(story,dir,tools);
    const timeline=JSON.parse(await fsp.readFile(path.join(dir,'timing.json'),'utf8'));validateTiming(story,timeline);
    console.log(`Rendering ${opts.width} × ${opts.width*16/9} at ${opts.fps} fps…`);
    const master=await encode(story,timeline,dir,opts,tools);
    let imageFile;
    if(opts.contactSheet){imageFile=path.join(dir,'contact.png');await fsp.writeFile(imageFile,contactSheet(story,timeline));}
    const result=await publish(master,out,fileStem(story.title),'mp4');
    if(imageFile){const sheet=await publish(imageFile,out,path.basename(result,'.mp4')+'-frames','png');console.log(`Frames: ${sheet}`);}
    console.log(`Saved: ${result}`);return result;
  }finally{
    // This invocation owns exactly one randomly named child of its output folder.
    if(path.dirname(dir)===out && path.basename(dir).startsWith('.bean-short-'))await fsp.rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});
  }
}

if(require.main===module){Promise.resolve().then(()=>run(argumentsFor(process.argv.slice(2)))).catch(e=>{console.error(e.message);process.exitCode=1;});}
module.exports={run,argumentsFor,loadStory,validateTiming,contactSheet,fileStem};
