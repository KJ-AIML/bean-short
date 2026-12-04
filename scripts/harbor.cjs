'use strict';

// The harbor is drawn back-to-front. Architectural details, vegetation, and
// ceramics share the camera projection with the actors and their counter.
const TAU = Math.PI * 2;

const mix = (a, b, f) => a + (b - a) * f;

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function polygon(c, points, color, ink = null, width = 1) {
  c.beginPath();
  c.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (ink) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  }
}

function face(c, project, points, color, ink, width) {
  polygon(c, points.map(point => project(...point)), color, ink, width);
}

function visibleFace(c, project, points, color, ink, width) {
  const path = points.map(point => project(...point));
  const a = path[0], b = path[1], d = path[2];
  if ((b.x-a.x)*(d.y-a.y) - (b.y-a.y)*(d.x-a.x) < 0) polygon(c, path, color, ink, width);
}

function line(c, project, points, color, width=1) {
  const path = points.map(point => project(...point));
  c.beginPath();
  c.moveTo(path[0].x, path[0].y);
  for (let i=1; i<path.length; i++) c.lineTo(path[i].x, path[i].y);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

function ellipse(c, p, rx, ry, fill, angle=0) {
  c.beginPath(); c.ellipse(p.x,p.y,rx,ry,angle,0,TAU);
  c.fillStyle=fill; c.fill();
}

function cubic(c, project, start, a, b, end, color, width) {
  const p=project(...start), q=project(...a), r=project(...b), t=project(...end);
  c.beginPath(); c.moveTo(p.x,p.y); c.bezierCurveTo(q.x,q.y,r.x,r.y,t.x,t.y);
  c.strokeStyle=color; c.lineWidth=width; c.stroke();
}

function box(c, p, x0,x1, y0,y1, z0,z1, colors, ink=null, width=1) {
  const [front, side, top, otherSide=side] = colors;
  visibleFace(c,p,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],otherSide,ink,width);
  visibleFace(c,p,[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],side,ink,width);
  visibleFace(c,p,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],front,ink,width);
  visibleFace(c,p,[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],top,ink,width);
}

// Raised ground line and gently scalloped mountain profiles.
function ridge(c,p,z,data,fill,elevation=0) {
  const points=data.map(([x,y])=>[x,y+elevation,z]);
  points.push([data.at(-1)[0],-.2,z],[data[0][0],-.2,z]);
  face(c,p,points,fill);
}

const farRidge=[[-52,.15],[-43,.76],[-39,.72],[-35,1.9],[-33,2.1],[-29,2.04],[-27,2.64],[-23,2.83],[-20,2.11],[-18,2.32],[-15,1.6],[-10,1.24],[-8,1.5],[-6,1.38],[-4,.72],[-2,.64],[.1,.53],[2.3,.64],[5,1.2],[7,1.18],[9,1.76],[13,2.26],[16,2.17],[19,3.07],[22,3.21],[25,3.05],[29,3.7],[34,2.74],[40,3.19],[50,2.7]];
const nearRidge=[[-32,.25],[-25,.7],[-21.8,.65],[-19,1.07],[-16,.95],[-13.4,1.32],[-11.5,1.16],[-9.4,1.05],[-8,1.20],[-6.5,1.08],[-5.4,.83],[-4.2,.82],[-2.7,.36],[-1.84,.30],[-1.48,.23],[-1.06,.16],[-.52,.11],[.04,.03],[.55,.02],[1.5,.08],[2.3,.2],[3.1,.23],[4.4,.55],[5.5,.68],[6.1,.65],[7.3,1.08],[9.4,.75],[11.6,1.31],[14.6,1.17],[18,1.72],[22,1.1],[27,1.5]];

function cloud(c,p,x,y,z,w) {
  const a=p(x,y,z), s=a.scale*w;
  c.save(); c.translate(a.x,a.y); c.scale(s,s);
  c.beginPath(); c.moveTo(-.80,.09);
  c.bezierCurveTo(-.73,.035,-.62,.035,-.50,.035);
  c.bezierCurveTo(-.47,-.02,-.40,-.063,-.30,-.05);
  c.bezierCurveTo(-.23,-.14,-.13,-.16,-.02,-.13);
  c.bezierCurveTo(.06,-.25,.20,-.22,.25,-.15);
  c.bezierCurveTo(.38,-.17,.42,-.09,.46,-.053);
  c.bezierCurveTo(.59,-.06,.65,.012,.73,.035);
  c.bezierCurveTo(.93,.06,.98,.08,1.11,.10);
  c.bezierCurveTo(.78,.122,-.51,.13,-.80,.09);
  c.fillStyle='rgba(255,250,222,.55)'; c.fill();
  c.beginPath();c.moveTo(-.9,.17);c.bezierCurveTo(-.67,.158,-.52,.173,-.42,.167);
  c.strokeStyle='rgba(255,249,218,.57)';c.lineWidth=.015;c.stroke();
  c.restore();
}

