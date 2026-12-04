'use strict';

const harbor = require('./harbor.cjs');
const {polygon, face, box, line, ellipse, cubic} = harbor.geometry;
const {arch, plasterHouse, cypress, cloud, amphora} = harbor.motifs;
const TAU = Math.PI*2;

function noise(i, seed=0) {
  const x=Math.sin(i*127.13+seed*69.83)*43758.5453;
  return x-Math.floor(x);
}
function gradient(c,colors) {
  const g=c.createLinearGradient(0,0,0,1280);
  colors.forEach(([stop,color])=>g.addColorStop(stop,color));
  c.fillStyle=g;c.fillRect(0,0,720,1280);
}
function disk(c,p,x,y,z,r,color,flatten=1) {
  const q=p(x,y,z);ellipse(c,q,r*q.scale,r*q.scale*flatten,color);
}
function sill(c,p,z,y,color) {
  const a=p(-8,y,z),b=p(8,y,z);
  polygon(c,[a,b,{x:b.x,y:1900},{x:a.x,y:1900}],color);
}
function hillside(c,p,z,base,amplitude,fill,seed) {
  const coords=[];
  for(let i=-16;i<=16;i++) {
    const x=i*.95;
    const y=base+amplitude*(.53*Math.sin(x*.64+seed)+.31*Math.sin(x*1.55+seed*.7)+.16*Math.cos(x*.8+seed));
    coords.push([x,y,z]);
  }
  coords.push([16,-3,z],[-16,-3,z]);face(c,p,coords,fill);
}
function planeLine(c,p,x0,x1,z,y,col,width=1) {line(c,p,[[x0,y,z],[x1,y,z]],col,width);}
function feather(c,p,x,z,h,colors) {
  box(c,p,x-.041,x+.041,0,h*.55,z-.02,z+.03,[colors[0],colors[0],colors[2]]);
  for(const [v,w,ht] of [[.21,.30,.54],[.42,.247,.46],[.60,.183,.40]]) {
    const right=[[x,v*h+ht*h,z],[x+w*h*.63,(v+.17)*h,z],[x+w*h,v*h,z],[x+w*.46*h,(v+.025)*h,z],[x+w*.31*h,(v-.014)*h,z],[x,v*h,z]];
    face(c,p,right,colors[1]);face(c,p,right.map(([xx,yy,zz])=>[2*x-xx,yy,zz]),colors[2]);
  }
}
function rock(c,p,x,y,z,w,h,colors) {
  const m=(u,v,d)=>[x+w*u,y+h*v,z+w*d];
  const a=m(-.55,.02,.03),b=m(-.28,.75,-.08),d=m(.08,1,-.11),e=m(.42,.7,.01),f=m(.56,.07,.10),g=m(.13,-.02,.18),n=m(-.08,.52,.23);
  face(c,p,[a,b,d,n],colors[0]);face(c,p,[d,e,f,g,n],colors[1]);face(c,p,[a,n,g],colors[2]);
}
function blades(c,p,x,z,h,colors,time,seed=0) {
  for(let i=0;i<6;i++) {
    const k=(i-2.5)/2.5,w=h*(.07+.07*noise(i,seed)),top=h*(1-.37*Math.abs(k))*(.82+.2*noise(i+2,seed));
    const lean=k*h*.68+Math.sin(time*1.3+i+seed)*h*.03;
    face(c,p,[[x-w*.55,.025,z],[x+lean*.53-w*.55,top*.62,z],[x+lean,top,z],[x+lean*.63+w*.46,top*.50,z],[x+w*.55,.025,z]],colors[i%colors.length]);
  }
}
function ballTree(c,p,x,z,h,colors) {
  const m=(u,v)=>[x+h*u,h*v,z];
  face(c,p,[m(-.045,0),m(.045,0),m(.033,.46),m(.122,.59),m(.091,.61),m(.013,.5),m(-.018,.71),m(-.050,.72),m(-.043,.47),m(-.15,.62),m(-.17,.60),m(-.058,.405)],colors[0]);
  for(const [dx,dy,r,tint] of [[-.145,.63,.157,1],[.13,.65,.174,1],[-.21,.77,.149,2],[.17,.795,.15,1],[.018,.76,.205,1],[0,.89,.186,2],[-.088,.86,.153,2]]) {
    disk(c,p,...m(dx,dy),r*h,colors[tint],.91);
  }
  for(let i=0;i<9;i++) {
    const u=-.17+.32*noise(i,11),v=.72+.19*noise(i,7),q=p(...m(u,v));
    ellipse(c,q,h*q.scale*.019,h*q.scale*.008,colors[3],-.35);
  }
}
function stones(c,p,colors,edge) {
  for(let i=0;i<11;i++) {
    const s=i%2===0?-1:1;
    rock(c,p,s*(edge+noise(i,6)*1.15),.015,-2.9+noise(i,13)*3.20,.15+noise(i,8)*.34,.075+noise(i,19)*.15,colors);
  }
}
function mountain(c,p,x,z,y,w,h,body,shadow,snow) {
  const m=(u,v)=>[x+w*u,y+h*v,z];
  face(c,p,[m(-1,0),m(-.45,.47),m(-.38,.45),m(-.14,.81),m(0,1),m(.24,.72),m(.38,.69),m(1,.04)],body);
  face(c,p,[m(0,1),m(.24,.72),m(.38,.69),m(1,.04),m(.13,.29),m(.20,.46),m(.11,.63)],shadow);
  if(snow) face(c,p,[m(-.51,.42),m(-.38,.45),m(-.14,.81),m(0,1),m(.24,.72),m(.38,.69),m(.60,.44),m(.34,.54),m(.29,.49),m(.13,.67),m(.09,.62),m(-.015,.73),m(-.14,.57),m(-.16,.65),m(-.30,.48),m(-.33,.54)],snow);
}

