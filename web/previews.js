// Still pictures of every place, taken from the real scenes by bin/previews.js. The map
// and the scenario cards show them, and they stand in while a place is being drawn.
const node=typeof document==='object'?document.getElementById('previews'):null,data=(()=>{try{return JSON.parse(node?.textContent||'{}');}catch{return {};}})(),images=new Map();
// The part of a scene that a still covers, in drawing units.
export const stillArea={x:-720,y:-436.3,w:1440,h:864};
export const stillURL=id=>data[id]||'';
export function still(id){
  if(!data[id])return null;
  if(!images.has(id)){const image=new Image();image.src=data[id];images.set(id,image);}
  const image=images.get(id);return image.complete&&image.naturalWidth?image:null;
}
// The same picture with edges that fade out, to lie over its own colors.
const faded=new Map();
export function softStill(id){
  const image=still(id);if(!image)return null;if(faded.has(id))return faded.get(id);
  const c=document.createElement('canvas'),x=c.getContext('2d'),w=c.width=image.naturalWidth,h=c.height=image.naturalHeight;x.drawImage(image,0,0);x.globalCompositeOperation='destination-in';
  for(const [X,Y] of [[w,0],[0,h]]){const g=x.createLinearGradient(0,0,X,Y);g.addColorStop(0,'#0000');g.addColorStop(.09,'#000');g.addColorStop(.91,'#000');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,w,h);}
  faded.set(id,c);return c;
}
// Only the broad colors of a picture, from its sky down to its ground.
const hazes=new Map();
export function hazeOf(id){
  if(hazes.has(id))return hazes.get(id);
  let from=still(id);for(const [w,h] of [[96,60],[12,30],[3,15]]){const c=document.createElement('canvas'),x=c.getContext('2d');c.width=w;c.height=h;x.imageSmoothingQuality='high';x.drawImage(from,0,0,w,h);from=c;}
  hazes.set(id,from);return from;
}
const names={island:'tidehaven',wild:'pines',metro:'meridian',city:'sunport',alien:'glowwood',dystopia:'ashport',trace:'evolution'};
export const stillFor=(world,planet,tower=false)=>world==='office'?(tower?'tower':'studio'):world==='orbit'?(planet==='moon'||planet==='venus'?planet:'mars'):names[world];
