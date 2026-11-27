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
const icon = n => '<svg class="ic"><use href="#i-' + n + '"/></svg>';

let isTouch = matchMedia('(pointer: coarse)').matches;
function enableTouch() {
  isTouch = true; document.body.classList.add('touch');
  show($('howTouch'), true); show($('howPC'), false);
  $('pauseTip').textContent = '';
  if (document.documentElement.requestFullscreen) show($('btnFull'), true);
}
if (isTouch || params.has('touch')) enableTouch();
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
  $('muteUse').setAttribute('href', A.muted ? '#i-mute' : '#i-sound');
}

/* ======================= GAME DATA ======================= */
const WEAPONS = [
  { name: 'Fists', kind: 'melee', dmg: 1, rate: 2.5, range: 2.6, arc: 0.5, multi: 1 },
  { name: 'Fork', kind: 'melee', dmg: 2.5, rate: 2.8, range: 3.2, arc: 0.6, multi: 1 },
  { name: 'Frying Pan', kind: 'melee', dmg: 4, rate: 2.2, range: 3.4, arc: 0.2, multi: 99 },
  { name: 'Ketchup Pistol', kind: 'gun', dmg: 7, rate: 4, range: 60, mag: 12, reload: 1.4, spread: 0.01, pellets: 1, sfx: 'pistol', col: 0xff3322 },
  { name: 'Mustard Shotgun', kind: 'gun', dmg: 6, rate: 1.5, range: 30, mag: 6, reload: 2.0, spread: 0.07, pellets: 8, sfx: 'shotgun', col: 0xffd23c },
  { name: 'Flamethrower', kind: 'flame', dmg: 3, rate: 12, range: 9, mag: 100, reload: 2.2 },
  { name: 'Machine Gun', kind: 'gun', dmg: 10, rate: 12, range: 70, mag: 60, reload: 2.5, spread: 0.025, pellets: 1, sfx: 'mg', col: 0x9fe8ff },
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const nice = x => { if (x < 100) return Math.round(x); const p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
const leveled = (key, title, ic, n, base, grow, name, desc) => ({
  key, title, icon: ic, nodes: Array.from({ length: n }, (_, i) => ({ name: name + ' ' + ROMAN[i], cost: nice(base * Math.pow(grow, i)), desc })),
});
const BRANCHES = [
  { key: 'weapon', title: 'Weapons', icon: 'gun', nodes: [
    { name: 'Fork', cost: 30, desc: 'Pokey. Longer reach.' },
    { name: 'Frying Pan', cost: 120, desc: 'Bonks every dog in front of you.' },
    { name: 'Ketchup Pistol', cost: 450, desc: 'Your first gun!' },
    { name: 'Mustard Shotgun', cost: 1800, desc: '8 pellets of mustard.' },
    { name: 'Flamethrower', cost: 7000, desc: 'Cook them all.' },
    { name: 'Machine Gun', cost: 25000, desc: 'Two hands. Brrrrrt.' },
  ] },
  leveled('dmg', 'Damage', 'burst', 10, 8, 2.3, 'Damage', '+25% damage'),
  leveled('speed', 'Hit Speed', 'bolt', 6, 20, 2.8, 'Speed', '+15% hit & shoot speed'),
  leveled('money', 'Money', 'coin', 10, 10, 2.4, 'Profit', '+25% money per hot dog'),
  leveled('health', 'Health', 'heart', 8, 15, 2.2, 'Health', '+25 max health'),
  leveled('throw', 'Throwing', 'throw', 5, 12, 2.5, 'Throw', 'Throw cans farther & faster'),
  leveled('vac', 'Can Sucker', 'vortex', 6, 15, 2.6, 'Sucker', 'Grab from farther, carry more'),
  leveled('reload', 'Reload', 'reload', 4, 200, 3, 'Reload', '20% faster reload'),
  { key: 'moves', title: 'Moves', icon: 'rocket', nodes: [
    { name: 'Double Jump', cost: 250, desc: 'Jump again in the air.' },
    { name: 'Jetpack', cost: 4000, desc: 'Hold jump in the air. 5 seconds of fuel.' },
  ] },
  { key: 'free', title: 'Freedom', icon: 'door', nodes: [
    { name: 'BUY YOUR FREEDOM', cost: 200000, desc: 'Pay off the facility... but something guards the exit.', cls: 'free' },
  ] },
];
const VAC_R = [3, 4.5, 6, 8, 10, 13, 16], VAC_CAP = [6, 12, 25, 50, 100, 200, 400];
const TYPES = {
  plain: { color: 0xc9543a, hp: 1, speed: 3.2, dmg: 0, val: 1, scale: 1, flee: true },
  angry: { color: 0xa3301f, hp: 1.3, speed: 3.3, dmg: 4, val: 1.3, scale: 1.05 },
  spicy: { color: 0xff2a12, hp: 0.9, speed: 5.4, dmg: 5, val: 1.6, scale: 0.9 },
  jumbo: { color: 0x7a3320, hp: 4.5, speed: 2.5, dmg: 10, val: 3.5, scale: 1.7 },
  cheese: { color: 0xf2a41e, hp: 2.8, speed: 3.9, dmg: 8, val: 3, scale: 1.2 },
};
const BOSS_NAMES = ['BIG FRANK', 'BIGGER FRANK', 'FRANK THE TANK', 'SIR FRANKS-A-LOT'];
const SAVE_KEY = 'gunsAndHotDogs1';

/* ======================= STATE ======================= */
const U = { weapon: 0, dmg: 0, speed: 0, money: 0, health: 0, throw: 0, vac: 0, reload: 0, moves: 0, free: 0 };
const G = { state: 'title', paused: false, treeOpen: false, wave: 1, money: 0, inBreak: true, countdown: 0, spawnQ: [], spawnT: 0,
  isFinal: false, finalPending: false, won: false, deadT: 0, kills: 0, sold: 0, time: 0, noSave: false, bossWave: false };
const P = { x: 0, y: 0, z: 6, vy: 0, yaw: 0, pitch: 0, hp: 100, ground: true, dj: false, fuel: 5, cd: 0, ammo: 0, reload: 0,
  carry: [], kick: 0, prevJump: false, bob: 0, fullT: 0, side: 1 };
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

/* ======================= RENDERER ======================= */
const canvas = $('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene();
scene.background = new T.Color(0x03050a);
scene.fog = new T.FogExp2(0x04070e, 0.0075);
const camera = new T.PerspectiveCamera(75, 1, 0.05, 250);
camera.rotation.order = 'YXZ';
scene.add(camera);
scene.add(new T.HemisphereLight(0x9cc4ff, 0x0a1830, 0.9));
const sun = new T.DirectionalLight(0xdcebff, 1.5);
sun.position.set(14, 34, 12); sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 90 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun); scene.add(sun.target);
const TIME = { value: 0 };

/* ---------- post-processing: HDR bloom + filmic tone map ---------- */
const post = { ok: false, enabled: false, rt: null, mips: [], samples: 0 };
const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new T.Scene();
const fsMesh = new T.Mesh(new T.PlaneGeometry(2, 2)); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const FS_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const fsMat = (uniforms, frag, add) => new T.ShaderMaterial({ uniforms, vertexShader: FS_VS, fragmentShader: frag, depthTest: false, depthWrite: false,
  blending: add ? T.AdditiveBlending : T.NoBlending, transparent: !!add });
const matDown = fsMat({ tex: { value: null }, px: { value: new T.Vector2() }, thresh: { value: 0 } }, `
  uniform sampler2D tex; uniform vec2 px; uniform float thresh; varying vec2 vUv;
  void main(){
    vec3 c = (texture2D(tex, vUv + px * vec2(-1., -1.)).rgb + texture2D(tex, vUv + px * vec2(1., -1.)).rgb
            + texture2D(tex, vUv + px * vec2(-1., 1.)).rgb + texture2D(tex, vUv + px * vec2(1., 1.)).rgb) * .25;
    c = min(c, vec3(14.));
    if (thresh > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(thresh, thresh + .7, l); }
    gl_FragColor = vec4(c, 1.);
  }`);
const matUp = fsMat({ tex: { value: null }, px: { value: new T.Vector2() } }, `
  uniform sampler2D tex; uniform vec2 px; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tex, vUv).rgb * 4.;
    c += (texture2D(tex, vUv + px * vec2(1., 0.)).rgb + texture2D(tex, vUv + px * vec2(-1., 0.)).rgb
        + texture2D(tex, vUv + px * vec2(0., 1.)).rgb + texture2D(tex, vUv + px * vec2(0., -1.)).rgb) * 2.;
    c += texture2D(tex, vUv + px * vec2(1., 1.)).rgb + texture2D(tex, vUv + px * vec2(-1., 1.)).rgb
       + texture2D(tex, vUv + px * vec2(1., -1.)).rgb + texture2D(tex, vUv + px * vec2(-1., -1.)).rgb;
    gl_FragColor = vec4(c / 16., 1.);
  }`, true);
const matFinal = fsMat({ tex: { value: null }, bloom: { value: null }, strength: { value: 0.16 }, exposure: { value: 1.05 } }, `
  uniform sampler2D tex, bloom; uniform float strength, exposure; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tex, vUv).rgb + texture2D(bloom, vUv).rgb * strength;
    vec2 d = vUv - .5; c *= exposure * (1. - dot(d, d) * .75);
    c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
    gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.);
  }`);
function probePost(samples) {
  try {
    const rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples });
    renderer.setRenderTarget(rt); renderer.clear();
    const gl = renderer.getContext(), ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError();
    renderer.setRenderTarget(null); rt.dispose(); return ok;
  } catch (e) { return false; }
}
(function initPost() {
  if (!renderer.capabilities.isWebGL2 || params.has('nopost')) return;
  for (const s of isTouch ? [2, 0] : [4, 0]) if (probePost(s)) { post.ok = true; post.samples = s; break; }
  if (!post.ok) return;
  post.rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: post.samples });
  for (let i = 0; i < 5; i++) post.mips.push(new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: false }));
})();
function renderFrame() {
  if (!post.enabled) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  renderer.setRenderTarget(post.rt); renderer.render(scene, camera);
  let src = post.rt; fsMesh.material = matDown;
  for (let i = 0; i < post.mips.length; i++) {
    matDown.uniforms.tex.value = src.texture; matDown.uniforms.px.value.set(1 / src.width, 1 / src.height); matDown.uniforms.thresh.value = i ? 0 : 1.0;
    renderer.setRenderTarget(post.mips[i]); renderer.render(fsScene, fsCam); src = post.mips[i];
  }
  renderer.autoClear = false; fsMesh.material = matUp;
  for (let i = post.mips.length - 2; i >= 0; i--) {
    const s = post.mips[i + 1]; matUp.uniforms.tex.value = s.texture; matUp.uniforms.px.value.set(1 / s.width, 1 / s.height);
    renderer.setRenderTarget(post.mips[i]); renderer.render(fsScene, fsCam);
  }
  renderer.autoClear = true; fsMesh.material = matFinal;
  matFinal.uniforms.tex.value = post.rt.texture; matFinal.uniforms.bloom.value = post.mips[0].texture;
  renderer.setRenderTarget(null); renderer.render(fsScene, fsCam);
}
/* ---------- quality: 0 = PC high, 1 = phone default, steps down automatically if it runs slow ---------- */
const Q = { level: params.has('q') ? +params.get('q') : (isTouch ? 1 : 0), pinned: params.has('q'), acc: 0, n: 0, wait: 4 };
const _sz = new T.Vector2();
function resize() {
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio([Math.min(dpr, 2), Math.min(dpr, 1.5), Math.min(dpr, 1.25), 1][Q.level]);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  sun.castShadow = Q.level === 0;
  post.enabled = post.ok && Q.level < 3;
  if (post.ok) {
    renderer.getDrawingBufferSize(_sz); let w = _sz.x, h = _sz.y; post.rt.setSize(w, h);
    for (const m of post.mips) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); m.setSize(w, h); }
  }
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
function watchFps(dt) {
  if (Q.pinned || Q.level >= 3 || document.hidden) return;
  if (Q.wait > 0) { Q.wait -= dt; return; }
  Q.acc += dt; Q.n++;
  if (Q.n >= 90) { if (Q.acc / Q.n > 1 / 36) { Q.level++; resize(); Q.wait = 3; } Q.acc = 0; Q.n = 0; }
}

