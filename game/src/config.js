// DEMESNE — The Claiming of the Hallow Lattice.
// Two houses place claim-stones on the same surveyed lattice. Territory is
// influence: it spreads along the lanes from every world a house holds.
// Hold sixty percent of the Lattice and sound the Concord at the Keystone,
// or starve their home off the board. They are playing the same game.
//
// All fiction, names and numbers below are this game's own.

// World classes: ink colour, the verb that works the world, the good it
// yields and what a port pays for that good.
export const CLASSES = {
  port:     { ink: '#7d5f14', verb: 'DOCK',     good: null,            price: 0,  glyph: 'anchor' },
  ember:    { ink: '#bc4a1c', verb: 'STOKE',    good: 'kiln coke',     price: 26, glyph: 'flame' },
  verdant:  { ink: '#3e7a34', verb: 'HARVEST',  good: 'sable grain',   price: 22, glyph: 'leaf' },
  ice:      { ink: '#2b7ba6', verb: 'CUT',      good: 'sorrow ice',    price: 30, glyph: 'shard' },
  mirror:   { ink: '#7748a3', verb: 'POLISH',   good: 'tithe glass',   price: 34, glyph: 'lens' },
  storm:    { ink: '#42549c', verb: 'REAP',     good: 'storm static',  price: 38, glyph: 'bolt' },
  crystal:  { ink: '#0d8777', verb: 'DELVE',    good: 'quarry crystal', price: 44, glyph: 'prism' },
  derelict: { ink: '#6d573f', verb: 'SALVAGE',  good: 'ossuary relics', price: 48, glyph: 'ruin' },
  shoal:    { ink: '#a05e24', verb: 'DREDGE',   good: 'gilt sand',     price: 18, glyph: 'wave' },
  signal:   { ink: '#a92c5c', verb: 'ATTUNE',   good: 'concord data',  price: 40, glyph: 'bell' },
};

// The 21 worlds of the Hallow Lattice. x/y are plate coordinates on the
// 1280x800 cover; lanes are surveyed between directional neighbours.
export const WORLDS = [
  { name: 'Ossuary Field',  cls: 'derelict', x: 120, y: 175, epithet: 'the first graveyard' },
  { name: 'Vesper Holt',    cls: 'verdant',  x: 280, y: 180, epithet: 'orchards in vacuum' },
  { name: 'Threnody',       cls: 'storm',    x: 450, y: 170, epithet: 'a choir of static' },
  { name: 'Iron Psalm',     cls: 'ember',    x: 605, y: 180, epithet: 'forges that pray' },
  { name: 'Virelai Deep',   cls: 'port',     x: 735, y: 165, epithet: 'their home berth', home: 2 },
  { name: 'The Pale Quarry', cls: 'crystal', x: 110, y: 310, epithet: 'glass in the rock' },
  { name: 'Hallowgate',     cls: 'signal',   x: 265, y: 300, epithet: 'the listening post' },
  { name: 'Cantor’s Rest',  cls: 'derelict', x: 590, y: 300, epithet: 'a singer, buried well' },
  { name: 'Pyre Anvil',     cls: 'storm',    x: 730, y: 305, epithet: 'lightning, banked' },
  { name: 'Tallow Reach',   cls: 'shoal',    x: 105, y: 440, epithet: 'grease-bright shallows' },
  { name: 'Brinemarket',    cls: 'port',     x: 270, y: 450, epithet: 'salt and ledgers' },
  { name: 'The Keystone',   cls: 'signal',   x: 440, y: 440, epithet: 'where the Concord sounds', keystone: true },
  { name: 'The Weir',       cls: 'shoal',    x: 595, y: 445, epithet: 'the frontier dam' },
  { name: 'The Long Furrow', cls: 'verdant', x: 722, y: 462, epithet: 'a field, furrowed deep' },
  { name: 'Glassmere',      cls: 'mirror',   x: 275, y: 560, epithet: 'a lake that answers' },
  { name: 'Sable Orchard',  cls: 'verdant',  x: 440, y: 570, epithet: 'black fruit, sweet rot' },
  { name: 'Fathom Nine',    cls: 'ice',      x: 600, y: 560, epithet: 'nine fathoms of quiet' },
  { name: 'Widow’s Tithe',  cls: 'mirror',   x: 730, y: 585, epithet: 'her tenth, unpaid' },
  { name: 'Marlowe Prime',  cls: 'port',     x: 130, y: 685, epithet: 'our home berth', home: 1 },
  { name: 'Saint Sorrow',   cls: 'ice',      x: 320, y: 690, epithet: 'a saint of the melt' },
  { name: 'Giltwater',      cls: 'shoal',    x: 520, y: 685, epithet: 'gold in the silt' },
];

export const START = {
  fuel: 60, fuelMax: 60, hull: 100, credits: 220, holdMax: 8,
  claimCost: 40, claimFuel: 2, fortifyCost: 30, fuelPrice: 4, repairPrice: 3,
  rivalPeriod: 20, // seconds of ship time between Virelai moves
  winShare: 0.60,
};

export const CONTRACTS = [
  { id: 'grain', title: 'Grain for Brinemarket', need: { good: 'sable grain', n: 3, at: 'Brinemarket' }, reward: 240,
    line: 'Deliver 3 sable grain to Brinemarket.' },
  { id: 'keyring', title: 'The Keystone Ring', need: { ring: 3 }, reward: 320,
    line: 'Hold 3 worlds on lanes from The Keystone.' },
  { id: 'ice', title: 'Ice for the Concord', need: { good: 'sorrow ice', n: 2, at: 'Marlowe Prime' }, reward: 260,
    line: 'Deliver 2 sorrow ice to Marlowe Prime.' },
];

export const FITTINGS = [
  { id: 'kit', name: 'Claimwright’s Kit', price: 260, line: 'Claims cost 15 cr less.' },
  { id: 'ballast', name: 'Deep Ballast', price: 240, line: 'Hull +20, storm work is safe.' },
  { id: 'compass', name: 'Lattice Compass', price: 300, line: 'Every lane costs 1 less fuel.' },
  { id: 'amp', name: 'Concord Amp', price: 280, line: 'Work yields +1 good each time.' },
];

export const HOUSE = {
  us: { name: 'MARLOWE', full: 'House Marlowe', ink: '#a8741a', wash: 'rgba(196,142,32,', ship: 'CSV Second Deed', captain: 'Capt. Ines Halloway' },
  them: { name: 'VIRELAI', full: 'House Virelai', ink: '#a02323', wash: 'rgba(168,38,38,', ship: 'The Long Knife', captain: 'Capt. Sabel Virelai' },
};