function village(c,p,t) {
  gradient(c,[[0,'#e6c9a1'],[.41,'#ffe7af'],[.77,'#efcd99'],[1,'#dfb77f']]);
  disk(c,p,-3.55,4.55,-16,.90,'#fff0c1');cloud(c,p,2.6+Math.sin(t*.06)*.24,3.65,-13,1.58);
  hillside(c,p,-15,1.42,.42,'#c7b995',1);hillside(c,p,-10,1.0,.44,'#abb18b',2);
  sill(c,p,-6.9,0,'#dbba88');
  for(const [x,z,w,h,roof] of [[-2.9,-5.9,1.0,1.4,true],[.09,-5.8,1.43,1.23,true],[1.7,-5.7,1,1.60,false],[-2.35,-3.5,1.5,2.1,true],[2.43,-3.05,1.64,2.09,true],[-2.67,-1.9,1.46,2.67,false]]) {
    plasterHouse(c,p,x,z,w,h,roof);
  }
  cypress(c,p,-1.11,-4.9,1.38,true);cypress(c,p,1.12,-4.64,1.02,false);
  face(c,p,[[-.42,.014,-5.55],[.28,.014,-5.55],[1.40,.014,-2.20],[2.63,.014,2.55],[-2.85,.014,2.55],[-.56,.014,-2.05]],'#efd4a5');
  for(let i=0;i<17;i++) {
    const x=noise(i,4)*3.0-1.5,z=noise(i,7)*3.63-2.4;
    planeLine(c,p,x,x+.10+noise(i,17)*.20,z,.018,'rgba(176,141,97,.41)',1.35);
  }
  // A stripe-painted market canopy has a hanging hem and genuine canopy slope.
  const xx=1.48,zz=-2.23;
  for(let i=0;i<7;i++) {
    const a=xx+i*.166,b=a+.167,f=(i%2===1?'#f0d2a0':'#c58264');
    face(c,p,[[a,1.89,zz-.67],[b,1.89,zz-.67],[b,1.56,zz],[a,1.56,zz]],f);
    face(c,p,[[a,1.56,zz],[b,1.56,zz],[b-.02,1.47,zz],[a+.08,1.44,zz],[a+.01,1.48,zz]],f);
  }
  box(c,p,xx-.018,xx+.018,0,1.58,zz-.02,zz+.02,['#a98a65','#997d60','#d0aa7c']);
  blades(c,p,-1.92,-1.18,.40,['#8d9e78','#78916f'],t);
}

function forest(c,p,t) {
  gradient(c,[[0,'#a3c2ac'],[.36,'#d8d8ad'],[.60,'#d0d1a2'],[1,'#8caa82']]);
  disk(c,p,3.3,4.00,-14,1.0,'#e9e2b7');
  hillside(c,p,-15,1.94,.57,'#a2bda7',1.7);hillside(c,p,-10,1.42,.43,'#98b39b',4.2);
  sill(c,p,-7,0,'#b1bb91');
  for(let i=-6;i<7;i++) {
    const x=i*.98+noise(i,8)*.29,z=-6.45-noise(i,12)*.74,h=1.73+noise(i,24)*1.27;
    feather(c,p,x,z,h,['#8e9b7d','#a0b599','#aabda1']);
  }
  for(const [x,z,h] of [[-2.25,-3.25,3.3],[2.2,-3.81,3.04],[-2.76,-2.6,3.12],[3.45,-2.83,4.2],[-1.61,-4.14,2.10]]) ballTree(c,p,x,z,h,['#8d8f70','#90a57c','#a7b68a','#c1c597']);
  face(c,p,[[-.18,.013,-6.8],[.36,.013,-6.8],[.91,.013,-4.5],[.35,.013,-2.1],[1.69,.013,2.48],[-1.65,.013,2.48],[-.46,.013,-2.1],[.52,.013,-4.52]],'#d3c294');
  for(const [x,z,h] of [[-2.0,-.94,3.45],[2.13,-1.55,3.08]]) ballTree(c,p,x,z,h,['#737b62','#809772','#93a67b','#a9b58a']);
  for(let i=0;i<12;i++) {
    const x=(i%2===0?-1:1)*(1.13+noise(i,3)*1.54),z=-3.25+noise(i,4)*3.75;
    blades(c,p,x,z,.20+noise(i,21)*.41,['#879d77','#91a57b','#a0b387'],t,i);
  }
  stones(c,p,['#aaa998','#8c9987','#969c86'],1.06);
  for(let i=0;i<17;i++) {
    const x=noise(i,4)*710+5,y=170+noise(i,5)*770+Math.sin(t*.56+i)*9;
    ellipse(c,{x:x+Math.sin(t*.37+i)*9,y},1.3+(i%2),1.2,'rgba(254,237,175,.57)');
  }
}

