/* GUNS AND HOT DOGS 1 — designed by Parker */
(() => {
'use strict';
const T = THREE;
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
window.addEventListener('error', e => { if (DEBUG) $('err').textContent += e.message + ' @' + e.lineno + '\n'; });

const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : Math.floor(n).toLocaleString();
const setText = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
const show = (el, on) => el.classList.toggle('hidden', !on);

let isTouch = matchMedia('(pointer: coarse)').matches;
function enableTouch() {
  isTouch = true; document.body.classList.add('touch');
  show($('howTouch'), true); show($('howPC'), false);
  $('pauseTip').textContent = '';
}
if (isTouch) enableTouch();
window.addEventListener('touchstart', () => { if (!isTouch) enableTouch(); }, { passive: true });

/* ======================= AUDIO ======================= */
const A = { ctx: null, master: null, music: null, noiseBuf: null, muted: false };
const M = { name: null, step: 0, next: 0 };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function initAudio() {
  if (A.ctx) { A.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  A.ctx = new C();
  A.master = A.ctx.createGain(); A.master.gain.value = 0.5; A.master.connect(A.ctx.destination);
  A.music = A.ctx.createGain(); A.music.gain.value = 0.5; A.music.connect(A.master);
  const len = A.ctx.sampleRate;
  A.noiseBuf = A.ctx.createBuffer(1, len, len);
  const d = A.noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  setInterval(schedule, 40);
}
function toneAt(t, type, f0, f1, dur, vol, dest) {
  if (!A.ctx) return;
  const o = A.ctx.createOscillator(), g = A.ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dest || A.master); o.start(t); o.stop(t + dur + 0.02);
}
function noiseAt(t, dur, vol, freq, dest, type) {
  if (!A.ctx) return;
  const s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
  s.buffer = A.noiseBuf; s.loop = true; f.type = type || 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || A.master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
const tone = (type, f0, f1, dur, vol, when = 0) => A.ctx && toneAt(A.ctx.currentTime + when, type, f0, f1, dur, vol);
const noise = (dur, vol, freq, when = 0) => A.ctx && noiseAt(A.ctx.currentTime + when, dur, vol, freq);
let lastScream = 0, lastCoin = 0;
const SFX = {
  punch() { noise(0.08, 0.5, 900); tone('sine', 160, 60, 0.1, 0.4); },
  swing() { noise(0.07, 0.15, 2500); },
  pistol() { noise(0.12, 0.45, 3000); tone('square', 500, 90, 0.1, 0.14); },
  shotgun() { noise(0.25, 0.7, 1800); tone('square', 220, 50, 0.2, 0.2); },
  flame() { noise(0.14, 0.13, 1100); },
  mg() { noise(0.06, 0.4, 4000); tone('square', 380, 120, 0.05, 0.12); },
  scream() {
    if (!A.ctx || A.ctx.currentTime - lastScream < 0.05) return; lastScream = A.ctx.currentTime;
    const f = rand(900, 1500);
    tone('triangle', f, f * 1.6, 0.08, 0.13); tone('triangle', f * 1.6, f * 0.6, 0.2, 0.13, 0.08);
  },
  pickup() { tone('square', 660, 990, 0.06, 0.07); },
  throw_() { tone('sine', 500, 250, 0.08, 0.08); },
  sell() {
    if (!A.ctx || A.ctx.currentTime - lastCoin < 0.06) return; lastCoin = A.ctx.currentTime;
    tone('square', 1047, 1047, 0.07, 0.09); tone('square', 1568, 1568, 0.14, 0.09, 0.07);
  },
  buy() { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.12, 0.1, i * 0.07)); },
  nope() { tone('square', 160, 120, 0.15, 0.1); },
  hurt() { tone('sawtooth', 220, 70, 0.22, 0.25); },
  reload() { tone('square', 300, 300, 0.04, 0.08); tone('square', 450, 450, 0.04, 0.08, 0.12); },
  jump() { tone('sine', 300, 600, 0.1, 0.07); },
  jet() { noise(0.1, 0.08, 700); },
  roar() { tone('sawtooth', 110, 40, 1.0, 0.4); noise(0.9, 0.3, 400); },
  splat() { noise(0.1, 0.2, 600); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, 0.22, 0.12, i * 0.14)); },
  die() { [400, 300, 200, 100].forEach((f, i) => tone('sawtooth', f, f * 0.8, 0.2, 0.2, i * 0.15)); },
};
/* --- chiptune songs: one entry per 8th note, MIDI numbers, 0 = rest --- */
const SONGS = {
  happy: {
    bpm: 132, wave: 'square',
    lead: [76,79,84,79,76,79,84,0, 77,81,84,81,77,81,84,0, 79,83,86,83,79,77,74,71, 72,76,79,76,72,0,72,0,
           81,0,76,81,84,83,81,0, 77,0,81,84,89,88,84,0, 86,83,79,83,86,88,89,86, 84,0,79,0,84,0,0,0],
    bass: [36,0,52,0,43,0,52,0, 41,0,57,0,36,0,57,0, 43,0,59,0,38,0,59,0, 36,0,52,0,43,0,52,0,
           45,0,60,0,40,0,60,0, 41,0,57,0,36,0,57,0, 43,0,59,0,38,0,59,0, 36,0,52,0,43,0,48,0],
  },
  boss: {
    bpm: 168, wave: 'sawtooth',
    lead: [81,0,76,81,0,76,84,83, 81,0,77,81,0,77,84,81, 79,0,74,79,0,74,83,79, 80,76,71,76,80,83,88,0,
           69,72,76,81,76,72,69,72, 65,69,72,77,72,69,65,69, 67,71,74,79,74,71,67,71, 68,71,76,80,83,80,76,71],
    bass: [33,33,45,33,33,45,33,45, 29,29,41,29,29,41,29,41, 31,31,43,31,31,43,31,43, 28,28,40,28,28,40,28,40,
           33,33,45,33,33,45,33,45, 29,29,41,29,29,41,29,41, 31,31,43,31,31,43,31,43, 28,28,40,28,40,28,40,40],
  },
};
function setSong(name) {
  if (M.name === name) return;
  M.name = name; M.step = 0; M.next = A.ctx ? A.ctx.currentTime + 0.08 : 0;
}
function schedule() {
  if (!A.ctx || !M.name || A.ctx.state !== 'running') return;
  const s = SONGS[M.name], sd = 30 / s.bpm, now = A.ctx.currentTime;
  if (M.next < now) M.next = now + 0.02;
  while (M.next < now + 0.25) {
    const i = M.step, t = M.next, boss = M.name === 'boss';
    if (s.lead[i]) toneAt(t, s.wave, mtof(s.lead[i]), mtof(s.lead[i]), sd * 0.9, boss ? 0.05 : 0.06, A.music);
    if (s.bass[i]) toneAt(t, 'triangle', mtof(s.bass[i]), mtof(s.bass[i]), sd * (boss ? 0.8 : 1.4), 0.2, A.music);
    const b = i % 8;
    if (b === 0 || b === 4 || (boss && b === 3)) toneAt(t, 'sine', 150, 45, 0.12, 0.35, A.music);
    if (b === 2 || b === 6) noiseAt(t, 0.09, boss ? 0.22 : 0.12, 5000, A.music, 'highpass');
    if (b % 2 === 1 || boss) noiseAt(t, 0.03, 0.06, 8000, A.music, 'highpass');
    M.step = (i + 1) % s.lead.length; M.next += sd;
  }
}
function toggleMute() {
  A.muted = !A.muted; if (A.master) A.master.gain.value = A.muted ? 0 : 0.5;
  $('btnMute').textContent = A.muted ? '🔇' : '🔊';
}

