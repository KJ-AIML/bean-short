'use strict';

const {drawActor, drawProp} = require('./art.cjs');
const {drawSetting} = require('./scenery.cjs');
const {cueTime} = require('./story.cjs');
const {getCanvas} = require('./runtime.cjs');
const {custom} = require('./ink.cjs');

const W=720, H=1280, TAU=2*Math.PI;
const INK='#302738', PAPER='#fff0cc', GOLD='#f5c46a';
const darkSets=new Set(['night','space','diagram']);
const memory=new WeakMap();
const isDark=(data,set)=>darkSets.has(set)||Boolean(data.sets.get(set)?.dark);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,v)=>a+(b-a)*v;
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};

function lastStarted(entries,time) {
  let a=0,b=entries.length;
  while(a<b){const m=(a+b)>>>1;if(entries[m].start<=time)a=m+1;else b=m;}
  return a-1;
}

function captionPairs(words) {
  const groups=[];
  for(let i=0;i<words.length;i++){
    const one=words[i],two=words[i+1],pair=[one];
    if(two && !/[.!?…:;][”'’")\]]*$/.test(one.text) && two.start-one.end<.31 && (one.text+two.text).length<=24) {
      pair.push(two);i++;
    }
    groups.push({start:one.start,end:pair[pair.length-1].end,words:pair});
  }
  return groups;
}

function compile(story,timeline) {
  const saved=memory.get(story);
  if(saved && saved.timeline===timeline)return saved;
  const cast=new Map(story.cast.map(item=>[item.id,item]));
  const art=new Map(story.art.map(item=>[item.id,item]));
  const shots=story.shots.map((shot,i)=>{
    const beat=timeline.beats[i];
    const actors=shot.actors.map(item=>({item,def:cast.get(item.id),cue:cueTime(beat,item.cue)}));
    const props=shot.props.map(item=>({item,cue:cueTime(beat,item.cue)}));
    const speaker=actors.reduce((best,entry)=>{
      const score=Math.abs(entry.item.x-(shot.focusX??.43))+(entry.def.style==='duck'?.45:0);
      return !best||score<best.score?{entry,score}:best;
    },null)?.entry;
    return {shot,beat,actors,props,speaker,effectAt:cueTime(beat,shot.cue),captions:captionPairs(beat.words)};
  });
  const sets=new Map((story.sets||[]).map(item=>[item.id,item]));
  const data={timeline,art,sets,shots,titleLayout:null,transition:null,bounds:new Map(),probe:null};memory.set(story,data);return data;
}

function camera(shot,t,progress,index) {
  const f=ease(progress),mode=shot.camera??'push',fx=(shot.focusX??.50)*W,fy=(shot.focusY??.49)*H;
  const driftX=2.8*Math.sin(t*.53+index*.26),driftY=1.9*Math.sin(t*.63+index*.19);
  let zoom=1.0,pan=0,orbit=0;
  switch(mode) {
    case 'wide': zoom=.996+.011*f;orbit=.012*Math.sin(t*.27);break;
    case 'push': zoom=1.0+.088*f;orbit=mix(-.021,.019,f);break;
    case 'pull': zoom=mix(1.092,1.0,f);orbit=mix(.017,-.019,f);break;
    case 'left': pan=mix(11,-16,f);orbit=mix(.051,-.048,f);zoom=1.035;break;
    case 'right': pan=mix(-11,16,f);orbit=mix(-.051,.048,f);zoom=1.035;break;
    case 'detail': zoom=1.075+.112*f;orbit=mix(-.016,.016,f);break;
  }
  const pitch=.163+.0027*Math.cos(t*.41),yaw=-.025+orbit+.0040*Math.sin(t*.37);
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const d=4.47,tx=0,ty=1.49,tz=.05,eyeX=tx+d*sy*cp,eyeY=ty+d*sp,eyeZ=tz+d*cy*cp;
  const mx=pan+driftX,my=driftY;
  const map=(x,y)=>({x:fx+(x-fx)*zoom+mx,y:fy+(y-fy)*zoom+my});
  function project(x,y,z) {
    const dx=x-eyeX,dy=y-eyeY,dz=z-eyeZ,depth=-(dx*sy*cp+dy*sp+dz*cy*cp);
    const s=1175/Math.max(.055,depth);
    const pos=map(360+s*(dx*cy-dz*sy),612-s*(-dx*sy*sp+dy*cp-dz*cy*sp));
    return {...pos,depth,scale:s*zoom};
  }
  return {zoom,map,project};
}

function round(c,x,y,w,h,r) {c.beginPath();c.roundRect(x,y,w,h,Math.min(r,h*.5,w*.5));}
function font(c,size,family) {c.font=`${size}px ${family}, sans-serif`;}

function wrap(c,text,width) {
  // A long URL, serial number, or single unspaced title still stays on-screen.
  const chunks=[];
  for(const word of text.trim().split(/\s+/u)) {
    if(c.measureText(word).width<=width){chunks.push(word);continue;}
    let part='';
    for(const letter of word) {
      if(part && c.measureText(part+letter).width>width){chunks.push(part);part='';}
      part+=letter;
    }
    if(part)chunks.push(part);
  }
  const lines=[];let line='';
  for(const word of chunks) {
    const next=line?`${line} ${word}`:word;
    if(line && c.measureText(next).width>width){lines.push(line);line=word;}
    else line=next;
  }
  if(line)lines.push(line);return lines;
}

function titleLayout(c,data,text) {
  if(data.titleLayout)return data.titleLayout;
  let lines=[],size=72;
  for(;size>=30;size-=2){font(c,size,'BeanTitle');lines=wrap(c,text,620);if(lines.length<=2 || (size<=46 && lines.length<=3))break;}
  size=Math.max(size,30);font(c,size,'BeanTitle');lines=wrap(c,text,620);
  const step=size*1.045,top=75,bottom=top+step*lines.length;
  return data.titleLayout={lines,size,step,top,bottom};
}

function drawTitle(c,title,dark,alpha) {
  if(alpha<=.005)return;
  c.save();c.globalAlpha*=alpha;
  const g=c.createLinearGradient(0,0,0,title.bottom+39);
  const color=dark?'31,36,53':'252,232,186';
  g.addColorStop(0,`rgba(${color},.56)`);g.addColorStop(.69,`rgba(${color},.42)`);g.addColorStop(1,`rgba(${color},0)`);
  c.fillStyle=g;c.fillRect(0,0,W,title.bottom+39);
  const yy=title.top-(1-alpha)*3; font(c,title.size,'BeanTitle');c.textAlign='center';c.textBaseline='top';
  c.fillStyle=dark?'#4c4354':'rgba(225,182,126,.69)';
  title.lines.forEach((line,i)=>c.fillText(line,359,yy+i*title.step+2.8,620));
  c.fillStyle=dark?'#f9e6bc':INK;title.lines.forEach((line,i)=>c.fillText(line,358,yy+i*title.step,620));
  c.restore();
}

function tag(c,text,position,theme,maxWidth=360) {
  font(c,22,'BeanLabel');let words=wrap(c,text,maxWidth-34),size=22;
  while(words.length>2 && size>16){size--;font(c,size,'BeanLabel');words=wrap(c,text,maxWidth-34);}
  const textW=Math.min(maxWidth-34,Math.max(...words.map(line=>c.measureText(line).width))),step=size*1.14;
  const w=textW+32,h=words.length*step+14,x=clamp(position.x-w/2,24,W-24-w),y=clamp(position.y-h/2,18,H-h-20);
  round(c,x,y,w,h,9);c.fillStyle=theme==='dark'?'rgba(35,56,60,.94)':'rgba(251,237,204,.94)';c.fill();
  c.strokeStyle=theme==='dark'?'#8fae9c':'#b19374';c.lineWidth=1.1;c.stroke();
  font(c,size,'BeanLabel');c.textAlign='center';c.textBaseline='middle';c.fillStyle=theme==='dark'?PAPER:'#44383c';
  words.forEach((word,i)=>c.fillText(word,x+w/2,y+7+step*(i+.50),maxWidth-34));
  return {x:x+w/2,y,h};
}

function drawCaption(c,record,time) {
  const {captions,beat}=record,index=lastStarted(captions,time);
  if(index<0)return;
  const group=captions[index],next=captions[index+1];
  const limit=Math.min(beat.end,next?.start??Infinity,group.end+.18);
  if(time>=limit)return;
  const words=group.words,activeIndex=Math.max(0,lastStarted(words,time));
  const printed=words.map(word=>word.text);
  let size=64,widths,total,space;
  for(;;){
    font(c,size,'BeanCaption');space=c.measureText(' ').width; widths=printed.map(word=>c.measureText(word).width);
    total=widths.reduce((a,b)=>a+b,0)+space*(widths.length-1);if(total<=612||size<=32)break;size-=2;
  }
  const capWidth=Math.min(612,total),pop=ease((time-group.start)/.09),scale=.973+.027*pop;
  c.save();
  if(!next || next.start-group.end>.22)c.globalAlpha*=1-ease((time-(limit-.105))/.105);
  c.translate(360,1038+3.4*(1-pop));c.scale(scale*Math.min(1,capWidth/Math.max(1,total)),scale);
  let left=-total/2;c.textBaseline='alphabetic';c.textAlign='left';c.lineJoin='round';
  for(let i=0;i<printed.length;i++) {
    c.strokeStyle='rgba(43,33,45,.45)';c.lineWidth=size*.175;c.strokeText(printed[i],left,4);
    c.strokeStyle='#322b39';c.lineWidth=size*.133;c.strokeText(printed[i],left,0);
    c.fillStyle=i===activeIndex && time<=words[i].end+.04?'#ffdc88':'#fff6e4';c.fillText(printed[i],left,0);left+=widths[i]+space;
  }
  c.restore();
}

function paintedBounds(data,entry) {
  const item=entry.item,actor=Boolean(entry.def);
  const key=actor?`actor/${entry.def.style}/${item.pose}/${item.facing}`:`prop/${item.kind}/${item.facing}`;
  if(data.bounds.has(key))return data.bounds.get(key);
  // The artwork can occupy any part of its square. Measure it once so a
  // narrow feather, a broad duck, and a custom cutout use their actual edges.
  if(!data.probe)data.probe=getCanvas().createCanvas(120,120);
  const g=data.probe.getContext('2d');g.clearRect(0,0,120,120);g.save();g.translate(60,60);
  const pose={time:.47,progress:.40,action:.81,active:true,speaking:.4};
  if(actor)drawActor(g,entry.def,item,100,pose,data.art.get(entry.def.style));
  else drawProp(g,item,100,pose,data.art.get(item.kind));
  g.restore();
  const pixels=g.getImageData(0,0,120,120).data;
  let left=120,right=-1,top=120,bottom=-1;
  for(let y=0;y<120;y++)for(let x=0;x<120;x++) {
    if(pixels[4*(y*120+x)+3]<24)continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const bounds=right<0?[-.50,-.50,.50,.50]:[(left-60)/100,(top-60)/100,(right+1-60)/100,(bottom+1-60)/100];
  data.bounds.set(key,bounds);return bounds;
}

function rotateBounds(bounds,angle) {
  if(Math.abs(angle)<.00001)return bounds;
  const [l,t,r,b]=bounds,ca=Math.cos(angle),sa=Math.sin(angle);
  const corners=[[l,t],[r,t],[r,b],[l,b]].map(([x,y])=>[x*ca-y*sa,x*sa+y*ca]);
  const xx=corners.map(q=>q[0]),yy=corners.map(q=>q[1]);
  return [Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy)];
}

function place(entry,record,data,cam,time,topBand) {
  const a=entry.item,actor=Boolean(entry.def),beat=record.beat;
  const elapsed=time-entry.cue,active=elapsed>=-0.000001;
  if(a.enter && !active)return null;
  const remaining=Math.max(.03,beat.end-entry.cue),progress=clamp((time-beat.start)/Math.max(.03,beat.end-beat.start));
  const action=clamp(Math.max(0,elapsed)/remaining),travel=ease(Math.max(0,elapsed)/Math.max(.030,remaining*.78));
  const seconds=Math.max(0,elapsed),facing=a.facing==='left'?-1:1;
  let nx=mix(a.x,a.toX??a.x,travel),ny=mix(a.y,a.toY??a.y,travel),size=mix(a.size,a.toSize??a.size,travel)*W*cam.zoom;
  let angle=0,dx=0,dy=0,scale=1;
  if(active) switch(a.motion) {
    case 'bob': dy=-size*.021*(1-Math.cos(seconds*5.7));break;
    case 'float': dy=-size*.025*Math.sin(seconds*2.6);dx=size*.018*Math.sin(seconds*1.4);angle=.038*Math.sin(seconds*2.0);break;
    case 'bounce':dy=-size*.105*Math.abs(Math.sin(seconds*4.60));break;
    case 'slide':if(a.toX===undefined)dx=facing*size*.19*travel;break;
    case 'spin':angle=facing*seconds*2.45;break;
    case 'pulse':scale=1+.078*Math.sin(seconds*5.0);break;
    case 'shake':dx=size*.028*Math.sin(seconds*35)*Math.exp(-seconds*2.05);angle=.100*Math.sin(seconds*24)*Math.exp(-seconds*1.8);break;
    case 'rise':if(a.toY===undefined)dy=-size*.26*travel;break;
    case 'fall':if(a.toY===undefined)dy=size*.26*travel;break;
    case 'swing':angle=.20*Math.sin(seconds*3.65);dx=-Math.sin(angle)*size*.18;break;
    case 'roll':{
      if(a.toX===undefined)dx=facing*size*.52*travel;
      const distance=(nx-a.x)*W+dx;angle=distance/(Math.max(1,size)*.41);break;
    }
  }
  const enter=a.enter?ease(seconds/.22):1;
  size*=scale*(a.enter ? .89+.11*enter : 1);
  if(size<=0)return null;
  const [left,up,right,down]=rotateBounds(paintedBounds(data,entry),angle);
  const pad=actor ? .025 : .012;
  const low=topBand,high=975;
  size=Math.min(size,(W-40)/(right-left+2*pad),(high-low)/(down-up+2*pad));
  const loc=cam.map(nx*W,ny*H);
  const x=clamp(loc.x+dx,20-(left-pad)*size,W-20-(right+pad)*size);
  const y=clamp(loc.y+dy,low-(up-pad)*size,high-(down+pad)*size);
  const widx=lastStarted(beat.words,time),word=beat.words[widx];
  const speaking=entry===record.speaker && word && time>=word.start && time<word.end ? .58+.40*Math.sin(TAU*5.6*(time-word.start)) : 0;
  return {entry,x,y,size,angle,alpha:enter,foot:y+down*size,head:y+up*size,center:x+(left+right)*size/2,state:{time,progress,action,active,speaking}};
}

function paintItem(c,placed,record,art) {
  const {entry,x,y,size,angle,alpha,state}=placed,a=entry.item;
  if(alpha<=.001)return;
  c.save();c.globalAlpha*=alpha;
  const grounds=!['diagram','space','ocean'].includes(record.shot.set);
  if(entry.def && grounds && y>H*.39 && a.motion!=='float'){
    c.beginPath();c.ellipse(placed.center+size*.012,placed.foot+size*.003,size*.165,Math.max(2,size*.020),0,0,TAU);
    c.fillStyle='rgba(67,58,56,.13)';c.fill();
  }
  c.translate(x,y);c.rotate(angle);
  if(entry.def) {
    const placement=a.cue&&!state.active?{...a,pose:'idle'}:a;
    drawActor(c,entry.def,placement,size,state,art.get(entry.def.style));
  } else drawProp(c,a,size,state,art.get(a.kind));
  c.restore();
}

function sparkle(c,x,y,r,color) {
  c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x+r*.16,y-r*.17,x+r*.77,y);
  c.quadraticCurveTo(x+r*.16,y+r*.16,x,y+r);c.quadraticCurveTo(x-r*.15,y+r*.18,x-r*.77,y);c.quadraticCurveTo(x-r*.16,y-r*.15,x,y-r);
  c.fillStyle=color;c.fill();
}
function effects(c,record,time,locations) {
  const kind=record.shot.effect,elapsed=time-record.effectAt;if(!kind||kind==='none'||elapsed<0)return;
  const sh=record.shot,primary=locations.find(o=>!o.entry.def && o.entry.item.cue===sh.cue)??locations.find(o=>!o.entry.def)??locations[0];
  const cx=sh.focusX!==undefined?clamp(sh.focusX*W,38,W-38):primary?.x??360;
  const cy=sh.focusY!==undefined?clamp(sh.focusY*H,90,976):primary?.y??650;
  c.save();c.lineCap='round';
  if(kind==='rain'||kind==='snow'||kind==='dust'){
    c.globalAlpha*=ease(elapsed/.26);
    const snow=kind==='snow',rain=kind==='rain',count=rain?63:snow?52:27;
    for(let i=0;i<count;i++){
      const seed=((i*73+33)%count)/count,phase=((i*177+17)%211)/211;
      const y=(-50+(phase+elapsed*(rain?.61:snow?.085:.036)*(1+(i%8)*.064))%1*1120);
      const x=((seed*780+Math.sin(elapsed*(rain?.8:.72)+i)*14+(rain?-elapsed*108:elapsed*6))%780+780)%780-30;
      if(rain){c.strokeStyle='rgba(158,201,201,.59)';c.lineWidth=1.4+i%3*.44;c.beginPath();c.moveTo(x,y);c.lineTo(x-5,y+19+(i%8));c.stroke();}
      else {const r=snow?2.1+i%4*.61:1.25+i%3*.49;c.fillStyle=snow?'rgba(253,248,228,.78)':'rgba(238,206,141,.67)';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
    }
  }else{
    const duration=kind==='sparkle'?1.55:kind==='splash'?1.21:.72,f=clamp(elapsed/duration);
    if(f<1) {
      c.globalAlpha*=Math.sin(Math.PI*Math.pow(f,.75));
      if(kind==='sparkle')for(let i=0;i<10;i++){
        const v=i*2.39996+.30,r=(40+i%4*11)*(1+.65*f),x=cx+r*Math.cos(v),y=cy+r*Math.sin(v)*.80;
        sparkle(c,x,y,(4+i%3*2.9)*(1+.22*Math.sin(f*8+i)),i%2?PAPER:GOLD);
      }
      if(kind==='splash'){
        for(let i=0;i<13;i++){
          const spread=(i-6)/6,r=3+(i%3)*1.2,x=cx+spread*(37+86*f),y=cy+15-(1-spread*spread*.85)*95*Math.sin(f*Math.PI)+f*29;
          c.fillStyle=i%3?'#76c8c0':'#b6e8d7';c.beginPath();c.ellipse(x,y,r,r*1.87,.56*spread,0,TAU);c.fill();
        }
        c.beginPath();c.ellipse(cx,cy+24,15+90*f,3+13*f,0,0,TAU);c.strokeStyle='#a5d9cc';c.lineWidth=2.4*(1-f)+.5;c.stroke();
      }
      if(kind==='streak')for(let i=0;i<12;i++){
        const y=170+i*60+(i%3)*10,x=i%2===0?W*(.08+.15*f):W*(.87-.12*f),dx=i%2===0?-1:1;
        c.strokeStyle=i%2?'rgba(255,236,179,.73)':'rgba(156,129,102,.50)';c.lineWidth=i%3+1.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*(31+f*58),y+6);c.stroke();
      }
    }
  }
  c.restore();
}