function night(c,p,t) {
  gradient(c,[[0,'#27304a'],[.35,'#58607b'],[.59,'#a99595'],[1,'#777d80']]);
  for(let i=0;i<74;i++) {
    const a=p(-9+noise(i,21)*18,1.8+noise(i,18)*8.0,-11-noise(i,4)*4);
    ellipse(c,a,.55+noise(i,2)*1.35,.50+noise(i,2)*1.06,`rgba(255,238,200,${.43+.26*Math.sin(t*1.1+i)})`);
  }
  const q=p(2.31,4.1,-11),r=q.scale*.58;
  // The paired arcs describe an actual crescent, preserving the sky underneath.
  c.beginPath();c.moveTo(q.x+r*.22,q.y-r*.96);c.bezierCurveTo(q.x-r*1.13,q.y-r*1.03,q.x-r*1.14,q.y+r*.88,q.x+r*.15,q.y+r*.93);
  c.bezierCurveTo(q.x+r*.61,q.y+r*.90,q.x+r*.84,q.y+r*.71,q.x+r*.89,q.y+r*.54);
  c.bezierCurveTo(q.x-r*.10,q.y+r*.76,q.x-r*.72,q.y-r*.41,q.x+r*.22,q.y-r*.96);c.fillStyle='#fae4ad';c.fill();
  hillside(c,p,-13,1.53,.56,'#767d8c',3);hillside(c,p,-9,1.13,.32,'#687780',5);
  sill(c,p,-6,0,'#828083');
  for(let i=-5;i<6;i++) {
    const x=i*1.04,z=-5.6-noise(i,17)*.46,h=.78+noise(i,8)*1.05,w=.71+noise(i,9)*.34;
    box(c,p,x-w/2,x+w/2,0,h,z-.57,z,['#737b82','#5d6c79','#8e8990']);
    face(c,p,[[x-w*.61,h-.02,z+.06],[x-.1,h+.41,z+.04],[x+w*.57,h-.02,z+.06]],'#535e70');
    for(let j=0;j<2;j++) {
      const a=x-w*.26+j*.34;
      if(noise(i,22+j)>.26) arch(c,p,a,h*.29,z+.012,.11,.27,'#d5b986');
    }
  }
  face(c,p,[[-.20,.014,-5.70],[.42,.014,-5.70],[1.92,.014,2.51],[-1.56,.014,2.51]],'#949094');
  for(const [x,z,h] of [[-2.0,-3.1,2.66],[1.77,-2.5,2.38]]) {
    box(c,p,x-.026,x+.026,0,h,z-.03,z+.02,['#626b71','#505b66','#8b8781']);
    const y=h*.85;disk(c,p,x,y,z,.22,'rgba(251,213,151,.13)');
    face(c,p,[[x-.075,y+.10,z],[x+.075,y+.10,z],[x+.055,y-.07,z],[x-.055,y-.07,z]],'#f4cf94','#6d6e6e',1.7);
    face(c,p,[[x-.105,y+.10,z],[x,y+.19,z],[x+.105,y+.10,z]],'#647078');
  }
  for(let i=0;i<15;i++) {
    const a=p(-2.2+noise(i,7)*4.4+.035*Math.sin(t*.74+i),.18+noise(i,9)*.83+.065*Math.cos(t*.67+i),-2.9+noise(i,13)*1.9);
    ellipse(c,a,1.9,1.9,`rgba(252,226,151,${.39+.35*Math.sin(i+t*1.56)})`);
  }
}