/* ======================= MATERIALS & HELPERS ======================= */
const HX = 28, HZ = 38, WALL_H = 14, BAL_H = 4.5;
const HOLE = { x: 0, z: 22, r: 3 }, TUBE = { x: 0, y: 7, z: -27, r: 2.2 };
const CYAN = 0x3df2ff, BLUE = 0x1b7cff;
// walkable raised surfaces: balconies and the ramps up to them
const SURF = [
  { x0: -HX, x1: -19, z0: -14, z1: HZ, h: BAL_H }, { x0: 19, x1: HX, z0: -14, z1: HZ, h: BAL_H }, { x0: -19, x1: 19, z0: 31, z1: HZ, h: BAL_H },
  { x0: -HX, x1: -19, z0: -26, z1: -14, h: BAL_H, ramp: true }, { x0: 19, x1: HX, z0: -26, z1: -14, h: BAL_H, ramp: true },
];
const surfH = (s, z) => s.ramp ? s.h * clamp((z - s.z0) / (s.z1 - s.z0), 0, 1) : s.h;
const inSurf = (s, x, z) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1;
function groundAt(x, z, y) { let g = 0; for (const s of SURF) if (inSurf(s, x, z)) { const h = surfH(s, z); if (h <= y + 0.6 && h > g) g = h; } return g; }
function blocked(x, z, y) { for (const s of SURF) if (inSurf(s, x, z)) { const h = surfH(s, z); if (h > y + 0.6 && y + 1.8 > h - 0.35) return true; } return false; }
const PILLARS = [[-10, -4, 0.9], [10, -4, 0.9], [-12, -33.5, 2.1], [12, -33.5, 2.1],
  [-19.4, -13.6, 0.45], [19.4, -13.6, 0.45], [-19.4, 4, 0.45], [19.4, 4, 0.45], [-19.4, 20, 0.45], [19.4, 20, 0.45], [-8, 31.4, 0.45], [8, 31.4, 0.45]];

const matCache = {};
const std = (color, rough = 0.5, metal = 0, extra) => {
  const k = color + '/' + rough + '/' + metal; if (!extra && matCache[k]) return matCache[k];
  const m = new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra)); if (!extra) matCache[k] = m; return m;
};
const glow = (color, k = 2.5, extra) => { const m = new T.MeshBasicMaterial(extra || {}); m.color.set(color).multiplyScalar(k); m.fog = false; return m; };
const glossy = (color, extra) => isTouch ? new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.14, metalness: 0.05 }, extra))
  : new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 }, extra));
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
}
function holoMat(color, mode, k = 2) {
  return new T.ShaderMaterial({
    uniforms: { t: TIME, col: { value: new T.Color(color) }, k: { value: k }, mode: { value: mode } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t, k; uniform int mode; uniform vec3 col; varying vec2 vUv;
      void main(){
        float a;
        if (mode == 0) { a = pow(1. - vUv.y, 2.2) * (.5 + .5 * sin(vUv.y * 70. - t * 5.)) * (.75 + .25 * sin(vUv.x * 150. + t * 1.5)); }
        else if (mode == 1) { float r = distance(vUv, vec2(.5)) * 2.; a = smoothstep(1., .9, r) * smoothstep(.08, .7, r) * (.15 + .85 * pow(.5 + .5 * sin(r * 24. + t * 5.), 3.)); }
        else { a = (.45 + .55 * step(.5, fract(vUv.x * 18. + t * .35))) * smoothstep(0., .25, vUv.y) * smoothstep(1., .75, vUv.y); }
        gl_FragColor = vec4(col * k, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
  });
}
const GEO = {
  box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 28), cylLo: new T.CylinderGeometry(1, 1, 1, 14), sphere: new T.SphereGeometry(1, 20, 14),
  body: new T.CapsuleGeometry(0.3, 0.9, 10, 22),
};
function mesh(geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, parent) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); (parent || scene).add(m); return m;
}
const box = (w, h, d, mat, x, y, z, parent) => mesh(GEO.box, mat, x, y, z, w, h, d, parent);
const solid = m => { m.castShadow = true; m.receiveShadow = true; return m; };
// merge simple geometries into one, with a colour per part (keeps draw calls low)
const M4 = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
function merge(parts) {
  const pos = [], nor = [], col = [], c = new T.Color(), v = new T.Vector3(), nm = new T.Matrix3();
  for (const [g0, m, hex] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal;
    nm.getNormalMatrix(m); c.set(hex);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b);
    }
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return out;
}
// reflections: a tiny studio of glowing panels baked into an environment map
(function makeEnv() {
  const pm = new T.PMREMGenerator(renderer), s = new T.Scene();
  s.add(new T.Mesh(new T.BoxGeometry(20, 10, 20), new T.MeshBasicMaterial({ color: 0x05090f, side: T.BackSide })));
  const add = (w, h, d, x, y, z, col, k) => box(w, h, d, glow(col, k), x, y, z, s);
  add(9, 0.1, 7, 0, 4.9, 0, 0xcfe8ff, 3.2);
  add(0.1, 0.7, 18, -9.9, 0.5, 0, BLUE, 6); add(0.1, 0.7, 18, 9.9, 0.5, 0, CYAN, 5);
  add(18, 0.5, 0.1, 0, 2.5, -9.9, BLUE, 5); add(18, 0.5, 0.1, 0, 2.5, 9.9, 0x5a6cff, 4);
  scene.environment = pm.fromScene(s, 0.035).texture; pm.dispose();
})();