const populate=randomSequence(286146);
const wavelets=Array.from({length:93},()=>({x:mix(-9.8,9.8,populate()),z:mix(-15,-2.9,populate()),w:mix(.065,.37,populate()),phase:populate()*TAU,light:populate()}));

function skyAndWater(c,p,t) {
  const horizon=Math.min(700,Math.max(205,p(0,0,-240).y));
  const sky=c.createLinearGradient(0,-30,0,horizon+95);
  sky.addColorStop(0,'#ecd393'); sky.addColorStop(.47,'#f6dfa4');
  sky.addColorStop(.89,'#f9e7b6'); sky.addColorStop(1,'#fae8c4');
  c.fillStyle=sky; c.fillRect(0,0,720,1280);
  // An ochre sun disk, with the faint outer halo found in old color plates.
  const sun=p(5.8,6.5,-32), radius=sun.scale*1.57;
  ellipse(c,sun,radius*1.18,radius*1.18,'rgba(255,237,176,.46)');
  ellipse(c,sun,radius,radius,'#fff0b7');
  cloud(c,p,-5.7+Math.sin(t*.055)*.25,5.45,-18,1.72);
  cloud(c,p,2.5+t*.008,4.82,-23,1.19);
  cloud(c,p,6.9+Math.cos(t*.042)*.3,3.72,-19,1.54);
  cloud(c,p,-.8+t*.005,3.10,-24,1.16);
  const sea=c.createLinearGradient(0,horizon-5,0,horizon+330);
  sea.addColorStop(0,'#a1c8b4');sea.addColorStop(.36,'#80bcb1');sea.addColorStop(1,'#4eaaab');
  face(c,p,[[-110,-.025,-250],[110,-.025,-250],[16,-.025,-2.5],[-16,-.025,-2.5]],sea);
  ridge(c,p,-32,farRidge,'#c3c6a5',2.65);
  ridge(c,p,-18,nearRidge,'#a7b39a');
  // Pale folds on the landforms make them read as distant islands.
  face(c,p,[[-9.5,.99,-17.98],[-8,1.19,-17.98],[-6.5,1.06,-17.98],[-7.45,.70,-17.98]],'#b5bc9e');
  face(c,p,[[4.35,.51,-17.98],[5.5,.67,-17.98],[6.1,.64,-17.98],[7.3,1.06,-17.98],[6.20,.32,-17.98]],'#b5bb9e');
  // Two ragged coastal shelves emphasize the gap out to sea.
  face(c,p,[[-13,.07,-12],[-8.3,.08,-12],[-6.3,.05,-12.7],[-5.1,.055,-12.5],[-3.8,.06,-12.8],[-4.4,.03,-11.95],[-6.6,.03,-11.72],[-7.5,.03,-11.12],[-13,.04,-11.1]],'#9bb8a4');
  face(c,p,[[2.15,.04,-14],[3.2,.08,-14.4],[5,.16,-14.8],[8.8,.18,-13.8],[11,.03,-12.85],[4.6,.025,-13.29],[3.4,.025,-13.77]],'#9cb6a1');
  for (const v of wavelets) {
    const phase=t*.72+v.phase;
    const x=v.x+Math.sin(phase)*.085;
    const a=p(x,.015,v.z), b=p(x+v.w*(.72+.27*Math.cos(phase)),.015,v.z);
    if (b.x<0 || a.x>720) continue;
    c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2,a.y+1.1,b.x,b.y);
    c.strokeStyle=v.light>.30?'rgba(244,244,207,.60)':'rgba(80,153,147,.43)';
    c.lineWidth=Math.min(2.25,.72+a.scale*.008);c.stroke();
  }
}

function quay(c,p,coords,topY,wall,grass) {
  // The seaward profile moves forward from the bank toward a low stone tip.
  const edge=coords.map(([x,z])=>[x,topY,z]);
  face(c,p,[...edge,...coords.slice().reverse().map(([x,z])=>[x,-.02,z])],wall);
  face(c,p,[[coords[0][0],topY,coords[0][1]-.9],[coords.at(-1)[0],topY,coords.at(-1)[1]-.9],...edge.slice().reverse()],grass);
  line(c,p,edge,'rgba(238,219,172,.82)',1.0);
}

