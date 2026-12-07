// Drop Match Tower — portrait Canvas client. Top: an empty tower that fills with the
// blocks cleared below (same column). Bottom: match-3 board, drag or tap to swap.
// A full tower row vanishes for bonus; if the tower stacks to the top, you lose.
import * as L from './logic.js';

const STRINGS = {
  en: { title: 'Drop Match Tower', goal: 'Blocks rain into the tower above — faster every level! Bottom: drag (or tap two) adjacent blocks to swap and match 3+ of a color. Clears pull the tower\'s bottom blocks down into the board, and a full tower row vanishes for +150. Some blocks are ITEMS (badged): they match any color, and when one joins a match it fires — bomb blasts its 3x3, arrows sweep a row/column to the edge, ⇄ shuffles the field. Items rain into the tower too and fire the same way up there. Match 4 in one move and one block stays behind as a directional item; match 5+ and it stays as a bomb. Pass each level by emptying the tower OR reaching its target score. Levels are ENDLESS — targets keep rising and the rain keeps getting faster. A rain block landing on a full column loses. How far can you climb?', start: 'Tap to play', win: 'Endless!', loss: 'Tower topped out!', again: 'Play again', score: 'Score', tower: 'TOWER', match: 'MATCH', level: 'Level', total: 'Total', pass: 'Level passed!', play: '▶ Start Game', lb: '🏆 Leaderboard', how: '❓ How to Play', back: '← Back', tag: 'The tower rains, the board matches — how high can you climb?', lbNote: 'Local leaderboard — this device only', lbEmpty: 'No runs yet. Be the first!', lbHint: 'Tap anywhere to return', howTitle: 'How to Play', best: 'Best', moves: 'moves', move: 'move', paused: '⏸ PAUSED', restart: '⟳ Restart', levelSuffix: '', itemsTitle: 'Items', itemBomb: 'Bomb — blasts the 3×3 area around it', itemArrows: 'Arrows ← → ↑ ↓ — sweep a whole row or column to the edge', itemShuffle: 'Shuffle ⇄ — rearranges every block on the field', itemEarn: 'Match 4 in one move → a directional item stays behind; match 5 or more → a bomb stays behind', controls: 'Controls: drag a block, or tap two adjacent blocks to swap. Keyboard: arrows move the cursor, Space swaps, P pauses.', more: '🎮 More games: Wild Gunslinger — play free' },
  'zh-CN': { title: '掉落消消塔 Drop Match Tower', goal: '上方会随机掉方块入塔，关卡越高跌得越快！下半屏：拖动（或点两只）相邻方块交换，凑三只同色消除；消除会将上方同列最底嘅方块拉落嚟补位，塔满一行成行消失 +150。部分方块系道具（有圆章标记）：道具系万能色，入到一组消除就会触发——炸弹爆开周围 3×3、箭头向嗰个方向扫成行/列、⇄ 将全场方块随机重排；道具亦会跌入塔，在上方行返相同效果。一手连四，会有一只方块留低变成方向道具；连五或以上，留低嘅系炸弹。每关过关二选一：将座塔全部清掉，或者攒够嗰关目标分。关卡系无限嘅——目标分一路升、落雨一路加速；方块跌落一列已满嘅塔顶就输，睇你冲到第几关！', start: '点击开始', win: '无限关卡', loss: '塔堆到顶了！', again: '再来一局', score: '分数', tower: '方块塔', match: '消消乐', level: '第', total: '总分', pass: '过关！', play: '▶ 开始游戏', lb: '🏆 排行榜', how: '❓ 游戏玩法', back: '← 返回', tag: '上塔落雨，下盘消消 — 睇你冲到第几关！', lbNote: '本机排行榜 · 只记录这部装置的成绩', lbEmpty: '暂无成绩，来打第一局！', lbHint: '点击画面任意处返回欢迎页', howTitle: '游戏玩法', best: '最佳', moves: '步', move: '步', paused: '⏸ 已暂停', restart: '⟳ 重新开始', levelSuffix: ' 关', itemsTitle: '道具图鉴', itemBomb: '炸弹 —— 爆开周围 3×3 范围', itemArrows: '箭头 ← → ↑ ↓ —— 向该方向扫清整行／整列', itemShuffle: '重排 ⇄ —— 全场方块随机重排', itemEarn: '一手连四 → 留下一只方向道具；连五或以上 → 留下一只炸弹', controls: '操作：拖动方块，或点两只相邻方块交换；键盘方向键移动光标、空格交换、P 暂停。', more: '🎮 更多游戏：《荒野枪神》— 免费玩' },
};
// Language: English by default (platform builds), switchable on the welcome
// screen; the choice persists in localStorage.
let lang = 'en';
try { lang = localStorage.getItem('dmt-lang') || 'en'; } catch {}
if (!STRINGS[lang]) lang = 'en';
let T = STRINGS[lang];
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

