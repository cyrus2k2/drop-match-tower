// Drop Match Tower — portrait Canvas client. Top: an empty tower that fills with the
// blocks cleared below (same column). Bottom: match-3 board, drag or tap to swap.
// A full tower row vanishes for bonus; if the tower stacks to the top, you lose.
import * as L from './logic.js';

const STRINGS = {
  en: { title: 'Drop Match Tower', goal: 'Bottom: drag (or tap two) adjacent blocks to swap and match 3+ of a color. The blocks you clear fly UP into the empty tower above at the same column and stack there — a completely full tower row vanishes for +150. If the tower stacks to the very top, you lose. Reach 1000 points to win!', start: 'Tap to play', win: 'Target reached!', loss: 'Tower topped out!', again: 'Play again', score: 'Score', tower: 'TOWER', match: 'MATCH' },
  'zh-CN': { title: '掉落消消塔 Drop Match Tower', goal: '下半屏：拖动（或点两只）相邻方块交换，凑三只同色消除。消咗嘅方块会飞上去上面座空塔嘅相同列堆起；塔里一整行填满就成行消失 +150。堆到塔顶就输，先攒满 1000 分获胜！', start: '点击开始', win: '达标获胜！', loss: '塔堆到顶了！', again: '再来一局', score: '分数', tower: '方块塔', match: '消消乐' },
};
const T = STRINGS[navigator.language?.startsWith('zh') ? 'zh-CN' : 'en'];
const PAL = { bg: '#191d26', bg2: '#232936', panel: 'rgba(255,255,255,0.045)', line: '#39415a', text: '#eef0f3', danger: '#ef476f' };

const canvas = document.getElementById('game'), g = canvas.getContext('2d');
const ui = { card: document.getElementById('card'), title: document.getElementById('card-title'), sub: document.getElementById('card-sub'), btn: document.getElementById('start'), hud: document.getElementById('hud'), mute: document.getElementById('mute'), restart: document.getElementById('restart') };
const debug = new URLSearchParams(location.search).has('debug');
const STORE = 'om-best:' + location.pathname;
const ctx = { tick: 0, now: 0 };
let state = L.setup(ctx, ['player-1']), running = false, paused = false, lastEvent = 0;
try { state.best = +localStorage.getItem(STORE) || 0; } catch {}
let selected = null, cursor = { x: 3, z: 2 };

let scale = 1, ox = 0, oy = 0, dpr = 1;
function resize() { dpr = Math.min(2, devicePixelRatio || 1); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; scale = Math.min(canvas.width / L.config.W, canvas.height / L.config.H); ox = (canvas.width - L.config.W * scale) / 2; oy = (canvas.height - L.config.H * scale) / 2; }
addEventListener('resize', resize); resize();
const sx = x => ox + x * scale, sz = z => oy + z * scale;

// Layout in world units.
const CELL = 1.34, GX = (L.config.W - CELL * L.config.cols) / 2;
const WELL_Z = 1.15, WELL_H = 0.74, BOARD_Z = 8.12, BOARD_H = 1.14;
const cellCenterX = x => GX + (x + 0.5) * CELL;
const wellCellZ = r => WELL_Z + (r + 0.5) * WELL_H;
const boardCellZ = z => BOARD_Z + (z + 0.5) * BOARD_H;
function boardCellAt(wx, wz) {
  const x = Math.floor((wx - GX) / CELL), z = Math.floor((wz - BOARD_Z) / BOARD_H);
  return (x >= 0 && x < L.config.cols && z >= 0 && z < L.config.boardRows) ? { x, z } : null;
}

