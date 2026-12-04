'use strict';

const {INK,WHITE,path,pen,ellipse,palette,custom} = require('./ink.cjs');
const {drawBuiltProp,propKinds} = require('./props.cjs');

const costumes = {
  kid: ['#efac49','#368986'],
  maker: ['#4b968e','#c58a68'],
  scholar: ['#8e799f','#ddbc77'],
  explorer: ['#bd9864','#388a88'],
  robot: ['#8bbab5','#ef985c'],
  duck: ['#f5c05b','#e68c48'],
};
const HAIR='#43333f', HAIR_LIGHT='#684c55', METAL='#809297';
const clip01=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=clip01(x);return x*x*(3-2*x);};
const lerpPoint=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];

function brushes(ctx,costume,accent) {
  return {
    c:ctx, main:palette(costume), trim:palette(accent),
    p:(d,fill,stroke=INK,width=1.12)=>path(ctx,d,fill,stroke,width),
    l:(d,stroke=INK,width=1.0)=>path(ctx,d,null,stroke,width),
    e:(x,y,rx,ry,fill,stroke,width=1,angle=0)=>ellipse(ctx,x,y,rx,ry,fill,stroke,width,angle)
  };
}

function poseState(placement,state) {
  const t=state.time||0;
  const pose=placement.pose||'idle';
  const strength=placement.cue ? (state.active ? ease((state.action||0)*5.7) : 0) : 1;
  const value=name=>pose===name?strength:0;
  return {
    name:pose,t,strength,
    wave:value('wave'), think:value('think'), reach:value('reach'), cheer:value('cheer'),
    surprise:value('surprise'), sad:value('sad'), point:value('point'),
    speech:clip01(Number(state.speaking)||0)*(.22+.78*Math.abs(Math.sin(t*12.3+.4))),
  };
}

function blink(t,offset) {
  const phase=((t+offset)%3.94+3.94)%3.94;
  return phase<.155 ? Math.sin(phase/.155*Math.PI)**.70 : 0;
}

function limb(b,points,robot) {
  const [a,e,h]=points,near=lerpPoint(e,a,.17),far=lerpPoint(e,h,.18);
  const draw=p=>{
    p.moveTo(...a);p.quadraticCurveTo(mix(a[0],near[0],.51),mix(a[1],near[1],.51)-.6,...near);
    p.quadraticCurveTo(...e,...far);
    p.quadraticCurveTo(mix(far[0],h[0],.5),mix(far[1],h[1],.5)+.23,...h);
  };
  pen(b.c,INK,robot?2.43:1.38,draw);
  if(robot) {
    pen(b.c,b.main.light,1.25,draw);
    b.e(e[0],e[1],1.84,1.84,b.main.shade,INK,.7);
    b.e(h[0],h[1],1.82,1.69,b.trim.base,INK,.84);
  } else b.e(h[0],h[1],1.43,1.49,INK);
}

function arms(b,q,side,robot) {
  const left=side==='rear', segment=left?0:1, drift=.38*Math.sin(q.t*2.65+(left?.4:1.1));
  const shoulder=left?[40.8,47.6]:[59.1,47.4];
  const idle=[[[32.1,57],[39.6,61.4]],[[67.2,56.5],[64.8,61.9]]];
  const positions={
    idle,
    point:[[[34.4,58],[40.7,60.2]],[[70.1,51.8],[79.2,47.1]]],
    wave:[[[33.6,57.5],[39,62]],[[69.4,46.4],[71.3+2.0*Math.sin(q.t*7.8),34.4+Math.cos(q.t*7.8)*.9]]],
    think:[[[34.7,56.4],[45.1,58.1]],[[66,54],[55.9,41.7]]],
    reach:[[[36.4,53.4],[45,50.1]],[[70.5,54.2],[80.1,52.8]]],
    cheer:[[[29.7,46.4],[25.3,34.4+Math.sin(q.t*6.3)]],[[71,44.1],[76.2,30.8-Math.sin(q.t*6.3)]]],
    surprise:[[[33.2,52],[34.5,40]],[[68.2,50.2],[64.9,39.2]]],
    sad:[[[35.6,57.4],[35.9,66]],[[62.8,58.4],[62.1,67.8]]],
  };
  const target=(positions[q.name]||idle)[segment];
  const elbow=lerpPoint(idle[segment][0],target[0],q.strength);
  const hand=lerpPoint(idle[segment][1],target[1],q.strength);
  hand[1]+=drift;
  limb(b,[shoulder,elbow,hand],robot);
  if(!left && (q.point>.15 || q.wave>.15)){
    const end=q.point>0?[hand[0]+3.0*q.point,hand[1]-.18]:[hand[0]+1.0*q.wave,hand[1]-2.0*q.wave];
    pen(b.c,INK,robot?1.05:.85,p=>{p.moveTo(hand[0]+.15,hand[1]-.3);p.lineTo(...end);});
  }
}