let lastInputAt = performance.now(), hintSwap = null, hintAt = 0;
const floaters = []; // floating score text (presentation only): { text, wx, wz, born, big }
const fx = [];       // item visual effects (presentation only): { type, zone, x, z, dir, born }
// Explosion sprites: ansimuz Explosion Animations Pack (CC0), embedded so the game stays single-file portable.
const FXIMG = { bomb: new Image(), pop: new Image() };
FXIMG.bomb.src = 'data:image/png;base64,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';
FXIMG.pop.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAVAAAAAwCAMAAABwtdIFAAAAAXNSR0IArs4c6QAAADBQTFRFAAAA/+yRAAAA/zwAWRwK/6YZfTUg/////24w4GEq7WYs5Ycp5Wcw/0ESmDYVpzsX4WTrgwAAABB0Uk5TAP///////////////////8BQi0MAAARASURBVGiB7ZqLjuMgDEUTVUklFIn//9sNYIMJ+JFq6GZ2udK0DbVpe8ZgA1mWqampqalfp/UjG4vXfyoT0MZoAg3qUjChaYhOoFEdDG3wdR1PK+/vev0H6kyGRjQ+SOin74Kets/Y4Wm3mX9Hm/huO3TvAfXeW/mgpfdGp937HZ49vHyCZKANQCvQBMQMJ5tmrovmtAPF/UEwgxSgNUHnqkuJLbJ5nTJQ9ZWwB0EkPh/Fc9nMRJ3bXBB5R3T0GejrHtDSJjjsyPFZOE+g6hAGom4LIkRlnhnmqyAVzdtsZM1N4/RJbWICGmwS0MAUmyUnfxcoeSx9aF9ttD4AuhmSTCKagW5x8Av2EG2vWuZiqHTz94FmOHrcRR3HCfQIUvpd18LzjNGIlRMmawRZHow/A7p5UojaeAaQ27YeAY9MNGaki9gYBaAJJ2abFKNs90w08h5fSkXrtsQfayoWj4PyUYwTUEe5cqYUaC7wxUHPZnfOAWvQwbLjiUpAVytQl4wcDnlpzIeHxBMbXnyIlvVRvi5Eew5Qfw4nCrG5WolGoGF6XM1jPr1wCzuJrqXwp3EmjXl/XcFrQJsV/CiyAc/7/QZAuv2RaAJRDWglISsFotcVDxCVeF6A+l4ZlYT4CNBB4z+EWwK63gAaPc6BH7zMH+WUpISVJ14DUMY6PdMWqWht2Y2aUVOAYozq9hFocVA8HF31u5CfGEO6fs8toZE1922LBLRhNw7oVoDq5mkGLUDlMR+TErnSA5Qk9esi/WJ+bZdXVZ3dz2HpCfi834pdzEUpx79xyKtAaQjXV5V8G6FJfJLv9GDZv/uGAKgcn5DaIcfnLKYArdKQ44kC0KZWZ5dKGV815Qob9xCiX9mnj3ysZehWsnwIUBGouxSrASgz6IEnbfBYiHbNcalawOaWXv/7ZV95aPUUGFnr+rMOjShNZVMBuuEn8UB9WnGWa48L0Q6hCqin8y0XoBko7DAbfurHMhf1UUcgCSslZXuEruQX+OPTfLUs8oToLaCMGqDxyvBzP5GxAkWltVJ4VHh29kbEQrTQy8cfZ9nUHfP1UDcBhaFOz+gGAb19+n2EYX/o+3c9oGwhWnaaUmpHPv059LpUUoFel0pDgX7iY3NyeAKScfJbzDDAw0t6ntTn2ezclemTm0RNX/hHNBDoEgCmAyUXT+sk21w6xU2nJYFkN5ilTT3bdwM944aHD26ScVJ4JpXTTnoIwlqjE13Q/1agps39tQl+/f/gy9mHsBmKtktV2qsL+qiK35f2nA0yAO3cLmK4gyTtL2EFGuFwTlUmKvujwg5Jm4kec8eD6dSz16i50bSteRGgngDlOycBiU8P4anei8NQMN81ZugrqKpDVZ4LrUO/dSTyU2IYDLnl0zJ1VnrO1GkWC850i8TdT7vJ81dFZhLPxAL0R7/KPyGJmk50Am0kIplAp6ampqai/gBGWkMnKP1sWgAAAABJRU5ErkJggg==';
const FXSHEET = { bomb: { frames: 8, fw: 64, fh: 64 }, pop: { frames: 7, fw: 48, fh: 48 } };
function begin() { audio.unlock(); lastInputAt = performance.now(); hintSwap = null; if (screen !== 'game') { if (GD.active) GD.interstitial(() => enterGame()); else enterGame(); return; } if (!running) { running = true; ui.card.hidden = true; } else if (state.result) { adGate(() => { send({ type: 'restart' }); ui.card.hidden = true; paused = !!GD.saved; PG.msg('gameplay_started'); PG.track('run_start', {}); }); } }
function send(action) {
  if (action.type === 'swap') { lastInputAt = performance.now(); hintSwap = null; }
  ctx.now = ctx.tick * 1000 / L.meta.tickRate;
  if (!L.validateAction(state, state.selfId, action, ctx)) return;
  const prevB = state.board, prevW = state.well;
  const swapPair = action.type === 'swap' ? { a: { x: action.x1, z: action.z1 }, b: { x: action.x2, z: action.z2 } } : null;
  state = L.applyAction(state, state.selfId, action, ctx);
  if (action.type === 'restart') { lastEvent = 0; selected = null; anims.clear(); ghosts = []; return; }
  diffBoard(prevB, state.board, swapPair);
  diffWell(prevW, state.well);
  for (const e of state.events) if (e.id > lastEvent) { lastEvent = e.id; onEvent(e); } // pump here too: swap feedback (sound/fx) must not depend on the frame loop's pause state
}

// ---- Jelly animation layer (presentation only; logic state stays authoritative) ----
// Per-cell underdamped springs give squash-and-stretch: blocks slide, overshoot and
// wobble instead of teleporting. Same-colour neighbours get goo bridges (see draw()).
const anims = new Map(); // 'b:x:z' board cell, 'w:x:r' tower cell -> spring state
let ghosts = [];         // cleared blocks pop + fade instead of vanishing
const newSpring = (ox = 0, oy = 0, s = 1) => ({ ox, oy, sx: s, sy: s, vx: 0, vy: 0, vsx: 0, vsy: 0 });
function springStep(a, dt) {
  const K = 300, D = 15; // stiffness / damping: a few visible wobbles, settles in ~0.45 s
  a.vx += (-K * a.ox - D * a.vx) * dt; a.vy += (-K * a.oy - D * a.vy) * dt;
  a.vsx += (-K * (a.sx - 1) - D * a.vsx) * dt; a.vsy += (-K * (a.sy - 1) - D * a.vsy) * dt;
  a.ox += a.vx * dt; a.oy += a.vy * dt; a.sx += a.vsx * dt; a.sy += a.vsy * dt;
}
const settled = a => Math.abs(a.ox) < 0.002 && Math.abs(a.oy) < 0.002 && Math.abs(a.sx - 1) < 0.004 && Math.abs(a.sy - 1) < 0.004 && Math.abs(a.vx) < 0.02 && Math.abs(a.vy) < 0.02;
// Match old board cells to new ones column by column (bottom-up colour matching):
// survivors slide from their old row, new blocks drop in from above, the rest pop as ghosts.
function diffBoard(oldB, newB, swapPair) {
  const { cols, boardRows } = L.config, now = performance.now();
  let eff = oldB;
  if (swapPair) { eff = oldB.map(r => r.slice()); const t = eff[swapPair.a.z][swapPair.a.x]; eff[swapPair.a.z][swapPair.a.x] = eff[swapPair.b.z][swapPair.b.x]; eff[swapPair.b.z][swapPair.b.x] = t; }
  for (let x = 0; x < cols; x++) {
    const oldS = [], newS = [];
    for (let i = 0; i < boardRows; i++) { oldS.push(eff[boardRows - 1 - i][x]); newS.push(newB[boardRows - 1 - i][x]); }
    const used = new Array(boardRows).fill(false);
    for (let j = 0; j < boardRows; j++) {
      const z = boardRows - 1 - j;
      let k = -1;
      for (let m = 0; m < boardRows; m++) if (!used[m] && oldS[m] === newS[j]) { k = m; break; }
      if (k === -1) { anims.set(`b:${x}:${z}`, newSpring(0, -(j + 1.5) * BOARD_H, 0.9)); continue; }
      used[k] = true;
      const zOld = boardRows - 1 - k, dy = (zOld - z) * BOARD_H;
      if (dy !== 0 || (swapPair && ((swapPair.a.x === x && swapPair.a.z === z) || (swapPair.b.x === x && swapPair.b.z === z)))) {
        const a = newSpring(0, dy, 1); if (dy < 0) { a.sy = 1.12; a.sx = 0.92; } // falling: stretch, then squash on the spring's overshoot
        anims.set(`b:${x}:${z}`, a);
      }
    }
    for (let m = 0; m < boardRows; m++) if (!used[m] && oldS[m] != null) ghosts.push({ zone: 'b', x, z: boardRows - 1 - m, color: oldS[m], born: now });
  }
  if (swapPair) for (const [p, q] of [[swapPair.a, swapPair.b], [swapPair.b, swapPair.a]]) {
    const key = `b:${p.x}:${p.z}`, a = anims.get(key) || newSpring();
    a.ox = (q.x - p.x) * CELL; a.oy = (q.z - p.z) * BOARD_H; a.vx = 0; a.vy = 0;
    anims.set(key, a);
  }
}
function diffWell(oldW, newW) {
  const { cols, wellRows } = L.config;
  for (let r = 0; r < wellRows; r++) for (let x = 0; x < cols; x++)
    if (oldW[r][x] == null && newW[r][x] != null) anims.set(`w:${x}:${r}`, newSpring(0, -0.35, 0.45)); // tower blocks pop in with a jelly swell
}
// Visual transform of a board cell: spring offset + drag pull (the dragged block leans
// with the finger and same-colour neighbours get tugged along — the sticky effect).
function cellVisual(x, z) {
  const a = anims.get(`b:${x}:${z}`);
  let ox = a ? a.ox : 0, oy = a ? a.oy : 0, sx = a ? a.sx : 1, sy = a ? a.sy : 1;
  if (drag && !drag.fired && running && !state.result) {
    const ddx = drag.dxw || 0, ddz = drag.dzw || 0;
    if (x === drag.x && z === drag.z) {
      ox += ddx; oy += ddz;
      const ax = Math.min(1, Math.abs(ddx) / CELL), az = Math.min(1, Math.abs(ddz) / BOARD_H);
      sx *= 1 + 0.16 * ax - 0.05 * az; sy *= 1 + 0.16 * az - 0.05 * ax;
    } else if (Math.abs(x - drag.x) + Math.abs(z - drag.z) === 1 && state.board[z][x] === state.board[drag.z][drag.x]) {
      ox += ddx * 0.3; oy += ddz * 0.3; // same-colour neighbour sticks and gets pulled
    }
  }
  return { ox, oy, sx, sy };
}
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
  drag.dxw = Math.max(-CELL * 0.75, Math.min(CELL * 0.75, dxw));
  drag.dzw = Math.max(-BOARD_H * 0.75, Math.min(BOARD_H * 0.75, dzw));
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
addEventListener('focus', () => { paused = false; audio.unlock(); });
ui.card.addEventListener('click', begin);
ui.restart.addEventListener('click', () => send({ type: 'restart' }));
ui.mute.addEventListener('click', () => { audio.muted = !audio.muted; ui.mute.textContent = audio.muted ? '🔇' : '🔊'; });