/* ======================= GAME DATA ======================= */
const WEAPONS = [
  { name: 'Fists', kind: 'melee', dmg: 1, rate: 2.5, range: 2.6, arc: 0.5, multi: 1 },
  { name: 'Fork', kind: 'melee', dmg: 2.5, rate: 2.8, range: 3.2, arc: 0.6, multi: 1 },
  { name: 'Frying Pan', kind: 'melee', dmg: 4, rate: 2.2, range: 3.4, arc: 0.2, multi: 99 },
  { name: 'Ketchup Pistol', kind: 'gun', dmg: 7, rate: 4, range: 60, mag: 12, reload: 1.4, spread: 0.01, pellets: 1, sfx: 'pistol', col: 0xff3322 },
  { name: 'Mustard Shotgun', kind: 'gun', dmg: 6, rate: 1.5, range: 30, mag: 6, reload: 2.0, spread: 0.07, pellets: 8, sfx: 'shotgun', col: 0xffd23c },
  { name: 'Flamethrower', kind: 'flame', dmg: 3, rate: 12, range: 9, mag: 100, reload: 2.2 },
  { name: 'Machine Gun', kind: 'gun', dmg: 10, rate: 12, range: 70, mag: 60, reload: 2.5, spread: 0.025, pellets: 1, sfx: 'mg', col: 0xfff2a0 },
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const nice = x => { if (x < 100) return Math.round(x); const p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
const leveled = (key, title, icon, n, base, grow, name, desc) => ({
  key, title, icon, nodes: Array.from({ length: n }, (_, i) => ({ name: name + ' ' + ROMAN[i], cost: nice(base * Math.pow(grow, i)), desc })),
});
const BRANCHES = [
  { key: 'weapon', title: 'Weapons', icon: '🔫', nodes: [
    { name: 'Fork', cost: 30, desc: 'Pokey. Longer reach.' },
    { name: 'Frying Pan', cost: 120, desc: 'Bonks every dog in front of you.' },
    { name: 'Ketchup Pistol', cost: 450, desc: 'Your first gun!' },
    { name: 'Mustard Shotgun', cost: 1800, desc: '8 pellets of mustard.' },
    { name: 'Flamethrower', cost: 7000, desc: 'Cook them all.' },
    { name: 'Machine Gun', cost: 25000, desc: 'Two hands. Brrrrrt.' },
  ] },
  leveled('dmg', 'Damage', '💥', 10, 8, 2.3, 'Damage', '+25% damage'),
  leveled('speed', 'Hit Speed', '⚡', 6, 20, 2.8, 'Speed', '+15% hit & shoot speed'),
  leveled('money', 'Money', '💰', 10, 10, 2.4, 'Profit', '+25% money per hot dog'),
  leveled('health', 'Health', '❤️', 8, 15, 2.2, 'Health', '+25 max health'),
  leveled('throw', 'Throwing', '💪', 5, 12, 2.5, 'Throw', 'Throw cans farther & faster'),
  leveled('vac', 'Can Sucker', '🌀', 6, 15, 2.6, 'Sucker', 'Grab from farther, carry more'),
  leveled('reload', 'Reload', '🔄', 4, 200, 3, 'Reload', '20% faster reload'),
  { key: 'moves', title: 'Moves', icon: '🚀', nodes: [
    { name: 'Double Jump', cost: 250, desc: 'Jump again in the air.' },
    { name: 'Jetpack', cost: 4000, desc: 'Hold jump in the air. 5 seconds of fuel.' },
  ] },
  { key: 'free', title: 'Freedom', icon: '🚪', nodes: [
    { name: 'BUY YOUR FREEDOM', cost: 200000, desc: 'Pay off the facility... but something guards the exit.', cls: 'free' },
  ] },
];
const VAC_R = [3, 4.5, 6, 8, 10, 13, 16], VAC_CAP = [6, 12, 25, 50, 100, 200, 400];
const TYPES = {
  plain: { color: 0xd9603f, hp: 1, speed: 3.0, dmg: 0, val: 1, scale: 1, flee: true },
  angry: { color: 0xb8402c, hp: 1.3, speed: 3.1, dmg: 4, val: 1.3, scale: 1.05 },
  spicy: { color: 0xff2a12, hp: 0.9, speed: 5.2, dmg: 5, val: 1.6, scale: 0.9 },
  jumbo: { color: 0x8a3b24, hp: 4.5, speed: 2.3, dmg: 10, val: 3.5, scale: 1.7 },
  cheese: { color: 0xf2b632, hp: 2.8, speed: 3.7, dmg: 8, val: 3, scale: 1.2 },
};
const BOSS_NAMES = ['BIG FRANK', 'BIGGER FRANK', 'FRANK THE TANK', 'SIR FRANKS-A-LOT'];
const SAVE_KEY = 'gunsAndHotDogs1';

/* ======================= STATE ======================= */
const U = { weapon: 0, dmg: 0, speed: 0, money: 0, health: 0, throw: 0, vac: 0, reload: 0, moves: 0, free: 0 };
const G = { state: 'title', paused: false, treeOpen: false, wave: 1, money: 0, inBreak: true, countdown: 0, spawnQ: [], spawnT: 0,
  isFinal: false, finalPending: false, won: false, deadT: 0, kills: 0, sold: 0, time: 0, noSave: false, bossWave: false };
const P = { x: 0, y: 0, z: 8, vy: 0, yaw: 0, pitch: 0, hp: 100, ground: true, dj: false, fuel: 5, cd: 0, ammo: 0, reload: 0,
  carry: [], kick: 0, prevJump: false, bob: 0, fullT: 0 };
const maxHp = () => 100 + 25 * U.health;
const dmgMult = () => Math.pow(1.25, U.dmg);
const speedMult = () => Math.pow(1.15, U.speed);
const moneyMult = () => Math.pow(1.25, U.money);
const hpBase = () => 3 * Math.pow(1.14, G.wave - 1);

function save() {
  if (G.noSave) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ U, wave: G.wave, money: G.money, won: G.won, fin: G.finalPending, kills: G.kills, sold: G.sold })); } catch (e) {}
}
function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
function applySave(s) {
  if (!s) return;
  for (const k in U) if (typeof s.U?.[k] === 'number') U[k] = s.U[k];
  G.wave = s.wave || 1; G.money = s.money || 0; G.won = !!s.won; G.finalPending = !!s.fin; G.kills = s.kills || 0; G.sold = s.sold || 0;
}