function arch(c,p,x,y,z,w,h,color,ink=null,lw=1) {
  const points=[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h-w/2,z]];
  for (let i=0; i<=14; i++) {
    const theta=i*Math.PI/14;
    points.push([x+w*Math.cos(theta)/2,y+h-w/2+w*Math.sin(theta)/2,z]);
  }
  points.push([x-w/2,y,z]); face(c,p,points,color,ink,lw);
}

function archTrim(c,p,x,y,z,w,h,stone='#e5bb8c') {
  const rad=w/2;
  for(let i=0;i<7;i++) {
    const left=i*Math.PI/7+.013, right=(i+1)*Math.PI/7-.013;
    face(c,p,[[x+(rad+.085)*Math.cos(left),y+h-rad+(rad+.085)*Math.sin(left),z],
      [x+(rad+.085)*Math.cos(right),y+h-rad+(rad+.085)*Math.sin(right),z],
      [x+rad*Math.cos(right),y+h-rad+rad*Math.sin(right),z],
      [x+rad*Math.cos(left),y+h-rad+rad*Math.sin(left),z]],stone);
  }
}

function sailboat(c,p,x,z,scale,time,colors) {
  const bob=.023*Math.sin(time*1.14+z), sw=.032*Math.sin(time*.87+z);
  const m=(u,v,d=0)=>[x+u*scale,v*scale+bob,z+d*scale];
  const pp=p(...m(0,.3));const thick=Math.max(.65,pp.scale*.009*scale);
  face(c,p,[m(-.78,.22),m(-.59,.025),m(.49,.025),m(.81,.26),m(.30,.17),m(-.50,.16)],colors[0]);
  face(c,p,[m(-.74,.20),m(-.66,.145),m(.60,.145),m(.77,.235),m(.29,.17),m(-.47,.17)],colors[1]);
  line(c,p,[m(-.03,.15),m(-.08+sw,1.64)],colors[0],thick*1.35);
  line(c,p,[m(-.6,.22),m(-.08+sw,1.51),m(.71,.23)],'rgba(110,115,98,.58)',thick*.7);
  const sail=[m(-.10+sw,1.53),m(-.55,.54),m(-.66,.39),m(-.28,.43),m(.46,.38),m(.36+sw,.97)];
  face(c,p,sail,colors[2],colors[1],thick*.76);
  face(c,p,[m(-.11+sw,1.47),m(-.36,.72),m(.46,.38),m(.30,.60)],colors[3]);
  line(c,p,[m(-.59,.39),m(-.15,.86),m(-.08+sw,1.42)],'rgba(163,142,106,.39)',thick*.69);
  face(c,p,[m(-.077+sw,1.64),m(.29+sw,1.60+.032*Math.sin(time*2.9)),m(-.07+sw,1.54)],colors[1]);
  const mirror=[m(-.51,-.015),m(.50,-.015)];line(c,p,mirror,'rgba(69,137,135,.37)',thick*1.7);
}

function terrace(c,p,x,z,w,h,door,shade) {
  const depth=w*.53;
  box(c,p,x-w/2,x+w/2,0,h,z-depth,z,[shade?'#e4c79d':'#efd3a2',shade?'#c0a987':'#d8b78c','#f5daaa']);
  box(c,p,x-w/2-.035,x+w/2+.035,h-.07,h+.035,z-depth-.035,z+.04,
    ['#e9cc9e','#c4ad8a','#fae2b4']);
  arch(c,p,x+w*.06,0,z+.004,door,h*.72,shade?'#8a9788':'#a2a090');
  const wx=x-w*.29;
  face(c,p,[[wx-.055,h*.53,z+.005],[wx+.055,h*.53,z+.005],[wx+.055,h*.69,z+.005],[wx-.055,h*.69,z+.005]],'#9d9d86');
}

function stoa(c,p,x,z) {
  const w=1.9, base=.18, h=1.1, d=.86;
  box(c,p,x-w*.52,x+w*.52,.03,.12,z-d,z+.16,['#d9bf9c','#b7ad94','#ecce9b']);
  box(c,p,x-w*.49,x+w*.49,.12,base,z-d,z+.08,['#e0c7a0','#b9ad92','#eed6ac']);
  box(c,p,x-w*.46,x+w*.46,base,h-.10,z-d,z-.18,['#b7a88e','#b0a38c','#d4bd99']);
  for(const off of [-.73,-.25,.25,.73]) {
    box(c,p,x+off-.055,x+off+.055,base,h-.05,z-.06,z+.015,['#e8cda3','#c3b18e','#f2d6a9']);
    box(c,p,x+off-.085,x+off+.085,h-.16,h-.08,z-.105,z+.055,['#e2c59e','#bcb08f','#f1d6a9']);
  }
  box(c,p,x-w*.52,x+w*.52,h-.09,h+.04,z-d-.04,z+.115,['#dbbd98','#b4a892','#e8cfaa']);
  face(c,p,[[x-w*.58,h+.035,z+.145],[x,h+.41,z+.145],[x+w*.58,h+.035,z+.145]],'#e7bd93','#c0aa8d',.9);
  face(c,p,[[x-w*.46,h+.09,z+.151],[x,h+.35,z+.151],[x+w*.46,h+.09,z+.151]],'#cbaa8c');
  face(c,p,[[x-w*.58,h+.035,z+.15],[x,h+.415,z+.15],[x,h+.415,z-d],[x-w*.58,h+.035,z-d]],'#c6997f');
}