// ---- Cinematic lens -------------------------------------------------------
// The stage is composed in 720x1280 design units exactly as before. A cinematic
// camera then frames part of that stage: it can crop to a face, push across the
// set, cut on a spoken word, roll, or shake like a handheld shot.
const PARTS={face:-.21,body:.05,feet:.42};
const curves={smooth:ease,linear:clamp,snap:x=>{x=clamp(x);return 1-Math.pow(1-x,3.2);}};
const identityLens={zoom:1,apply(){},toScreen:(x,y)=>({x,y}),offsetX:0};

function targetOf(rec,locations,name) {
  const live=locations.find(o=>(o.entry.def?o.entry.item.id:o.entry.item.kind)===name);
  if(live)return {x:live.center,y:live.y,size:live.size,actor:Boolean(live.entry.def)};
  const entry=[...rec.actors,...rec.props].find(e=>(e.def?e.item.id:e.item.kind)===name);
  return entry?{x:entry.item.x*W,y:entry.item.y*H,size:entry.item.size*W,actor:Boolean(entry.def)}:null;
}

function resolveFrame(f,prev,rec,locations) {
  const out={...prev};
  if(f.on){
    const t=targetOf(rec,locations,f.on);
    if(t){
      const part=f.part??'body';
      out.x=t.x;out.y=t.y+(t.actor?PARTS[part]:0)*t.size;
      out.zoom=part==='face'?clamp(.36*H/(.40*t.size),1,4.5):part==='feet'?clamp(.32*H/(.32*t.size),1,4):clamp(.60*H/t.size,1,3);
      out.ax=.5*W;out.ay=(part==='face'?.40:.47)*H;
    }
  }
  if(f.x!==undefined)out.x=f.x*W;
  if(f.y!==undefined)out.y=f.y*H;
  if(f.zoom!==undefined)out.zoom=f.zoom;
  if(f.roll!==undefined)out.roll=f.roll;
  if(f.at){out.ax=f.at[0]*W;out.ay=f.at[1]*H;}
  return out;
}