function space(c,p,t) {
  gradient(c,[[0,'#20283f'],[.34,'#454159'],[.65,'#75627d'],[1,'#a48e9c']]);
  const nebula=c.createRadialGradient(575,410,0,575,410,380);
  nebula.addColorStop(0,'rgba(166,115,145,.28)');nebula.addColorStop(1,'rgba(166,115,145,0)');c.fillStyle=nebula;c.fillRect(0,0,720,850);
  for(let i=0;i<128;i++) {
    const q=p(-11+noise(i,13)*22,1.00+noise(i,22)*10,-10-noise(i,4)*13);
    const s=.63+noise(i,15)*1.56;ellipse(c,q,s,s*.86,`rgba(243,233,213,${.43+noise(i,12)*.34+.11*Math.sin(t*.8+i)})`);
    if(i%15===0){c.fillStyle='#dfd8cd';c.fillRect(q.x-s*2.8,q.y-.56,s*5.6,1.12);c.fillRect(q.x-.55,q.y-s*2.8,1.1,s*5.6);}
  }
  const b=p(2.5,3.30,-7.25),br=b.scale*.54;
  c.save();c.translate(b.x,b.y);c.rotate(-.27);
  c.beginPath();c.ellipse(0,0,br*1.68,br*.27,0,Math.PI,TAU);c.strokeStyle='#b696a5';c.lineWidth=br*.108;c.stroke();
  ellipse(c,{x:0,y:0},br,br,'#ca98a6');
  c.save();c.beginPath();c.arc(0,0,br,0,TAU);c.clip();
  for(const [y,th,col] of [[-.55,.13,'#dfb1af'],[-.14,.18,'#b88ba2'],[.31,.095,'#e3aca8'],[.51,.17,'#b18aa0']]) {c.fillStyle=col;c.fillRect(-br*1.1,y*br,br*2.2,br*th);}
  c.restore();c.beginPath();c.ellipse(0,0,br*1.68,br*.27,0,0,Math.PI);c.strokeStyle='#e6baa8';c.lineWidth=br*.095;c.stroke();c.restore();
  disk(c,p,-3.4,3.1,-10,.21,'#a8aaa9');
  hillside(c,p,-11,.92,.34,'#8a7d91',2.2);hillside(c,p,-6.5,.71,.31,'#9f91a1',4.8);sill(c,p,-5.35,0,'#b4a6ae');
  for(let i=0;i<14;i++) {
    const x=-4+noise(i,66)*8,z=-4.6+noise(i,53)*5,w=.16+noise(i,35)*.58,q=p(x,.012,z);
    ellipse(c,q,w*q.scale,w*q.scale*.177,'#a496a4',-.025);
    c.beginPath();c.ellipse(q.x,q.y-w*q.scale*.037,w*q.scale*.92,w*q.scale*.147,-.025,Math.PI*1.03,Math.PI*1.94);
    c.lineWidth=Math.max(1.2,w*q.scale*.044);c.strokeStyle='#c8b9be';c.stroke();
  }
  stones(c,p,['#bbaab4','#998d9e','#a898a6'],1.38);
}

function desert(c,p,t) {
  gradient(c,[[0,'#e9b381'],[.30,'#f8d09a'],[.59,'#f6d79e'],[1,'#d4a374']]);
  disk(c,p,-3.0,4.25,-13,.78,'#ffe5ad');
  const layers=[[-14,1.41,.46,'#d6ac8b',2.2],[-9,1.14,.49,'#d49d76',1.25],[-5.7,.67,.41,'#dfae7a',3.3],[-3.35,.36,.29,'#e6bc86',1.4]];
  for(const [z,h,a,col,s] of layers)hillside(c,p,z,h,a,col,s);
  // A distant outcrop has stepped caprock and angled, darker exposed facets.
  const mesa=(x,z,w,h)=>{
    face(c,p,[[x-w,0,z],[x-w*.69,h*.30,z],[x-w*.55,h*.67,z],[x-w*.41,h*.67,z],[x-w*.34,h,z],[x+w*.31,h*.97,z],[x+w*.36,h*.71,z],[x+w*.52,h*.69,z],[x+w*.60,h*.43,z],[x+w,0,z]],'#c59377');
    face(c,p,[[x+w*.08,h*.99,z],[x+w*.31,h*.97,z],[x+w*.36,h*.71,z],[x+w*.52,h*.69,z],[x+w*.60,h*.43,z],[x+w,0,z],[x+w*.26,.017,z],[x+w*.18,h*.52,z]],'#b98b76');
    planeLine(c,p,x-w*.46,x+w*.37,z+.005,h*.61,'#d4a17d',1.5);
  };
  mesa(2.50,-8.4,1.48,1.84);mesa(4.5,-9.5,1.03,1.46);
  sill(c,p,-2.84,0,'#eac391');
  for(let i=0;i<31;i++) {
    const x=-3.8+noise(i,32)*7.6,z=-2.48+noise(i,23)*3.7,w=.09+noise(i,42)*.27;
    cubic(c,p,[x,.009,z],[x+w*.3,.009,z+.017],[x+w*.7,.009,z+.017],[x+w,.009,z],'rgba(173,130,87,.31)',1.1);
  }
  const x=-2.15,z=-1.95,h=2.68,m=(u,v)=>[x+u,h*v,z];
  face(c,p,[m(-.09,0),m(.10,0),m(.24,.74),m(.33,1),m(.25,1),m(.13,.71)],'#ab9066');
  for(let i=1;i<7;i++)line(c,p,[m(.015+i*.030,i*.13),m(.104+i*.028,i*.13+.017)],'#c6a174',1.6);
  for(let i=0;i<10;i++) {
    const rad=i*TAU/10,xx=Math.cos(rad),yy=Math.sin(rad),sway=.026*Math.sin(t*1.1+i);
    face(c,p,[[x+.29,h,z],[x+.29+xx*.50,h+.20+yy*.32,z],[x+.29+xx*.83+sway,h-.07+yy*.41,z],[x+.29+xx*.49,h+.064+yy*.29,z]],i%2?'#9caa78':'#8f9d70');
  }
  stones(c,p,['#d6af87','#bd977d','#caa082'],1.20);
}