/* ======================= WORLD ======================= */
const canvas = $('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new T.Scene();
scene.background = new T.Color(0xbdf5ff);
const camera = new T.PerspectiveCamera(75, 1, 0.05, 200);
camera.rotation.order = 'YXZ';
scene.add(camera);
scene.add(new T.HemisphereLight(0xffffff, 0xc8e89a, 2.3));
const sun = new T.DirectionalLight(0xffffff, 1.5); sun.position.set(6, 12, 4); scene.add(sun);
function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

const HX = 20, HZ = 28, WALL_H = 12, HOLE = { x: 0, z: 19, r: 3 }, TUBE = { x: 0, y: 5.5, z: -22 };
const PILLARS = [[-10, -8], [10, -8], [-10, 8], [10, 8]], PR = 0.9;
const lamCache = {};
const lam = c => lamCache[c] || (lamCache[c] = new T.MeshLambertMaterial({ color: c }));
const basic = c => new T.MeshBasicMaterial({ color: c });
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const GEO = {
  box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 12), sphere: new T.SphereGeometry(1, 12, 8),
  body: new T.CapsuleGeometry(0.3, 0.9, 4, 10), eye: new T.SphereGeometry(0.09, 8, 6), pupil: new T.SphereGeometry(0.045, 6, 5),
  leg: new T.CylinderGeometry(0.06, 0.06, 0.35, 6), brow: new T.BoxGeometry(0.16, 0.04, 0.04),
};
const MAT = { white: basic(0xffffff), black: basic(0x111111), dark: lam(0x5a2a1a) };
function addBox(w, h, d, color, x, y, z, parent) {
  const m = new T.Mesh(GEO.box, typeof color === 'number' ? lam(color) : color);
  m.scale.set(w, h, d); m.position.set(x, y, z); (parent || scene).add(m); return m;
}
let sellArrow;
(function buildWorld() {
  // floor
  const ft = canvasTex(64, 64, (g) => { g.fillStyle = '#ffe14d'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b6f24a'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); });
  ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(HX / 2, HZ / 2); ft.magFilter = T.NearestFilter;
  const floor = new T.Mesh(new T.PlaneGeometry(HX * 2, HZ * 2), new T.MeshLambertMaterial({ map: ft }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // room shell
  const wall = c => new T.MeshLambertMaterial({ color: c, side: T.BackSide });
  const room = new T.Mesh(new T.BoxGeometry(HX * 2, WALL_H, HZ * 2),
    [wall(0x3ddc6a), wall(0x3ddc6a), wall(0xfff7c2), wall(0x000000), wall(0x35c9e8), wall(0x35c9e8)]);
  room.position.y = WALL_H / 2 - 0.02; scene.add(room);
  // stripes
  for (const s of [-1, 1]) {
    addBox(0.1, 0.7, HZ * 2, 0xffe14d, s * (HX - 0.05), 1.4, 0);
    addBox(0.1, 0.35, HZ * 2, 0xff4fa3, s * (HX - 0.05), 2.2, 0);
    addBox(HX * 2, 0.7, 0.1, 0xffe14d, 0, 1.4, s * (HZ - 0.05));
    addBox(HX * 2, 0.35, 0.1, 0xff4fa3, 0, 2.2, s * (HZ - 0.05));
  }
  // ceiling lights
  for (let x = -10; x <= 10; x += 10) for (let z = -18; z <= 18; z += 12) addBox(4, 0.15, 1.2, MAT.white, x, WALL_H - 0.15, z);
  // pillars
  const pc = [0x2f7bff, 0xff4fa3, 0xff8a1f, 0x9b5cff];
  PILLARS.forEach(([x, z], i) => {
    const m = new T.Mesh(GEO.cyl, lam(pc[i])); m.scale.set(PR, WALL_H, PR); m.position.set(x, WALL_H / 2, z); scene.add(m);
    const r = new T.Mesh(GEO.cyl, lam(0xffe14d)); r.scale.set(PR + 0.15, 0.5, PR + 0.15); r.position.set(x, 0.25, z); scene.add(r);
  });
  // pipes on the walls
  for (const s of [-1, 1]) {
    const p = new T.Mesh(GEO.cyl, lam(s > 0 ? 0x2f7bff : 0xff8a1f)); p.scale.set(0.4, HZ * 2, 0.4); p.rotation.x = Math.PI / 2;
    p.position.set(s * (HX - 0.6), 9, 0); scene.add(p);
  }
  // play-place blocks in the corners
  const bc = [0xff4fa3, 0x2f7bff, 0xff8a1f, 0x9b5cff, 0xffe14d];
  [[-17, -25], [17, -25], [-17, 25], [17, 25]].forEach(([x, z], k) => {
    for (let i = 0; i < 3; i++) addBox(2 - i * 0.5, 1.2, 2 - i * 0.5, bc[(i + k) % 5], x, 0.6 + i * 1.2, z).rotation.y = i * 0.5;
  });
  // the hot dog tube
  const tubeMat = new T.MeshLambertMaterial({ color: 0xff4fa3, side: T.DoubleSide });
  const tube = new T.Mesh(new T.CylinderGeometry(2, 2, 6, 24, 1, true), tubeMat);
  tube.rotation.x = Math.PI / 2; tube.position.set(TUBE.x, TUBE.y, TUBE.z - 3); scene.add(tube);
  for (const z of [TUBE.z, TUBE.z - 2.5, TUBE.z - 5]) {
    const ring = new T.Mesh(new T.TorusGeometry(2.05, 0.25, 8, 24), lam(0xffe14d)); ring.position.set(TUBE.x, TUBE.y, z); scene.add(ring);
  }
  const back = new T.Mesh(new T.CircleGeometry(2, 24), basic(0x2a0a18)); back.position.set(TUBE.x, TUBE.y, -HZ + 0.1); scene.add(back);
  const st = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#d6336c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe14d'; g.font = '900 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('🌭 HOT DOGS 🌭', w / 2, h / 2 + 4);
  });
  const sign = new T.Mesh(new T.PlaneGeometry(9, 2.25), new T.MeshBasicMaterial({ map: st })); sign.position.set(0, 9.6, -HZ + 0.15); scene.add(sign);
  // the sell hole
  const hole = new T.Mesh(new T.CircleGeometry(HOLE.r, 32), basic(0x0a0a0a)); hole.rotation.x = -Math.PI / 2; hole.position.set(HOLE.x, 0.02, HOLE.z); scene.add(hole);
  const rim = new T.Mesh(new T.TorusGeometry(HOLE.r, 0.22, 8, 32), basic(0x39ff6a)); rim.rotation.x = Math.PI / 2; rim.position.set(HOLE.x, 0.1, HOLE.z); scene.add(rim);
  sellArrow = new T.Mesh(new T.ConeGeometry(0.8, 1.6, 4), basic(0xff6a1f)); sellArrow.rotation.x = Math.PI; sellArrow.position.set(HOLE.x, 4, HOLE.z); scene.add(sellArrow);
  const sellTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#14532d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#39ff6a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = '#eaff5a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 120px Arial'; g.fillText('$ SELL $', w / 2, 95);
    g.fillStyle = '#fff'; g.font = '900 46px Arial'; g.fillText('THROW CANS IN HOLE ⬇', w / 2, 195);
  });
  const ss = new T.Mesh(new T.PlaneGeometry(9, 4.5), new T.MeshBasicMaterial({ map: sellTex })); ss.rotation.y = Math.PI; ss.position.set(0, 6.5, HZ - 0.15); scene.add(ss);
})();

/* ---------- cans (instanced) ---------- */
const CAN_MAX = 600;
const canTex = canvasTex(128, 64, (g, w, h) => {
  g.fillStyle = '#d8dde2'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0301f'; g.fillRect(0, 12, w, 40);
  g.fillStyle = '#ffe14d'; g.font = '900 20px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HOT DOG', 32, 33); g.fillText('HOT DOG', 96, 33);
});
const canGeo = new T.CylinderGeometry(0.17, 0.17, 0.34, 10);
const canMat = new T.MeshLambertMaterial({ map: canTex });
const canMesh = new T.InstancedMesh(canGeo, canMat, CAN_MAX);
canMesh.frustumCulled = false; canMesh.count = 0; scene.add(canMesh);
const cans = [];
const dummy = new T.Object3D(), tmpCol = new T.Color(), WHITE = new T.Color(0xffffff), GOLD = new T.Color(0xffc81f);
for (let i = 0; i < CAN_MAX; i++) canMesh.setColorAt(i, WHITE);
function spawnCan(x, y, z, vx, vy, vz, val, gold, noGrab) {
  if (cans.length >= CAN_MAX) sellCan(0);
  cans.push({ x, y, z, vx, vy, vz, val, gold, rest: false, noGrab: noGrab || 0, rx: rand(6), rz: rand(6), spin: rand(4, 10) });
}
let popAmt = 0, popT = 0;
function sellCan(i) {
  const c = cans[i];
  G.money += c.val; G.sold++; popAmt += c.val; SFX.sell();
  puff(c.x, 0.3, c.z, c.gold ? 0xffc81f : 0x8dff6a, 3, 3, 0.5, 0.12);
  cans[i] = cans[cans.length - 1]; cans.pop();
}
function updateCans(dt) {
  const grabbing = input.grab && G.deadT <= 0, vr = VAC_R[U.vac], cap = VAC_CAP[U.vac];
  for (let i = cans.length - 1; i >= 0; i--) {
    const c = cans[i];
    if (c.noGrab > 0) c.noGrab -= dt;
    if (grabbing && c.noGrab <= 0) {
      const dx = P.x - c.x, dy = P.y + 1 - c.y, dz = P.z - c.z, d = Math.hypot(dx, dy, dz);
      if (d < vr) {
        if (P.carry.length < cap) {
          if (d < 1.1) { P.carry.push(c.val * (c.gold ? -1 : 1)); SFX.pickup(); cans[i] = cans[cans.length - 1]; cans.pop(); continue; }
          const s = 16 / d; c.vx = dx * s; c.vy = dy * s; c.vz = dz * s; c.rest = false;
        } else P.fullT = 0.3;
      }
    }
    if (c.rest) continue;
    c.vy -= 20 * dt;
    const hx = HOLE.x - c.x, hz = HOLE.z - c.z, hd = Math.hypot(hx, hz);
    if (hd < HOLE.r + 3 && c.y < 4 && c.noGrab > -5 && !grabbing) { c.vx += hx * 3 * dt; c.vz += hz * 3 * dt; }
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.spin * dt; c.rz += c.spin * 0.7 * dt;
    if (Math.abs(c.x) > HX - 0.3) { c.x = Math.sign(c.x) * (HX - 0.3); c.vx *= -0.4; }
    if (Math.abs(c.z) > HZ - 0.3) { c.z = Math.sign(c.z) * (HZ - 0.3); c.vz *= -0.4; }
    if (hd < HOLE.r && c.y < 0.6) { sellCan(i); continue; }
    if (c.y < 0.17) {
      c.y = 0.17; c.vy = -c.vy * 0.35; c.vx *= 0.7; c.vz *= 0.7; c.spin *= 0.6;
      if (Math.abs(c.vy) < 1.2 && Math.hypot(c.vx, c.vz) < 0.6) { c.rest = true; c.vx = c.vy = c.vz = 0; c.rx = 0; c.rz = 0; }
    }
  }
  canMesh.count = cans.length;
  for (let i = 0; i < cans.length; i++) {
    const c = cans[i];
    dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx, 0, c.rz); dummy.scale.setScalar(1); dummy.updateMatrix();
    canMesh.setMatrixAt(i, dummy.matrix); canMesh.setColorAt(i, c.gold ? GOLD : WHITE);
  }
  canMesh.instanceMatrix.needsUpdate = true; canMesh.instanceColor.needsUpdate = true;
  // money pop-ups, batched
  popT -= dt;
  if (popAmt > 0 && popT <= 0) {
    const el = document.createElement('div'); el.className = 'pop'; el.textContent = '+$' + fmt(popAmt);
    el.style.left = rand(0, 60) + 'px'; $('pops').appendChild(el); setTimeout(() => el.remove(), 1000);
    popAmt = 0; popT = 0.25; save();
  }
}
function throwCans() {
  const n = U.throw >= 5 ? 3 : U.throw >= 3 ? 2 : 1, spd = 12 + 4 * U.throw;
  camera.getWorldDirection(fwd);
  for (let k = 0; k < n && P.carry.length; k++) {
    const v = P.carry.pop(), gold = v < 0;
    spawnCan(P.x + fwd.x * 0.6, P.y + 1.5 + fwd.y * 0.6, P.z + fwd.z * 0.6,
      fwd.x * spd + rand(-0.8, 0.8), fwd.y * spd + 3 + rand(-0.5, 0.5), fwd.z * spd + rand(-0.8, 0.8), Math.abs(v), gold, 0.8);
  }
  SFX.throw_(); P.kick = 1; P.cd = 1 / (5 + 2 * U.throw);
}

