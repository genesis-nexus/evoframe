# The office on the graphics card

A preview of one Evoframe place, the office floor, drawn with [Three.js](https://threejs.org) instead of the canvas player. It shows the same recorded weeks: the same people at the same desks, the same scenes, hour and season. The camera can move, the sun and the ceiling lamps cast live shadows, and there is room for a crowd.

Nothing in the main player depends on this folder. `npm run check` in the root needs no packages, as before.

```sh
cd gpu
npm ci
node build.js                 # writes ../dist/office-3d.html, one file that works offline
node build.js my-run.json     # the same page for your own office run
npm run check                 # stages a whole run twice and checks that it never changes
```

Open `dist/office-3d.html`. Drag to turn, scroll or pinch to come closer, right-drag or use two fingers to move, double-click to go back. **Side by side** shows today's player next to it, and **Speed → Measure both** plays four seconds in each and lists the frame times of your device.

Browsers with WebGPU use it, and the others fall back to WebGL 2 on their own. **Speed → Graphics** or `#webgl` at the end of the address forces WebGL 2, and `#week=8.4&team=2` opens a moment.

## The island and the alpine valley

`node build-world.js island` writes `dist/island-3d.html`: Tidehaven, the village on the bay, drawn the same way. `node build-world.js wild` writes `dist/wild-3d.html`, the alpine valley, where the herd walks with 64 poses to a stride instead of 16. It simulates the island's own demo in the page, with the canvas player's seed. Drag to look around from the canvas player's eye, scroll to come closer, double-click to go back. `#gen=8.5` opens a moment, `#still` starts paused, `#clean` hides the controls, `#zoom=2&yaw=-.3&tilt=-.1` turns the camera and `#webgl` forces WebGL 2.

| Part | File |
| --- | --- |
| The place and the view | `world.js`: ground, water, woods and every object of the island's plan, light, shadow, haze and a camera at the canvas player's eye |
| Paint | `paint.js` paints walls, roofs, boats and fields onto one picture with their own paint functions in `web/`, and grass, water and leaves at their corners |
| Who walks where | `record.js` takes down the walkers, boats, deer and objects that `web/tidehaven.js` and `web/wilds.js` stage, and how much of each object stands |
| Page | `world.html` and `world-page.js` |

To build on it: `WorldView` in `world.js` takes a canvas, `await view.start()`, then `view.render(run,time,{clock:time*4.5})` for each frame. Another outdoor scene joins by adding it to `staged` and `swapped` in `swaps.js`, as the island is.

## In the player

The main player draws every outdoor place with `WorldView`, disasters included (`weather.js`: rain, snow, a rough sea, storm light, lightning, a shaking camera, the tornado's funnel, flames, smoke and burnt trees, all measured by `web/fury.js`): the island, the alpine valley, Sunport, Meridian City, Ashport, the Mars colony, Glowwood and the office tower, in a canvas over its own (`web/depth.js`). Its pan and zoom turn and narrow the same eye. The canvas still draws them while the graphics card starts, where neither WebGPU nor WebGL 2 is there, in a comparison of lanes and while a disaster plays. `#canvas` in the address, or `data-depth="off"` on the page, keeps the canvas for every place.

The player builds with no install: `bin/inline.js` takes Three.js from `vendor/three/three.js`, three.js 0.188.0 in one minified module, and makes the 3D modules only when the player first needs them, so the worker never reads them. `node vendor.js` writes that copy again after a change of version in `package.json`, and `node vendor.js --check`, part of `npm run check` here, says whether the copy in the repository is the one it makes. `vendor/three/VERSION` holds the version and the copy's SHA-256, which the root tests compare.

## The look of the nature worlds

The alpine valley, Tidehaven and Glowwood share a finish past what their climate gives, made of parts any outdoor world can take. A world opts in with an entry in `looks.js`; the others keep the view as it was.

| Part | File |
| --- | --- |
| Per-world settings: stronger sun, less flat sky light, blue air between near and far, a peak map, clouds | `looks.js` |
| A detailed map of a world's high ground, made once at load (slope with finer ridges, and ridges against hollows), which the ground's shader reads for sharp ridges, facets and snow on ledges | `peakmap.js`, read by `earth()` in `world.js` |
| Rock laid from three sides with facets and ledges, snow with a broken edge, scree below it, light warm toward the sun and cool away | `earth()` in `world.js` |
| The fine detail of ground, leaves and water: noise, cells and the slopes of rough stone, baked once into two small pictures that tile, so that no pixel works them out | `grain.js` |
| Cumulus heaps beyond the peaks, placed along the world's own camera | `clouds.js` |
| The sky as a light: the sea and everything glossy mirror its colors, walls toward the sun are warmer, earth and leaves take only its soft light, and the clouds of a storm close over it (`open` in `looks.js`, Tidehaven and the alpine valley so far) | `skylight.js`, `openSky()` in `world.js`, storm clouds in `rising()` in `town.js` |
| Soft shade in hollows and under trees, from a half-size picture of what faces where. A phone goes without | `finish()` in `world.js` |
| The finish of the picture: saturation, contrast and a tint for shadows and highlights, which a storm pulls toward grey (`grade` in `looks.js`) | `grade` and `openSky()` in `world.js` |
| Where pines, leafy trees, shrubs, flowers and stones stand. A model with a list `planted` only notes the plants down, for `forest.js` to draw | `trees.js` |
| Every tree, shrub and tuft of grass as a copy of a few shared models, at three distances, with wind, snow, fire and the sun's glow through the leaves. `turf` in `looks.js` is how much grass | `forest.js`, sown by `meadow()` in `maker.js` |
| Water that mirrors the scene: a half-size picture from below its surface, drawn anew when the eye moves and every other frame otherwise. While the eye rests, it and the soft shade take turns. It shows what stands on the layer `GLASS`. A phone mirrors only the sky | `sea()` and `start()` in `world.js` |
| Haze that is paler toward the sun, and mist that lies low at dawn, dusk and in storms (`mist` in `looks.js`) | `air()` in `world.js` |
| Other trees, such as palms, that stand one by one, drawn together while each still grows, falls and burns on its own | `grove.js` |
| Animals drawn as one herd of each kind, between two poses of their walk, with hooves that follow the slope | `herd.js` |
| Their bodies: one smooth skin of rings from rump to nose, with limbs that end inside it, and a coat of short hair | `beast.js`, the deer in `deer.js`, `coat()` in `world.js` |
| Fine grass round a scene seen close by, where the coarse tufts make room for it. Flowers and wheat are planted like the trees | `Lawn` in `forest.js` |
| Beams of the sun: a walk through its shadow map for each pixel of a quarter-size picture (`rays` in `looks.js`) | `rays.js` |
| Foxes, rabbits, ducks and birds that the run does not count (valley only) | `critters.js` |
| Finer ground mesh where a scene's ground sheet passes `peaks:true` | `sheet` in `record.js` |

## How it works

| Part | File |
| --- | --- |
| Who is where and what they do | `staging.js` runs the canvas player's own `drawFrame`, with `record.js` in place of its brushes. The build swaps that one module in, so both versions share all scene code. |
| People | `rig.js` builds each look once with `web/body.js` and carries it along with the pose. On average it stays within 3 mm of the figure that the canvas player builds. `people.js` draws everyone with the same look at once. |
| Clothes and faces | `atlas.js` paints cloth, hair and skin with the functions in `web/cast.js`. The face is a port of the same drawing, so it blinks, looks around and talks. |
| Room | `surfaces.js` holds wood, cloth, metal and floorboards for the graphics card and turns the models in `web/` into meshes. |
| Town and sky | `town.js` reuses the town of `web/harbor.js`, six times larger around the original eye, so it looks the same from there and stays far away when the camera moves. |
| Signs, screens, flags, confetti | `decor.js` hangs the lines and shapes of the canvas player in the room. |
| Light, camera and picture | `view.js` |
| Page | `page.html`, `page.js`, and `visitors.js` for the crowd test |

## What to know before building on it

- The office floor, the island and the alpine valley exist here. The tower view and five other worlds still need their scenes, and disasters, smoke, birds and the lighthouse beam are not drawn yet.
- Two devices can round light differently, so pictures are not pixel-identical across machines. The recorded decisions and the staging are.
- Coming closer than about 2 metres shows that hands and hair were made for a distance.