const audio = { ctx: null, muted: false,
  unlock() { try { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch {} },
  blip(freq, dur = 0.08, type = 'triangle', gain = 0.06, slide = 0) { if (!this.ctx || this.muted) return; if (this.ctx.state === 'suspended') this.ctx.resume(); const t = this.ctx.currentTime + 0.01, o = this.ctx.createOscillator(), v = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur); v.gain.setValueAtTime(gain, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(v).connect(this.ctx.destination); o.start(t); o.stop(t + dur); } };
addEventListener('pointerdown', () => { audio.unlock(); if (running && !state.result) paused = false; });

// ---- Playgama Bridge (defensive: a silent no-op anywhere else) ----
// One build runs on Playgama, GitHub Pages and itch.io. All bridge access
// goes through these helpers and swallows failures; gameplay never depends
// on the bridge. The interstitial gate itself falls back to a timer.
const PG = {
  ready: false, lastAd: 0,
  msg(m) { try { if (window.bridge && bridge.platform) bridge.platform.sendMessage(m); } catch {} },
  track(name, params) { try { if (window.bridge && bridge.analytics && typeof bridge.analytics.send === 'function') bridge.analytics.send(name, params || {}); } catch {} },
  init() {
    try {
      if (!window.bridge || typeof bridge.initialize !== 'function') return;
      let done = false;
      const ready = () => { PG.ready = true; PG.msg('game_ready'); PG.adoptLanguage(); };
      const t = setTimeout(() => { if (!done) { done = true; ready(); } }, 4000);
      bridge.initialize().then(() => { if (!done) { done = true; clearTimeout(t); ready(); } }).catch(() => { if (!done) { done = true; clearTimeout(t); } });
      try { if (bridge.advertisement && typeof bridge.advertisement.setMinimumDelayBetweenInterstitial === 'function') bridge.advertisement.setMinimumDelayBetweenInterstitial(60); } catch {}
    } catch {}
  },
  adoptLanguage() {
    // Platform language is only a hint: a stored player choice always wins,
    // and anything other than Chinese falls back to the English default.
    try {
      if (localStorage.getItem('dmt-lang')) return;
      const pl = (window.bridge && bridge.platform && bridge.platform.language) || '';
      const mapped = String(pl).toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
      if (mapped !== lang) { lang = mapped; T = STRINGS[lang]; applyLang(); }
    } catch {}
  },
  interstitial(proceed) {
    try {
      if (!window.bridge || !bridge.advertisement || typeof bridge.advertisement.showInterstitial !== 'function') { proceed(); return; }
      if (Date.now() - PG.lastAd < 61000) { proceed(); return; }
      PG.lastAd = Date.now();
      let went = false; const go = () => { if (!went) { went = true; proceed(); } };
      try {
        const ad = bridge.advertisement, evt = (bridge.EVENT_NAME && bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED) || 'interstitial_state_changed';
        if (typeof ad.on === 'function') ad.on(evt, s => { if (s === 'closed' || s === 'failed') go(); });
        else if (typeof ad.addEventListener === 'function') ad.addEventListener(evt, s => { if (s === 'closed' || s === 'failed') go(); });
      } catch {}
      bridge.advertisement.showInterstitial();
      setTimeout(go, 3000); // ad skipped/closed silently — start anyway
    } catch { proceed(); }
  },
};
addEventListener('load', () => PG.init());

// ---- GameDistribution (GD build only; a no-op everywhere else) ----
// Active only when the GD build's injected snippet defined GD_OPTIONS.
// Events arrive through window.__gdHandler; the snippet queues any that
// fire before this module registers. SDK rules honoured: SDK_GAME_PAUSE
// pauses + mutes while an ad plays, SDK_GAME_START restores; ads are
// requested only from click handlers at natural breaks (pre-roll on the
// first Start, mid-roll on Play Again), never mid-gameplay.
const GD = {
  active: typeof window !== 'undefined' && !!window.GD_OPTIONS,
  ready: false, lastAd: 0, waiter: null, saved: null,
  onEvent(e) {
    try {
      if (!e || !e.name) return;
      if (e.name === 'SDK_READY') GD.ready = true;
      else if (e.name === 'SDK_GAME_PAUSE') { if (!GD.saved) { GD.saved = { paused, muted: audio.muted }; if (running && !state.result) paused = true; audio.muted = true; } }
      else if (e.name === 'SDK_GAME_START') { if (GD.saved) { paused = GD.saved.paused; audio.muted = GD.saved.muted; GD.saved = null; } if (GD.waiter) GD.waiter(); }
      else if (e.name === 'SDK_ERROR') { if (GD.waiter) GD.waiter(); }
    } catch {}
  },
  interstitial(proceed) {
    try {
      if (!GD.active || !GD.ready || typeof window.gdsdk === 'undefined' || !window.gdsdk || typeof window.gdsdk.showAd !== 'function') { proceed(); return; }
      if (Date.now() - GD.lastAd < 60000) { proceed(); return; }
      GD.lastAd = Date.now();
      let went = false; const go = () => { if (!went) { went = true; GD.waiter = null; proceed(); } };
      GD.waiter = go;
      try { const p = window.gdsdk.showAd(); if (p && typeof p.then === 'function') p.then(go, go); } catch { go(); return; }
      setTimeout(go, 6000); // SDK silent — start anyway
    } catch { proceed(); }
  },
};
if (GD.active) {
  window.__gdHandler = e => GD.onEvent(e);
  if (Array.isArray(window.__gdQueue)) { const q = window.__gdQueue; window.__gdQueue = []; for (const e of q) GD.onEvent(e); }
}
// One ad gate for the Play Again break: whichever portal SDK is present.
function adGate(proceed) { if (typeof window !== 'undefined' && window.bridge) PG.interstitial(proceed); else if (GD.active) GD.interstitial(proceed); else proceed(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) audio.unlock(); });
let banner = null; // transient level-pass banner { text, until }
function onEvent(e) {
  if (e.kind === 'match') {
    audio.blip(560 + (e.chain || 1) * 120, 0.09);
    floaters.push({ text: '+' + (e.cells || 0) * 10 * (e.chain || 1), wx: L.config.W / 2 + (Math.random() - 0.5) * 1.6, wz: BOARD_Z + 2.2, born: performance.now(), big: false });
    if ((e.chain || 1) >= 2) floaters.push({ text: (T === STRINGS['zh-CN'] ? '连锁 ×' : 'COMBO ×') + e.chain, wx: L.config.W / 2, wz: BOARD_Z + 1.1, born: performance.now(), big: true });
  }
  if (e.kind === 'spawn') { audio.blip(990, 0.14, 'triangle', 0.07, 220); floaters.push({ text: '★', wx: L.config.W / 2, wz: BOARD_Z + 3.4, born: performance.now(), big: true }); if (e.x != null) fx.push({ type: 'spawn', zone: 'board', x: e.x, z: e.z, born: performance.now() }); }
  if (e.kind === 'item' && e.x != null) {
    const t = e.item, nowFx = performance.now();
    if (t === 'bomb') { fx.push({ type: 'bomb', zone: e.zone, x: e.x, z: e.z, born: nowFx }); fx.push({ type: 'sprite', img: 'bomb', zone: e.zone, x: e.x, z: e.z, size: e.zone === 'well' ? 2.8 : 4.0, dur: 520, born: nowFx }); }
    if (t === 'left' || t === 'right' || t === 'up' || t === 'down') {
      // Explosion trail along the sweep path, staggered by distance from the item.
      const rows = e.zone === 'well' ? L.config.wellRows : L.config.boardRows;
      const dx = t === 'left' ? -1 : t === 'right' ? 1 : 0, dz = t === 'up' ? -1 : t === 'down' ? 1 : 0;
      let cxp = e.x, czp = e.z, step = 0;
      while (true) { cxp += dx; czp += dz; step++; if (cxp < 0 || cxp >= L.config.cols || czp < 0 || czp >= rows) break; fx.push({ type: 'sprite', img: 'pop', zone: e.zone, x: cxp, z: czp, size: 1.5, dur: 300, born: nowFx + step * 45 }); }
    }
    else if (t === 'left') fx.push({ type: 'beamH', zone: e.zone, x: e.x, z: e.z, dir: -1, born: nowFx });
    else if (t === 'right') fx.push({ type: 'beamH', zone: e.zone, x: e.x, z: e.z, dir: 1, born: nowFx });
    else if (t === 'up') fx.push({ type: 'beamV', zone: e.zone, x: e.x, z: e.z, dir: -1, born: nowFx });
    else if (t === 'down') fx.push({ type: 'beamV', zone: e.zone, x: e.x, z: e.z, dir: 1, born: nowFx });
    else if (t === 'shuffle') fx.push({ type: 'shuffle', zone: e.zone, x: e.x, z: e.z, born: nowFx });
  }
  if (e.kind === 'item') {
    if (e.item === 'bomb') audio.blip(95, 0.38, 'sawtooth', 0.1, -45);
    else if (e.item === 'shuffle') { audio.blip(420, 0.1, 'triangle', 0.07, 260); setTimeout(() => audio.blip(680, 0.12, 'triangle', 0.07, -220), 80); }
    else audio.blip(520, 0.16, 'square', 0.05, 380); // directional sweep
  }
  if (e.kind === 'line') { audio.blip(880, 0.12); setTimeout(() => audio.blip(1174, 0.16), 70); floaters.push({ text: '+' + 150 * (e.lines || 1), wx: L.config.W / 2, wz: WELL_Z + 3.2, born: performance.now(), big: false }); if (e.rows) for (const r of e.rows) for (let lx = 0; lx < L.config.cols; lx++) fx.push({ type: 'sprite', img: 'pop', zone: 'well', x: lx, z: r, size: 1.6, dur: 320, born: performance.now() + lx * 55 }); }
  if (e.kind === 'level') { PG.track('level_pass', { level: e.level }); banner = { text: T === STRINGS['zh-CN'] ? `${T.pass}第 ${e.level} 关` : `${T.pass} Level ${e.level}`, until: performance.now() + 1700 }; audio.blip(740, 0.12); setTimeout(() => audio.blip(988, 0.14), 80); setTimeout(() => audio.blip(1318, 0.2), 160); }
  if (e.kind === 'shuffle') audio.blip(300, 0.15, 'triangle', 0.05, 200);
  if (e.kind === 'win' || e.kind === 'topout') { audio.blip(e.kind === 'win' ? 880 : 170, 0.45, 'triangle', 0.08, e.kind === 'win' ? 420 : -90); showEnd(); }
}
function showEnd() {
  PG.msg('gameplay_stopped'); PG.track('run_end', { score: state.score, level: state.level, moves: state.moves });
  ui.card.appendChild(ui.btn); // …and moves back to the game-over card when a run ends
  const runKey = state.score + ':' + state.level + ':' + state.moves;
  if (recordedRun !== runKey) { recordedRun = runKey; recordScore(); }
  state.best = Math.max(state.best, state.score); try { localStorage.setItem(STORE, state.best); } catch {}
  ui.title.textContent = state.result === 'win' ? T.win : T.loss;
  ui.sub.textContent = `${T.total} ${state.score} · ${T.best} ${state.best} · ${T.level} ${state.level}${T.levelSuffix} · ${state.moves} ${state.moves === 1 ? T.move : T.moves}`;
  ui.btn.textContent = T.again; ui.card.hidden = false;
}

