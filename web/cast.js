import { material,linear } from './raster.js';
import { mix } from './district.js';

// Who appears in the scenes. Build, clothes, hair and habits are cosmetic. They
// make each figure recognizable and never feed back into the simulation.
// Build is height, shoulders, waist, limbs. Habits weight the idle actions in motion.js.
export const cast=[
  {skin:'#a8775c',hair:'#1d181d',cut:'crop',top:'hoodie',color:'#4d8ba6',legs:'#2b3446',shoes:'#aeb6ba',build:[1,1.02,1,1],extras:['headphones','glasses'],
    ease:.7,tempo:1.12,habits:{groove:5,sip:1,recline:2,think:1}},
  {skin:'#cf9f85',hair:'#2a1c1c',cut:'bob',top:'knit',color:'#b5613c',legs:'#33425e',shoes:'#6d4433',build:[.95,.88,.9,.88],female:true,
    ease:.45,tempo:1,habits:{chat:4,sip:3,think:2,cheer:1}},
  {skin:'#8a5d45',hair:'#1b161a',cut:'topknot',top:'blazer',color:'#d79c45',under:'#f1ead9',legs:'#2a2f3f',shoes:'#3c2a28',build:[.97,.88,.88,.88],female:true,
    ease:.3,tempo:1.08,habits:{phone:4,chat:2,sip:1,think:1}},
  {skin:'#d6a98f',hair:'#533527',cut:'side',top:'shirt',color:'#5a76b8',legs:'#33384a',shoes:'#4b3328',build:[1.03,1.05,1.06,1.03],beard:.9,
    ease:.6,tempo:.92,habits:{think:4,recline:2,sip:3}},
  {skin:'#6b4737',hair:'#17141a',cut:'curls',top:'shirt',color:'#cdd5de',legs:'#37435c',shoes:'#b9b7ae',build:[1.02,1.04,1,1],extras:['glasses'],
    ease:.4,tempo:1.05,habits:{chat:2,think:3,cheer:3,sip:1}},
  {skin:'#bd8767',hair:'#2f1f1d',cut:'bun',top:'tee',color:'#4c9e86',legs:'#2c4353',shoes:'#bdb9ae',build:[.94,.87,.9,.86],female:true,
    ease:.65,tempo:1.1,habits:{stretch:4,groove:1,chat:2,sip:2}},
  {skin:'#b48366',hair:'#201820',cut:'long',top:'hoodie',color:'#8a79bd',legs:'#262b3a',shoes:'#a7aebb',build:[.96,.88,.9,.88],female:true,extras:['headphones'],
    ease:.75,tempo:1.02,habits:{groove:5,recline:2,think:2}},
  {skin:'#96684f',hair:'#1c1a22',cut:'fade',top:'knit',color:'#aebfca',legs:'#2e3a4c',shoes:'#352a2e',build:[1.04,1.08,1.05,1.06],beard:.55,
    ease:.5,tempo:.95,habits:{phone:2,recline:3,cheer:2,sip:2}},
  {skin:'#dbb096',hair:'#8d4a2c',cut:'side',top:'blazer',color:'#2f5878',under:'#e9eef2',legs:'#28354a',shoes:'#5b3a2a',build:[1.05,1.03,.98,.98],beard:.35,extras:['glasses','lanyard'],
    ease:.35,tempo:1,habits:{phone:3,chat:3,sip:2}},
  {skin:'#875b45',hair:'#17131a',cut:'long',top:'blazer',color:'#a84655',under:'#f0e3da',legs:'#262838',shoes:'#2c2229',build:[.98,.9,.9,.9],female:true,extras:['earrings'],
    ease:.3,tempo:1.04,habits:{chat:4,think:2,sip:2}},
  {skin:'#cca183',hair:'#33221f',cut:'crop',top:'shirt',color:'#5d9a78',legs:'#3f4453',shoes:'#3e2f2b',build:[1,1.03,1.1,1.05],beard:1,extras:['glasses'],
    ease:.55,tempo:.94,habits:{think:4,sip:3,recline:1}},
  {skin:'#a27257',hair:'#241a1f',cut:'side',top:'shirt',color:'#6d588c',legs:'#2b3040',shoes:'#47302a',build:[1.02,1.04,.98,1],extras:['lanyard'],
    ease:.3,tempo:1.06,habits:{chat:3,cheer:3,phone:1}},
  {skin:'#ad7b5f',hair:'#20262f',cut:'scarf',scarf:'#3f7f8c',top:'tunic',color:'#d8c7a8',legs:'#39414f',shoes:'#6a4a3a',build:[.95,.88,.92,.88],female:true,
    ease:.45,tempo:1,habits:{think:3,chat:3,sip:2}}
];
const noise=new Float32Array(4096);
for(let i=0,k=7;i<4096;i++){k=k*16807%2147483647;noise[i]=k/2147483647-.5;}
// Tiled value noise, used for hair strands, weave and skin.
export function grain(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,p=(i,j)=>noise[(i&63)+((j&63)<<6)];
  const s=u*u*(3-2*u),t=v*v*(3-2*v);
  return (p(a,b)*(1-s)+p(a+1,b)*s)*(1-t)+(p(a,b+1)*(1-s)+p(a+1,b+1)*s)*t;
}
const lerp=(tone,rgb,k)=>{k=k<0?0:k>1?1:k;for(let i=0;i<3;i++)tone[i]+=(rgb[i]-tone[i])*k;};
const dim=(tone,k)=>{tone[0]*=k;tone[1]*=k;tone[2]*=k;};
const step=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);};
const white=linear('#f2ede6'),dark=linear('#1a1115'),lash=linear('#160e12'),gap=linear('#2a0c0e'),tongue=linear('#a34a46'),glint=[1.5,1.5,1.5],sole=linear('#20242c');