/* ======================= WORLD ======================= */
const anim = { rings: [], sellText: null, beam: null, screens: [] };
(function buildWorld() {
  // glossy tiled floor with glowing seams
  const tile = canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#0d131f'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#111a29'; g.fillRect(14, 14, w - 28, w - 28);
    g.strokeStyle = '#070b12'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, w - 10);
    g.strokeStyle = '#18243a'; g.lineWidth = 2; g.strokeRect(40, 40, w - 80, w - 80);
    g.fillStyle = '#1c2a44'; for (const [x, y] of [[26, 26], [w - 26, 26], [26, w - 26], [w - 26, w - 26]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  });
  const tileGlow = canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = '#fff'; g.shadowBlur = 8;
    g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(2, 0); g.lineTo(2, w); g.stroke();
  });
  for (const t of [tile, tileGlow]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(HX / 2, HZ / 2); }
  const floorMat = new T.MeshStandardMaterial({ map: tile, roughness: 0.2, metalness: 0.6, emissiveMap: tileGlow, emissive: new T.Color(BLUE), emissiveIntensity: 1.2 });
  const floor = new T.Mesh(new T.PlaneGeometry(HX * 2, HZ * 2), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // walls + ceiling
  const wallTex = canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#0a0f19'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#0d1422' : '#0b111c'; g.fillRect(6, i * 128 + 6, w - 12, 116); }
    g.strokeStyle = '#05080e'; g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
    g.beginPath(); g.moveTo(3, 0); g.lineTo(3, w); g.stroke();
    g.fillStyle = '#16233a'; g.fillRect(60, 150, 120, 14); g.fillRect(330, 300, 90, 60); g.fillRect(380, 40, 70, 10);
  });
  wallTex.wrapS = wallTex.wrapT = T.RepeatWrapping;
  const wall = (len, x, z, ry) => {
    const t = wallTex.clone(); t.needsUpdate = true; t.repeat.set(len / 9, WALL_H / 9);
    const m = new T.Mesh(new T.PlaneGeometry(len, WALL_H), new T.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.5 }));
    m.position.set(x, WALL_H / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m);
  };
  wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI); wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2);
  const ceil = new T.Mesh(new T.PlaneGeometry(HX * 2, HZ * 2), std(0x070b13, 0.7, 0.3)); ceil.rotation.x = Math.PI / 2; ceil.position.y = WALL_H; scene.add(ceil);
  const lightBar = glow(0xcfe6ff, 3.2), neonB = glow(BLUE, 3), neonC = glow(CYAN, 2.4);
  for (let z = -30; z <= 30; z += 12) {
    box(HX * 2, 0.5, 0.6, std(0x0c121d, 0.5, 0.7), 0, WALL_H - 0.3, z + 6);
    for (const x of [-18, 0, 18]) box(7, 0.12, 0.8, lightBar, x, WALL_H - 0.08, z);
  }
  // neon strips around the room
  for (const s of [-1, 1]) {
    box(0.08, 0.14, HZ * 2, neonB, s * (HX - 0.05), 0.12, 0); box(HX * 2, 0.14, 0.08, neonB, 0, 0.12, s * (HZ - 0.05));
    box(0.08, 0.1, HZ * 2, neonC, s * (HX - 0.05), 9.5, 0); box(HX * 2, 0.1, 0.08, neonC, 0, 9.5, s * (HZ - 0.05));
    for (const z of [-HZ + 0.3, HZ - 0.3]) box(0.25, WALL_H, 0.25, neonB, s * (HX - 0.3), WALL_H / 2, z);
  }
  // upstairs: balconies, bridge and ramps
  const deck = std(0x121a2a, 0.3, 0.75), frame = std(0x0a0f18, 0.4, 0.85);
  for (const s of SURF) {
    const w = s.x1 - s.x0, d = s.z1 - s.z0, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
    if (s.ramp) {
      const a = Math.atan2(s.h, d), len = Math.hypot(s.h, d), inner = cx < 0 ? s.x1 : s.x0;
      const r = solid(box(w, 0.3, len, deck, cx, s.h / 2 - 0.15, cz)); r.rotation.x = -a;
      for (const [m, off] of [[neonC, 0.06], [neonB, -0.3]]) { const e = box(0.1, 0.1, len, m, inner, s.h / 2 + off, cz); e.rotation.x = -a; }
      for (let i = 1; i < 6; i++) { const t = i / 6, st = box(w - 0.6, 0.04, 0.12, neonB, cx, s.h * t + 0.02, s.z0 + d * t); st.rotation.x = -a; }
    } else {
      solid(box(w, 0.35, d, deck, cx, s.h - 0.175, cz));
      box(w, 0.12, d, frame, cx, s.h - 0.42, cz);
    }
  }
  for (const s of [-1, 1]) { // glowing edges where the balcony ends
    box(0.12, 0.14, 45, neonC, s * 19.02, BAL_H + 0.07, 8.5); box(0.1, 0.1, 45, neonB, s * 19.02, BAL_H - 0.5, 8.5);
  }
  box(38, 0.14, 0.12, neonC, 0, BAL_H + 0.07, 31.02); box(38, 0.1, 0.1, neonB, 0, BAL_H - 0.5, 31.02);
  // support columns and pillars
  PILLARS.forEach(([x, z, r], i) => {
    if (r > 1) return;
    const tall = r > 0.6, h = tall ? WALL_H : BAL_H - 0.3;
    solid(mesh(GEO.cyl, std(0x0e1522, 0.25, 0.9), x, h / 2, z, r * 0.85, h, r * 0.85));
    for (const y of tall ? [1.2, 5, 9] : [0.5, h - 0.3]) { const t = new T.Mesh(new T.TorusGeometry(r * 0.9, 0.05, 8, 28), i % 2 ? neonC : neonB); t.rotation.x = Math.PI / 2; t.position.set(x, y, z); scene.add(t); }
  });
  // sauce vats beside the tube
  [[-12, 0xff2a1a], [12, 0xffc21a]].forEach(([x, col]) => {
    const z = -33.5;
    solid(mesh(GEO.cyl, std(0x0e1522, 0.25, 0.9), x, 0.4, z, 2.1, 0.8, 2.1)); solid(mesh(GEO.cyl, std(0x0e1522, 0.25, 0.9), x, 7.3, z, 2.1, 0.6, 2.1));
    mesh(GEO.cyl, new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.2 }), x, 3.4, z, 1.7, 5.2, 1.7);
    mesh(GEO.cyl, new T.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, roughness: 0.03, metalness: 0, depthWrite: false }), x, 3.9, z, 2, 6.2, 2);
    const p = mesh(GEO.cylLo, std(0x1a2436, 0.3, 0.9), x * 0.55, 7.6, z, 0.3, Math.abs(x) * 0.9, 0.3); p.rotation.z = Math.PI / 2;
    for (const y of [0.9, 7]) { const t = new T.Mesh(new T.TorusGeometry(2.05, 0.06, 8, 32), neonC); t.rotation.x = Math.PI / 2; t.position.set(x, y, z); scene.add(t); }
  });
  // the see-through hot dog tube with holo rings
  const tubeLen = HZ + TUBE.z;
  const glass = new T.MeshPhysicalMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, side: T.DoubleSide, depthWrite: false });
  const tube = new T.Mesh(new T.CylinderGeometry(TUBE.r, TUBE.r, tubeLen, 40, 1, true), glass);
  tube.rotation.x = Math.PI / 2; tube.position.set(TUBE.x, TUBE.y, TUBE.z - tubeLen / 2); tube.renderOrder = 2; scene.add(tube);
  for (const z of [TUBE.z, -HZ + 0.4]) { const t = new T.Mesh(new T.TorusGeometry(TUBE.r + 0.05, 0.16, 12, 40), std(0x1a2436, 0.2, 0.95)); t.position.set(TUBE.x, TUBE.y, z); scene.add(t); }
  mesh(new T.CircleGeometry(TUBE.r, 32), new T.MeshBasicMaterial({ color: 0x010204 }), TUBE.x, TUBE.y, -HZ + 0.05);
  for (let i = 0; i < 8; i++) {
    const R = TUBE.r + rand(0.12, 0.5), arc = Math.random() < 0.4 ? rand(2.5, 5) : Math.PI * 2;
    const t = new T.Mesh(new T.TorusGeometry(R, rand(0.025, 0.07), 8, 48, arc), glow(i % 3 ? CYAN : BLUE, rand(2.2, 4)));
    t.position.set(TUBE.x, TUBE.y, 0); scene.add(t);
    anim.rings.push({ m: t, off: rand(tubeLen), spd: rand(0.6, 2.2) * (Math.random() < 0.3 ? -1 : 1), rot: rand(-1.5, 1.5), len: tubeLen });
  }
  const neonText = (w, h, draw, k = 1.7) => new T.MeshBasicMaterial({ map: canvasTex(w, h, draw), transparent: true, depthWrite: false, color: new T.Color(k, k, k), fog: false });
  const sign = (pw, ph, mat, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(pw, ph), mat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  const txt = (g, s, x, y, font, col, blur = 18) => { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = blur; g.fillStyle = col; g.fillText(s, x, y); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.75; g.fillText(s, x, y); g.globalAlpha = 1; };
  sign(11, 2.75, neonText(1024, 256, (g, w, h) => { txt(g, 'HOT DOGS', w / 2, h / 2, '900 170px Arial Black, Arial', '#3df2ff', 30); }), 0, 11.6, -HZ + 0.12, 0);
  // the sell hole: a hologram portal
  mesh(new T.CircleGeometry(HOLE.r, 48), new T.MeshBasicMaterial({ color: 0x000103 }), HOLE.x, 0.02, HOLE.z).rotation.x = -Math.PI / 2;
  const portal = mesh(new T.CircleGeometry(HOLE.r, 48), holoMat(BLUE, 1, 3), HOLE.x, 0.035, HOLE.z); portal.rotation.x = -Math.PI / 2;
  const rim = new T.Mesh(new T.TorusGeometry(HOLE.r, 0.07, 8, 64), glow(CYAN, 3.5)); rim.rotation.x = Math.PI / 2; rim.position.set(HOLE.x, 0.08, HOLE.z); scene.add(rim);
  anim.beam = mesh(new T.CylinderGeometry(HOLE.r, HOLE.r, 4.2, 64, 1, true), holoMat(CYAN, 0, 1.6), HOLE.x, 2.1, HOLE.z);
  const band = canvasTex(1024, 128, (g, w, h) => { for (let i = 0; i < 4; i++) txt(g, 'SELL', i * 256 + 128, h / 2 + 4, '900 96px Arial Black, Arial', '#3df2ff', 14); });
  anim.sellText = mesh(new T.CylinderGeometry(HOLE.r + 0.35, HOLE.r + 0.35, 0.9, 64, 1, true),
    new T.MeshBasicMaterial({ map: band, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, color: new T.Color(1.8, 1.8, 1.8), fog: false }), HOLE.x, 3.3, HOLE.z);
  for (const y of [1.1, 2.3]) { const r = mesh(new T.CylinderGeometry(HOLE.r + 0.12, HOLE.r + 0.12, 0.16, 64, 1, true), holoMat(CYAN, 2, 2.2), HOLE.x, y, HOLE.z); anim.screens.push({ m: r, spin: y > 2 ? 0.25 : -0.4 }); }
  sign(11, 3.65, neonText(1024, 340, (g, w) => { txt(g, 'SELL', w / 2, 120, '900 190px Arial Black, Arial', '#3df2ff', 30); txt(g, 'THROW CANS INTO THE PORTAL', w / 2, 275, '700 54px Arial', '#1b7cff', 12); }), 0, 11.95, HZ - 0.12, Math.PI);
  // the locked exit, upstairs on the bridge
  box(5.4, 5.2, 0.3, std(0x0c121d, 0.3, 0.9), 0, BAL_H + 2.6, HZ - 0.2); box(4.4, 4.5, 0.2, std(0x151f31, 0.25, 0.9), 0, BAL_H + 2.25, HZ - 0.3);
  box(0.08, 4.5, 0.1, glow(0xff2d5e, 3), 0, BAL_H + 2.25, HZ - 0.42);
  for (const s of [-1, 1]) box(0.1, 5.2, 0.1, glow(0xff2d5e, 3), s * 2.7, BAL_H + 2.6, HZ - 0.38);
  sign(4.6, 0.9, neonText(512, 100, (g, w, h) => { txt(g, 'EXIT  LOCKED', w / 2, h / 2 + 2, '900 62px Arial Black, Arial', '#ff2d5e', 12); }, 2), 0, BAL_H + 4.0, HZ - 0.45, Math.PI);
  // floating holo screens
  const lines = [['FACILITY 7', 'HOT DOG OUTPUT  99.7%', 'CANNING LINE  ONLINE'], ['WORKER STATUS', 'DEBT REMAINING', '$ 200,000'], ['CAUTION', 'LIVE PRODUCT', 'KEEP HANDS CLEAR']];
  [[-HX + 0.2, 8, -24, Math.PI / 2], [HX - 0.2, 8, -24, -Math.PI / 2], [-14, 4.4, -HZ + 0.2, 0]].forEach(([x, y, z, ry], i) => {
    const m = sign(6, 3, neonText(512, 256, (g, w, h) => {
      g.fillStyle = 'rgba(27,124,255,.14)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3df2ff'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      txt(g, lines[i][0], w / 2, 56, '900 46px Arial', '#3df2ff', 10); txt(g, lines[i][1], w / 2, 132, '700 32px Arial', '#8fc7ff', 6); txt(g, lines[i][2], w / 2, 196, '700 32px Arial', '#8fc7ff', 6);
      for (let y2 = 0; y2 < h; y2 += 6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y2, w, 2); }
    }, 1.4), x, y, z, ry);
    anim.screens.push({ m, bob: y, ph: i * 2 });
  });
  // crates for colour
  [[-24, -34], [24, -34], [-5, 34.5], [6, 35]].forEach(([x, z], k) => {
    for (let i = 0; i < 2 + k % 2; i++) { const s = 1.8 - i * 0.4, y = (i ? 1.8 + (i - 1) * 1.4 + s / 2 : 0.9) + (k > 1 ? BAL_H : 0); solid(box(s, s, s, std(0x121b2b, 0.35, 0.8), x, y, z)).rotation.y = i * 0.5 + k; box(s * 0.7, 0.06, s * 0.7, k % 2 ? neonC : neonB, x, y + s / 2 + 0.02, z).rotation.y = i * 0.5 + k; }
  });
})();