function footwear(b,style) {
  const m=b.main,a=b.trim;
  if(style==='robot'){
    b.l('M44 70L43 94 M56 71L58 94',INK,3.25);b.l('M44 70L43 94 M56 71L58 94',m.light,1.8);
    b.e(43.5,82.2,2.15,2,m.shade,INK,.85);b.e(57,82.3,2.15,2,m.shade,INK,.85);
    b.p('M40 93L45 93L47 95.4L46.7 97L38.6 97Q38 95.2 40 93Z',m.shade);
    b.p('M55.2 93L59 92.6Q64.8 93 65.4 95.3L64.8 97L55.2 97Z',m.shade);
    b.l('M39.5 95.9L45.4 95.9 M56.5 95.8L63.8 95.8',m.light,.65);return;
  }
  b.l('M44 69Q43.4 80 42.2 94.2 M56 69Q55.3 78 58 94.3',INK,1.55);
  const boots=style==='explorer', shoe=boots?a.shade:'#9e7159';
  if(boots){
    b.p('M40.6 87.9L44.4 88.1L43.9 94.2L46.7 94.5Q48 95.4 47.5 96.5L38.8 96.7Q38.2 95.5 39.3 94.3Z',shoe,INK,.91);
    b.p('M55.6 87.8L59.5 87.1L60.3 93.6Q65 93.5 65 96.5L55.5 96.6Z',shoe,INK,.91);
    b.l('M41 90L43.7 90.6 M56 90L58.9 89.5',a.light,.73);
  } else {
    b.l('M41 90.1L43.1 91.6L41.4 92.7 M56.6 89.6L59 91.1L57.1 92.4',shoe,.8);
    b.p('M40.5 93.8L43 94.2Q46.4 93.4 47.6 95.2L47.6 96.6L39.1 96.7Q38.3 95.5 40.5 93.8Z',shoe,INK,.79);
    b.p('M56.8 93.8L59 94Q63.3 93.3 64.3 95.4L63.9 96.7L56 96.7Q55.2 95.6 56.8 93.8Z',shoe,INK,.79);
  }
}

function tunic(b) {
  const m=b.main,a=b.trim;
  b.p('M44 41L56 41Q61.4 43 62 48L60 57L63 72.8Q57 75.1 50 73.9Q42.7 75 36.7 73L39.9 56.5L38.6 48Q38 43.9 44 41Z',m.base);
  b.p('M58.2 44.8Q62.1 46.3 59.1 55.9L61.8 72.2L58.1 73Q56 61.5 56.4 55.8Z',m.shade,null);
  b.p('M38 69.4Q49 72.4 62.1 69.5L62.8 72.7Q51 75 37.1 72.9Z',m.light,INK,.66);
  b.l('M40.5 71.6L43.5 72L44 71L47 71.3 M52.3 72L55.4 71.7L55.4 71L59.2 70.6',m.shade,.55);
  b.p('M43.3 41.8L47 42.4Q44.2 46.5 49.7 51.1Q55 55.7 60.1 57.1L59.9 61Q49 58.6 41.1 51.3Q37.5 48.1 38.3 45Z',a.base);
  b.l('M40.5 45.5Q40.8 51.4 56.6 58.1',a.light,.7);
  b.p('M39.1 58.7Q49.2 60.2 60.2 57.7L60.6 60.2Q50.4 62.5 38.8 61.5Z','#9c6756',INK,.7);
  b.p('M43 61.1L41.3 66.3L43.4 65.5L44.2 66.8L45.8 61.5Z',a.shade,INK,.62);b.e(43.2,44.1,1.65,1.6,'#f3c66d',INK,.65);
}

function apron(b) {
  const m=b.main,a=b.trim;
  b.p('M43 41L56 41Q61 42.9 63 47.6L60.5 57.4L63.3 76.1Q54.4 78.4 48 77.1Q41.4 78 36.1 76L39.1 56.3L37.2 47.9Q38.3 43.2 43 41Z',m.base);
  b.p('M58.6 44L61.6 47.1L59.3 57L62.1 75.3L58.7 76Q55.9 60 56.9 53Z',m.shade,null);
  b.p('M37.2 72.7Q49.8 75.9 62.5 72.1L63 75.9Q50 79.1 36.4 76Z',m.light,INK,.71);
  b.p('M43.8 42L45.6 42L45.2 48.4Q50.1 49 55 47.8L54.3 42.5L56.3 42.5L57.8 50.5L57.1 58.6L58.5 70.5Q49.3 73 41.7 70.4L42.8 55.6L42.3 48Z',a.base);
  b.p('M54.6 49.5L57 49.3L56.4 59L57.7 69.9L55.7 70.4Z',a.shade,null);
  b.p('M38.3 57.6Q49.4 55.9 61 56.4L61.1 58.8Q48.6 58.3 38.5 60Z',a.light,INK,.69);
  b.l('M48.9 61.8L47.3 57.8','#604856',1.22);b.p('M46.1 56.8Q48.1 56.1 48.4 59.3L47.6 59.7Z','#e5bf8a',INK,.48);
  b.p('M47 61L54.4 60.8L54.8 64Q51.7 66.8 47.5 64Z',a.shade,INK,.64);
  b.l('M44.1 67.7L46 68.2 M53.6 67.2L55.2 66.7',a.pale,.57);
}