function blendFrames(a,b,v) {
  return {x:mix(a.x,b.x,v),y:mix(a.y,b.y,v),zoom:Math.exp(mix(Math.log(a.zoom),Math.log(b.zoom),v)),roll:mix(a.roll,b.roll,v),ax:mix(a.ax,b.ax,v),ay:mix(a.ay,b.ay,v)};
}

function lens(rec,locations,time) {
  const cam=rec.shot.camera;
  if(typeof cam==='string')return identityLens;
  const beat=rec.beat,span=Math.max(.001,beat.end-beat.start);
  const home={x:W/2,y:H/2,zoom:1,roll:0,ax:W/2,ay:H/2};
  let at=t=>{
    const a=resolveFrame(cam.start||{},home,rec,locations);
    if(!cam.end)return a;
    return blendFrames(a,resolveFrame(cam.end,a,rec,locations),ease((t-beat.start)/span));
  };
  const moves=cam.moves.map(m=>({...m,time:cueTime(beat,m.cue)})).sort((a,b)=>a.time-b.time);
  for(const m of moves){
    const before=at,curve=curves[m.ease]||ease;
    at=t=>{
      if(t<m.time)return before(t);
      const from=before(m.time);
      return blendFrames(from,resolveFrame(m,from,rec,locations),m.cut?1:curve((t-m.time)/m.duration));
    };
  }
  const f=at(time),sh=cam.shake;
  let roll=f.roll+(sh?sh*1.1*Math.sin(time*6.7)+sh*.6*Math.sin(time*11.3):0);
  const r=Math.abs(roll)*Math.PI/180;
  // A rolled frame must still be covered by the stage on every corner.
  const cover=Math.max(Math.cos(r)+H/W*Math.sin(r),W/H*Math.sin(r)+Math.cos(r));
  const zoom=Math.max(f.zoom,1)*cover*(1+.035*sh);
  let fx=f.x+(sh?sh*(9*Math.sin(time*8.1)+5*Math.sin(time*13.7+1)):0)/zoom;
  let fy=f.y+(sh?sh*(7*Math.sin(time*9.3+2)+4*Math.sin(time*15.1)):0)/zoom;
  const ax=f.ax,ay=f.ay;
  fx=clamp(fx,ax/zoom,W-(W-ax)/zoom);fy=clamp(fy,ay/zoom,H-(H-ay)/zoom);
  const rad=roll*Math.PI/180,cr=Math.cos(rad),sr=Math.sin(rad);
  return {
    zoom,offsetX:fx-W/2,
    apply(c){c.translate(ax,ay);c.rotate(rad);c.scale(zoom,zoom);c.translate(-fx,-fy);},
    toScreen(x,y){const dx=(x-fx)*zoom,dy=(y-fy)*zoom;return {x:ax+dx*cr-dy*sr,y:ay+dx*sr+dy*cr};},
  };
}