function snow(c,p,t) {
  gradient(c,[[0,'#a1c1d0'],[.36,'#d7e4de'],[.60,'#e8e9db'],[1,'#c0d2d1']]);
  disk(c,p,3.01,4.51,-13,.69,'#f4ecd8');
  mountain(c,p,-3.6,-13,.37,4.9,3.38,'#abbfc9','#98acbc','#e8eee4');
  mountain(c,p,1.68,-12,.29,4.42,3.03,'#b0c2ca','#a0b1c2','#f2f0e1');
  hillside(c,p,-9,1.05,.4,'#becdcc',2);sill(c,p,-6.2,0,'#e4e7dc');
  for(let i=-5;i<6;i++)feather(c,p,i*1.08,-5.6-noise(i,4)*.42,.89+noise(i,6)*1.02,['#9eadac','#aec4bf','#d6e1d5']);
  face(c,p,[[-2.29,.013,-4.6],[-1.11,.013,-5.21],[1.55,.013,-4.95],[2.58,.013,-3.94],[1.41,.013,-3.00],[-.36,.013,-2.82],[-2.06,.013,-3.31]],'#b3d1d0');
  for(let i=0;i<10;i++){const x=-1.75+noise(i,5)*3.1;planeLine(c,p,x,x+.19+noise(i,9)*.32,-4.20+noise(i,11)*.96,.02,'#d6e6dc',1.2);}
  const x=2.06,z=-3.79;
  box(c,p,x-.48,x+.48,0,.61,z-.54,z,['#be9383','#a88880','#d7b3a0']);
  face(c,p,[[x-.58,.55,z+.065],[x,.97,z+.065],[x+.58,.55,z+.065]],'#f2eddf');
  arch(c,p,x-.19,0,z+.01,.19,.39,'#9c8984');box(c,p,x+.15,x+.32,.26,.42,z,z+.012,['#e9cfaa','#c0af9d','#efe2c7']);
  feather(c,p,-1.92,-1.9,2.83,['#9da8a5','#9db6b5','#dce7dc']);
  feather(c,p,2.24,-1.3,2.54,['#99a5a4','#a5bcbc','#e2e9dd']);
  stones(c,p,['#e3e7da','#b5c5c3','#c8d3cc'],1.25);
  for(let i=0;i<16;i++) {
    const u=(noise(i,25)+t*.019)%1,v=(noise(i,31)+t*.019)%1;
    ellipse(c,{x:720*u+Math.sin(t*.52+i)*9,y:100+740*v},1.4,1.4,'rgba(251,250,229,.64)');
  }
}

