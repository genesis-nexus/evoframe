// The scene code is used a second time with a recorder in place of its brushes. Each entry
// lists the imports that change; everything else stays the module of the canvas player.
// Both bundlers read this: bin/inline.js for the player and gpu/bundle.js for the previews.
export const staged=['scene.js','workplace.js','scene-assets.js','tidehaven.js','wilds.js','sunport.js','metro.js','dystopia.js','colony.js','glowwood.js','tower.js'];
export const swapped={
  'scene.js':['art.js','fury.js','landscape.js','previews.js','tower.js','evolution.js','sunport.js','colony.js','glowwood.js','metro.js','dystopia.js'],
  'wilds.js':['cityscape.js','landscape.js'],
  'tidehaven.js':['cityscape.js','landscape.js','wilds.js','stage.js'],
  'sunport.js':['cityscape.js','landscape.js','wilds.js','stage.js'],
  'metro.js':['cityscape.js','landscape.js','wilds.js','stage.js'],
  'dystopia.js':['cityscape.js','landscape.js','wilds.js','stage.js'],
  'colony.js':['cityscape.js','landscape.js','wilds.js','stage.js'],
  'glowwood.js':['cityscape.js','landscape.js','wilds.js','stage.js'],
  'tower.js':['cityscape.js','landscape.js','wilds.js','stage.js','district.js','people.js'],
  'workplace.js':['cityscape.js','landscape.js','wilds.js','stage.js','district.js','people.js'],
  'scene-assets.js':['cityscape.js']
};
export const keep={'workplace.js':{'art.js':true}};
// Where an import of a staged module leads: another staged module, the recorder, or the
// module of the canvas player.
export function swap(from,to){
  if(staged.includes(to))return 'staged';
  if(swapped[from]?.includes(to)&&!keep[from]?.[to])return 'record';
  return 'plain';
}
