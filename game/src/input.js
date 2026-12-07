// DEMESNE — hands: mouse for courses and choices, keys for the verbs.
import { WORLDS } from './config.js';
import {
  sailTo, sound, work, canClaim, claimCost, fortify, sellAll, buyFuel, repair,
  buyFitting, deliverCheck, soundConcord, logLine,
} from './world.js';
import { applyCutChoice } from './events.js';

export function startChannel(st, kind, at) {
  if (st.channel) return false;
  st.channel = { kind, at, t: 0, need: kind === 'claim' ? 1.6 : 1.2 };
  return true;
}

export function verbKey(st, key) {
  const at = st.ship.at;
  if (st.event) {
    if (['1', '2', '3'].includes(key)) return applyCutChoice(st, Number(key));
    return false;
  }
  if (st.phase !== 'play') {
    if (key === 'r' || key === 'R') st.wantRestart = true;
    return false;
  }
  if (st.dockOpen) {
    if (key === 'f' || key === 'F') { st.dockOpen = false; return true; }
    if (key === 'b' || key === 'B') { sellAll(st); return true; }
    if (key === 't' || key === 'T') return buyFuel(st);
    if (key === 'y' || key === 'Y') return repair(st);
    if (['1', '2', '3', '4'].includes(key)) return buyFitting(st, ['kit', 'ballast', 'compass', 'amp'][Number(key) - 1]);
    return false;
  }
  switch (key) {
    case 'e': case 'E': return sound(st);
    case 'j': case 'J':
      if (canClaim(st, at)) return startChannel(st, 'claim', at);
      logLine(st, `Cannot claim ${WORLDS[at].name} — it must be unwritten, on a lane from our gold, and cost ${claimCost(st)} cr.`);
      return false;
    case 'k': case 'K': return work(st);
    case 'l': case 'L':
      if (st.owner[at] === 1 && st.strength[at] < 3) return startChannel(st, 'fortify', at);
      return false;
    case 'g': case 'G': return soundConcord(st);
    case 'f': case 'F':
      if (WORLDS[at].cls === 'port') { st.dockOpen = true; deliverCheck(st); return true; }
      return false;
    default: return false;
  }
}

// board click: sail the plotted course to the world under the hand
export function boardClick(st, x, y) {
  if (st.phase !== 'play' || st.event || st.dockOpen) return false;
  let best = -1, bd = 34;
  for (let i = 0; i < WORLDS.length; i++) {
    const d = Math.hypot(WORLDS[i].x - x, WORLDS[i].y - y);
    if (d < bd) { bd = d; best = i; }
  }
  if (best < 0) return false;
  st.selected = best;
  if (best !== st.ship.at) sailTo(st, best);
  return true;
}

// the cut card's buttons, in the plate's own coordinates
export function cutClick(st, x, y) {
  if (!st.event) return false;
  const RX = 822, RW = 428, top = 200;
  for (let k = 0; k < 3; k++) {
    const cy = top + 68 + k * 50;
    if (x >= RX + 12 && x <= RX + RW - 12 && y >= cy && y <= cy + 46) {
      return applyCutChoice(st, k + 1);
    }
  }
  return false;
}