function coral(c,p,x,z,h,base,bright,t,seed) {
  function limb(start,len,angle,level,index) {
    const bend=Math.sin(t*.95+seed)*.025;
    const end=[start[0]+Math.sin(angle+bend)*len,start[1]+Math.cos(angle+bend)*len,z];
    const w=Math.max(1.45,p(...start).scale*h*.040*(level+1));
    line(c,p,[start,end],level===0?bright:base,w);
    if(level>0) {
      limb(end,len*.58,angle-.39-noise(index,4)*.31,level-1,index*2);
      limb(end,len*.65,angle+.22+noise(index,3)*.43,level-1,index*2+1);
    }
  }
  limb([x,0,z],h*.37,-.05,3,seed);
}
function ocean(c,p,t) {
  gradient(c,[[0,'#73babb'],[.36,'#67aeb0'],[.66,'#709d9e'],[1,'#a6b3a4']]);
  const rays=c.createLinearGradient(0,0,0,840);
  rays.addColorStop(0,'rgba(230,243,202,.20)');rays.addColorStop(.66,'rgba(230,243,202,.065)');rays.addColorStop(1,'rgba(230,243,202,0)');
  for(let i=0;i<9;i++) {
    const x=-360+i*138+Math.sin(t*.28+i)*9;
    polygon(c,[{x:x+180,y:0},{x:x+217,y:0},{x:x-55,y:831},{x:x-164,y:831}],rays);
  }
  hillside(c,p,-13,.99,.64,'#82b2a8',2);hillside(c,p,-7.7,.81,.32,'#8bb3a6',2.65);sill(c,p,-5.4,0,'#c5c7a6');
  for(let i=0;i<12;i++) {
    const x=-3+noise(i,44)*6+.45*Math.sin(t*.26),y=1.4+noise(i,47)*1.41,z=-5.1-noise(i,40)*1.9;
    const a=p(x,y,z),r=a.scale*(.06+noise(i,39)*.06),col=i%3?'#76a39c':'#81aaa0';
    ellipse(c,a,r,r*.37,col,-.10);
    polygon(c,[{x:a.x-r*.7,y:a.y},{x:a.x-r*1.31,y:a.y-r*.48},{x:a.x-r*1.30,y:a.y+r*.39}],col);
  }
  for(const [x,z,h,colors] of [[-1.55,-1.53,1.01,['#c69380','#d3a48a']],[1.58,-1.11,.93,['#ad8e9e','#c3a2af']],[-1.29,-2.38,.51,['#a2a781','#b5b28e']],[2.08,-2.15,.60,['#c09583','#d0a48c']]]) coral(c,p,x,z,h,...colors,t,Math.floor((x+4)*9));
  stones(c,p,['#a3b8a4','#8fa79b','#9cae9f'],1.09);
  for(let i=0;i<15;i++) {
    const z=-4.75+noise(i,3)*3.6,x=-2.22+noise(i,11)*4.44+Math.sin(t*.56+i)*.044;
    const y=.15+((noise(i,6)+t*(.038+noise(i,7)*.025))%1)*3.29,q=p(x,y,z),r=q.scale*(.013+noise(i,13)*.022);
    c.beginPath();c.arc(q.x,q.y,r,0,TAU);c.strokeStyle='rgba(216,235,208,.58)';c.lineWidth=1.2;c.stroke();
    ellipse(c,{x:q.x-r*.30,y:q.y-r*.47},Math.max(.65,r*.18),Math.max(.45,r*.11),'rgba(247,245,211,.62)');
  }
}