/* ---------- particles (instanced) ---------- */
const PN = 400;
const pMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), PN);
pMesh.frustumCulled = false; scene.add(pMesh);
const parts = []; let pIdx = 0;
for (let i = 0; i < PN; i++) { parts.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.1, grav: 0 }); pMesh.setColorAt(i, WHITE); }
function spark(x, y, z, vx, vy, vz, col, life, size, grav) {
  const p = parts[pIdx]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life; p.size = size; p.grav = grav;
  pMesh.setColorAt(pIdx, tmpCol.set(col)); pMesh.instanceColor.needsUpdate = true; pIdx = (pIdx + 1) % PN;
}
function puff(x, y, z, col, n, spd, life, size, grav = 10) {
  for (let k = 0; k < n; k++) spark(x, y, z, rand(-spd, spd), rand(-spd, spd) + spd * 0.5, rand(-spd, spd), col, life * rand(0.6, 1), size, grav);
}
function updateParts(dt) {
  for (let i = 0; i < PN; i++) {
    const p = parts[i];
    if (p.life > 0) {
      p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(Math.max(0.0001, p.size * (p.life / p.max)));
    } else { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.0001); }
    dummy.updateMatrix(); pMesh.setMatrixAt(i, dummy.matrix);
  }
  pMesh.instanceMatrix.needsUpdate = true;
}
/* ---------- tracers ---------- */
const tracers = [];
for (let i = 0; i < 14; i++) { const m = new T.Mesh(GEO.box, basic(0xffffff)); m.visible = false; m.life = 0; scene.add(m); tracers.push(m); }
function tracer(a, b, col) {
  const m = tracers.find(t => t.life <= 0) || tracers[0];
  m.material.color.set(col); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.scale.set(0.04, 0.04, Math.max(0.1, a.distanceTo(b))); m.life = 0.07; m.visible = true;
}