function tileRoof(c,p,x,w,y,zFront,deep) {
  const zRidge=zFront-deep*.69, slope=.31, left=x-w/2-.14, right=x+w/2+.14;
  const pf=(u,f)=>[u,y+slope*f,mix(zFront+.13,zRidge,f)];
  face(c,p,[[left,y,zFront+.13],[right,y,zFront+.13],[right,y+slope,zRidge],[left,y+slope,zRidge]],'#cb8e6e','#b7896c',1.15);
  for(let i=0;i<3;i++) {
    const f=i/3;
    face(c,p,[pf(left,f+.023),pf(right,f+.023),pf(right,f+.06),pf(left,f+.06)],i===0?'#d99b76':'#d79a75');
    line(c,p,[pf(left,f),pf(right,f)],'#b78164',1);
  }
  const n=Math.round((right-left)/.21);
  for(let i=1;i<n;i++) {
    const xx=mix(left,right,i/n);
    line(c,p,[pf(xx,0),pf(xx+.015,.36),pf(xx+.003,.65),pf(xx+.01,1)],'#e1a781',1.4);
  }
  face(c,p,[[left,y,zFront+.13],[right,y,zFront+.13],[right,y-.075,zFront+.13],[left,y-.075,zFront+.13]],'#b47f66');
}

function plasterHouse(c,p,x,z,w,h,roof) {
  const d=w*.69, front=['#f0d29e','#d0b089','#f6dfb2','#d4b58d'];
  box(c,p,x-w/2,x+w/2,.02,h,z-d,z,front,null);
  if(roof) tileRoof(c,p,x,w,h+.08,z,d);
  else {
    box(c,p,x-w/2-.045,x+w/2+.06,h-.08,h+.06,z-d-.045,z+.075,['#e6c596','#c3a786','#f7dba6']);
    // Low parapet with small square beam ends beneath the coping.
    for(let k=-2;k<=2;k++) box(c,p,x+k*w/5-.035,x+k*w/5+.035,h-.105,h-.055,z,z+.08,['#b89571','#ac8c71','#dfbb8d']);
  }
  const dx=x+w*.12, dw=w*.255, dh=Math.min(1.55,h*.70);
  arch(c,p,dx,.03,z+.006,dw,dh,'#aa9e84');
  arch(c,p,dx+.025,.04,z+.008,dw*.83,dh-.07,'#8d9784');
  archTrim(c,p,dx,.03,z+.011,dw,dh,'#e3bd8b');
  line(c,p,[[dx-dw*.33,.055,z+.018],[dx+dw*.34,.055,z+.018]],'#a98f6c',1.1);
  const wx=x-w*.26, wy=h*.50, ww=w*.145;
  face(c,p,[[wx-ww/2,wy,z+.006],[wx+ww/2,wy,z+.006],[wx+ww/2,wy+.33,z+.006],[wx-ww/2,wy+.33,z+.006]],'#88988a');
  face(c,p,[[wx-ww/2+.026,wy+.022,z+.008],[wx+ww*.04,wy+.022,z+.008],[wx+ww*.04,wy+.29,z+.008],[wx-ww/2+.026,wy+.29,z+.008]],'#a7aa91');
  box(c,p,wx-ww*.63,wx+ww*.63,wy-.045,wy,z,z+.07,['#d7b68b','#bba280','#ebca98']);
  for(const [off,oy,sz] of [[-.38,.19,.16],[-.31,.26,.17],[.30,.34,.09],[.34,.40,.13]]) {
    line(c,p,[[x+w*off,h*oy,z+.007],[x+w*off+sz,h*oy+.008,z+.007]],'#dfbc8c',1.35);
  }
}