function gown(b) {
  const m=b.main,a=b.trim;
  b.p('M43 41Q48 39.5 56 41Q60 43.3 62 48.2L60.1 56.4L64 78.6Q49 81.1 35.6 78.8L38.9 56.3L37.3 48.1Q39 43.4 43 41Z',m.base);
  b.p('M57.2 45L60.2 48.1L58.8 56.2L62.5 77.9L58.6 78.4L55.6 60.6Z',m.shade,null);
  b.p('M40.7 43.3L45.3 41.3Q47.4 48.7 52.4 52.5L58.8 44.3L60.8 47Q57.5 53.7 51.5 57.5Q44.1 52.7 40.7 43.3Z',a.base,INK,.87);
  b.l('M43.2 44.4Q47 52 51.5 54.8L58.4 47.7',a.pale,.69);
  b.p('M37 75.2Q49.9 77.6 62.6 75L63.3 78.2Q49 81 36.2 78.5Z',a.light,INK,.65);
  b.l('M41 60Q40.3 67.6 40 71.8 M56.2 60.8L57.4 72.1',m.shade,.78);
  b.p('M49.8 53.4L52.1 51.4L54.2 53.5L52.1 56Z',a.light,INK,.6);
  b.l('M40 57.5Q50 61 60.2 58',m.deep,.83);
}

function jacket(b) {
  const m=b.main,a=b.trim;
  b.p('M39 60L60.5 60L61.4 71.8L52.3 72.4L50 65.4L48.5 72.5L38 72.1Z',m.shade);
  b.p('M43 41.2L55.7 40.9Q61 43 62.3 47.5L60 54.4L62.2 65L52.6 66.1L50.2 63.2L48 66.1L37 64.8L40 53.6L37.7 47.6Q39 42.4 43 41.2Z',m.base);
  b.p('M51.5 43L56 43.3L52.1 58.7L50.4 60.8L46.6 43Z',m.pale,INK,.75);
  b.p('M42.6 42.4L46.3 42.2L50.6 58.1L43 51.6L45 49.4L40.9 48.6Z',m.light,INK,.61);
  b.p('M56.4 42.5L60 44.3L57.6 49L54.9 49.1L56.8 51L51.5 57.2Z',m.light,INK,.61);
  b.p('M42.8 41.3Q50.3 43.4 55.8 41.2L56.5 44L51.3 46.1L49.8 50.2L47.8 46.1L42.4 44.5Z',a.base,INK,.7);
  b.p('M39.7 52L46.2 53.6L45.3 57.1L39.5 56Z',m.light,INK,.64);
  b.p('M56.2 54.4L60.1 53.3L60.4 56.6L56.1 57.8Z',m.shade,INK,.64);b.l('M52.3 60.6L58.8 59.3',m.deep,.72);
  b.p('M39.1 61L59.9 59.7L60.4 62.1L38.8 63.2Z','#876950',INK,.66);
  b.e(51.6,61.3,1.5,1.3,a.light,INK,.57);
}

function robotBody(b,q) {
  const m=b.main,a=b.trim;
  b.p('M39 43L59.8 42.1L63 46L61.3 68L58.9 71.5L39.5 71.2L36.7 67.4L36.1 47Z',m.base);
  b.p('M59.6 44.2L61.5 46.4L60 67.4L57.7 70.1L55.1 69.9L57.3 48.7Z',m.shade,null);
  b.p('M39.4 46.1L56.7 45.6L56.4 54.8L39.4 55.5Z',m.pale,INK,.83);
  b.e(43,50.7,1.75,1.75,a.base,INK,.66);b.e(47.5,50.6,1.16,1.16,Math.sin(q.t*4.5)>.65?a.light:m.shade,INK,.6);
  b.l('M51.2 49.1L54.1 49 M51 51.4L54 51.4',m.deep,.73);
  b.p('M41.3 59.3L54.3 59.1L54.1 65.8L41.4 66Z',m.shade,INK,.7);
  b.l('M43.2 61.9L46.7 61.8 M48.6 61.8L51.9 61.7 M43.3 64L51.8 63.8',m.pale,.65);
  b.e(39.5,68.2,.6,.6,INK);b.e(57.5,68.1,.6,.6,INK);
}

