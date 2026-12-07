// DEMESNE — staged scenes for the screenshots. Each is a real state of the
// game, frozen: the same engine, the same plate, nothing composited.
import { WORLDS } from './config.js';
import { idx, adjacentToSide, addGood, refreshCutPub } from './world.js';

function own(st, name, side, str) {
  const i = idx(name);
  st.owner[i] = side; st.strength[i] = str; st.sounded[i] = true;
}

export function applyShot(st, shot) {
  if (shot === 'cover') {
    // day 4: the gold holds the south-west, the crimson the north-east, and
    // the frontier between them is hatched and hot.
    own(st, 'Marlowe Prime', 1, 3); own(st, 'Tallow Reach', 1, 1);
    own(st, 'Brinemarket', 1, 2); own(st, 'Glassmere', 1, 1);
    own(st, 'Saint Sorrow', 1, 1); own(st, 'The Pale Quarry', 1, 1);
    own(st, 'Virelai Deep', 2, 3); own(st, 'Iron Psalm', 2, 1);
    own(st, 'Pyre Anvil', 2, 1); own(st, 'The Long Furrow', 2, 2);
    own(st, 'Cantor’s Rest', 2, 1);
    for (const n of ['The Keystone', 'The Weir', 'Hallowgate', 'Fathom Nine', 'Ossuary Field']) st.sounded[idx(n)] = true;
    st.ship.at = idx('Hallowgate');
    // caught mid-lane on the plotted course to The Keystone
    st.ship.x = WORLDS[st.ship.at].x + (WORLDS[idx('The Keystone')].x - WORLDS[st.ship.at].x) * 0.38;
    st.ship.y = WORLDS[st.ship.at].y + (WORLDS[idx('The Keystone')].y - WORLDS[st.ship.at].y) * 0.38;
    st.ship.course = [idx('The Keystone')]; st.ship.leg = 0; st.ship.t = 0.38;
    st.selected = idx('The Keystone');
    st.credits = 340; st.fuel = 41; st.hull = 88; st.day = 4; st.time = 300; st.score = 1240;
    st.claimsMade = 5;
    addGood(st, 'sable grain', 2); addGood(st, 'sorrow ice', 1);
    st.rivalClaims = [
      { name: 'The Long Furrow', day: 4 },
      { name: 'Pyre Anvil', day: 3 },
      { name: 'Cantor’s Rest', day: 2 },
    ];
    st.rivalIn = 12;
    st.log = [
      'Virelai claimed The Long Furrow. The crimson spreads.',
      'Claimed The Pale Quarry for Marlowe. The gold spreads.',
      'HARVEST at Sable Orchard: +2 sable grain.',
      'Sounded The Keystone — where the Concord sounds.',
    ];
    // the focal decision, staged exactly as the engine raises it
    let frontier = WORLDS.findIndex((w, i) => st.owner[i] === 1 && adjacentToSide(st, i, 2));
    if (frontier < 0) frontier = idx('Brinemarket'); // the market world is the frontier's heart
    const deep = idx('Widow’s Tithe');
    st.event = { kind: 'cut', at: idx('The Long Furrow'), frontier, deep, give: frontier };
    st.deepTarget = deep;
    st.cutSeen = true;
    refreshCutPub(st);
  } else if (shot === 'flight') {
    own(st, 'Marlowe Prime', 1, 3); own(st, 'Tallow Reach', 1, 1); own(st, 'Brinemarket', 1, 1);
    own(st, 'Virelai Deep', 2, 3); own(st, 'Iron Psalm', 2, 1);
    st.sounded[idx('Hallowgate')] = true; st.sounded[idx('Glassmere')] = true;
    const from = idx('Brinemarket'), to = idx('Hallowgate');
    st.ship.at = from; st.ship.course = [to]; st.ship.leg = 0; st.ship.t = 0.45;
    st.ship.x = WORLDS[from].x + (WORLDS[to].x - WORLDS[from].x) * 0.45;
    st.ship.y = WORLDS[from].y + (WORLDS[to].y - WORLDS[from].y) * 0.45;
    st.selected = to; st.day = 2; st.time = 110; st.fuel = 52; st.score = 420;
    st.log = ['Course laid for Hallowgate — 2 fuel.', 'Claimed Tallow Reach for Marlowe.'];
    refreshCutPub(st);
  } else if (shot === 'work') {
    own(st, 'Marlowe Prime', 1, 3); own(st, 'Tallow Reach', 1, 1); own(st, 'Brinemarket', 1, 2);
    own(st, 'Virelai Deep', 2, 3); own(st, 'Iron Psalm', 2, 1); own(st, 'Pyre Anvil', 2, 1);
    st.ship.at = idx('Glassmere');
    st.ship.x = WORLDS[st.ship.at].x; st.ship.y = WORLDS[st.ship.at].y;
    st.selected = st.ship.at;
    st.channel = { kind: 'claim', at: st.ship.at, t: 0.9, need: 1.6 };
    st.credits = 260; st.fuel = 47; st.day = 3; st.time = 200; st.score = 760;
    addGood(st, 'sable grain', 2);
    st.log = ['The claim on Glassmere is being written — hold her steady.', 'Sold the hold at Brinemarket: +96 cr.'];
    refreshCutPub(st);
  } else if (shot === 'dock') {
    own(st, 'Marlowe Prime', 1, 3); own(st, 'Tallow Reach', 1, 1); own(st, 'Brinemarket', 1, 2); own(st, 'Glassmere', 1, 1);
    own(st, 'Virelai Deep', 2, 3); own(st, 'Iron Psalm', 2, 1);
    st.ship.at = idx('Brinemarket');
    st.ship.x = WORLDS[st.ship.at].x; st.ship.y = WORLDS[st.ship.at].y;
    st.selected = st.ship.at;
    st.dockOpen = true; st.fittings.kit = true;
    st.credits = 512; st.fuel = 38; st.hull = 84; st.day = 3; st.time = 210; st.score = 980;
    addGood(st, 'sable grain', 3); addGood(st, 'quarry crystal', 1);
    st.log = ['Docked at Brinemarket. The register is open.'];
    refreshCutPub(st);
  }
}
