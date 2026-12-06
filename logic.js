// Drop Match Tower — deterministic logic, v7 (ENDLESS levels + power-up items +
// earned specials: a matched group of 4 leaves a directional item behind, a group
// of 5+ leaves a bomb — the match-4/match-5 creation rule from Juice Fresh, the
// Unity match-3 kit the user supplied as reference on 2026-12-03).
// Top: an empty tower that RANDOM BLOCKS RAIN INTO; higher levels rain faster.
// Bottom: match-3 board (drag/tap to swap adjacent blocks, 3+ of a color clears).
// Clears pull the tower's bottom block in the same column down into the board as refill.
// A completely full tower row vanishes. PASS A LEVEL by emptying the tower or reaching
// its target score; levels go on FOREVER (v6, user spec 2026-12-03) — beyond level 5 the
// target keeps rising +600 per level and the rain keeps speeding up to a floor of
// 8 ticks. The game ends only on top-out (loss); there is no final win.
//
// ITEMS (v5): some blocks are power-ups (bomb / left / right / up / down / shuffle).
// An item block is a WILDCARD for matching: any line of 3+ whose non-item blocks share
// one color counts, and every item caught in a match fires its effect — bomb blasts the
// 3x3 around it, directionals sweep their row/column to the edge in that direction,
// shuffle rearranges all blocks on the field. Effects chain into other items. Rain can
// drop items into the tower too, where they fire with the same effects when their row
// clears or another effect reaches them; pulled down to the board they stay items.

export const meta = { id: 'drop-match-tower', minPlayers: 1, maxPlayers: 1, tickRate: 30, serverTick: true };

export const config = {
  W: 9, H: 16,
  cols: 6, boardRows: 6, wellRows: 9,
  colors: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5'],
  levels: [
    { target: 1400, spawn: 30 },
    { target: 2000, spawn: 25 },
    { target: 2600, spawn: 20 },
    { target: 3200, spawn: 16 },
    { target: 3800, spawn: 12 },
  ],
  targetScore: 1400, // level-1 target, kept for HUD compatibility
  beyondTargetStep: 600, // v6 endless: each level past 5 adds this to the target
  beyondSpawnMin: 8, // v6 endless: rain interval floor (ticks) past level 5
  lineScore: 150, cellScore: 10,
  clearPassMinRain: 8, // tower must have received at least this many rain blocks before an empty tower counts as a pass
  itemTypes: ['bomb', 'left', 'right', 'up', 'down', 'shuffle'],
  itemChance: 0.08, // chance a fresh block (board refill or rain) carries an item
  // Endless-mode demonstration route for the fixed seed, precomputed offline (the game
  // is fully deterministic): [tick, x1, z1, x2, z2] per swap; it plays through levels
  // 1-7 and reaches level 8 alive at tick 405 (81 swaps, score
  // 20390). Regenerate + re-verify on any logic change.
  route: [
    [5,3,1,4,1],
    [10,4,1,5,1],
    [15,3,3,3,4],
    [20,0,0,1,0],
    [25,0,1,1,1],
    [30,0,1,1,1],
    [35,0,0,1,0],
    [40,5,1,5,2],
    [45,2,4,3,4],
    [50,0,3,1,3],
    [55,0,2,0,3],
    [60,0,3,1,3],
    [65,2,3,2,4],
    [70,2,0,2,1],
    [75,1,0,1,1],
    [80,1,1,2,1],
    [85,2,0,2,1],
    [90,2,0,2,1],
    [95,0,0,1,0],
    [100,0,0,1,0],
    [105,2,0,2,1],
    [110,0,2,1,2],
    [115,2,1,2,2],
    [120,1,1,2,1],
    [125,3,2,3,3],
    [130,2,0,2,1],
    [135,3,0,3,1],
    [140,1,4,1,5],
    [145,3,2,4,2],
    [150,4,1,5,1],
    [155,3,3,4,3],
    [160,2,4,3,4],
    [165,4,0,4,1],
    [170,1,1,1,2],
    [175,4,3,4,4],
    [180,2,4,2,5],
    [185,0,3,1,3],
    [190,3,0,3,1],
    [195,2,0,2,1],
    [200,1,2,2,2],
    [205,4,4,5,4],
    [210,3,2,3,3],
    [215,1,3,1,4],
    [220,4,4,4,5],
    [225,1,4,1,5],
    [230,2,1,2,2],
    [235,3,1,4,1],
    [240,2,0,3,0],
    [245,0,2,1,2],
    [250,4,2,4,3],
    [255,2,2,3,2],
    [260,3,2,3,3],
    [265,3,1,4,1],
    [270,2,2,2,3],
    [275,0,2,1,2],
    [280,3,1,3,2],
    [285,1,4,1,5],
    [290,2,4,2,5],
    [295,1,0,1,1],
    [300,3,1,3,2],
    [305,1,0,1,1],
    [310,1,1,1,2],
    [315,0,3,1,3],
    [320,0,1,1,1],
    [325,1,2,1,3],
    [330,2,0,2,1],
    [335,1,4,2,4],
    [340,0,1,1,1],
    [345,1,2,1,3],
    [350,3,0,3,1],
    [355,1,1,1,2],
    [360,0,0,0,1],
    [365,1,0,2,0],
    [370,5,2,5,3],
    [375,2,2,3,2],
    [380,0,0,1,0],
    [385,2,0,2,1],
    [390,2,1,2,2],
    [395,0,0,0,1],
    [400,1,3,1,4],
    [405,5,4,5,5],
  ],
};

