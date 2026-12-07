// DEMESNE — boot, the frame loop, the attract autopilot, save slots.
import { createState, step, sailTo, sound, work, canClaim, pathTo, ADJ } from './world.js';
import { WORLDS } from './config.js';
import { draw } from './render.js';
import { verbKey, boardClick, cutClick, startChannel } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VIEW = { w: 1280, h: 800 };
canvas.width = VIEW.w; canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
let st = createState(seed);
if (params.get('shot')) applyShot(st, params.get('shot'));
st.dockOpen = st.dockOpen || false;

// exposed for play-tests and the curious
window.__game = { get state() { return st; }, verbKey, boardClick, sailTo };

let lastInput = performance.now();
let lastFrame = performance.now();
let attractIn = 0;

function markInput() { lastInput = performance.now(); }

canvas.addEventListener('pointerdown', (e) => {
  markInput();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (VIEW.w / r.width);
  const y = (e.clientY - r.top) * (VIEW.h / r.height);
  if (st.event) { cutClick(st, x, y); return; }
  boardClick(st, x, y);
});

window.addEventListener('keydown', (e) => {
  markInput();
  if (e.key === 'F5') { e.preventDefault(); keepSlot(0); return; }
  if (e.key === 'F6') { e.preventDefault(); keepSlot(1); return; }
  if (e.key === 'F7') { e.preventDefault(); keepSlot(2); return; }
  if (e.key === 'F9') { e.preventDefault(); recallSlot(); return; }
  if (st.wantRestart) restart();
  verbKey(st, e.key);
  if (st.wantRestart) restart();
});

function snapshot(s) {
  const c = structuredClone({ ...s, rng: undefined, saves: undefined });
  c.rngState = null;
  return c;
}
function keepSlot(k) {
  const c = snapshot(st);
  c.day = st.day;
  st.saves[k] = c;
}
function recallSlot() {
  const c = [...st.saves].reverse().find((s) => s);
  if (!c) return;
  const saves = st.saves;
  const fresh = createState(st.seed);
  Object.assign(fresh, structuredClone(c));
  fresh.saves = saves;
  fresh.rng = createState(st.seed).rng;
  st = fresh;
  window.__game.state = st;
}
function restart() {
  const shot = params.get('shot');
  st = createState(seed);
  if (shot) applyShot(st, shot);
  st.wantRestart = false;
}

// the attract autopilot: after six idle seconds the Second Deed flies
// herself — sounding, claiming and working as the captain would.
function attract(dt) {
  attractIn -= dt;
  if (attractIn > 0 || st.event || st.dockOpen || st.phase !== 'play') return;
  attractIn = 1.1;
  const at = st.ship.at;
  if (st.ship.course.length || st.channel) return;
  if (!st.sounded[at] && Math.random() < 0.5) { sound(st); return; }
  if (canClaim(st, at)) { startChannel(st, 'claim', at); return; }
  if (WORLDS[at].cls !== 'port' && st.holdN < 8 && Math.random() < 0.45) { work(st); return; }
  // sail to the nearest unwritten world on a lane from our gold
  let best = -1, bl = 1e9;
  for (let i = 0; i < WORLDS.length; i++) {
    if (st.owner[i] !== 0) continue;
    if (!ADJ[i].some((j) => st.owner[j] === 1)) continue;
    const p = pathTo(st, i);
    if (p && p.length < bl) { bl = p.length; best = i; }
  }
  if (best >= 0) sailTo(st, best);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  // staged scenes (?shot=) are frozen plates; the live game steps freely
  if (!params.get('shot') && !st.event && !st.dockOpen) step(st, dt);
  if (now - lastInput > 6000 && !params.get('shot')) attract(dt);
  draw(ctx, st, VIEW);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