/* ---------- cans (instanced) ---------- */
const CAN_MAX = 600;
const canTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#c9d2dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#d42a1e'; g.fillRect(0, 24, w, 80); g.fillStyle = '#ffd23c'; g.fillRect(0, 24, w, 6); g.fillRect(0, 98, w, 6);
  g.fillStyle = '#fff'; g.font = '900 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HOT DOG', 64, 66); g.fillText('HOT DOG', 192, 66);
});
const canGeo = new T.CylinderGeometry(0.17, 0.17, 0.34, 18);
const canMat = new T.MeshStandardMaterial({ map: canTex, roughness: 0.22, metalness: 0.85 });
const canMesh = new T.InstancedMesh(canGeo, canMat, CAN_MAX);
canMesh.frustumCulled = false; canMesh.count = 0; canMesh.castShadow = true; scene.add(canMesh);
const cans = [];
const dummy = new T.Object3D(), tmpCol = new T.Color(), WHITE = new T.Color(0xffffff), GOLD = new T.Color(0xffc21a);
for (let i = 0; i < CAN_MAX; i++) canMesh.setColorAt(i, WHITE);
function spawnCan(x, y, z, vx, vy, vz, val, gold, noGrab) {
  if (cans.length >= CAN_MAX) sellCan(0);
  cans.push({ x, y, z, vx, vy, vz, val, gold, rest: false, noGrab: noGrab || 0, rx: rand(6), rz: rand(6), spin: rand(4, 10) });
}
let popAmt = 0, popT = 0;
function sellCan(i) {
  const c = cans[i];
  G.money += c.val; G.sold++; popAmt += c.val; SFX.sell();
  puff(c.x, 0.3, c.z, c.gold ? 0xffc81f : CYAN, 3, 3, 0.5, 0.1, -4);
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
    if (hd < HOLE.r + 3 && c.y < 4 && !grabbing) { c.vx += hx * 3 * dt; c.vz += hz * 3 * dt; }
    const gy = groundAt(c.x, c.z, c.y) + 0.17;
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.spin * dt; c.rz += c.spin * 0.7 * dt;
    if (Math.abs(c.x) > HX - 0.3) { c.x = Math.sign(c.x) * (HX - 0.3); c.vx *= -0.4; }
    if (Math.abs(c.z) > HZ - 0.3) { c.z = Math.sign(c.z) * (HZ - 0.3); c.vz *= -0.4; }
    if (hd < HOLE.r && c.y < 0.6) { sellCan(i); continue; }
    if (c.y < gy) {
      c.y = gy; c.vy = -c.vy * 0.35; c.vx *= 0.7; c.vz *= 0.7; c.spin *= 0.6;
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

/* ---------- particles (instanced, glowing) ---------- */
const PN = 400;
const pMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), glow(0xffffff, 2.6), PN);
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
const tracers = [];
for (let i = 0; i < 14; i++) { const m = new T.Mesh(GEO.box, glow(0xffffff, 5)); m.visible = false; m.life = 0; scene.add(m); tracers.push(m); }
function tracer(a, b, col) {
  const m = tracers.find(t => t.life <= 0) || tracers[0];
  m.material.color.set(col).multiplyScalar(5); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.scale.set(0.03, 0.03, Math.max(0.1, a.distanceTo(b))); m.life = 0.07; m.visible = true;
}
/* ---------- soft blob shadows under the hot dogs ---------- */
const blobTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.8)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const blobGeo = new T.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
const blobMesh = new T.InstancedMesh(blobGeo, new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }), 64);
blobMesh.frustumCulled = false; blobMesh.count = 0; scene.add(blobMesh);