function cypress(c,p,x,z,h,light) {
  box(c,p,x-.032,x+.032,.0,h*.47,z-.03,z+.03,['#91896c','#7e8068','#afa17e']);
  const m=(u,v)=>[x+u*h,v*h,z];
  const shape=[m(-.005,.15),m(-.12,.27),m(-.16,.43),m(-.128,.64),m(-.07,.79),m(-.005,1),m(.046,.89),m(.08,.74),m(.12,.62),m(.135,.49),m(.125,.31),m(.083,.21)];
  face(c,p,shape,light?'#8e9e79':'#7f9278');
  face(c,p,[m(-.005,.96),m(-.058,.75),m(-.096,.63),m(-.13,.46),m(-.10,.33),m(-.065,.30),m(-.067,.51),m(-.032,.6)],light?'#a1aa82':'#97a27e');
}

function bird(c,p,x,y,z,t,phase,scale) {
  const a=p(x,y,z),w=a.scale*scale, flap=Math.sin(t*(2.7+phase*.05)+phase);
  c.beginPath();c.moveTo(a.x-w,a.y-w*(.25+.27*flap));
  c.quadraticCurveTo(a.x-w*.38,a.y-w*.35,a.x,a.y+w*.08);
  c.quadraticCurveTo(a.x+w*.30,a.y-w*.36,a.x+w*.90,a.y-w*(.26+.26*flap));
  c.lineWidth=Math.max(1.0,w*.102);c.strokeStyle='#9b9d84';c.stroke();
}

function pavement(c,p) {
  const lowerY=Math.max(p(-2,0,-2.31).y,p(2,0,-2.31).y);
  c.fillStyle='#ddc59b';c.fillRect(0,lowerY,720,Math.max(0,1280-lowerY));
  face(c,p,[[-14,-.01,-2.33],[14,-.01,-2.33],[14,-.01,1.4],[-14,-.01,1.4]],'#dcc494');
  const tones=['#ead2a2','#e5cc9e','#e7ce9d','#ebd3a5','#e1c698','#e8cfa1'];
  for(let row=0;row<6;row++) {
    const z=-2.32+row*.61,offset=row%2*.63;
    for(let k=-5;k<5;k++) {
      const x=k*1.29+offset;
      face(c,p,[[x+.016,-.003,z+.013],[x+1.27,-.003,z+.009],[x+1.274,-.003,z+.585],[x+.013,-.003,z+.59]],tones[(row*11+k*7+60)%tones.length]);
    }
  }
  // Dusk-blue and ochre shadows of the jambs across the sunlit limestone.
  face(c,p,[[-3.9,.001,-2.3],[-1.78,.001,-2.3],[-1.26,.001,-1.55],[-1.91,.001,-1.55],[-1.63,.001,-1.13],[-2.22,.001,-1.15],[-1.45,.001,.3],[-2.78,.001,.38]],'rgba(142,139,111,.22)');
  face(c,p,[[2.0,.004,-2.25],[4,.004,-2.25],[4,.004,1.0],[2.38,.004,.87],[1.49,.004,-.57]],'rgba(145,136,107,.20)');
  // An uneven, capped limestone harbor wall, with an opening at the right.
  const walls=[[-6,1.38],[1.91,6.0]];
  for(const [a,b] of walls) {
    box(c,p,a,b,-.04,.32,-2.56,-2.32,['#d7bc94','#bba789','#edcfa0']);
    box(c,p,a-.02,b+.02,.29,.37,-2.59,-2.28,['#dfc296','#bfa786','#efd5a4']);
    for(let x=a+.40;x<b-.08;x+=.57) {
      line(c,p,[[x,.31,-2.278],[x-.012,.366,-2.278],[x+.02,.366,-2.54]],'rgba(164,140,105,.55)',.95);
    }
    for(let x=a+.19;x<b-.30;x+=1.08) {
      line(c,p,[[x,.08,-2.317],[x+.33,.08,-2.317],[x+.36,.17,-2.317],[x+.56,.17,-2.317]],'rgba(177,151,115,.40)',1);
    }
  }
}