// Level parameters: the first five levels use the table; beyond that the game is
// endless — target = 3800 + (level-5)*600, spawn interval shrinks 12,11,10,9 then
// holds at the 8-tick floor.
export function levelFor(level) {
  if (level <= config.levels.length) return config.levels[level - 1];
  const past = level - config.levels.length, last = config.levels[config.levels.length - 1];
  return { target: last.target + past * config.beyondTargetStep, spawn: Math.max(config.beyondSpawnMin, last.spawn - past) };
}

function rngNext(state) {
  state.rngState = (Math.imul(state.rngState, 1664525) + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}
const rngInt = (state, n) => Math.floor(rngNext(state) * n);
const rngColor = state => rngInt(state, config.colors.length);
const rngItem = state => (rngNext(state) < config.itemChance ? config.itemTypes[rngInt(state, config.itemTypes.length)] : null);

// ---- Wildcard-aware matching -------------------------------------------------
// A run through a cell: expand both ways while cells are items (wild) or share the
// run's anchor color (the first non-item color met). 3+ cells = a match. Cells are
// integer keys (x + z*16) — string keys and per-call array churn in this hot path
// were eating most of the GameRuntime 50 ms budget during route generation.
function wildRunInto(b, it, x, z, dx, dz, out) {
  // Collect the maximal segment in each direction (items are wild; a segment stops
  // at the first cell that is neither wild nor its own first color).
  const segs = [];
  for (const sgn of [1, -1]) {
    const seg = [];
    let col = -1, cx = x + dx * sgn, cz = z + dz * sgn;
    while (cx >= 0 && cz >= 0 && cx < config.cols && cz < config.boardRows && b[cz][cx] != null) {
      const isItem = !!it[cz][cx];
      if (!isItem && col !== -1 && b[cz][cx] !== col) break;
      if (!isItem && col === -1) col = b[cz][cx];
      seg.push(cx + cz * 16); cx += dx * sgn; cz += dz * sgn;
    }
    segs.push({ seg, col });
  }
  // An item between two different colors anchors a valid run on EITHER side, so try
  // every anchor on offer (own color, each side's color, or all-wild) and union the
  // runs of 3+. (Committing to the first anchor met misses e.g. 2,2,item downwards.)
  const base = out.length;
  const anchors = new Set();
  if (!it[z][x]) anchors.add(b[z][x]); // a plain block anchors only its own color
  else for (const s of segs) if (s.col !== -1) anchors.add(s.col); // an item may anchor either side's color
  if (!anchors.size) anchors.add(-1);
  for (const anchor of anchors) {
    const run = [x + z * 16];
    for (const { seg } of segs) for (const k of seg) {
      const kx = k % 16, kz = (k / 16) | 0;
      if (it[kz][kx] || b[kz][kx] === anchor) run.push(k); else break;
    }
    if (run.length >= 3) for (const k of run) if (!out.includes(k)) out.push(k);
  }
  return out.length - base;
}
const _scratch = []; // shared run buffer (matching is never re-entered mid-call)
function matchKeysThrough(b, it, x, z, out, tmp = _scratch) {
  if (b[z][x] == null) return out;
  for (const [dx, dz] of [[1, 0], [0, 1]]) {
    tmp.length = 0;
    wildRunInto(b, it, x, z, dx, dz, tmp); // already unions only runs of 3+
    for (const k of tmp) if (!out.includes(k)) out.push(k);
  }
  return out;
}
function cellMatchSet(b, it, x, z) {
  return new Set(matchKeysThrough(b, it, x, z, []));
}
const _fmSet = new Set(), _fmKeys = [];
export function findMatches(b, it) {
  _fmSet.clear();
  for (let z = 0; z < config.boardRows; z++) for (let x = 0; x < config.cols; x++) {
    _fmKeys.length = 0;
    matchKeysThrough(b, it, x, z, _fmKeys);
    for (const k of _fmKeys) _fmSet.add(k);
  }
  return [..._fmSet].map(k => [k % 16, (k / 16) | 0]);
}

function swappedGrids(b, it, x1, z1, x2, z2) {
  const cb = b.map(r => r.slice()), ci = it.map(r => r.slice());
  const t = cb[z1][x1]; cb[z1][x1] = cb[z2][x2]; cb[z2][x2] = t;
  const u = ci[z1][x1]; ci[z1][x1] = ci[z2][x2]; ci[z2][x2] = u;
  return [cb, ci];
}
// Swap two cells in place, run fn, swap back. The pilot evaluates ~60 swaps per move;
// copying both grids per candidate was eating most of the GameRuntime 50 ms budget.
function withSwapped(b, it, x1, z1, x2, z2, fn) {
  const t = b[z1][x1]; b[z1][x1] = b[z2][x2]; b[z2][x2] = t;
  const u = it[z1][x1]; it[z1][x1] = it[z2][x2]; it[z2][x2] = u;
  const r = fn();
  const t2 = b[z1][x1]; b[z1][x1] = b[z2][x2]; b[z2][x2] = t2;
  const u2 = it[z1][x1]; it[z1][x1] = it[z2][x2]; it[z2][x2] = u2;
  return r;
}
export function swapMakesMatch(b, it, x1, z1, x2, z2) {
  if (x2 < 0 || z2 < 0 || x2 >= config.cols || z2 >= config.boardRows) return false;
  if (Math.abs(x1 - x2) + Math.abs(z1 - z2) !== 1) return false;
  return withSwapped(b, it, x1, z1, x2, z2, () => cellMatchSet(b, it, x1, z1).size > 0 || cellMatchSet(b, it, x2, z2).size > 0);
}
export function findSwap(b, it) {
  for (let z = 0; z < config.boardRows; z++) for (let x = 0; x < config.cols; x++)
    for (const [dx, dz] of [[1, 0], [0, 1]]) if (swapMakesMatch(b, it, x, z, x + dx, z + dz)) return { x1: x, z1: z, x2: x + dx, z2: z + dz };
  return null;
}

function genBoard(state) {
  const { cols, boardRows } = config;
  let b = null;
  const emptyItems = () => Array.from({ length: boardRows }, () => Array(cols).fill(null));
  for (let attempt = 0; attempt < 60; attempt++) {
    b = [];
    for (let z = 0; z < boardRows; z++) { b.push([]); for (let x = 0; x < cols; x++) {
      let c; do { c = rngColor(state); } while ((x >= 2 && b[z][x - 1] === c && b[z][x - 2] === c) || (z >= 2 && b[z - 1][x] === c && b[z - 2][x] === c));
      b[z].push(c);
    } }
    if (findSwap(b, emptyItems())) return b;
  }
  return b;
}

export function wellHeight(state, col) {
  let h = 0; for (let r = 0; r < config.wellRows; r++) if (state.well[r][col] != null) h++;
  return h;
}
export function wellMax(state) { let m = 0; for (let x = 0; x < config.cols; x++) m = Math.max(m, wellHeight(state, x)); return m; }
export function wellCount(state) { let n = 0; for (const row of state.well) for (const c of row) if (c != null) n++; return n; }

function towerPush(state, col, color, item) {
  const h = wellHeight(state, col);
  if (h >= config.wellRows) return false;
  state.well[config.wellRows - 1 - h][col] = color;
  state.wellItems[config.wellRows - 1 - h][col] = item;
  return true;
}
// Pull the tower column's BOTTOM block (and its item) down. Null when empty.
function towerPull(state, col) {
  for (let r = config.wellRows - 1; r >= 0; r--) {
    if (state.well[r][col] != null) {
      const out = { c: state.well[r][col], it: state.wellItems[r][col] };
      for (let rr = r; rr > 0; rr--) { state.well[rr][col] = state.well[rr - 1][col]; state.wellItems[rr][col] = state.wellItems[rr - 1][col]; }
      state.well[0][col] = null; state.wellItems[0][col] = null;
      return out;
    }
  }
  return null;
}
function compactTower(state) {
  const { cols, wellRows } = config;
  for (let x = 0; x < cols; x++) {
    const stack = [];
    for (let r = wellRows - 1; r >= 0; r--) if (state.well[r][x] != null) stack.push({ c: state.well[r][x], it: state.wellItems[r][x] });
    for (let r = wellRows - 1, i = 0; r >= 0; r--, i++) {
      const cell = stack[i] || { c: null, it: null };
      state.well[r][x] = cell.c; state.wellItems[r][x] = cell.it;
    }
  }
}

// Cells an item effect destroys, on a W x H grid (item cell itself excluded — it is
// already being consumed). 'up' means toward row 0.
function effectTargets(x, z, W, H, type) {
  const out = [];
  if (type === 'bomb') { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const cx = x + dx, cz = z + dz; if ((dx || dz) && cx >= 0 && cz >= 0 && cx < W && cz < H) out.push([cx, cz]); } }
  else if (type === 'left') { for (let cx = x - 1; cx >= 0; cx--) out.push([cx, z]); }
  else if (type === 'right') { for (let cx = x + 1; cx < W; cx++) out.push([cx, z]); }
  else if (type === 'up') { for (let cz = z - 1; cz >= 0; cz--) out.push([x, cz]); }
  else if (type === 'down') { for (let cz = z + 1; cz < H; cz++) out.push([x, cz]); }
  return out;
}