/* ---------- hot dogs ---------- */
const dogs = [];
function makeDogMesh(def, kind) {
  const g = new T.Group();
  const mat = new T.MeshLambertMaterial({ color: def.color });
  const body = new T.Mesh(GEO.body, mat); body.position.y = 1.1; g.add(body);
  for (const s of [-1, 1]) {
    const e = new T.Mesh(GEO.eye, MAT.white); e.position.set(s * 0.12, 1.5, 0.25); g.add(e);
    const p = new T.Mesh(GEO.pupil, MAT.black); p.position.set(s * 0.12, 1.5, 0.33); g.add(p);
    const l = new T.Mesh(GEO.leg, MAT.dark); l.position.set(s * 0.13, 0.17, 0); g.add(l);
    if (!def.flee) { const b = new T.Mesh(GEO.brow, MAT.black); b.position.set(s * 0.12, 1.63, 0.3); b.rotation.z = s * 0.5; g.add(b); }
  }
  if (kind) { // bosses get a mustard squiggle
    for (let i = 0; i < 6; i++) { const m = addBox(0.14, 0.05, 0.05, 0xffd23c, (i % 2 ? 0.05 : -0.05), 0.6 + i * 0.12, 0.3, g); m.rotation.z = i % 2 ? 0.7 : -0.7; }
  }
  if (kind === 'final') {
    for (const s of [-1, 1]) {
      const bun = new T.Mesh(GEO.body, lam(0xe8b96a)); bun.scale.set(0.9, 1.02, 1.5); bun.position.set(s * 0.36, 1.05, -0.08); g.add(bun);
      addBox(0.4, 0.6, 0.4, s < 0 ? 0xe0301f : 0xffd23c, s * 0.95, 1.3, 0.1, g);
      const nz = new T.Mesh(GEO.cyl, lam(0x333333)); nz.scale.set(0.08, 0.35, 0.08); nz.rotation.x = Math.PI / 2; nz.position.set(s * 0.95, 1.4, 0.4); g.add(nz);
    }
  }
  return { g, mat };
}
function spawnDog(type, opt = {}) {
  const def = opt.def || TYPES[type];
  const { g, mat } = makeDogMesh(def, opt.kind);
  const sc = def.scale; g.scale.setScalar(sc);
  const d = { g, mat, def, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'air', hp: hpBase() * def.hp, r: 0.4 * sc, h: 1.75 * sc,
    speed: def.speed * rand(0.9, 1.1), dmg: def.dmg * (1 + 0.04 * G.wave), atk: 0.5, flash: 0, t: rand(10), wa: rand(6.28),
    boss: opt.kind || null, tier: opt.tier || 0, t1: 2, t2: 3, t3: 8, name: opt.name || '',
    val: Math.max(1, Math.round(3 * (1 + 0.25 * (G.wave - 1)) * def.val)) };
  d.maxHp = d.hp;
  if (opt.at) { d.x = opt.at.x + rand(-2, 2); d.z = opt.at.z + rand(-2, 2); d.y = 0; d.state = 'walk'; puff(d.x, 1, d.z, 0xffffff, 6, 3, 0.4, 0.2); }
  else { d.x = TUBE.x + rand(-0.8, 0.8); d.y = TUBE.y - (opt.kind ? 1.5 : 0.6); d.z = TUBE.z - 1; d.vx = rand(-5, 5); d.vy = rand(1, 4); d.vz = rand(6, 14); }
  g.position.set(d.x, d.y, d.z); scene.add(g); dogs.push(d);
  return d;
}
function damageDog(d, amt) {
  if (d.hp <= 0) return;
  d.hp -= amt; d.flash = 0.08; d.mat.emissive.setHex(0xffffff);
  if (d.hp <= 0) killDog(d);
}
function killDog(d) {
  const i = dogs.indexOf(d); if (i >= 0) dogs.splice(i, 1);
  scene.remove(d.g); d.mat.dispose();
  G.kills++; SFX.scream();
  puff(d.x, d.y + d.h * 0.5, d.z, d.def.color, d.boss ? 40 : 8, d.boss ? 9 : 4, 0.6, d.boss ? 0.5 : 0.18);
  const mm = moneyMult();
  if (d.boss) {
    SFX.roar();
    const n = d.boss === 'final' ? 30 : 15;
    for (let k = 0; k < n; k++) spawnCan(d.x, d.y + 2, d.z, rand(-6, 6), rand(4, 10), rand(-6, 6), Math.round(d.val * 8 * mm), true);
  } else spawnCan(d.x, d.y + 0.8, d.z, rand(-2, 2), rand(3, 5), rand(-2, 2), Math.max(1, Math.round(d.val * mm)), false);
}
function clearDogs() { for (const d of dogs) { scene.remove(d.g); d.mat.dispose(); } dogs.length = 0; for (const p of shots) p.mesh.visible = false; shots.length = 0; }
const v1 = new T.Vector3(), v2 = new T.Vector3(), fwd = new T.Vector3();
function updateDogs(dt) {
  for (let i = 0; i < dogs.length; i++) {
    const d = dogs[i]; d.t += dt;
    if (d.flash > 0) { d.flash -= dt; if (d.flash <= 0) d.mat.emissive.setHex(0); }
    if (d.state === 'air') {
      d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y <= 0) { d.y = 0; d.state = 'walk'; if (d.boss) { SFX.roar(); puff(d.x, 0.3, d.z, 0xffffff, 20, 6, 0.5, 0.3); } }
      d.g.rotation.x = d.t * 6;
    } else {
      d.g.rotation.x = 0;
      const dx = P.x - d.x, dz = P.z - d.z, dist = Math.hypot(dx, dz) || 0.001;
      let mx = 0, mz = 0; const reach = d.r + (d.boss ? 1.2 : 0.9);
      if (d.def.flee) {
        if (dist < 14) { mx = -dx / dist; mz = -dz / dist; } else { d.wa += rand(-1, 1) * dt * 3; mx = Math.sin(d.wa) * 0.5; mz = Math.cos(d.wa) * 0.5; }
        const ex = HX - 2.5 - Math.abs(d.x), ez = HZ - 2.5 - Math.abs(d.z);
        if (ex < 3) mx -= Math.sign(d.x) * (3 - ex) / 3 * 1.6;
        if (ez < 3) mz -= Math.sign(d.z) * (3 - ez) / 3 * 1.6;
        const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
      } else if (dist > reach * 0.85) { mx = dx / dist; mz = dz / dist; }
      d.x += mx * d.speed * dt; d.z += mz * d.speed * dt;
      for (const [px, pz] of PILLARS) {
        const ax = d.x - px, az = d.z - pz, a = Math.hypot(ax, az), min = PR + d.r;
        if (a < min && a > 0.001 && !d.boss) { d.x = px + ax / a * min; d.z = pz + az / a * min; }
      }
      d.x = clamp(d.x, -HX + d.r + 0.2, HX - d.r - 0.2); d.z = clamp(d.z, -HZ + d.r + 0.2, HZ - d.r - 0.2);
      const moving = mx || mz;
      if (d.def.flee) { if (moving) d.g.rotation.y = Math.atan2(mx, mz); } else d.g.rotation.y = Math.atan2(dx, dz);
      d.g.rotation.z = moving ? Math.sin(d.t * 10) * 0.12 : 0;
      d.g.position.y = d.y + (moving ? Math.abs(Math.sin(d.t * 10)) * 0.08 * d.def.scale : 0);
      // melee attack
      if (!d.def.flee && dist < reach && P.y < d.h + 0.3) {
        d.atk -= dt;
        if (d.atk <= 0) { d.atk = 1; hurtPlayer(d.dmg); d.g.position.y += 0.3; }
      }
      if (d.boss) bossBrain(d, dt, dist);
    }
    d.g.position.x = d.x; d.g.position.z = d.z; if (d.state === 'air') d.g.position.y = d.y;
  }
  // keep them from stacking up
  for (let i = 0; i < dogs.length; i++) {
    const a = dogs[i]; if (a.state !== 'walk') continue;
    for (let j = i + 1; j < dogs.length; j++) {
      const b = dogs[j]; if (b.state !== 'walk') continue;
      const dx = b.x - a.x, dz = b.z - a.z, min = a.r + b.r, d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-4) {
        const dd = Math.sqrt(d2), push = (min - dd) / dd, wa = a.boss ? 0 : b.boss ? 1 : 0.5, wb = b.boss ? 0 : a.boss ? 1 : 0.5;
        a.x -= dx * push * wa; a.z -= dz * push * wa; b.x += dx * push * wb; b.z += dz * push * wb;
      }
    }
  }
}
/* ---------- boss attacks & projectiles ---------- */
const shots = [], shotPool = [];
function shoot(from, col, dmg, speed, yawOff, size) {
  let m = shotPool.pop();
  if (!m) { m = new T.Mesh(GEO.sphere, basic(col)); scene.add(m); }
  m.material.color.set(col); m.scale.setScalar(size); m.visible = true;
  let dx = P.x - from.x, dy = P.y + 1.2 - from.y, dz = P.z - from.z; const l = Math.hypot(dx, dy, dz) || 1;
  dx /= l; dy /= l; dz /= l;
  if (yawOff) { const c = Math.cos(yawOff), s = Math.sin(yawOff), nx = dx * c - dz * s; dz = dx * s + dz * c; dx = nx; }
  shots.push({ mesh: m, x: from.x, y: from.y, z: from.z, vx: dx * speed, vy: dy * speed, vz: dz * speed, dmg, life: 6, col, size });
}
function bossBrain(d, dt, dist) {
  const fin = d.boss === 'final', sc = d.def.scale, wm = 1 + 0.03 * G.wave;
  if (fin) {
    d.t1 -= dt;
    if (d.t1 <= 0) { // ketchup + mustard machines take turns
      d.t1 = 0.45; d.side = -(d.side || 1);
      v1.set(d.side * 0.95, 1.4, 0.6); d.g.localToWorld(v1);
      shoot(v1, d.side < 0 ? 0xe0301f : 0xffd23c, 7 * wm, 15, rand(-0.06, 0.06), 0.4);
    }
  }
  if (fin || d.tier >= 2) { // pickles!
    d.t2 -= dt;
    if (d.t2 <= 0) {
      d.t2 = fin ? 2.6 : Math.max(1.2, 2.6 - d.tier * 0.3);
      v1.set(d.x, d.y + d.h * 0.7, d.z);
      const n = fin || d.tier >= 3 ? 3 : 1;
      for (let k = 0; k < n; k++) shoot(v1, 0x3fa34d, 10 * wm, 12, (k - (n - 1) / 2) * 0.22, 0.5);
      SFX.throw_();
    }
  }
  if (fin || d.tier >= 3) { // call for backup
    d.t3 -= dt;
    if (d.t3 <= 0 && dogs.length < 40) { d.t3 = 9; for (let k = 0; k < 3; k++) spawnDog('spicy', { at: d }); }
  }
}
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.life -= dt; s.mesh.position.set(s.x, s.y, s.z);
    let dead = s.life <= 0 || s.y < 0 || Math.abs(s.x) > HX || Math.abs(s.z) > HZ;
    if (!dead && Math.hypot(s.x - P.x, s.y - (P.y + 1), s.z - P.z) < 0.75 + s.size * 0.5) { hurtPlayer(s.dmg); dead = true; }
    if (dead) { puff(s.x, Math.max(0.1, s.y), s.z, s.col, 5, 3, 0.35, 0.14); s.mesh.visible = false; shotPool.push(s.mesh); shots.splice(i, 1); }
  }
}