function amphora(c,p,x,z,h,palette) {
  const form=[[.00,.09],[.05,.11],[.19,.135],[.39,.22],[.55,.235],[.65,.205],[.74,.12],[.83,.083],[.94,.086],[.96,.12],[1,.12]];
  const col=palette==='ash'?['#b89a78','#c4a47e','#a58c70','#d8b486']:['#c28766','#d49a73','#ac765c','#e1a97a'];
  const body=[];
  for(const [y,r] of form) body.push([x-r*h,y*h,z]);
  for(const [y,r] of [...form].reverse()) body.push([x+r*h,y*h,z]);
  // Handles join the shoulders and the neck, with the open center showing through.
  const size=p(x,h*.5,z).scale*h;
  for(const q of [-1,1]) {
    const pts=[ [x+q*.087*h,.91*h,z],[x+q*.34*h,.98*h,z],[x+q*.35*h,.70*h,z],[x+q*.19*h,.62*h,z] ];
    cubic(c,p,...pts,col[2],Math.max(1,size*.047));
    cubic(c,p,...pts,col[1],Math.max(1,size*.025));
  }
  face(c,p,body,col[0],col[2],1.15);
  for(const [a,b,tone] of [[-1,-.44,col[1]],[.59,1,col[2]]]) {
    const patch=[];
    for(const [v,r] of form) patch.push([x+r*h*a,v*h,z+.003]);
    for(const [v,r] of [...form].reverse()) patch.push([x+r*h*b,v*h,z+.003]);
    face(c,p,patch,tone);
  }
  const rim=p(x,h,z), rr=rim.scale*h*.12;ellipse(c,rim,rr,rr*.20,col[2]);
  for(const [y,r] of [[.49,.228],[.535,.235],[.77,.111]]) {
    cubic(c,p,[x-r*h,y*h,z],[x-r*.5*h,(y-.021)*h,z+.005],[x+r*.5*h,(y-.020)*h,z+.005],[x+r*h,y*h,z],col[3],Math.max(.75,size*.013));
  }
}

function upperRig(c,p,time) {
  // A clothesline recedes toward the port. Confine the signal pennants to the
  // right edge so the title and faces keep their uninterrupted field of sky.
  const a=[.55,3.62,-5.9],b=[2.70,4.35,-1.25];
  const along=(t,slack=0)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-Math.sin(t*Math.PI)*.19+slack,mix(a[2],b[2],t)];
  const rope=[];for(let k=0;k<=18;k++) rope.push(along(k/18));
  // The return end sweeps out of the frame toward the higher opposite shop.
  cubic(c,p,[-4.80,5.14,-5.32],[-2.20,3.83,-5.52],[-.92,3.35,-6.53],a,'#aa9a79',1.22);
  line(c,p,rope,'#a59475',1.45);
  for(const [i,t] of [.21,.36,.51,.67,.82,.96].entries()) {
    const left=along(t-.031),right=along(t+.031),mid=along(t),wind=Math.sin(time*2.22+i*1.1);
    const low=[mid[0]+.026*wind,mid[1]-.17-.025*i,mid[2]+.065*wind];
    const colors=['#be8e70','#b7ab7f','#879a88','#ca9c71','#d6b27d','#8a9d87'];
    face(c,p,[left,right,low],colors[i]);
    const crease=[mix(left[0],right[0],.4),mix(left[1],right[1],.4),mix(left[2],right[2],.4)];
    line(c,p,[crease,low],'rgba(121,118,93,.26)',.9);
  }
}

// Narrow lanceolate olive leaves surround a few forked, curved branches. A
// tiny change in their angle gives the corner a sea breeze without jitter.
const sprigs=[
  [-2.92,2.60,-2.48,3.21],[-2.62,2.96,-2.03,3.48],[-2.48,3.13,-1.76,3.10],
  [-2.40,3.22,-2.18,3.82],[-2.35,3.32,-1.70,3.67],[-2.10,3.43,-1.54,3.43],
  [-1.99,3.48,-1.60,3.89],[-1.80,3.52,-1.38,3.64],[-2.33,3.62,-2.00,4.15],
  [-2.58,3.48,-2.77,3.93],[-2.04,3.69,-1.91,4.15],[-1.70,3.72,-1.43,4.08],
  [-2.47,2.74,-1.94,2.98],[-2.11,2.92,-1.68,2.91],[-1.98,3.02,-1.67,3.17]
];
const oliveLeaves=[];
for (const [index,[x0,y0,x1,y1]] of sprigs.entries()) {
  const z=-1.62+(index%3)*.035;
  const angle=Math.atan2(y1-y0,x1-x0);
  for (let j=1;j<=8;j++) {
    const f=j/9,side=j%2===0?1:-1,k=populate();
    oliveLeaves.push({x:mix(x0,x1,f),y:mix(y0,y1,f),z,angle:angle+side*(.40+.49*populate()),length:.085+.105*populate(),w:.018+.011*populate(),phase:populate()*TAU,tone:Math.floor(k*5)});
  }
}