/* ---------- hot dogs ---------- */
const dogs = [];
const EYE = new T.SphereGeometry(1, 16, 12), MOUTH = new T.TorusGeometry(0.303, 0.02, 6, 16, 0.95);
const mouthM = new T.Matrix4().makeTranslation(0, 1.17, 0).multiply(new T.Matrix4().makeRotationY(-(Math.PI / 2 - 0.475))).multiply(new T.Matrix4().makeRotationX(Math.PI / 2));
function faceParts(angry) {
  const p = [[MOUTH, mouthM, 0x1a0806]];
  for (const s of [-1, 1]) {
    p.push([EYE, M4(s * 0.135, 1.45, 0.235, 0.125, 0.14, 0.09), 0xffffff], [EYE, M4(s * 0.125, 1.44, 0.305, 0.062, 0.07, 0.04), 0x05070a],
      [EYE, M4(s * 0.125 + 0.03, 1.48, 0.335, 0.02, 0.02, 0.012), 0xffffff]);
    if (angry) p.push([GEO.box, M4(s * 0.13, 1.63, 0.29, 0.2, 0.05, 0.06, 0, 0, s * 0.45), 0x150604]);
  }
  return merge(p);
}
const FACE = { calm: faceParts(false), angry: faceParts(true) };
const faceMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0 });
const squiggleGeo = (() => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(new T.Vector3(Math.sin(i * 1.6) * 0.09, 0.45 + i * 0.055, 0.3 + Math.cos(i * 1.6) * 0.004)); return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.028, 8); })();
function makeDogMesh(def, kind) {
  const g = new T.Group();
  const mat = glossy(def.color);
  const body = new T.Mesh(GEO.body, mat); body.position.y = 0.75; body.castShadow = true; g.add(body);
  const f = new T.Mesh(def.flee ? FACE.calm : FACE.angry, faceMat); f.position.y = -0.35; g.add(f);
  if (kind) { const m = new T.Mesh(squiggleGeo, glossy(0xffc21a)); m.position.y = -0.35; g.add(m); }
  if (kind === 'final') {
    for (const s of [-1, 1]) {
      const bun = new T.Mesh(GEO.body, std(0xd9a55a, 0.55, 0)); bun.scale.set(0.9, 1.02, 1.5); bun.position.set(s * 0.36, 0.72, -0.08); bun.castShadow = true; g.add(bun);
      mesh(GEO.cyl, std(0x1a2436, 0.2, 0.95), s * 0.95, 0.95, 0.1, 0.22, 0.6, 0.22, g);
      mesh(GEO.cyl, glossy(s < 0 ? 0xe0201a : 0xffc21a), s * 0.95, 1.3, 0.1, 0.17, 0.3, 0.17, g);
      const nz = mesh(GEO.cylLo, std(0xdfe6ee, 0.12, 1), s * 0.95, 1.05, 0.38, 0.07, 0.4, 0.07, g); nz.rotation.x = Math.PI / 2;
      mesh(GEO.sphere, glow(s < 0 ? 0xff2a1a : 0xffc21a, 3), s * 0.95, 1.05, 0.6, 0.05, 0.05, 0.05, g);
    }
  }
  return { g, mat };
}
function spawnDog(type, opt = {}) {
  const def = opt.def || TYPES[type];
  const { g, mat } = makeDogMesh(def, opt.kind);
  const sc = def.scale;
  const d = { g, mat, def, sc, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'air', hp: hpBase() * def.hp, r: 0.4 * sc, h: 1.6 * sc,
    speed: def.speed * rand(0.9, 1.1), dmg: def.dmg * (1 + 0.04 * G.wave), atk: 0.5, flash: 0, t: rand(10), wa: rand(6.28), hop: rand(1), off: 0, jumpCd: 1, spin: true,
    boss: opt.kind || null, tier: opt.tier || 0, t1: 2, t2: 3, t3: 8, name: opt.name || '',
    val: Math.max(1, Math.round(3 * (1 + 0.25 * (G.wave - 1)) * def.val)) };
  d.maxHp = d.hp;
  if (opt.at) { d.x = opt.at.x + rand(-2, 2); d.z = opt.at.z + rand(-2, 2); d.y = opt.at.y; d.state = 'walk'; puff(d.x, d.y + 1, d.z, 0xffffff, 6, 3, 0.4, 0.15); }
  else if (opt.kind) { d.x = TUBE.x; d.y = TUBE.y - 1.6; d.z = TUBE.z + 1; d.vz = 5; d.vy = 2; d.spin = false; puff(d.x, TUBE.y, TUBE.z, CYAN, 30, 8, 0.7, 0.25, 2); }
  else { d.state = 'tube'; d.x = TUBE.x + rand(-0.9, 0.9); d.y = TUBE.y + rand(-1.1, 0.5); d.z = -HZ + 0.6; d.vz = rand(9, 14); }
  g.scale.setScalar(sc); g.position.set(d.x, d.y, d.z); scene.add(g); dogs.push(d);
  return d;
}
function damageDog(d, amt) {
  if (d.hp <= 0) return;
  d.hp -= amt; d.flash = 0.08; d.mat.emissive.setRGB(1.5, 1.5, 1.5);
  if (d.hp <= 0) killDog(d);
}
function killDog(d) {
  const i = dogs.indexOf(d); if (i >= 0) dogs.splice(i, 1);
  scene.remove(d.g); d.mat.dispose();
  G.kills++; SFX.scream();
  puff(d.x, d.y + d.h * 0.5, d.z, d.def.color, d.boss ? 40 : 8, d.boss ? 9 : 4, 0.6, d.boss ? 0.45 : 0.16);
  const mm = moneyMult();
  if (d.boss) {
    SFX.roar();
    const n = d.boss === 'final' ? 30 : 15;
    for (let k = 0; k < n; k++) spawnCan(d.x, d.y + 2, d.z, rand(-6, 6), rand(4, 10), rand(-6, 6), Math.round(d.val * 8 * mm), true);
  } else spawnCan(d.x, d.y + 0.8, d.z, rand(-2, 2), rand(3, 5), rand(-2, 2), Math.max(1, Math.round(d.val * mm)), false);
}
function clearDogs() { for (const d of dogs) { scene.remove(d.g); d.mat.dispose(); } dogs.length = 0; for (const p of shots) { p.mesh.visible = false; shotPool.push(p.mesh); } shots.length = 0; }
const v1 = new T.Vector3(), v2 = new T.Vector3(), fwd = new T.Vector3();
function updateDogs(dt) {
  for (let i = 0; i < dogs.length; i++) {
    const d = dogs[i], g = d.g; d.t += dt; d.off = 0;
    if (d.flash > 0) { d.flash -= dt; if (d.flash <= 0) d.mat.emissive.setRGB(0, 0, 0); }
    if (d.state === 'tube') { // sliding down the glass pipe
      d.z += d.vz * dt; g.rotation.set(Math.PI / 2, 0, d.t * 5); g.scale.setScalar(d.sc);
      if (d.z > TUBE.z - 0.5) { d.state = 'air'; d.vx = rand(-7, 7); d.vy = rand(1, 5); d.vz = rand(6, 16); g.rotation.z = 0; }
    } else if (d.state === 'air') {
      const py = d.y;
      d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      d.x = clamp(d.x, -HX + d.r, HX - d.r); d.z = clamp(d.z, -HZ + d.r, HZ - d.r);
      const gy = groundAt(d.x, d.z, py);
      g.rotation.x = d.spin ? d.t * 6 : 0; g.scale.set(d.sc * 0.92, d.sc * 1.12, d.sc * 0.92);
      if (d.y <= gy && d.vy <= 0) {
        d.y = gy; d.state = 'walk'; d.hop = 0; d.spin = false; g.rotation.x = 0;
        if (d.boss) { SFX.roar(); puff(d.x, d.y + 0.3, d.z, CYAN, 20, 6, 0.5, 0.2); }
      }
    } else {
      const dx = P.x - d.x, dz = P.z - d.z, dist = Math.hypot(dx, dz) || 0.001;
      let mx = 0, mz = 0; const reach = d.r + (d.boss ? 1.2 : 0.9), flee = d.def.flee;
      if (flee) {
        if (dist < 15) { mx = -dx / dist; mz = -dz / dist; } else { d.wa += rand(-1, 1) * dt * 3; mx = Math.sin(d.wa) * 0.5; mz = Math.cos(d.wa) * 0.5; }
        const ex = HX - 2.5 - Math.abs(d.x), ez = HZ - 2.5 - Math.abs(d.z);
        if (ex < 3) mx -= Math.sign(d.x) * (3 - ex) / 3 * 1.6;
        if (ez < 3) mz -= Math.sign(d.z) * (3 - ez) / 3 * 1.6;
        const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
      } else if (dist > reach * 0.85) { mx = dx / dist; mz = dz / dist; }
      // hop: squash on the ground, stretch in the air, travel mostly while airborne
      d.hop += dt * (2.3 / Math.sqrt(d.sc)) * (mx || mz ? 1 : 0.7);
      const ph = d.hop % 1, s = Math.sin(Math.PI * ph), amp = (mx || mz ? 0.5 : 0.16) * Math.sqrt(d.sc);
      d.off = s * amp;
      const go = d.speed * (0.35 + 1.05 * s) * dt;
      d.x += mx * go; d.z += mz * go;
      for (const [px, pz, pr] of PILLARS) {
        const ax = d.x - px, az = d.z - pz, a = Math.hypot(ax, az), min = pr + d.r;
        if (a < min && a > 0.001 && !d.boss) { d.x = px + ax / a * min; d.z = pz + az / a * min; }
      }
      d.x = clamp(d.x, -HX + d.r + 0.2, HX - d.r - 0.2); d.z = clamp(d.z, -HZ + d.r + 0.2, HZ - d.r - 0.2);
      const gy = groundAt(d.x, d.z, d.y);
      if (gy < d.y - 0.7) { d.state = 'air'; d.vx = mx * d.speed; d.vz = mz * d.speed; d.vy = 0; d.y += d.off; } else d.y = gy;
      if (flee) { if (mx || mz) g.rotation.y = Math.atan2(mx, mz); } else g.rotation.y = Math.atan2(dx, dz);
      g.rotation.x = (mx || mz) ? 0.12 * s : 0; g.rotation.z = 0;
      const sq = 0.8 + 0.34 * s, wd = 1.12 - 0.17 * s; g.scale.set(d.sc * wd, d.sc * sq, d.sc * wd);
      // leap up to the balcony after the player
      d.jumpCd -= dt;
      if (!flee && d.jumpCd <= 0 && P.ground && P.y > d.y + 2 && dist < 13) {
        const t = 0.95; d.vx = dx / t; d.vz = dz / t; d.vy = (P.y - d.y) / t + 10 * t; d.state = 'air'; d.spin = false; d.jumpCd = 3;
      }
      if (!flee && dist < reach && Math.abs(P.y - d.y) < d.h + 0.4) {
        d.atk -= dt;
        if (d.atk <= 0) { d.atk = 1; hurtPlayer(d.dmg); d.hop = 0.25; }
      }
      if (d.boss) bossBrain(d, dt);
    }
    g.position.set(d.x, d.y + d.off, d.z);
  }
  for (let i = 0; i < dogs.length; i++) { // keep them from stacking up
    const a = dogs[i]; if (a.state !== 'walk') continue;
    for (let j = i + 1; j < dogs.length; j++) {
      const b = dogs[j]; if (b.state !== 'walk' || Math.abs(a.y - b.y) > 2) continue;
      const dx = b.x - a.x, dz = b.z - a.z, min = a.r + b.r, d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-4) {
        const dd = Math.sqrt(d2), push = (min - dd) / dd, wa = a.boss ? 0 : b.boss ? 1 : 0.5, wb = b.boss ? 0 : a.boss ? 1 : 0.5;
        a.x -= dx * push * wa; a.z -= dz * push * wa; b.x += dx * push * wb; b.z += dz * push * wb;
      }
    }
  }
  const n = Math.min(64, dogs.length); blobMesh.count = n;
  for (let i = 0; i < n; i++) {
    const d = dogs[i], gy = d.state === 'walk' ? d.y : groundAt(d.x, d.z, d.y), s = d.state === 'tube' ? 0.0001 : d.r * 2.6 * Math.max(0.3, 1 - (d.y + d.off - gy) * 0.25);
    dummy.position.set(d.x, gy + 0.03, d.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s); dummy.updateMatrix(); blobMesh.setMatrixAt(i, dummy.matrix);
  }
  blobMesh.instanceMatrix.needsUpdate = true;
}
/* ---------- boss attacks & projectiles ---------- */
const shots = [], shotPool = [];
function shoot(from, col, dmg, speed, yawOff, size) {
  let m = shotPool.pop();
  if (!m) { m = new T.Mesh(GEO.sphere, glow(col, 2.2)); scene.add(m); }
  m.material.color.set(col).multiplyScalar(2.2); m.scale.setScalar(size); m.visible = true;
  let dx = P.x - from.x, dy = P.y + 1.2 - from.y, dz = P.z - from.z; const l = Math.hypot(dx, dy, dz) || 1;
  dx /= l; dy /= l; dz /= l;
  if (yawOff) { const c = Math.cos(yawOff), s = Math.sin(yawOff), nx = dx * c - dz * s; dz = dx * s + dz * c; dx = nx; }
  shots.push({ mesh: m, x: from.x, y: from.y, z: from.z, vx: dx * speed, vy: dy * speed, vz: dz * speed, dmg, life: 7, col, size });
}
function bossBrain(d, dt) {
  const fin = d.boss === 'final', wm = 1 + 0.03 * G.wave;
  if (fin) {
    d.t1 -= dt;
    if (d.t1 <= 0) { // ketchup + mustard machines take turns
      d.t1 = 0.45; d.side = -(d.side || 1);
      v1.set(d.side * 0.95, 1.05, 0.65); d.g.localToWorld(v1);
      shoot(v1, d.side < 0 ? 0xff2a1a : 0xffc21a, 7 * wm, 15, rand(-0.06, 0.06), 0.36);
    }
  }
  if (fin || d.tier >= 2) { // pickles!
    d.t2 -= dt;
    if (d.t2 <= 0) {
      d.t2 = fin ? 2.6 : Math.max(1.2, 2.6 - d.tier * 0.3);
      v1.set(d.x, d.y + d.h * 0.7, d.z);
      const n = fin || d.tier >= 3 ? 3 : 1;
      for (let k = 0; k < n; k++) shoot(v1, 0x39d353, 10 * wm, 12, (k - (n - 1) / 2) * 0.22, 0.45);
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
    if (dead) { puff(s.x, Math.max(0.1, s.y), s.z, s.col, 5, 3, 0.35, 0.12); s.mesh.visible = false; shotPool.push(s.mesh); shots.splice(i, 1); }
  }
}

/* ======================= PLAYER: GLOVES & WEAPONS ======================= */
const input = { fireM: false, fireT: false, grabM: false, grabT: false, jumpT: false, fire: false, grab: false, jump: false };
const keys = {}, joy = { x: 0, y: 0 };
const GLOVE = (() => {
  const B = 0x1257ff, D = 0x0d1119, SLEEVE = 0x0a1630;
  const fing = new T.CapsuleGeometry(0.0175, 0.03, 4, 10), tipG = new T.CapsuleGeometry(0.0165, 0.026, 4, 10), thumb = new T.CapsuleGeometry(0.019, 0.04, 4, 10);
  const cylZ = (rNear, rFar, len) => { const g = new T.CylinderGeometry(rNear, rFar, len, 18); g.rotateX(Math.PI / 2); return g; };
  const p = [[EYE, M4(0, 0, 0, 0.058, 0.044, 0.068), B], [EYE, M4(0, 0.034, 0.006, 0.038, 0.014, 0.042), D]];
  for (let i = 0; i < 4; i++) {
    const x = -0.042 + i * 0.028;
    p.push([fing, M4(x, 0.004, -0.064, 1, 1, 1, -(Math.PI / 2 + 0.4)), B], [tipG, M4(x, -0.036, -0.083, 1, 1, 1, -0.25), D], [EYE, M4(x, 0.025, -0.05, 0.015, 0.009, 0.017), D]);
    p.push([GEO.box, M4(x, -0.012, -0.092, 0.02, 0.006, 0.012), 0x2a3550], [GEO.box, M4(x, -0.03, -0.1, 0.02, 0.006, 0.012), 0x2a3550]);
  }
  const tm = new T.Matrix4().makeRotationY(-0.6).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)); tm.setPosition(-0.052, -0.018, -0.05);
  p.push([thumb, tm, B], [cylZ(0.056, 0.05, 0.07), M4(0, -0.004, 0.09), D], [cylZ(0.075, 0.056, 0.55), M4(0, -0.012, 0.4), SLEEVE]);
  const torus = new T.TorusGeometry(0.054, 0.005, 6, 24);
  return { geo: merge(p), glowGeo: merge([[torus, M4(0, -0.004, 0.062), 0xffffff], [torus, M4(0, -0.004, 0.118), 0xffffff], [GEO.box, M4(0, 0.048, 0.006, 0.012, 0.004, 0.045), 0xffffff]]),
    mat: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 }), glowMat: glow(CYAN, 2.4) };
})();
function makeGlove(left) {
  const g = new T.Group(); g.add(new T.Mesh(GLOVE.geo, GLOVE.mat), new T.Mesh(GLOVE.glowGeo, GLOVE.glowMat));
  if (left) g.scale.x = -1; return g;
}
const vm = new T.Group(); camera.add(vm);
const carryVM = new T.Group(); camera.add(carryVM); carryVM.visible = false;
{ const g = makeGlove(false); g.rotation.set(0.25, 0.1, -1.35); carryVM.add(g); const c = new T.Mesh(canGeo, canMat); c.position.set(-0.075, 0.02, -0.03); carryVM.add(c); carryVM.position.set(0.3, -0.26, -0.5); }
const hands = { R: null, L: null, tool: null };
function buildVM() {
  while (vm.children.length) vm.remove(vm.children[0]);
  const w = U.weapon, tool = new T.Group(); vm.add(tool); hands.tool = tool;
  const R = makeGlove(false), L = makeGlove(true); hands.R = R; hands.L = L; vm.add(R);
  const metal = std(0x1a2130, 0.3, 0.9), dark = std(0x0d1119, 0.55, 0.4), chrome = std(0xe3eaf2, 0.1, 1);
  const b = (sx, sy, sz, m, x, y, z) => box(sx, sy, sz, m, x, y, z, tool);
  const cz = (rNear, rFar, len, m, x, y, z) => { const o = new T.Mesh(new T.CylinderGeometry(rNear, rFar, len, 20), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); tool.add(o); return o; };
  const cyy = (r, len, m, x, y, z) => mesh(GEO.cyl, m, x, y, z, r, len, r, tool);
  const ring = (r, t, m, x, y, z) => { const o = new T.Mesh(new T.TorusGeometry(r, t, 8, 24), m); o.position.set(x, y, z); tool.add(o); return o; };
  const hold = (g, x, y, z) => { g.position.set(x, y, z); g.rotation.set(0.22, g.scale.x < 0 ? -0.1 : 0.1, g.scale.x < 0 ? 1.4 : -1.4); };
  if (w === 0) { vm.add(L); R.rotation.set(0.3, 0.12, -0.35); L.position.set(-0.6, 0, 0.02); L.rotation.set(0.3, -0.12, 0.35); }
  if (w === 1) { // giant chrome fork
    hold(R, 0, 0, 0); tool.rotation.x = -0.75;
    cyy(0.017, 0.16, dark, 0, 0, 0); cyy(0.01, 0.34, chrome, 0, 0.24, 0); b(0.085, 0.05, 0.012, chrome, 0, 0.43, 0);
    for (const x of [-0.034, 0, 0.034]) mesh(new T.CylinderGeometry(0.002, 0.007, 0.17, 8), chrome, x, 0.54, 0, 1, 1, 1, tool);
  }
  if (w === 2) { // frying pan
    hold(R, 0, 0, 0); tool.rotation.x = -0.75;
    cyy(0.018, 0.2, dark, 0, 0.02, 0); cyy(0.01, 0.1, chrome, 0, 0.17, 0);
    const pan = new T.Mesh(new T.CylinderGeometry(0.2, 0.17, 0.04, 32), std(0x161a22, 0.35, 0.85)); pan.rotation.x = Math.PI / 2; pan.position.set(0, 0.42, 0); tool.add(pan);
    const inn = new T.Mesh(new T.CylinderGeometry(0.175, 0.175, 0.01, 32), std(0x2a303c, 0.2, 0.9)); inn.rotation.x = Math.PI / 2; inn.position.set(0, 0.42, 0.018); tool.add(inn);
    ring(0.2, 0.008, chrome, 0, 0.42, 0.02);
  }
  if (w === 3) { // ketchup pistol
    hold(R, 0, 0, 0); const red = glossy(0xd8161a);
    b(0.036, 0.12, 0.05, dark, 0, 0, 0).rotation.x = 0.2; b(0.04, 0.045, 0.21, metal, 0, 0.08, -0.07); b(0.046, 0.04, 0.23, red, 0, 0.118, -0.07);
    cz(0.016, 0.016, 0.07, chrome, 0, 0.115, -0.21); cz(0.02, 0.005, 0.06, red, 0, 0.115, -0.27); b(0.05, 0.006, 0.12, glow(0xff3322, 3), 0, 0.097, -0.07);
    b(0.012, 0.016, 0.012, metal, 0, 0.146, 0.03); b(0.008, 0.014, 0.008, glow(CYAN, 3), 0, 0.146, -0.17);
  }
  if (w === 4) { // mustard shotgun
    hold(R, 0, 0, 0); vm.add(L); hold(L, -0.005, 0.045, -0.42); const yel = glossy(0xffc21a);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; b(0.052, 0.075, 0.28, metal, 0, 0.085, -0.08); b(0.046, 0.06, 0.1, dark, 0, 0.07, 0.1);
    for (const x of [-0.019, 0.019]) { cz(0.018, 0.018, 0.56, yel, x, 0.1, -0.48); cz(0.021, 0.021, 0.03, chrome, x, 0.1, -0.76); }
    cz(0.036, 0.036, 0.17, dark, 0, 0.062, -0.42); b(0.012, 0.006, 0.22, glow(0xffc21a, 3), 0, 0.125, -0.08);
  }
  if (w === 5) { // flamethrower
    hold(R, 0, 0, 0); vm.add(L); hold(L, -0.005, 0.02, -0.34); const org = glossy(0xff6a12);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; cz(0.04, 0.04, 0.46, metal, 0, 0.09, -0.16); cz(0.062, 0.062, 0.3, org, 0, -0.02, -0.22);
    cz(0.03, 0.052, 0.12, chrome, 0, 0.09, -0.45); for (const z of [-0.1, -0.2, -0.3]) ring(0.043, 0.006, chrome, 0, 0.09, z);
    mesh(GEO.sphere, glow(0x3ad0ff, 5), 0, 0.135, -0.5, 0.012, 0.012, 0.012, tool); b(0.03, 0.02, 0.2, glow(0xff6a12, 3), 0, 0.134, -0.12);
  }
  if (w === 6) { // two-handed machine gun
    hold(R, 0, 0, 0); vm.add(L); hold(L, -0.005, 0.0, -0.44);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; b(0.09, 0.12, 0.44, metal, 0, 0.1, -0.12); b(0.03, 0.09, 0.035, dark, 0, 0.0, -0.44);
    cz(0.036, 0.036, 0.46, std(0x0e131c, 0.3, 0.95), 0, 0.1, -0.56); for (const z of [-0.4, -0.5, -0.6, -0.7]) ring(0.039, 0.006, chrome, 0, 0.1, z);
    cz(0.046, 0.046, 0.07, chrome, 0, 0.1, -0.82);
    const drum = mesh(GEO.cyl, std(0x24492a, 0.35, 0.7), -0.09, 0.05, -0.14, 0.085, 0.07, 0.085, tool); drum.rotation.z = Math.PI / 2;
    b(0.03, 0.02, 0.3, dark, 0, 0.17, -0.1); b(0.094, 0.01, 0.26, glow(CYAN, 3), 0, 0.125, -0.12); b(0.01, 0.03, 0.01, glow(0xff2d5e, 3), 0, 0.195, -0.22);
  }
  const W = WEAPONS[w]; P.ammo = W.mag || 0; P.reload = 0;
}
function hurtPlayer(dmg) {
  if (G.deadT > 0 || G.inBreak || dmg <= 0) return;
  P.hp -= dmg; SFX.hurt(); $('hurt').style.opacity = 1; setTimeout(() => { $('hurt').style.opacity = 0; }, 150);
  if (P.hp <= 0) { P.hp = 0; G.deadT = 3; SFX.die(); showMsg('YOU GOT HOT-DOGGED', 2.8); input.fireM = false; }
}
function look(dx, dy) { P.yaw -= dx; P.pitch = clamp(P.pitch - dy, -1.5, 1.5); }
function updatePlayer(dt) {
  if (keys.ArrowLeft) P.yaw += 2.2 * dt; if (keys.ArrowRight) P.yaw -= 2.2 * dt;
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
  let mz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const sin = Math.sin(P.yaw), cos = Math.cos(P.yaw), sp = 8;
  const nx = P.x + (-sin * mz + cos * mx) * sp * dt, nz = P.z + (-cos * mz - sin * mx) * sp * dt;
  if (!blocked(nx, P.z, P.y)) P.x = nx;
  if (!blocked(P.x, nz, P.y)) P.z = nz;
  for (const [px, pz, pr] of PILLARS) {
    const ax = P.x - px, az = P.z - pz, a = Math.hypot(ax, az), min = pr + 0.45;
    if (a < min && a > 0.001) { P.x = px + ax / a * min; P.z = pz + az / a * min; }
  }
  P.x = clamp(P.x, -HX + 0.5, HX - 0.5); P.z = clamp(P.z, -HZ + 0.5, HZ - 0.5);
  // jumping, double jump, jetpack
  const jump = input.jump, pressed = jump && !P.prevJump; P.prevJump = jump;
  if (pressed) {
    if (P.ground) { P.vy = 8.5; P.ground = false; SFX.jump(); }
    else if (U.moves >= 1 && !P.dj) { P.vy = 8.5; P.dj = true; SFX.jump(); puff(P.x, P.y, P.z, CYAN, 6, 2, 0.3, 0.1); }
  }
  if (!P.ground && jump && U.moves >= 2 && P.fuel > 0 && P.vy < 3 && (P.dj || U.moves < 1)) {
    P.vy = Math.min(7, P.vy + 45 * dt); P.fuel -= dt;
    if (Math.random() < 0.5) { spark(P.x, P.y, P.z, rand(-1, 1), -5, rand(-1, 1), Math.random() < 0.5 ? CYAN : BLUE, 0.4, 0.16, 0); SFX.jet(); }
  }
  const gy = groundAt(P.x, P.z, P.y);
  P.vy -= 25 * dt; let ny = P.y + P.vy * dt;
  for (const s of SURF) if (inSurf(s, P.x, P.z)) { // bump your head under the balcony
    const bot = surfH(s, P.z) - 0.35;
    if (P.y + 1.8 <= bot + 0.01 && ny + 1.8 > bot) { ny = bot - 1.8; P.vy = Math.min(P.vy, 0); }
  }
  if (ny > WALL_H - 2) { ny = WALL_H - 2; P.vy = Math.min(P.vy, 0); }
  if (ny <= gy || (P.ground && P.vy <= 0 && ny - gy < 0.5)) { ny = gy; P.vy = 0; P.ground = true; P.dj = false; } else P.ground = false;
  P.y = ny;
  if (P.ground) P.fuel = Math.min(5, P.fuel + 2.5 * dt);
  if (l > 0.1 && P.ground) P.bob += dt * 10;
  camera.position.set(P.x, P.y + 1.7 + Math.sin(P.bob) * 0.04, P.z);
  camera.rotation.set(P.pitch, P.yaw, 0);
  // view model
  const W = WEAPONS[U.weapon], melee = W.kind === 'melee';
  P.kick = Math.max(0, P.kick - dt * 8);
  const carrying = P.carry.length > 0, k = P.kick, sw = Math.sin(P.bob) * 0.012, sw2 = Math.cos(P.bob * 0.5) * 0.008;
  vm.visible = !carrying; carryVM.visible = carrying;
  const rl = P.reload > 0 ? 0.3 : 0;
  if (U.weapon === 0) { // alternate punches
    vm.position.set(0.3 + sw2, -0.3 + sw, -0.5); vm.rotation.set(0, 0, 0);
    hands.R.position.set(0, 0, P.side > 0 ? -k * 0.4 : 0); hands.L.position.set(-0.6, 0, 0.02 + (P.side < 0 ? -k * 0.4 : 0));
  } else if (melee) {
    vm.position.set(0.3 + sw2, -0.33 + sw - k * 0.05, -0.5 - k * 0.2); vm.rotation.set(-k * 0.9, k * 0.25, 0);
  } else {
    vm.position.set(0.24 + sw2, -0.3 + sw - rl, -0.48 + k * 0.07); vm.rotation.set(k * 0.1 - rl * 2, 0, 0);
  }
  carryVM.position.z = -0.5 - k * 0.25;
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
    if (d.state === 'tube') continue;
    const cx = d.x - ox, cz = d.z - oz, r = d.r * assist, by = d.y + d.off; let t;
    if (h2 < 1e-6) { if (cx * cx + cz * cz > r * r) continue; t = Math.abs(oy - by - d.h); }
    else {
      t = (cx * dx + cz * dz) / h2; if (t < 0) continue;
      const ex = cx - dx * t, ez = cz - dz * t; if (ex * ex + ez * ez > r * r) continue;
      const y = oy + dy * t; if (y < by - 0.25 || y > by + d.h + 0.25) continue;
      t = Math.max(0, t - r * 0.5);
    }
    if (t < bt) { bt = t; best = d; }
  }
  return best ? { d: best, t: bt } : null;
}
function coneDogs(range, minDot) {
  const out = [], ex = P.x, ey = P.y + 1.6, ez = P.z;
  for (const d of dogs) {
    if (d.state === 'tube') continue;
    const by = d.y + d.off, tx = d.x - ex, ty = clamp(ey, by + 0.2, by + d.h) - ey, tz = d.z - ez, dist = Math.hypot(tx, ty, tz);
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
  P.cd = 1 / (W.rate * speedMult()); P.kick = 1; P.side = -P.side;
  camera.getWorldDirection(fwd);
  const dmg = W.dmg * dmgMult();
  if (W.kind === 'melee') {
    const hits = coneDogs(W.range, W.arc).slice(0, W.multi);
    if (hits.length) { SFX.punch(); for (const h of hits) { puff(h.d.x, h.d.y + h.d.h * 0.6, h.d.z, 0xffffff, 3, 2, 0.25, 0.08); damageDog(h.d, dmg); } } else SFX.swing();
  } else if (W.kind === 'flame') {
    SFX.flame();
    v1.set(0, 0.09, -1.5); vm.localToWorld(v1);
    for (let k = 0; k < 3; k++) spark(v1.x, v1.y, v1.z, fwd.x * 14 + rand(-2, 2), fwd.y * 14 + rand(-2, 2), fwd.z * 14 + rand(-2, 2),
      [0xffd23c, 0xff7a12, 0xff2a12][k], 0.55, 0.2, -3);
    for (const h of coneDogs(W.range, 0.88)) damageDog(h.d, dmg);
  } else {
    SFX[W.sfx]();
    v1.set(0, 0.11, -0.9); vm.localToWorld(v1);
    spark(v1.x, v1.y, v1.z, 0, 0, 0, W.col, 0.06, 0.16, 0);
    const ox = camera.position.x, oy = camera.position.y, oz = camera.position.z;
    for (let k = 0; k < W.pellets; k++) {
      let dx = fwd.x + rand(-W.spread, W.spread), dy = fwd.y + rand(-W.spread, W.spread), dz = fwd.z + rand(-W.spread, W.spread);
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const hit = rayDogs(ox, oy, oz, dx, dy, dz, W.range, isTouch ? 1.8 : 1.15), t = hit ? hit.t : Math.min(W.range, 55);
      v2.set(ox + dx * t, oy + dy * t, oz + dz * t);
      if (k < 3) tracer(v1, v2, W.col);
      if (hit) { puff(v2.x, v2.y, v2.z, W.col, 3, 2, 0.25, 0.08); damageDog(hit.d, dmg); }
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
    spawnDog(null, { kind: 'mini', tier, name: BOSS_NAMES[Math.min(tier, BOSS_NAMES.length) - 1],
      def: { color: 0x7a2616, hp: 110 * Math.sqrt(tier), speed: 3.6, dmg: 16 + 4 * tier, val: 2, scale: 3 + 0.4 * tier } });
  } else if (t === 'FINAL') {
    spawnDog(null, { kind: 'final', tier: 9, name: 'THE BIG BUN', def: { color: 0xc03a22, hp: 350, speed: 2.3, dmg: 22, val: 4, scale: 5.5 } });
  } else spawnDog(t);
}
function startWave() {
  if (G.state !== 'play' || !G.inBreak) return;
  if (G.treeOpen) closeTree();
  if (G.paused) resume();
  G.inBreak = false; G.isFinal = G.finalPending; buildWave(); G.countdown = 2.5;
  showMsg(G.isFinal ? 'FINAL BOSS: THE BIG BUN' : G.bossWave ? 'BOSS WAVE ' + G.wave : 'WAVE ' + G.wave, 2.4);
  setSong(G.bossWave ? 'boss' : 'happy'); refreshBreak();
}
function restartWave() {
  clearDogs(); P.hp = maxHp(); P.x = 0; P.z = 6; P.y = 0; P.vy = 0; buildWave(); G.countdown = 2.5;
  showMsg('TRY AGAIN: WAVE ' + G.wave, 2.2);
}
function endWave() {
  G.inBreak = true; P.hp = maxHp(); setSong('happy');
  if (G.isFinal) { G.isFinal = false; G.finalPending = false; G.won = true; G.wave++; save(); setTimeout(victory, 1800); showMsg('THE BIG BUN IS TOAST', 2); SFX.win(); return; }
  G.wave++; save(); showMsg('WAVE CLEARED', 2); SFX.buy(); refreshBreak();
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
  $('nextLbl').textContent = G.finalPending ? 'Fight the final boss' : 'Start wave ' + G.wave;
}
function updateHud(dt) {
  if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0) $('msg').style.opacity = 0; }
  setText($('money'), '$' + fmt(G.money));
  const mh = maxHp(); $('hpFill').style.width = (100 * P.hp / mh) + '%'; setText($('hpTxt'), Math.ceil(P.hp) + ' / ' + mh);
  show($('fuelBar'), U.moves >= 2); $('fuelFill').style.width = (20 * P.fuel) + '%';
  setText($('waveTxt'), 'WAVE ' + G.wave);
  setText($('leftTxt'), G.inBreak ? 'Break time' : (dogs.length + G.spawnQ.length) + ' left');
  const W = WEAPONS[U.weapon];
  setText($('ammoTxt'), W.mag ? W.name + ' · ' + (P.reload > 0 ? 'RELOADING' : P.ammo + '/' + W.mag) : W.name);
  setText($('cansTxt'), P.carry.length + ' / ' + VAC_CAP[U.vac] + (cans.length ? '  (' + cans.length + ' on floor)' : ''));
  const boss = dogs.find(d => d.boss);
  show($('bossWrap'), !!boss);
  if (boss) { setText($('bossName'), boss.name); $('bossFill').style.width = (100 * boss.hp / boss.maxHp) + '%'; }
  P.fullT -= dt;
  const fireN = isTouch ? 'the FIRE button' : 'CLICK', grabN = isTouch ? 'the GRAB button' : 'E';
  let h = '';
  if (P.carry.length) h = (P.fullT > 0 ? 'Hands full! ' : '') + 'Aim at the SELL portal and hold ' + fireN + ' to throw your cans';
  else if (G.inBreak && cans.length) h = 'Hold ' + grabN + ' to grab the cans, then throw them in the SELL portal';
  else if (G.inBreak) h = isTouch ? 'Upgrade, then start the next wave' : 'Press U to upgrade, ENTER to start the next wave';
  else if (G.wave === 1 && !G.won) h = 'Chase the hot dogs and hold ' + fireN + ' to punch them';
  setText($('hint'), h);
}
function renderTree() {
  const el = $('branches'); el.innerHTML = '';
  for (const b of BRANCHES) {
    const col = document.createElement('div'); col.className = 'branch';
    const hd = document.createElement('div'); hd.className = 'bhead'; hd.innerHTML = icon(b.icon) + b.title; col.appendChild(hd);
    b.nodes.forEach((n, i) => {
      const lvl = U[b.key], st = i < lvl ? 'bought' : i === lvl ? (G.money >= n.cost ? 'avail' : 'poor') : 'locked';
      const d = document.createElement('button'); d.className = 'node ' + st + (n.cls ? ' ' + n.cls : '');
      d.innerHTML = '<b></b><small></small><span></span>';
      d.children[0].textContent = n.name; d.children[1].textContent = n.desc; d.children[2].textContent = i < lvl ? 'OWNED' : '$' + fmt(n.cost);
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
  if (b.key === 'free') { G.finalPending = true; closeTree(); showMsg('FREEDOM PAID FOR... BUT THE EXIT IS GUARDED', 4); SFX.roar(); }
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
  Object.assign(P, { x: 0, y: 0, z: 6, vy: 0, yaw: 0, pitch: 0, hp: maxHp(), fuel: 5, ground: true });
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
function bindTouch(el, onDown, onUp) { // drag anywhere (or on a button) to look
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
  const home = () => { jb.style.left = '96px'; jb.style.top = 'calc(100% - 92px)'; }; home();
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
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; joy.x = joy.y = 0; jk.style.transform = ''; home(); } };
  jz.addEventListener('touchend', end); jz.addEventListener('touchcancel', end);
})();
$('btnPlay').onclick = () => begin(false);
$('btnNew').onclick = () => begin(true);
$('btnTree').onclick = openTree;
$('btnNext').onclick = startWave;
$('btnTreeClose').onclick = closeTree;
$('btnMute').onclick = toggleMute;
$('btnPause').onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); else pause(); };
$('btnFull').onclick = () => {
  if (document.fullscreenElement) { document.exitFullscreen(); return; }
  const p = document.documentElement.requestFullscreen();
  if (p && p.then) p.then(() => { try { const l = screen.orientation.lock('landscape'); l && l.catch && l.catch(() => {}); } catch (e) {} }).catch(() => {});
};
$('pause').onclick = resume;
$('ammoTxt').onclick = startReload;
$('btnKeep').onclick = () => { G.state = 'play'; show($('win'), false); refreshBreak(); lock(); };
$('btnAgain').onclick = () => begin(true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (G.state === 'play') pause(); A.ctx && A.ctx.suspend(); } else { A.ctx && A.ctx.resume(); Q.wait = 2; Q.acc = Q.n = 0; }
});
{ const s = readSave(); if (s && (s.wave > 1 || s.money > 0)) { $('btnPlay').textContent = 'Continue (wave ' + s.wave + ')'; show($('btnNew'), true); } }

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
function animateWorld(now) {
  const t = now / 1000; TIME.value = t;
  for (const r of anim.rings) {
    const z = (((r.off + t * r.spd) % r.len) + r.len) % r.len;
    r.m.position.z = -HZ + z; r.m.rotation.z = t * r.rot;
    const edge = Math.min(z, r.len - z); r.m.scale.setScalar(0.6 + 0.4 * clamp(edge, 0, 1));
  }
  anim.sellText.rotation.y = t * 0.6; anim.sellText.position.y = 3.3 + Math.sin(t * 1.5) * 0.15;
  for (const s of anim.screens) { if (s.spin) s.m.rotation.y = t * s.spin; else s.m.position.y = s.bob + Math.sin(t * 0.8 + s.ph) * 0.12; }
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = clamp(raw, 0, 0.05); last = now;
  if (G.state === 'title') {
    const t = now / 5000; camera.position.set(Math.sin(t) * 15, 7.5, 2 + Math.cos(t) * 20); camera.lookAt(0, 3.5, 0); vm.visible = false; carryVM.visible = false;
  } else if (G.state === 'play' && !G.paused && !G.treeOpen) { update(dt); watchFps(raw); }
  if (G.state !== 'title') updateHud(dt);
  updateParts(dt); animateWorld(now);
  for (const m of tracers) if (m.life > 0) { m.life -= dt; if (m.life <= 0) m.visible = false; }
  renderFrame();
}
requestAnimationFrame(frame);