// Fire items inside the tower: origins are [x, r, type] triples whose own cells are
// already consumed. Effects destroy tower cells (items among them chain), shuffle
// rearranges the tower, then columns compact. Returns cells destroyed by effects.
function fireTowerItems(state, emit, origins) {
  const { cols, wellRows } = config;
  const destroy = new Set(), queue = origins.map(([x, r, t]) => ({ x, z: r, t })), fired = new Set();
  let score = 0, shuffle = false;
  while (queue.length && fired.size < 20) {
    const { x, z, t } = queue.shift(), key = x + ',' + z;
    if (fired.has(key)) continue; fired.add(key);
    emit({ kind: 'item', item: t, zone: 'well', x, z });
    if (t === 'shuffle') { shuffle = true; continue; }
    for (const [tx, tz] of effectTargets(x, z, cols, wellRows, t)) {
      const tk = tx + ',' + tz;
      if (destroy.has(tk) || state.well[tz][tx] == null) continue;
      destroy.add(tk); score += config.cellScore;
      const chained = state.wellItems[tz][tx];
      if (chained) queue.push({ x: tx, z: tz, t: chained });
    }
  }
  for (const key of destroy) { const [x, r] = key.split(',').map(Number); state.well[r][x] = null; state.wellItems[r][x] = null; }
  if (shuffle) {
    const cells = [];
    for (let r = 0; r < wellRows; r++) for (let x = 0; x < cols; x++) if (state.well[r][x] != null) cells.push({ c: state.well[r][x], it: state.wellItems[r][x] });
    for (let i = cells.length - 1; i > 0; i--) { const j = rngInt(state, i + 1); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    let i = 0;
    for (let r = 0; r < wellRows; r++) for (let x = 0; x < cols; x++) if (state.well[r][x] != null) { state.well[r][x] = cells[i].c; state.wellItems[r][x] = cells[i].it; i++; }
  }
  if (destroy.size || shuffle) compactTower(state);
  addScore(state, score);
  return destroy.size;
}

function clearFullWellRows(state, emit) {
  const { cols, wellRows } = config, w = state.well;
  let cleared = 0; const clearedRows = [];
  for (let guard = 0; guard < 14; guard++) {
    let fullRow = -1;
    for (let r = wellRows - 1; r >= 0; r--) if (w[r].every(c => c != null)) { fullRow = r; break; }
    if (fullRow === -1) break;
    const rowItems = [];
    for (let x = 0; x < cols; x++) if (state.wellItems[fullRow][x]) rowItems.push([x, fullRow, state.wellItems[fullRow][x]]);
    if (rowItems.length) {
      fireTowerItems(state, emit, rowItems);
      // The fired items are consumed even when their blasts break the row.
      for (const [x, r] of rowItems) { w[r][x] = null; state.wellItems[r][x] = null; }
      compactTower(state);
      if (!w[fullRow].every(c => c != null)) continue; // row no longer full — no line clear
    }
    cleared++; clearedRows.push(fullRow);
    for (let x = 0; x < cols; x++) {
      for (let rr = fullRow; rr > 0; rr--) { w[rr][x] = w[rr - 1][x]; state.wellItems[rr][x] = state.wellItems[rr - 1][x]; }
      w[0][x] = null; state.wellItems[0][x] = null;
    }
  }
  if (cleared) { addScore(state, cleared * config.lineScore); emit({ kind: 'line', lines: cleared, rows: clearedRows }); }
  return cleared;
}

function addScore(state, pts) { state.score += pts; state.levelScore += pts; }

function passLevel(state, emit, how) {
  // Endless (v6): passing a level NEVER ends the game — just advance, forever.
  state.level++;
  state.levelScore = 0;
  state.rained = 0;
  state.spawnIn = levelFor(state.level).spawn;
  emit({ kind: 'level', level: state.level, how });
}

function checkPass(state, emit) {
  if (state.result) return;
  const lv = levelFor(state.level);
  if (state.levelScore >= lv.target) return passLevel(state, emit, 'score');
  if (state.rained >= config.clearPassMinRain && wellCount(state) === 0) return passLevel(state, emit, 'clear');
}

// Connected groups (4-connectivity) inside a matched-cell list: a straight run of
// 4 is one group of 4, an L/T cross is one group of 5+, two separate 3-runs are
// two groups of 3. Earned-special creation (below) is per group.
function matchedGroups(cells) {
  const set = new Set(cells.map(([x, z]) => x + ',' + z)), groups = [];
  for (const [x, z] of cells) {
    if (!set.has(x + ',' + z)) continue;
    const group = [], queue = [[x, z]];
    set.delete(x + ',' + z);
    while (queue.length) {
      const [cx, cz] = queue.pop(); group.push([cx, cz]);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (cx + dx) + ',' + (cz + dz);
        if (set.has(k)) { set.delete(k); queue.push([cx + dx, cz + dz]); }
      }
    }
    groups.push(group);
  }
  return groups;
}