// ---- Welcome / leaderboard / how-to screens, over an AI attract-mode demo ----
// The demo is a separate pilot-played state swapped into `state` while any menu
// screen is up; the player's real state waits in realState. Welcome and the
// leaderboard auto-switch every 30s; tapping the leaderboard returns at once.
const el = {};
let screen = 'welcome', cycleTimer = null, recordedRun = null;
const demoCtx = { tick: 0, now: 0 };
let realState = null, demoMoveAt = 0;
const LB_KEY = 'dmt-scores-v1';
function loadScores() { try { return JSON.parse(localStorage.getItem(LB_KEY)) || []; } catch { return []; } }
function recordScore() { const arr = loadScores(); arr.push({ s: state.score, l: state.level, m: state.moves, d: Date.now() }); arr.sort((a, b) => b.s - a.s); try { localStorage.setItem(LB_KEY, JSON.stringify(arr.slice(0, 10))); } catch {} }
function renderLeaderboard() {
  const arr = loadScores(), medals = ['🥇', '🥈', '🥉'];
  el.lbList.innerHTML = arr.length ? arr.map((r, i) => { const dt = new Date(r.d); return `<li><span class="rk">${medals[i] || (i + 1) + '.'}</span><span class="sc">${r.s}</span><span class="meta">Lv ${r.l} · ${r.m} ${r.m === 1 ? T.move : T.moves} · ${dt.getMonth() + 1}/${dt.getDate()}</span></li>`; }).join('') : `<li class="empty">${T.lbEmpty}</li>`;
}
function showScreen(name) {
  screen = name; clearTimeout(cycleTimer);
  if (name === 'welcome') { el.wBtns.prepend(ui.btn); ui.btn.textContent = T.play; } // the shared #start button lives on the welcome screen…
  el.welcome.hidden = name !== 'welcome';
  el.leaderboard.hidden = name !== 'leaderboard';
  el.howto.hidden = name !== 'howto';
  if (name === 'leaderboard') renderLeaderboard();
  if (name === 'welcome' || name === 'leaderboard') cycleTimer = setTimeout(() => showScreen(name === 'welcome' ? 'leaderboard' : 'welcome'), 30000);
}
function enterGame() {
  clearTimeout(cycleTimer);
  screen = 'game';
  el.welcome.hidden = true; el.leaderboard.hidden = true; el.howto.hidden = true;
  state = realState;
  lastEvent = realState.events.length ? realState.events[realState.events.length - 1].id : 0;
  anims.clear(); ghosts = []; acc = 0;
  running = true; paused = GD.saved ? true : false; ui.card.hidden = true;
  audio.unlock(); lastInputAt = performance.now();
  PG.msg('gameplay_started'); PG.track('run_start', {});
}