if (params.has('autostart')) { // test hook: index.html?autostart&wave=5&money=999&weapon=3
  G.noSave = true; begin(true); G.wave = +params.get('wave') || 1; G.money = +params.get('money') || 0; refreshBreak(); startWave();
  if (params.has('tree')) { G.inBreak = true; clearDogs(); G.spawnQ = []; openTree(); }
  if (params.has('yaw')) P.yaw = +params.get('yaw');
  if (params.has('pitch')) P.pitch = +params.get('pitch');
  if (params.has('px')) { P.x = +params.get('px'); P.z = +params.get('pz') || 0; P.y = groundAt(P.x, P.z, 99); }
  if (params.has('fire')) keys.KeyF = true;
  if (params.has('grab')) keys.KeyE = true;
  if (params.has('fwd')) keys.KeyW = true;
  for (let i = 0, n = (+params.get('sim') || 0) * 60; i < n; i++) update(1 / 60);
  keys.KeyW = false;
  if (DEBUG) $('err').textContent += 'P ' + [P.x, P.y, P.z].map(v => v.toFixed(2)).join(' ') + ' ground ' + P.ground + ' dogsUp ' + dogs.filter(d => d.y > 3).length + '\n';
  window.__game = { G, P, U, dogs, cans, input };
}
})();
