'use strict';

const {INK,CREAM,WHITE,TAU,path,pen,ellipse,palette} = require('./ink.cjs');

const bases = {
  jar:'#ce815b', cup:'#d4895d', jug:'#d39165', bowl:'#4ba59d', key:'#e1ae4d',
  lantern:'#bd8754', gear:'#7caca9', book:'#518d86', letter:'#edcf95',
  leaf:'#67a16f', seed:'#b78455', tree:'#61956b', star:'#f1be52',
  moon:'#e8cd85', cloud:'#bfd9dc', drop:'#58bac8', umbrella:'#d9705b',
  kite:'#e58e59', balloon:'#e68370', coin:'#e6b956', clock:'#d6aa61',
  bell:'#ddad56', mirror:'#bb8b62', prism:'#a1d4da', crystal:'#9a85ce',
  box:'#c58d5e', rocket:'#df7863', planet:'#dba175', boat:'#bf785b',
  bridge:'#bc9d83', flower:'#e99177', magnet:'#d26961', wheel:'#b2835b',
  feather:'#87b6bb', light:'#f0c457', snowflake:'#88c9d2', rope:'#cba66a'
};

const BLUE = '#4c9fa2';
const BLUE_DARK = '#35677c';
const RED = '#c96350';

// The primitive data stays in an unmirrored 100 × 100 illustration box.
function brush(ctx,color) {
  return {
    ctx, ...palette(color),
    p:(d,fill,stroke=INK,width=1.75)=>path(ctx,d,fill,stroke,width),
    l:(d,stroke=INK,width=1.5)=>path(ctx,d,null,stroke,width),
    e:(x,y,rx,ry,fill,stroke,width=1.5,angle=0)=>ellipse(ctx,x,y,rx,ry,fill,stroke,width,angle),
  };
}

function cogOutline() {
  const pts=[];
  for(let i=0;i<10;i++){
    for(const [offset,rad] of [[-.49,30.6],[-.31,31.2],[-.235,39.2],[.235,39.2],[.31,31.2],[.49,30.6]]){
      const a=-Math.PI/2+(i+offset)*TAU/10;
      pts.push((50+rad*Math.cos(a)).toFixed(2)+' '+(51+rad*Math.sin(a)).toFixed(2));
    }
  }
  return 'M'+pts.join('L')+'Z';
}
const cog=cogOutline();