function humanFace(b,q,kind) {
  const off={kid:.57,maker:1.55,scholar:2.13,explorer:.09}[kind];
  const shut=blink(q.t,off), eyeY=.58*q.surprise+.55*q.sad;
  const glance=.25*Math.tanh(3.4*Math.sin(q.t*4.2+off))+.48*q.point+.48*q.reach-.40*q.think;
  const localEyes=[[49.8,29.6],[60.2,28.9]];
  for(const [x,y] of localEyes){
    if(shut>.72 || (q.cheer>.5 && Math.sin(q.t*4.5)>.35)) {
      pen(b.c,INK,.92,p=>{p.moveTo(x-1.55,y+.2);p.quadraticCurveTo(x,y-1.65,x+1.65,y+.1);});
    } else {
      const squint=(kind==='maker'?.83:1)-.16*q.think+.3*q.surprise;
      b.e(x+glance,y+eyeY,1.16,Math.max(.2,1.62*(1-.7*shut)*squint),INK);
    }
  }
  const brow=.18*Math.sin(q.t*4.1+off);
  pen(b.c,INK,.93,p=>{
    p.moveTo(46.9,26.7-1.55*q.surprise+.6*q.think+.65*q.sad+brow);
    p.quadraticCurveTo(49.5,24.8-1.9*q.surprise-.5*q.think-.4*q.sad+brow,52,26.2-1.8*q.surprise-1.9*q.sad+.9*q.think+brow);
    p.moveTo(57.9,25.5-1.55*q.surprise-2.1*q.think-1.3*q.sad-brow);
    p.quadraticCurveTo(60.1,23.9-2*q.surprise-2.4*q.think-1.4*q.sad-brow,62.6,25.1-1.75*q.surprise-1.65*q.think+.8*q.sad-brow);
  });
  if(q.surprise>.38){
    b.e(55.4,36.4,1.52+q.surprise*.34,1.9+q.surprise*.56,INK);
    b.e(55.2,37.5,.71,.36,'#e09585');
  } else if(q.speech>.48 || q.cheer>.65){
    const amount=Math.max(q.speech,q.cheer*.83);
    pen(b.c,INK,1.03,p=>{p.moveTo(51.4,35.8);p.quadraticCurveTo(55,37,59.6,34.7);});
    b.c.beginPath();b.c.moveTo(51.4,35.8);b.c.quadraticCurveTo(55.2,37.7,59.6,34.7);
    b.c.quadraticCurveTo(56.1,39.3+amount*.9,53.7,38.0);b.c.closePath();b.c.fillStyle=INK;b.c.fill();
  } else {
    const smile=.65+.6*q.cheer+.36*q.wave-.58*q.think-1.65*q.sad;
    pen(b.c,INK,1,p=>{p.moveTo(51.1,35.5+q.sad);p.quadraticCurveTo(55.9,36.4+smile*2.24,60,34.9+q.sad*1.35);});
  }
  if(kind==='kid'){
    b.e(42.8,33.8,.53,.44,'#c98573');b.e(44.5,34.4,.42,.38,'#c98573');b.e(43.9,32.9,.37,.31,'#c98573');
  } else if(kind==='maker') b.l('M43.1 33.9Q42 34.1 40.9 34.6','#cc947e',.55);
}

function skinHead(b) {
  b.p('M47.8 40L53.7 40L53.5 44.1Q50.8 46.1 48.5 44.5Z',WHITE,INK,.84);
  b.p('M35.5 23C38.3 15.5 48.2 13.4 55.6 15.1C63.9 16.5 68 21.4 68 28.4C67.4 36.2 64.2 41 56.9 43.2C49.7 45.5 42 43.1 37.8 38.4C33.8 33.8 32.7 27.6 35.5 23Z',WHITE);
}

function ear(b) {
  b.e(35.5,29.9,2.55,3.23,WHITE,INK,.79,-.25);b.l('M34.6 29.8Q35.8 28.9 36.4 30.9','#bb8778',.55);
}

function kidHair(b) {
  const a=b.trim;
  b.p('M36 23Q31 20.7 28.3 23.6L30.8 24.2L29.4 26.7Q33.7 25.7 36.9 23.9Z',a.base,INK,.8);
  b.p('M34.9 23.3Q30.7 24.4 29.3 29.2L32.4 28Q32.7 25.9 35.3 24.7Z',a.shade,INK,.76);
  b.p('M34.6 28Q30.8 26.1 32.6 22Q29.8 18.4 34.1 16Q33.9 12.2 38.7 12.4Q39.4 7.8 44.2 9Q47.2 4.7 52.6 7Q58.9 4.9 61.5 9.1Q67.6 9.1 67.3 14.3Q71.7 16 73.7 12.9Q74.3 18.4 68.6 20.7Q65.1 23.1 61.6 19.9Q57.7 23.1 54.2 20.9Q50.7 23.8 47.7 21.8Q44.1 25 40.6 23.8Q38.6 26.6 35.8 27.3Z',HAIR);
  b.l('M34.1 19Q42.5 12.4 49.7 13.1 M51.9 10.6Q54.6 9.1 56.7 10.4 M61.7 13Q64.1 12 65.5 14',HAIR_LIGHT,.88);
  b.p('M33 23Q45.2 14.2 64.4 15.7L68.1 16.7L68.8 18Q50.9 15.7 33.9 25.5Z',a.base,INK,.65);b.l('M37.9 21.1Q45.9 17.4 52.9 16.9',a.light,.48);
  ear(b);
}

function makerHair(b) {
  const a=b.trim;
  b.p('M34.7 24Q31.9 17.9 36.9 12.7Q44.5 5.8 54.2 9.3Q64.9 8.2 68.3 16Q69.7 19.8 67.7 23.3Q65.3 21.9 64.1 18.8Q58.6 20.3 53.4 19.2Q45.4 23.2 39 21.7Q39.1 25.9 35.1 29.4Z',HAIR);
  b.p('M32.8 16.9Q32.7 12.4 36.4 10.4Q47.7 5.2 61.9 9Q67.6 10.8 69.1 14.3L68.6 17.6Q50.9 10.6 33.6 19.5Z',a.pale);
  b.l('M35 15.1Q48.5 8.3 63.9 12.7',a.shade,.88);b.l('M39.1 14.8L41.9 12.7L42 13.8L44.9 12.3',a.base,.55);
  b.p('M33.9 16.7Q30.1 13.6 28.4 16.5L30.4 18Q26.5 20.5 27.7 24.1L29.8 23.1L30.5 24.4Q31.3 20.2 33.9 19Z',a.light,INK,.79);
  ear(b);b.e(35.5,34.2,1.6,2.6,null,INK,1.15);b.e(35.5,34.2,1.6,2.6,null,'#f1c46f',.52);
}

