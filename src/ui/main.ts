/**
 * TideLedger UI: canvas/DOM HUD, keyboard + touch input, localStorage best-run.
 * Consumes the core snapshot only — no economy math here.
 */
import {
  createGame, step, getSnapshot,
  type RunState, type MoveId, type Snapshot,
} from '../core/index.js';

const BEST_KEY = 'tideledger.best.v1';
const TICK_MS = 100; // 10 ticks/sec
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

interface BestRun { distance: number; time: number; seed: number; bestStreak: number; }

function loadBest(): BestRun | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BestRun;
    if (typeof parsed.distance !== 'number') return null;
    return {
      distance: parsed.distance,
      time: typeof parsed.time === 'number' ? parsed.time : 0,
      seed: typeof parsed.seed === 'number' ? parsed.seed : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
    };
  } catch { return null; }
}

function saveBest(best: BestRun): void {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch { /* ignore */ }
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing element #${id}`);
  return node as T;
}

const canvas = el<HTMLCanvasElement>('game-canvas');
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('canvas 2d context unavailable');
const context: CanvasRenderingContext2D = ctx;

const ui = {
  best: el('best-line'),
  tideFill: el('tide-fill'),
  distance: el('stat-distance'),
  balance: el('stat-balance'),
  debt: el('stat-debt'),
  streak: el('stat-streak'),
  tide: el('stat-tide'),
  time: el('stat-time'),
  eventLog: el('event-log'),
  overlay: el<HTMLElement>('overlay'),
  overlayTitle: el('overlay-title'),
  overlayReason: el('overlay-reason'),
  overlayStats: el('overlay-stats'),
  restart: el<HTMLButtonElement>('restart'),
};

const moveButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.moves button[data-move]'));
const moveIds: MoveId[] = ['sprint', 'dive', 'bank', 'borrow', 'brace'];

let state: RunState = createGame({ seed: (Math.random() * 0xffffffff) >>> 0 });
let best = loadBest();
let timer: number | null = null;
let lastMove: MoveId | null = null;

function render(snap: Snapshot): void {
  ui.distance.textContent = `${snap.distance.toFixed(1)} m`;
  ui.balance.textContent = String(Math.floor(snap.balance));
  ui.debt.textContent = String(Math.floor(snap.debt));
  ui.streak.textContent = String(snap.streak);
  ui.tide.textContent = `${Math.round(snap.tide * 100)}%`;
  ui.time.textContent = `${snap.time.toFixed(1)}s`;
  ui.tideFill.style.width = `${Math.min(100, snap.tide * 100)}%`;

  const legal = new Set(snap.legalMoves);
  for (const btn of moveButtons) {
    const id = btn.dataset.move as MoveId;
    btn.disabled = snap.status !== 'running' || !legal.has(id);
  }

  ui.eventLog.innerHTML = '';
  for (const ev of [...snap.events].reverse()) {
    const li = document.createElement('li');
    li.textContent = `t${ev.tick} · ${ev.message}`;
    ui.eventLog.appendChild(li);
  }

  ui.best.textContent = best ? `Best: ${best.distance.toFixed(1)} m · ${best.time.toFixed(1)}s · streak ${best.bestStreak} · seed ${best.seed}` : 'Best: —';

  drawScene(snap);

  if (snap.status === 'ended') {
    ui.overlayTitle.textContent = 'Run ended';
    ui.overlayReason.textContent = snap.endReason ?? '';
    ui.overlayStats.textContent = `Distance ${snap.distance.toFixed(1)} m · Balance ${Math.floor(snap.balance)} · Streak ${snap.bestStreak}`;
    ui.overlay.hidden = false;
    if (document.activeElement !== ui.restart) ui.restart.focus();
    if (!best || snap.distance > best.distance) {
      best = { distance: snap.distance, time: snap.time, seed: snap.seed, bestStreak: snap.bestStreak };
      saveBest(best);
      ui.best.textContent = `Best: ${best.distance.toFixed(1)} m · ${best.time.toFixed(1)}s · streak ${best.bestStreak} · seed ${best.seed}`;
    }
  } else {
    ui.overlay.hidden = true;
  }
}

function drawScene(snap: Snapshot): void {
  const w = canvas.width, h = canvas.height;
  context.clearRect(0, 0, w, h);

  // Sky
  const sky = context.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0e2430');
  sky.addColorStop(1, '#12303f');
  context.fillStyle = sky;
  context.fillRect(0, 0, w, h);

  // Ground
  const groundY = h - 60;
  context.fillStyle = '#1a2f3a';
  context.fillRect(0, groundY, w, 60);

  // Tide fill from bottom
  const tideH = Math.min(1, snap.tide) * (h - 40);
  context.fillStyle = 'rgba(45, 212, 191, 0.35)';
  context.fillRect(0, h - tideH, w, tideH);
  context.fillStyle = 'rgba(45, 212, 191, 0.6)';
  context.fillRect(0, h - tideH, w, 3);

  // Runner (simple figure)
  const runnerX = 120;
  const runnerY = groundY - 10;
  const bob = reducedMotion.matches ? 0 : Math.sin(snap.tick * 0.6) * 4;
  context.fillStyle = '#fbbf24';
  context.beginPath();
  context.arc(runnerX, runnerY - 34 + bob, 10, 0, Math.PI * 2);
  context.fill();
  context.fillRect(runnerX - 6, runnerY - 24 + bob, 12, 24);

  // Distance marker
  context.fillStyle = '#e8f4f6';
  context.font = '16px system-ui';
  context.fillText(`${snap.distance.toFixed(1)} m`, 20, 28);
}

function tick(move?: MoveId): void {
  state = step(state, move ? { move } : {});
  render(getSnapshot(state));
}

function startLoop(): void {
  if (timer !== null) window.clearInterval(timer);
  timer = window.setInterval(() => {
    if (getSnapshot(state).status !== 'running') return;
    tick(lastMove ?? undefined);
    lastMove = null;
  }, TICK_MS);
}

function restart(): void {
  state = createGame({ seed: (Math.random() * 0xffffffff) >>> 0 });
  lastMove = null;
  render(getSnapshot(state));
  startLoop();
}

function pressMove(id: MoveId): void {
  const snap = getSnapshot(state);
  if (snap.status !== 'running') return;
  if (!snap.legalMoves.includes(id)) return;
  // Queue the move; the loop tick applies it (single step per tick).
  lastMove = id;
}

moveButtons.forEach((btn) => {
  btn.addEventListener('click', () => pressMove(btn.dataset.move as MoveId));
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  const idx = ['1', '2', '3', '4', '5'].indexOf(key);
  if (idx >= 0) { pressMove(moveIds[idx]!); return; }
  if (key === ' ' || key === 'enter') {
    if (getSnapshot(state).status !== 'running') { e.preventDefault(); restart(); }
  }
});

ui.restart.addEventListener('click', restart);

render(getSnapshot(state));
startLoop();
