// Drop Match Tower — deterministic logic, v4 (level-based rules as specified by the user, 2026-12-02).
// Top: an empty tower that RANDOM BLOCKS RAIN INTO; higher levels rain faster.
// Bottom: match-3 board (drag/tap to swap adjacent blocks, 3+ of a color clears).
// Clears pull the tower's bottom block in the same column down into the board as refill,
// so clearing below is also how you drain the tower. A completely full tower row vanishes.
// PASS A LEVEL either by emptying the tower completely or by reaching that level's target
// score; passing just advances to the next level (no settlement screen). The game only ends
// when the tower is completely full to the top (loss) or when level 5 is passed (win).

export const meta = { id: 'drop-match-tower', minPlayers: 1, maxPlayers: 1, tickRate: 30, serverTick: true };

export const config = {
  W: 9, H: 16,
  cols: 6, boardRows: 6, wellRows: 9,
  colors: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5'],
  levels: [
    { target: 700, spawn: 30 },
    { target: 1000, spawn: 25 },
    { target: 1300, spawn: 20 },
    { target: 1600, spawn: 16 },
    { target: 1900, spawn: 12 },
  ],
  targetScore: 700, // level-1 target, kept for HUD compatibility
  lineScore: 150, cellScore: 10,
  clearPassMinRain: 8, // tower must have received at least this many rain blocks before an empty tower counts as a pass
};

function rngNext(state) {
  state.rngState = (Math.imul(state.rngState, 1664525) + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}
const rngInt = (state, n) => Math.floor(rngNext(state) * n);
const rngColor = state => rngInt(state, config.colors.length);

export function findMatches(b) {
  const set = new Set(), { cols, boardRows } = config;
  for (let z = 0; z < boardRows; z++) { let x = 0; while (x < cols) { if (b[z][x] == null) { x++; continue; } let x2 = x; while (x2 + 1 < cols && b[z][x2 + 1] === b[z][x]) x2++; if (x2 - x >= 2) for (let k = x; k <= x2; k++) set.add(k + ',' + z); x = x2 + 1; } }
  for (let x = 0; x < cols; x++) { let z = 0; while (z < boardRows) { if (b[z][x] == null) { z++; continue; } let z2 = z; while (z2 + 1 < boardRows && b[z2 + 1][x] === b[z][x]) z2++; if (z2 - z >= 2) for (let k = z; k <= z2; k++) set.add(x + ',' + k); z = z2 + 1; } }
  return [...set].map(s => s.split(',').map(Number));
}

function swapped(b, x1, z1, x2, z2) {
  const c = b.map(r => r.slice()); const t = c[z1][x1]; c[z1][x1] = c[z2][x2]; c[z2][x2] = t; return c;
}
function runLen(b, x, z, dx, dz) {
  const c = b[z][x]; let n = 0, cx = x + dx, cz = z + dz;
  while (cx >= 0 && cz >= 0 && cx < config.cols && cz < config.boardRows && b[cz][cx] === c) { n++; cx += dx; cz += dz; }
  return n;
}
function cellInMatch(b, x, z) {
  if (b[z][x] == null) return false;
  return runLen(b, x, z, 1, 0) + runLen(b, x, z, -1, 0) >= 2 || runLen(b, x, z, 0, 1) + runLen(b, x, z, 0, -1) >= 2;
}
export function swapMakesMatch(b, x1, z1, x2, z2) {
  if (x2 < 0 || z2 < 0 || x2 >= config.cols || z2 >= config.boardRows) return false;
  if (Math.abs(x1 - x2) + Math.abs(z1 - z2) !== 1) return false;
  // A swap can only create matches through the two moved cells — check just those runs
  // (keeps pilot/route generation far inside the GameRuntime 50 ms budget).
  const c = swapped(b, x1, z1, x2, z2);
  return cellInMatch(c, x1, z1) || cellInMatch(c, x2, z2);
}
export function findSwap(b) {
  for (let z = 0; z < config.boardRows; z++) for (let x = 0; x < config.cols; x++)
    for (const [dx, dz] of [[1, 0], [0, 1]]) if (swapMakesMatch(b, x, z, x + dx, z + dz)) return { x1: x, z1: z, x2: x + dx, z2: z + dz };
  return null;
}

function genBoard(state) {
  const { cols, boardRows } = config;
  let b = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    b = [];
    for (let z = 0; z < boardRows; z++) { b.push([]); for (let x = 0; x < cols; x++) {
      let c; do { c = rngColor(state); } while ((x >= 2 && b[z][x - 1] === c && b[z][x - 2] === c) || (z >= 2 && b[z - 1][x] === c && b[z - 2][x] === c));
      b[z].push(c);
    } }
    if (findSwap(b)) return b;
  }
  return b;
}

