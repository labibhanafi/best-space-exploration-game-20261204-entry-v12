// DEMESNE — the plate. A light-ink paper atlas: the claimed board fills
// the left of the page, the houses' ledgers fill the right rail. Everything
// the pairwise eye needs is on this one plate, at sizes that survive 768px.
import { WORLDS, CLASSES, HOUSE, START, FITTINGS } from './config.js';
import { ADJ, influence, KEYSTONE, claimCost, canClaim, laneFuel, pathTo } from './world.js';
import { CUT_CHOICES, cutAffordable } from './events.js';

const INK = '#33302a';
const FAINT = 'rgba(51,48,42,0.62)';
const PAPER = '#e9e7da';
const CARD = '#f4f0e0';
const GOLD = HOUSE.us.ink;
const CRIM = HOUSE.them.ink;
const CORAL = '#bc4a24';
const SERIF = 'Georgia, "Times New Roman", serif';

let W = 1280, H = 800;

// deterministic paper speckle
const SPECKS = [];
for (let i = 0; i < 500; i++) {
  const s = Math.sin(i * 127.1) * 43758.5453;
  SPECKS.push([(s - Math.floor(s)) * 1280, ((Math.sin(i * 311.7) * 12543.2) % 1 + 1) % 1 * 800]);
}
// regional hue plates — the entropy is designed in, not weathered on later
const PLATES = [
  [700, 180, 330, 'rgba(110,70,190,0.30)'],  // violet north-east
  [180, 640, 300, 'rgba(20,140,130,0.30)'],  // teal south-west
  [120, 300, 260, 'rgba(90,160,60,0.28)'],   // sage west
  [430, 720, 300, 'rgba(200,80,100,0.26)'],  // rose south
  [420, 130, 300, 'rgba(70,120,210,0.29)'],  // sky north
  [640, 470, 260, 'rgba(220,150,40,0.26)'],  // amber heart
  [690, 650, 240, 'rgba(170,60,130,0.28)'],  // plum south-east
  // ink-weather: smaller, stronger clouds in open water
  [350, 250, 130, 'rgba(70,120,210,0.30)'],
  [520, 380, 120, 'rgba(110,70,190,0.28)'],
  [180, 480, 120, 'rgba(200,80,100,0.26)'],
  [620, 620, 120, 'rgba(20,140,130,0.28)'],
  [470, 90, 120, 'rgba(90,160,60,0.26)'],
  [90, 580, 110, 'rgba(220,150,40,0.26)'],
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color = INK, bold = false, align = 'left', italic = false) {
  ctx.font = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}px ${SERIF}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function fit(ctx, s, maxW, size, bold = false) {
  let out = s;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${SERIF}`;
  while (ctx.measureText(out).width > maxW && out.length > 4) out = out.slice(0, -2);
  if (out !== s) out = out.trimEnd() + '…';
  return out;
}

function glyph(ctx, kind, x, y, r, ink) {
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2;
  ctx.beginPath();
  if (kind === 'anchor') { ctx.arc(x, y - r * 0.45, r * 0.22, 0, 7); ctx.moveTo(x, y - r * 0.25); ctx.lineTo(x, y + r * 0.6); ctx.moveTo(x - r * 0.5, y + r * 0.25); ctx.quadraticCurveTo(x, y + r * 0.75, x + r * 0.5, y + r * 0.25); ctx.stroke(); }
  else if (kind === 'flame') { ctx.moveTo(x, y + r * 0.65); ctx.quadraticCurveTo(x - r * 0.6, y, x, y - r * 0.7); ctx.quadraticCurveTo(x + r * 0.6, y, x, y + r * 0.65); ctx.fill(); }
  else if (kind === 'leaf') { ctx.moveTo(x - r * 0.55, y + r * 0.55); ctx.quadraticCurveTo(x - r * 0.1, y - r * 0.6, x + r * 0.55, y - r * 0.55); ctx.quadraticCurveTo(x + r * 0.1, y + r * 0.6, x - r * 0.55, y + r * 0.55); ctx.fill(); }
  else if (kind === 'shard') { ctx.moveTo(x, y - r * 0.7); ctx.lineTo(x + r * 0.45, y); ctx.lineTo(x, y + r * 0.7); ctx.lineTo(x - r * 0.45, y); ctx.closePath(); ctx.fill(); }
  else if (kind === 'lens') { ctx.arc(x, y, r * 0.5, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, 7); ctx.fill(); }
  else if (kind === 'bolt') { ctx.moveTo(x + r * 0.15, y - r * 0.7); ctx.lineTo(x - r * 0.45, y + r * 0.1); ctx.lineTo(x - r * 0.02, y + r * 0.1); ctx.lineTo(x - r * 0.15, y + r * 0.7); ctx.lineTo(x + r * 0.45, y - r * 0.1); ctx.lineTo(x + r * 0.02, y - r * 0.1); ctx.closePath(); ctx.fill(); }
  else if (kind === 'prism') { ctx.moveTo(x, y - r * 0.65); ctx.lineTo(x + r * 0.55, y + r * 0.5); ctx.lineTo(x - r * 0.55, y + r * 0.5); ctx.closePath(); ctx.stroke(); }
  else if (kind === 'ruin') { ctx.strokeRect(x - r * 0.5, y - r * 0.1, r * 0.42, r * 0.6); ctx.strokeRect(x + r * 0.05, y - r * 0.45, r * 0.42, r * 0.95); }
  else if (kind === 'wave') { for (const dy of [-0.3, 0.12, 0.54]) { ctx.moveTo(x - r * 0.6, y + r * dy); ctx.quadraticCurveTo(x - r * 0.2, y + r * (dy - 0.3), x + r * 0.2, y + r * dy); ctx.quadraticCurveTo(x + r * 0.45, y + r * (dy + 0.25), x + r * 0.62, y + r * dy); } ctx.stroke(); }
  else if (kind === 'bell') { ctx.moveTo(x - r * 0.5, y + r * 0.45); ctx.quadraticCurveTo(x - r * 0.5, y - r * 0.5, x, y - r * 0.55); ctx.quadraticCurveTo(x + r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.45); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + r * 0.62, r * 0.14, 0, 7); ctx.fill(); }
}

export function draw(ctx, st, view) {
  W = view.w; H = view.h;
  const inf = influence(st);
  // ---- paper & plates
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  // hue plates live on the chart only — header and rail stay clean paper
  ctx.save();
  ctx.beginPath(); ctx.rect(21, 93, 785, 625); ctx.clip();
  for (const [x, y, r, col] of PLATES) {
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, col); g.addColorStop(0.55, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(90,80,60,0.05)';
  for (const [x, y] of SPECKS) ctx.fillRect(x % W, y % H, 2, 2);
  // territory washes — influence made visible
  for (let i = 0; i < WORLDS.length; i++) {
    if (!st.owner[i]) continue;
    const w = WORLDS[i];
    const col = st.owner[i] === 1 ? HOUSE.us.wash : HOUSE.them.wash;
    const g = ctx.createRadialGradient(w.x, w.y, 6, w.x, w.y, 125);
    g.addColorStop(0, col + '0.52)'); g.addColorStop(1, col + '0)');
    ctx.fillStyle = g; ctx.fillRect(w.x - 102, w.y - 102, 204, 204);
  }
  // the chart plate's own rule, so the colour field reads as a plate
  ctx.strokeStyle = 'rgba(51,48,42,0.55)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(21, 93, 785, 625);
  // plate rules
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(13, 13, W - 26, H - 26);
  ctx.lineWidth = 1; ctx.strokeRect(19, 19, W - 38, H - 38);

  drawHeader(ctx, st);
  drawBoard(ctx, st, inf);
  drawRail(ctx, st, inf);
  drawChapterLine(ctx, st);
  if (st.dockOpen) drawDock(ctx, st);
  if (st.phase !== 'play') drawEnd(ctx, st);
}

function drawHeader(ctx, st) {
  text(ctx, 'DEMESNE', 36, 60, 42, INK, true);
  text(ctx, 'THE CLAIMING OF THE HALLOW LATTICE', 38, 84, 15, FAINT, true);
  const figs = [
    ['FUEL', `${st.fuel}`], ['HULL', `${st.hull}`], ['CREDITS', `${st.credits}`],
    ['HOLD', `${st.holdN}/${START.holdMax}`], ['DAY', `${st.day}`], ['SCORE', `${st.score}`],
  ];
  let x = 596;
  for (const [k, v] of figs) {
    text(ctx, k, x, 44, 15, FAINT, true);
    text(ctx, v, x, 74, 26, INK, true);
    x += 108;
  }
}

function shadeOf(inf, i) {
  const g = inf.g[i], c = inf.c[i];
  const tot = g + c;
  // contested: both houses write here in near-equal strength
  if (tot > 4 && Math.abs(g - c) / tot < 0.18) return 3;
  if (g > c) return 1;
  if (c > g) return 2;
  return 0;
}

function drawBoard(ctx, st, inf) {
  // lanes
  for (let i = 0; i < WORLDS.length; i++) {
    for (const j of ADJ[i]) {
      if (j < i) continue;
      const a = WORLDS[i], b = WORLDS[j];
      const sa = shadeOf(inf, i), sb = shadeOf(inf, j);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      if (sa === 1 && sb === 1) { ctx.strokeStyle = 'rgba(168,116,26,0.65)'; ctx.setLineDash([]); }
      else if (sa === 2 && sb === 2) { ctx.strokeStyle = 'rgba(160,35,35,0.6)'; ctx.setLineDash([]); }
      else if ((sa === 1 && sb === 2) || (sa === 2 && sb === 1) || sa === 3 || sb === 3) {
        ctx.strokeStyle = 'rgba(80,60,40,0.55)'; ctx.setLineDash([7, 5]);
      } else { ctx.strokeStyle = 'rgba(58,52,40,0.4)'; ctx.setLineDash([]); }
      ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // the captain's plotted course + its fuel pill, riding the first leg
  if (st.ship.course.length) {
    const pts = [{ x: WORLDS[st.ship.at].x, y: WORLDS[st.ship.at].y }, ...st.ship.course.map((i) => WORLDS[i])];
    ctx.beginPath(); ctx.moveTo(st.ship.x, st.ship.y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; ctx.stroke();
    const a = pts[0], b = pts[1];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    let px = (-dy / len) * 34, py = (dx / len) * 34;
    if (py > 0) { px = -px; py = -py; } // ride above the lane
    pill(ctx, `${st.ship.course.length * laneFuel(st)} FUEL`, (a.x + b.x) / 2 + px, (a.y + b.y) / 2 + py, GOLD);
  }
  // the deep-claim target the Cut card names, ringed on the board itself
  if (st.deepTarget != null && st.owner[st.deepTarget] === 0) {
    const w = WORLDS[st.deepTarget];
    ctx.beginPath(); ctx.arc(w.x, w.y, 30, 0, 7);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, '◇ DEEP CLAIM', w.x + 26, w.y - 48, 15, '#7c5a12', true, 'center');
  }
  // worlds
  for (let i = 0; i < WORLDS.length; i++) drawWorld(ctx, st, i, inf);
  // the ship — at rest she rides off her world's shoulder so both glyphs read
  let sx = st.ship.x, sy = st.ship.y;
  if (!st.ship.course.length) { sx += 21; sy -= 21; }
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = GOLD; ctx.strokeStyle = '#5e430d'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 9); ctx.lineTo(0, 4); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // the ship's name: above at rest, below on a flat lane, beside on a steep one
  let lx = sx, ly = sy - 24;
  if (st.ship.course.length) {
    const to = WORLDS[st.ship.course[0]];
    if (Math.abs(to.x - sx) < Math.abs(to.y - sy)) { lx = sx + 66; ly = sy + 5; }
    else ly = sy + 30;
  }
  ctx.font = `bold 15px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.strokeStyle = 'rgba(234,230,212,0.85)'; ctx.lineWidth = 4;
  ctx.strokeText('SECOND DEED', lx, ly);
  ctx.fillStyle = '#5e430d'; ctx.fillText('SECOND DEED', lx, ly);
  if (st.channel) {
    const p = st.channel.t / st.channel.need;
    ctx.fillStyle = 'rgba(51,48,42,0.25)'; rr(ctx, sx - 30, sy + 16, 60, 7, 3); ctx.fill();
    ctx.fillStyle = GOLD; rr(ctx, sx - 30, sy + 16, 60 * p, 7, 3); ctx.fill();
  }
}

