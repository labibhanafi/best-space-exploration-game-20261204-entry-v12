// DEMESNE — the Lattice engine: graph, influence, claims, starvation,
// the Virelai clock, and every verb the captain can spend.
import { WORLDS, CLASSES, CONTRACTS, START } from './config.js';
import { mulberry32 } from './random.js';

// ---- the surveyed lanes -------------------------------------------------
// Each world is laned to its nearest neighbour in each compass cone, which
// keeps the chart a lattice: no long crossings, every world reachable.
function buildGraph() {
  const n = WORLDS.length;
  const adj = Array.from({ length: n }, () => new Set());
  const cones = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (let i = 0; i < n; i++) {
    for (const [cx, cy] of cones) {
      let best = -1, bestD = 1e9;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const dx = WORLDS[j].x - WORLDS[i].x, dy = WORLDS[j].y - WORLDS[i].y;
        const d = Math.hypot(dx, dy);
        if (d > 235) continue;
        const dot = (dx * cx + dy * cy) / (d * Math.hypot(cx, cy) || 1);
        if (dot > 0.55 && d < bestD) { bestD = d; best = j; }
      }
      if (best >= 0) { adj[i].add(best); adj[best].add(i); }
    }
  }
  // two hand-surveyed ferry lanes the cones miss
  const byName = (s) => WORLDS.findIndex((w) => w.name === s);
  for (const [a, b] of [['The Pale Quarry', 'Hallowgate'], ['Glassmere', 'The Keystone'], ['Saint Sorrow', 'Giltwater'], ['Threnody', 'Cantor’s Rest']]) {
    adj[byName(a)].add(byName(b)); adj[byName(b)].add(byName(a));
  }
  return adj.map((s) => [...s].sort((a, b) => a - b));
}
export const ADJ = buildGraph();

// graph distances (BFS over lanes), capped at 5
const DIST = (() => {
  const n = WORLDS.length;
  const out = [];
  for (let s = 0; s < n; s++) {
    const d = new Array(n).fill(9); d[s] = 0;
    const q = [s];
    while (q.length) {
      const u = q.shift();
      for (const v of ADJ[u]) if (d[v] === 9) { d[v] = d[u] + 1; q.push(v); }
    }
    out.push(d.map((x) => Math.min(x, 5)));
  }
  return out;
})();
export const dist = (a, b) => DIST[a][b];

export const idx = (name) => WORLDS.findIndex((w) => w.name === name);
export const KEYSTONE = idx('The Keystone');
export const HOME_US = idx('Marlowe Prime');
export const HOME_THEM = idx('Virelai Deep');

// ---- state ---------------------------------------------------------------
export function createState(seed = 7) {
  const rng = mulberry32(seed);
  const st = {
    seed, rng,
    time: 0, day: 1,
    owner: WORLDS.map((w) => (w.home ? w.home : 0)),       // 0 unwritten, 1 Marlowe, 2 Virelai
    strength: WORLDS.map((w) => (w.home ? 3 : 0)),          // fortification 0..3
    sounded: WORLDS.map(() => false),
    cut: WORLDS.map(() => false),                           // starved off from home
    ship: { at: HOME_US, course: [], leg: 0, t: 0, x: WORLDS[HOME_US].x, y: WORLDS[HOME_US].y },
    fuel: START.fuel, hull: 100, credits: START.credits,
    hold: {}, holdN: 0,
    fittings: {},
    contracts: CONTRACTS.map((c) => ({ ...c, done: false })),
    letters: 0, // trade-a-system letters of credit, payable at any port
    log: [],
    rivalIn: START.rivalPeriod * 0.6,
    rivalClaims: [], // {name, day}
    claimsMade: 0,
    phase: 'play', // play | won | lost
    endLine: '',
    event: null,
    cutSeen: false,
    channel: null, // {kind, at, t, need}
    selected: HOME_US,
    saves: [null, null, null],
    score: 0,
    gateNote: '',
  };
  st.sounded[HOME_US] = true;
  logLine(st, 'The Lattice is unwritten. Virelai writes too.');
  logLine(st, 'Claim worlds on lanes from our gold. Hold 60% to sound the Concord.');
  return st;
}

export function logLine(st, s) {
  st.log.unshift(s);
  if (st.log.length > 5) st.log.length = 5;
}

