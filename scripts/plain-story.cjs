'use strict';

const { wordKey } = require('./story.cjs');
const { animalAliases,propAliases,definition }=require('./story-illustrations.cjs');

// The offline text mode casts and stages a finished narration. Each alias points
// to artwork that the renderer actually draws. Authored storyboards can add art.
const objects = {
  jar:'jar jars pot pots amphora', cup:'cup cups goblet mug', jug:'jug pitcher', bowl:'bowl basin dish',
  key:'key keys', lantern:'lantern lanterns lamp lamps flashlight', gear:'gear gears cog cogs', book:'book books notebook diary',
  letter:'letter letters envelope note postcard', leaf:'leaf leaves', seed:'seed seeds acorn', tree:'tree trees oak pine willow palm',
  star:'star stars', moon:'moon crescent moonlight', cloud:'cloud clouds', drop:'drop drops droplet droplets raindrop raindrops',
  umbrella:'umbrella parasol', kite:'kite kites', balloon:'balloon balloons', coin:'coin coins penny pennies', clock:'clock clocks watch',
  bell:'bell bells', mirror:'mirror mirrors reflection', prism:'prism prisms', crystal:'crystal crystals gem ruby emerald',
  box:'box boxes crate crates chest parcel', rocket:'rocket rockets spaceship spacecraft', planet:'planet planets saturn mars jupiter',
  boat:'boat boats sailboat sailboats ship ships canoe', bridge:'bridge bridges', flower:'flower flowers blossom blossoms rose tulip',
  magnet:'magnet magnets', wheel:'wheel wheels tire tyre', feather:'feather feathers plume', light:'light glow beam beams spark firefly fireflies',
  snowflake:'snowflake snowflakes', rope:'rope string twine cord',
};
const locations = {
  harbor:'harbor harbour dock docks pier port quay lighthouse marina wharf', workshop:'workshop garage clockmaker bench smith clockwork',
  forest:'forest woodland woods orchard grove clearing oak pine', night:'night nighttime midnight moonlit starlit dusk rooftop bedtime',
  space:'space orbit galaxy cosmic asteroid astronaut spaceship spacecraft mars saturn', village:'village town street square market cobbles bakery',
  desert:'desert dune dunes oasis cactus sandstorm', snow:'snow snowy winter snowdrift glacier blizzard snowflakes',
  lab:'lab laboratory microscope experiment scientist', ocean:'ocean sea seas underwater coral shore beach tide lake pond',
  kitchen:'kitchen stove saucepan chef dough soup oven', diagram:'cutaway crosssection diagram',
};
const roles = {
  robot:'robot android automaton droid', duck:'duck duckling mallard', scholar:'scientist scholar astronomer librarian professor teacher inventor',
  maker:'maker potter baker cook chef carpenter artisan tailor mechanic clockmaker gardener painter keeper beekeeper musician',
  explorer:'explorer traveler traveller sailor captain pilot messenger astronaut hiker ranger diver knight',
  kid:'kid child girl boy sister brother student daughter son friend princess prince',
};
const actions = [
  ['surprise','shake','thump','suddenly shook snapped broke bursts burst crashed cracks cracked startles startled surprised vanished vanished'],
  ['cheer','bounce','chime','cheered cheers smiled smiles laughed laughs found wins won blooms bloomed'],
  ['reach','rise','whoosh','lift lifts lifted raise raises raised launches launched releases released threw throws tosses tossed flies flew rises rose'],
  ['reach','fall','thump','fall falls fell drop drops dropped sinks sank tumbles tumbled'],
  ['point','pulse','chime','glows glowed glimmers glimmered shines shone flashed flashes blink blinks blinked lights sparkles sparkled'],
  ['reach','spin','click','turn turns turned spin spins spun roll rolls rolled rotate rotates rotated twist twists twisted'],
  ['wave','swing','whistle','wave waves waved swing swings swung whistle whistles whistled signals signaled'],
  ['reach','slide','tap','open opens opened shut shuts close closes closed slide slides slid pulls pulled pushes pushed catches caught carries carried'],
  ['think','bob','rustle','wonders wondered thinks thought listens listened searches searched peers peered spots spotted sees saw'],
];
const colors = {red:'#d96656', coral:'#df7c68', orange:'#e9a252', yellow:'#eac45b', golden:'#eac45b', green:'#549a76', teal:'#438e91', blue:'#5b91bb', violet:'#8873a2', purple:'#8873a2', pink:'#d997a7', silver:'#a3b5c0', black:'#50485a', white:'#e9e3ce'};
const aliasMap = dict => new Map(Object.entries(dict).flatMap(([type,aliases])=>aliases.split(' ').map(a=>[a,type])));
const objectWords=aliasMap(objects), roleWords=aliasMap(roles), setWords=aliasMap(locations);
for(const [word,kind] of aliasMap(animalAliases))roleWords.set(word,`drawn-${kind}`);
for(const [word,kind] of aliasMap(propAliases))objectWords.set(word,`drawn-${kind}`);
const actionWords=new Map(actions.flatMap(([pose,motion,sound,words])=>words.split(' ').map(w=>[w,{pose,motion,sound}])));
const ignoredNames=new Set(('A An The This That These Those One Two Three He She They It His Her Their Its We As In At From On Under When Where Then But And So With Without After Before Just Suddenly Look Stop Across Beyond Inside Outside Next First Finally Meanwhile Later All No Only Every Once Something Nobody Someone Today Yesterday Tomorrow Now Each By Down Up Over Through What Why How Off Listen Imagine Meet Along High Deep Can Could Was Were Will Would Not I My Our You Your For Both Half Soon Last Long Far Again Even Here There Until During Together Back Near Another Tiny Little Red Blue Green Gold Silver Old Young Aboard Rain Wind Water Air Snow Sun Trouble Midnight Morning Evening Gravity Light Silence').toLowerCase().split(' '));
const palette=[['#d5a146','#397d81'],['#558c9e','#d99571'],['#b46c70','#efc774'],['#7a8b68','#d99863']];
const tokens=s=>s.split(/\s+/u).map(text=>({text,key:wordKey(text)})).filter(t=>t.key);
const stripped=w=>w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}'’-]+$/gu,'');
function mentions(ts, dict) {
  const seen=new Set(), out=[];
  ts.forEach((t,i)=>{const kind=dict.get(t.key);if(kind&&!seen.has(kind)){out.push({kind,cue:t.text,index:i});seen.add(kind);}});
  return out;
}
function namesIn(ts) {
  return ts.map((t,i)=>({name:stripped(t.text),key:t.key,i})).filter(({name,key,i})=>{
    if(!/^\p{Lu}[\p{Ll}’'-]{1,24}$/u.test(name)||ignoredNames.has(key)||roleWords.has(key)||objectWords.has(key)||setWords.has(key))return false;
    if(i===0 && (actionWords.has(key)||key.endsWith('ly')))return false;
    return true;
  });
}
function splitNarration(text) {
  const segmenter = new Intl.Segmenter('en',{granularity:'sentence'});
  const shots=[];
  for(const line of text.split(/\r?\n/u).map(x=>x.trim()).filter(Boolean)) {
    for(const result of segmenter.segment(line)) {
      const sentence=result.segment.trim().replace(/\s+/gu,' ');
      if(!sentence)continue;
      if(sentence.split(' ').length<=32){shots.push(sentence);continue;}
      const clauses=sentence.match(/[^,;:—]+(?:[,;:—]+|$)|[,;:—]+/gu) || [sentence];
      let carry='';
      for(const clause of clauses){carry+=clause;if(carry.trim().split(/\s+/u).length>=12){shots.push(carry.trim());carry='';}}
      if(carry.trim())shots.push(carry.trim());
    }
  }
  return shots;
}
function titleCase(s){return s.charAt(0).toUpperCase()+s.slice(1);}
function makeTextStory(raw, overrideTitle) {
  const lines=raw.replace(/^\uFEFF/u,'').trim().split(/\r?\n/u);
  const header=/^(?:#\s+|title:\s*)(.+)$/iu.exec(lines[0]||'');
  if(header)lines.shift();
  const script=splitNarration(lines.join('\n'));
  if(!script.length)throw new Error('Enter some narration below the title.');
  const beats=script.map(say=>({say, ts:tokens(say)}));
  const cast=[],named=new Map(),rolesUsed=new Map();
  function member(style,name){
    const [color,accent]=palette[cast.length%palette.length];
    const out={id:`actor-${cast.length+1}`,style,color,accent,name};cast.push(out);return out;
  }
  for(const {ts} of beats){
    const ns=namesIn(ts),rs=mentions(ts,roleWords);
    for(const n of ns){
      if(named.has(n.key))continue;
      const nearest=rs.slice().sort((a,b)=>Math.abs(a.index-n.i)-Math.abs(b.index-n.i))[0];
      const style=nearest && Math.abs(nearest.index-n.i)<=5 ? nearest.kind : 'kid';
      const rec=member(style,n.name);named.set(n.key,rec);
      if(nearest && style===nearest.kind && !rolesUsed.has(style))rolesUsed.set(style,rec);
    }
    for(const r of rs)if(!rolesUsed.has(r.kind))rolesUsed.set(r.kind,member(r.kind,titleCase(stripped(r.cue))));
  }
  let setting='village',previousCast=[],previousProps=[];
  const shots=beats.map(({say,ts},i)=>{
    const scenes=mentions(ts,setWords);
    if(scenes.length)setting=scenes[scenes.length-1].kind;
    const mentioned=[...namesIn(ts).map(n=>named.get(n.key)),...mentions(ts,roleWords).map(r=>rolesUsed.get(r.kind))].filter(Boolean);
    let people=[...new Map(mentioned.map(m=>[m.id,m])).values()].slice(0,3);
    if(!people.length && previousCast.length)people=previousCast;
    if(!people.length && cast.length && i===0)people=[cast[0]];
    if(people.length)previousCast=people;
    const verb=ts.find(t=>actionWords.has(t.key));
    const action=verb? actionWords.get(verb.key) : {pose:i%3===1?'think':'idle',motion:'still',sound:null};
    const found=mentions(ts,objectWords);
    const nouns=found.length?found.slice(0,3):previousProps.slice(0,1).map(p=>({...p,cue:undefined,index:-1}));
    if(found.length)previousProps=found;
    const actors=people.map((person,j)=>({id:person.id,x:people.length===1?(nouns.length?.28:.50):[.24,.76,.50][j],y:j===2?.46:.54,size:j===2?.50:.69,pose:j===0?action.pose:'idle',...(j===0&&verb?{cue:verb.text}:{}),facing:j===1?'left':'right'}));
    const props=nouns.map((o,j)=>{
      const sky=['star','moon','cloud','kite','balloon','planet','light','snowflake'].includes(o.kind);
      const x=people.length>1?[.50,.67,.33][j]:people.length?[.65,.75,.50][j]:[.5,.72,.28][j];
      const y=sky?[.38,.29,.47][j]:[.58,.45,.66][j];
      const motion=j===0&&verb ? action.motion : sky?'float':'still';
      const obj={kind:o.kind,x,y,size:j===0?.36:.21,motion};
      if(verb && j===0)obj.cue=verb.text;
      if(o.index>=0 && colors[ts[o.index-1]?.key])obj.color=colors[ts[o.index-1].key];
      if(j===0 && ['slide','rise','fall','roll'].includes(motion)){
        if(motion==='rise'||motion==='fall')obj.toY=motion==='rise'?Math.max(.22,y-.16):Math.min(.72,y+.13);
        else obj.toX=x>.6?x-.15:x+.17;
      }
      return obj;
    });
    const shot={say,set:setting,camera:i===0?'wide':['push','right','pull','left'][i%4],actors,props,sounds:[]};
    const fx=ts.find(t=>/^(?:rain|rains|rainstorm|raining|splash|splashing|splashed|snowflakes|snowing|sparkles|glitter|glows|shines|dust|wind|gust)$/u.test(t.key));
    if(fx){shot.effect=fx.key.startsWith('rain')?'rain':fx.key.startsWith('snow')?'snow':fx.key.startsWith('splash')?'splash':/wind|gust/u.test(fx.key)?'streak':fx.key==='dust'?'dust':'sparkle';shot.cue=fx.text;}
    if(verb&&action.sound)shot.sounds.push({type:action.sound,cue:verb.text});
    const foley=ts.find(t=>/^(quack|quacks|quacked|splash|splashed|splashes|rings|rang|tinkled|knocked|clicks|clicked)$/u.test(t.key));
    if(foley){const type=foley.key.startsWith('quack')?'quack':foley.key.startsWith('splash')?'splash':foley.key.startsWith('click')?'click':foley.key==='knocked'?'tap':'chime';if(!shot.sounds.some(s=>s.cue===foley.text))shot.sounds.push({type,cue:foley.text});}
    return shot;
  });
  const firstProp=shots.flatMap(s=>s.props)[0]?.kind.replace(/^drawn-/u,'');
  const fallbackTitle = named.size && firstProp ? `${named.values().next().value.name} and the ${titleCase(firstProp)}` : firstProp ? `The ${titleCase(firstProp)}` : script[0].split(' ').slice(0,7).join(' ').replace(/[,.!?;:]+$/u,'');
  const ids=new Set([...cast.map(c=>c.style),...shots.flatMap(s=>s.props.map(p=>p.kind))]);
  const art=[...ids].filter(k=>k.startsWith('drawn-')).map(k=>definition(k.slice(6)));
  if(!cast.length && shots.every(s=>!s.props.length)){
    cast.push({id:'storyteller',name:'Storyteller',style:'explorer',color:'#368888',accent:'#dba967'});
    shots.forEach((s,i)=>s.actors.push({id:'storyteller',x:.5,y:.55,size:.78,pose:['think','point','wave'][i%3]}));
  }
  return {version:1,title:overrideTitle||header?.[1]?.trim()||fallbackTitle,cast,art,shots};
}

module.exports={makeTextStory};
