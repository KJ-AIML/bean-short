'use strict';

// Small recurring subjects for the offline narration launcher. The same public
// path format also lets a storyboard supply an entirely original illustration.
const ink='#372b3c',white='#fff4db';
const shape=(d,fill,stroke=ink,width=2.8)=>({d,fill,stroke,width});
const line=(d,color=ink,width=2.8)=>shape(d,'none',color,width);
const eyes=shape('M37 46a2.2 3.1 0 1 0 .1 0Z M61 46a2.2 3.1 0 1 0 .1 0Z',ink,'none');
const feet=line('M35 78l-3 11-6 1 M61 78l4 11 6 1');
const images={
  fox:[shape('M50 76Q79 78 83 52Q98 60 90 77Q80 94 54 86Z','#d7784f'),shape('M83 52Q96 58 93 70L86 66 83 69 78 65Z',white),shape('M32 66Q24 84 45 87Q66 89 69 70L59 58Z','#d8784f'),feet,shape('M19 17l22 14q10-3 20 0l20-15-4 30q1 22-26 31Q26 71 22 51Z','#e48c53'),shape('M23 48q10-2 26 13 12-14 27-15-5 21-26 29Q32 69 23 48Z',white,'none'),eyes,shape('M45 60q6-3 12 0l-6 6Z',ink,ink,1),line('M25 25l7 13 M73 26l-5 11','#884c4b',2.6)],
  rabbit:[feet,shape('M30 56Q24 88 49 87Q75 88 69 59Z','#c4b8a6'),shape('M35 35Q18 0 27 5Q37 4 46 34 M50 34Q53 0 63 6Q69 11 61 36','#d8c8b3'),line('M29 13l9 18 M60 13l-4 18','#cd9291',3.7),shape('M24 48Q25 32 48 31Q72 31 75 47Q83 67 54 74Q24 74 24 48Z','#ead9c0'),eyes,shape('M43 59q5-4 10 0l-5 5Z','#c8847f'),line('M31 57l-12-2m12 7-13 3m45-6 13-3m-13 8 13 2',ink,1.7)],
  cat:[line('M65 81Q89 91 88 64Q87 53 92 55','#6c5963',7),feet,shape('M36 58q-15 29 12 30 27 0 18-30Z','#9ca1aa'),shape('M20 22l22 11q10-3 19 0l19-12-3 30q2 20-27 22Q22 72 22 51Z','#c4c4c8'),eyes,line('M44 59l6 4 6-5m-6 5q3 7 8 2m-8-2q-3 7-8 2 M31 57l-14-3m14 8-15 2m47-7 14-3m-14 8 14 2',ink,2)],
  owl:[feet,shape('M26 29l-6-13 20 10q12-3 22 0l18-10-4 16q10 24-3 42-8 14-24 14-25-1-29-25-3-17 6-34Z','#ae8060'),shape('M27 48q2-18 22-9 17-12 25 5 5 17-10 23-11 6-17-1-13 6-20-4-5-5 0-14Z','#f4dca7'),eyes,shape('M45 58l10 0-5 8Z','#e1a15b'),line('M35 72l5 4 4-3m6 3 4 3 5-4','#846555',2)],
  bird:[feet,shape('M17 57q8 2 15-6-4-19 12-25 20-8 29 9 6 10 0 18-1 22-24 27Q27 84 17 57Z','#6facb3'),shape('M70 40l17 5-16 6Z','#e6a45d'),shape('M47 44a2.4 3 0 1 0 .1 0Z',ink,'none'),shape('M28 57q16 8 34-6-4 17-20 18-9 0-14-12Z','#46898e'),line('M32 77l-10 8 14-3',ink,2)],
  fish:[shape('M25 46l-17-13 2 33 18-12q23 24 49 6 16-10 10-15-25-29-62 1Z','#72b6b9'),shape('M43 39q5-17 17-16l8 15Z','#54939e'),shape('M51 51l-5 12 14-7Z','#318494'),shape('M71 42a3 3.5 0 1 0 .1 0Z',ink,'none'),line('M80 55q4 3 8-1 M36 45q-6 7-1 14','#467d88',2.5)],
  bee:[shape('M42 40Q23 18 36 15Q50 15 52 40 M52 39Q61 14 74 23Q78 33 58 44','#d3ebdc'),shape('M20 53Q24 34 49 35Q75 35 82 54Q76 75 48 73Q27 74 20 53Z','#edbc57'),line('M37 39q-7 14-2 27 M51 38q-6 15-2 32','#584452',5),shape('M68 46a2.5 3.2 0 1 0 .1 0Z',ink,'none'),line('M64 59q5 4 10-1 M69 38l3-10m4 12 6-7',ink,2.7)],
  mouse:[feet,line('M57 79q27 14 34-1','#c28c88',3.6),shape('M30 66q-9 21 15 23 25 0 23-20Z','#a79997'),shape('M26 45q-14-9-7-20 8-10 19 1 M58 30q4-18 17-12 12 8 0 23','#c6afaa'),shape('M25 54q0-23 25-24 24 2 24 24l7 8-11 7q-31 10-45-6Z','#cac0b8'),eyes,shape('M74 61q6-4 10 0l-5 5Z','#c48180'),line('M67 65l18 6m-18-10 17-1',ink,1.7)],
  violin:[shape('M30 65q-8-15 4-22 6-3 12 2l6-5 9 8-5 8q6 15-2 21-4 4-10 3-14 18-27 6-11-11 13-21Z','#d18b53'),shape('M46 52l20-31 7 5-22 32Z','#71534b'),shape('M64 23l4-13 10 4-4 16Z','#ac734b'),line('M32 73l35-50m-32 52 35-50','#f5ce8a',1.3),line('M32 61q-7 8-4 12m17-8q5-7 3-12',ink,1.8),line('M52 88L87 17','#5d4850',3),line('M55 86L89 19','#f0cc9a',1.25)],
  drum:[shape('M14 38q35-17 70 0v29q-34 19-70 0Z','#cb775a'),shape('M14 38q35-18 70 0-34 17-70 0Z','#f6deb3'),line('M17 45l11 24 9-20 12 24 11-25 11 21 9-25','#f1c77e',2.7),line('M24 29L62 10m-4 19L31 11','#704e45',4)],
  candle:[shape('M32 46q16-8 32 0v40q-16 8-32 0Z','#edbc80'),shape('M34 48q4 5 8 0l1 12q2 5 5 0l1-13q11 6 15-1','#fcdb9c'),line('M49 46l1-13',ink,2.5),shape('M48 37Q31 29 52 7q-2 10 6 15 6 13-10 15Z','#e99052'),shape('M49 34q-7-4 2-13 5 9-2 13Z','#ffde79','none')],
  ball:[shape('M14 49a35 35 0 1 0 70 0a35 35 0 1 0-70 0Z','#cb795d'),line('M15 47q30 16 67-1 M35 19q17 32-3 61 M66 19q-13 29 5 55','#84564d',2.8),line('M28 38q4-8 10-10','#f3b184',3.5)],
  sun:[shape('M26 50a24 24 0 1 0 48 0a24 24 0 1 0-48 0Z','#ebbc55'),line('M50 9v11m0 62v10M10 50h12m57 0h12M21 22l8 8m43 43 7 7m-1-58-8 8M30 72l-8 8','#c58d46',4)],
};

const animalAliases={fox:'fox foxes kit',rabbit:'rabbit rabbits bunny bunnies hare',cat:'cat cats kitten kittens',owl:'owl owls owlet',bird:'bird birds sparrow sparrows robin raven crow swallow',fish:'fish fishes minnow trout salmon',bee:'bee bees bumblebee honeybee',mouse:'mouse mice fieldmouse'};
const propAliases={violin:'violin fiddle violins',drum:'drum drums',candle:'candle candles',ball:'ball football basketball volleyball marble',sun:'sun sunshine sunlight'};
function definition(kind){return {id:`drawn-${kind}`,paths:images[kind]};}
module.exports={animalAliases,propAliases,definition};