function scholarHair(b) {
  b.p('M34.6 29.8Q31.8 27.5 33.8 24.1Q29.7 23 31.2 19.1L33.2 17.3Q32 12.7 36.1 13L35.3 9L40.5 11L43.9 6.1L47.6 9.2L52.5 5.9L54.4 9.1L60.6 6.9L61.5 10.7L66.9 10L66.7 14Q70.8 15.8 68.9 19.5Q64.8 21.6 61.6 19.1Q58.3 22.1 55.5 19.5Q50.6 23.1 47.1 21Q43.9 24.7 39.6 22.4Q39.3 26.9 35.5 28.5Z','#d0ccc0');
  b.l('M37.9 18.5Q41.4 14.7 43.6 15.5 M46.2 13.4L49.4 11.9 M54.9 15.6Q58.1 13.4 60.4 14.2','#f3ead9',.93);
  ear(b);
}

function explorerHat(b) {
  const m=b.main,a=b.trim;
  b.p('M33.3 25.7Q30.9 21.7 34 17.6Q40.4 9.7 51.8 11.8Q62.2 11.1 68.9 20.1L64.5 21.5L60.9 19.8Q57.3 23.2 53.4 21Q48.1 23.8 43 23Q40.5 26.9 36.3 27.1Z',HAIR);
  b.p('M36.4 17.6L39.2 8.6Q41 5.6 45.5 7L50.8 8.6L56.8 6.8Q60.6 5.8 62.4 9.8L66.5 18.2Z',m.base);
  b.p('M37 15.4Q49 12.3 64.3 15L65 18.3L36.4 19.4Z',a.shade,INK,.69);
  b.p('M28.7 20.2Q36.6 18.6 42.1 17.1Q52.2 14.8 63.6 17Q68.4 17.1 71.7 14.6Q74.4 16.4 72 19.4Q68.8 22.9 61.8 21.1Q50.4 18.4 39.3 21.8Q31.3 25.1 28.7 21.6Z',m.light);
  b.l('M39.6 10.5Q40.3 8.5 44.2 9.4 M53.5 10.5L57.7 8.8',m.pale,.77);ear(b);
}

function spectacles(b) {
  b.e(50.1,29.8,4.3,3.95,null,INK,.83);b.e(60.6,29.1,4.05,3.75,null,INK,.83);
  b.l('M54.2 29.1Q55.3 28.2 56.7 28.5 M45.6 28.8L37.7 27.5 M64.4 27.9L66.5 27.5',INK,.68);
  b.l('M47.6 28Q47.9 26.9 49.2 26.6 M58.6 27.6L59.8 26.5','#c6d1ca',.52);
}

function robotHead(b,q) {
  const m=b.main,a=b.trim;
  b.l('M49.6 14.9L47.8 7.1',INK,1.05);b.e(47.6,6,2.55,2.45,a.base,INK,.91);b.e(46.9,5.3,.66,.56,a.pale);
  b.p('M32.6 21.1L35.8 16.7L60.4 14.5L66.3 18.2L67.3 36.7L63.6 41L38.9 42.6L33.7 39.4Z',m.base);
  b.p('M61.4 16.5L65.1 19.1L65.9 36.3L63.3 39.8L60.6 39.8L63 36.8Z',m.shade,null);
  b.p('M36.5 22.3L60.9 20.3L62.9 22.5L63.4 34.6L60.9 37.3L38.4 38.7L36 36.6Z','#f4fbf1',INK,.94);
  b.p('M32.4 24.4L34.6 24.5L34.9 33.9L32.6 35L30.9 33.2L30.5 26.2Z',a.base,INK,.86);
  b.p('M66.5 22.1L68.8 22L70 24.1L70 29.3L67.6 31.1L66.6 30.3Z',a.shade,INK,.76);
  b.l('M38 18.6L53.5 17.4',m.pale,.78);
  const closed=blink(q.t,2.2), d=q.point*.6+q.reach*.5;
  if(closed>.65||q.cheer>.45){
    b.l('M40 28.7Q42 25.9 44.1 28 M52.8 27.3Q55 25 57 27.1',m.deep,1.1);
  } else {
    b.e(43.9+d,28.9,1.35,Math.max(.35,1.75*(1-closed)+.35*q.surprise),m.deep);
    b.e(56+d,27.8,1.35,Math.max(.35,1.75*(1-closed)+.35*q.surprise),m.deep);
  }
  pen(b.c,INK,.67,p=>{p.moveTo(41,25.1-q.surprise);p.lineTo(45.5,24.9-q.surprise-1.5*q.sad);p.moveTo(53.1,24-q.think*1.3-q.surprise);p.lineTo(57.5,23.8-q.think*2-q.surprise+.5*q.sad);});
  if(q.surprise>.4||q.speech>.6)b.e(50.6,33.4,1.75,1.48+q.surprise*.35,m.deep);
  else pen(b.c,m.deep,.92,p=>{p.moveTo(47.7,33.1+q.sad*.6);p.quadraticCurveTo(50.4,35.6-4*q.sad,53.9,32.6+q.sad*.75);});
  b.p('M44.6 42.1L55.8 41.4L55.7 43.9L44.8 44.3Z',METAL,INK,.72);
}