function resolveBoard(state, emit) {
  const { cols, boardRows } = config;
  let chain = 0;
  for (let iter = 0; iter < 14 && !state.result; iter++) {
    const cells = findMatches(state.board, state.items);
    if (!cells.length) break;
    chain++;
    addScore(state, cells.length * config.cellScore * chain);
    emit({ kind: 'match', cells: cells.length, chain });
    // Fire every item caught in the match; effects destroy more cells and chain.
    const destroy = new Set(cells.map(([x, z]) => x + ',' + z));
    const queue = cells.filter(([x, z]) => state.items[z][x]).map(([x, z]) => ({ x, z, t: state.items[z][x] }));
    const fired = new Set();
    let shufflePending = false;
    while (queue.length && fired.size < 20) {
      const { x, z, t } = queue.shift(), key = x + ',' + z;
      if (fired.has(key)) continue; fired.add(key);
      emit({ kind: 'item', item: t, zone: 'board', x, z });
      if (t === 'shuffle') { shufflePending = true; continue; }
      for (const [tx, tz] of effectTargets(x, z, cols, boardRows, t)) {
        const tk = tx + ',' + tz;
        if (destroy.has(tk) || state.board[tz][tx] == null) continue;
        destroy.add(tk); addScore(state, config.cellScore);
        const chained = state.items[tz][tx];
        if (chained) queue.push({ x: tx, z: tz, t: chained });
      }
    }
    // v7 earned specials (Juice Fresh rule): a matched group of 4+ leaves a special
    // behind instead of clearing one of its plain cells — group of 4 → a directional
    // item along the group's long axis, group of 5+ (incl. L/T crosses) → a bomb.
    // The chosen cell (bottom-most plain cell of the group) is protected from this
    // resolve's destruction, effects included. Only the player's own match spawns
    // (chain 1): cascade matches do not — measured without this limit, random
    // refills cascaded into a special every few moves and drowned the board.
    const spawns = [];
    for (const group of (chain === 1 ? matchedGroups(cells).sort((a, b) => b.length - a.length) : [])) {
      if (group.length < 4) continue;
      const xs = group.map(([x]) => x), zs = group.map(([, z]) => z);
      const wide = Math.max(...xs) - Math.min(...xs) >= Math.max(...zs) - Math.min(...zs);
      const type = group.length >= 5 ? 'bomb' : (wide ? (rngNext(state) < 0.5 ? 'left' : 'right') : (rngNext(state) < 0.5 ? 'up' : 'down'));
      const cand = group.filter(([x, z]) => !state.items[z][x]).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
      if (!cand) continue;
      destroy.delete(cand[0] + ',' + cand[1]);
      spawns.push({ x: cand[0], z: cand[1], type });
    }
    for (const key of destroy) { const [x, z] = key.split(',').map(Number); state.board[z][x] = null; state.items[z][x] = null; }
    for (const s of spawns) { state.items[s.z][s.x] = s.type; emit({ kind: 'spawn', item: s.type, x: s.x, z: s.z }); }
    if (shufflePending) {
      const present = [];
      for (let z = 0; z < boardRows; z++) for (let x = 0; x < cols; x++) if (state.board[z][x] != null) present.push({ c: state.board[z][x], it: state.items[z][x] });
      for (let i = present.length - 1; i > 0; i--) { const j = rngInt(state, i + 1); [present[i], present[j]] = [present[j], present[i]]; }
      let i = 0;
      for (let z = 0; z < boardRows; z++) for (let x = 0; x < cols; x++) if (state.board[z][x] != null) { state.board[z][x] = present[i].c; state.items[z][x] = present[i].it; i++; }
    }
    // Board gravity (items travel with their blocks), then refill: pull the tower's
    // bottom blocks down in the same columns first; fresh blocks may carry items.
    for (let x = 0; x < cols; x++) {
      const stack = [];
      for (let z = boardRows - 1; z >= 0; z--) if (state.board[z][x] != null) stack.push({ c: state.board[z][x], it: state.items[z][x] });
      let zi = boardRows - 1;
      for (const cell of stack) { state.board[zi][x] = cell.c; state.items[zi][x] = cell.it; zi--; }
      const missing = zi + 1, refill = [];
      for (let i = 0; i < missing; i++) { const pulled = towerPull(state, x); refill.push(pulled || { c: rngColor(state), it: rngItem(state) }); }
      for (let i = 0; i < missing; i++) { state.board[missing - 1 - i][x] = refill[i].c; state.items[missing - 1 - i][x] = refill[i].it; }
    }
    clearFullWellRows(state, emit);
    checkPass(state, emit);
    if (state.result) break;
  }
  if (!state.result && !findSwap(state.board, state.items)) {
    const fresh = genBoard(state);
    state.board = fresh;
    state.items = Array.from({ length: boardRows }, () => Array(cols).fill(null));
    sprinkleItems(state);
    emit({ kind: 'shuffle' });
  }
}