const step = 1000 / L.meta.tickRate; let acc = 0, last = performance.now(), frames = 0, fps = 0, fpsT = last;
function frame(now) {
  const dt = Math.min(100, now - last); last = now; frames++; if (now - fpsT > 1000) { fps = frames; frames = 0; fpsT = now; }
  if (screen !== 'game') {
    // Attract mode: the AI pilot plays the demo state behind the menu screens.
    acc += dt;
    const prevWd = state.well.map(r => r.slice());
    while (acc >= step) { acc -= step; demoCtx.tick++; demoCtx.now = demoCtx.tick * 1000 / L.meta.tickRate; state = L.applyAction(state, null, { type: 'tick' }, demoCtx); }
    diffWell(prevWd, state.well);
    demoMoveAt -= dt;
    if (demoMoveAt <= 0 && !state.result) {
      demoMoveAt = 330;
      const mv = L.pilot(state);
      if (mv) { const pB = state.board, pW = state.well; state = L.applyAction(state, state.selfId, mv, demoCtx); diffBoard(pB, state.board, { a: { x: mv.x1, z: mv.z1 }, b: { x: mv.x2, z: mv.z2 } }); diffWell(pW, state.well); }
    }
    if (state.result) { state = L.setup(demoCtx, ['player-1']); anims.clear(); ghosts = []; }
  } else if (running && !paused && !state.result) {
    acc += dt;
    const prevW = state.well.map(r => r.slice());
    while (acc >= step) { acc -= step; ctx.tick++; ctx.now = ctx.tick * 1000 / L.meta.tickRate; state = L.applyAction(state, null, { type: 'tick' }, ctx); }
    diffWell(prevW, state.well);
    for (const e of state.events) if (e.id > lastEvent) { lastEvent = e.id; onEvent(e); }
  } else if (state.result && ui.card.hidden) showEnd();
  const sdt = Math.min(0.033, dt / 1000);
  for (const [k, a] of anims) { springStep(a, sdt); if (settled(a)) anims.delete(k); }
  ghosts = ghosts.filter(gh => now - gh.born < 200);
  draw(); requestAnimationFrame(frame);
}