function drawHead(b,style,q) {
  const ctx=b.c;
  const tilt=(.09*q.think-.105*q.surprise+.10*q.sad-.035*q.wave+.03*q.point
    + .013*Math.sin(q.t*2.4+(style==='maker' ? .9 : 0)));
  ctx.save();ctx.translate(50,40.7);ctx.rotate(tilt);ctx.translate(-50,-40.7);
  if(style==='robot') robotHead(b,q);
  else {
    if(style==='maker'){
      b.p('M31.3 17.4C26.7 17 24.1 13.2 25.2 9.4Q25.2 4.8 29.7 3.8Q33.1 .6 38.4 3.4Q42.3 4.3 42.7 9.4L39.7 15.9Z',HAIR);
      b.l('M27.7 10.1Q27.8 7.1 30.6 6 M30.4 13.8Q34 15.4 36.7 13.1',HAIR_LIGHT,.75);
    }
    skinHead(b);
    ({kid:kidHair,maker:makerHair,scholar:scholarHair,explorer:explorerHat})[style](b);
    humanFace(b,q,style);
    if(style==='scholar')spectacles(b);
  }
  ctx.restore();
}

const HEAD='M35.5 23C38.3 15.5 48.2 13.4 55.6 15.1C63.9 16.5 68 21.4 68 28.4C67.4 36.2 64.2 41 56.9 43.2C49.7 45.5 42 43.1 37.8 38.4C33.8 33.8 32.7 27.6 35.5 23Z';

// Seen from behind: the same silhouette with the garment back, the back of the head, and no face.
function backBody(b,style) {
  const m=b.main,a=b.trim;
  if(style==='robot'){
    b.p('M38 44L62 43L64 70L36 71Z',m.base);b.p('M42 49L58 48.5L58.5 64L41.5 64.5Z',m.shade,INK,.8);
    b.l('M44 53L56 52.6 M44 57L56 56.6 M44 61L56 60.6',m.light,.8);return;
  }
  const long=style==='maker'||style==='scholar';
  b.p(long?'M43 41L57 41Q62 43 63 48L60.6 57L64 77Q50 80 36 77L39.4 57L37 48Q38 43 43 41Z':'M44 41L56 41Q61.4 43 62 48L60 57L63 72.8Q57 75.1 50 73.9Q42.7 75 36.7 73L39.9 56.5L38.6 48Q38 43.9 44 41Z',m.base);
  b.p(long?'M41 45Q43 60 40.5 76L44 76.6Q46 60 44 45Z':'M41 45Q43 58 40 72L43.5 72.8Q45.5 58 44 45Z',m.shade,null);
  if(style==='kid'||style==='explorer'){
    b.p('M39.1 58.7Q49.2 60.2 60.2 57.7L60.6 60.2Q50.4 62.5 38.8 61.5Z','#9c6756',INK,.7);
    b.p('M57 41.8L53.3 42.4Q56 47 50.4 51.1Q45 55.5 39.9 57.1L40.1 61Q51 58.6 58.9 51.3Q62.5 48 61.7 45Z',a.base);
  } else if(style==='maker'){
    b.p('M38.8 57.6Q50 56.2 61.2 56.8L61.2 59.2Q50 58.6 38.6 60Z',a.light,INK,.69);
    b.p('M50 58Q45 54.5 44 57.5Q44.5 61 50 59Z M50 58Q55 54.5 56 57.5Q55.5 61 50 59Z',a.base,INK,.7);
    b.l('M49 59.5L46.5 66 M51 59.5L53.5 66',a.base,1.4);
    b.l('M44.5 42.5L49 56 M55.5 42.5L51 56',a.base,1.1);
  } else {
    b.p('M37 75.2Q49.9 77.6 62.6 75L63.3 78.2Q49 81 36.2 78.5Z',a.light,INK,.65);b.l('M40 57.5Q50 61 60.2 58',m.deep,.83);
  }
}

