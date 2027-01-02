// How each outdoor world is lit and finished on the graphics card, past what its climate
// gives. These are the shared pieces that the alpine valley was built from, so any world can
// take them: a stronger sun with less flat sky light, blue air between near and far, a
// detailed map of its high ground, and clouds high beyond it.
//   sun, sky: added to the sun's strength and taken from the sky's fill by day
//   haze: where the air starts to turn, where it has turned fully, and how far it goes
//   peaks: make a detailed map of the high ground when the world loads
//   clouds: heaps of cloud beyond the peaks
//   bare: no snow, so pale ground such as dust or a worn road stays as painted
//   open: the whole sky lights the world (skylight.js). Water and gloss mirror it, hollows and
//     the ground under eaves and trees fall into soft shade, and a storm clouds it over.
//     fill is the strength of its light against PLAIN's, warm the glow from the sun's side,
//     nook how dark a hollow gets and reach how many metres it is felt
//   turf: how many tufts of grass grow on the open ground (maker.js)
//   mist: how thick mist lies over low ground, the height in metres where it starts to thin,
//     and how many metres it takes to do so
//   rays: how strongly the air shows the beams of the sun (rays.js)
//   grade: the finish of the picture. color is its saturation, depth its contrast, and dark
//     and light tint the shadows and the highlights
// Worlds by their spec's name: wild is the alpine valley, island is Tidehaven, alien is Glowwood,
// city is Sunport, metro is Meridian City, dystopia is Ashport, orbit is the colonies and
// office is the office tower's town.
export const LOOKS={
  wild:{sun:.3,sky:.45,haze:[70,950,.55],peaks:true,clouds:5,turf:60000,mist:[.34,1.5,5],rays:.34,open:{fill:1,warm:.06,nook:.8,reach:4},grade:{color:1.1,depth:.3,dark:[.95,1,1.07],light:[1.01,1,.99]}},
  island:{sun:.26,sky:.4,haze:[80,1100,.5],peaks:true,clouds:5,turf:52000,mist:[.22,1,4],rays:.3,open:{fill:1,warm:.06,nook:.8,reach:4},grade:{color:1.12,depth:.28,dark:[.95,1,1.06],light:[1.01,1,.99]}},
  alien:{sun:.22,sky:.36,haze:[60,900,.6],peaks:true,clouds:4},
  city:{sun:.28,sky:.42,haze:[90,1300,.5],peaks:true,clouds:5},
  metro:{sun:.28,sky:.42,haze:[90,1400,.5],peaks:true,clouds:5},
  dystopia:{sun:.22,sky:-.12,haze:[120,1400,.72],peaks:false,clouds:0,bare:true},
  orbit:{sun:.24,sky:.4,haze:[90,1600,.45],peaks:true,clouds:0},
  office:{sun:.28,sky:.42,haze:[90,1400,.5],peaks:true,clouds:0}
};
// What a world without a look of its own keeps: the view as it was.
export const PLAIN={sun:0,sky:0,haze:[150,1500,.72],peaks:false,clouds:0};
// The finish of a world without one of its own, and the one a storm pulls every open sky to.
export const FINISH={color:1.2,depth:.18,dark:[1,1,1],light:[1,1,1]};
export const STORMY={color:.92,depth:.2,dark:[.94,1,1.08],light:[.97,1,1.03]};
export const lookOf=world=>LOOKS[world]||PLAIN;