export function wellHeight(state, col) {
  let h = 0; for (let r = 0; r < config.wellRows; r++) if (state.well[r][col] != null) h++;
  return h;
}
export function wellMax(state) { let m = 0; for (let x = 0; x < config.cols; x++) m = Math.max(m, wellHeight(state, x)); return m; }
export function wellCount(state) { let n = 0; for (const row of state.well) for (const c of row) if (c != null) n++; return n; }

// A block lands on top of a tower column's stack. False when the column is full.
function towerPush(state, col, color) {
  const h = wellHeight(state, col);
  if (h >= config.wellRows) return false;
  state.well[config.wellRows - 1 - h][col] = color;
  return true;
}
// Pull the tower column's BOTTOM block down (board refill). Null when the column is empty.
function towerPull(state, col) {
  for (let r = config.wellRows - 1; r >= 0; r--) {
    if (state.well[r][col] != null) {
      const c = state.well[r][col];
      for (let rr = r; rr > 0; rr--) state.well[rr][col] = state.well[rr - 1][col];
      state.well[0][col] = null;
      return c;
    }
  }
  return null;
}

function clearFullWellRows(state, emit) {
  const { cols, wellRows } = config, w = state.well;
  let cleared = 0;
  for (let r = wellRows - 1; r >= 0; r--) {
    if (w[r].every(c => c != null)) {
      cleared++;
      for (let x = 0; x < cols; x++) { for (let rr = r; rr > 0; rr--) w[rr][x] = w[rr - 1][x]; w[0][x] = null; }
      r++; // recheck the same row after the shift
    }
  }
  if (cleared) { addScore(state, cleared * config.lineScore); emit({ kind: 'line', lines: cleared }); }
  return cleared;
}

function addScore(state, pts) { state.score += pts; state.levelScore += pts; }

function passLevel(state, emit, how) {
  if (state.level >= config.levels.length) {
    state.result = 'win'; state.phase = 'win'; emit({ kind: 'win', how });
    return;
  }
  state.level++;
  state.levelScore = 0;
  state.rained = 0;
  state.spawnIn = config.levels[state.level - 1].spawn;
  emit({ kind: 'level', level: state.level, how });
}

function checkPass(state, emit) {
  if (state.result) return;
  const lv = config.levels[state.level - 1];
  if (state.levelScore >= lv.target) return passLevel(state, emit, 'score');
  if (state.rained >= config.clearPassMinRain && wellCount(state) === 0) return passLevel(state, emit, 'clear');
}

function resolveBoard(state, emit) {
  const { cols, boardRows } = config;
  let chain = 0;
  for (let iter = 0; iter < 14 && !state.result; iter++) {
    const cells = findMatches(state.board);
    if (!cells.length) break;
    chain++;
    addScore(state, cells.length * config.cellScore * chain);
    emit({ kind: 'match', cells: cells.length, chain });
    for (const [x, z] of cells) state.board[z][x] = null;
    // Board gravity, then refill: pull the tower's bottom blocks down in the same
    // columns first; fresh random blocks only once a tower column is empty.
    for (let x = 0; x < cols; x++) {
      const stack = [];
      for (let z = boardRows - 1; z >= 0; z--) if (state.board[z][x] != null) stack.push(state.board[z][x]);
      let zi = boardRows - 1;
      for (const c of stack) state.board[zi--][x] = c;
      const missing = zi + 1, refill = [];
      for (let i = 0; i < missing; i++) { const pulled = towerPull(state, x); refill.push(pulled != null ? pulled : rngColor(state)); }
      for (let i = 0; i < missing; i++) state.board[missing - 1 - i][x] = refill[i];
    }
    clearFullWellRows(state, emit);
    checkPass(state, emit);
    if (state.result) break;
  }
  if (!state.result && !findSwap(state.board)) {
    state.board = genBoard(state);
    emit({ kind: 'shuffle' });
  }
}

