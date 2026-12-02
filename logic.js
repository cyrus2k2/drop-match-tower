// Drop Match Tower — deterministic logic for a split-screen hybrid puzzle.
// Bottom: match-3 board (cols x boardRows). Top: Tetris-like stacking well (cols x wellRows).
// Link rule: match-3 clears pull the bottom block of the same well column down into the board.
// A completely full well row clears like a Tetris line. Well stacks to the top = loss.
// Reach config.targetScore = win. All randomness comes from the seeded RNG in state.

export const meta = { id: 'drop-match-tower', minPlayers: 1, maxPlayers: 1, tickRate: 30, serverTick: true };

export const config = {
  W: 9, H: 16,
  cols: 8, boardRows: 6, wellRows: 9,
  colors: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5'],
  targetScore: 1000,
  lineScore: 150, cellScore: 10,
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
export function swapMakesMatch(b, x1, z1, x2, z2) {
  if (x2 < 0 || z2 < 0 || x2 >= config.cols || z2 >= config.boardRows) return false;
  if (Math.abs(x1 - x2) + Math.abs(z1 - z2) !== 1) return false;
  return findMatches(swapped(b, x1, z1, x2, z2)).length > 0;
}
export function findSwap(b) {
  for (let z = 0; z < config.boardRows; z++) for (let x = 0; x < config.cols; x++)
    for (const [dx, dz] of [[1, 0], [0, 1]]) if (swapMakesMatch(b, x, z, x + dx, z + dz)) return { x1: x, z1: z, x2: x + dx, z2: z + dz };
  return null;
}

function genBoard(state) {
  const { cols, boardRows } = config;
  for (let attempt = 0; attempt < 60; attempt++) {
    const b = [];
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

// Take the bottom block of a well column; blocks above settle one cell down. Returns color or null.
function wellPull(state, col) {
  const { wellRows } = config, w = state.well;
  if (w[wellRows - 1][col] == null) return null;
  const c = w[wellRows - 1][col];
  for (let r = wellRows - 1; r > 0; r--) w[r][col] = w[r - 1][col];
  w[0][col] = null;
  return c;
}

function clearFullWellRows(state, emit) {
  const { cols, wellRows } = config, w = state.well;
  let cleared = 0;
  for (let r = wellRows - 1; r >= 0; r--) {
    if (w[r].every(c => c != null)) {
      cleared++;
      for (let x = 0; x < cols; x++) { for (let rr = r; rr > 0; rr--) w[rr][x] = w[rr - 1][x]; w[0][x] = null; }
      r++; // recheck same row after the shift
    }
  }
  if (cleared) { state.score += cleared * config.lineScore; emit({ kind: 'line', lines: cleared }); }
  return cleared;
}

function resolveBoard(state, emit) {
  const { cols, boardRows } = config;
  let chain = 0;
  for (let iter = 0; iter < 14; iter++) {
    const cells = findMatches(state.board);
    if (!cells.length) break;
    chain++;
    state.score += cells.length * config.cellScore * chain;
    emit({ kind: 'match', cells: cells.length, chain });
    const clearedCols = new Set(cells.map(([x]) => x));
    for (const [x, z] of cells) state.board[z][x] = null;
    // Gravity inside the board, then refill from the top: well blocks first, fresh blocks after.
    for (let x = 0; x < cols; x++) {
      const stack = [];
      for (let z = boardRows - 1; z >= 0; z--) if (state.board[z][x] != null) stack.push(state.board[z][x]);
      let zi = boardRows - 1;
      for (const c of stack) state.board[zi--][x] = c;
      while (zi >= 0) { const pulled = clearedCols.has(x) ? wellPull(state, x) : null; state.board[zi--][x] = pulled != null ? pulled : rngColor(state); }
    }
    clearFullWellRows(state, emit);
    if (state.score >= config.targetScore) break;
  }
  if (!state.result && !findSwap(state.board)) {
    state.board = genBoard(state);
    emit({ kind: 'shuffle' });
  }
}

function spawnBlock(state, emit) {
  const col = rngInt(state, config.cols);
  if (wellHeight(state, col) >= config.wellRows) { state.result = 'loss'; state.phase = 'loss'; emit({ kind: 'topout', col }); return; }
  const row = config.wellRows - 1 - wellHeight(state, col);
  state.well[row][col] = rngColor(state);
  emit({ kind: 'spawn', col });
  clearFullWellRows(state, emit);
}

function spawnInterval(state) { return state.tick < 900 ? 30 : 22; }

export function setup(ctx, players) {
  const state = {
    selfId: players[0], players: {}, phase: 'playing', result: null,
    tick: 0, seed: 20261202, rngState: 20261202,
    board: null, well: null, score: 0, moves: 0, best: 0, spawnIn: 45, events: [], eventSeq: 0,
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
  if (action.type === 'restart' || action.type === 'undo') return action.type === 'restart';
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
    if (--state.spawnIn <= 0) { spawnBlock(state, emit); state.spawnIn = spawnInterval(state); }
    if (!state.result && state.score >= config.targetScore) { state.result = 'win'; state.phase = 'win'; emit({ kind: 'win' }); }
    return state;
  }
  if (action.type === 'swap') {
    if (!swapMakesMatch(state.board, action.x1, action.z1, action.x2, action.z2)) return state;
    state.board = swapped(state.board, action.x1, action.z1, action.x2, action.z2);
    state.moves++;
    resolveBoard(state, emit);
    if (!state.result && state.score >= config.targetScore) { state.result = 'win'; state.phase = 'win'; emit({ kind: 'win' }); }
    return state;
  }
  return state;
}

export function isGameOver(state) { return { over: !!state.result, winners: state.result === 'win' ? [state.selfId] : [] }; }
export function viewFor(state) { return state; }
export function summarize(state) {
  let objects = 0; for (const row of state.well) for (const c of row) if (c != null) objects++;
  return { phase: state.phase, score: state.score, moves: state.moves, wellMax: wellMax(state), tick: state.tick, objects: objects + config.cols * config.boardRows };
}

// Competent player: play the matching swap that clears the most cells, preferring
// columns whose well stacks are tallest (pulls the tower down fastest).
export function pilot(state) {
  if (state.result) return { type: 'wait' };
  let best = null, bestScore = -1;
  for (let z = 0; z < config.boardRows; z++) for (let x = 0; x < config.cols; x++)
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const x2 = x + dx, z2 = z + dz;
      if (!swapMakesMatch(state.board, x, z, x2, z2)) continue;
      const n = findMatches(swapped(state.board, x, z, x2, z2)).length;
      const s = n * 100 + (wellHeight(state, x) + wellHeight(state, x2)) * 6;
      if (s > bestScore) { bestScore = s; best = { type: 'swap', x1: x, z1: z, x2, z2 }; }
    }
  return best || { type: 'wait' };
}

export function referenceRoute() {
  const ctx = { tick: 0, now: 0 };
  let s = setup(ctx, ['player-1']);
  const segments = [];
  for (let tick = 1; tick <= 6000 && !s.result; tick++) {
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