function oliveTree(c,p,t) {
  const z=-1.65;
  face(c,p,[[-3.0,0,z],[-2.78,0,z],[-2.77,.72,z],[-2.85,1.37,z],[-2.74,1.98,z],[-2.51,2.56,z],[-2.23,2.91,z],[-2.39,2.90,z],[-2.69,2.52,z],[-2.82,2.35,z],[-2.87,2.86,z],[-3.03,3.25,z],[-3.12,3.2,z],[-2.99,2.69,z],[-3.0,2.12,z],[-3.01,1.61,z],[-3.08,1.26,z]],'#928769');
  cubic(c,p,[-2.80,2.07,z],[-2.62,2.75,z],[-2.37,3.13,z],[-1.52,3.55,z],'#8e886a',4.5);
  for(const [i,[x,y,xx,yy]] of sprigs.entries()) {
    const dz=z+(i%3)*.035;
    cubic(c,p,[x,y,dz],[mix(x,xx,.42),mix(y,yy,.30),dz],[mix(x,xx,.63),mix(y,yy,.72),dz],[xx,yy,dz],'#91906e',1.6);
  }
  const tones=['#a0a279','#9ca178','#adb184','#929c75','#a8ab7d'];
  for(const leaf of oliveLeaves) {
    const a=leaf.angle+Math.sin(t*1.22+leaf.phase)*.095;
    const dx=Math.cos(a)*leaf.length,dy=Math.sin(a)*leaf.length;
    const px=-Math.sin(a)*leaf.w,py=Math.cos(a)*leaf.w;
    const q=p(leaf.x,leaf.y,leaf.z),end=p(leaf.x+dx,leaf.y+dy,leaf.z);
    if(Math.max(q.x,end.x)<-8 || Math.min(q.x,end.x)>726 || Math.max(q.y,end.y)<-10) continue;
    const one=p(leaf.x+dx*.53+px,leaf.y+dy*.53+py,leaf.z),two=p(leaf.x+dx*.54-px,leaf.y+dy*.54-py,leaf.z);
    c.beginPath();c.moveTo(q.x,q.y);c.quadraticCurveTo(one.x,one.y,end.x,end.y);c.quadraticCurveTo(two.x,two.y,q.x,q.y);c.fillStyle=tones[leaf.tone];c.fill();
  }
}

function drawWorld(c,p,s) {
  c.save(); c.lineCap='round';c.lineJoin='round';
  const t=s.time;
  skyAndWater(c,p,t);
  // Village on the opposite headland and a light Doric portico across the bay.
  quay(c,p,[[-8.3,-10.55],[-5.1,-10.70],[-4.76,-10.98],[-3.22,-11.12],[-2.91,-11.55],[-1.94,-11.75],[-1.68,-12.09],[-1.18,-12.53]],.10,'#b2ae93','#cbc29d');
  terrace(c,p,-4.78,-11.4,1.23,.78,.22,true);
  terrace(c,p,-3.74,-11.98,.89,.97,.19,false);
  terrace(c,p,-3.02,-12.1,.76,.54,.17,true);
  terrace(c,p,-2.23,-12.3,.70,.37,.17,false);
  cypress(c,p,-3.28,-11.6,.94,true);
  quay(c,p,[[.62,-11.26],[.91,-11.17],[1.21,-10.49],[1.28,-9.92],[2.02,-9.92],[2.22,-9.61],[3.07,-9.63],[3.39,-9.50],[6.95,-9.37]],.137,'#b1a58d','#c5b796');
  cypress(c,p,3.03,-10.7,1.03,true);
  stoa(c,p,2.20,-10.25);
  sailboat(c,p,-1.18+Math.sin(t*.075)*.20,-7.65,.66,t,['#889484','#bd9d77','#eae1ba','#dfc89e']);
  sailboat(c,p,.78+Math.sin(t*.055+1.1)*.09,-12.3,.34,t,['#a2a68e','#c7ab83','#eee2bb','#ded1ab']);
  // Curving inlet, working port row and the two buildings that frame it.
  quay(c,p,[[-5.3,-2.47],[-2.04,-2.65],[-1.83,-3.35],[-1.85,-3.76],[-2.21,-4.42],[-2.03,-5.16],[-1.92,-5.63]],.09,'#b6a48a','#e1c69c');
  quay(c,p,[[1.83,-5.05],[1.96,-4.54],[2.09,-4.15],[1.91,-3.62],[1.95,-2.62],[4.49,-2.36]],.11,'#b6a48b','#dec298');
  plasterHouse(c,p,-3.17,-4.57,1.43,1.45,false);
  cypress(c,p,2.86,-4.28,1.95,false);
  plasterHouse(c,p,3.27,-4.13,1.59,1.79,true);
  plasterHouse(c,p,-2.51,-3.42,1.35,1.99,true);
  plasterHouse(c,p,2.72,-2.90,1.54,1.57,false);
  cypress(c,p,-2.27,-2.78,1.33,false);
  for(const [i,[x,y,z,size]] of [[-.36,3.55,-11.7,.088],[-.73,3.31,-11.5,.062],[.02,3.39,-11.9,.071]].entries()) {
    bird(c,p,x+Math.sin(t*.077+i*.08)*.46,y+Math.sin(t*.43+i)*.034,z,t,i*1.69,size);
  }
  pavement(c,p);
  for(const [x,z,w] of [[-1.74,-1.77,.24],[-1.99,-1.57,.33],[1.90,-1.86,.27],[2.21,-1.60,.18]]) {
    const outline=[];
    for(let i=0;i<18;i++) {
      const theta=i*TAU/18;
      outline.push([x+w*.50+w*.95*Math.cos(theta)+w*.39*Math.sin(theta),.012,z+w*.22+w*.36*Math.sin(theta)]);
    }
    face(c,p,outline,'rgba(131,123,99,.25)');
  }
  amphora(c,p,-1.74,-1.77,.69,'ash');
  amphora(c,p,-1.99,-1.57,.94,'clay');
  amphora(c,p,1.90,-1.86,.77,'clay');
  amphora(c,p,2.21,-1.60,.53,'ash');
  upperRig(c,p,t);
  oliveTree(c,p,t);
  c.restore();
}