// ---- influence & territory ----------------------------------------------
export function influence(st) {
  const n = WORLDS.length;
  const g = new Array(n).fill(0), c = new Array(n).fill(0);
  for (let u = 0; u < n; u++) {
    if (!st.owner[u]) continue;
    const w = 2.4 + 0.5 * st.strength[u];
    for (let v = 0; v < n; v++) {
      const add = w / (1 + DIST[u][v]);
      if (st.owner[u] === 1) g[v] += add; else c[v] += add;
    }
  }
  let gs = 0, cs = 0;
  for (let v = 0; v < n; v++) { gs += g[v] / (g[v] + c[v] + 0.6); cs += c[v] / (g[v] + c[v] + 0.6); }
  return { g, c, gold: gs / n, crimson: cs / n, unwritten: Math.max(0, 1 - gs / n - cs / n) };
}

// worlds a side holds that can still trace a lane home without crossing
// enemy-held worlds; the rest are cut off and starving.
export function connectivity(st, side) {
  const home = side === 1 ? HOME_US : HOME_THEM;
  const seen = new Set([home]);
  const q = [home];
  while (q.length) {
    const u = q.shift();
    for (const v of ADJ[u]) {
      if (seen.has(v)) continue;
      if (st.owner[v] !== 0 && st.owner[v] !== side) continue;
      seen.add(v); q.push(v);
    }
  }
  return seen;
}

export function refreshCutPub(st) { refreshCut(st); }
function refreshCut(st) {
  for (const side of [1, 2]) {
    const seen = connectivity(st, side);
    for (let i = 0; i < WORLDS.length; i++) {
      if (st.owner[i] === side) st.cut[i] = !seen.has(i);
    }
  }
}

// starvation: on every Virelai move, cut-off worlds of BOTH houses lose a
// point of strength; at zero the claim starves off the board entirely.
function starve(st) {
  refreshCut(st);
  for (let i = 0; i < WORLDS.length; i++) {
    if (st.owner[i] && st.cut[i]) {
      st.strength[i] -= 1;
      if (st.strength[i] <= 0) {
        const was = st.owner[i];
        st.owner[i] = 0; st.strength[i] = 0; st.cut[i] = false;
        logLine(st, `${WORLDS[i].name} starved off the board — ${was === 1 ? 'our' : 'their'} claim is unwritten.`);
      } else {
        logLine(st, `${WORLDS[i].name} is cut off and starving (${st.strength[i]} left).`);
      }
    }
  }
}

// ---- helpers --------------------------------------------------------------
export const holdCount = (st) => Object.values(st.hold).reduce((a, b) => a + b, 0);
export function addGood(st, good, n) {
  st.hold[good] = (st.hold[good] || 0) + n;
  st.holdN = holdCount(st);
}
export function adjacentToSide(st, i, side) {
  return ADJ[i].some((j) => st.owner[j] === side);
}
export function claimCost(st) { return START.claimCost - (st.fittings.kit ? 15 : 0); }
export function laneFuel(st) { return st.fittings.compass ? 1 : 2; }

export function pathTo(st, target) {
  const from = st.ship.at;
  if (from === target) return [];
  const prev = new Map([[from, -1]]);
  const q = [from];
  while (q.length) {
    const u = q.shift();
    for (const v of ADJ[u]) if (!prev.has(v)) { prev.set(v, u); q.push(v); }
  }
  if (!prev.has(target)) return null;
  const path = [];
  for (let u = target; u !== from; u = prev.get(u)) path.unshift(u);
  return path;
}

// ---- the captain's verbs ---------------------------------------------------
export function sailTo(st, target) {
  if (st.phase !== 'play' || st.event || st.channel) return false;
  const path = pathTo(st, target);
  if (!path || !path.length) return false;
  const cost = path.length * laneFuel(st);
  if (st.fuel < cost) { logLine(st, `Not enough fuel for that course (${cost} needed).`); return false; }
  st.fuel -= cost;
  st.ship.course = path; st.ship.leg = 0; st.ship.t = 0;
  st.selected = target;
  return true;
}

export function sound(st) {
  const at = st.ship.at;
  if (st.sounded[at]) return false;
  st.sounded[at] = true;
  logLine(st, `Sounded ${WORLDS[at].name} — ${WORLDS[at].epithet}.`);
  st.score += 15;
  return true;
}

export function canClaim(st, i) {
  return st.owner[i] === 0 && adjacentToSide(st, i, 1) && st.credits >= claimCost(st) && st.fuel >= START.claimFuel;
}

export function claim(st, i) {
  if (!canClaim(st, i)) return false;
  st.credits -= claimCost(st); st.fuel -= START.claimFuel;
  st.owner[i] = 1; st.strength[i] = 1; st.claimsMade++;
  st.score += 120;
  logLine(st, `Claimed ${WORLDS[i].name} for Marlowe. The gold spreads.`);
  refreshCut(st);
  contractCheck(st);
  return true;
}

export function fortify(st, i) {
  if (st.owner[i] !== 1 || st.strength[i] >= 3 || st.credits < START.fortifyCost) return false;
  st.credits -= START.fortifyCost; st.strength[i] += 1;
  logLine(st, `${WORLDS[i].name} fortified (strength ${st.strength[i]}). It will starve slower.`);
  return true;
}