/* ---------- player ---------- */
const input = { fireM: false, fireT: false, grabM: false, grabT: false, jumpT: false, fire: false, grab: false, jump: false };
const keys = {}, joy = { x: 0, y: 0 };
const vm = new T.Group(); camera.add(vm);
const canVM = new T.Mesh(canGeo, canMat); canVM.position.set(0.3, -0.28, -0.6); canVM.rotation.z = 0.3; canVM.visible = false; camera.add(canVM);
function buildVM() {
  while (vm.children.length) vm.remove(vm.children[0]);
  const skin = 0xf2b38a, w = U.weapon;
  const b = (sx, sy, sz, c, x, y, z) => addBox(sx, sy, sz, c, x, y, z, vm);
  const cy = (r, l, c, x, y, z) => { const m = new T.Mesh(GEO.cyl, lam(c)); m.scale.set(r, l, r); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); vm.add(m); return m; };
  if (w === 0) { b(0.13, 0.13, 0.2, skin, 0, 0, -0.1); b(0.13, 0.13, 0.2, skin, -0.64, 0, -0.04); }
  if (w === 1) { b(0.14, 0.14, 0.18, skin, 0, 0, 0); cy(0.02, 0.5, 0x999999, 0, 0.08, -0.3); b(0.1, 0.014, 0.014, 0xdddddd, 0, 0.08, -0.55); for (const x of [-0.04, 0, 0.04]) b(0.014, 0.014, 0.2, 0xdddddd, x, 0.08, -0.64); }
  if (w === 2) { b(0.14, 0.14, 0.18, skin, 0, 0, 0); cy(0.025, 0.35, 0x222222, 0, 0.08, -0.25); const p = new T.Mesh(GEO.cyl, lam(0x3a3a3a)); p.scale.set(0.24, 0.05, 0.24); p.position.set(0, 0.08, -0.65); vm.add(p); }
  if (w === 3) { b(0.07, 0.1, 0.32, 0xe0301f, 0, 0.06, -0.15); b(0.06, 0.16, 0.08, 0x333333, 0, -0.05, -0.02); b(0.12, 0.1, 0.12, skin, 0, -0.1, 0); }
  if (w === 4) { b(0.08, 0.09, 0.78, 0xffd23c, 0, 0.05, -0.3); b(0.1, 0.07, 0.2, 0x8a5a2a, 0, 0, -0.38); b(0.07, 0.14, 0.1, 0x8a5a2a, 0, -0.05, 0.05); b(0.12, 0.1, 0.12, skin, 0, -0.1, 0.03); }
  if (w === 5) { cy(0.09, 0.5, 0xff7a1f, 0, 0, -0.1); cy(0.035, 0.5, 0x444444, 0, 0.02, -0.55); b(0.05, 0.14, 0.07, 0x333333, 0, -0.12, -0.05); b(0.04, 0.04, 0.04, 0x3ad0ff, 0, 0.07, -0.8); b(0.12, 0.1, 0.12, skin, 0, -0.14, -0.02); }
  if (w === 6) { b(0.14, 0.16, 0.7, 0x2f3a44, -0.1, 0, -0.25); cy(0.04, 0.6, 0x111111, -0.1, 0.02, -0.85); b(0.16, 0.18, 0.2, 0x4a7a2a, -0.26, -0.08, -0.2); b(0.14, 0.14, 0.18, skin, -0.1, -0.17, -0.02); b(0.14, 0.14, 0.18, skin, -0.1, -0.13, -0.5); }
  const W = WEAPONS[w]; P.ammo = W.mag || 0; P.reload = 0;
}
function hurtPlayer(dmg) {
  if (G.deadT > 0 || G.inBreak || dmg <= 0) return;
  P.hp -= dmg; SFX.hurt(); $('hurt').style.opacity = 1; setTimeout(() => { $('hurt').style.opacity = 0; }, 150);
  if (P.hp <= 0) { P.hp = 0; G.deadT = 3; SFX.die(); showMsg('YOU GOT HOT-DOGGED!', 2.8); input.fireM = false; }
}
function look(dx, dy) { P.yaw -= dx; P.pitch = clamp(P.pitch - dy, -1.5, 1.5); }
function updatePlayer(dt) {
  if (keys.ArrowLeft) P.yaw += 2.2 * dt; if (keys.ArrowRight) P.yaw -= 2.2 * dt;
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
  let mz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const sin = Math.sin(P.yaw), cos = Math.cos(P.yaw), sp = 7;
  P.x += (-sin * mz + cos * mx) * sp * dt; P.z += (-cos * mz - sin * mx) * sp * dt;
  for (const [px, pz] of PILLARS) {
    const ax = P.x - px, az = P.z - pz, a = Math.hypot(ax, az), min = PR + 0.45;
    if (a < min && a > 0.001) { P.x = px + ax / a * min; P.z = pz + az / a * min; }
  }
  P.x = clamp(P.x, -HX + 0.5, HX - 0.5); P.z = clamp(P.z, -HZ + 0.5, HZ - 0.5);
  // jumping, double jump, jetpack
  const jump = input.jump, pressed = jump && !P.prevJump; P.prevJump = jump;
  if (pressed) {
    if (P.ground) { P.vy = 8.5; P.ground = false; SFX.jump(); }
    else if (U.moves >= 1 && !P.dj) { P.vy = 8.5; P.dj = true; SFX.jump(); puff(P.x, P.y, P.z, 0xffffff, 6, 2, 0.3, 0.12); }
  }
  if (!P.ground && jump && U.moves >= 2 && P.fuel > 0 && P.vy < 3 && (P.dj || U.moves < 1)) {
    P.vy = Math.min(7, P.vy + 45 * dt); P.fuel -= dt;
    if (Math.random() < 0.5) { spark(P.x, P.y, P.z, rand(-1, 1), -5, rand(-1, 1), Math.random() < 0.5 ? 0xff8a1f : 0xffe14d, 0.4, 0.2, 0); SFX.jet(); }
  }
  P.vy -= 25 * dt; P.y += P.vy * dt;
  if (P.y <= 0) { P.y = 0; P.vy = 0; P.ground = true; P.dj = false; }
  if (P.ground) P.fuel = Math.min(5, P.fuel + 2.5 * dt);
  if (l > 0.1 && P.ground) P.bob += dt * 10;
  camera.position.set(P.x, P.y + 1.7 + Math.sin(P.bob) * 0.04, P.z);
  camera.rotation.set(P.pitch, P.yaw, 0);
  // view model
  const W = WEAPONS[U.weapon], melee = W.kind === 'melee';
  P.kick = Math.max(0, P.kick - dt * 8);
  const carrying = P.carry.length > 0;
  vm.visible = !carrying; canVM.visible = carrying;
  const rl = P.reload > 0 ? 0.25 : 0;
  vm.position.set(0.32, -0.3 + Math.sin(P.bob) * 0.012 - rl, -0.6 + (melee ? -P.kick * 0.35 : P.kick * 0.1));
  vm.rotation.x = melee ? -P.kick * 0.4 : P.kick * 0.12 - rl * 2;
  canVM.position.z = -0.6 - P.kick * 0.3;
  camera.updateMatrixWorld(true);
}
function startReload() {
  const W = WEAPONS[U.weapon];
  if (!W.mag || P.reload > 0 || P.ammo >= W.mag) return;
  P.reload = W.reload * Math.pow(0.8, U.reload); SFX.reload();
}
function rayDogs(ox, oy, oz, dx, dy, dz, range, assist) {
  let best = null, bt = range; const h2 = dx * dx + dz * dz;
  for (const d of dogs) {
    const cx = d.x - ox, cz = d.z - oz, r = d.r * assist; let t;
    if (h2 < 1e-6) { if (cx * cx + cz * cz > r * r) continue; t = Math.abs(oy - d.y - d.h); }
    else {
      t = (cx * dx + cz * dz) / h2; if (t < 0) continue;
      const ex = cx - dx * t, ez = cz - dz * t; if (ex * ex + ez * ez > r * r) continue;
      const y = oy + dy * t; if (y < d.y - 0.25 || y > d.y + d.h + 0.25) continue;
      t = Math.max(0, t - r * 0.5);
    }
    if (t < bt) { bt = t; best = d; }
  }
  return best ? { d: best, t: bt } : null;
}
function coneDogs(range, minDot) {
  const out = [], ex = P.x, ey = P.y + 1.6, ez = P.z;
  for (const d of dogs) {
    const tx = d.x - ex, ty = clamp(ey, d.y + 0.2, d.y + d.h) - ey, tz = d.z - ez, dist = Math.hypot(tx, ty, tz);
    if (dist > range + d.r) continue;
    if (dist > d.r + 0.5 && (tx * fwd.x + ty * fwd.y + tz * fwd.z) / dist < minDot) continue;
    out.push({ d, dist });
  }
  return out.sort((a, b) => a.dist - b.dist);
}
function updateFire(dt) {
  const W = WEAPONS[U.weapon];
  P.cd -= dt;
  if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) P.ammo = W.mag; }
  if (!input.fire || P.cd > 0) return;
  if (P.carry.length) { throwCans(); return; }
  if (W.kind !== 'melee') { if (P.reload > 0) return; if (P.ammo <= 0) { startReload(); return; } P.ammo--; }
  P.cd = 1 / (W.rate * speedMult()); P.kick = 1;
  camera.getWorldDirection(fwd);
  const dmg = W.dmg * dmgMult();
  if (W.kind === 'melee') {
    const hits = coneDogs(W.range, W.arc).slice(0, W.multi);
    if (hits.length) { SFX.punch(); for (const h of hits) { puff(h.d.x, h.d.y + h.d.h * 0.6, h.d.z, 0xffffff, 3, 2, 0.25, 0.1); damageDog(h.d, dmg); } } else SFX.swing();
  } else if (W.kind === 'flame') {
    SFX.flame();
    v1.set(0, 0.03, -1.5); vm.localToWorld(v1);
    for (let k = 0; k < 3; k++) spark(v1.x, v1.y, v1.z, fwd.x * 14 + rand(-2, 2), fwd.y * 14 + rand(-2, 2), fwd.z * 14 + rand(-2, 2),
      [0xffe14d, 0xff8a1f, 0xff3b1f][k], 0.55, 0.28, -3);
    for (const h of coneDogs(W.range, 0.88)) damageDog(h.d, dmg);
  } else {
    SFX[W.sfx]();
    v1.set(U.weapon === 6 ? -0.1 : 0, 0.06, -0.95); vm.localToWorld(v1);
    const ox = camera.position.x, oy = camera.position.y, oz = camera.position.z;
    for (let k = 0; k < W.pellets; k++) {
      let dx = fwd.x + rand(-W.spread, W.spread), dy = fwd.y + rand(-W.spread, W.spread), dz = fwd.z + rand(-W.spread, W.spread);
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const hit = rayDogs(ox, oy, oz, dx, dy, dz, W.range, isTouch ? 1.8 : 1.15), t = hit ? hit.t : Math.min(W.range, 45);
      v2.set(ox + dx * t, oy + dy * t, oz + dz * t);
      if (k < 3) tracer(v1, v2, W.col);
      if (hit) { puff(v2.x, v2.y, v2.z, W.col, 3, 2, 0.25, 0.1); damageDog(hit.d, dmg); }
    }
    if (P.ammo <= 0) startReload();
  }
}

