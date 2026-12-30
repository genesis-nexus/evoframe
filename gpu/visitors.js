// People who are not in the run, to see how large a crowd the graphics card can carry.
const TAU=Math.PI*2,chance=(i,k)=>{const x=Math.sin(i*127.1+k*311.7+17.3)*43758.5453;return x-Math.floor(x);};
// The furniture that they walk around, as [a0, b0, a1, b1] in floor units.
const taken=[[-262,-206,-120,-160],[-250,-120,-105,0],[-232,30,-98,180],[-60,-142,296,226],[-262,215,-232,330],[-145,296,-30,372],[-14,278,66,358],[84,268,164,350],[196,152,304,202],[330,-142,380,-66]];
const free=(a,b)=>!taken.some(([x,y,X,Y])=>a>x-10&&a<X+10&&b>y-10&&b<Y+10);
export function crowdAt(count,t){
  const people=[];
  for(let i=0,k=0;people.length<count&&i<count*9;i++){
    const a=-244+chance(i,1)*790,b=-190+chance(i,2)*736;if(!free(a,b))continue;
    const id=k++%13,kind=i%5,turn=chance(i,3)*TAU,base={id,t:t+i*1.7,z:60,mood:60+chance(i,4)*35,alpha:1};
    if(kind===0){const r=9+chance(i,5)*9,w=t*.55/(r/20)+turn,A=a+Math.cos(w)*r,B=b+Math.sin(w)*r;people.push({...base,a:A,b:B,action:'walk',phase:t*.55*20/62/.95+i,pace:.8,heading:Math.atan2(-Math.cos(w),-Math.sin(w))});}
    else people.push({...base,a,b,heading:turn,action:kind===1?'talk':kind===2?'cheer':kind===3?'debate':'stand',active:.5+.5*Math.sin(t*.8+i)});
  }
  return people;
}
