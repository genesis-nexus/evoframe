// Long work in small steps. A maker is a generator that asks `late()` now and then and
// yields when its time is up, so that a page goes on moving while a place is prepared.
let end=Infinity,asked=0;
export const late=()=>(++asked&15)===0&&performance.now()>end;
// Does one step of at most `ms` milliseconds, or a little more.
export function step(maker,ms){const before=end;end=performance.now()+ms;try{return maker.next();}finally{end=before;}}
// Does all of it at once, for a still or a test.
export function whole(maker){const before=end;end=Infinity;try{let r;do r=maker.next();while(!r.done);return r.value;}finally{end=before;}}
