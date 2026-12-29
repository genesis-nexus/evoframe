import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importRun } from '../src/trace.js';
import { laneFrame } from '../src/comparison.js';
import { drawFrame } from '../web/scene.js';
import { boardSeries, BOARD_SPAN, BACKLOG_CAP } from '../web/workplace.js';

const office = () => importRun(readFileSync('examples/three-bosses.json', 'utf8'));

// A stand-in 2D context that records every call, so the board can be checked without a canvas package.
// It also answers the few queries a renderer makes (transforms, pixel buffers, offscreen canvases).
function recorder() {
  const calls = [];
  const gradient = {addColorStop() {}};
  class Canvas {
    constructor(width, height) { this.width = width; this.height = height; }
    getContext() {
      const canvas = this;
      return this.ctx ??= new Proxy({canvas}, {
        get(target, key) {
          if (key in target) return target[key];
          if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
          if (key === 'measureText') return () => ({width: 0});
          if (key === 'getTransform') return () => ({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0});
          if (key === 'createImageData') return (w, h) => ({width: w, height: h, data: new Uint8ClampedArray(w * h * 4)});
          return (...args) => { calls.push([key, ...args]); };
        },
        set(target, key, value) { target[key] = value; return true; }
      });
    }
  }
  return {calls, canvas: new Canvas(800, 600)};
}

test('both series share one time axis and the backlog cap is explicit', () => {
  const run = office();
  for (const lane of run.lanes) for (const t of [0, 8, 16, 20]) {
    const pts = boardSeries(lane.frames, t);
    assert.equal(pts.length, Math.min(t + 1, BOARD_SPAN));
    assert.deepEqual(pts.map(p => p.slot), pts.map((_, i) => i));
    assert.equal(pts.at(-1).week, t);
    for (const p of pts) {
      const s = lane.frames[p.week].state;
      assert.equal(p.morale, s.health);
      assert.equal(p.backlog, Math.min(s.backlog, BACKLOG_CAP));
      assert.equal(p.capped, s.backlog > BACKLOG_CAP);
    }
  }
  // Hiring first piles work above the cap by week 16. Morale first never does.
  const [hiring, morale] = run.lanes;
  assert.ok(boardSeries(hiring.frames, 16).some(p => p.capped));
  assert.ok(!boardSeries(morale.frames, 16).some(p => p.capped));
});

test('scrubbing between weeks keeps the board on the recorded week', () => {
  const {frames} = office().lanes[0];
  assert.deepEqual(boardSeries(frames, 16.7), boardSeries(frames, 16));
  assert.deepEqual(boardSeries(frames, 999), boardSeries(frames, frames.length - 1));
  assert.deepEqual(boardSeries(frames, -3), boardSeries(frames, 0));
});

test('the board draws a key, a dashed capped backlog and solid morale without touching the run', () => {
  const run = office(), before = JSON.stringify(run);
  for (const lane of [0, 1]) for (const t of [0, 8, 16]) {
    const {calls, canvas} = recorder();
    drawFrame(canvas, run.lanes[lane], t, {lane, static: true, settled: true});
    const text = calls.filter(c => c[0] === 'fillText').map(c => c[1]);
    assert.ok(text.includes('Morale') && text.includes('Backlog, max 100'), 'key is drawn');
    const dashes = calls.filter(c => c[0] === 'setLineDash').map(c => c[1].join(','));
    assert.ok(dashes.includes('2,2'), 'cap line is dashed');
    if (t) assert.ok(dashes.includes('5,3'), 'backlog line is dashed');
    const frame = laneFrame(run.lanes[lane], t);
    assert.equal(frame.t, t);
  }
  assert.equal(JSON.stringify(run), before);
});