function wallDetails(c,p,z,hGap,wGap,color) {
  for(let j=0;j<6;j++) {
    const y=j*hGap;planeLine(c,p,-5.3,5.3,z,y,color,1.35);
    for(let i=-6;i<6;i++){
      const x=i*wGap+(j%2)*wGap*.5;
      line(c,p,[[x,y,z],[x,y+hGap,z]],color,1.08);
    }
  }
}
function interiorBench(c,p,colors) {
  const [surface,edge,side,front,trim]=colors;
  box(c,p,-3,3,-1.5,.18,-.28,.72,[front,side,edge]);
  const q=p(0,-1.49,.72);c.fillStyle=front;c.fillRect(0,Math.max(q.y-2,0),720,1280);
  box(c,p,-3.02,3.02,.16,.26,-.30,.81,[edge,side,surface]);
  planeLine(c,p,-3,3,.813,.255,trim,2.25);
  for(let i=-2;i<3;i++) {
    const x=i*1.08;line(c,p,[[x,-1.30,.723],[x,.14,.723]],side,1.9);
    planeLine(c,p,x+.34,x+.62,.727,-.08,trim,2.3);
  }
}
function openWindow(c,p,x,y,z,w,h,t,dark=false) {
  arch(c,p,x,y-.05,z,w+.15,h+.16,dark?'#9c927b':'#ddbc8f');
  arch(c,p,x,y,z+.013,w,h,'#acc7b2');
  // Landscape fits below the springing of the arch and reads through the pane.
  const a=w/2;
  face(c,p,[[x-a,y,z+.02],[x+a,y,z+.02],[x+a,y+h*.38,z+.02],[x+a*.42,y+h*.44,z+.02],[x-a*.16,y+h*.31,z+.02],[x-a*.67,y+h*.49,z+.02],[x-a,y+h*.44,z+.02]],'#a6b391');
  face(c,p,[[x-a,y,z+.023],[x+a,y,z+.023],[x+a,y+h*.19,z+.023],[x+a*.12,y+h*.27,z+.023],[x-a,y+h*.13,z+.023]],'#b8bd96');
  line(c,p,[[x,y,z+.034],[x,y+h,z+.034]],dark?'#aa9477':'#d1b48c',2.9);
  box(c,p,x-w*.59,x+w*.59,y-.085,y-.03,z-.012,z+.09,['#c9b28a','#a89b83','#ead0a4']);
}
function smallVessel(c,p,x,y,z,s,col,glass) {
  const m=(u,v)=>[x+s*u,y+s*v,z];
  const shape=[m(-.21,.02),m(.21,.02),m(.255,.13),m(.235,.39),m(.114,.55),m(.105,.81),m(-.105,.81),m(-.114,.55),m(-.235,.39),m(-.255,.13)];
  face(c,p,shape,glass?'rgba(210,230,209,.61)':col,glass?'#9ab8ac':'#a89075',1.15);
  if(glass)face(c,p,[m(-.207,.05),m(.207,.05),m(.220,.25),m(-.220,.25)],col);
  line(c,p,[m(-.1,.81),m(.10,.81)],glass?'#bad0bc':'#c0a185',2);
  cubic(c,p,m(-.156,.37),m(-.19,.32),m(-.185,.25),m(-.179,.19),glass?'#eff1d9':'rgba(255,219,168,.7)',1.5);
}
function shelf(c,p,x,z,y,w,wood) {
  box(c,p,x-w/2,x+w/2,y-.055,y,z-.05,z+.21,[wood?'#b68d66':'#8da8a0',wood?'#a58461':'#809d98',wood?'#d5ad7d':'#b6c9b8']);
  for(const s of [-1,1])face(c,p,[[x+s*w*.33,y-.045,z+.13],[x+s*w*.33+.055,y-.045,z+.13],[x+s*w*.33+.055,y-.22,z],[x+s*w*.33,y-.22,z]],wood?'#b18b67':'#8da39a');
}
function workshop(c,p,t) {
  gradient(c,[[0,'#c4a982'],[.49,'#ead1a3'],[1,'#d6b48a']]);
  const wall=c.createLinearGradient(27,190,680,906);wall.addColorStop(0,'#eacfa0');wall.addColorStop(.64,'#e1c59a');wall.addColorStop(1,'#d3b990');
  const z=-3.0;face(c,p,[[-6,-.2,z],[6,-.2,z],[6,4.9,z],[-6,4.9,z]],wall);
  for(let i=-4;i<=4;i+=2) {
    box(c,p,i*.95-.065,i*.95+.065,0,4.8,z-.02,z+.12,['#c3a17d','#ac9071','#cfb089']);
  }
  openWindow(c,p,-1.75,1.17,z+.085,.85,1.26,t,true);
  for(const [x,y,w] of [[1.80,1.20,1.52],[1.83,2.04,1.62]]) {
    shelf(c,p,x,z+.15,y,w,true);
    smallVessel(c,p,x-.39,y+.008,z+.24,.43,'#b98d71',false);
    smallVessel(c,p,x+.08,y+.008,z+.24,.56,'#be9d7b',false);
    smallVessel(c,p,x+.46,y+.008,z+.24,.34,'#a3a184',false);
  }
  // A pair of carpenter's squares hangs below the high crossbeam.
  for(const [x,y,len] of [[-1.28,2.68,.43],[-1.60,2.75,.36]]) {
    face(c,p,[[x,y,z+.12],[x+len,y,z+.12],[x+len,y-.056,z+.12],[x+.057,y-.056,z+.12],[x+.057,y-len,z+.12],[x,y-len,z+.12]],'#ad906f');
  }
  box(c,p,-4.7,4.7,3.20,3.33,z-.04,z+.13,['#b69b79','#99856c','#d3b88e']);
  sill(c,p,-2.7,0,'#d5b68d');interiorBench(c,p,['#dcb183','#c19871','#ad876b','#c69a75','#eaca96']);
}
function lab(c,p,t) {
  gradient(c,[[0,'#adc4b9'],[.44,'#dce4cf'],[1,'#a4b8ab']]);
  const z=-3.0;
  face(c,p,[[-5,0,z],[5,0,z],[5,4.15,z],[-5,4.15,z]],'#d8e3ce');wallDetails(c,p,z+.008,.40,.68,'#c2d1bd');
  // Upper cupboards and slotted wall vent, then the glassware trays.
  for(const x of [-2.06,2.25]) {
    box(c,p,x-.60,x+.60,1.66,2.85,z,z+.18,['#bccfc0','#a2b8ae','#d6dfc9']);
    line(c,p,[[x,1.69,z+.185],[x,2.82,z+.185]],'#a0b4aa',1.6);
    for(const u of [-.072,.072])line(c,p,[[x+u,1.89,z+.19],[x+u,2.08,z+.19]],'#90a69d',2.1);
  }
  box(c,p,-.53,.53,2.77,3.08,z,z+.07,['#c0cfc0','#a7b9af','#d2ddc6']);
  for(let i=0;i<5;i++)planeLine(c,p,-.42,.42,z+.074,2.812+i*.044,'#a0b5a9',1.75);
  for(const x of [-.67,.67])line(c,p,[[x,4.44,z+.41],[x,3.66,z+.41]],'#a8beb1',1.4);
  box(c,p,-.83,.83,3.57,3.66,z+.32,z+.53,['#b6c7ba','#a2b8ae','#d0dcce']);
  planeLine(c,p,-.76,.76,z+.52,3.57,'#edf1da',3.4);
  for(const x of [-1.80,1.82]) {
    shelf(c,p,x,z+.18,1.13,1.43,false);
    for(let i=0;i<4;i++)smallVessel(c,p,x-.47+i*.31,1.145,z+.30,.35+(i%3)*.12,['#95b5a2','#b8c28c','#ada6b3','#a4bbaf'][i],true);
  }
  sill(c,p,-2.7,0,'#b7c5b8');interiorBench(c,p,['#adb8b0','#88a39b','#859e97','#abc0af','#d6dfc7']);
}
function kitchen(c,p,t) {
  gradient(c,[[0,'#d9b88d'],[.44,'#f2d8ab'],[1,'#ceaf88']]);
  const z=-2.95;
  const plaster=c.createLinearGradient(0,120,720,806);plaster.addColorStop(0,'#f3d9af');plaster.addColorStop(.64,'#edcfa9');plaster.addColorStop(1,'#e4c29d');
  face(c,p,[[-5,0,z],[5,0,z],[5,4.65,z],[-5,4.65,z]],plaster);
  box(c,p,-4.8,4.8,3.54,3.61,z-.04,z+.065,['#d3b294','#c3a78d','#e2c39e']);
  face(c,p,[[-5,.19,z+.009],[5,.19,z+.009],[5,1.51,z+.009],[-5,1.51,z+.009]],'#e3c6a4');
  for(let j=0;j<4;j++){planeLine(c,p,-5,5,z+.016,.24+j*.36,'#d2b696',1.3);for(let i=-7;i<=7;i++)line(c,p,[[i*.48,.24+j*.36,z+.016],[i*.48,.59+j*.36,z+.016]],'#d5b99a',1.1);}
  openWindow(c,p,-1.73,1.28,z+.11,1.13,1.31,t);
  box(c,p,1.0,2.96,2.57,2.62,z+.05,z+.11,['#aa866c','#9c816d','#cca17c']);
  for(const [x,d,rad,tone] of [[1.20,.52,.148,'#c59075'],[1.61,.38,.181,'#cd9b7a'],[2.12,.51,.214,'#ba8b77'],[2.58,.31,.128,'#c5997b']]) {
    const q=p(x,2.55-d,z+.147);line(c,p,[[x,2.59,z+.146],[x,2.55-d,z+.146]],'#9d8776',3.15);
    disk(c,p,x,2.55-d,z+.15,rad,tone);c.beginPath();c.ellipse(q.x,q.y,rad*q.scale*.85,rad*q.scale*.84,0,0,TAU);c.strokeStyle='#d8ae88';c.lineWidth=1.5;c.stroke();
  }
  shelf(c,p,1.84,z+.13,1.16,1.57,true);smallVessel(c,p,1.57,1.174,z+.24,.41,'#a7b398',false);smallVessel(c,p,1.97,1.174,z+.24,.34,'#c5a086',false);
  sill(c,p,-2.72,0,'#d8ba93');interiorBench(c,p,['#d9b488','#bd9472','#b08c72','#a9ae95','#e8c799']);
}