const tabletopMarks=Array.from({length:47},()=>({x:mix(-2.47,2.37,populate()),z:mix(-.18,1.055,populate()),length:mix(.065,.48,populate()),bow:mix(-.014,.024,populate()),pale:populate()>.48}));

function drawCounter(c,p,s) {
  c.save();c.lineCap='round';c.lineJoin='round';
  // A sun-worn cypress trestle. The actors stand beyond the rear edge.
  const x0=-2.48,x1=2.48,back=-.22,front=1.10,y=.64;
  for(const side of [-1,1]) {
    const x=side*1.86;
    box(c,p,x-.12,x+.12,-.02,.51,.75,.975,['#a57654','#835f4b','#bc8a5f','#916748'],'#89674f',1);
    box(c,p,x-.145,x+.145,.31,.45,.73,.99,['#bf9263','#966b4c','#cb9d6d']);
    const cx=side*2.19;
    face(c,p,[[cx-.045,.49,.947],[cx+.08,.49,.947],[x+.035,.11,.947],[x-.05,.10,.947]],'#a47a54');
  }
  // The dark apron below the gilded edge gives captions a quiet field.
  box(c,p,x0+.07,x1-.07,.22,.545,back+.05,front-.045,
    ['#aa7958','#906a52','#ce9b70','#9b7358'],'#96704f',1.3);
  box(c,p,x0+.04,x1-.04,.235,.28,back+.03,front-.027,
    ['#bb8a61','#967052','#cc9d6c']);
  box(c,p,x0,x1,.512,y,back,front,['#c49565','#aa7c57','#e7bb82','#ba8960'],'#ab825a',1.4);
  const planks=['#e9c38e','#e8c18b','#ecc58e','#e6bc83'];
  for(let i=0;i<4;i++) {
    const z0=mix(back,front,i/4),z1=mix(back,front,(i+1)/4);
    face(c,p,[[x0,y+.001,z0],[x1,y+.001,z0],[x1,y+.001,z1],[x0,y+.001,z1]],planks[i]);
    if(i>0) {
      line(c,p,[[x0,y+.003,z0],[x1,y+.003,z0]],'#bd946a',1.35);
      line(c,p,[[x0,y+.003,z0+.009],[x1,y+.003,z0+.009]],'#f3d29b',1.1);
    }
  }
  for(const m of tabletopMarks) {
    const far=Math.min(x1-.03,m.x+m.length);
    cubic(c,p,[m.x,y+.006,m.z],[mix(m.x,far,.33),y+.006,m.z+m.bow],[mix(m.x,far,.67),y+.006,m.z-m.bow],[far,y+.006,m.z],m.pale?'rgba(255,229,174,.56)':'rgba(172,126,82,.22)',m.pale?1.25:.95);
  }
  line(c,p,[[x0,y+.004,front],[x1,y+.004,front]],'#f9d69b',2.35);
  line(c,p,[[x0,.533,front+.001],[x1,.533,front+.001]],'#a87b52',1.6);
  // Two brass pegs at either end of the front apron.
  for(const x of [-2.12,-1.36,1.39,2.12]) {
    const a=p(x,.386,front-.042),r=Math.max(1.6,a.scale*.016);
    if(a.x<0 || a.x>720)continue;
    ellipse(c,a,r,r*.91,'#8e6948');ellipse(c,{x:a.x-.10*r,y:a.y-.20*r},r*.68,r*.51,'#d6aa6d');
  }
  c.restore();
}

module.exports={
  drawWorld, drawCounter,
  geometry: {polygon, face, box, line, ellipse, cubic},
  motifs: {arch, plasterHouse, cypress, cloud, amphora, bird, terrace}
};