function backHead(b,style) {
  const ctx=b.c,m=b.main,a=b.trim;
  if(style==='robot'){
    b.l('M50.4 14.9L52.2 7.1',INK,1.05);b.e(52.4,6,2.55,2.45,a.base,INK,.91);
    b.p('M33.7 21.1L36.9 16.7L63.4 14.5L67.3 18.2L66.3 39.4L61.1 42.6L36.4 41L32.7 36.7Z',m.base);
    b.p('M39 22L61 20.6L61.5 36L39.5 37Z',m.shade,INK,.8);b.e(45,29,1.6,1.6,a.light,INK,.6);b.e(55,28.6,1.6,1.6,a.light,INK,.6);
    b.p('M44.6 42.1L55.8 41.4L55.7 43.9L44.8 44.3Z',METAL,INK,.72);return;
  }
  b.p('M47.8 40L53.7 40L53.5 44.1Q50.8 46.1 48.5 44.5Z',WHITE,INK,.84);
  ear(b);b.e(66.3,29.9,2.55,3.23,WHITE,INK,.79,.25);
  const hairColor=style==='scholar'?'#d0ccc0':HAIR;
  ctx.save();
  const clip=new (require('./runtime.cjs').getCanvas().Path2D)(HEAD);
  b.p(HEAD,WHITE,null);ctx.clip(clip);
  const low=style==='scholar'?42.5:42;
  b.p(`M30 10L72 10L72 ${low-3}Q51 ${low+7} 30 ${low-3}Z`,hairColor,null);
  b.l('M40 20Q45 30 43 36 M51 18Q52 28 50 37 M60 20Q57 30 58 35',style==='scholar'?'#f3ead9':HAIR_LIGHT,.8);
  ctx.restore();
  b.p(HEAD,null,INK,1.12);
  if(style==='kid'){
    b.p('M33.4 21.5Q50 15.5 67.6 21.5L68.2 24.4Q50 18.6 33.2 24.7Z',a.base,INK,.65);
    b.p('M50 21.4L45.5 30.5L48.6 30L50.6 23.4L52.6 30.2L55.5 30.6Z',a.base,INK,.7);
  } else if(style==='maker'){
    b.p('M33 18.6Q50 8 68 18.6L68.4 21.6Q50 12.2 33 21.8Z',a.pale,INK,.7);
    b.e(50.3,9.5,7.2,5.8,HAIR,INK,.9);b.l('M46 8.6Q50 6.4 54.6 8.8',HAIR_LIGHT,.75);
  } else if(style==='explorer'){
    b.p('M36.4 17.6L39.2 8.6Q41 5.6 45.5 7L50.8 8.6L56.8 6.8Q60.6 5.8 62.4 9.8L66.5 18.2Z',m.base);
    b.p('M37 15.4Q49 12.3 64.3 15L65 18.3L36.4 19.4Z',a.shade,INK,.69);
    b.p('M27.3 20.2Q50 13.6 72.7 20.2Q74.4 22.4 70 22.6Q50 17.6 30 22.6Q25.6 22.4 27.3 20.2Z',m.light);
  }
}

function drawBackHumanoid(b,style,q) {
  const ctx=b.c,robot=style==='robot';
  footwear(b,style);
  const bob=.39*Math.sin(q.t*2.6)-q.cheer*.52*Math.abs(Math.sin(q.t*5));
  ctx.save();ctx.translate(0,bob);
  // From behind, both arms hang beside the body; mirrored front poses would read backwards.
  const rest={...q,name:q.name==='cheer'||q.name==='wave'||q.name==='surprise'?q.name:'idle'};
  arms(b,rest,'rear',robot);arms(b,{...rest,point:0,wave:rest.wave},'front',robot);
  backBody(b,style);
  ctx.save();ctx.translate(50,40.7);ctx.rotate(.013*Math.sin(q.t*2.4)+.06*q.sad);ctx.translate(-50,-40.7);backHead(b,style);ctx.restore();
  ctx.restore();
}

function drawHumanoid(b,style,q) {
  const ctx=b.c,robot=style==='robot';
  if(q.away)return drawBackHumanoid(b,style,q);
  footwear(b,style);
  const bob=(robot ? .23 : .39)*Math.sin(q.t*2.6)+(q.sad*.78-q.surprise*.95)-q.cheer*.52*Math.abs(Math.sin(q.t*5));
  ctx.save();ctx.translate(0,bob);
  if(style==='explorer'){
    b.p('M38.8 45Q35.5 42.5 32.8 44.8L30.5 57.4L31 62.9L38 64.7L40 59.1Z',b.trim.shade);
    b.p('M32.4 47.2L38.4 48.2L37.7 52.2L31.7 51.5Z',b.trim.base,INK,.64);
    b.l('M32.5 59L36.9 60',b.trim.light,.65);
  }
  arms(b,q,'rear',robot);
  if(robot)robotBody(b,q);
  else ({kid:tunic,maker:apron,scholar:gown,explorer:jacket})[style](b);
  drawHead(b,style,q);
  arms(b,q,'front',robot);
  ctx.restore();
}