// ---- Story-defined sets ---------------------------------------------------
// Layers are original artwork painted back to front. depth 0 is the far
// distance and barely moves; depth 1 travels with the actors. scroll moves a
// layer sideways (fractions of the frame width per second), and repeat tiles it,
// so a road, a river bank, or stars can stream past a moving vehicle.
function drawCustomSet(c,set,data,cam,view,time,front) {
  if(!front){
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,set.sky[0]);g.addColorStop(1,set.sky[1]);
    c.fillStyle=g;c.fillRect(-W,-H,3*W,3*H);
  }
  for(const layer of set.layers){
    if(layer.front!==front)continue;
    const art=data.art.get(layer.art);if(!art)continue;
    const par=front?1:.25+.75*layer.depth;
    const moved=cam.map(layer.x*W,layer.y*H);
    const zoom=mix(1,cam.zoom,par),w=layer.w*W*zoom,h=layer.h*H*zoom;
    // Parallax against the cinematic lens: far layers lag behind a pan; foreground leads it.
    const lag=view.offsetX*(front?-.18:(1-layer.depth)*.55);
    const cx=mix(layer.x*W,moved.x,par)+lag, cy=mix(layer.y*H,moved.y,par)+layer.bob*Math.sin(time*7.3+layer.x*9);
    const shift=time*layer.scroll*W;
    const xs=[];
    if(layer.repeat){const start=((cx+shift)%w+w)%w-w;for(let x=start-w;x<W+2*w;x+=w)xs.push(x+w/2);}
    else xs.push(cx+shift);
    for(const x of xs){
      c.save();c.translate(x-w/2,cy-h/2);c.scale(w/100,h/100);c.lineJoin='round';c.lineCap='round';custom(c,art,INK);c.restore();
    }
  }
}