function diagram(c,p,t) {
  gradient(c,[[0,'#244a50'],[.44,'#345e61'],[.76,'#426b67'],[1,'#325753']]);
  for(let x=-13;x<=13;x++)line(c,p,[[x*.32,-2,-3.2],[x*.32,7,-3.2]],x%4?'rgba(172,205,177,.083)':'rgba(177,211,181,.14)',x%4?.83:1.22);
  for(let y=-6;y<=19;y++)line(c,p,[[-8,y*.32,-3.2],[8,y*.32,-3.2]],y%4?'rgba(172,205,177,.083)':'rgba(177,211,181,.14)',y%4?.83:1.22);
  const q=p(2.22,2.70,-2.73),r=q.scale*.64;
  for(const f of [.63,.78,.93]) {
    c.beginPath();c.arc(q.x,q.y,r*f,1.15,4.85);c.strokeStyle='rgba(187,208,175,.195)';c.lineWidth=1.7;c.stroke();
  }
  for(let i=0;i<=31;i++){
    const a=1.16+i*.115,b=r*.93,d=r*(i%4?.885:.83);
    c.beginPath();c.moveTo(q.x+Math.cos(a)*b,q.y+Math.sin(a)*b);c.lineTo(q.x+Math.cos(a)*d,q.y+Math.sin(a)*d);c.strokeStyle='rgba(188,207,171,.25)';c.lineWidth=1.2;c.stroke();
  }
  for(let i=0;i<15;i++) {
    const q=p(-3.7+noise(i,22)*7.4,.2+noise(i,27)*3.7,-3.1);ellipse(c,q,1.7,1.7,`rgba(186,214,179,${.17+.08*Math.sin(t*.61+i)})`);
  }
}

const settings = {
  harbor(c,p,t) {harbor.drawWorld(c,p,{time:t});harbor.drawCounter(c,p,{time:t});},
  workshop, forest, night, space, village, desert, snow, lab, ocean, kitchen, diagram
};
function drawSetting(c,name,p,time) {
  c.save();c.lineCap='round';c.lineJoin='round';settings[name](c,p,time);c.restore();
}

module.exports={drawSetting};
