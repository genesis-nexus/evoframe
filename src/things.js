// What a scene can hold, as text. A thing is a list of simple shapes in metres, next to a
// person 1.75 m tall: x runs to the right, y toward the viewer, z up. A few words a shape
// keep a thing at about 200 bytes, so the catalogue can grow for years without the player
// growing with it. A model that needs something new writes it the same way.
//   box x y z width depth height color        (x y is its middle, z its foot)
//   ball x y z rx ry rz color                 (z is its middle)
//   tube x y z radius-below radius-above height color
//   bar x1 y1 z1 x2 y2 z2 radius color
//   roof x y z width depth height color       (its ridge runs along x)
//   wheel x y z radius width color            (x y z is its hub, it rolls along x)
// A color is a name from `palette` or #rrggbb. "glow" or "metal" may follow it.
export const palette={wood:'#a87545',dark:'#4a3426',oak:'#c99a5b',stone:'#9a958a',slate:'#5d6670',iron:'#59626c',steel:'#aeb9c4',gold:'#e6b33c',red:'#c93a30',maroon:'#7a2430',orange:'#e8842c',yellow:'#f2c94c',green:'#4f9a4a',leaf:'#5fa045',teal:'#1f9c93',blue:'#3f78c0',navy:'#24344f',purple:'#7d5ba6',pink:'#ef7fb0',white:'#f4f1ea',cream:'#ecdcb8',linen:'#ddd2ba',gray:'#8d949c',black:'#22252b',skin:'#b98262',straw:'#d3aa58',brown:'#7a5230',fire:'#ff9a35',lamp:'#ffd27a',sky:'#79c4ee',ice:'#d8eef8',tile:'#a8452f',sack:'#c2a878'};
const kinds={box:7,ball:7,tube:7,bar:8,roof:7,wheel:6};
export const PARTS=28,REACH=7;
const colorOf=c=>Object.hasOwn(palette,c)?palette[c]:/^#[0-9a-f]{6}$/i.test(c||'')?c.toLowerCase():null;
// Reads one shape, or returns null for anything that isn't one. Numbers stay within a box of
// 14 by 14 by 7 metres, so nothing can hide the place.
export function shape(text){
  if(typeof text!=='string'||text.length>120)return null;
  const [kind,...rest]=text.trim().split(/\s+/),n=kinds[kind];if(!Object.hasOwn(kinds,kind)||rest.length<n||rest.length>n+1)return null;
  const v=rest.slice(0,n-1).map(Number),color=colorOf(rest[n-1]),finish=rest[n];
  if(!color||v.some(x=>!Number.isFinite(x)||Math.abs(x)>REACH*2)||finish!==undefined&&finish!=='glow'&&finish!=='metal')return null;
  const cap=(x,lo,hi)=>Math.min(hi,Math.max(lo,x)),at=[cap(v[0],-REACH,REACH),cap(v[1],-REACH,REACH),cap(v[2],0,REACH)];
  if(kind==='bar')return {kind,at,to:[cap(v[3],-REACH,REACH),cap(v[4],-REACH,REACH),cap(v[5],0,REACH)],size:[cap(v[6],.01,1)],color,finish};
  return {kind,at,size:v.slice(3).map(x=>cap(x,kind==='tube'?0:.01,REACH*(kind==='box'||kind==='roof'?2:1))),color,finish};
}
// A whole thing: its shapes and how far it reaches, or null when too little of it is sound.
export function shapes(list){
  if(typeof list==='string')list=list.split(';');
  if(!Array.isArray(list)||!list.length||list.length>PARTS)return null;
  const parts=list.map(shape).filter(Boolean);if(!parts.length||parts.length<list.length*.7)return null;
  let wide=0,deep=0,tall=0;
  for(const {kind,at:[x,y,z],to,size:[a,b,c]} of parts){
    const w=kind==='box'||kind==='roof'?a/2:kind==='bar'?0:kind==='tube'?Math.max(a,b):a,d=kind==='box'||kind==='roof'?b/2:kind==='ball'?b:kind==='wheel'?b/2:kind==='tube'?Math.max(a,b):0;
    wide=Math.max(wide,Math.abs(x)+w,to?Math.abs(to[0]):0);deep=Math.max(deep,Math.abs(y)+d,to?Math.abs(to[1]):0);tall=Math.max(tall,to?Math.max(z,to[2]):kind==='ball'||kind==='wheel'?z+(kind==='ball'?c:a):z+c);
  }
  return {parts,wide:Math.max(.2,wide),deep:Math.max(.2,deep),tall:Math.max(.1,tall)};
}
// name | other words for it | shapes. The first name is what a scene calls it.
const catalogue=`
well|wells fountain|tube 0 0 0 .85 .85 .8 stone;tube 0 0 .8 .68 .68 .03 navy;bar -.75 0 .7 -.75 0 2.2 .06 wood;bar .75 0 .7 .75 0 2.2 .06 wood;bar -.75 0 1.8 .75 0 1.8 .07 oak;roof 0 0 2.1 2.1 1.6 .6 tile;bar .1 0 1.8 .1 0 1.35 .02 linen;tube .1 0 1.05 .14 .18 .28 wood
lock|padlock chain chains locked|box 0 0 0 .62 .26 .52 gold metal;bar -.2 0 .5 -.2 0 .86 .05 steel metal;bar .2 0 .5 .2 0 .86 .05 steel metal;bar -.2 0 .86 .2 0 .86 .05 steel metal;tube 0 .14 .2 .07 .07 .16 black
chest|treasure treasury coffer gold coins taxes tax|box 0 0 0 1.1 .7 .5 wood;tube -.3 0 .5 .3 .22 .14 gold metal;tube .2 .05 .5 .3 .2 .18 gold metal;box 0 -.36 .5 1.1 .1 .55 dark;box -.4 0 0 .08 .74 .52 iron metal;box .4 0 0 .08 .74 .52 iron metal;box 0 .37 .28 .16 .06 .2 gold metal
barn|barns granary storehouse warehouse|box 0 0 0 4.6 3.4 2.4 tile;roof 0 0 2.4 5 3.9 1.5 slate;box 0 1.72 0 1.6 .1 1.9 white;box 0 1.75 .1 1.3 .1 1.7 maroon;bar -.6 1.82 .15 .6 1.82 1.7 .05 white;bar .6 1.82 .15 -.6 1.82 1.7 .05 white
house|houses home homes hut huts cottage cabin|box 0 0 0 3 2.6 2 cream;roof 0 0 2 3.4 3.1 1.3 tile;box -.5 1.32 0 .7 .08 1.45 wood;box .75 1.32 .8 .7 .08 .7 lamp glow;box .95 -.6 2.3 .4 .4 1.4 stone
gate|gates door doors entrance|box -1.5 0 0 .6 .6 2.6 stone;box 1.5 0 0 .6 .6 2.6 stone;box 0 0 2.3 3.6 .5 .4 stone;box -.62 0 0 1.1 .14 2.2 wood;box .62 0 0 1.1 .14 2.2 wood;box -.62 .09 .5 1.1 .05 .1 iron metal;box .62 .09 .5 1.1 .05 .1 iron metal;box -.62 .09 1.6 1.1 .05 .1 iron metal;box .62 .09 1.6 1.1 .05 .1 iron metal
wall|walls rampart barricade barricades barrier palisade|box -1.7 0 0 1.6 .7 1.5 stone;box 0 0 0 1.7 .75 1.6 slate;box 1.7 0 0 1.6 .7 1.5 stone;box -2.1 0 1.5 .6 .7 .4 stone;box -.9 0 1.5 .6 .7 .4 stone;box .4 0 1.6 .6 .7 .4 slate;box 1.6 0 1.5 .6 .7 .4 stone
fence|fences pen|bar -2 0 0 -2 0 1.1 .06 wood;bar -.7 0 0 -.7 0 1.1 .06 wood;bar .7 0 0 .7 0 1.1 .06 wood;bar 2 0 0 2 0 1.1 .06 wood;bar -2.2 .05 .45 2.2 .05 .45 .05 oak;bar -2.2 .05 .9 2.2 .05 .9 .05 oak
tower|towers watchtower|bar -.8 -.8 0 -.6 -.6 3.6 .09 wood;bar .8 -.8 0 .6 -.6 3.6 .09 wood;bar -.8 .8 0 -.6 .6 3.6 .09 wood;bar .8 .8 0 .6 .6 3.6 .09 wood;bar -.8 .8 .4 .65 .65 3 .05 oak;bar .8 .8 .4 -.65 .65 3 .05 oak;box 0 0 3.6 1.9 1.9 .14 oak;box 0 .9 3.7 1.9 .08 .6 wood;box -.9 0 3.7 .08 1.9 .6 wood;box .9 0 3.7 .08 1.9 .6 wood;roof 0 0 5 2.3 2.3 .9 tile;bar -.8 -.8 3.7 -.8 -.8 5 .06 wood;bar .8 -.8 3.7 .8 -.8 5 .06 wood;bar -.8 .8 3.7 -.8 .8 5 .06 wood;bar .8 .8 3.7 .8 .8 5 .06 wood
boat|boats rowboat ship ships canoe fleet|box 0 0 .1 2.6 1 .5 wood;tube 1.3 0 .1 .5 .5 .5 wood;tube -1.3 0 .1 .5 .5 .5 wood;box 0 0 .5 2.5 .8 .12 dark;box -.5 0 .55 .3 1 .1 oak;box .6 0 .55 .3 1 .1 oak;bar .1 0 .5 .1 0 3.4 .06 oak;box .75 0 1.2 1.2 .05 1.9 linen
net|nets|bar -1.2 0 0 -1.2 0 1.8 .05 wood;bar 1.2 0 0 1.2 0 1.8 .05 wood;bar -1.2 0 1.75 1.2 0 1.75 .04 oak;bar -.9 0 1.7 -.7 .1 .4 .015 linen;bar -.5 0 1.7 -.4 .1 .3 .015 linen;bar -.1 0 1.7 -.1 .1 .25 .015 linen;bar .3 0 1.7 .3 .1 .3 .015 linen;bar .7 0 1.7 .7 .1 .4 .015 linen;bar -1.1 .02 1.3 1.1 .02 1.3 .015 linen;bar -1 .05 .9 1 .05 .9 .015 linen;bar -.8 .08 .5 .8 .08 .5 .015 linen
fish|fishes catch|box 0 0 .4 1.5 .8 .08 oak;bar -.6 0 0 -.6 0 .4 .06 wood;bar .6 0 0 .6 0 .4 .06 wood;ball -.4 .1 .54 .28 .09 .08 sky metal;ball .2 -.12 .54 .28 .09 .08 steel metal;ball .4 .2 .54 .24 .08 .07 sky metal;ball -.2 -.25 .54 .24 .08 .07 steel metal
cart|carts wagon wagons|box 0 0 .55 2 1.1 .12 oak;box 0 .52 .67 2 .06 .4 wood;box 0 -.52 .67 2 .06 .4 wood;box -.98 0 .67 .06 1.1 .4 wood;wheel -.55 .66 .48 .48 .1 dark;wheel -.55 -.66 .48 .48 .1 dark;wheel .55 .66 .48 .48 .1 dark;wheel .55 -.66 .48 .48 .1 dark;bar .95 0 .6 2 0 .45 .05 wood;ball -.4 0 .85 .5 .4 .3 sack;ball .4 .05 .85 .45 .4 .28 straw
barrel|barrels cask keg beer wine oil|tube 0 0 0 .32 .4 .45 wood;tube 0 0 .45 .4 .32 .45 wood;tube 0 0 .16 .38 .39 .07 iron metal;tube 0 0 .68 .39 .37 .07 iron metal;tube 0 0 .88 .3 .3 .02 dark
crate|crates box boxes parcel parcels supplies cargo goods aid|box -.35 0 0 .9 .8 .8 wood;box .55 .1 0 .7 .7 .6 oak;box -.2 0 .8 .7 .6 .55 oak;box -.35 .41 .35 .9 .03 .1 dark;box .55 .46 .25 .7 .03 .1 dark
sack|sacks bag bags grain seed seeds flour wheat|ball -.35 0 .32 .34 .3 .34 sack;ball .3 .12 .3 .34 .3 .32 linen;ball -.02 -.15 .72 .32 .28 .28 sack;tube -.35 0 .6 .1 .16 .14 brown;tube .3 .12 .56 .1 .16 .14 brown
bread|loaf loaves cake pie|box 0 0 .7 1.3 .7 .08 oak;bar -.5 -.2 0 -.5 -.2 .7 .05 wood;bar .5 -.2 0 .5 -.2 .7 .05 wood;bar -.5 .2 0 -.5 .2 .7 .05 wood;bar .5 .2 0 .5 .2 .7 .05 wood;ball -.35 0 .85 .22 .14 .11 orange;ball .05 .08 .86 .24 .15 .12 straw;ball .42 -.02 .85 .2 .14 .11 orange
table|tables feast banquet dinner|box 0 0 .72 3 1 .08 oak;box -1.2 0 0 .12 .8 .72 wood;box 1.2 0 0 .12 .8 .72 wood;box 0 0 .8 2.7 .45 .02 white;tube -.8 0 .82 .2 .24 .16 red;ball .1 0 .92 .3 .18 .12 orange;tube .8 .05 .82 .05 .07 .3 green;tube -.2 .28 .82 .12 .15 .05 cream;tube .5 -.28 .82 .12 .15 .05 cream;ball 1.1 .1 .92 .12 .12 .1 red
pot|pots cauldron soup kettle kitchen|tube 0 0 .35 .35 .5 .4 black metal;tube 0 0 .74 .46 .46 .02 orange;bar -.55 -.4 0 0 0 1.7 .04 wood;bar .55 -.4 0 0 0 1.7 .04 wood;bar 0 .6 0 0 0 1.7 .04 wood;bar 0 0 1.6 0 0 .8 .02 iron;ball .1 0 .12 .3 .3 .14 fire glow
campfire|bonfire fireplace|bar -.5 -.1 .08 .5 .15 .12 .08 dark;bar -.4 .3 .08 .4 -.3 .12 .08 dark;tube 0 0 .1 .32 .05 .9 fire glow;tube .12 .05 .1 .2 .02 .6 yellow glow;ball -.6 0 .1 .16 .14 .12 stone;ball .6 .1 .1 .16 .14 .12 stone;ball 0 .6 .1 .16 .14 .12 stone;ball .35 -.5 .1 .16 .14 .12 stone;ball -.4 -.45 .1 .16 .14 .12 stone
torch|torches lantern lanterns lamp lamps light lights candle candles|bar 0 0 0 0 0 1.9 .05 wood;tube 0 0 1.85 .1 .14 .15 iron metal;tube 0 0 2 .12 .01 .4 fire glow
flag|flags banner banners|bar 0 0 0 0 0 3.6 .05 oak;box .68 0 2.5 1.3 .04 .9 red;box .68 .03 2.85 1.3 .02 .2 gold;ball 0 0 3.65 .09 .09 .09 gold metal
bunting|decorations garland ribbons|bar -2.6 0 0 -2.6 0 2.8 .05 wood;bar 2.6 0 0 2.6 0 2.8 .05 wood;bar -2.6 0 2.7 -1.3 0 2.35 .015 linen;bar -1.3 0 2.35 0 0 2.25 .015 linen;bar 0 0 2.25 1.3 0 2.35 .015 linen;bar 1.3 0 2.35 2.6 0 2.7 .015 linen;box -2 0 2.2 .3 .02 .32 red;box -1.3 0 2.02 .3 .02 .32 yellow;box -.6 0 1.97 .3 .02 .32 teal;box .1 0 1.93 .3 .02 .32 orange;box .8 0 1.98 .3 .02 .32 blue;box 1.5 0 2.08 .3 .02 .32 pink;box 2.1 0 2.24 .3 .02 .32 green
sign|signs notice poster posters board proclamation|bar -.5 0 0 -.5 0 1.9 .05 wood;bar .5 0 0 .5 0 1.9 .05 wood;box 0 .06 .9 1.4 .05 .9 oak;box 0 .1 1 1.1 .02 .7 cream;box 0 .12 1.5 .8 .02 .08 black;box -.1 .12 1.35 .6 .02 .05 slate;box 0 .12 1.22 .8 .02 .05 slate;box -.15 .12 1.09 .5 .02 .05 slate
letter|letters scroll treaty paper papers document contract map|box 0 0 .7 1.1 .7 .07 wood;bar -.45 0 0 -.45 0 .7 .06 dark;bar .45 0 0 .45 0 .7 .06 dark;box -.1 .02 .77 .55 .42 .02 cream;box -.1 .1 .795 .4 .03 .01 slate;box -.1 -.02 .795 .4 .03 .01 slate;tube .1 .16 .79 .05 .05 .02 red;bar .38 0 .78 .5 -.1 1.15 .015 white;tube .38 .02 .77 .06 .05 .09 navy
book|books library lesson|box 0 -.1 0 1.7 .4 2 wood;box 0 .08 .15 1.5 .1 .4 maroon;box -.35 .09 .7 .7 .1 .4 blue;box .4 .09 .7 .6 .1 .42 green;box 0 .09 1.25 1.4 .1 .42 orange;box .1 .1 .15 .1 .1 .42 gold;box -.4 .1 1.25 .1 .1 .44 cream
blackboard|chalkboard classroom school schools|bar -.8 0 0 -.8 0 1.9 .05 wood;bar .8 0 0 .8 0 1.9 .05 wood;box 0 .05 .75 1.9 .06 1.1 #24443a;box -.35 .09 1.5 .7 .02 .05 white;box -.2 .09 1.3 1 .02 .05 white;box .1 .09 1.1 .8 .02 .05 white;tube .5 .09 1.4 .02 .02 .2 yellow
bell|bells alarm|bar -.8 0 0 -.8 0 2.3 .08 wood;bar .8 0 0 .8 0 2.3 .08 wood;bar -.9 0 2.25 .9 0 2.25 .08 wood;tube 0 0 1.3 .46 .2 .7 gold metal;ball 0 0 1.28 .1 .1 .1 dark
clock|clocks|box 0 0 0 .8 .5 2.6 dark;roof 0 0 2.6 1 .7 .4 wood;tube 0 .2 1.9 .02 .02 .01 white;ball 0 .22 2.05 .32 .08 .32 white;bar 0 .31 2.05 0 .31 2.28 .02 black;bar 0 .31 2.05 .16 .31 2.05 .02 black
throne||box 0 0 0 1.8 1.6 .25 stone;box 0 0 .25 .95 .8 .5 maroon;box 0 -.4 .25 1 .16 1.8 gold metal;box 0 -.3 .8 .75 .05 1 red;box -.5 0 .75 .12 .8 .3 gold metal;box .5 0 .75 .12 .8 .3 gold metal;ball -.42 -.4 2.1 .1 .1 .1 gold metal;ball .42 -.4 2.1 .1 .1 .1 gold metal;ball 0 -.4 2.18 .13 .1 .13 red
statue|statues monument|box 0 0 0 1.2 1.2 .8 stone;box 0 0 .8 .9 .9 .2 slate;tube 0 0 1 .3 .24 .9 steel;tube 0 0 1.9 .32 .2 .6 steel;ball 0 0 2.72 .2 .2 .24 steel;bar .25 0 2.35 .7 .1 2.9 .08 steel;bar -.28 0 2.35 -.4 .1 1.7 .08 steel
stage|podium platform|box 0 0 0 3.4 2 .4 wood;box 0 1.02 0 3.4 .04 .4 red;box 0 .5 .4 .6 .4 1.05 oak;box 0 .5 1.45 .75 .55 .06 dark;bar -1.6 -.9 .4 -1.6 -.9 2.8 .06 wood;bar 1.6 -.9 .4 1.6 -.9 2.8 .06 wood;box 0 -.92 1.6 3.2 .04 1.2 blue
ballot|ballots votes election|box 0 0 0 .9 .7 .7 wood;box 0 0 .7 .6 .5 .6 white;box 0 .02 1.3 .3 .05 .02 black;box .02 0 1.28 .2 .02 .26 cream;box 0 .26 .85 .3 .02 .25 blue;bar -.12 .28 .98 -.03 .28 .9 .02 white;bar -.03 .28 .9 .14 .28 1.08 .02 white
scales|justice court trial|bar 0 0 0 0 0 1.9 .06 gold metal;tube 0 0 0 .4 .3 .12 gold metal;bar -.75 0 1.75 .75 0 1.9 .035 gold metal;bar -.75 0 1.75 -.75 0 1.1 .01 gold;bar .75 0 1.9 .75 0 1.25 .01 gold;tube -.75 0 1.02 .12 .3 .1 gold metal;tube .75 0 1.17 .12 .3 .1 gold metal
cage|cages prison jail cell|box 0 0 0 1.8 1.5 .12 dark;box 0 0 2 1.8 1.5 .12 dark;bar -.8 .7 .1 -.8 .7 2 .035 iron metal;bar -.48 .7 .1 -.48 .7 2 .035 iron metal;bar -.16 .7 .1 -.16 .7 2 .035 iron metal;bar .16 .7 .1 .16 .7 2 .035 iron metal;bar .48 .7 .1 .48 .7 2 .035 iron metal;bar .8 .7 .1 .8 .7 2 .035 iron metal;bar -.8 -.7 .1 -.8 -.7 2 .035 iron metal;bar 0 -.7 .1 0 -.7 2 .035 iron metal;bar .8 -.7 .1 .8 -.7 2 .035 iron metal;bar -.8 0 .1 -.8 0 2 .035 iron metal;bar .8 0 .1 .8 0 2 .035 iron metal
grave|graves tomb cemetery funeral memorial|box 0 0 0 .8 1.6 .12 brown;box 0 -.75 0 .75 .18 .9 stone;ball 0 -.75 .9 .37 .09 .22 stone;ball .15 .3 .16 .1 .1 .08 pink;ball -.05 .45 .16 .1 .1 .08 white;ball .1 .55 .16 .1 .1 .08 yellow
weapon|weapons spear spears sword swords armory axes|bar -1 0 .9 1 0 .9 .05 wood;bar -.9 0 0 -.9 0 1 .06 wood;bar .9 0 0 .9 0 1 .06 wood;bar -.6 .25 0 -.6 -.1 2.2 .03 oak;tube -.6 -.13 2.15 .07 .005 .35 steel metal;bar -.2 .25 0 -.2 -.1 2.2 .03 oak;tube -.2 -.13 2.15 .07 .005 .35 steel metal;bar .2 .25 .05 .2 -.05 1.5 .035 steel metal;box .2 .2 .32 .35 .06 .05 gold metal;ball .65 .08 .8 .34 .06 .4 red;ball .65 .14 .8 .1 .05 .12 gold metal
anvil|forge smith blacksmith|tube 0 0 0 .32 .28 .55 dark;box 0 0 .55 .5 .3 .12 iron metal;box .05 0 .67 .9 .3 .2 iron metal;bar -.2 0 .9 .4 0 .93 .035 fire glow;box .6 -.9 0 1.2 .8 .9 stone;box .6 -.6 .5 .7 .2 .3 fire glow;box .6 -.95 .9 .6 .5 1.3 slate
cannon|cannons gun guns artillery|bar -.6 0 .75 .9 0 1 .2 black metal;ball -.65 0 .74 .24 .22 .22 black metal;wheel -.1 .4 .5 .5 .1 wood;wheel -.1 -.4 .5 .5 .1 wood;bar -.2 0 .6 -1.4 0 .1 .1 wood;ball .5 .7 .14 .14 .14 .14 black;ball .8 .75 .14 .14 .14 .14 black;ball .65 .72 .38 .14 .14 .14 black
bomb|bombs nuke warhead explosive|ball 0 0 .85 1 .45 .45 slate metal;tube -1.05 0 .6 .1 .1 .5 slate;box -1.1 0 .45 .5 .06 .8 orange;box -1.1 0 .82 .5 .85 .06 orange;box -.4 0 0 .2 .9 .45 wood;box .45 0 0 .2 .9 .45 wood;tube .35 0 1.2 .09 .09 .12 red glow;box .1 .42 .75 .34 .06 .26 yellow
rocket|rockets missile missiles|tube 0 0 .5 .45 .45 2.6 white;tube 0 0 3.1 .45 .02 1 red;box .5 0 .3 .5 .06 .9 red;box -.5 0 .3 .5 .06 .9 red;box 0 .5 .3 .06 .5 .9 red;tube 0 0 .2 .32 .4 .3 slate metal;ball 0 .42 2.4 .16 .08 .16 sky;tube 0 0 0 1 1 .1 slate
machine|machines engine generator invention device|box 0 0 0 2.2 1.2 .2 iron metal;box -.3 0 .2 1.4 1 1.1 teal;tube .7 0 .2 .4 .4 1.3 orange;tube .7 0 1.5 .1 .1 .8 slate metal;wheel -.4 .55 .8 .38 .1 gold metal;wheel .1 .56 .45 .22 .1 steel metal;box -.7 .52 1 .3 .04 .2 lamp glow;ball -.3 .55 1.15 .06 .04 .06 red glow
computer|computers screen screens server|box 0 0 0 1.4 .7 .8 slate;box 0 -.05 .8 1.3 .1 .85 black;box 0 .01 .87 1.15 .02 .7 sky glow;box 0 .2 .8 .7 .25 .04 gray;box -.2 .03 1.3 .5 .01 .06 white glow;box -.1 .03 1.15 .7 .01 .06 green glow;ball .55 .36 .4 .05 .03 .05 green glow
telescope|telescopes astronomy|bar -.5 .3 0 0 0 1.2 .04 wood;bar .5 .3 0 0 0 1.2 .04 wood;bar 0 -.5 0 0 0 1.2 .04 wood;bar -.45 0 1.05 .3 0 1.5 .1 gold metal;bar .3 0 1.5 .8 0 1.8 .14 navy;ball .84 0 1.82 .13 .13 .13 sky
antenna|radio transmitter mast signal|bar -.6 -.4 0 0 0 4 .05 steel metal;bar .6 -.4 0 0 0 4 .05 steel metal;bar 0 .6 0 0 0 4 .05 steel metal;bar -.4 -.26 1.3 .4 -.26 1.3 .03 steel;bar -.2 -.13 2.6 .2 -.13 2.6 .03 steel;ball 0 0 4.1 .12 .12 .12 red glow;tube .1 .3 2.9 .05 .45 .2 white
tree|trees apple orchard|tube 0 0 0 .2 .13 1.7 brown;ball 0 0 2.4 1 .95 .85 leaf;ball .6 .2 2 .6 .6 .5 green;ball -.6 .1 2.1 .6 .6 .5 green;ball .3 .8 2.2 .09 .09 .09 red;ball -.4 .8 2.5 .09 .09 .09 red;ball .7 .6 1.9 .09 .09 .09 red
flower|flowers garden plants plant roses crops harvest vegetables|box 0 0 0 2 .9 .16 brown;ball -.75 .1 .4 .18 .18 .26 leaf;ball -.75 .1 .68 .13 .13 .1 red;ball -.35 -.1 .42 .18 .18 .28 leaf;ball -.35 -.1 .72 .13 .13 .1 yellow;ball .05 .12 .4 .18 .18 .26 leaf;ball .05 .12 .68 .13 .13 .1 pink;ball .42 -.1 .42 .18 .18 .28 leaf;ball .42 -.1 .72 .13 .13 .1 white;ball .78 .1 .4 .18 .18 .26 leaf;ball .78 .1 .68 .13 .13 .1 purple
hay|haystack straw bale bales|tube 0 0 0 .95 .8 .7 straw;ball 0 0 .7 .85 .85 .75 straw;bar .9 .5 0 .6 .2 1.7 .03 wood
stump|stumps log logs timber firewood|bar -.9 0 .2 .9 0 .2 .2 wood;bar -.9 .42 .2 .9 .42 .2 .2 brown;bar -.8 .2 .54 .8 .2 .54 .2 wood;tube 1.5 0 0 .34 .3 .45 brown;tube 1.5 0 .45 .29 .29 .02 oak;bar 1.5 0 .4 1.7 .1 1.2 .03 oak;box 1.72 .1 1.1 .28 .06 .16 steel metal
rock|rocks boulder boulders stones rubble ruins debris|ball 0 0 .42 .75 .6 .5 stone;ball .8 .3 .22 .38 .34 .28 slate;ball -.7 .35 .2 .34 .3 .24 stone;ball .3 .6 .12 .2 .18 .14 slate;ball -.3 -.5 .25 .4 .3 .3 slate
horse|horses donkey mule|ball 0 0 1.15 .75 .3 .36 brown;bar .55 0 1.3 .95 0 1.85 .17 brown;ball 1.1 0 1.9 .3 .13 .15 brown;bar .5 .16 0 .5 .16 1 .07 dark;bar .5 -.16 0 .5 -.16 1 .07 dark;bar -.5 .16 0 -.5 .16 1 .07 dark;bar -.5 -.16 0 -.5 -.16 1 .07 dark;bar -.72 0 1.3 -.95 0 .7 .07 black;bar .5 0 1.6 .9 0 2.05 .06 black;ball .95 .08 2.08 .04 .03 .1 brown;ball .95 -.08 2.08 .04 .03 .1 brown
cow|cows cattle ox bull|ball 0 0 .95 .8 .38 .42 white;ball .2 .26 1.05 .3 .14 .22 black;ball -.4 .25 .95 .24 .15 .2 black;ball .95 0 1.2 .27 .18 .2 white;ball 1.16 0 1.12 .12 .13 .11 pink;bar .5 .2 0 .5 .2 .7 .08 white;bar .5 -.2 0 .5 -.2 .7 .08 white;bar -.5 .2 0 -.5 .2 .7 .08 white;bar -.5 -.2 0 -.5 -.2 .7 .08 white;bar .88 .1 1.36 .9 .22 1.5 .03 cream;bar .88 -.1 1.36 .9 -.22 1.5 .03 cream
sheep|lamb lambs goat goats flock wool|ball 0 0 .6 .5 .32 .32 white;ball .2 .1 .72 .25 .22 .22 cream;ball .55 0 .75 .17 .11 .14 black;bar .25 .12 0 .25 .12 .4 .05 black;bar .25 -.12 0 .25 -.12 .4 .05 black;bar -.25 .12 0 -.25 .12 .4 .05 black;bar -.25 -.12 0 -.25 -.12 .4 .05 black
pig|pigs hog|ball 0 0 .5 .55 .3 .32 pink;ball .55 0 .56 .2 .18 .19 pink;tube .74 0 .5 .08 .08 .12 pink;bar .3 .14 0 .3 .14 .35 .06 pink;bar .3 -.14 0 .3 -.14 .35 .06 pink;bar -.3 .14 0 -.3 .14 .35 .06 pink;bar -.3 -.14 0 -.3 -.14 .35 .06 pink
dog|dogs wolf wolves fox|ball 0 0 .5 .38 .15 .17 brown;ball .42 0 .74 .15 .12 .13 brown;ball .58 0 .69 .1 .06 .06 dark;bar .25 .08 0 .25 .08 .45 .04 brown;bar .25 -.08 0 .25 -.08 .45 .04 brown;bar -.25 .08 0 -.25 .08 .45 .04 brown;bar -.25 -.08 0 -.25 -.08 .45 .04 brown;bar -.36 0 .58 -.62 0 .85 .035 brown;ball .4 .08 .87 .03 .02 .07 dark;ball .4 -.08 .87 .03 .02 .07 dark
chicken|chickens hen hens|ball 0 0 .25 .2 .14 .15 white;ball .18 0 .44 .08 .07 .09 white;tube .27 0 .42 .025 .025 .04 orange;ball .18 0 .54 .05 .02 .04 red;bar .03 .05 0 .03 .05 .14 .015 orange;bar .03 -.05 0 .03 -.05 .14 .015 orange;ball -.5 .35 .22 .18 .13 .14 brown;ball -.36 .35 .4 .07 .06 .08 brown;ball -.36 .35 .49 .04 .02 .04 red
rat|rats mouse mice|ball 0 0 .1 .22 .1 .1 gray;ball .2 0 .13 .09 .07 .07 gray;bar -.2 0 .08 -.5 .08 .04 .015 pink;ball -.6 .4 .1 .2 .1 .1 slate;ball -.42 .4 .13 .09 .07 .07 slate;ball .5 .5 .1 .2 .1 .1 gray;ball .68 .5 .13 .09 .07 .07 gray
snake|snakes serpent|ball -.8 0 .15 .22 .2 .15 green;ball -.5 .15 .16 .24 .2 .16 green;ball -.15 0 .17 .24 .2 .17 green;ball .2 -.12 .18 .24 .2 .18 green;bar .4 0 .2 .7 0 .8 .15 green;ball .8 0 .92 .24 .17 .15 green;ball .92 .12 1 .04 .04 .04 yellow glow;ball .92 -.12 1 .04 .04 .04 yellow glow;bar 1.02 0 .88 1.2 0 .84 .015 red
tent|tents camp shelter shelters|roof 0 0 0 3 2.4 1.9 linen;box 0 1.1 0 .8 .1 1 dark;bar -1.55 0 0 -1.55 0 2.1 .05 wood;bar 1.55 0 0 1.55 0 2.1 .05 wood
hospital|clinic medicine medicines bandages bed beds|box 0 0 .35 1.9 .9 .2 white;box 0 0 .55 1.1 .92 .1 teal;box .7 0 .55 .4 .7 .16 cream;bar -.85 .4 0 -.85 .4 .6 .04 steel metal;bar .85 .4 0 .85 .4 .9 .04 steel metal;bar -.85 -.4 0 -.85 -.4 .6 .04 steel metal;bar .85 -.4 0 .85 -.4 .9 .04 steel metal;box -1.5 0 0 .6 .5 1.2 white;box -1.5 .26 .75 .3 .02 .1 red;box -1.5 .26 .65 .1 .02 .3 red
market|stall stalls shop shops bazaar|box 0 0 0 2.4 1 .85 wood;bar -1.2 .5 0 -1.2 .5 2.2 .05 oak;bar 1.2 .5 0 1.2 .5 2.2 .05 oak;bar -1.2 -.5 0 -1.2 -.5 2.5 .05 oak;bar 1.2 -.5 0 1.2 -.5 2.5 .05 oak;box -.9 0 2.3 .6 1.4 .08 red;box -.3 0 2.3 .6 1.4 .08 white;box .3 0 2.3 .6 1.4 .08 red;box .9 0 2.3 .6 1.4 .08 white;ball -.8 .1 .95 .2 .2 .14 red;ball -.35 .1 .95 .2 .2 .14 orange;ball .1 .1 .95 .2 .2 .14 green;ball .6 .1 .97 .3 .25 .16 yellow
bridge|bridges|box 0 0 .5 4 1.4 .16 oak;box -1.9 0 0 .3 1.5 .5 stone;box 1.9 0 0 .3 1.5 .5 stone;bar -1.9 .65 .6 -1.9 .65 1.4 .06 wood;bar 0 .65 .6 0 .65 1.4 .06 wood;bar 1.9 .65 .6 1.9 .65 1.4 .06 wood;bar -2 .65 1.4 2 .65 1.4 .05 wood;bar -2 -.65 1.4 2 -.65 1.4 .05 wood
ladder|ladders scaffold scaffolding construction|bar -.3 .5 0 -.3 -.2 3 .05 oak;bar .3 .5 0 .3 -.2 3 .05 oak;bar -.3 .4 .45 .3 .4 .45 .035 wood;bar -.3 .28 .95 .3 .28 .95 .035 wood;bar -.3 .16 1.45 .3 .16 1.45 .035 wood;bar -.3 .05 1.95 .3 .05 1.95 .035 wood;bar -.3 -.08 2.45 .3 -.08 2.45 .035 wood
bucket|buckets pump|tube 0 0 0 .2 .28 .42 wood;tube 0 0 .36 .25 .25 .03 sky;tube .55 .2 0 .2 .28 .42 steel metal;tube .55 .2 .36 .25 .25 .03 sky
drum|drums music instruments band|tube 0 0 0 .4 .4 .65 red;tube 0 0 .65 .41 .41 .06 cream;tube .75 .15 0 .26 .3 .85 wood;tube .75 .15 .85 .31 .31 .05 cream;bar -.15 .1 .74 .3 .3 .95 .02 oak;box -.9 0 0 .6 .35 1 brown;box -.9 .19 .55 .5 .1 .1 white
balloon|balloons|bar 0 0 0 .1 0 1.7 .012 white;ball .1 0 2 .26 .26 .32 red;bar 0 0 0 -.3 .1 1.9 .012 white;ball -.32 .1 2.2 .26 .26 .32 yellow;bar 0 0 0 .45 .1 2 .012 white;ball .48 .1 2.35 .26 .26 .32 sky
kite|kites|bar 0 0 0 .9 0 3.6 .01 white;bar .5 0 4 1.3 0 3.3 .03 wood;bar .6 0 3.3 1.2 0 4 .03 wood;box .9 0 3.4 .7 .02 .55 red;bar .9 0 3.4 .7 0 2.7 .015 yellow
snowman||ball 0 0 .45 .5 .5 .48 white;ball 0 0 1.15 .36 .36 .35 white;ball 0 0 1.7 .25 .25 .25 white;bar 0 .22 1.7 0 .5 1.68 .03 orange;ball -.09 .23 1.78 .03 .03 .03 black;ball .09 .23 1.78 .03 .03 .03 black;tube 0 0 1.9 .32 .32 .04 black;tube 0 0 1.94 .2 .2 .3 black;bar -.3 0 1.25 -.85 .1 1.55 .025 brown;bar .3 0 1.25 .85 .1 1.55 .025 brown
car|cars truck trucks van bus buses|box 0 0 .35 3 1.5 .6 red;box -.2 0 .95 1.7 1.4 .55 sky;box -.2 0 1.48 1.7 1.4 .06 red;wheel -1 .72 .36 .36 .2 black;wheel 1 .72 .36 .36 .2 black;wheel -1 -.72 .36 .36 .2 black;wheel 1 -.72 .36 .36 .2 black;box 1.5 .5 .6 .05 .25 .15 lamp glow;box 1.5 -.5 .6 .05 .25 .15 lamp glow
tank|tanks|box 0 0 .4 3 1.7 .7 #5f6b45;box -.2 0 1.1 1.4 1.2 .5 #6c794f;bar .4 0 1.35 2.4 0 1.45 .09 slate metal;box 0 .85 .1 3.2 .4 .65 black;box 0 -.85 .1 3.2 .4 .65 black;tube -.3 0 1.6 .3 .3 .1 #5f6b45
solar|panel panels windmill turbine|bar 0 0 0 0 0 1 .06 steel metal;box -.8 .1 1 1.5 .9 .06 navy metal;box .8 .1 1 1.5 .9 .06 navy metal;box -.8 .1 1.06 1.4 .03 .01 sky;box .8 .1 1.06 1.4 .03 .01 sky;box 0 0 0 .6 .6 .12 slate
scarecrow|scarecrows|bar 0 0 0 0 0 1.9 .05 wood;bar -.75 0 1.4 .75 0 1.4 .045 wood;box 0 0 .85 .55 .3 .65 maroon;box -.5 0 1.28 .5 .2 .24 maroon;box .5 0 1.28 .5 .2 .24 maroon;ball 0 0 1.75 .2 .19 .23 straw;tube 0 0 1.88 .38 .38 .04 brown;tube 0 0 1.9 .22 .14 .26 brown;tube -.8 0 1.32 .04 .1 .16 straw;tube .8 0 1.32 .04 .1 .16 straw
mask|masks theater theatre|bar 0 0 0 0 0 1.4 .04 wood;ball 0 .05 1.8 .34 .12 .45 gold;ball -.13 .16 1.88 .07 .04 .05 black;ball .13 .16 1.88 .07 .04 .05 black;box 0 .16 1.58 .28 .03 .07 red
`;
const lines=catalogue.trim().split('\n').map(l=>l.split('|'));
export const things=new Map(lines.map(([name,,parts])=>[name,parts]));
const words=new Map();for(const [name,more] of lines)for(const w of [name,...more.split(' ').filter(Boolean)])if(!words.has(w))words.set(w,name);
// Everything here ships with every copy of the player, so the catalogue has a size to keep to.
export const LIMIT=40000;
export const bytes=catalogue.length;
const stems=w=>[w,w.replace(/ies$/,'y'),w.replace(/es$/,''),w.replace(/s$/,'')];
// The thing that a word stands for, or null.
export function thingOf(word){
  const w=String(word||'').toLowerCase().trim();
  for(const x of stems(w))if(words.has(x))return words.get(x);
  // "a broken fishing boat" is a boat: the last word that names a thing counts.
  const list=w.split(/[^a-z]+/).filter(Boolean);if(list.length<2)return null;
  for(const part of list.reverse())for(const x of stems(part))if(words.has(x))return words.get(x);
  return null;
}
export const isThing=name=>things.has(name);
const read=new Map();
export function recipe(name){if(!read.has(name))read.set(name,shapes(things.get(name)));return read.get(name);}