function drawHeading(c,text,top,dark) {
  let size=46;font(c,size,'BeanSerif');
  while(c.measureText(text).width>640 && size>28){size-=2;font(c,size,'BeanSerif');}
  c.save();c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=dark?'rgba(20,28,34,.55)':'rgba(225,182,126,.6)';c.fillText(text,361,top+2.5,660);
  c.fillStyle=dark?'#f9e6bc':INK;c.fillText(text,360,top,660);
  c.restore();
}

function scene(c,data,index,time,topBand) {
  const rec=data.shots[index],beat=rec.beat,shot=rec.shot,progress=clamp((time-beat.start)/Math.max(.001,beat.end-beat.start));
  const legacy=typeof shot.camera==='string'?shot.camera:shot.camera.base;
  const cam=camera({...shot,camera:legacy},time,progress,index);
  const locations=[];
  for(const entry of [...rec.actors,...rec.props]){
    const item=place(entry,rec,data,cam,time,topBand);
    if(item)locations.push(item);
  }
  const view=lens(rec,locations,time),own=data.sets.get(shot.set),dark=isDark(data,shot.set);
  c.save();view.apply(c);
  if(own)drawCustomSet(c,own,data,cam,view,time,false);
  else drawSetting(c,shot.set,cam.project,time);
  for(const item of locations)paintItem(c,item,rec,data.art);
  if(own)drawCustomSet(c,own,data,cam,view,time,true);
  effects(c,rec,time,locations);
  c.restore();
  // Object labels stay outside the illustration and above the subtitle strip, at screen scale.
  c.save();
  for(const o of locations){
    const label=o.entry.item.label;if(!label || o.alpha<.35)continue;
    const foot=view.toScreen(o.center,o.foot),head=view.toScreen(o.center,o.head);
    if(foot.x<0||foot.x>W)continue;
    c.save();c.globalAlpha*=o.alpha;
    const down=foot.y+64<=977,from=down?foot.y+3:head.y-3,to=clamp(from+(down?39:-39),topBand+22,956),x=down?foot.x:head.x;
    c.beginPath();c.moveTo(x,from);c.lineTo(x,to);c.strokeStyle=dark?'#bad0b7':'#8b7968';c.lineWidth=1.45;c.stroke();
    tag(c,label,{x,y:to},dark?'dark':'light',305);c.restore();
  }
  c.restore();
}