function block(x, z, c, size, r) {
  g.fillStyle = L.config.colors[c];
  g.beginPath(); g.roundRect(sx(x), sz(z), size * scale, size * scale, r * scale); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.roundRect(sx(x) + size * 0.18 * scale, sz(z) + size * 0.12 * scale, size * 0.64 * scale, size * 0.26 * scale, r * 0.7 * scale); g.fill();
}
// Jelly block: a rounded rect centred at (cx, cz) with independent width/height scale.
function jelly(cx, cz, c, w, h, r) {
  g.fillStyle = L.config.colors[c];
  g.beginPath(); g.roundRect(sx(cx - w / 2), sz(cz - h / 2), w * scale, h * scale, r * scale); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.roundRect(sx(cx - w * 0.32), sz(cz - h * 0.38), w * 0.64 * scale, h * 0.26 * scale, r * 0.7 * scale); g.fill();
}
// Item badge: a white medallion with the effect glyph (bomb drawn as a dark ball).
const ITEM_GLYPH = { left: '←', right: '→', up: '↑', down: '↓', shuffle: '⇄' };
function badge(cx, cz, type, r) {
  const X = sx(cx), Y = sz(cz), R = r * scale;
  if (type === 'bomb') {
    g.fillStyle = '#22252d'; g.beginPath(); g.arc(X, Y + R * 0.12, R * 0.92, 0, 7); g.fill();
    g.strokeStyle = '#9aa3af'; g.lineWidth = Math.max(1.5, R * 0.16);
    g.beginPath(); g.moveTo(X + R * 0.3, Y - R * 0.55); g.quadraticCurveTo(X + R * 0.55, Y - R * 0.95, X + R * 0.85, Y - R * 0.8); g.stroke();
    g.fillStyle = '#ffb703'; g.beginPath(); g.arc(X + R * 0.92, Y - R * 0.82, R * 0.26, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(X - R * 0.32, Y - R * 0.18, R * 0.24, 0, 7); g.fill();
    return;
  }
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
  g.fillStyle = '#22252d'; g.font = `800 ${R * 1.25}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ITEM_GLYPH[type] || '?', X, Y + R * 0.06);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL.bg; g.fillRect(0, 0, canvas.width, canvas.height);
  const grad = g.createLinearGradient(0, oy, 0, oy + L.config.H * scale); grad.addColorStop(0, PAL.bg2); grad.addColorStop(1, PAL.bg); g.fillStyle = grad; g.fillRect(ox, oy, L.config.W * scale, L.config.H * scale);
  const maxH = L.wellMax(state);
  // Well panel
  g.fillStyle = maxH >= 7 ? 'rgba(239,71,111,0.10)' : PAL.panel;
  g.beginPath(); g.roundRect(sx(GX - 0.12), sz(WELL_Z - 0.42), (CELL * L.config.cols + 0.24) * scale, (WELL_H * L.config.wellRows + 0.6) * scale, 0.16 * scale); g.fill();
  g.fillStyle = maxH >= 7 ? PAL.danger : '#9aa3af'; g.font = `700 ${0.34 * scale}px system-ui`; g.textAlign = 'left';
  g.fillText('▼ ' + T.tower + (maxH >= 7 ? ' !' : ''), sx(GX - 0.05), sz(WELL_Z - 0.12));
  for (let r = 0; r < L.config.wellRows; r++) for (let x = 0; x < L.config.cols; x++) {
    const c = state.well[r][x]; if (c == null) continue;
    const wa = anims.get(`w:${x}:${r}`);
    const wx = cellCenterX(x) + (wa ? wa.ox : 0), wz = wellCellZ(r) + (wa ? wa.oy : 0);
    jelly(wx, wz, c, 0.7 * (wa ? wa.sx : 1), 0.7 * (wa ? wa.sy : 1), 0.16);
    if (state.wellItems && state.wellItems[r][x]) badge(wx, wz, state.wellItems[r][x], 0.21);
  }
  // Divider
  g.strokeStyle = PAL.line; g.lineWidth = 0.045 * scale; g.beginPath(); g.moveTo(sx(0.35), sz(7.9)); g.lineTo(sx(L.config.W - 0.35), sz(7.9)); g.stroke();
  g.fillStyle = '#9aa3af'; g.font = `700 ${0.32 * scale}px system-ui`; g.fillText('▼ ' + T.match, sx(GX - 0.05), sz(BOARD_Z - 0.16));
  // Match board — cleared blocks pop as ghosts first
  const nowMs = performance.now();
  for (const gh of ghosts) {
    if (gh.zone !== 'b') continue;
    const age = (nowMs - gh.born) / 200;
    g.globalAlpha = Math.max(0, 1 - age);
    jelly(cellCenterX(gh.x), boardCellZ(gh.z), gh.color, 1.06 * (1 + 0.35 * age), 1.06 * (1 + 0.35 * age), 0.22);
    g.globalAlpha = 1;
  }
  // Goo bridges: same-colour neighbours are one jelly mass — a neck joins their
  // centres, and it stretches (never snaps) when one of them is dragged or slides.
  const vc = (x, z) => { const v = cellVisual(x, z); return { cx: cellCenterX(x) + v.ox, cz: boardCellZ(z) + v.oy, v }; };
  for (let z = 0; z < L.config.boardRows; z++) for (let x = 0; x < L.config.cols; x++) {
    const c = state.board[z][x]; if (c == null) continue;
    const A = vc(x, z);
    if (x + 1 < L.config.cols && state.board[z][x + 1] === c) {
      const B = vc(x + 1, z), th = 0.62 * Math.min(A.v.sy, B.v.sy);
      g.fillStyle = L.config.colors[c];
      g.fillRect(sx(A.cx), sz((A.cz + B.cz) / 2 - th / 2), (B.cx - A.cx) * scale, th * scale);
    }
    if (z + 1 < L.config.boardRows && state.board[z + 1][x] === c) {
      const B = vc(x, z + 1), th = 0.62 * Math.min(A.v.sx, B.v.sx);
      g.fillStyle = L.config.colors[c];
      g.fillRect(sx((A.cx + B.cx) / 2 - th / 2), sz(A.cz), th * scale, (B.cz - A.cz) * scale);
    }
  }
  for (let z = 0; z < L.config.boardRows; z++) for (let x = 0; x < L.config.cols; x++) {
    const c = state.board[z][x]; if (c == null) continue;
    const { cx, cz, v } = vc(x, z);
    const isSel = selected && selected.x === x && selected.z === z;
    jelly(cx, cz, c, 1.06 * v.sx, 1.06 * v.sy, 0.22);
    if (state.items && state.items[z][x]) badge(cx, cz, state.items[z][x], 0.30);
    if (isSel) { g.strokeStyle = '#ffd166'; g.lineWidth = 0.09 * scale; g.beginPath(); g.roundRect(sx(cx - 0.57), sz(cz - 0.57), 1.14 * scale, 1.14 * scale, 0.24 * scale); g.stroke(); }
  }
  // Keyboard cursor
  if (running && !state.result) { g.strokeStyle = 'rgba(238,240,243,0.5)'; g.lineWidth = 0.05 * scale; g.beginPath(); g.roundRect(sx(cellCenterX(cursor.x) - 0.59), sz(boardCellZ(cursor.z) - 0.59), 1.18 * scale, 1.18 * scale, 0.26 * scale); g.stroke(); }
  // Hint (Juice Fresh's TipsManager, presentation only): after 4 idle seconds,
  // pulse the two cells of the pilot's suggested swap.
  if (running && !paused && !state.result && performance.now() - lastInputAt > 4000) {
    if (!hintSwap || performance.now() - hintAt > 600) { hintSwap = L.pilot(state); hintAt = performance.now(); }
    if (hintSwap) {
      g.save();
      g.globalAlpha = 0.45 + 0.4 * Math.sin(nowMs / 160);
      g.strokeStyle = '#ffd94a'; g.lineWidth = 0.09 * scale;
      for (const [hx, hz] of [[hintSwap.x1, hintSwap.z1], [hintSwap.x2, hintSwap.z2]]) {
        g.beginPath(); g.roundRect(sx(cellCenterX(hx) - 0.57), sz(boardCellZ(hz) - 0.57), 1.14 * scale, 1.14 * scale, 0.24 * scale); g.stroke();
      }
      g.restore();
    }
  }
  // Floating score text.
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i], age = nowMs - f.born;
    if (age > 950) { floaters.splice(i, 1); continue; }
    g.save();
    g.globalAlpha = 1 - age / 950;
    g.fillStyle = f.big ? '#ffd94a' : '#eaf6ff';
    g.font = `800 ${(f.big ? 0.62 : 0.4) * scale}px system-ui`; g.textAlign = 'center';
    g.fillText(f.text, sx(f.wx), sz(f.wz - age / 950 * 0.9));
    g.restore();
  }
  g.textAlign = 'left';
  if (paused && running && !state.result) { g.globalAlpha = 0.82; g.fillStyle = '#10131c'; g.beginPath(); g.roundRect(sx(L.config.W / 2 - 1.9), sz(4.25), 3.8 * scale, 0.95 * scale, 0.2 * scale); g.fill(); g.globalAlpha = 1; g.fillStyle = '#ffd94a'; g.font = `700 ${0.52 * scale}px system-ui`; g.textAlign = 'center'; g.fillText(T.paused, sx(L.config.W / 2), sz(4.85)); g.textAlign = 'left'; }
  // Item visual effects: bomb shockwave, directional beams, shuffle swirl, spawn burst.
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i], age = nowMs - f.born, dur = f.dur || (f.type === 'spawn' ? 450 : f.type === 'shuffle' ? 420 : 340);
    if (age < 0) continue; // staggered trail entry, not due yet
    if (age > dur) { fx.splice(i, 1); continue; }
    const p = age / dur, fade = 1 - p;
    const cxw = cellCenterX(f.x), czw = f.zone === 'well' ? wellCellZ(f.z) : boardCellZ(f.z), k = f.zone === 'well' ? 0.7 : 1;
    if (f.type === 'sprite') {
      const img = FXIMG[f.img], sh = FXSHEET[f.img];
      if (img.complete && img.naturalWidth) {
        const fr = Math.min(sh.frames - 1, Math.floor(p * sh.frames)), side = f.size * scale;
        g.imageSmoothingEnabled = false;
        g.drawImage(img, fr * sh.fw, 0, sh.fw, sh.fh, sx(cxw) - side / 2, sz(czw) - side / 2, side, side);
        g.imageSmoothingEnabled = true;
      }
      continue;
    }
    g.save();
    if (f.type === 'bomb') {
      g.globalAlpha = 0.55 * fade; g.fillStyle = '#ffd94a';
      g.beginPath(); g.arc(sx(cxw), sz(czw), (0.4 + 1.5 * p) * k * scale, 0, 7); g.fill();
      g.globalAlpha = fade; g.strokeStyle = '#fff3c4'; g.lineWidth = 0.12 * scale;
      g.beginPath(); g.arc(sx(cxw), sz(czw), (0.3 + 1.9 * p) * k * scale, 0, 7); g.stroke();
      g.strokeStyle = '#ffb703'; g.lineWidth = 0.07 * scale;
      for (let sIdx = 0; sIdx < 8; sIdx++) {
        const a = sIdx * Math.PI / 4 + 0.4, r0 = (0.5 + 1.2 * p) * k, r1 = r0 + 0.35 * k * fade;
        g.beginPath(); g.moveTo(sx(cxw + Math.cos(a) * r0), sz(czw + Math.sin(a) * r0)); g.lineTo(sx(cxw + Math.cos(a) * r1), sz(czw + Math.sin(a) * r1)); g.stroke();
      }
    } else if (f.type === 'beamH' || f.type === 'beamV') {
      const horiz = f.type === 'beamH';
      const maxLen = horiz ? (f.dir > 0 ? L.config.cols - 1 - f.x : f.x) + 0.5 : (f.dir > 0 ? (f.zone === 'well' ? L.config.wellRows : L.config.boardRows) - 1 - f.z : f.z) + 0.5;
      const len = maxLen * Math.min(1, p * 1.6) * k, w0 = horiz ? cxw : czw, start = w0 + f.dir * 0.2 * k, end = w0 + f.dir * len;
      for (const [hgt, alpha, col] of [[0.85, 0.30, '#ffd94a'], [0.36, 0.92, '#fff7cc']]) {
        g.globalAlpha = alpha * fade; g.fillStyle = col;
        if (horiz) g.fillRect(sx(Math.min(start, end)), sz(czw - hgt * k / 2), Math.abs(end - start) * scale, hgt * k * scale);
        else g.fillRect(sx(cxw - hgt * k / 2), sz(Math.min(start, end)), hgt * k * scale, Math.abs(end - start) * scale);
      }
    } else if (f.type === 'shuffle') {
      g.globalAlpha = 0.8 * fade; g.strokeStyle = '#7bf1a8'; g.lineWidth = 0.1 * scale;
      g.beginPath(); g.arc(sx(cxw), sz(czw), (0.4 + 2.6 * p) * k * scale, p * 5, p * 5 + 4.2); g.stroke();
      g.beginPath(); g.arc(sx(cxw), sz(czw), (0.4 + 1.8 * p) * k * scale, -p * 7, -p * 7 + 3.4); g.stroke();
    } else if (f.type === 'spawn') {
      g.globalAlpha = fade; g.strokeStyle = '#ffd94a'; g.lineWidth = 0.09 * scale;
      g.beginPath(); g.arc(sx(cxw), sz(czw), (0.25 + 0.65 * p) * scale, 0, 7); g.stroke();
      g.strokeStyle = '#fff3c4'; g.lineWidth = 0.06 * scale;
      for (let sIdx = 0; sIdx < 4; sIdx++) {
        const a = sIdx * Math.PI / 2 + p * 2.2, r0 = 0.35 + 0.3 * p, r1 = r0 + 0.3 * fade;
        g.beginPath(); g.moveTo(sx(cxw + Math.cos(a) * r0), sz(czw + Math.sin(a) * r0)); g.lineTo(sx(cxw + Math.cos(a) * r1), sz(czw + Math.sin(a) * r1)); g.stroke();
      }
    }
    g.restore();
  }
  const lvCfg = L.levelFor(state.level);
  ui.hud.textContent = T === STRINGS['zh-CN']
    ? `第 ${state.level} 关 · ${state.levelScore}/${lvCfg.target} · 总分 ${state.score} · ${T.best} ${state.best}`
    : `Level ${state.level} · ${state.levelScore}/${lvCfg.target} · Total ${state.score} · ${T.best} ${state.best}`;
  // Level-pass banner (play continues — passing is not a settlement screen)
  if (banner && performance.now() < banner.until) {
    const bw = 5.6, bh = 1.05, bx = (L.config.W - bw) / 2, bz = 7.35;
    g.fillStyle = 'rgba(20,24,34,0.88)'; g.beginPath(); g.roundRect(sx(bx), sz(bz), bw * scale, bh * scale, 0.3 * scale); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 0.045 * scale; g.beginPath(); g.roundRect(sx(bx), sz(bz), bw * scale, bh * scale, 0.3 * scale); g.stroke();
    g.fillStyle = '#ffd166'; g.font = `800 ${0.52 * scale}px system-ui`; g.textAlign = 'center';
    g.fillText(banner.text, sx(L.config.W / 2), sz(bz + 0.72));
    g.textAlign = 'left';
  } else banner = null;
  if (debug) { g.fillStyle = '#0f0'; g.font = `${12 * dpr}px monospace`; g.fillText(`fps ${fps} tick ${state.tick} wellMax ${maxH}`, 8 * dpr, canvas.height - 8 * dpr); }
}

function runSelfTests() {
  const checks = [];
  const c2 = { tick: 0, now: 0 };
  const s = L.setup(c2, ['player-1']);
  checks.push({ name: 'initial board has no matches but has a legal swap, tower empty, items sprinkled', pass: L.findMatches(s.board, s.items).length === 0 && !!L.findSwap(s.board, s.items) && L.wellCount(s) === 0 && s.items.flat().filter(Boolean).length >= 3 });
  checks.push({ name: 'non-adjacent swap rejected', pass: L.swapMakesMatch(s.board, s.items, 0, 0, 3, 3) === false });
  checks.push({ name: 'pilot finds a swap on the opening board', pass: L.pilot(s).type === 'swap' });
  const checker = st => { for (let z = 0; z < 6; z++) for (let x = 0; x < 6; x++) { st.board[z][x] = (x + z) % 2; st.items[z][x] = null; } };
  let sw = L.setup(c2, ['player-1']); checker(sw);
  sw.board[0][0] = 0; sw.board[0][1] = 1; sw.items[0][1] = 'bomb'; sw.board[0][2] = 0;
  const wildKeys = L.findMatches(sw.board, sw.items).map(([x, z]) => x + ',' + z);
  checks.push({ name: 'an item block is a wildcard (R, item, R matches)', pass: ['0,0', '1,0', '2,0'].every(k => wildKeys.includes(k)) });
  let sb = L.setup(c2, ['player-1']); checker(sb);
  sb.board[2][0] = 0; sb.board[2][1] = 1; sb.items[2][1] = 'bomb'; sb.board[2][2] = 0; sb.board[2][3] = 0;
  sb = L.applyAction(sb, 'player-1', { type: 'swap', x1: 1, z1: 2, x2: 2, z2: 2 }, c2);
  checks.push({ name: 'a matched bomb fires and blasts its 3x3', pass: sb.events.some(e => e.kind === 'item' && e.item === 'bomb') && sb.score >= 90 });
  let st5 = L.setup(c2, ['player-1']);
  for (let x = 0; x < L.config.cols; x++) st5.well[L.config.wellRows - 1][x] = x % L.config.colors.length;
  st5.wellItems[L.config.wellRows - 1][0] = 'bomb';
  for (let t = 1; t <= 35; t++) { c2.tick = 200 + t; st5 = L.applyAction(st5, null, { type: 'tick' }, c2); }
  checks.push({ name: 'a tower item fires with the same effect up in the tower', pass: st5.events.some(e => e.kind === 'item' && e.zone === 'well') && L.wellCount(st5) <= 5 });
  let s3 = L.setup(c2, ['player-1']);
  for (let t = 1; t <= 35; t++) { c2.tick = t; s3 = L.applyAction(s3, null, { type: 'tick' }, c2); }
  checks.push({ name: 'blocks rain into the tower over time', pass: L.wellCount(s3) >= 1 });
  let s5 = L.setup(c2, ['player-1']);
  s5.levelScore = L.config.levels[0].target - 10;
  s5 = L.applyAction(s5, 'player-1', L.pilot(s5), c2);
  checks.push({ name: 'reaching the level target passes a level (no settlement)', pass: s5.level >= 2 && !s5.result && s5.events.some(e => e.kind === 'level') });
  let s6 = L.setup(c2, ['player-1']);
  s6.level = 5; s6.levelScore = L.levelFor(5).target - 10;
  s6 = L.applyAction(s6, 'player-1', L.pilot(s6), c2);
  checks.push({ name: 'endless: passing level 5 goes to level 6 (no win), and levels past 5 keep rising', pass: s6.level >= 6 && !s6.result && L.levelFor(6).target === 4400 && L.levelFor(6).spawn === 11 && L.levelFor(12).spawn === 8 });
  const pat = st => { for (let z = 0; z < 6; z++) for (let x = 0; x < 6; x++) { st.board[z][x] = (x + 2 * z) % 5; st.items[z][x] = null; } };
  let s7 = L.setup(c2, ['player-1']); pat(s7);
  s7.board[2][0] = 0; s7.board[2][1] = 0; s7.board[2][2] = 1; s7.board[2][3] = 0; s7.board[1][2] = 0;
  s7 = L.applyAction(s7, 'player-1', { type: 'swap', x1: 2, z1: 2, x2: 2, z2: 1 }, c2);
  const sp7 = s7.events.filter(e => e.kind === 'spawn');
  checks.push({ name: 'earned special: a match of 4 leaves a directional item behind', pass: sp7.length === 1 && ['left', 'right', 'up', 'down'].includes(sp7[0].item) });
  let s8 = L.setup(c2, ['player-1']); pat(s8);
  s8.board[2][0] = 0; s8.board[2][1] = 0; s8.board[2][2] = 1; s8.board[2][3] = 0; s8.board[2][4] = 0; s8.board[1][2] = 0;
  s8 = L.applyAction(s8, 'player-1', { type: 'swap', x1: 2, z1: 2, x2: 2, z2: 1 }, c2);
  const sp8 = s8.events.filter(e => e.kind === 'spawn');
  checks.push({ name: 'earned special: a match of 5 leaves a bomb behind', pass: sp8.length === 1 && sp8[0].item === 'bomb' });
  let s4 = L.setup(c2, ['player-1']);
  for (let x = 0; x < L.config.cols; x++) s4.well[L.config.wellRows - 1][x] = x % L.config.colors.length;
  for (let t = 1; t <= 35; t++) { c2.tick = 100 + t; s4 = L.applyAction(s4, null, { type: 'tick' }, c2); }
  checks.push({ name: 'a full tower row vanishes for bonus points', pass: s4.events.some(e => e.kind === 'line') && s4.score >= L.config.lineScore });
  return { pass: checks.every(c => c.pass), checks };
}

window.__omGame = { getState: () => ({ ...state, rules: L.config }), getStats: () => ({ fps, tick: state.tick, entities: L.summarize(state).objects }), sendAction: a => { if (!running) begin(); send(a); }, runSelfTests, testHooks: { GD, PG } };
ui.title.textContent = T.title; ui.sub.textContent = T.goal; ui.btn.textContent = T.start; document.title = T.title;
// Welcome screens init: stash the player's state, run the AI demo behind the menus.
for (const [k, id] of Object.entries({ welcome: 'welcome', leaderboard: 'leaderboard', howto: 'howto', wLeader: 'w-leader', wHow: 'w-how', lbList: 'lb-list', howBack: 'how-back', howBody: 'how-body', wTitle: 'w-title', wTag: 'w-tag', wLang: 'w-lang', lbTitle: 'lb-title', lbNote: 'lb-note', lbHint: 'lb-hint', howTitle: 'how-title', wPromo: 'w-promo' })) el[k] = document.getElementById(id);
el.wBtns = document.querySelector('.w-btns');
function applyLang() {
  document.title = T.title;
  el.wTitle.textContent = T.title;
  el.wTag.textContent = T.tag;
  el.wLang.textContent = lang === 'en' ? '中文' : 'EN';
  el.wLeader.textContent = T.lb; el.wHow.textContent = T.how;
  el.lbTitle.textContent = T.lb; el.lbNote.textContent = T.lbNote; el.lbHint.textContent = T.lbHint;
  el.howTitle.textContent = T.howTitle; el.howBack.textContent = T.back;
  ui.restart.textContent = T.restart;
  if (el.wPromo) el.wPromo.textContent = T.more; // absent in portal builds (stripped) — no-op there
  el.howBody.innerHTML = `<p>${T.goal}</p><p><b>${T.itemsTitle}</b><br>💣 ${T.itemBomb}<br>➤ ${T.itemArrows}<br>⇄ ${T.itemShuffle}<br>★ ${T.itemEarn}</p><p>${T.controls}</p>`;
  if (!el.welcome.hidden) ui.btn.textContent = T.play;
  if (!el.leaderboard.hidden) renderLeaderboard();
}
el.wLang.addEventListener('click', e => { e.stopPropagation(); lang = lang === 'en' ? 'zh-CN' : 'en'; T = STRINGS[lang]; try { localStorage.setItem('dmt-lang', lang); } catch {} applyLang(); });
applyLang();
realState = state;
state = L.setup(demoCtx, ['player-1']);
ui.card.hidden = true;
ui.btn.addEventListener('click', e => { e.stopPropagation(); begin(); });
el.wLeader.addEventListener('click', e => { e.stopPropagation(); showScreen('leaderboard'); });
el.wHow.addEventListener('click', e => { e.stopPropagation(); showScreen('howto'); });
el.leaderboard.addEventListener('click', () => showScreen('welcome'));
el.howBack.addEventListener('click', e => { e.stopPropagation(); showScreen('welcome'); });
showScreen('welcome');
if (new URLSearchParams(location.search).has('autostart')) begin();
requestAnimationFrame(frame);
