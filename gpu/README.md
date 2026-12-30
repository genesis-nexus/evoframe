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

- Only the office floor exists here. The tower view and the seven other worlds still need their own scenes, and disasters are not drawn yet.
- Two devices can round light differently, so pictures are not pixel-identical across machines. The recorded decisions and the staging are.
- Coming closer than about 2 metres shows that hands and hair were made for a distance.