function topReserve(index,shot,title) {
  const top=index===0?Math.max(148,title.bottom+18):40;
  return shot.label?top+64:top;
}

function drawFrame(c,story,timeline,time) {
  const data=compile(story,timeline),t=clamp(time,0,timeline.duration),i=Math.max(0,lastStarted(timeline.beats,t));
  const rec=data.shots[i],shot=rec.shot,beat=rec.beat,local=t-beat.start,duration=beat.end-beat.start;
  c.save();c.lineJoin='round';c.lineCap='round';
  const title=titleLayout(c,data,story.title),band=topReserve(i,shot,title);
  const kind=i>0?shot.transition:'cut',prev=i>0?data.shots[i-1]:null;
  const previous=()=>{
    // Composite the entire preceding shot as a single image so a dissolve
    // preserves the opacity of its foreground ink and solid set geometry.
    if(!data.transition)data.transition={index:-1,canvas:getCanvas().createCanvas(W,H)};
    if(data.transition.index!==i){
      const off=data.transition.canvas.getContext('2d');off.clearRect(0,0,W,H);
      scene(off,data,i-1,Math.max(prev.beat.start,prev.beat.end-.001),topReserve(i-1,prev.shot,title));
      data.transition.index=i;
    }
    return data.transition.canvas;
  };
  const whipSpan=Math.min(.3,duration*.3);
  if(kind==='whip' && local<whipSpan){
    // A whip pan: the old shot is flung out left while the new one streaks in.
    const e=ease(local/whipSpan),offset=(1-e)*W;
    c.save();c.translate(offset,0);scene(c,data,i,t,band);c.restore();
    c.drawImage(previous(),offset-W,0,W,H);
    c.save();c.globalAlpha*=.55*Math.sin(Math.PI*e);
    for(let k=0;k<26;k++){const y=(k*53.7)%H,len=120+(k*37)%180;c.fillStyle=k%2?'rgba(255,240,205,.45)':'rgba(40,32,48,.35)';c.fillRect(((k*97)%W)-len/2,y,len,2+k%3);}
    c.restore();
  } else {
    scene(c,data,i,t,band);
    if(kind==='dissolve'){
      const span=Math.min(.26,duration*.18,(prev.beat.end-prev.beat.start)*.17);
      if(local<span && span>.015){c.save();c.globalAlpha*=1-ease(local/span);c.drawImage(previous(),0,0,W,H);c.restore();}
    }
  }
  // Dip to black: the outgoing shot darkens, the incoming shot rises from black.
  const next=data.shots[i+1],dip=.32;
  let black=0;
  if(kind==='fade' && local<dip)black=1-ease(local/dip);
  if(next?.shot.transition==='fade' && duration-local<dip)black=Math.max(black,ease(1-(duration-local)/dip));
  if(black>.001){c.save();c.globalAlpha*=black;c.fillStyle='#120f16';c.fillRect(0,0,W,H);c.restore();}
  if(i===0) {
    const end=Math.max(.19,Math.min(2.72,duration*.91)),fade=Math.min(.32,end*.31);
    drawTitle(c,title,isDark(data,shot.set),1-ease((local-end+fade)/fade));
  }
  if(shot.label){
    const ly=(i===0?Math.max(148,title.bottom+18):40)+25;
    drawHeading(c,shot.label,ly,isDark(data,shot.set));
  }
  drawCaption(c,rec,t);c.restore();
}

module.exports={drawFrame};