function sprinkleItems(state) {
  // A few item blocks on a fresh board so the feature shows up from the first moves.
  // Items are wildcards: place them one at a time and keep only positions that do not
  // complete a match (any match a new item creates must pass through that item).
  let placed = 0, guard = 0;
  while (placed < 4 && guard++ < 60) {
    const x = rngInt(state, config.cols), z = rngInt(state, config.boardRows);
    if (state.items[z][x]) continue;
    state.items[z][x] = config.itemTypes[rngInt(state, config.itemTypes.length)];
    if (cellMatchSet(state.board, state.items, x, z).size > 0) { state.items[z][x] = null; continue; }
    placed++;
  }
}

function rain(state, emit) {
  // One random block (sometimes an item) falls into ONE random tower column; if that
  // column is already full to the top, the player loses.
  const col = rngInt(state, config.cols);
  if (!towerPush(state, col, rngColor(state), rngItem(state))) {
    state.result = 'loss'; state.phase = 'loss'; emit({ kind: 'topout', col });
    return;
  }
  state.rained++;
  clearFullWellRows(state, emit);
  checkPass(state, emit);
}

export function setup(ctx, players) {
  const state = {
    selfId: players[0], players: {}, phase: 'playing', result: null,
    tick: 0, seed: 20261202, rngState: 20261202,
    board: null, items: null, well: null, wellItems: null, score: 0, levelScore: 0, level: 1, rained: 0,
    spawnIn: levelFor(1).spawn, moves: 0, best: 0, events: [], eventSeq: 0,
  };
  for (const id of players) state.players[id] = { id, x: config.W / 2, z: 15, connected: true };
  state.board = genBoard(state);
  state.items = Array.from({ length: config.boardRows }, () => Array(config.cols).fill(null));
  sprinkleItems(state);
  state.well = Array.from({ length: config.wellRows }, () => Array(config.cols).fill(null));
  state.wellItems = Array.from({ length: config.wellRows }, () => Array(config.cols).fill(null));
  return state;
}