export function work(st) {
  const at = st.ship.at;
  const cls = CLASSES[WORLDS[at].cls];
  if (!cls.good) return false;
  if (st.holdN >= START.holdMax) { logLine(st, 'The hold is full. Sell at a port.'); return false; }
  const n = 1 + (st.fittings.amp ? 1 : 0) + (st.rng() < 0.35 ? 1 : 0);
  addGood(st, cls.good, n);
  logLine(st, `${cls.verb} at ${WORLDS[at].name}: +${n} ${cls.good}.`);
  if (WORLDS[at].cls === 'storm' && !st.fittings.ballast && st.rng() < 0.3) {
    st.hull -= 6; logLine(st, 'The storm bites the hull (−6).');
  }
  st.score += 10;
  return true;
}

// ---- ports -----------------------------------------------------------------
export function sellAll(st) {
  let total = 0;
  for (const [good, n] of Object.entries(st.hold)) {
    const price = Object.values(CLASSES).find((c) => c.good === good)?.price || 10;
    total += price * n;
  }
  if (st.letters) { total += st.letters; st.letters = 0; }
  st.hold = {}; st.holdN = 0;
  if (total) { st.credits += total; logLine(st, `Sold the hold at ${WORLDS[st.ship.at].name}: +${total} cr.`); }
  contractCheck(st);
  return total;
}
export function buyFuel(st) {
  const want = START.fuelMax - st.fuel;
  const afford = Math.floor(st.credits / START.fuelPrice);
  const n = Math.min(want, afford);
  if (n <= 0) return false;
  st.fuel += n; st.credits -= n * START.fuelPrice;
  logLine(st, `Took on ${n} fuel.`);
  return true;
}
export function repair(st) {
  const want = (st.fittings.ballast ? 120 : 100) - st.hull;
  const afford = Math.floor(st.credits / START.repairPrice);
  const n = Math.min(want, afford);
  if (n <= 0) return false;
  st.hull += n; st.credits -= n * START.repairPrice;
  logLine(st, `Repairs: hull to ${st.hull}.`);
  return true;
}
export function buyFitting(st, id) {
  const f = FITTINGS_BY_ID[id];
  if (!f || st.fittings[id] || st.credits < f.price) return false;
  st.credits -= f.price; st.fittings[id] = true;
  if (id === 'ballast') st.hull += 20;
  logLine(st, `Fitted: ${f.name}.`);
  return true;
}
import { FITTINGS } from './config.js';
export const FITTINGS_BY_ID = Object.fromEntries(FITTINGS.map((f) => [f.id, f]));

// ---- contracts ---------------------------------------------------------------
export function contractCheck(st) {
  for (const c of st.contracts) {
    if (c.done) continue;
    if (c.need.ring) {
      const held = ADJ[KEYSTONE].filter((j) => st.owner[j] === 1).length + (st.owner[KEYSTONE] === 1 ? 1 : 0);
      if (held >= c.need.ring) payContract(st, c);
    }
  }
}
export function deliverCheck(st) {
  // called at a port: deliveries complete if the goods are in the hold
  const atName = WORLDS[st.ship.at].name;
  for (const c of st.contracts) {
    if (c.done || !c.need.good) continue;
    if (c.need.at === atName && (st.hold[c.need.good] || 0) >= c.need.n) {
      st.hold[c.need.good] -= c.need.n; st.holdN = holdCount(st);
      payContract(st, c);
    }
  }
}
function payContract(st, c) {
  c.done = true; st.credits += c.reward; st.score += 150;
  logLine(st, `Contract kept: ${c.title} (+${c.reward} cr).`);
}

// ---- House Virelai, on its clock ----------------------------------------------
export function rivalTick(st) {
  if (st.phase !== 'play') return;
  starve(st);
  refreshCut(st);
  // their move: the unwritten world on their frontier worth the most swing
  let best = -1, bestScore = -1;
  for (let i = 0; i < WORLDS.length; i++) {
    if (st.owner[i] !== 0 || !adjacentToSide(st, i, 2)) continue;
    let s = 1 + ADJ[i].filter((j) => st.owner[j] === 1).length * 1.6; // cutting toward us pays
    if (i === KEYSTONE) s += 1.2;
    if (st.cut[i]) s -= 2;
    s += st.rng() * 0.4;
    if (s > bestScore) { bestScore = s; best = i; }
  }
  if (best >= 0 && st.rng() < 0.85) {
    st.owner[best] = 2; st.strength[best] = 1;
    st.rivalClaims.unshift({ name: WORLDS[best].name, day: st.day });
    if (st.rivalClaims.length > 3) st.rivalClaims.length = 3;
    logLine(st, `Virelai claimed ${WORLDS[best].name}. The crimson spreads.`);
    maybeCutEvent(st, best);
  } else {
    // otherwise they fortify their weakest frontier world
    let weak = -1, ws = 9;
    for (let i = 0; i < WORLDS.length; i++) {
      if (st.owner[i] === 2 && adjacentToSide(st, i, 1) && st.strength[i] < ws) { ws = st.strength[i]; weak = i; }
    }
    if (weak >= 0 && st.strength[weak] < 3) {
      st.strength[weak] += 1;
      logLine(st, `Virelai fortified ${WORLDS[weak].name}.`);
    }
  }
  refreshCut(st);
  checkEnd(st);
}