/* ======================= WAVES ======================= */
function buildWave() {
  const n = G.wave, q = [];
  let count = Math.round(3 + 1.5 * (n - 1) + 0.12 * (n - 1) * (n - 1));
  G.bossWave = G.isFinal || n % 15 === 0;
  if (G.isFinal) { q.push('FINAL'); count = 20; }
  else if (G.bossWave) { q.push('BOSS'); count = Math.round(count / 3); }
  const w = { plain: n <= 2 ? 1 : Math.max(0.08, 0.9 - 0.1 * n), angry: n >= 3 ? 1 : 0, spicy: n >= 7 ? 0.6 : 0, jumbo: n >= 11 ? 0.3 : 0, cheese: n >= 18 ? 0.4 : 0 };
  const tot = Object.values(w).reduce((a, b) => a + b, 0);
  for (let i = 0; i < count; i++) { let r = Math.random() * tot; for (const k in w) { r -= w[k]; if (r <= 0) { q.push(k); break; } } }
  G.spawnQ = q; G.spawnT = 0;
}
function spawnNext() {
  const t = G.spawnQ.shift();
  if (t === 'BOSS') {
    const tier = Math.floor(G.wave / 15);
    const d = spawnDog(null, { kind: 'mini', tier, name: BOSS_NAMES[Math.min(tier, BOSS_NAMES.length) - 1],
      def: { color: 0x7a2e1c, hp: 110 * Math.sqrt(tier), speed: 3.3, dmg: 16 + 4 * tier, val: 2, scale: 3 + 0.4 * tier } });
    d.vx = 0; d.vz = 5; d.speed = 3.3;
  } else if (t === 'FINAL') {
    const d = spawnDog(null, { kind: 'final', tier: 9, name: 'THE BIG BUN', def: { color: 0xc8442c, hp: 350, speed: 2.0, dmg: 22, val: 4, scale: 5.5 } });
    d.vx = 0; d.vz = 4; d.speed = 2.0;
  } else spawnDog(t);
}
function startWave() {
  if (G.state !== 'play' || !G.inBreak) return;
  if (G.treeOpen) closeTree();
  if (G.paused) resume();
  G.inBreak = false; G.isFinal = G.finalPending; buildWave(); G.countdown = 2.5;
  showMsg(G.isFinal ? '⚠ FINAL BOSS: THE BIG BUN ⚠' : G.bossWave ? '⚠ BOSS WAVE ' + G.wave + ' ⚠' : 'WAVE ' + G.wave, 2.4);
  setSong(G.bossWave ? 'boss' : 'happy'); refreshBreak();
}
function restartWave() {
  clearDogs(); P.hp = maxHp(); P.x = 0; P.z = 8; P.y = 0; P.vy = 0; buildWave(); G.countdown = 2.5;
  showMsg('TRY AGAIN — WAVE ' + G.wave, 2.2);
}
function endWave() {
  G.inBreak = true; P.hp = maxHp(); setSong('happy');
  if (G.isFinal) { G.isFinal = false; G.finalPending = false; G.won = true; G.wave++; save(); setTimeout(victory, 1800); showMsg('THE BIG BUN IS TOAST!', 2); SFX.win(); return; }
  G.wave++; save(); showMsg('WAVE CLEARED!', 2); SFX.buy(); refreshBreak();
}
function updateWave(dt) {
  if (G.deadT > 0) { G.deadT -= dt; if (G.deadT <= 0) restartWave(); return; }
  if (G.inBreak) return;
  if (G.countdown > 0) { G.countdown -= dt; return; }
  if (G.spawnQ.length) {
    G.spawnT -= dt;
    if (G.spawnT <= 0 && dogs.length < 50) { spawnNext(); G.spawnT = Math.max(0.1, 1.1 - G.wave * 0.035); }
  } else if (!dogs.length) endWave();
}

