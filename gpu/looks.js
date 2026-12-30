// How each outdoor world is lit and finished on the graphics card, past what its climate
// gives. These are the shared pieces that the alpine valley was built from, so any world can
// take them: a stronger sun with less flat sky light, blue air between near and far, a
// detailed map of its high ground, and clouds high beyond it.
//   sun, sky: added to the sun's strength and taken from the sky's fill by day
//   haze: where the air starts to turn, where it has turned fully, and how far it goes
//   peaks: make a detailed map of the high ground when the world loads
//   clouds: heaps of cloud beyond the peaks
//   bloom, glow: how strongly bright things bloom, and how strongly glowing things shine
//   rim, moss: at night, a colored edge light on the peaks, and glowing specks on low ground
//   lace: moving foam where the sea meets the shore
//   crisp: give buildings near the eye more of their picture, and far ones less
// Worlds by their spec's name: wild is the alpine valley, island is Tidehaven, alien is Glowwood.
export const LOOKS={
  wild:{sun:.3,sky:.45,haze:[70,950,.55],peaks:true,clouds:5},
  island:{sun:.26,sky:.4,haze:[80,1100,.5],peaks:true,clouds:5,lace:1,crisp:true},
  alien:{sun:.22,sky:.36,haze:[60,900,.6],peaks:true,clouds:4,bloom:.3,glow:.5,rim:[.12,.2,.45],moss:[.1,.9,.8]}
};
// What a world without a look of its own keeps: the view as it was.
export const PLAIN={sun:0,sky:0,haze:[150,1500,.72],peaks:false,clouds:0};
const DEFAULTS={bloom:1,glow:1,rim:[0,0,0],moss:[0,0,0],lace:0,crisp:false};
export const lookOf=world=>({...DEFAULTS,...(LOOKS[world]||PLAIN)});