// the focal decision: the first time the frontier is cut, the board offers
// the captain three priced answers.
function maybeCutEvent(st, claimedIdx) {
  if (st.cutSeen || st.event) return;
  const frontier = WORLDS.findIndex((w, i) => st.owner[i] === 1 && adjacentToSide(st, i, 2));
  const deep = WORLDS.findIndex((w, i) => st.owner[i] === 0 && adjacentToSide(st, i, 2) && !adjacentToSide(st, i, 1));
  if (frontier < 0) return;
  st.cutSeen = true;
  st.event = {
    kind: 'cut',
    at: claimedIdx,
    frontier,
    deep: deep >= 0 ? deep : claimedIdx,
    give: frontier,
  };
  st.deepTarget = st.event.deep;
}

// ---- the Concord gate & endings ---------------------------------------------
export function soundConcord(st) {
  if (st.ship.at !== KEYSTONE) return false;
  const sh = influence(st);
  if (sh.gold < START.winShare) {
    st.gateNote = `The Concord will not sound at ${(sh.gold * 100).toFixed(0)}% — the Lattice must be 60% gold.`;
    logLine(st, st.gateNote);
    return false;
  }
  st.phase = 'won';
  st.endLine = 'The Concord sounds over a golden Lattice.';
  st.score += 1000 + st.credits + st.hull * 4;
  return true;
}

export function checkEnd(st) {
  if (st.phase !== 'play') return;
  const sh = influence(st);
  if (st.owner[HOME_THEM] === 1) {
    st.phase = 'won'; st.endLine = 'Virelai Deep flies Marlowe colours. The Demesne is ours.';
    st.score += 1200; return;
  }
  if (st.owner[HOME_US] === 2) {
    st.phase = 'lost'; st.endLine = 'Marlowe Prime flies Virelai colours.'; return;
  }
  if (sh.crimson >= START.winShare) {
    st.phase = 'lost'; st.endLine = 'The Lattice writes Virelai — sixty percent crimson.'; return;
  }
  if (st.hull <= 0) { st.phase = 'lost'; st.endLine = 'The Second Deed comes apart in the lanes.'; return; }
  if (st.fuel <= 0 && WORLDS[st.ship.at].cls !== 'port' && st.holdN === 0 && st.credits < START.fuelPrice) {
    st.phase = 'lost'; st.endLine = 'Adrift and dry, with nothing left to sell.'; return;
  }
}

// ---- the frame step -------------------------------------------------------------
export function step(st, dt) {
  if (st.phase !== 'play') return;
  st.time += dt;
  st.day = 1 + Math.floor(st.time / 90);
  // ship travel along its course
  const sh = st.ship;
  if (sh.course.length) {
    sh.t += dt / 0.85;
    const from = WORLDS[sh.leg === 0 ? sh.at : sh.course[sh.leg - 1]];
    const to = WORLDS[sh.course[sh.leg]];
    const t = Math.min(1, sh.t);
    sh.x = from.x + (to.x - from.x) * t;
    sh.y = from.y + (to.y - from.y) * t;
    if (sh.t >= 1) {
      sh.at = sh.course[sh.leg]; sh.leg++; sh.t = 0;
      if (sh.leg >= sh.course.length) { sh.course = []; sh.leg = 0; sh.x = WORLDS[sh.at].x; sh.y = WORLDS[sh.at].y; }
    }
  }
  // channelled verbs (claim / fortify run on a timer so the board breathes)
  if (st.channel) {
    st.channel.t += dt;
    if (st.channel.t >= st.channel.need) {
      const { kind, at } = st.channel;
      st.channel = null;
      if (kind === 'claim') claim(st, at);
      if (kind === 'fortify') fortify(st, at);
    }
  }
  if (!st.event) {
    st.rivalIn -= dt;
    if (st.rivalIn <= 0) { st.rivalIn = START.rivalPeriod; rivalTick(st); }
  }
}