// The face is painted in head space (x forward, y left, z up, metres), which keeps
// eyes and mouth crisp at every zoom. The expression object is updated per frame.
function facePaint(look,mood){
  const hair=linear(look.hair),lip=linear(mix(look.skin,look.female?'#a8323f':'#8d3b38',look.female?.55:.38));
  const flush=linear(mix(look.skin,'#c8402f',.45)),iris=linear(look.iris||'#4a2c1a'),stubble=linear(mix(look.skin,look.hair,.55));
  return (x,y,z,tone)=>{
    const g=look.beard||!look.female?grain(y*420,z*420):0;
    if(x<-.01)return .05;
    const ay=Math.abs(y),k=mood.scale;
    lerp(tone,flush,.22*Math.exp(-((ay-.043)**2/.00028+(z+.026)**2/.0003))+.2*Math.exp(-(y*y/.00014+(z+.028)**2/.0002)));
    if(look.beard||!look.female){
      const jaw=step(-.035,-.055,z)*(1-Math.exp(-(y*y/.0006+(z+.06)**2/.00012))*.8);
      lerp(tone,stubble,jaw*(look.beard?.6:.2)*(1+g*.6));
    }
    // Sockets sit slightly darker than the cheek.
    dim(tone,1-.2*Math.exp(-((ay-.031)**2/.00022+(z-.006)**2/.00011)));
    const ez=z-.0035,open=mood.lid;
    const outer=(ay-.0315)/(.0145*k),arc=1-outer*outer;
    if(arc>0){
      const upper=(.0074*k*open)*Math.sqrt(arc)+.0006*outer,lower=-.0048*k*(.35+.65*open)*Math.sqrt(arc);
      if(ez<upper&&ez>lower){
        lerp(tone,white,.88);
        const gx=(y<0?y+.0315:y-.0315)-mood.look[0]*.0052,gz=ez-.0006-mood.look[1]*.003,r=Math.hypot(gx,gz)/k;
        if(r<.0068)lerp(tone,iris,step(.0068,.0056,r));
        if(r<.0034)lerp(tone,dark,step(.0034,.0026,r));
        dim(tone,.62+.38*step(upper,upper-.0035*k,ez));
        const cx=gx+.0022,cz=gz-.0021;
        if(cx*cx+cz*cz<.0000019*k*k)lerp(tone,glint,1);
        return .5;
      }
      const line=.0021*k*(look.female?1.35:1);
      if(ez>=upper&&ez<upper+line)lerp(tone,lash,.9*step(line,0,ez-upper));
      else if(ez>=upper&&ez<upper+.0062)lerp(tone,flush,.28);
    }
    // Brows rise with surprise and pinch together under stress.
    const by=(ay-.032)/.0195;
    if(Math.abs(by)<1){
      const mid=.0252-.0013*by+.0046*(1-by*by)+mood.brow*.006-mood.frown*.0062*(1-by)*.5;
      const thick=(look.female?.0024:.0034)*(1.15-.55*(by*.5+.5))*Math.sqrt(k);
      lerp(tone,hair,.78*step(thick,thick*.35,Math.abs(z-mid)));
    }
    const my=ay/.0245;
    if(my<1.05){
      const curve=mood.smile*.0088*my*my-mood.frown*.004*my*my,part=mood.open*.0125*Math.sqrt(Math.max(0,1-my*my));
      const mz=z+.0615-curve,taper=Math.sqrt(Math.max(0,1-my*my/1.1));
      if(mz<part*.35&&mz>-part&&part>.0014){
        lerp(tone,gap,1);
        if(mz>part*.35-.0036&&my<.72)lerp(tone,white,.85);
        else if(mz<-part*.55)lerp(tone,tongue,.7);
        return .1;
      }
      const upper=mz>0?mz-part*.35:-mz-part,size=(mz>0?.0062:.0086)*taper;
      if(upper<size)lerp(tone,lip,.85*step(size,size*.55,upper));
      if(part<.0018&&Math.abs(mz)<.0013*k&&my<1)lerp(tone,dark,.72);
      if(mz<0&&upper<size)return .26;
    }
    // A cheek crease follows a smile, nostrils sit under the nose.
    if(mood.smile>.15){
      const crease=Math.abs(ay-(.034-(z+.045)*.35));
      if(z<-.03&&z>-.066&&crease<.0022)dim(tone,1-.24*mood.smile);
    }
    if(z<-.0335&&z>-.0405&&ay<.0105&&ay>.0035)dim(tone,.42);
    return .1+.1*Math.exp(-(y*y/.00012+(z-.05)**2/.0006));
  };
}
const strands=(scale,shine)=>(a,b,c,tone,close)=>{
  const n=grain(a*scale,b*9)+(close?.6*grain(a*scale*2.7,b*16):0);
  dim(tone,1+n*.8);return Math.max(0,shine*(.55+n*1.5));
};
const weave=(size,depth)=>(a,b,c,tone,close)=>{if(close)dim(tone,1+depth*(grain(a*size,b*size)+.6*grain(a*size*3.1,b*size*2.7)));};
// Torso coordinates are the angle from the front, height above the hem, and side.
const fronts={
  shirt:(look)=>{
    const edge=linear(mix(look.color,'#ffffff',.42));
    return (a,h,c,tone,close)=>{
      dim(tone,1+.12*grain(a*9,h*26)+(close?.08*grain(a*70,h*330):0));
      const f=Math.abs(a);
      if(f<.085&&h<.5){if(f>.066)dim(tone,.7);if(f<.026&&(h*11)%1<.12)lerp(tone,edge,.9);}
      if(a>.42&&a<.86&&h>.31&&h<.405&&(a<.445||a>.835||h>.392||h<.32))dim(tone,.72);
    };
  },
  tee:()=>(a,h,c,tone,close)=>{dim(tone,1+.14*grain(a*7,h*22)+(close?.07*grain(a*60,h*300):0));if(h<.012||h>.505)dim(tone,.8);},
  knit:(look)=>{
    const band=linear(mix(look.color,look.female?'#f0dcc0':'#23364d',.75));
    return (a,h,c,tone)=>{
      dim(tone,1+.16*Math.sin(a*70)*(h<.05||h>.5?1:.28)+.12*grain(a*8,h*24));
      if(h>.325&&h<.352||h>.372&&h<.38)lerp(tone,band,.85);
    };
  },
  hoodie:()=>(a,h,c,tone,close)=>{
    dim(tone,1+.17*grain(a*6,h*19)+(close?.06*grain(a*66,h*310):0));
    const f=Math.abs(a);
    if(h<.034)dim(tone,.82+.12*Math.sin(a*80));
    const pocket=.78-Math.max(0,h-.1)*3.2;
    if(h>.06&&h<.2&&Math.abs(f-pocket)<.024||f<pocket&&Math.abs(h-.198)<.004)dim(tone,.66);
    if(f>.085&&f<.115&&h>.33&&h<.5)lerp(tone,white,.8);
  },
  blazer:(look)=>{
    const under=linear(look.under),shadow=linear(mix(look.color,'#0b1020',.38));
    return (a,h,c,tone,close)=>{
      const f=Math.abs(a),v=Math.max(0,(h-.2)*1.36);
      dim(tone,1+.1*grain(a*8,h*24)+(close?.07*grain(a*90,h*420):0));
      if(f<v*.72){for(let k=0;k<3;k++)tone[k]=under[k];dim(tone,(.82+.18*step(v*.72,v*.3,f))*(f<.018&&h<.47?.8:1));}
      else if(f<v*1.42+.02&&h>.2){lerp(tone,shadow,f>v*1.42-.005||h>.42&&h<.427?.95:.4);}
      else if(f<.03&&h<.2)dim(tone,.6);
      else if(h>.075&&h<.09&&f>.62&&f<1.15)dim(tone,.62);
      if(a>-.07&&a<-.02&&(h>.115&&h<.13||h>.175&&h<.19))lerp(tone,dark,.7);
    };
  },
  tunic:(look)=>{
    const trim=linear(mix(look.color,'#3a2417',.62));
    return (a,h,c,tone,close)=>{
      dim(tone,1+.2*grain(a*5,h*15)+(close?.1*grain(a*50,h*240):0));
      if(h>.128&&h<.162)lerp(tone,trim,.92);
      if(h<.014||Math.abs(a)<.1&&h>.4&&Math.abs(a)>.07)lerp(tone,trim,.7);
    };
  },
  suit:(look)=>{
    const band=linear(look.accent),panel=linear('#5b6878');
    return (a,h,c,tone)=>{
      dim(tone,1+.1*grain(a*7,h*20));
      if(h>.11&&h<.135)lerp(tone,panel,.9);
      if(Math.abs(a)<.5&&h>.27&&h<.4){lerp(tone,panel,.9);if(a>.1&&a<.35&&h>.34&&h<.375)lerp(tone,[.25,1.3,1.1],1);if(a<-.05&&a>-.4&&(h*60)%1<.35)lerp(tone,white,.7);}
      if(h>.43&&h<.468||h<.1&&h>.085)lerp(tone,band,.95);
    };
  }
};
const seam=(look,k=1)=>(a,t,c,tone,close)=>{
  dim(tone,1+.13*grain(a*6,t*24)+(close?.08*grain(a*70,t*420):0));
  if(Math.abs(Math.abs(a)-1.57)<.05)dim(tone,1-.16*k);
};
const wardrobe=new Map();
// Materials are cached per look and coat color.
export function dress(index,coat,outfit){
  const key=index+'|'+(coat||'')+'|'+(outfit||'');
  if(wardrobe.has(key))return wardrobe.get(key);
  let look={...cast[index]};
  if(coat)look.color=coat;
  if(outfit==='village')Object.assign(look,{top:look.top==='tee'||index%3===0?'shirt':'tunic',legs:['#5a4636','#46505a','#6a5a44','#3d4a44'][index%4],shoes:'#4a3226',extras:[],under:'#efe3cb'});
  if(outfit==='street')look.extras=(look.extras||[]).filter(e=>e==='glasses');
  if(outfit==='suit')Object.assign(look,{top:'suit',accent:look.color,color:'#dfe3ea',legs:'#d3d8e0',shoes:'#59636f',extras:['helmet'],gloves:true});
  if(outfit==='guard')Object.assign(look,{top:'tunic',color:'#262b36',legs:'#191c24',shoes:'#0f1116',extras:['helmet'],gloves:true,helmet:'#2a303c',visor:'#ff4a3d'});
  // Trades and roles in a scene (src/scenery.js). A child is small all over.
  const plain=(look.extras||[]).filter(e=>e==='glasses');
  if(outfit==='child')Object.assign(look,{build:[.66,.68,.72,.66],beard:0,top:'tee',color:['#e8842c','#3f9fc0','#e2607f','#7fb24a'][index%4],legs:['#46505a','#6a5a44'][index%2],shoes:'#4a3226',extras:[]});
  if(outfit==='worker')Object.assign(look,{top:'tee',color:'#e98a2b',legs:'#3b4350',shoes:'#4a3226',extras:plain,hat:'#f2c230'});
  if(outfit==='farmer')Object.assign(look,{top:'shirt',color:['#5d8a4a','#a8543a','#4f7f9a'][index%3],legs:'#5a4636',shoes:'#4a3226',extras:[],hat:'#d9b066'});
  if(outfit==='trader')Object.assign(look,{top:'blazer',color:'#6b4a8a',under:'#f2c94c',legs:'#33283f',shoes:'#2c2229',extras:plain});
  if(outfit==='leader')Object.assign(look,{top:'blazer',color:'#8e1f2f',under:'#f0c95a',legs:'#241c2a',shoes:'#17131a',extras:['lanyard']});
  if(outfit==='stranger')Object.assign(look,{top:'tunic',color:['#2f8f9a','#3a6fb0'][index%2],legs:'#2b3a4a',shoes:'#3a2c26',extras:[]});
  if(outfit==='raider')Object.assign(look,{top:'tunic',color:'#2a2428',legs:'#3a2a24',shoes:'#17120f',extras:[],hat:'#1d181b',band:'#c93a30'});
  if(outfit==='doctor')Object.assign(look,{top:'blazer',color:'#f1f3f4',under:'#4f8fb0',legs:'#5d6b78',shoes:'#e4e4e0',extras:['glasses']});
  if(outfit==='elder')Object.assign(look,{hair:'#d9d6d0',beard:look.female?0:1,top:'tunic',color:'#8a8f98',legs:'#5a5650',shoes:'#4a3a30',extras:[]});
  if(outfit==='player')Object.assign(look,{top:'shirt',color:['#d64f8a','#e0b03a','#3fa89a'][index%3],legs:'#2a2338',shoes:'#17131a',extras:[]});
  if(outfit==='worn')Object.assign(look,{top:look.top==='blazer'||look.top==='tee'?'hoodie':look.top,legs:['#2f3138','#3a3530','#2b3036'][index%3],shoes:'#262322',extras:(look.extras||[]).filter(e=>e==='glasses')});
  const mood={lid:1,look:[0,0],smile:0,open:0,frown:0,brow:0,scale:1};
  const cloth=(c,paint,more)=>material(c,1,{paint,...more});
  const m={
    face:material(look.skin,2,{fine:true,gloss:.1,paint:facePaint(look,mood)}),
    skin:material(look.skin,2,{gloss:.1,paint:(a,b,c,tone)=>dim(tone,1+.07*grain(a*40,b*60))}),
    ear:material(look.skin,2,{gloss:.08,paint:(a,b,c,tone)=>{if(a>0)dim(tone,1-.45*Math.exp(-b*b*9));}}),
    hand:look.gloves?cloth('#8b97a6',null):material(look.skin,2,{gloss:.12}),
    hair:material(look.hair,3,{gloss:.2,paint:strands(7,.2)}),
    beard:material(mix(look.hair,look.skin,.12),3,{gloss:.1,fine:true,paint:strands(13,.12)}),
    top:cloth(look.color,fronts[look.top](look)),
    sleeve:cloth(look.color,seam(look,.5)),
    cuff:cloth(mix(look.color,look.top==='shirt'?'#ffffff':'#101828',.18),weave(30,.1)),
    collar:cloth(look.top==='blazer'?look.under:look.top==='shirt'?mix(look.color,'#ffffff',.3):mix(look.color,'#0c1424',.16),weave(20,.1),{two:true}),
    legs:cloth(look.legs,seam(look)),
    belt:material('#241a18',0,{gloss:.3}),
    shoe:material(look.shoes,0,{gloss:.34,fine:true,paint:(a,t,z,tone)=>{
      if(z<.017)lerp(tone,index%2?white:sole,.92);
      else if(t>.05&&t<.105&&Math.abs(a)<.5&&(t*70)%1<.32)lerp(tone,white,.6);}}),
    scarf:cloth(look.scarf||'#3f7f8c',(a,b,c,tone)=>dim(tone,1+.32*Math.sin(b*30+Math.sin(a*2)*2.4)*.3+.15*grain(a*4,b*20)),{two:true}),
    frame:material('#23262f',0,{gloss:.8}),
    gold:material('#e2b45a',0,{gloss:1}),phones:material('#2b313d',0,{gloss:.6}),pad:material('#68788a',0,{gloss:.3}),
    lanyard:cloth('#e36a45',null),badge:material('#f4f3ec',0,{gloss:.3}),
    helmet:material(look.helmet||'#eef1f5',0,{gloss:.8}),visor:material(look.visor||'#d98a35',0,{gloss:2.4,paint:(a,b,c,tone)=>lerp(tone,[.05,.07,.16],step(.04,-.06,b))}),
    pack:cloth('#aeb8c4',weave(16,.12)),
    straw:cloth(look.hat||'#d9b066',(a,b,c,tone)=>dim(tone,.9+.24*Math.sin(b*420)*.5+.3*grain(a*30,b*60)),{two:true}),band:cloth(look.band||'#8a4030',null)
  };
  const kit={look,mood,mat:m,key};
  wardrobe.set(key,kit);return kit;
}
export const props={
  mug:material('#e9e2d4',0,{gloss:.6}),coffee:material('#3a2016',0,{gloss:.7}),phone:material('#161a24',0,{gloss:1.2}),
  laptop:material('#aab4c0',0,{gloss:.7}),wood:material('#a56f42',1,{paint:(a,b,c,tone)=>dim(tone,1+.25*grain(a*3,b*60))}),
  crate:material('#c8924f',1,{paint:(a,b,c,tone)=>{dim(tone,((b*9)%1<.1?.55:1)*(1+.2*grain(a*3,b*50)));}}),iron:material('#6f7d8a',0,{gloss:.9}),
  mesh:material('#33404f',1,{two:true,paint:(a,b,c,tone)=>dim(tone,(b*34)%1<.3?1.9:.95)}),
  shell:material('#1f2833',0,{gloss:.5}),seat:material('#3a4757',1,{paint:weave(20,.16)}),steel:material('#93a3b1',0,{gloss:1.2}),rubber:material('#12161e',0,{gloss:.3})
};