export function validateAction(state, playerId, action) {
  if (!action || typeof action.type !== 'string') return false;
  if (action.type === 'tick' || action.type === 'wait') return true;
  if (state.result) return action.type === 'restart';
  if (action.type === 'restart') return true;
  if (action.type === 'swap') return swapMakesMatch(state.board, state.items, action.x1, action.z1, action.x2, action.z2);
  return false;
}

export function applyAction(state, playerId, action, ctx) {
  if (!action) return state;
  const emit = e => state.events.push({ id: ++state.eventSeq, tick: state.tick, x: config.W / 2, z: 8, ...e });
  if (action.type === 'restart') {
    const fresh = setup(ctx, [state.selfId]); fresh.best = Math.max(state.best, state.score); return fresh;
  }
  if (state.result) return state;
  if (action.type === 'tick') {
    state.tick = ctx.tick;
    if (--state.spawnIn <= 0) {
      state.spawnIn = levelFor(state.level).spawn;
      rain(state, emit);
    }
    return state;
  }
  if (action.type === 'swap') {
    if (!swapMakesMatch(state.board, state.items, action.x1, action.z1, action.x2, action.z2)) return state;
    const [nb, ni] = swappedGrids(state.board, state.items, action.x1, action.z1, action.x2, action.z2);
    state.board = nb; state.items = ni;
    state.moves++;
    resolveBoard(state, emit);
    return state;
  }
  return state;
}