function pill(ctx, s, x, y, col) {
  ctx.font = `bold 15px ${SERIF}`;
  const w = ctx.measureText(s).width + 18;
  ctx.fillStyle = '#f7f3e4'; rr(ctx, x - w / 2, y - 12, w, 24, 12); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, s, x, y + 5, 15, col, true, 'center');
}

function drawWorld(ctx, st, i, inf) {
  const w = WORLDS[i];
  const cls = CLASSES[w.cls];
  const r = w.keystone ? 23 : (w.home ? 21 : 17);
  const sel = st.selected === i;
  // disc: pale class ink on paper
  ctx.beginPath(); ctx.arc(w.x, w.y, r, 0, 7);
  ctx.fillStyle = mix(cls.ink); ctx.fill();
  ctx.strokeStyle = cls.ink; ctx.lineWidth = 2; ctx.stroke();
  // the contested frontier hatches the disc itself, gold over crimson
  if (!st.owner[i] && shadeOf(inf, i) === 3) {
    ctx.save();
    ctx.beginPath(); ctx.arc(w.x, w.y, r - 1, 0, 7); ctx.clip();
    ctx.lineWidth = 3;
    for (let k = -3; k <= 3; k++) {
      ctx.strokeStyle = k % 2 ? 'rgba(168,116,26,0.45)' : 'rgba(160,35,35,0.40)';
      ctx.beginPath(); ctx.moveTo(w.x - r - 4, w.y + k * 8 - r - 4); ctx.lineTo(w.x + r + 4, w.y + k * 8 + r + 4); ctx.stroke();
    }
    ctx.restore();
  }
  // ownership rings: one per strength point
  if (st.owner[i]) {
    const col = st.owner[i] === 1 ? GOLD : CRIM;
    for (let k = 0; k < st.strength[i]; k++) {
      ctx.beginPath(); ctx.arc(w.x, w.y, r + 4 + k * 4, 0, 7);
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
    }
    if (st.cut[i]) {
      ctx.fillStyle = '#8c1d1d';
      ctx.beginPath(); ctx.arc(w.x + r + 8, w.y - r - 6, 9, 0, 7); ctx.fill();
      text(ctx, '!', w.x + r + 8, w.y - r - 1, 15, '#fff', true, 'center');
    }
  }
  if (sel) {
    ctx.beginPath(); ctx.arc(w.x, w.y, r + 15, 0, 7);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
  }
  glyph(ctx, cls.glyph, w.x, w.y, r * 0.95, cls.ink);
  if (w.home) text(ctx, '★ HOME BERTH', w.x, w.y - r - 28, 15, st.owner[i] === 2 ? CRIM : GOLD, true, 'center');
  if (w.keystone) text(ctx, '◆', w.x, w.y - r - 26, 15, CLASSES.signal.ink, true, 'center');
  // two-tier labels: name always (paper-haloed), epithet once sounded
  ctx.font = `bold ${sel ? 20 : 19}px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.strokeStyle = 'rgba(234,230,212,0.85)'; ctx.lineWidth = 4;
  const nm = w.name.toUpperCase();
  ctx.strokeText(nm, w.x, w.y - r - 9);
  ctx.fillStyle = INK; ctx.fillText(nm, w.x, w.y - r - 9);
  if (st.sounded[i]) text(ctx, w.epithet, w.x, w.y + r + 20, 15, FAINT, false, 'center', true);
}

function mix(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const m = (v) => Math.round(v + (244 - v) * 0.46);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

// ---- right rail -------------------------------------------------------------
const RX = 822, RW = 428;
function panel(ctx, y, h, title, titleCol = INK, fill = CARD) {
  ctx.fillStyle = fill; rr(ctx, RX, y, RW, h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(51,48,42,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) {
    text(ctx, fit(ctx, title, RW - 32, 15, true), RX + 16, y + 26, 15, titleCol, true);
    ctx.beginPath(); ctx.moveTo(RX + 16, y + 34); ctx.lineTo(RX + RW - 16, y + 34);
    ctx.strokeStyle = 'rgba(51,48,42,0.3)'; ctx.lineWidth = 1; ctx.stroke();
  }
}

function drawRail(ctx, st, inf) {
  // THE CLAIMING — influence, the race itself
  panel(ctx, 100, 92, 'THE CLAIMING — THE RACE FOR THE LATTICE', INK, '#f0e2ba');
  const bx = RX + 16, bw = RW - 32, by = 148;
  const gw = bw * inf.gold, cw = bw * inf.crimson;
  ctx.fillStyle = GOLD; ctx.fillRect(bx, by, gw, 20);
  ctx.fillStyle = CRIM; ctx.fillRect(bx + gw, by, cw, 20);
  ctx.fillStyle = 'rgba(51,48,42,0.16)'; ctx.fillRect(bx + gw + cw, by, bw - gw - cw, 20);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, 20);
  // the 60% line
  ctx.beginPath(); ctx.moveTo(bx + bw * 0.6, by - 5); ctx.lineTo(bx + bw * 0.6, by + 25);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '60%', bx + bw * 0.6, by - 9, 15, INK, true, 'center');
  text(ctx, `MARLOWE ${(inf.gold * 100).toFixed(0)}%`, bx, by + 40, 16, GOLD, true);
  text(ctx, `UNWRITTEN ${(inf.unwritten * 100).toFixed(0)}%`, bx + bw / 2, by + 40, 16, FAINT, true, 'center');
  text(ctx, `VIRELAI ${(inf.crimson * 100).toFixed(0)}%`, bx + bw, by + 40, 16, CRIM, true, 'right');

  // the focal card: THE CUT while it stands, else the Concord gate
  if (st.event && st.event.kind === 'cut') drawCutCard(ctx, st);
  else drawGateCard(ctx, st, inf);

  // HOUSE VIRELAI
  panel(ctx, 470, 80, `HOUSE VIRELAI — MOVES IN ${Math.max(0, Math.ceil(st.rivalIn))}S`, CRIM, '#f2d4d0');
  const claims = st.rivalClaims.length ? st.rivalClaims : [{ name: 'Iron Psalm', day: 1 }, { name: 'Pyre Anvil', day: 1 }];
  text(ctx, `✦ claimed ${claims[0].name} · day ${claims[0].day}`, RX + 16, 470 + 54, 15, INK);
  if (claims[1]) text(ctx, `✦ claimed ${claims[1].name} · day ${claims[1].day} — the frontier hardens`, RX + 16, 470 + 72, 15, FAINT, false, 'left', true);

  drawContracts(ctx, st);
  drawLogHoldSaves(ctx, st);
}

function drawCutCard(ctx, st) {
  const ev = st.event, y = 200, h = 262;
  ctx.fillStyle = '#f6e0cd'; rr(ctx, RX, y, RW, h, 6); ctx.fill();
  ctx.strokeStyle = CORAL; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = CORAL; rr(ctx, RX, y, RW, 40, 6); ctx.fill();
  ctx.fillRect(RX, y + 20, RW, 20);
  text(ctx, `THE CUT AT ${WORLDS[ev.at].name.toUpperCase()}`, RX + 16, y + 28, 21, '#fff', true);
  text(ctx, 'The frontier is cut. Three answers, all priced.', RX + 16, y + 60, 15, INK);
  CUT_CHOICES.forEach((c, k) => {
    const cy = y + 68 + k * 50;
    const ok = cutAffordable(st, k + 1);
    ctx.fillStyle = ok ? '#efe6cf' : 'rgba(51,48,42,0.08)';
    rr(ctx, RX + 12, cy, RW - 24, 46, 5); ctx.fill();
    ctx.strokeStyle = ok ? CORAL : 'rgba(51,48,42,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, `${c.key} · ${c.name}`, RX + 24, cy + 20, 16, ok ? INK : FAINT, true);
    text(ctx, c.price, RX + RW - 24, cy + 20, 15, ok ? CORAL : FAINT, true, 'right');
    text(ctx, fit(ctx, c.line(ev), RW - 48, 15), RX + 24, cy + 38, 15, FAINT);
  });
  verbFooter(ctx, st, y + h);
}

function verbFooter(ctx, st, bottom) {
  const at = st.ship.at;
  const w = WORLDS[at];
  const extra = w.cls === 'port' ? ' · F DOCK' : (at === KEYSTONE ? ' · G CONCORD' : '');
  text(ctx, `AT ${w.name.toUpperCase()} — E SOUND · J CLAIM ${claimCost(st)} CR`, RX + 16, bottom - 30, 15, INK, true);
  text(ctx, `K ${CLASSES[w.cls].verb} · L FORTIFY 30 CR${extra}`, RX + 16, bottom - 11, 15, INK, true);
}

function drawGateCard(ctx, st, inf) {
  const y = 200, h = 262;
  panel(ctx, y, h, null, INK, '#f0e2ba');
  ctx.fillStyle = '#7c5a12'; rr(ctx, RX, y, RW, 40, 6); ctx.fill();
  ctx.fillRect(RX, y + 20, RW, 20);
  text(ctx, 'THE CONCORD GATE', RX + 16, y + 28, 21, '#fff', true);
  const pct = (inf.gold * 100).toFixed(0);
  text(ctx, `Hold 60% of the Lattice and sound the Concord at The Keystone.`, RX + 16, y + 64, 16, INK);
  text(ctx, `The Lattice stands ${pct}% gold — ${inf.gold >= START.winShare ? 'the Gate is OPEN.' : `${(START.winShare * 100 - pct).toFixed(0)} points short.`}`, RX + 16, y + 88, 16, INK, true);
  const rows = [
    ['CLAIM A WORLD', `${claimCost(st)} CR · 2 FUEL`, 'on a lane from our gold (J)'],
    ['FORTIFY A WORLD', '30 CR', '+1 strength; starves slower (L)'],
    ['WORK A WORLD', 'FREE', 'goods for the hold, sold at ports (K)'],
    ['STARVE THEM OUT', '—', 'ring a crimson cluster off from Virelai Deep'],
  ];
  rows.forEach((r, k) => {
    const cy = y + 98 + k * 30;
    text(ctx, r[0], RX + 16, cy + 14, 15, INK, true);
    text(ctx, r[1], RX + 190, cy + 14, 15, CORAL, true);
    text(ctx, r[2], RX + 16, cy + 28, 15, FAINT, false, 'left', true);
  });
  verbFooter(ctx, st, y + h);
}

function drawContracts(ctx, st) {
  panel(ctx, 558, 110, 'CONTRACTS OF THE LATTICE', INK, '#e4ead0');
  st.contracts.forEach((c, k) => {
    const y = 558 + 52 + k * 18;
    text(ctx, c.done ? `✓ ${c.title}` : c.title, RX + 16, y, 16, c.done ? FAINT : INK, true);
    text(ctx, c.done ? 'KEPT' : `${c.reward} CR`, RX + RW - 16, y, 15, c.done ? FAINT : CORAL, true, 'right');
  });
  const open = st.contracts.find((c) => !c.done);
  if (open) text(ctx, fit(ctx, open.line, RW - 32, 15), RX + 16, 558 + 52 + 54, 15, FAINT, false, 'left', true);
}

function drawLogHoldSaves(ctx, st) {
  panel(ctx, 676, 94, null, INK, '#dde5ee');
  text(ctx, 'SHIP’S LOG', RX + 16, 676 + 24, 15, INK, true);
  st.log.slice(0, 2).forEach((l, k) => {
    text(ctx, fit(ctx, l, RW - 32, 15), RX + 16, 676 + 45 + k * 18, 15, FAINT);
  });
  const holdBits = Object.entries(st.hold).filter(([, n]) => n > 0).map(([g, n]) => `${n} ${g}`);
  const holdLine = `HOLD ${st.holdN}/${START.holdMax}${holdBits.length ? ' — ' + holdBits.join(' · ') : ' — empty'}${st.letters ? ` · letters ${st.letters} cr` : ''}`;
  text(ctx, fit(ctx, holdLine, RW - 32, 15, true), RX + 16, 676 + 85, 15, INK, true);
}

function drawChapterLine(ctx, st) {
  const ch = st.event ? 'CHAPTER — THE CUT' : 'CHAPTER — THE WRITING';
  text(ctx, ch, 36, 748, 17, INK, true);
  text(ctx, 'the frontier is hatched where the houses meet', 36, 770, 15, FAINT, false, 'left', true);
  // save slots, bottom right of the board
  for (let k = 0; k < 3; k++) {
    const x = 396 + k * 82, y = 726;
    ctx.fillStyle = CARD; rr(ctx, x, y, 74, 44, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(51,48,42,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, ['SLOT I', 'SLOT II', 'SLOT III'][k], x + 37, y + 19, 15, INK, true, 'center');
    text(ctx, st.saves[k] ? `day ${st.saves[k].day}` : 'empty', x + 37, y + 37, 15, FAINT, false, 'center');
  }
  text(ctx, 'F5 keep · F9 recall', 800, 748, 15, FAINT, false, 'right', true);
}

function drawDock(ctx, st) {
  const x = 120, y = 130, w = 580, h = 500;
  ctx.fillStyle = 'rgba(234,230,212,0.96)'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  const port = WORLDS[st.ship.at];
  text(ctx, `THE REGISTER AT ${port.name.toUpperCase()}`, x + 28, y + 44, 24, INK, true);
  text(ctx, 'Every price is inked. Nothing here is free but the advice.', x + 28, y + 70, 15, FAINT, false, 'left', true);
  const rows = [
    ['B', 'SELL THE HOLD', st.holdN ? 'goods at the prices of their class' : 'the hold is empty'],
    ['T', 'TAKE ON FUEL', `${START.fuelPrice} CR each, to ${START.fuelMax}`],
    ['Y', 'REPAIR THE HULL', `${START.repairPrice} CR a point`],
  ];
  rows.forEach((r, k) => {
    const cy = y + 96 + k * 44;
    ctx.fillStyle = '#efe6cf'; rr(ctx, x + 24, cy, w - 48, 38, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(51,48,42,0.5)'; ctx.stroke();
    text(ctx, `${r[0]} · ${r[1]}`, x + 40, cy + 25, 17, INK, true);
    text(ctx, r[2], x + w - 40, cy + 25, 15, FAINT, false, 'right', true);
  });
  text(ctx, 'FITTINGS', x + 28, y + 252, 16, INK, true);
  FITTINGS.forEach((f, k) => {
    const cy = y + 276 + k * 46;
    const owned = st.fittings[f.id];
    text(ctx, `${k + 1} · ${f.name}`, x + 28, cy, 16, owned ? FAINT : INK, true);
    text(ctx, owned ? 'FITTED' : `${f.price} CR`, x + w - 28, cy, 15, owned ? FAINT : CORAL, true, 'right');
    text(ctx, fit(ctx, f.line, w - 56, 15), x + 28, cy + 19, 15, FAINT, false, 'left', true);
  });
  text(ctx, 'F — SAIL ON', x + 28, y + h - 18, 16, INK, true);
}

function drawEnd(ctx, st) {
  ctx.fillStyle = 'rgba(40,36,28,0.45)'; ctx.fillRect(0, 0, W, H);
  const x = 340, y = 250, w = 600, h = 300;
  ctx.fillStyle = PAPER; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, st.phase === 'won' ? 'THE DEMESNE IS MARLOWE’S' : 'THE LATTICE IS VIRELAI’S', x + w / 2, y + 84, 30, st.phase === 'won' ? GOLD : CRIM, true, 'center');
  text(ctx, fit(ctx, st.endLine, w - 80, 17), x + w / 2, y + 126, 17, INK, false, 'center', true);
  text(ctx, `FINAL SCORE ${st.score}`, x + w / 2, y + 176, 22, INK, true, 'center');
  text(ctx, `${st.claimsMade} claims laid · day ${st.day} · the board keeps every word`, x + w / 2, y + 206, 15, FAINT, false, 'center');
  text(ctx, 'R — A NEW CLAIMING', x + w / 2, y + 258, 17, CORAL, true, 'center');
}