const forms = {
  jar(b) {
    b.l('M33 34C10 18 12 49 29 51 M67 34C88 18 89 45 73 51',INK,7);
    b.l('M33 34C10 18 12 49 29 51 M67 34C88 18 89 45 73 51',b.shade,3.7);
    b.p('M37 15Q49 11 63 15L61 30C74 37 78 47 75 60C72 74 59 80 56 84L60 88Q49 91 40 88L44 84C39 79 26 74 24 59C21 46 26 36 38 30Z',b.base);
    b.p('M61 31C74 37 78 49 74 62Q69 75 55 83L54 86L49 86Q65 70 66 60Q70 42 61 31Z',b.shade,null);
    b.p('M26 46Q49 51 74 46L75 58Q50 66 24 59Z','#477e7c',INK,1.4);
    b.l('M28 54Q33 51 37 55T47 56T57 56T69 53',CREAM,2.1);
    b.p('M35 13Q50 10 65 13L64 18Q50 21 36 18Z',b.light);
    b.e(50,13.5,15,3.3,b.deep,INK,1.4);
    b.l('M30 43Q32 38 38 35 M27 64Q29 69 32 71',b.pale,1.8);
  },
  cup(b) {
    b.l('M72 31C95 23 92 54 70 58',INK,8);b.l('M72 31C95 23 92 54 70 58',b.shade,4.4);
    b.p('M16 25Q45 17 77 25L74 48Q70 65 53 70L52 78L65 82L64 86Q48 90 29 86L29 82L41 78L40 69Q24 63 20 49Z',b.base);
    b.p('M67 30L74 29L71 48Q66 64 52 68L48 67Q61 57 62 47Z',b.shade,null);
    b.p('M19 35Q46 42 75 35L74 43Q47 50 20 43Z',BLUE,INK,1.3);
    b.l('M24 39Q29 37 34 40T45 41T57 40T69 39',CREAM,1.5);
    b.e(46.5,25.3,30,6.1,b.deep,INK,1.8);b.l('M24 24Q44 19 66 23',b.light,1.45);
    b.l('M26 49Q29 55 33 58 M33 83Q48 86 60 83',b.pale,1.6);
  },
  jug(b) {
    b.l('M61 27C83 7 97 54 70 58',INK,8.7);b.l('M61 27C83 7 97 54 70 58',b.shade,5);
    b.p('M16 20Q25 22 34 19Q43 15 58 17L63 22L59 37Q60 42 67 48C86 65 73 86 51 88C30 91 16 82 17 67C17 56 28 48 30 40L31 30Q21 27 16 20Z',b.base);
    b.p('M57 24L61 23L57 38Q59 45 65 49C81 63 73 81 56 85Q68 71 60 56Q55 49 51 46Z',b.shade,null);
    b.p('M21 58Q43 65 70 57L73 65Q45 73 18 65Z',BLUE,INK,1.3);
    b.l('M25 62Q31 60 36 63T48 64T63 62',CREAM,1.5);
    b.p('M16 20Q24 23 33 20Q46 15 58 18Q46 21 33 24Q23 25 16 20Z',b.deep,INK,1.4);
    b.l('M26 55L31 49 M24 71Q25 76 32 79',b.pale,1.7);
  },
  bowl(b) {
    b.p('M8 39C10 54 22 74 43 78L44 82Q51 85 61 81L60 77C77 71 89 57 92 39Z',b.base);
    b.p('M67 45L89 43Q82 65 62 74L53 78L45 76Q62 68 67 45Z',b.shade,null);
    b.p('M13 52Q49 65 87 52L83 59Q49 72 17 59Z',b.light,INK,1.25);
    b.l('M22 58Q26 55 32 59T44 61T56 61T70 59T81 56',b.deep,1.4);
    b.e(50,39,42,9.3,b.deep,INK,2);b.e(50,40,37.7,5.8,b.shade);
    b.l('M13 38Q34 30 63 32',b.pale,1.6);
  },
  key(b) {
    b.ctx.save();b.ctx.translate(50,50);b.ctx.rotate(-.76);b.ctx.translate(-50,-50);
    b.p('M42 45L80 45Q84 46 84 49L83 63L76 63L76 56L71 56L71 61L65 61L65 54L42 54Z',b.base);
    b.l('M46 47L78 47',b.pale,1.7);b.l('M47 52L64 52',b.shade,1.4);
    b.e(30,49.8,15,15,null,INK,8.3);b.e(30,49.8,15,15,null,b.base,4.8);
    b.l('M16.4 46Q18 37 28 35.8',b.pale,1.7);
    b.e(29.5,49.9,8.1,8.1,null,b.shade,1.25);
    b.ctx.restore();
  },
  lantern(b) {
    b.l('M38 24C30 4 66 4 62 24',INK,5.1);b.l('M38 24C30 4 66 4 62 24',b.light,2.4);
    b.p('M28 34L72 34L67 74L33 74Z','#f6cf77');
    b.p('M34 37L41 39L46 69L37 71Z','#ffeea6',null);
    b.p('M67 37L59 39L55 70L63 68Z','#df9e49',null);
    b.p('M44 71C39 66 44 60 49 57C49 54 50 49 53 46C52 56 63 63 54 71Z','#df8247',INK,1.1);
    b.p('M47 70Q46 64 51 60Q56 64 52 70Z','#fff2ac',null);
    b.p('M30 32L39 24L42 19L58 19L61 24L70 32L74 35L26 35Z',b.base);
    b.p('M53 19L59 20L61 25L70 32L58 32Z',b.shade,null);
    b.p('M27 33L73 33L72 38L28 38Z',b.light);
    b.l('M31 38L36 72 M69 38L64 72',b.deep,2.6);
    b.p('M33 72L67 72L74 80L72 85L28 85L26 80Z',b.base);b.l('M30 80L68 80',b.light,1.7);
  },
  gear(b) {
    b.p(cog,b.base);
    b.e(50,51,27,27,b.light,b.deep,1.8);
    b.e(50,51,23,23,b.base,INK,1.3);
    for(let i=0;i<5;i++){const a=TAU*i/5-.9;b.e(50+16.5*Math.cos(a),51+16.5*Math.sin(a),3.4,3.4,b.deep,INK,1);}
    b.e(50,51,10.4,10.4,b.shade,INK,1.8);b.e(50,51,5.5,5.5,b.pale,INK,1.4);
    b.l('M30 38Q35 28 46 26',b.pale,2.1);
  },
  book(b) {
    b.p('M15 24L65 11L85 66L81 75L31 89Q24 88 23 82Z',b.shade);
    b.p('M27 76L78 62L81 72L30 86Q25 84 27 76Z',CREAM);
    b.l('M32 79L77 67 M33 82L74 71','#b4a186',1.05);
    b.p('M14 23L65 10L83 64L30 79Q24 79 22 73Z',b.base);
    b.p('M14 23L21 21L37 75L30 78Q25 78 23 73Z',b.deep,INK,1.25);
    b.l('M26 25L62 16L76 60L38 69Z',b.light,1.25);
    b.p('M44 35Q50 39 57 31Q58 38 63 42Q56 43 52 51Q49 45 42 44Q47 39 44 35Z',b.light,INK,1.25);
    b.p('M59 75L66 73L69 82L65 80L62 84Z',RED,INK,1.25);
  },
  letter(b) {
    b.ctx.save();b.ctx.translate(50,50);b.ctx.rotate(-.12);b.ctx.translate(-50,-50);
    b.p('M9 26L89 25L91 71L12 76Z',b.shade);
    b.p('M9 25L88 25L89 70L10 72Z',b.pale);
    b.p('M10 71L40 48L55 45L88 69Z',b.light,INK,1.3);
    b.p('M10 25L88 25L55 53Q51 56 47 54Z',b.base);
    b.l('M17 28L45 48 M81 29L60 46',b.pale,1.3);
    b.p('M44 48Q48 44 52 46Q59 45 59 52Q62 58 55 60Q48 63 44 59Q39 56 43 52Z',RED,INK,1.4);
    b.e(51,53.5,5.4,5.1,'#e38468','#9f564b',1.2);b.l('M48 54L50 56L55 51','#9f564b',1.25);b.ctx.restore();
  },
  leaf(b) {
    b.p('M16 77C12 43 37 21 83 16C84 51 64 82 25 79Z',b.base);
    b.p('M23 75Q44 51 81 19C76 51 60 73 29 76Z',b.shade,null);
    b.l('M13 85Q37 54 76 25',b.deep,2.6);
    b.l('M31 64L30 45 M43 52L43 36 M54 42L56 28 M39 56L56 57 M50 46L65 45',b.light,1.7);
    b.l('M19 64Q22 45 36 36',b.pale,1.6);
  },
  seed(b) {
    b.p('M34 86C16 76 21 58 36 53Q47 49 57 44Q71 49 71 64C72 81 55 94 34 86Z',b.base);
    b.p('M28 78Q53 77 58 49Q73 51 68 70Q58 90 37 85Z',b.shade,null);
    b.l('M30 80Q48 71 58 50',b.deep,1.65);b.l('M29 66Q33 58 43 56',b.light,2);
    b.l('M53 51Q51 35 60 22','#567862',2.4);
    b.p('M55 42Q36 41 36 27Q48 24 55 42Z','#75a873',INK,1.4);
    b.p('M55 33Q53 17 72 13Q74 26 55 33Z','#91b77b',INK,1.4);
    b.l('M56 32L67 19','#57785e',1.1);
  },
  tree(b) {
    b.p('M46 60L53 58Q51 81 60 90L42 90Q49 78 46 60Z','#996749');
    b.l('M50 70L36 53 M50 60L63 48','#694a43',3.5);
    b.p('M24 65Q10 61 17 49Q10 36 24 31Q23 17 38 18Q44 5 59 12Q70 9 76 24Q90 26 85 40Q95 54 83 60Q78 72 63 67Q52 75 43 67Q31 73 24 65Z',b.base);
    b.p('M18 53Q28 62 38 57Q49 69 61 58Q76 63 84 49Q90 62 78 64Q72 70 62 66Q50 73 43 66Q28 73 18 61Z',b.shade,null);
    b.l('M22 41Q23 35 29 34 M35 27Q38 20 44 21 M55 19Q63 18 66 24 M66 36Q72 31 78 36',b.light,2.5);
    b.l('M40 48Q42 44 45 44 M55 51Q58 48 62 49',b.deep,1.6);
  },
  star(b) {
    b.p('M51 8L62 35L91 38L69 58L76 86L51 71L25 87L31 58L9 39L39 35Z',b.base);
    b.p('M51 10L51 52L39 35Z',b.pale,null);
    b.p('M89 39L51 52L68 58Z',b.light,null);
    b.p('M51 52L75 85L51 70Z',b.shade,null);
    b.p('M51 52L26 85L31 58Z',b.light,null);
    b.l('M51 13L51 50 M68 59L73 79',b.light,1.1);
  },
  moon(b) {
    b.p('M66 11C44 25 39 52 57 67C67 76 78 77 88 73C75 91 49 94 29 81C7 67 7 39 24 22Q42 7 66 11Z',b.base);
    b.p('M17 57C26 79 54 87 77 79Q54 94 32 81Q20 73 17 57Z',b.shade,null);
    b.e(27,47,4.6,5.2,b.light,b.shade,1.3,-.5);
    b.e(37,66,3.0,3.8,b.light,b.shade,1.1,-.7);b.e(36,30,2,1.6,b.shade);
    b.l('M20 43Q24 24 46 17',b.pale,1.8);
  },
  cloud(b) {
    b.p('M19 69C3 65 4 48 17 44Q17 32 29 31C37 14 61 16 66 34Q77 30 83 42C98 46 98 65 86 69Q53 76 19 69Z',b.light);
    b.p('M10 55Q19 65 31 60Q44 72 55 63Q67 69 75 61Q87 64 93 53Q94 68 82 69Q47 76 18 68Q11 64 10 55Z',b.base,null);
    b.l('M22 45Q21 38 30 37 M37 29Q43 23 51 26',WHITE,2.2);
  },
  drop(b) {
    b.p('M50 8C47 23 21 49 21 65C21 83 36 92 51 91C69 91 82 79 79 63C77 48 58 25 50 8Z',b.base);
    b.p('M54 26C64 50 73 59 70 71Q65 84 46 87C66 92 81 76 77 61Q72 47 54 26Z',b.shade,null);
    b.l('M31 62Q33 52 39 45',b.pale,4.5);b.e(30.5,70,1.6,2.2,WHITE);
  },
  umbrella(b) {
    b.l('M50 18L50 77Q50 90 38 88Q32 87 32 80',INK,5);
    b.l('M50 18L50 77Q50 88 39 86Q35 85 35 81',b.light,2.1);
    b.p('M8 52Q17 23 47 19Q50 14 52 19Q79 23 92 52Q78 45 68 55Q57 47 48 56Q37 47 28 55Q19 46 8 52Z',b.base);
    b.p('M14 48Q24 28 46 21Q34 31 28 53Q23 46 14 48Z',b.light,null);
    b.p('M49 20Q64 31 69 53Q77 46 88 50Q78 30 59 23Z',b.shade,null);
    b.l('M28 54Q33 29 48 20 M68 54Q64 33 51 20',INK,1.23);b.e(50,18,2.3,3.8,b.deep,INK,1.35);
  },
  kite(b) {
    b.l('M47 61Q73 70 60 79Q52 87 74 91',INK,1.75);
    b.p('M41 8L74 29L47 66L18 35Z',b.base);
    b.p('M41 9L45 33L19 35Z',b.pale,null);b.p('M45 33L74 30L47 65Z',BLUE,null);
    b.l('M41 10L47 65 M19 35L72 29','#795959',1.35);
    b.p('M58 69L64 72L70 67L69 77L64 74L57 77Z',b.light,INK,1.3);
    b.p('M55 80L61 83L65 80L66 88L61 85L56 88Z',RED,INK,1.25);
    b.l('M25 33L39 16',CREAM,1.55);
  },
  balloon(b) {
    b.l('M48 68C42 76 59 78 46 92',INK,1.65);
    b.p('M48 65C30 63 17 43 22 28C25 13 44 6 60 13C76 19 80 37 71 51Q63 65 51 66L54 71L45 70Z',b.base);
    b.p('M61 15Q80 29 68 50Q61 61 52 63Q68 45 62 29Z',b.shade,null);
    b.l('M29 30Q31 21 40 19',b.pale,3.7);b.e(28.4,37,1.5,2.4,WHITE);
  },
  coin(b) {
    b.ctx.save();b.ctx.translate(50,50);b.ctx.rotate(.16);b.ctx.translate(-50,-50);
    b.e(54,51,33.3,37.1,b.shade,INK,2);b.e(48.8,49.8,32.5,37,b.base,INK,1.9);
    b.e(48.9,49.7,26.4,30.6,null,b.deep,1.65);b.e(49.1,49.3,23.9,28.1,null,b.light,1.0);
    b.e(49,49.8,9.2,11.2,b.light,b.deep,1.6);
    for(let i=0;i<8;i++){const a=TAU*i/8;b.e(49+16.2*Math.cos(a),49.8+19*Math.sin(a),1.3,2.3,b.deep,null,1,a+Math.PI/2);}
    b.l('M26 37Q29 23 42 18 M80 34L84 35 M82 44L86 45 M81 57L85 58 M78 67L81 68',b.light,1.5);b.ctx.restore();
  },
  clock(b,state) {
    b.e(50,14,7,6,null,INK,3.9);b.e(50,14,7,6,null,b.light,1.65);
    b.p('M44 19L56 19L57 24L43 24Z',b.shade);
    b.e(50.5,55.5,34.8,35.5,b.shade,INK,2.1);b.e(49,53.5,33.3,34,b.base,INK,1.7);
    b.e(49,53.4,27.8,28.4,'#fff0c8',INK,1.7);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      pen(b.ctx,b.deep,i%3===0?1.85:1.05,p=>{p.moveTo(49+Math.sin(a)*24.3,53.4-Math.cos(a)*24.8);p.lineTo(49+Math.sin(a)*(i%3===0?20.5:22.6),53.4-Math.cos(a)*(i%3===0?20.8:22.8));});
    }
    b.l('M36 44L49 53L63 37',INK,2.8);
    const a=(state.time||0)*TAU/60+1.72;
    pen(b.ctx,RED,1.2,p=>{p.moveTo(49,53.4);p.lineTo(49+18*Math.sin(a),53.4-18*Math.cos(a));});
    b.e(49,53.4,2.4,2.4,b.base,INK,1);b.l('M24 38Q29 27 41 24',b.pale,1.6);
  },
  bell(b) {
    b.e(50,19,6.4,8,b.light,INK,1.8);b.e(50,18.5,2.5,3.8,CREAM,b.deep,1);
    b.p('M19 73C30 65 30 50 33 38Q37 24 49 24Q64 24 68 40Q70 60 81 70L82 75Q51 83 18 77Z',b.base);
    b.p('M57 26Q67 31 68 47Q70 60 78 70L62 73Q58 66 58 49Z',b.shade,null);
    b.e(50,75,32,6.8,b.deep,INK,1.75);
    b.e(50,78,6.6,6.6,b.light,INK,1.5);
    b.l('M23 71Q50 75 77 69',b.light,2.4);b.l('M38 48Q38 36 46 33',b.pale,2.4);
  },
  mirror(b) {
    b.ctx.save();b.ctx.translate(50,50);b.ctx.rotate(.42);b.ctx.translate(-50,-50);
    b.p('M47 57Q50 60 54 57L56 83Q58 88 52 90Q45 91 46 84Z',b.base);
    b.e(50,37,23,28,b.base,INK,2);b.e(50,36,18.8,23.2,'#91c4cb',INK,1.6);
    b.p('M35 39L54 15Q59 16 61 18L37 48Z','#d8f1e7',null);
    b.p('M39 52L63 22L65 26L43 55Z','#c5e6e1',null);
    b.l('M35 22Q39 16 46 14 M48 68L48.5 82',b.pale,1.35);
    b.e(51,83.5,1.9,1.9,b.deep);b.ctx.restore();
  },
  prism(b) {
    b.p('M32 18L57 10L91 65L66 77Z',b.light);
    b.p('M32 18L66 77L9 75Z',b.pale);
    b.p('M66 77L91 65L34 65L9 75Z',b.shade,INK,1.45);
    b.p('M32 20L64 75L11 73Z',b.base,INK,1.3);
    b.p('M31 31L35 39L23 64L17 69Z',b.pale,null);b.l('M39 21L56 16L83 60',WHITE,1.5);
    b.l('M57 49L84 45','#d97c7a',1.9);b.l('M58 51L86 51','#e3bd65',1.9);b.l('M59 53L88 57','#76ab99',1.9);
  },
  crystal(b) {
    b.p('M17 59L25 39L40 51L46 23L57 8L70 27L70 51L83 37L90 47L83 77L59 91L39 88L22 76Z',b.base);
    b.p('M46 24L57 10L60 36L51 80L40 87Z',b.light,INK,1.35);
    b.p('M57 10L69 28L64 76L51 81L60 36Z',b.shade,INK,1.25);
    b.p('M18 59L25 41L30 64L39 85L23 75Z',b.light,INK,1.25);
    b.p('M71 52L83 39L83 57L66 85L58 89Z',b.pale,INK,1.25);
    b.l('M49 27L54 19 M23 59L25 54 M77 55L80 49',WHITE,1.4);
  },
  box(b) {
    b.p('M10 33L47 15L89 29L52 49Z',b.light);
    b.p('M10 33L52 49L53 87L13 70Z',b.base);
    b.p('M52 49L89 29L87 69L53 87Z',b.shade);
    b.p('M28 24L36 20L78 35L70 40Z','#e5c692',INK,1.15);
    b.p('M70 40L78 35L78 50L74 49L70 54Z','#ceab79',INK,1.15);
    b.p('M20 48L38 55L38 65L20 59Z','#f2dba7',INK,1.1);
    b.l('M23 53L33 56 M23 56L29 58 M57 80L69 74',b.deep,1.15);
  },
  rocket(b) {
    b.ctx.save();b.ctx.translate(50,50);b.ctx.rotate(.35);b.ctx.translate(-50,-50);
    b.p('M39 63L29 77L24 75L27 55L39 45Z',b.base);
    b.p('M59 62L70 76L76 73L72 52L61 45Z',b.shade);
    b.p('M42 71Q38 81 48 92Q49 86 52 83L54 89Q64 78 56 70Z','#ed9c48');
    b.p('M46 70Q44 77 49 83Q56 77 54 70Z','#ffe191',null);
    b.p('M38 65C31 42 37 22 50 9C64 22 69 42 61 65L57 72L43 72Z','#e9ddbc');
    b.p('M50 10Q59 18 63 30Q51 26 37 31Q42 18 50 10Z',b.base);
    b.p('M59 33Q67 47 59 65L55 69L51 69Q61 47 59 33Z','#bcbba9',null);
    b.e(49,43,9.8,10.5,b.light,INK,1.55);b.e(49,43,6.8,7.4,BLUE_DARK,INK,1.1);
    b.l('M46 41L50 38','#bfddd2',1.4);b.p('M39 64L60 64L57 71L42 71Z',b.base,INK,1.4);
    b.ctx.restore();
  },
  planet(b) {
    b.ctx.save();b.ctx.translate(50,50);b.ctx.rotate(-.32);b.ctx.translate(-50,-50);
    b.e(50,50,44,11,null,INK,6);b.e(50,50,44,11,null,b.light,3.3);
    b.e(50,49,27.5,28.3,b.base,INK,1.9);
    b.p('M26 39Q43 46 74 34L76 40Q53 53 24 47Z',b.shade,null);
    b.p('M25 55Q48 60 77 48L76 54Q45 67 28 61Z',b.light,null);
    b.l('M34 31Q43 24 52 25',b.pale,1.55);
    b.l('M6 49C6 65 94 65 94 49',INK,6);b.l('M6 49C6 65 94 65 94 49',b.light,3.25);b.ctx.restore();
  },
  boat(b) {
    b.l('M49 17L49 68',INK,2.5);
    b.p('M47 21L19 57L46 55Z',CREAM);
    b.p('M52 21L78 56L52 52Z',b.light);
    b.l('M43 30L25 54 M56 33L69 51',b.shade,1.3);
    b.p('M49 15L66 18L49 23Z',RED,INK,1.3);
    b.p('M8 63Q48 69 90 59Q83 73 70 80L32 82Q19 78 8 63Z',b.base);
    b.p('M16 70Q51 76 86 65L81 71Q47 82 22 76Z',b.shade,null);
    b.l('M16 67Q48 71 84 63',b.pale,1.7);b.l('M34 79L60 77',b.deep,1.15);
  },
  bridge(b) {
    b.p('M9 41Q48 21 89 40L88 75L78 76C74 47 36 42 25 76L11 77Z',b.base);
    b.p('M77 47Q84 51 87 52L87 73L79 74Q77 64 71 57Z',b.shade,null);
    b.p('M8 36Q47 16 90 34L91 42Q51 28 9 45Z',b.light);
    b.p('M20 75C32 36 71 36 82 75L77 76C67 48 36 47 26 76Z',b.pale,INK,1.4);
    b.l('M29 57L34 61 M39 48L43 54 M51 44L52 50 M64 47L61 53 M74 55L69 59 M15 52L23 50 M79 46L85 48',b.deep,1.2);
    b.l('M16 37Q42 25 65 29',CREAM,1.4);
  },
  flower(b) {
    b.l('M52 45Q55 67 45 90','#447359',3.1);
    b.p('M51 75Q32 73 29 60Q45 59 51 75Z','#67a475',INK,1.3);
    b.p('M52 65Q58 52 72 52Q70 66 52 65Z','#7faa73',INK,1.3);
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      b.e(50+13*Math.sin(a),34-13*Math.cos(a),7.2,12.5,i%2?b.light:b.base,INK,1.45,a);
    }
    b.e(50,34,9.2,9.4,'#edbf58',INK,1.65);b.e(47,32,1.2,1.2,'#ae7b49');b.e(52,34,1.15,1.15,'#ae7b49');b.e(48.5,38,1,1,'#ae7b49');
  },
  magnet(b) {
    b.ctx.save();b.ctx.translate(50,50);b.ctx.rotate(-.22);b.ctx.translate(-50,-50);
    b.p('M20 17L37 17L37 55C37 76 62 76 62 55L62 17L80 17L80 56C79 99 20 98 20 56Z',b.base);
    b.p('M71 36L78 36L78 56Q75 87 48 87Q73 82 71 54Z',b.shade,null);
    b.p('M20 17L37 17L37 35L20 35Z','#c5d0cc');b.p('M62 17L80 17L80 35L62 35Z','#acbebe');
    b.l('M24 40L24 56Q25 69 33 75',b.light,2.1);b.l('M23 21L32 21 M65 21L76 21',WHITE,1.45);
    b.ctx.restore();
  },
  wheel(b) {
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      pen(b.ctx,INK,5.8,p=>{p.moveTo(50,50);p.lineTo(50+31*Math.cos(a),50+31*Math.sin(a));});
      pen(b.ctx,b.base,3.3,p=>{p.moveTo(50,50);p.lineTo(50+31*Math.cos(a),50+31*Math.sin(a));});
    }
    b.e(50,50,33,33,null,INK,11);b.e(50,50,33,33,null,b.base,7.5);b.e(50,50,36.7,36.7,null,b.shade,1.2);
    b.e(50,50,8.4,8.4,b.light,INK,1.7);b.e(50,50,3.4,3.4,b.deep,INK,1.15);
    b.l('M21 34Q29 20 45 18',b.pale,1.65);for(let i=0;i<8;i++){const a=i*TAU/8+.2;b.e(50+33*Math.cos(a),50+33*Math.sin(a),1.15,1.15,b.deep);}
  },
  feather(b) {
    b.p('M22 75C19 51 30 24 74 10C78 29 73 43 63 55L55 57L57 60L48 66L42 66L43 70L29 75Z',b.base);
    b.p('M27 72Q50 48 73 12Q74 37 61 53L54 56L56 60L47 65L41 65L41 69Z',b.shade,null);
    b.l('M16 89Q40 58 70 18',INK,2.05);
    b.l('M30 66L31 51 M39 55L41 39 M48 44L51 30 M39 56L52 54 M49 43L60 40',b.light,1.25);
    b.l('M25 54Q29 39 41 30',b.pale,1.45);
  },
  light(b) {
    b.p('M35 67C36 58 22 52 21 38C18 20 34 9 50 9C69 9 81 21 78 38C76 52 64 58 64 67Z',b.light);
    b.p('M63 14Q80 21 75 39Q72 49 62 58L61 65L55 65Q62 51 67 42Q74 25 63 14Z',b.base,null);
    b.l('M41 64L37 40L45 47L50 39L55 47L63 40L57 65',b.deep,1.7);
    b.p('M35 64L65 64L62 80L56 85L43 84L38 79Z','#9fa9a4');
    b.p('M43 83L57 83Q56 91 50 91Q45 91 43 83Z',INK);
    b.l('M39 70L61 68 M40 76L60 73 M43 80L57 78','#586473',1.6);
    b.l('M28 34Q29 23 39 19',WHITE,2.55);
  },
  snowflake(b) {
    const ctx=b.ctx;
    for(let i=0;i<6;i++){
      ctx.save();ctx.translate(50,50);ctx.rotate(i*TAU/6);
      const branch='M0 -3L0 -38 M0 -22L-8 -29 M0 -22L8 -29 M0 -12L-9 -19 M0 -12L9 -19';
      b.l(branch,INK,4.2);b.l(branch,b.base,2.5);b.e(0,-38,1.6,2.1,b.pale,INK,1);ctx.restore();
    }
    b.p('M50 42L57 46L57 54L50 58L43 54L43 46Z',b.light,INK,1.3);b.e(50,50,2.35,2.35,b.pale);
  },
  rope(b) {
    const d='M14 75C23 79 32 75 31 67C30 58 9 58 10 40C12 18 54 14 70 24C91 39 65 63 42 61C19 60 24 38 43 32C64 25 79 35 68 46C59 56 37 55 38 45C40 38 55 34 60 39Q63 45 57 48C53 54 61 59 69 62Q82 67 89 80';
    b.l(d,INK,7.4);b.l(d,b.base,4.85);
    b.l('M16 74L18 77 M25 73L27 76 M26 62L29 64 M13 49L17 49 M13 35L17 36 M23 26L25 29 M39 22L40 25 M55 21L55 25 M71 27L68 30 M75 38L71 39 M62 52L62 56 M44 56L42 59 M31 49L34 48 M38 37L40 40 M54 33L55 36 M67 39L70 41 M49 48L50 51 M68 59L69 63 M81 69L78 71',b.deep,1.1);
    b.l('M86 79L90 84 M89 78L93 82',b.shade,1.65);
  }
};

function drawBuiltProp(ctx, kind, color, state) {
  if(!Object.hasOwn(forms,kind)) throw new Error('Unknown prop illustration: '+kind);
  const draw=forms[kind];
  draw(brush(ctx,color || bases[kind]),state);
}

module.exports={drawBuiltProp,propKinds:Object.keys(bases)};