function begin() { audio.unlock(); if (!running) { running = true; ui.card.hidden = true; } else if (state.result) { send({ type: 'restart' }); ui.card.hidden = true; paused = false; } }
function send(action) { ctx.now = ctx.tick * 1000 / L.meta.tickRate; if (L.validateAction(state, state.selfId, action, ctx)) { state = L.applyAction(state, state.selfId, action, ctx); if (action.type === 'restart') { lastEvent = 0; selected = null; } } }
function tapCell(cell) {
  if (!cell) { selected = null; return; }
  cursor = { ...cell };
  if (!selected) { selected = cell; audio.blip(500, 0.04, 'triangle', 0.03); return; }
  if (selected.x === cell.x && selected.z === cell.z) { selected = null; return; }
  if (Math.abs(selected.x - cell.x) + Math.abs(selected.z - cell.z) === 1) { send({ type: 'swap', x1: selected.x, z1: selected.z, x2: cell.x, z2: cell.z }); selected = null; }
  else selected = cell;
}
// Drag to swap: press a block and drag toward a neighbour — the swap fires once the
// drag crosses a threshold. A plain tap keeps the tap-two-blocks behaviour.
let drag = null;
canvas.addEventListener('pointerdown', e => {
  if (!running || state.result) return begin();
  const wx = (e.clientX * dpr - ox) / scale, wz = (e.clientY * dpr - oy) / scale;
  const cell = boardCellAt(wx, wz);
  drag = cell ? { ...cell, px: e.clientX, py: e.clientY, fired: false } : null;
});
canvas.addEventListener('pointermove', e => {
  if (!drag || drag.fired || !running || state.result) return;
  const dxw = (e.clientX - drag.px) * dpr / scale, dzw = (e.clientY - drag.py) * dpr / scale;
  if (Math.abs(dxw) < CELL * 0.35 && Math.abs(dzw) < BOARD_H * 0.35) return;
  const horiz = Math.abs(dxw) / CELL >= Math.abs(dzw) / BOARD_H;
  const nx = drag.x + (horiz ? Math.sign(dxw) : 0), nz = drag.z + (horiz ? 0 : Math.sign(dzw));
  drag.fired = true; selected = null;
  if (nx >= 0 && nz >= 0 && nx < L.config.cols && nz < L.config.boardRows) { cursor = { x: nx, z: nz }; send({ type: 'swap', x1: drag.x, z1: drag.z, x2: nx, z2: nz }); }
});
canvas.addEventListener('pointerup', e => {
  if (drag && !drag.fired && running && !state.result) {
    const wx = (e.clientX * dpr - ox) / scale, wz = (e.clientY * dpr - oy) / scale;
    tapCell(boardCellAt(wx, wz));
  }
  drag = null;
});
addEventListener('keydown', e => {
  if (e.code === 'Enter' || (e.code === 'Space' && (!running || state.result))) { e.preventDefault(); return begin(); }
  if (!running || state.result) return;
  if (e.code === 'ArrowLeft') cursor.x = Math.max(0, cursor.x - 1);
  if (e.code === 'ArrowRight') cursor.x = Math.min(L.config.cols - 1, cursor.x + 1);
  if (e.code === 'ArrowUp') cursor.z = Math.max(0, cursor.z - 1);
  if (e.code === 'ArrowDown') cursor.z = Math.min(L.config.boardRows - 1, cursor.z + 1);
  if (e.code === 'Space') { e.preventDefault(); tapCell({ ...cursor }); }
  if (e.code === 'KeyR') send({ type: 'restart' });
  if (e.code === 'KeyP') paused = !paused;
});
addEventListener('blur', () => { if (running && !state.result) paused = true; });
ui.card.addEventListener('click', begin);
ui.restart.addEventListener('click', () => send({ type: 'restart' }));
ui.mute.addEventListener('click', () => { audio.muted = !audio.muted; ui.mute.textContent = audio.muted ? '🔇' : '🔊'; });