export function isGameOver(state) { return { over: !!state.result, winners: state.result === 'win' ? [state.selfId] : [] }; }
export function viewFor(state) { return state; }
export function summarize(state) {
  return { phase: state.phase, score: state.score, level: state.level, levelScore: state.levelScore, moves: state.moves, wellMax: wellMax(state), tick: state.tick, objects: wellCount(state) + config.cols * config.boardRows };
}

// Competent player: play the matching swap that clears the most cells, preferring
// columns whose tower stacks are tallest (pull relief) and matches involving items.
// One in-place swapped evaluation per candidate: matched keys via the runs through
// the two moved cells (exact, since the pre-swap board is always match-free).
export function pilot(state) {
  if (state.result) return { type: 'wait' };
  const heights = [];
  for (let x = 0; x < config.cols; x++) heights.push(wellHeight(state, x));
  let best = null, bestScore = -1;
  const keys = [], tmp = [];
  for (let z = 0; z < config.boardRows; z++) for (let x = 0; x < config.cols; x++)
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const x2 = x + dx, z2 = z + dz;
      if (x2 >= config.cols || z2 >= config.boardRows) continue;
      keys.length = 0;
      const r = withSwapped(state.board, state.items, x, z, x2, z2, () => {
        matchKeysThrough(state.board, state.items, x, z, keys, tmp);
        matchKeysThrough(state.board, state.items, x2, z2, keys, tmp);
        return keys;
      });
      if (!r.length) continue;
      const colsHit = new Set(r.map(k => k % 16));
      let relief = 0; for (const cx of colsHit) relief += heights[cx];
      const hasItem = r.some(k => state.items[(k / 16) | 0][k % 16]);
      const s = r.length * 10 + relief * 4 + (hasItem ? 6 : 0);
      if (s > bestScore) { bestScore = s; best = { type: 'swap', x1: x, z1: z, x2, z2 }; }
    }
  return best || { type: 'wait' };
}

export function referenceRoute() {
  // The embedded route was generated by playing with pilot() on this exact logic;
  // replaying it reaches level 8 alive deterministically (verified locally and by
  // openmotion_game_simulate) — in endless mode that, not a win, is the reference
  // outcome. Generating it live would risk the GameRuntime 50 ms budget, so — like
  // Ring Sort's precomputed solutions — it ships as data.
  return config.route.map(([tick, x1, z1, x2, z2]) => ({ fromTick: tick, toTick: tick, action: { type: 'swap', x1, z1, x2, z2 } }));
}