function duck(b,q) {
  const ctx=b.c,m=b.main,a=b.trim;
  const headTilt=.07*Math.sin(q.t*2.8)+.15*q.think-.13*q.surprise+.1*q.sad;
  const bob=.48*Math.sin(q.t*3.7)-q.cheer*Math.abs(Math.sin(q.t*5.4))*2.0;
  ctx.save();ctx.translate(0,bob);
  for(let i=0;i<2;i++){
    ctx.save();ctx.translate(38+i*18,71);ctx.rotate(.15*Math.sin(q.t*4+i*2)+.25*q.cheer*Math.sin(q.t*6+i*2));
    b.p('M-2 -3L2 -3L2.4 5L8 8.4L4.3 9L3 11L-.5 9.2L-5 10L-3.6 7.1Z',a.base,INK,1.14);ctx.restore();
  }
  b.p('M12 48Q22 56 33 52C47 45 67 45 76 55C82 63 73 72 62 76C46 82 27 75 18 66Q9 61 9 55L14 57Q9 51 12 48Z',m.base);
  b.p('M18 62Q34 82 66 70L74 65Q70 75 55 77Q31 81 18 64Z',m.shade,null);
  ctx.save();ctx.translate(64,44);ctx.rotate(headTilt);ctx.translate(-64,-44);
  b.p('M49 53C41 40 49 26 62 25Q66 25 65.3 19.5Q68.5 20.3 69.7 24Q71.4 19.7 74.8 19.8Q74.7 23.3 73.6 25.5C85 29 88 39 82.2 48.8Q80.2 56.5 70.2 60Q59.7 63 50.9 56.3Z',m.light,null);
  b.l('M50 54C40 41 48 26.6 62 25Q66 25 65.3 19.5Q68.5 20.3 69.7 24Q71.4 19.7 74.8 19.8Q74.7 23.3 73.6 25.5C85 29 88 39 82.2 48.8Q80.5 53.4 76.6 56.5',INK,1.44);
  b.l('M54.1 33.8Q56.8 30 60.2 30',m.pale,1.35);
  const open=Math.max(q.speech,q.cheer*.65,q.surprise);
  pen(ctx,INK,1,p=>{p.moveTo(77,48.6);p.quadraticCurveTo(84.5,52.7+open*3.9,90.7,48.4);});
  ctx.beginPath();ctx.moveTo(78.1,46.8);ctx.lineTo(91.5,46.8);ctx.quadraticCurveTo(86.6,53.7+open*4.2,78,49.1);ctx.closePath();ctx.fillStyle=a.shade;ctx.fill();ctx.lineWidth=1.12;ctx.strokeStyle=INK;ctx.stroke();
  b.p('M77.8 44.7Q83.4 47.7 92.2 45.6Q94 47.9 90.4 49.4Q83.6 50.7 77.3 48.3Z',a.base,INK,1.1);
  const closed=blink(q.t,.7)>.7||q.cheer>.5;
  if(closed) b.l('M70.4 41.9Q72.4 38.9 74.8 41.7',INK,1.17);
  else {b.e(73.2,40.8,1.72,2.19+.35*q.surprise,INK);b.e(73.7,40.13,.49,.5,WHITE);}
  pen(ctx,INK,.69,p=>{p.moveTo(70.8,36.7-q.surprise-q.think);p.quadraticCurveTo(73.2,35.2-q.think*1.15-q.surprise,74.9,36.1+q.sad);});
  b.e(67.6,45.8,2.0,.9,a.light);ctx.restore();
  ctx.save();ctx.translate(45.5,58);
  ctx.rotate(.05+q.wave*(.7+.17*Math.sin(q.t*11.7))+.65*q.cheer+.33*q.point+.23*q.reach-.15*q.sad);
  b.p('M5 -1Q-3 3 -17 -4Q-18 .1 -14 4Q-18 3 -21 1Q-20 9 -11 10Q-.2 12 6 6Z',m.base,null);
  b.l('M5 -1Q-3 3 -17 -4Q-18 .1 -14 4Q-18 3 -21 1Q-20 9 -11 10Q-1 11 4 7',m.deep,1.02);
  b.l('M-11 2.4Q-4 5 1.2 3.7',m.light,.93);ctx.restore();ctx.restore();
}

function iconSpace(ctx,size,facing) {
  ctx.scale((facing==='left'?-1:1)*size/100,size/100);
  ctx.translate(-50,-50);
  ctx.lineJoin='round';ctx.lineCap='round';
}

function clippedArt(ctx,artDef,fallback) {
  ctx.beginPath();ctx.rect(0,0,100,100);ctx.clip();
  custom(ctx,artDef,fallback);
}

function drawActor(ctx,definition,placement,sizePx,state={},artDef) {
  ctx.save();
  try {
    iconSpace(ctx,sizePx,placement.facing);
    const q=poseState(placement,state);q.away=placement.facing==='away';
    if(artDef){
      // Custom silhouettes are rigid cutouts. Pose changes lean the whole drawing.
      ctx.translate(50,64);
      ctx.rotate(q.think*.095-q.surprise*.11+q.sad*.085+q.wave*.055*Math.sin(q.t*6)+q.reach*.07);
      ctx.translate(-50,-64);
      clippedArt(ctx,artDef,definition.color||INK);
      return;
    }
    if(!Object.hasOwn(costumes,definition.style))throw new Error('Unknown actor illustration: '+definition.style);
    const defaults=costumes[definition.style];
    const b=brushes(ctx,definition.color||defaults[0],definition.accent||defaults[1]);
    if(definition.style==='duck')duck(b,q);else drawHumanoid(b,definition.style,q);
  } finally {ctx.restore();}
}

function drawProp(ctx,placement,sizePx,state={},artDef) {
  ctx.save();
  try {
    iconSpace(ctx,sizePx,placement.facing);
    if(artDef)clippedArt(ctx,artDef,placement.color||INK);
    else drawBuiltProp(ctx,placement.kind,placement.color,state);
  } finally {ctx.restore();}
}

module.exports={drawActor,drawProp,propKinds,actorStyles:Object.keys(costumes)};