const audio = { ctx: null, muted: false,
  unlock() { try { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch {} },
  blip(freq, dur = 0.08, type = 'triangle', gain = 0.06, slide = 0) { if (!this.ctx || this.muted) return; if (this.ctx.state === 'suspended') this.ctx.resume(); const t = this.ctx.currentTime + 0.01, o = this.ctx.createOscillator(), v = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur); v.gain.setValueAtTime(gain, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(v).connect(this.ctx.destination); o.start(t); o.stop(t + dur); } };
addEventListener('pointerdown', () => audio.unlock());
document.addEventListener('visibilitychange', () => { if (!document.hidden) audio.unlock(); });
function onEvent(e) {
  if (e.kind === 'match') audio.blip(560 + (e.chain || 1) * 120, 0.09);
  if (e.kind === 'line') { audio.blip(880, 0.12); setTimeout(() => audio.blip(1174, 0.16), 70); }
  if (e.kind === 'shuffle') audio.blip(300, 0.15, 'triangle', 0.05, 200);
  if (e.kind === 'win' || e.kind === 'topout') { audio.blip(e.kind === 'win' ? 880 : 170, 0.45, 'triangle', 0.08, e.kind === 'win' ? 420 : -90); showEnd(); }
}
function showEnd() {
  state.best = Math.max(state.best, state.score); try { localStorage.setItem(STORE, state.best); } catch {}
  ui.title.textContent = state.result === 'win' ? T.win : T.loss;
  ui.sub.textContent = `${T.score} ${state.score} · Best ${state.best} · Moves ${state.moves}`;
  ui.btn.textContent = T.again; ui.card.hidden = false;
}

const step = 1000 / L.meta.tickRate; let acc = 0, last = performance.now(), frames = 0, fps = 0, fpsT = last;
function frame(now) {
  const dt = Math.min(100, now - last); last = now; frames++; if (now - fpsT > 1000) { fps = frames; frames = 0; fpsT = now; }
  if (running && !paused && !state.result) {
    acc += dt;
    while (acc >= step) { acc -= step; ctx.tick++; ctx.now = ctx.tick * 1000 / L.meta.tickRate; state = L.applyAction(state, null, { type: 'tick' }, ctx); }
    for (const e of state.events) if (e.id > lastEvent) { lastEvent = e.id; onEvent(e); }
  } else if (state.result && ui.card.hidden) showEnd();
  draw(); requestAnimationFrame(frame);
}

function block(x, z, c, size, r) {
  g.fillStyle = L.config.colors[c];
  g.beginPath(); g.roundRect(sx(x), sz(z), size * scale, size * scale, r * scale); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.roundRect(sx(x) + size * 0.18 * scale, sz(z) + size * 0.12 * scale, size * 0.64 * scale, size * 0.26 * scale, r * 0.7 * scale); g.fill();
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL.bg; g.fillRect(0, 0, canvas.width, canvas.height);
  const grad = g.createLinearGradient(0, oy, 0, oy + L.config.H * scale); grad.addColorStop(0, PAL.bg2); grad.addColorStop(1, PAL.bg); g.fillStyle = grad; g.fillRect(ox, oy, L.config.W * scale, L.config.H * scale);
  const maxH = L.wellMax(state);
  // Well panel
  g.fillStyle = maxH >= 7 ? 'rgba(239,71,111,0.10)' : PAL.panel;
  g.beginPath(); g.roundRect(sx(GX - 0.12), sz(WELL_Z - 0.42), (CELL * L.config.cols + 0.24) * scale, (WELL_H * L.config.wellRows + 0.6) * scale, 0.16 * scale); g.fill();
  g.fillStyle = maxH >= 7 ? PAL.danger : '#9aa3af'; g.font = `700 ${0.34 * scale}px system-ui`; g.textAlign = 'left';
  g.fillText('▲ ' + T.tower + (maxH >= 7 ? ' !' : ''), sx(GX - 0.05), sz(WELL_Z - 0.12));
  for (let r = 0; r < L.config.wellRows; r++) for (let x = 0; x < L.config.cols; x++) {
    const c = state.well[r][x]; if (c == null) continue;
    block(cellCenterX(x) - 0.35, wellCellZ(r) - 0.35, c, 0.7, 0.16);
  }
  // Divider
  g.strokeStyle = PAL.line; g.lineWidth = 0.045 * scale; g.beginPath(); g.moveTo(sx(0.35), sz(7.9)); g.lineTo(sx(L.config.W - 0.35), sz(7.9)); g.stroke();
  g.fillStyle = '#9aa3af'; g.font = `700 ${0.32 * scale}px system-ui`; g.fillText('▼ ' + T.match, sx(GX - 0.05), sz(BOARD_Z - 0.16));
  // Match board
  for (let z = 0; z < L.config.boardRows; z++) for (let x = 0; x < L.config.cols; x++) {
    const c = state.board[z][x]; if (c == null) continue;
    const isSel = selected && selected.x === x && selected.z === z;
    block(cellCenterX(x) - 0.53, boardCellZ(z) - 0.53, c, 1.06, 0.22);
    if (isSel) { g.strokeStyle = '#ffd166'; g.lineWidth = 0.09 * scale; g.beginPath(); g.roundRect(sx(cellCenterX(x) - 0.57), sz(boardCellZ(z) - 0.57), 1.14 * scale, 1.14 * scale, 0.24 * scale); g.stroke(); }
  }
  // Keyboard cursor
  if (running && !state.result) { g.strokeStyle = 'rgba(238,240,243,0.5)'; g.lineWidth = 0.05 * scale; g.beginPath(); g.roundRect(sx(cellCenterX(cursor.x) - 0.59), sz(boardCellZ(cursor.z) - 0.59), 1.18 * scale, 1.18 * scale, 0.26 * scale); g.stroke(); }
  ui.hud.textContent = `${T.score} ${state.score}/${L.config.targetScore} · Best ${state.best}`;
  if (debug) { g.fillStyle = '#0f0'; g.font = `${12 * dpr}px monospace`; g.fillText(`fps ${fps} tick ${state.tick} wellMax ${maxH}`, 8 * dpr, canvas.height - 8 * dpr); }
}

function runSelfTests() {
  const checks = [];
  const c2 = { tick: 0, now: 0 };
  const s = L.setup(c2, ['player-1']);
  checks.push({ name: 'initial board has no matches but has a legal swap, tower empty', pass: L.findMatches(s.board).length === 0 && !!L.findSwap(s.board) && L.wellCount(s) === 0 });
  checks.push({ name: 'non-adjacent swap rejected', pass: L.swapMakesMatch(s.board, 0, 0, 3, 3) === false });
  checks.push({ name: 'pilot finds a swap on the opening board', pass: L.pilot(s).type === 'swap' });
  let s3 = L.setup(c2, ['player-1']);
  s3 = L.applyAction(s3, 'player-1', L.pilot(s3), c2);
  checks.push({ name: 'cleared blocks fly up into the tower', pass: L.wellCount(s3) >= 3 });
  let s4 = L.setup(c2, ['player-1']);
  for (let x = 0; x < L.config.cols; x++) s4.well[L.config.wellRows - 1][x] = x % L.config.colors.length;
  s4 = L.applyAction(s4, 'player-1', L.pilot(s4), c2);
  checks.push({ name: 'a full tower row vanishes for bonus points', pass: s4.events.some(e => e.kind === 'line') && s4.score >= L.config.lineScore });
  return { pass: checks.every(c => c.pass), checks };
}

window.__omGame = { getState: () => ({ ...state, rules: L.config }), getStats: () => ({ fps, tick: state.tick, entities: L.summarize(state).objects }), sendAction: a => { if (!running) begin(); send(a); }, runSelfTests };
ui.title.textContent = T.title; ui.sub.textContent = T.goal; ui.btn.textContent = T.start; document.title = T.title;
if (new URLSearchParams(location.search).has('autostart')) begin();
requestAnimationFrame(frame);