function rain(state, emit) {
  // One random block falls into ONE random tower column; if that column is already
  // full to the top, the player loses. (Scanning for a non-full column instead would
  // let rain + line clears reach a steady state where idle play never loses.)
  const col = rngInt(state, config.cols);
  if (!towerPush(state, col, rngColor(state))) {
    state.result = 'loss'; state.phase = 'loss'; emit({ kind: 'topout', col });
    return;
  }
  state.rained++;
  clearFullWellRows(state, emit);
}

export function setup(ctx, players) {
  const state = {
    selfId: players[0], players: {}, phase: 'playing', result: null,
    tick: 0, seed: 20261202, rngState: 20261202,
    board: null, well: null, score: 0, levelScore: 0, level: 1, rained: 0,
    spawnIn: config.levels[0].spawn, moves: 0, best: 0, events: [], eventSeq: 0,
  };
  for (const id of players) state.players[id] = { id, x: config.W / 2, z: 15, connected: true };
  state.board = genBoard(state);
  state.well = Array.from({ length: config.wellRows }, () => Array(config.cols).fill(null));
  return state;
}

export function validateAction(state, playerId, action) {
  if (!action || typeof action.type !== 'string') return false;
  if (action.type === 'tick' || action.type === 'wait') return true;
  if (state.result) return action.type === 'restart';
  if (action.type === 'restart') return true;
  if (action.type === 'swap') return swapMakesMatch(state.board, action.x1, action.z1, action.x2, action.z2);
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
      state.spawnIn = config.levels[state.level - 1].spawn;
      rain(state, emit);
    }
    return state;
  }
  if (action.type === 'swap') {
    if (!swapMakesMatch(state.board, action.x1, action.z1, action.x2, action.z2)) return state;
    state.board = swapped(state.board, action.x1, action.z1, action.x2, action.z2);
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

// Matched cells created by a swap: the pre-swap board is always match-free, so the
// matches are exactly the runs of 3+ through the two moved cells. O(1)-ish per swap —
// this is what keeps pilot evaluation (and therefore referenceRoute) inside the
// GameRuntime 50 ms budget even for a five-level campaign route.
function matchedCellsAfterSwap(b, x1, z1, x2, z2) {
  const c = swapped(b, x1, z1, x2, z2), out = new Set();
  for (const [x, z] of [[x1, z1], [x2, z2]]) {
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const run = [[x, z]];
      for (const sgn of [1, -1]) {
        let cx = x + dx * sgn, cz = z + dz * sgn;
        while (cx >= 0 && cz >= 0 && cx < config.cols && cz < config.boardRows && c[cz][cx] === c[z][x]) { run.push([cx, cz]); cx += dx * sgn; cz += dz * sgn; }
      }
      if (run.length >= 3) for (const cell of run) out.add(cell[0] + ',' + cell[1]);
    }
  }
  return [...out].map(s => s.split(',').map(Number));
}

// Competent player: play the matching swap that clears the most cells, preferring
// columns whose tower stacks are tallest (pulling from them drains the tower fastest).
export function pilot(state) {
  if (state.result) return { type: 'wait' };
  let best = null, bestScore = -1;
  for (let z = 0; z < config.boardRows; z++) for (let x = 0; x < config.cols; x++)
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const x2 = x + dx, z2 = z + dz;
      if (!swapMakesMatch(state.board, x, z, x2, z2)) continue;
      const cells = matchedCellsAfterSwap(state.board, x, z, x2, z2);
      const colsHit = new Set(cells.map(([cx]) => cx));
      let relief = 0; for (const cx of colsHit) relief += wellHeight(state, cx);
      const s = cells.length * 10 + relief * 4;
      if (s > bestScore) { bestScore = s; best = { type: 'swap', x1: x, z1: z, x2, z2 }; }
    }
  return best || { type: 'wait' };
}

export function referenceRoute() {
  const ctx = { tick: 0, now: 0 };
  let s = setup(ctx, ['player-1']);
  const segments = [];
  for (let tick = 1; tick <= 9000 && !s.result; tick++) {
    ctx.tick = tick; ctx.now = tick * 1000 / meta.tickRate;
    s = applyAction(s, null, { type: 'tick' }, ctx);
    if (s.result) break;
    if (tick % 5 === 0) {
      const a = pilot(s);
      if (a.type === 'swap') { s = applyAction(s, 'player-1', a, ctx); segments.push({ fromTick: tick, toTick: tick, action: a }); }
    }
  }
  return segments;
}