/* ======================= UI ======================= */
let msgTimer = 0;
function showMsg(t, secs) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; msgTimer = secs; }
function refreshBreak() {
  show($('breakBar'), G.state === 'play' && G.inBreak && !G.treeOpen);
  $('btnNext').firstChild.textContent = G.finalPending ? '▶ FIGHT THE FINAL BOSS' : '▶ START WAVE ' + G.wave;
}
function updateHud(dt) {
  if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0) $('msg').style.opacity = 0; }
  setText($('money'), '$' + fmt(G.money));
  const mh = maxHp(); $('hpFill').style.width = (100 * P.hp / mh) + '%'; setText($('hpTxt'), Math.ceil(P.hp) + ' / ' + mh);
  show($('fuelBar'), U.moves >= 2); $('fuelFill').style.width = (20 * P.fuel) + '%';
  setText($('waveTxt'), 'WAVE ' + G.wave);
  setText($('leftTxt'), G.inBreak ? 'Break time' : '🌭 ' + (dogs.length + G.spawnQ.length) + ' left');
  const W = WEAPONS[U.weapon];
  setText($('ammoTxt'), W.mag ? W.name + ' · ' + (P.reload > 0 ? 'RELOADING' : P.ammo + '/' + W.mag) : W.name);
  setText($('cansTxt'), '🥫 ' + P.carry.length + ' / ' + VAC_CAP[U.vac] + (cans.length ? '  (' + cans.length + ' on floor)' : ''));
  const boss = dogs.find(d => d.boss);
  show($('bossWrap'), !!boss);
  if (boss) { setText($('bossName'), boss.name); $('bossFill').style.width = (100 * boss.hp / boss.maxHp) + '%'; }
  P.fullT -= dt;
  const fireN = isTouch ? '🔫' : 'CLICK', grabN = isTouch ? '✋' : 'E';
  let h = '';
  if (P.carry.length) h = (P.fullT > 0 ? 'Hands full! ' : '') + 'Aim at the SELL hole and hold ' + fireN + ' to throw your cans';
  else if (G.inBreak && cans.length) h = 'Hold ' + grabN + ' to grab the cans, then throw them in the SELL hole';
  else if (G.inBreak) h = isTouch ? 'Upgrade, then start the next wave' : 'Press U to upgrade, ENTER to start the next wave';
  else if (G.wave === 1 && !G.won) h = 'Chase the hot dogs and hold ' + fireN + ' to punch them!';
  setText($('hint'), h);
}
function renderTree() {
  const el = $('branches'); el.innerHTML = '';
  for (const b of BRANCHES) {
    const col = document.createElement('div'); col.className = 'branch';
    const hd = document.createElement('div'); hd.className = 'bhead'; hd.textContent = b.icon + ' ' + b.title; col.appendChild(hd);
    b.nodes.forEach((n, i) => {
      const lvl = U[b.key], st = i < lvl ? 'bought' : i === lvl ? (G.money >= n.cost ? 'avail' : 'poor') : 'locked';
      const d = document.createElement('button'); d.className = 'node ' + st + (n.cls ? ' ' + n.cls : '');
      d.innerHTML = '<b></b><small></small><span></span>';
      d.children[0].textContent = n.name; d.children[1].textContent = n.desc; d.children[2].textContent = i < lvl ? '✔ OWNED' : '$' + fmt(n.cost);
      d.onclick = () => buy(b, i);
      col.appendChild(d);
    });
    el.appendChild(col);
  }
  $('treeMoney').textContent = '$' + fmt(G.money);
}
function buy(b, i) {
  const n = b.nodes[i];
  if (i !== U[b.key] || G.money < n.cost) { SFX.nope(); return; }
  G.money -= n.cost; U[b.key]++; SFX.buy();
  if (b.key === 'weapon') buildVM();
  if (b.key === 'health') P.hp = maxHp();
  if (b.key === 'free') { G.finalPending = true; closeTree(); showMsg('FREEDOM PAID FOR... BUT THE EXIT IS GUARDED!', 4); SFX.roar(); }
  save(); renderTree(); refreshBreak();
}
function openTree() {
  if (G.state !== 'play' || !G.inBreak || G.treeOpen) return;
  G.treeOpen = true; G.paused = false; show($('pause'), false);
  if (document.pointerLockElement) document.exitPointerLock();
  renderTree(); show($('tree'), true); refreshBreak();
}
function closeTree() { if (!G.treeOpen) return; G.treeOpen = false; show($('tree'), false); refreshBreak(); lock(); }
function victory() {
  G.state = 'win'; if (document.pointerLockElement) document.exitPointerLock();
  $('winStats').textContent = 'You bought your freedom and toasted The Big Bun! Hot dogs canned: ' + G.kills.toLocaleString() + ' · Cans sold: ' + G.sold.toLocaleString() + ' · Waves survived: ' + (G.wave - 1);
  show($('win'), true); refreshBreak();
}
function pause() { if (G.state !== 'play' || G.paused || G.treeOpen) return; G.paused = true; show($('pause'), true); }
function resume() { G.paused = false; show($('pause'), false); lock(); }
function begin(fresh) {
  initAudio();
  if (fresh) { for (const k in U) U[k] = 0; Object.assign(G, { wave: 1, money: 0, won: false, finalPending: false, kills: 0, sold: 0 }); try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
  else applySave(readSave());
  if (params.has('wave')) G.wave = +params.get('wave') || 1;
  if (params.has('money')) G.money = +params.get('money') || 0;
  if (params.has('weapon')) U.weapon = clamp(+params.get('weapon') || 0, 0, 6);
  clearDogs(); cans.length = 0; P.carry.length = 0;
  Object.assign(P, { x: 0, y: 0, z: 8, vy: 0, yaw: 0, pitch: 0, hp: maxHp(), fuel: 5 });
  G.state = 'play'; G.inBreak = true; G.paused = false; G.deadT = 0; G.isFinal = false;
  show($('title'), false); show($('win'), false); show($('hud'), true);
  buildVM(); setSong('happy'); refreshBreak(); lock();
  showMsg(G.wave === 1 ? 'WELCOME TO THE FACILITY' : 'WELCOME BACK', 2.5);
}

/* ======================= INPUT ======================= */
let everLocked = false, noLock = false;
function lockFail() { if (!everLocked) noLock = true; }
function lock() {
  if (isTouch || G.state !== 'play' || document.pointerLockElement === canvas) return;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(lockFail); } catch (e) { lockFail(); }
}
document.addEventListener('pointerlockerror', lockFail);
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) { everLocked = true; noLock = false; if (G.paused) { G.paused = false; show($('pause'), false); } }
  else { input.fireM = input.grabM = false; if (!isTouch) pause(); }
});
window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'KeyM') toggleMute();
  if (G.state === 'title' && e.code === 'Enter') begin(false);
  else if (G.state === 'play') {
    if (e.code === 'KeyU' || e.code === 'Tab') G.treeOpen ? closeTree() : openTree();
    if (e.code === 'Escape' && G.treeOpen) closeTree();
    if (e.code === 'Enter') startWave();
    if (e.code === 'KeyR') startReload();
    if (e.code === 'KeyP') G.paused ? resume() : (document.pointerLockElement ? document.exitPointerLock() : pause());
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; input.fireM = input.grabM = false; });
canvas.addEventListener('mousedown', e => {
  if (isTouch || G.state !== 'play') return;
  if (document.pointerLockElement !== canvas && !noLock) { lock(); return; }
  if (e.button === 0) input.fireM = true; if (e.button === 2) input.grabM = true;
});
window.addEventListener('mouseup', e => { if (e.button === 0) input.fireM = false; if (e.button === 2) input.grabM = false; });
window.addEventListener('mousemove', e => {
  if (G.state !== 'play') return;
  if (document.pointerLockElement === canvas || (noLock && e.buttons)) look(e.movementX * 0.0023, e.movementY * 0.0023);
});
window.addEventListener('contextmenu', e => e.preventDefault());
// touch: drag anywhere (or on a button) to look
function bindTouch(el, onDown, onUp) {
  let id = null, lx = 0, ly = 0;
  el.addEventListener('touchstart', e => {
    e.preventDefault(); if (id !== null) return;
    const t = e.changedTouches[0]; id = t.identifier; lx = t.clientX; ly = t.clientY; el.classList.add('on'); onDown && onDown();
  }, { passive: false });
  el.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === id) { look((t.clientX - lx) * 0.0055, (t.clientY - ly) * 0.0055); lx = t.clientX; ly = t.clientY; }
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; el.classList.remove('on'); onUp && onUp(); } };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
bindTouch(canvas);
bindTouch($('btnFire'), () => { input.fireT = true; }, () => { input.fireT = false; });
bindTouch($('btnGrab'), () => { input.grabT = true; }, () => { input.grabT = false; });
bindTouch($('btnJump'), () => { input.jumpT = true; }, () => { input.jumpT = false; });
(function joystick() {
  const jz = $('joyZone'), jb = $('joyBase'), jk = $('joyKnob'); let id = null, x0 = 0, y0 = 0;
  jb.style.left = '100px'; jb.style.top = 'calc(100% - 100px)';
  jz.addEventListener('touchstart', e => {
    e.preventDefault(); if (id !== null) return;
    const t = e.changedTouches[0], r = jz.getBoundingClientRect(); id = t.identifier; x0 = t.clientX; y0 = t.clientY;
    jb.style.left = (x0 - r.left) + 'px'; jb.style.top = (y0 - r.top) + 'px';
  }, { passive: false });
  jz.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === id) {
      let dx = (t.clientX - x0) / 50, dy = (t.clientY - y0) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
      joy.x = dx; joy.y = dy; jk.style.transform = 'translate(' + dx * 40 + 'px,' + dy * 40 + 'px)';
    }
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; joy.x = joy.y = 0; jk.style.transform = ''; } };
  jz.addEventListener('touchend', end); jz.addEventListener('touchcancel', end);
})();
// buttons
$('btnPlay').onclick = () => begin(false);
$('btnNew').onclick = () => begin(true);
$('btnTree').onclick = openTree;
$('btnNext').onclick = startWave;
$('btnTreeClose').onclick = closeTree;
$('btnMute').onclick = toggleMute;
$('btnPause').onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); else pause(); };
$('pause').onclick = resume;
$('ammoTxt').onclick = startReload;
$('btnKeep').onclick = () => { G.state = 'play'; show($('win'), false); refreshBreak(); lock(); };
$('btnAgain').onclick = () => begin(true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (G.state === 'play') pause(); A.ctx && A.ctx.suspend(); } else A.ctx && A.ctx.resume();
});
{ const s = readSave(); if (s && (s.wave > 1 || s.money > 0)) { $('btnPlay').textContent = 'CONTINUE (WAVE ' + s.wave + ')'; show($('btnNew'), true); } }

/* ======================= MAIN LOOP ======================= */
let last = performance.now();
function update(dt) {
  G.time += dt;
  input.fire = input.fireM || input.fireT || keys.KeyF;
  input.grab = input.grabM || input.grabT || keys.KeyE;
  input.jump = input.jumpT || keys.Space;
  updateWave(dt);
  if (G.deadT <= 0) { updatePlayer(dt); updateFire(dt); }
  updateDogs(dt); updateShots(dt); updateCans(dt);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  if (G.state === 'title') {
    const t = now / 4000; camera.position.set(Math.sin(t) * 13, 6, Math.cos(t) * 16); camera.lookAt(0, 2.5, 0); vm.visible = false;
  } else if (G.state === 'play' && !G.paused && !G.treeOpen) update(dt);
  if (G.state !== 'title') updateHud(dt);
  updateParts(dt);
  for (const m of tracers) if (m.life > 0) { m.life -= dt; if (m.life <= 0) m.visible = false; }
  sellArrow.position.y = 2.6 + Math.sin(now / 300) * 0.4; sellArrow.rotation.y = now / 600;
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

if (params.has('autostart')) { // test hook: index.html?autostart&wave=5&money=999&weapon=3
  G.noSave = true; begin(true); G.wave = +params.get('wave') || 1; G.money = +params.get('money') || 0; refreshBreak(); startWave();
  if (params.has('tree')) { G.inBreak = true; clearDogs(); G.spawnQ = []; openTree(); }
  if (params.has('yaw')) P.yaw = +params.get('yaw');
  if (params.has('fire')) keys.KeyF = true;
  if (params.has('grab')) keys.KeyE = true;
  for (let i = 0, n = (+params.get('sim') || 0) * 60; i < n; i++) update(1 / 60);
  window.__game = { G, P, U, dogs, cans, input, spawnDog, damageDog, begin, startWave };
}
})();
