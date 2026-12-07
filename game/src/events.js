// DEMESNE — the standing decisions. THE CUT is the board's focal event:
// the moment Virelai's writing crosses ours, the captain answers with one
// of three priced moves. Each is inked with its price and its consequence.
import { WORLDS } from './config.js';
import { adjacentToSide, logLine, refreshCutPub, contractCheck } from './world.js';

export const CUT_CHOICES = [
  { key: '1', name: 'PLACE A DEEP CLAIM', price: '90 CR · 4 FUEL',
    line: (ev) => `A stone behind their line, at ${WORLDS[ev.deep].name}.` },
  { key: '2', name: 'FORTIFY THE FRONTIER', price: '70 CR',
    line: () => 'Every gold world touching crimson gains +1 strength.' },
  { key: '3', name: 'TRADE A SYSTEM', price: 'ONE WORLD',
    line: (ev) => `${WORLDS[ev.give].name} goes unwritten — two letters, 300 cr.` },
];

export function cutAffordable(st, n) {
  if (n === 1) return st.credits >= 90 && st.fuel >= 4;
  if (n === 2) return st.credits >= 70;
  return true;
}

export function applyCutChoice(st, n) {
  const ev = st.event;
  if (!ev || ev.kind !== 'cut') return false;
  if (!cutAffordable(st, n)) return false;
  if (n === 1) {
    let t = ev.deep;
    if (st.owner[t] !== 0) {
      t = WORLDS.findIndex((w, i) => st.owner[i] === 0 && adjacentToSide(st, i, 2));
    }
    if (t < 0) return false;
    st.credits -= 90; st.fuel -= 4;
    st.owner[t] = 1; st.strength[t] = 1; st.claimsMade++;
    logLine(st, `A deep claim behind their line: ${WORLDS[t].name} is gold.`);
  } else if (n === 2) {
    st.credits -= 70;
    let n2 = 0;
    for (let i = 0; i < WORLDS.length; i++) {
      if (st.owner[i] === 1 && adjacentToSide(st, i, 2) && st.strength[i] < 3) { st.strength[i]++; n2++; }
    }
    logLine(st, `The frontier is fortified — ${n2} worlds stand harder.`);
  } else {
    const g = ev.give;
    st.owner[g] = 0; st.strength[g] = 0;
    st.letters += 300;
    logLine(st, `${WORLDS[g].name} traded away. Two letters of credit ride in the hold (300 cr).`);
  }
  st.event = null;
  st.deepTarget = null;
  refreshCutPub(st);
  contractCheck(st);
  return true;
}
