/* GUNS AND HOT DOGS 1 — designed by Parker */
(() => {
'use strict';
const T = THREE;
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const MAP_KEY = 'gahdMap', lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const FRY = (params.get('map') || lsGet(MAP_KEY)) === 'fry';   // the second map: Casey's Fry Factory. Same building, white and orange, potatoes instead of hot dogs
if (FRY) document.body.classList.add('fry');
const FRY_WORDS = [[/HOT DOGS/g, 'POTATOES'], [/Hot dogs/g, 'Potatoes'], [/hot dogs/g, 'potatoes'], [/HOT DOG/g, 'POTATO'], [/Hot dog/g, 'Potato'], [/hot dog/g, 'potato'], [/HOT-DOGGED/g, 'MASHED'], [/to punch them/g, 'to smash them'], [/to punch it/g, 'to smash it'], [/WEINERS/g, 'POTATOES'], [/SHREDDER/g, 'FRYER'], [/shredder/g, 'fryer'], [/Shred /g, 'Fry '], [/canner/g, 'fry maker'], [/CANS/g, 'FRIES'], [/Cans/g, 'Fries'], [/cans/g, 'fries'], [/canned/g, 'fried'], [/FACILITY/g, 'FRY FACTORY']];
const LX = FRY ? s => { s = String(s); for (const [a, b] of FRY_WORDS) s = s.replace(a, b); return s; } : s => s;
const DEBUG = params.has('debug');
window.addEventListener('error', e => { if (DEBUG) $('err').textContent += e.message + ' @' + e.lineno + '\n'; });

const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : Math.floor(n).toLocaleString();
const L = s => s;   // replaced below on the fry map: potatoes, fries and a fryer instead of hot dogs, cans and a shredder
const setText = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = LX(s); } };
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
window.addEventListener('touchstart', () => { if (!isTouch) enableTouch(); G.skip = true; }, { passive: true });
window.addEventListener('mousedown', () => { G.skip = true; });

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
  rifle() { noise(0.3, 0.6, 2200); tone('sawtooth', 700, 60, 0.25, 0.2); },
  thump() { tone('sine', 220, 60, 0.18, 0.5); noise(0.1, 0.25, 700); },
  laser() { tone('sawtooth', 900, 700, 0.09, 0.05); },
  dash() { noise(0.18, 0.2, 2600); tone('sine', 500, 900, 0.12, 0.06); },
  click() { tone('square', 520, 780, 0.05, 0.06); },
  step() { noise(0.07, 0.18, 300); },
  crunch() { noise(0.07, 0.28, 1500); tone('square', 170 + rand(130), 70, 0.07, 0.12); },
  slash() { if (!A.ctx) return; noiseAt(A.ctx.currentTime, 0.17, 0.2, 4200, null, 'highpass'); tone('sine', 2200, 600, 0.16, 0.05); },
  cut() { noise(0.13, 0.45, 800); tone('sawtooth', 150, 55, 0.13, 0.25); tone('triangle', 2700, 2300, 0.3, 0.035); },
  slide() { if (!A.ctx) return; const t = A.ctx.currentTime, s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(); s.buffer = A.noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(900, t + 1.3); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 1.4); s.connect(f); f.connect(g); g.connect(A.master); s.start(t); s.stop(t + 1.5); },
  rustle() { noise(0.12, 0.16, 5200); noise(0.2, 0.1, 3000, 0.1); noise(0.1, 0.12, 6000, 0.28); },
  quake() { noise(1.5, 0.4, 140); tone('sawtooth', 46, 36, 1.4, 0.22); },
  alarm() { for (let i = 0; i < 4; i++) { tone('square', 880, 880, 0.18, 0.08, i * 0.4); tone('square', 660, 660, 0.18, 0.08, i * 0.4 + 0.2); } },
  pop() { tone('sine', 260, 900, 0.07, 0.3); noise(0.06, 0.3, 1800); },
  splat() { noise(0.09, 0.14, 500); },
  rumble() { noise(3.2, 0.5, 120); tone('sawtooth', 50, 38, 3.0, 0.3); },
  roar() { tone('sawtooth', 110, 40, 1.0, 0.4); noise(0.9, 0.3, 400); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, 0.22, 0.12, i * 0.14)); },
  die() { [400, 300, 200, 100].forEach((f, i) => tone('sawtooth', f, f * 0.8, 0.2, 0.2, i * 0.15)); },
};
/* --- chiptune songs: one entry per 8th note, MIDI numbers, 0 = rest --- */
const SONGS = {
  happy: { // serious but still moving: A minor, no bounce
    bpm: 122, wave: 'triangle',
    lead: [69,0,72,0,76,0,74,72, 69,0,72,0,71,0,67,0, 65,0,69,0,72,0,71,69, 64,0,68,0,71,0,0,0,
           69,0,72,0,76,0,79,76, 74,0,77,0,76,0,72,0, 65,0,67,0,69,0,71,72, 69,0,0,0,64,0,0,0],
    bass: [33,0,45,33,0,33,45,0, 31,0,43,31,0,31,43,0, 29,0,41,29,0,29,41,0, 28,0,40,28,0,28,40,0,
           33,0,45,33,0,33,45,0, 26,0,38,26,0,26,38,0, 29,0,41,29,0,29,41,0, 33,0,45,33,0,28,40,0],
  },
  boss: { // fast, low and menacing
    bpm: 196, wave: 'sawtooth',
    lead: [76,0,79,76,82,0,79,76, 77,0,76,0,75,76,0,0, 79,0,82,79,85,0,82,79, 82,81,80,79,78,77,76,75,
           88,0,87,88,0,82,0,79, 77,76,0,77,76,0,71,0, 72,74,75,77,79,80,82,84, 87,0,87,0,83,83,83,83],
    bass: [28,28,40,28,28,40,28,40, 28,28,40,28,29,29,41,29, 31,31,43,31,31,43,31,43, 34,34,46,34,33,33,45,32,
           28,28,40,28,28,40,28,40, 28,28,40,28,29,29,41,29, 24,24,36,24,26,26,38,26, 27,27,39,27,35,35,35,35],
  },
};
{ const P1 = [76,0,75,76,0,75,76,79], Q1 = [76,0,75,76,0,72,71,0], up = (a, n) => a.map(v => v ? v + n : 0), bar = r => [r, r, r, r + 12, r, r, r + 12, r];
  SONGS.panic = { bpm: 152, wave: 'square',
    lead: [].concat(P1, Q1, up(P1, 3), up(Q1, 3), P1, Q1, up(P1, 5), [83,82,81,80,79,78,77,76]),
    bass: [].concat(bar(28), bar(28), bar(31), bar(31), bar(28), bar(28), bar(33), bar(27)) }; }
const collapsing = () => !FRY && G.wave > 25 && !G.won;
const calmSong = () => FRY ? 'fry' : collapsing() ? 'panic' : 'happy';
let acNodes = null; // the air conditioner in the boss's office
function acOn() {
  if (!A.ctx || acNodes) return;
  const n = A.ctx.createBufferSource(); n.buffer = A.noiseBuf; n.loop = true; const f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 330; f.Q.value = 0.5; const g = A.ctx.createGain(); g.gain.value = 0.17;
  n.connect(f); f.connect(g); g.connect(A.master); n.start();
  const o = A.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 58; const og = A.ctx.createGain(); og.gain.value = 0.03; o.connect(og); og.connect(A.master); o.start();
  const l = A.ctx.createOscillator(); l.frequency.value = 0.31; const lg = A.ctx.createGain(); lg.gain.value = 0.05; l.connect(lg); lg.connect(g.gain); l.start();
  const r = A.ctx.createOscillator(); r.type = 'square'; r.frequency.value = 11; const rg = A.ctx.createGain(); rg.gain.value = 0.006; r.connect(rg); rg.connect(A.master); r.start();   // a loose vent rattling
  acNodes = [n, o, l, r];
}
function acOff() { if (acNodes) { for (const n of acNodes) try { n.stop(); } catch (e) {} acNodes = null; } }
function setSong(name) {
  if (M.name === name) return;
  M.name = name; M.step = 0; M.next = A.ctx ? A.ctx.currentTime + 0.08 : 0;
}
function voiceAt(t, type, m, dur, vol, c0, c1, det = 0, atk = 0.015) { // one filtered note; the building block for brass and strings
  if (!A.ctx) return; const o = A.ctx.createOscillator(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
  o.type = type; o.frequency.value = mtof(m); o.detune.value = det; f.type = 'lowpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(c0, t); f.frequency.exponentialRampToValueAtTime(c1, t + Math.min(dur, 0.09)); f.frequency.exponentialRampToValueAtTime(Math.max(200, c1 * 0.45), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(f); f.connect(g); g.connect(A.music); o.start(t); o.stop(t + dur + 0.03);
}
const brassAt = (t, m, dur, vol) => { voiceAt(t, 'sawtooth', m, dur, vol, 500, 3200, -7, 0.03); voiceAt(t, 'sawtooth', m, dur, vol, 500, 2800, 8, 0.03); voiceAt(t, 'square', m - 12, dur, vol * 0.5, 300, 1200, 0, 0.03); };
const stringAt = (t, m, dur, vol) => { voiceAt(t, 'sawtooth', m, dur, vol, 2600, 1500, -5, 0.006); voiceAt(t, 'sawtooth', m + 12, dur, vol * 0.45, 3000, 1800, 6, 0.006); };
const timpAt = (t, m, vol) => { toneAt(t, 'sine', mtof(m) * 1.25, mtof(m), 0.5, vol, A.music); toneAt(t, 'triangle', mtof(m + 7), mtof(m + 7), 0.25, vol * 0.3, A.music); noiseAt(t, 0.12, vol * 0.5, 300, A.music); };
const tomAt = (t, f, vol) => { toneAt(t, 'sine', f, f * 0.55, 0.2, vol, A.music); noiseAt(t, 0.05, vol * 0.35, 900, A.music); };
const snareAt = (t, vol) => { noiseAt(t, 0.11, vol, 2200, A.music, 'bandpass'); noiseAt(t, 0.07, vol * 0.7, 6000, A.music, 'highpass'); toneAt(t, 'triangle', 200, 140, 0.06, vol * 0.6, A.music); };
const kickAt = (t, vol) => toneAt(t, 'sine', 140, 38, 0.16, vol, A.music);
const cymAt = (t, vol, dur) => noiseAt(t, dur, vol, 7000, A.music, 'highpass');
// each song: 8 bars of 16th notes. prog moves the key per bar, ost is the string run, brass is [bar, step, note, length]
const ORCH = {
  boss: { bpm: 174, root: 50, prog: [0, 0, -2, -2, -4, -4, -5, -5], ost: [12, 0, 3, 0, 7, 0, 3, 0, 12, 0, 3, 0, 8, 7, 3, 0],
    brass: [[0,0,62,6],[0,8,65,4],[0,12,69,4],[1,0,69,6],[1,8,67,2],[1,10,65,2],[1,12,64,4],[2,0,64,6],[2,8,67,4],[2,12,72,4],[3,0,70,8],[3,8,69,8],
            [4,0,74,4],[4,6,74,2],[4,8,77,8],[5,0,76,4],[5,4,74,4],[5,8,70,8],[6,0,69,2],[6,3,69,2],[6,6,69,2],[6,8,73,8],[7,0,76,3],[7,3,76,3],[7,6,76,2],[7,8,81,8]],
    kick: 'x...x...x...x...', snare: '....x.......x...', fills: [3, 7] },
  final: { bpm: 190, root: 52, prog: [0, 0, 1, 1, 0, 0, -2, -1], ost: [12, 7, 3, 7, 12, 7, 3, 7, 13, 7, 3, 7, 12, 7, 15, 14],
    brass: [[0,0,64,3],[0,3,64,3],[0,6,64,2],[0,8,71,8],[1,0,72,4],[1,4,71,4],[1,8,67,8],[2,0,65,3],[2,3,65,3],[2,6,65,2],[2,8,72,8],[3,0,77,6],[3,8,76,4],[3,12,72,4],
            [4,0,76,4],[4,4,79,4],[4,8,83,8],[5,0,84,6],[5,8,83,2],[5,10,79,2],[5,12,76,4],[6,0,74,4],[6,4,77,4],[6,8,81,8],[7,0,75,2],[7,2,78,2],[7,4,81,2],[7,6,84,2],[7,8,87,8]],
    kick: 'x.x.x.x.x.x.x.x.', snare: '....x..x....x.xx', fills: [1, 3, 5, 7], bell: true, trem: true },
  panic: { bpm: 152, root: 49, prog: [0, 0, 0, 0, 1, 1, 0, -1], ost: [0, 0, 12, 0, 0, 12, 0, 0, 0, 0, 12, 0, 6, 0, 12, 0],
    brass: [[1,8,61,8],[3,0,67,12],[4,0,62,4],[4,8,62,4],[5,0,68,14],[7,0,60,4],[7,4,63,4],[7,8,66,8]],
    kick: 'x..x....x..x....', snare: '........x.......', fills: [7], roll: true, low: true },
};
// ---------- the fry factory's own score ----------
const choirAt = (t, m, dur, vol) => { for (const [det, ty] of [[-9, 'sawtooth'], [8, 'sawtooth'], [0, 'triangle']]) voiceAt(t, ty, m, dur, vol, 650, 950, det, 0.22); };   // a wordless choir: slow, dark vowels
const anvilAt = (t, vol) => { toneAt(t, 'square', 811, 790, 0.09, vol * 0.5, A.music); toneAt(t, 'square', 1373, 1340, 0.06, vol * 0.35, A.music); noiseAt(t, 0.05, vol, 3200, A.music, 'bandpass'); };
function playEpic(o, i, t, sd) { // boss music: sixteen bars of racing strings, low brass, choir and a wall of drums
  const bar = (i >> 4) % 16, st = i & 15, root = o.root + o.prog[bar], ev = o.ev[i], B = bar >= 8, tr = o.tr || 0, fig = o.figs[o.plan[bar]];
  stringAt(t, root + 12 + fig[st], sd * 0.85, 0.03);                                                                                   // first violins, never letting up
  if (B || bar % 2 || o.mad) stringAt(t, root + (st % 4 === 0 ? 27 : 31), sd * 0.45, 0.011);                                          // seconds shivering high above
  if (B && st % 2 === 0) stringAt(t, root + fig[(st + 8) & 15], sd * 1.6, 0.02);                                                      // violas answering underneath
  if (o.gal[st] === 'x') voiceAt(t, 'sawtooth', root - 24 + (st === 14 ? 7 : 0), sd * 1.2, 0.11, 480, 260);                           // cellos and basses at a gallop
  if (st === 0 || st === 6 || st === 12) brassAt(t, root - 12, sd * 2.6, 0.036);                                                       // low brass hammering 3 + 3 + 2
  if (bar % 4 === 3 && st === 12) brassAt(t, root - 6, sd * 3.5, 0.04);                                                                // a snarling tritone to turn the phrase
  if (ev) { brassAt(t, ev[0] + tr, ev[1] * sd * 0.95, 0.05); if (B) stringAt(t, ev[0] + tr + 12, ev[1] * sd * 0.95, 0.022); }         // the theme: horns and trumpets, doubled by violins second time round
  if (o.choir && st === 0) { for (const n of [0, 3, 7]) choirAt(t, root + 12 + n, sd * 16, 0.015); if (B) choirAt(t, root + 24, sd * 16, 0.013); }
  const K = o.kicks[bar % 2], S = o.snares[bar % 2];
  if (K[st] === 'x') { kickAt(t, 0.5); if (st % 4 === 0) tomAt(t, 82, 0.34); }                                                         // kick with a taiko under the strong beats
  if (S[st] === 'x') snareAt(t, 0.22); else if (S[st] === 'r') snareAt(t, 0.05 + st * 0.011);                                          // backbeat, and rolls that swell into the next bar
  cymAt(t, st % 2 ? 0.02 : 0.034, 0.03);
  if (bar % 4 === 3 && st >= 8) tomAt(t, [260, 230, 200, 170, 150, 130, 110, 90][st - 8], 0.36);                                       // tom runs crashing down
  if (bar % 4 === 1 && st >= 12) tomAt(t, [120, 150, 190, 240][st - 12], 0.3);
  if (st === 0) timpAt(t, root - 24, 0.4); if (st === 10) timpAt(t, root - 17, 0.26);
  if (st === 0 && bar % 4 === 0) cymAt(t, 0.13, 1.4);
  if (B && (st === 4 || st === 12)) anvilAt(t, 0.09);
  if ((bar === 8 || bar === 12) && st === 0) { const f = mtof(root + 24); toneAt(t, 'sine', f, f, 1.6, 0.07, A.music); toneAt(t, 'sine', f * 2.76, f * 2.76, 0.8, 0.03, A.music); }   // a bell tolls
}
ORCH.fboss = { bpm: 176, root: 50, len: 256, play: playEpic, choir: true,
  prog: [0, 0, -4, -4, -2, -2, 1, -1, 0, 0, 3, 3, 5, 5, 1, -1], plan: [0, 0, 3, 1, 0, 0, 3, 2, 3, 3, 0, 1, 3, 3, 1, 2],
  figs: [[0, 12, 7, 12, 3, 12, 7, 12, 0, 12, 8, 12, 3, 12, 7, 10], [0, 2, 3, 5, 7, 8, 7, 5, 3, 5, 7, 8, 10, 12, 14, 15], [15, 14, 12, 10, 8, 7, 5, 3, 2, 3, 5, 7, 8, 7, 5, 2], [0, 7, 12, 7, 1, 7, 13, 7, 0, 7, 12, 7, -1, 7, 11, 7]],
  gal: 'x.xxx.xxx.xxx.xx', kicks: ['x..x..x.x..x..x.', 'x.xx..x.x.x.x.xx'], snares: ['....x.......x...', '....x..x....rrrr'],
  brass: [[0,0,62,6],[0,6,65,2],[0,8,69,8],[1,0,68,4],[1,4,69,4],[1,8,65,8],[2,0,65,6],[2,6,70,2],[2,8,73,8],[3,0,72,4],[3,4,70,4],[3,8,65,8],
          [4,0,67,6],[4,6,72,2],[4,8,75,8],[5,0,74,4],[5,4,72,4],[5,8,67,8],[6,0,70,4],[6,4,75,4],[6,8,78,8],[7,0,76,3],[7,3,76,3],[7,6,76,2],[7,8,80,8],
          [8,0,74,4],[8,4,77,4],[8,8,81,8],[9,0,80,2],[9,2,81,2],[9,4,77,4],[9,8,74,8],[10,0,77,4],[10,4,80,4],[10,8,84,8],[11,0,82,4],[11,4,80,4],[11,8,77,8],
          [12,0,79,4],[12,4,82,4],[12,8,86,8],[13,0,84,4],[13,4,82,4],[13,8,79,4],[13,12,82,4],[14,0,82,4],[14,4,78,4],[14,8,75,8],[15,0,76,2],[15,2,80,2],[15,4,85,4],[15,8,88,8]] };
ORCH.fmini = Object.assign({}, ORCH.fboss, { bpm: 160, root: 47, tr: -3, choir: false });
ORCH.fking = Object.assign({}, ORCH.fboss, { bpm: 190, root: 52, tr: 2, mad: true });
function playFact(o, i, t, sd) { // the factory floor between waves: a slow machine pulse, clanks, steam and a tired little tune in a minor key
  const bar = (i >> 4) % 8, st = i & 15, root = o.prog[bar], ev = o.ev[i], maj = o.maj[bar];
  if ('x..x..x.x..x..x.'[st] === 'x') voiceAt(t, 'sawtooth', root - 12 + (st === 14 ? 7 : 0), sd * 1.9, 0.1, 320, 170);           // a motor turning over
  if (st === 0) for (const n of [0, maj ? 4 : 3, 7]) voiceAt(t, 'triangle', root + 12 + n, sd * 15.5, 0.02, 900, 700, n ? 5 : -5, 0.3);   // a held chord, like a hum in the walls
  if (ev) { voiceAt(t, 'square', ev[0], ev[1] * sd * 0.95, 0.03, 1500, 800, 0, 0.02); voiceAt(t, 'triangle', ev[0] - 12, ev[1] * sd * 0.95, 0.03, 900, 600, 0, 0.02); }
  if (st === 0 || st === 8 || (bar % 2 && st === 10)) toneAt(t, 'sine', 110, 40, 0.15, 0.3, A.music);                                // a press thumping
  if (st === 4 || st === 12) anvilAt(t, st === 12 && bar % 2 ? 0.1 : 0.06);                                                            // metal on metal
  if (st % 2) noiseAt(t, 0.015, 0.022, 7000, A.music, 'highpass');                                                                    // the belt ticking round
  if ((bar === 3 || bar === 7) && st === 8) noiseAt(t, 1.0, 0.045, 5200, A.music, 'highpass');                                        // a valve letting off steam
  if (bar === 7 && st >= 12) tomAt(t, [150, 130, 110, 90][st - 12], 0.14);
}
ORCH.fry = { bpm: 92, play: playFact, prog: [45, 45, 43, 43, 41, 41, 40, 40], maj: [0, 0, 1, 1, 1, 1, 1, 1],
  brass: [[0,0,69,6],[0,8,72,4],[0,12,71,4],[1,0,64,12],[2,0,67,6],[2,8,71,4],[2,12,69,4],[3,0,62,12],[4,0,65,6],[4,8,69,4],[4,12,67,4],[5,0,60,8],[5,8,64,8],[6,0,64,4],[6,4,68,4],[6,8,71,8],[7,0,64,10],[7,12,68,4]] };
for (const k in ORCH) { const o = ORCH[k]; o.ev = {}; for (const [bar, st, m, len] of o.brass) o.ev[bar * 16 + st] = [m, len]; }
function playOrch(o, i, t, sd) {
  const bar = (i >> 4) % 8, st = i & 15, root = o.root + o.prog[bar], ev = o.ev[i];
  stringAt(t, root + o.ost[st] - (o.low ? 12 : 0), sd * 0.9, o.low ? 0.04 : 0.034);                                              // the racing string figure
  if (st % 2 === 0) voiceAt(t, 'sawtooth', root - 24 + (st % 8 === 6 ? 12 : 0), sd * 1.7, 0.1, 420, 260);                       // cellos and basses
  if (st === 0 || st === 10) brassAt(t, root - 12, sd * 3, 0.034);                                                                 // low brass stabs
  if (ev) brassAt(t, ev[0], ev[1] * sd * 0.95, o.low ? 0.04 : 0.046);                                                              // trumpets
  if (o.trem) stringAt(t, root + 24 + (bar % 2 ? 7 : 3), sd * 0.5, 0.011);                                                         // shrieking high strings
  if (o.kick[st] === 'x') kickAt(t, 0.42);
  if (o.snare[st] === 'x') snareAt(t, 0.2);
  if (st % 2) cymAt(t, 0.028, 0.03);
  if (o.fills.includes(bar) && st >= 8) tomAt(t, [230, 230, 190, 190, 155, 155, 120, 95][st - 8], 0.32);                          // tom fills
  if (st === 0 && bar % 2 === 0) timpAt(t, root - 24, 0.42); if (st === 14 && bar % 2) timpAt(t, root - 17, 0.3);                  // timpani
  if (st === 0 && bar === 0) cymAt(t, 0.12, 1.3);
  if (o.roll && bar === 7) snareAt(t, 0.04 + st * 0.011); if (o.roll && bar === 3 && st % 2 === 0) timpAt(t, root - 24, 0.08 + st * 0.02);   // rolls that swell
  if (o.bell && st === 0) { toneAt(t, 'sine', mtof(root + 24), mtof(root + 24), 1.3, 0.07, A.music); toneAt(t, 'sine', mtof(root + 24) * 2.76, mtof(root + 24) * 2.76, 0.7, 0.03, A.music); }
}
function schedule() {
  if (!A.ctx || !M.name || A.ctx.state !== 'running') return;
  const o = ORCH[M.name], s = o || SONGS[M.name], sd = (o ? 15 : 30) / s.bpm, now = A.ctx.currentTime;
  if (M.next < now) M.next = now + 0.02;
  while (M.next < now + 0.25) {
    const i = M.step, t = M.next;
    if (o) { (o.play || playOrch)(o, i, t, sd); M.step = (i + 1) % (o.len || 128); M.next += sd; continue; }
    if (s.lead[i]) toneAt(t, s.wave, mtof(s.lead[i]), mtof(s.lead[i]), sd * 0.9, 0.06, A.music);
    if (s.bass[i]) toneAt(t, 'triangle', mtof(s.bass[i]), mtof(s.bass[i]), sd * 1.4, 0.2, A.music);
    const b = i % 8;
    if (b === 0 || b === 4) toneAt(t, 'sine', 150, 45, 0.12, 0.35, A.music);
    if (b === 2 || b === 6) noiseAt(t, 0.09, 0.12, 5000, A.music, 'highpass');
    if (b % 2 === 1) noiseAt(t, 0.03, 0.06, 8000, A.music, 'highpass');
    M.step = (i + 1) % s.lead.length; M.next += sd;
  }
}
function toggleMute() {
  A.muted = !A.muted; if (A.master) A.master.gain.value = A.muted ? 0 : 0.5;
  $('muteUse').setAttribute('href', A.muted ? '#i-mute' : '#i-sound');
}

/* ======================= GAME DATA ======================= */
const WEAPONS = [
  { id: 'fists', name: 'Fists', kind: 'melee', dmg: 1, rate: 2.5, range: 2.6, arc: 0.5, multi: 1 },
  { id: 'fork', name: 'Fork', kind: 'melee', stab: true, dmg: 2.5, rate: 2.8, range: 3.2, arc: 0.6, multi: 1 },
  { id: 'pan', name: 'Frying Pan', kind: 'melee', dmg: 4, rate: 2.2, range: 3.4, arc: 0.2, multi: 99 },
  { id: 'pistol', sauce: 0xb00a12, name: 'Ketchup Pistol', kind: 'gun', dmg: 7, rate: 4, range: 60, mag: 12, reload: 1.4, spread: 0.01, pellets: 1, sfx: 'pistol', col: 0xff3322 },
  { id: 'smg', sauce: 0xc8300a, name: 'Sriracha SMG', kind: 'gun', dmg: 4.5, rate: 11, range: 45, mag: 36, reload: 1.6, spread: 0.035, pellets: 1, sfx: 'mg', col: 0xff5a22 },
  { id: 'shotgun', sauce: 0xd9a400, name: 'Mustard Shotgun', kind: 'gun', dmg: 6, rate: 1.5, range: 30, mag: 6, reload: 2.0, spread: 0.07, pellets: 8, sfx: 'shotgun', col: 0xffd23c },
  { id: 'rifle', sauce: 0x3f8a2a, name: 'Relish Rifle', kind: 'gun', dmg: 45, rate: 1.3, range: 120, mag: 5, reload: 2.0, spread: 0, pellets: 1, pierce: 5, sfx: 'rifle', col: 0x6dff5a },
  { id: 'flame', name: 'Flamethrower', kind: 'flame', dmg: 4, rate: 12, range: 9, mag: 100, reload: 2.2 },
  { id: 'meatball', name: 'Meatball Launcher', kind: 'lob', dmg: 60, rate: 1.2, mag: 4, reload: 2.4, radius: 4.5 },
  { id: 'mg', name: 'Machine Gun', kind: 'gun', dmg: 11, rate: 12, range: 70, mag: 60, reload: 2.5, spread: 0.025, pellets: 1, sfx: 'mg', col: 0x9fe8ff },
  { id: 'laser', name: 'Hot Sauce Laser', kind: 'beam', dmg: 6, rate: 22, range: 70, mag: 120, reload: 2.6, spread: 0, pellets: 1, pierce: 99, sfx: 'laser', col: 0xff7a1a },
  { id: 'katana', name: 'Katana', kind: 'melee', dmg: 12, rate: 1, cd: 1, range: 3.7, arc: 0.25, multi: 2, slice: true, pow: 0.85 },   // optional: bought off the side of the ketchup pistol
];
if (FRY) WEAPONS.splice(0, 11, // the fry factory hands you a whole new kit
  { id: 'masher', name: 'Smash Hammer', kind: 'melee', dmg: 4, rate: 1.7, range: 3.3, arc: 0.3, multi: 99, pow: 0.5 },
  { id: 'peeler', name: 'Peeler', kind: 'melee', stab: true, dmg: 6, rate: 3, range: 3.3, arc: 0.6, multi: 1 },
  { id: 'spade', name: 'Spud Shovel', kind: 'melee', dmg: 9, rate: 2.2, range: 3.7, arc: 0.2, multi: 99 },
  { id: 'sixer', name: 'Six-Spudder', kind: 'gun', dmg: 30, rate: 2.4, range: 70, mag: 6, reload: 2.2, spread: 0.004, pellets: 1, chain: 1, chainK: 1, sfx: 'rifle', col: 0xe8c98a },                 // a revolver: every shot ricochets into a second potato
  { id: 'ak', sauce: 0xd9962e, name: 'Tater-47', kind: 'gun', dmg: 9, rate: 9.5, range: 55, mag: 30, reload: 1.9, spread: 0.012, bloom: true, pellets: 1, sfx: 'mg', col: 0xd9962e },                  // full auto: gets wilder the longer you hold it
  { id: 'freezer', sauce: 0xbfe6ff, name: 'Frozen Fry Blaster', kind: 'gun', dmg: 10, rate: 1.5, range: 30, mag: 5, reload: 2.1, spread: 0.06, pellets: 7, freeze: 2.5, sfx: 'shotgun', col: 0xbfe6ff },   // freezes what it hits
  { id: 'seeker', name: 'Sprout Seeker', kind: 'gun', dmg: 22, rate: 5.5, range: 60, mag: 16, reload: 1.8, spread: 0.01, pellets: 1, seek: 5, sfx: 'pistol', col: 0x8dff5a },                           // seeds that find their own target
  { id: 'coil', name: 'Curly Fry Coil', kind: 'gun', dmg: 60, rate: 2.2, range: 50, mag: 8, reload: 2.1, spread: 0, pellets: 1, chain: 4, chainK: 0.75, sfx: 'laser', col: 0xffc21a },                  // a bolt that jumps from potato to potato
  { id: 'mortar', name: 'Spud Mortar', kind: 'lob', dmg: 120, rate: 1.1, mag: 3, reload: 2.3, radius: 4.5, cluster: 4 },                                                                               // bursts into four more bombs
  { id: 'gatling', name: 'Mash-ine Gun', kind: 'gun', dmg: 20, rate: 17, range: 70, mag: 100, reload: 2.8, spread: 0.03, pellets: 1, spin: true, sfx: 'mg', col: 0xffd27a },                           // has to spin up
  { id: 'micro', name: 'Microwave Cannon', kind: 'wave', dmg: 150, rate: 1.6, range: 17, mag: 10, reload: 2.5 });                                                                                      // cooks everything in front of you; what it kills goes pop
const KATANA = WEAPONS.length - 1, KATANA_COST = 1500;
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
    { name: 'Sriracha SMG', cost: 1100, desc: 'Sprays spicy shots fast.' },
    { name: 'Mustard Shotgun', cost: 2400, desc: '8 pellets of mustard.' },
    { name: 'Relish Rifle', cost: 5000, desc: 'One shot goes through 5 hot dogs.' },
    { name: 'Flamethrower', cost: 9000, desc: 'Cook them all.' },
    { name: 'Meatball Launcher', cost: 16000, desc: 'Exploding meatballs.' },
    { name: 'Machine Gun', cost: 30000, desc: 'Two hands. Brrrrrt.' },
    { name: 'Hot Sauce Laser', cost: 60000, desc: 'A beam that burns through everything.' },
  ] },
  leveled('dmg', 'Damage', 'burst', 10, 8, 2.3, 'Damage', '+25% damage'),
  leveled('speed', 'Hit Speed', 'bolt', 6, 20, 2.8, 'Speed', '+15% hit & shoot speed'),
  leveled('money', 'Money', 'coin', 10, 10, 2.4, 'Profit', '+25% money per hot dog'),
  leveled('health', 'Health', 'heart', 8, 15, 2.2, 'Health', '+25 max health'),
  leveled('throw', 'Throwing', 'throw', 5, 12, 2.5, 'Throw', 'Throw cans farther & faster'),
  leveled('vac', 'Can Sucker', 'vortex', 6, 15, 2.6, 'Sucker', 'Grab from farther, carry more'),
  leveled('reload', 'Reload', 'reload', 4, 200, 3, 'Reload', '20% faster reload'),
  { key: 'moves', title: 'Abilities', icon: 'rocket', nodes: [
    { name: 'Double Jump', cost: 250, desc: 'Jump again in the air.' },
    { name: 'Dash', cost: 900, desc: 'SHIFT: a quick burst of speed.' },
    { name: 'Jetpack', cost: 4000, desc: 'Hold jump in the air. 5 seconds of fuel.' },
    { name: 'Sauce Bomb', cost: 9000, desc: 'Q: a ketchup and mustard blast around you.' },
  ] },
  { key: 'free', title: 'Freedom', icon: 'door', need: () => !FRY, nodes: [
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
if (FRY) BRANCHES[0].nodes = [ // the fry factory's own weapon tree
  { name: 'Peeler', cost: 150, desc: 'A quick stab that sticks in. Longer reach.' },
  { name: 'Spud Shovel', cost: 600, desc: 'Whacks every potato in front of you.' },
  { name: 'Six-Spudder', cost: 2000, desc: 'A revolver. Every shot bounces into a second potato.' },
  { name: 'Tater-47', cost: 5000, desc: 'Full auto. Wilder the longer you hold the trigger.' },
  { name: 'Frozen Fry Blaster', cost: 11000, desc: 'A blast of frozen fries. Freezes what it hits.' },
  { name: 'Sprout Seeker', cost: 22000, desc: 'Seeds that steer themselves into the nearest potato.' },
  { name: 'Curly Fry Coil', cost: 40000, desc: 'A bolt that jumps between 5 potatoes.' },
  { name: 'Spud Mortar', cost: 70000, desc: 'A foil bomb that bursts into four more.' },
  { name: 'Mash-ine Gun', cost: 130000, desc: 'Spins up, then never stops.' },
  { name: 'Microwave Cannon', cost: 250000, desc: 'Cooks a whole crowd at once. They pop.' },
];
const BOSS_NAMES = ['BIG FRANK', 'BIGGER FRANK', 'FRANK THE TANK', 'SIR FRANKS-A-LOT'];
const SAVE_KEY = 'gunsAndHotDogs1';

/* ======================= STATE ======================= */
const U = { weapon: 0, dmg: 0, speed: 0, money: 0, health: 0, throw: 0, vac: 0, reload: 0, moves: 0, free: 0, katana: 0, belt: 0, fbelt: 0, fsalt: 0, fcrisp: 0, fheat: 0, fbud: 0, fmash: 0, fgravy: 0, fbutter: 0, fskin: 0, fsour: 0, fgold: 0, fmagnet: 0, ffrenzy: 0, flife: 0, fcrit: 0 };
const owns = i => i >= 0 && (i <= U.weapon || (i === KATANA && !!U.katana)), ownedList = () => { const a = []; for (let i = 0; i <= U.weapon; i++) a.push(i); if (U.katana) a.push(KATANA); return a; };
const G = { state: 'title', paused: false, treeOpen: false, wave: 1, money: 0, inBreak: true, countdown: 0, spawnQ: [], spawnT: 0,
  isFinal: false, finalPending: false, won: false, level: 'main', ends: {}, keyPhase: 0, keyPos: null, cine: null, dialog: false, deadT: 0, kills: 0, sold: 0, time: 0, noSave: false, bossWave: false, cards: {}, combo: 0, comboT: 0, special: null, picking: null, cardT: 0 };
const P = { x: 0, y: 0, z: 6, vy: 0, yaw: 0, pitch: 0, hp: 100, ground: true, dj: false, fuel: 5, cd: 0, ammo: 0, reload: 0,
  carry: [], kick: 0, prevJump: false, bob: 0, fullT: 0, side: 1, reloadMax: 1, stam: 100, stamWait: 0, tired: false, rk: 0, gulp: 0, wsel: 0, ammoBy: {}, sucker: false, dashT: 0, dashCd: 0, bombCd: 0 };
const FU = k => FRY ? U[k] : 0, CARD = k => (FRY && G.cards[k]) || 0;   // fry factory upgrades and recipe cards only count at the fry factory
const maxHp = () => 100 + 25 * U.health + 40 * FU('fskin') + 15 * CARD('skin');
const dmgMult = () => Math.pow(1.25, U.dmg) * Math.pow(1.2, FU('fsalt')) * (1 + 0.1 * CARD('salt'));
const cutsNeeded = () => { const mx = BRANCHES.find(b => b.key === 'dmg').nodes.length; return 2 + Math.ceil((mx - Math.min(mx, U.dmg)) * 3 / mx); };   // katana hits to cut a hot dog in half: 5 with no damage upgrades, 2 with them all
const speedMult = () => Math.pow(1.15, U.speed) * Math.pow(1.08, FU('fbutter')) * (1 + 0.08 * CARD('hands'));
const moneyMult = () => Math.pow(1.25, U.money) * Math.pow(1.3, FU('fcrisp')) * (1 + 0.12 * CARD('dip')) * (FRY && G.special === 'happy' ? 1.5 : 1);
const WV = () => G.wave + (FRY ? 16 : 0);   // you arrive at the fry factory already kitted out, so its stages start tougher
const hpBase = () => 3 * Math.pow(1.14, WV() - 1);

function save() {
  if (G.noSave) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 2, U: FRY ? Object.assign({}, U, { weapon: G.dogWeapon || 0, katana: G.dogKatana || 0 }) : U, fweapon: FRY ? U.weapon : G.fweapon, wave: FRY ? G.dogWave || 1 : G.wave, fwave: FRY ? G.wave : G.fwave, money: G.money, won: G.won, fin: G.finalPending, kills: G.kills, sold: G.sold, ends: G.ends, cards: G.cards, special: G.special })); } catch (e) {}
}
function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
function applySave(s) {
  if (!s) return;
  for (const k in U) if (typeof s.U?.[k] === 'number') U[k] = s.U[k];
  if (s.v !== 2) { U.weapon = [0, 1, 2, 3, 5, 7, 9][U.weapon] ?? U.weapon; U.moves = [0, 1, 3][U.moves] ?? U.moves; } // older saves had fewer guns and abilities
  if (FRY) { G.dogWave = s.wave || 1; G.wave = s.fwave || 1; G.dogWeapon = U.weapon; G.dogKatana = U.katana; U.weapon = clamp(s.fweapon || 0, 0, 10); U.katana = 0; } else { G.fweapon = s.fweapon; G.wave = s.wave || 1; G.fwave = s.fwave; }   // each map keeps its own wave count; money and upgrades are shared
  G.money = s.money || 0; G.won = !!s.won; G.finalPending = !!s.fin; G.kills = s.kills || 0; G.sold = s.sold || 0; G.ends = s.ends || G.ends || {}; if (s.fin) U.free = 1; G.cards = s.cards || {}; G.special = s.special || null;
  for (const [k, n, base, grow] of [['fheat', 5, 800, 3], ['fmash', 5, 1200, 2.8], ['fgravy', 4, 1000, 3.2], ['fsour', 5, 1500, 2.8], ['fgold', 5, 2500, 3]]) { for (let i = 0; i < Math.min(U[k], n); i++) G.money += nice(base * Math.pow(grow, i)); U[k] = 0; }   // upgrades that no longer exist: money back
  if (U.fmagnet) { U.fbelt = Math.max(U.fbelt, U.fmagnet); U.fmagnet = 0; }
}

/* ======================= RENDERER ======================= */
const canvas = $('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene();
scene.background = new T.Color(0x03050a);
scene.fog = new T.FogExp2(0x04070e, 0.0075);
const camera = new T.PerspectiveCamera(75, 1, 0.05, 320);
camera.rotation.order = 'YXZ';
scene.add(camera);
const hemi = new T.HemisphereLight(FRY ? 0xfff0dc : 0xa8ccff, FRY ? 0x5a4a3a : 0x0a1830, FRY ? 0.6 : 1.2); scene.add(hemi);
const sun = new T.DirectionalLight(FRY ? 0xfff2e2 : 0xdcebff, FRY ? 1.5 : 2.0);
sun.position.set(14, 44, 12); sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -54, right: 54, top: 54, bottom: -54, near: 1, far: 120 });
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
    c = clamp(c, vec3(0.), vec3(14.)); if (!(c.r + c.g + c.b < 1e6)) c = vec3(0.);   // never let a bad pixel spread into the glow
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
const matFinal = fsMat({ tex: { value: null }, bloom: { value: null }, strength: { value: 0.16 }, exposure: { value: 1.05 }, tint: { value: new T.Vector3(1, 1, 1) }, time: { value: 0 } }, `
  uniform sampler2D tex, bloom; uniform float strength, exposure, time; uniform vec3 tint; varying vec2 vUv;
  void main(){
    vec2 d = vUv - .5; float r2 = dot(d, d); vec2 ca = d * r2 * .014;
    vec3 c = vec3(texture2D(tex, vUv + ca).r, texture2D(tex, vUv).g, texture2D(tex, vUv - ca).b) + texture2D(bloom, vUv).rgb * strength;
    c *= tint * exposure * (1. - r2 * .8);
    c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
    c = pow(max(c, vec3(0.)), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .22);
    float n = fract(sin(dot(vUv * 913.7 + time, vec2(12.9898, 78.233))) * 43758.5453); c += (n - .5) * .03;
    gl_FragColor = vec4(c, 1.);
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
const refl = { rt: null, cam: new T.PerspectiveCamera(), m: new T.Matrix4(), k: { value: 0 }, tex: { value: null }, hide: [], rot: new T.Matrix4(), a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3() };
function reflective(mat) { // adds a blurred mirror image of the room to a floor material
  mat.onBeforeCompile = sh => {
    sh.uniforms.tRefl = refl.tex; sh.uniforms.uReflM = { value: refl.m }; sh.uniforms.uReflK = refl.k;
    sh.vertexShader = 'uniform mat4 uReflM;\nvarying vec4 vRefl;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vRefl = uReflM * modelMatrix * vec4(transformed, 1.0);');
    sh.fragmentShader = 'uniform sampler2D tRefl;\nuniform float uReflK;\nvarying vec4 vRefl;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
  if (uReflK > 0.0 && vRefl.w > 0.001) {
    vec2 ruv = vRefl.xy / vRefl.w + (normal - normalize(vNormal)).xy * 0.05;
    vec3 rc = texture2D(tRefl, ruv).rgb * 0.4 + (texture2D(tRefl, ruv + vec2(0.004, 0.0)).rgb + texture2D(tRefl, ruv - vec2(0.004, 0.0)).rgb + texture2D(tRefl, ruv + vec2(0.0, 0.007)).rgb + texture2D(tRefl, ruv - vec2(0.0, 0.007)).rgb) * 0.15;
    rc = clamp(rc, vec3(0.0), vec3(1.0)); if (!(rc.r + rc.g + rc.b < 1e6)) rc = vec3(0.0);
    float fr = 0.3 + 0.7 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.5);
    outgoingLight += rc * uReflK * fr;
  }
  #include <opaque_fragment>`);
  };
  return mat;
}
function renderRefl() {
  const on = !!refl.rt && Q.level === 0 && !params.has('norefl') && camera.position.y > 0.2 && camera.position.y < 40 && !(G.cine && G.cine.kind === 'intro');
  refl.k.value = on ? 0.42 : 0; if (!on) return;
  const vc = refl.cam; camera.updateMatrixWorld(); camera.getWorldPosition(refl.a); refl.rot.extractRotation(camera.matrixWorld);
  refl.b.set(0, 0, -1).applyMatrix4(refl.rot).add(refl.a); refl.b.y = -refl.b.y;                    // the mirror image of the camera, below the floor
  vc.position.set(refl.a.x, -refl.a.y, refl.a.z); vc.up.set(0, 1, 0).applyMatrix4(refl.rot); vc.up.y = -vc.up.y; vc.lookAt(refl.b); vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
  refl.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  const was = refl.hide.map(o => o.visible); for (const o of refl.hide) o.visible = false;
  const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(refl.rt); renderer.render(scene, vc); renderer.shadowMap.autoUpdate = au;
  refl.hide.forEach((o, i) => { o.visible = was[i]; });
}
function renderFrame() {
  renderRefl();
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
  if (!refl.rt) { refl.rt = new T.WebGLRenderTarget(8, 8, { type: post.ok ? T.HalfFloatType : T.UnsignedByteType }); refl.tex.value = refl.rt.texture; }
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio([Math.min(dpr, 2), Math.min(dpr, 1.5), Math.min(dpr, 1.25), 1][Q.level]);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  sun.castShadow = Q.level === 0;
  post.enabled = post.ok && Q.level < 3;
  if (post.ok) {
    renderer.getDrawingBufferSize(_sz); let w = _sz.x, h = _sz.y; post.rt.setSize(w, h); refl.rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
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
const HX = 44, HZ = 26, WALL_H = FRY ? 40 : 22, BAL_H = FRY ? 12.5 : 7.5, OUT_X = 80;
const TUBE = FRY ? { x: 0, y: 6.2, z: -18.6, r: 2.4 } : { x: 0, y: 9, z: -16, r: 2.4 };   // where the enemies come in: the glass tube, or the back of the hover truck
const ZONE = { x0: -9, x1: 9, z0: 16, z1: HZ };          // the sell zone behind the shield
const HOLE = { x: 0, y: 2.55, z: HZ - 2.5, r: 3.0, tilt: 0.6 };   // a huge chute mouth, leaning back against the wall so it faces out and up
HOLE.ny = Math.sin(HOLE.tilt); HOLE.nz = -Math.cos(HOLE.tilt); HOLE.beltZ = HOLE.z + (1.17 - HOLE.y) * Math.tan(HOLE.tilt);   // which way it faces, and where the conveyor passes through it
const SHRED = { x: 0, z: 11.5, hot: 0, queue: [], kick: 0, blood: 0 }, PIT = { x: 0, z: 11.5, r: 2.3 }, INTAKE = { x: 0, y: 0.2, z: 11.5 }, SHRED_T_ = () => 2.3 * Math.pow(0.78, FU('fheat')), PASTE_T_ = () => 2.6 * Math.pow(0.85, FU('fheat'));   // the grinder pit, and how long the paste takes to reach the canner
const CYAN = FRY ? 0xffa53d : 0x3df2ff, BLUE = FRY ? 0xff6a00 : 0x1b7cff, COVER_H = 2.7;
// the fry factory is built from the same parts as the sausage plant, then every blue is turned orange and every dark navy panel white
const _hsl = { h: 0, s: 0, l: 0 }; let THEME = false;
function fryTint(c, lit) {
  const m = Math.max(c.r, c.g, c.b, 1); c.multiplyScalar(1 / m); c.getHSL(_hsl, T.SRGBColorSpace);
  if (_hsl.s > 0.12 && _hsl.h > 0.45 && _hsl.h < 0.76) {
    if (_hsl.l > 0.8) c.setHSL(0.09, 0.55, _hsl.l, T.SRGBColorSpace);                                                    // pale blue light: warm white
    else if (lit || _hsl.l > 0.36) c.setHSL(0.105 - (_hsl.h - 0.5) * 0.4, Math.max(_hsl.s, 0.9), _hsl.l, T.SRGBColorSpace);   // neon: cyan to amber, blue to orange
    else c.setHSL(0.09, 0.07, Math.min(0.9, 0.6 + _hsl.l * 1.7), T.SRGBColorSpace);                                       // dark navy steel: white enamel
  }
  return c.multiplyScalar(m);
}
const _tc = new T.Color(), themed = new WeakSet();
function themeCanvas(g, w, h) { // the same swap, pixel by pixel, for painted textures
  const im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2]; if (!d[i + 3] || !(b > r + 6 && b >= gg - 40)) continue;   // only bluish pixels
    _tc.setRGB(r / 255, gg / 255, b / 255, T.SRGBColorSpace); fryTint(_tc); _tc.getRGB(_hsl2, T.SRGBColorSpace); d[i] = _hsl2.r * 255; d[i + 1] = _hsl2.g * 255; d[i + 2] = _hsl2.b * 255;
  }
  g.putImageData(im, 0, 0);
}
const _hsl2 = { r: 0, g: 0, b: 0 };
function themeObj(root) { // repaint everything under a group
  if (!FRY) return;
  root.traverse(o => {
    if (o.isLight) { fryTint(o.color, true); return; }
    const geo = o.geometry, mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      if (themed.has(m)) continue; themed.add(m);
      if (m.color) fryTint(m.color, m.isMeshBasicMaterial || m.isSpriteMaterial || m.transparent); if (m.emissive) fryTint(m.emissive, true);
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isColor) fryTint(v, true); }
      if (m.vertexColors && geo && geo.attributes.color && !themed.has(geo)) { themed.add(geo); const a = geo.attributes.color; for (let i = 0; i < a.count; i++) { _tc.setRGB(a.getX(i), a.getY(i), a.getZ(i)); fryTint(_tc); a.setXYZ(i, _tc.r, _tc.g, _tc.b); } a.needsUpdate = true; }
    }
  });
}
// raised surfaces: balconies, bridge, stairs, plus solid blocks (shredder and cover)
const PILES = FRY ? [[-31, -21, 0.3], [31, -21, -0.3], [-31, 12.5, 2.6], [31, 12.5, -2.6], [-13, -23.4, 0], [14, -23.4, 0.2]] : [];   // stacks of crates and sacks on the fry factory floor
let SURF = [
  ...PILES.map(([x, z]) => ({ x0: x - 1.7, x1: x + 1.7, z0: z - 1.5, z1: z + 1.5, h: 1.2, solid: true })),
  { x0: -HX, x1: -34, z0: -HZ, z1: HZ, h: BAL_H }, { x0: 34, x1: HX, z0: -HZ, z1: HZ, h: BAL_H }, { x0: -34, x1: 34, z0: 16, z1: HZ, h: BAL_H },
  { x0: -34, x1: -12, z0: -HZ, z1: -20, h: BAL_H, ramp: true, xl: -12, xh: -34 }, { x0: 12, x1: 34, z0: -HZ, z1: -20, h: BAL_H, ramp: true, xl: 12, xh: 34 },
  { x0: -3.9, x1: 3.9, z0: HOLE.z - 0.9, z1: HZ, h: 3, solid: true }, { x0: -3.8, x1: -2.6, z0: 10.8, z1: 12.2, h: 1.3, solid: true }, ...(FRY ? [{ x0: -8.45, x1: -5.4, z0: 18.2, z1: 20.2, h: 2.4, solid: true }, { x0: -5.4, x1: -1.0, z0: 18.3, z1: 20.1, h: 1.0, solid: true }] : [{ x0: -3.4, x1: -1.6, z0: 16.55, z1: 18.25, h: 2.6, solid: true }]),   // the pump beside the pit, and the canner behind the shield
];
const COVERS = [[-15, -5, 6, 1.2], [15, -5, 6, 1.2], [0, -9, 7, 1.2], [-27, 5, 1.2, 6], [27, 5, 1.2, 6], [-10, 6, 4, 1.2], [10, 6, 4, 1.2], [-24, -13, 1.2, 5], [24, -13, 1.2, 5]];
for (const [x, z, w, d] of COVERS) SURF.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: COVER_H, solid: true, cover: true });
const surfH = (s, x) => s.ramp ? s.h * clamp((x - s.xl) / (s.xh - s.xl), 0, 1) : s.h;
const inSurf = (s, x, z, m = 0) => x >= s.x0 - m && x <= s.x1 + m && z >= s.z0 - m && z <= s.z1 + m;
let coversOn = false;                                   // barricades only deploy once the hot dogs get guns
const FBELT = { x0: -5.4, x1: -1.0, z: 19.2, y: 1.0, spd: 1.5 };   // the fry factory's own belt: it runs across the zone and tips the fries off in front of the SELL chute
const beltLv = () => FRY ? 0 : clamp(U.belt, 0, 6);   // the fry factory has its own fixed belt
const live = s => (!s.cover || coversOn) && (!s.belt || beltLv() > 0);
function pitPush(o, r) { // nobody walks into the grinder
  if (G.level !== 'main') return; const dx = o.x - PIT.x, dz = o.z - PIT.z, d = Math.hypot(dx, dz), m = PIT.r + r; if (d < m && d > 0.001) { o.x = PIT.x + dx / d * m; o.z = PIT.z + dz / d * m; }
}
function groundAt(x, z, y) { let g = 0; for (const s of SURF) if (live(s) && inSurf(s, x, z)) { const h = surfH(s, x); if (h <= y + 0.6 && h > g) g = h; } return g; }
function blocked(x, z, y) {
  for (const s of SURF) {
    if (!live(s)) continue;
    if (s.solid) { if (s.h > y + 0.6 && inSurf(s, x, z, 0.4)) return true; }
    else if (inSurf(s, x, z)) { const h = surfH(s, x); if (h > y + 0.6 && y + 1.8 > h - 0.35) return true; }
  }
  return false;
}
function zonePush(o, m) { // keep things out of the sell zone while the shield is up
  if (o.x > ZONE.x0 - m && o.x < ZONE.x1 + m && o.z > ZONE.z0 - m) {
    const dz = o.z - (ZONE.z0 - m), dl = o.x - (ZONE.x0 - m), dr = (ZONE.x1 + m) - o.x;
    if (dz <= dl && dz <= dr) o.z = ZONE.z0 - m; else if (dl < dr) o.x = ZONE.x0 - m; else o.x = ZONE.x1 + m;
  }
}
function coverT(ox, oy, oz, dx, dy, dz, range) { // how far a bullet gets before it hits cover
  let best = range;
  for (const s of SURF) {
    if (!s.solid || !live(s)) continue;
    let t0 = 0, t1 = best, ok = true;
    for (const [o, d, lo, hi] of [[ox, dx, s.x0, s.x1], [oy, dy, 0, s.h], [oz, dz, s.z0, s.z1]]) {
      if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { ok = false; break; } }
      else { let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const q = a; a = b; b = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; } }
    }
    if (ok && t0 < best) best = t0;
  }
  return best;
}
let PILLARS = [[-20, -2, 1.0], [20, -2, 1.0], [-7, -23, 2.1], [7, -23, 2.1],
  [-33.6, -12, 0.45], [33.6, -12, 0.45], [-33.6, 3, 0.45], [33.6, 3, 0.45], [-22, 16.4, 0.45], [22, 16.4, 0.45], [-9.4, 16.4, 0.45], [9.4, 16.4, 0.45]];

const matCache = {};
const std = (color, rough = 0.5, metal = 0, extra) => {
  const k = color + '/' + rough + '/' + metal; if (!extra && matCache[k]) return matCache[k];
  const m = new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra)); if (!extra) matCache[k] = m; return m;
};
const glow = (color, k = 2.5, extra) => { const m = new T.MeshBasicMaterial(extra || {}); m.color.set(color).multiplyScalar(k); m.fog = false; return m; };
const glossy = (color, extra) => isTouch ? new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.14, metalness: 0.05 }, extra))
  : new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 }, extra));
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); if (THEME) themeCanvas(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
}
function holoMat(color, mode, k = 2, op = 1) {
  return new T.ShaderMaterial({
    uniforms: { t: TIME, col: { value: new T.Color(color) }, k: { value: k }, mode: { value: mode }, op: { value: op } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t, k, op; uniform int mode; uniform vec3 col; varying vec2 vUv; varying vec3 vW;
      void main(){
        float a;
        if (mode == 0) { float h0 = clamp(1. - vUv.y, 0., 1.); a = h0 * h0 * (.5 + .5 * sin(vUv.y * 70. - t * 5.)) * (.75 + .25 * sin(vUv.x * 150. + t * 1.5)); }
        else if (mode == 1) { float r = distance(vUv, vec2(.5)) * 2.; a = smoothstep(1., .9, r) * smoothstep(.08, .7, r) * (.15 + .85 * pow(.5 + .5 * sin(r * 24. + t * 5.), 3.)); }
        else if (mode == 2) { a = (.45 + .55 * step(.5, fract(vUv.x * 18. + t * .35))) * smoothstep(0., .25, vUv.y) * smoothstep(1., .75, vUv.y); }
        else { // energy shield: hex-ish lattice with a sweeping scan line
          vec2 p = vec2(vW.x + vW.z, vW.y) * .9; p.x += floor(p.y) * .5;
          vec2 f = abs(fract(p) - .5); float line = smoothstep(.42, .5, max(f.x, f.y));
          float scan = pow(.5 + .5 * sin(vW.y * 1.3 - t * 2.2), 8.);
          a = .07 + line * .45 + scan * .35 + .06 * sin(vW.y * 40. + t * 8.);
        }
        gl_FragColor = vec4(col * k, a * op);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
  });
}
const GEO = {
  box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 28), cylLo: new T.CylinderGeometry(1, 1, 1, 12), sphere: new T.SphereGeometry(1, 20, 14),
  body: new T.CapsuleGeometry(0.3, 0.9, 10, 22), cone: new T.ConeGeometry(1, 1, 10), ball: new T.SphereGeometry(1, 10, 8),
};
function mesh(geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, parent) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); (parent || scene).add(m); return m;
}
const box = (w, h, d, mat, x, y, z, parent) => mesh(GEO.box, mat, x, y, z, w, h, d, parent);
const solid = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const M4 = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
// like M4 but tipped onto its side first and then spun around the vertical axis (for things arranged in a ring)
const MR = (x, y, z, a, sx = 1, sy = sx, sz = sx) => new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(a))
  .multiply(new T.Matrix4().makeRotationX(Math.PI / 2)).multiply(new T.Matrix4().makeScale(sx, sy, sz));
function merge(parts) { // many simple shapes -> one mesh with a colour per part (keeps draw calls low)
  const pos = [], nor = [], col = [], uvs = [], c = new T.Color(), v = new T.Vector3(), nm = new T.Matrix3();
  for (const [g0, m, hex] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, uq = g.attributes.uv;
    nm.getNormalMatrix(m); c.set(hex);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); uvs.push(uq ? uq.getX(i) : 0, uq ? uq.getY(i) : 0);
    }
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); return out;
}
const propMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45 });
const leafMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
function normalFrom(size, draw, strength) { // paint a height map, get back a normal map
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const src = g.getImageData(0, 0, size, size).data, out = g.createImageData(size, size), o = out.data, H = (x, y) => src[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * strength, dy = (H(x, y - 1) - H(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    o[i] = (dx / l * 0.5 + 0.5) * 255; o[i + 1] = (-dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
}
GEO.cap = GEO.body;
function bendGeo(g, yc) { // hot dogs are never perfectly straight
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - yc) / 0.75; p.setZ(i, p.getZ(i) - 0.1 * t * t); }
  p.needsUpdate = true; g.computeVertexNormals(); return g;
}
GEO.body = (() => { // a proper sausage: tied-off nubs on the ends, slight waviness, plenty of vertices so it can be dented
  const half = [new T.Vector2(0.001, -0.792), new T.Vector2(0.04, -0.787), new T.Vector2(0.056, -0.768), new T.Vector2(0.06, -0.746)];
  for (let i = 1; i <= 9; i++) { const a = 0.2 + (Math.PI / 2 - 0.2) * i / 9; half.push(new T.Vector2(0.3 * Math.sin(a), -0.45 - 0.3 * Math.cos(a))); }
  const pts = half.slice();
  for (let y = -0.4; y < 0.401; y += 0.05) pts.push(new T.Vector2(0.3 * (1 + 0.012 * Math.sin(y * 29)), y));
  for (let i = half.length - 1; i >= 0; i--) pts.push(new T.Vector2(half[i].x, -half[i].y));
  const g = new T.LatheGeometry(pts, 36); g.rotateY(Math.PI);
  g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  if (FRY) { // a potato: fat in the belly, rounded at both ends, lumpy all over (but smooth where the face goes)
    const pp = []; for (let i = 0; i <= 40; i++) { const y = -0.79 + 1.58 * i / 40, e = Math.pow(Math.max(0, 1 - (y / 0.79) * (y / 0.79)), 0.36); pp.push(new T.Vector2(Math.max(0.001, e * (0.31 + 0.15 * Math.exp(-Math.pow((y + 0.22) / 0.42, 2)))), y)); }
    const q = new T.LatheGeometry(pp, 36); q.rotateY(Math.PI); const p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), face = Math.exp(-a * a * 1.2) * Math.exp(-Math.pow((y - 0.38) / 0.3, 2)), k = 1 + (0.07 * Math.sin(3 * a + y * 4.3) * Math.sin(y * 5.1 + 1) + 0.04 * Math.sin(5 * a - y * 7)) * (1 - face); p.setXYZ(i, x * k, y, z * k); }
    q.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); return bendGeo(q, 0);
  }
  return bendGeo(g, 0);
})();
const potatoSkin = (g, w, h) => { // dusty tan skin, freckled, with a few dark eyes
  g.fillStyle = '#e6d6b4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = rand(w), y = rand(h), r = rand(14, 60), gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(150,110,60,' + rand(0.08, 0.2) + ')' : 'rgba(255,244,214,' + rand(0.08, 0.2) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(90,60,30,' + rand(0.08, 0.3) + ')'; g.fillRect(rand(w), rand(h), rand(1, 2.6), rand(1, 2.6)); }
  for (let i = 0; i < 16; i++) { const x = rand(w), y = rand(h), r = rand(4, 8); g.fillStyle = 'rgba(60,38,18,.75)'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, rand(3), 0, 7); g.fill(); g.strokeStyle = 'rgba(120,90,50,.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * 1.7, r * 1.1, rand(3), 0, 7); g.stroke(); }
};
const skinTex = FRY ? canvasTex(256, 512, potatoSkin) : canvasTex(256, 512, (g, w, h) => { // mottled casing, darker toward the ends
  g.fillStyle = '#f6e6dd'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) { const x = rand(w), y = rand(h), r = rand(6, 30), gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, Math.random() < 0.55 ? 'rgba(140,80,60,.17)' : 'rgba(255,250,242,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 110; i++) { g.strokeStyle = 'rgba(110,55,38,' + rand(0.03, 0.1) + ')'; g.lineWidth = rand(1, 3); const x = rand(w); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rand(-8, 8), h * 0.33, x + rand(-8, 8), h * 0.66, x + rand(-6, 6), h); g.stroke(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(90,40,28,' + rand(0.05, 0.2) + ')'; g.fillRect(rand(w), rand(h), rand(1, 2.5), rand(1, 2.5)); }
  for (const top of [true, false]) { const gr = g.createLinearGradient(0, top ? 0 : h, 0, top ? h * 0.15 : h * 0.85); gr.addColorStop(0, 'rgba(50,16,8,.8)'); gr.addColorStop(1, 'rgba(50,16,8,0)'); g.fillStyle = gr; g.fillRect(0, top ? 0 : h * 0.85, w, h * 0.15); }
});
const skinBump = canvasTex(256, 512, (g, w, h) => { // pores, plus puckered wrinkles where the casing is tied
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(40,40,40,.35)' : 'rgba(220,220,220,.3)'; g.fillRect(rand(w), rand(h), rand(1, 3), rand(1, 3)); }
  for (let i = 0; i < 70; i++) { const x = rand(w), top = i % 2; g.strokeStyle = 'rgba(20,20,20,.55)'; g.lineWidth = rand(1.5, 4); g.beginPath(); g.moveTo(x, top ? 0 : h); g.lineTo(x + rand(-10, 10), top ? rand(20, 60) : h - rand(20, 60)); g.stroke(); }
});
skinBump.colorSpace = T.NoColorSpace;
const sausageMat = (color, matte) => FRY ? new T.MeshStandardMaterial({ color, map: skinTex, bumpMap: skinBump, bumpScale: 2.6, roughness: 0.72, vertexColors: true }) : isTouch || matte
  ? new T.MeshStandardMaterial({ color, map: skinTex, bumpMap: skinBump, bumpScale: matte ? 3 : 1.6, roughness: matte ? 0.78 : 0.3, vertexColors: true })
  : new T.MeshPhysicalMaterial({ color, map: skinTex, bumpMap: skinBump, bumpScale: 1.6, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.16, vertexColors: true });
(function makeEnv() { // reflections: a tiny studio of glowing panels baked into an environment map
  const pm = new T.PMREMGenerator(renderer), s = new T.Scene();
  s.add(new T.Mesh(new T.BoxGeometry(20, 10, 20), new T.MeshBasicMaterial({ color: FRY ? 0x6a655f : 0x05090f, side: T.BackSide })));
  const add = (w, h, d, x, y, z, col, k) => box(w, h, d, glow(col, k), x, y, z, s);
  add(9, 0.1, 7, 0, 4.9, 0, 0xcfe8ff, 3.2);
  add(0.1, 0.7, 18, -9.9, 0.5, 0, BLUE, 6); add(0.1, 0.7, 18, 9.9, 0.5, 0, CYAN, 5);
  add(18, 0.5, 0.1, 0, 2.5, -9.9, BLUE, 5); add(18, 0.5, 0.1, 0, 2.5, 9.9, FRY ? 0xffb060 : 0x5a6cff, 4);
  scene.environment = pm.fromScene(s, 0.035).texture; pm.dispose();
})();
function bottleLabel(name, bg, fg) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 26, w, 76); g.fillStyle = fg; g.fillRect(0, 30, w, 4); g.fillRect(0, 94, w, 4);
    g.fillStyle = fg; g.font = '900 ' + (name.length > 8 ? 17 : name.length > 7 ? 20 : 23) + 'px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name, w / 2, 66); g.fillText(name, 0, 66); g.fillText(name, w, 66);
  });
}
const LABEL = { k: bottleLabel('KETCHUP', '#c8141a', '#c8141a'), m: bottleLabel('MUSTARD', '#f0b400', '#b07a00'), s: bottleLabel('SRIRACHA', '#c8141a', '#1f7a2e'), r: bottleLabel('RELISH', '#2f8a2a', '#2f8a2a'), h: bottleLabel('HOT SAUCE', '#e65a0a', '#a01808') };
const lyingLabel = (name, bg, fg) => canvasTex(512, 128, (g, w, h) => { // the name four times around, in tall letters, so one always faces you
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 14, w, 100); g.fillStyle = fg; g.fillRect(0, 18, w, 5); g.fillRect(0, 105, w, 5);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + (name.length > 8 ? 17 : name.length > 7 ? 19 : 22) + 'px Arial Black, Arial';
  for (let i = 0; i <= 4; i++) { g.save(); g.translate(i * 128, 64); g.scale(1, 3.1); g.fillText(name, 0, 1); g.restore(); }
});
const LABEL_L = { k: lyingLabel('KETCHUP', '#c8141a', '#c8141a'), m: lyingLabel('MUSTARD', '#f0b400', '#b07a00'), s: lyingLabel('SRIRACHA', '#c8141a', '#1f7a2e'), r: lyingLabel('RELISH', '#2f8a2a', '#2f8a2a'), h: lyingLabel('HOT SAUCE', '#e65a0a', '#a01808') };
const BOTTLE = { k: [0xd8161a, 0xf4f4f4], m: [0xffc21a, 0xf4f4f4], s: [0xd8161a, 0x2a9a3a], r: [0x3fa63a, 0xf4f4f4], h: [0xff6a12, 0x1a1f29] };
function makeBottle(kind, s = 1, lying) { // a shiny squeeze bottle with a printed label
  const g = new T.Group(), col = BOTTLE[kind][0];
  const body = new T.Mesh(new T.CylinderGeometry(0.036, 0.038, 0.1, 24), isTouch ? new T.MeshStandardMaterial({ map: (lying ? LABEL_L : LABEL)[kind], roughness: 0.15 })
    : new T.MeshPhysicalMaterial({ map: (lying ? LABEL_L : LABEL)[kind], roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }));
  body.rotation.y = lying ? -0.69 : Math.PI; body.position.y = 0.05; g.add(body);
  const sh = new T.Mesh(new T.CylinderGeometry(0.014, 0.036, 0.035, 24), glossy(col)); sh.position.y = 0.1175; g.add(sh);
  mesh(GEO.cyl, std(BOTTLE[kind][1], 0.3, 0), 0, 0.142, 0, 0.016, 0.016, 0.016, g);
  const tip = new T.Mesh(new T.CylinderGeometry(0.004, 0.012, 0.03, 12), glossy(col)); tip.position.y = 0.164; g.add(tip);
  mesh(GEO.cyl, glossy(col), 0, 0.004, 0, 0.038, 0.008, 0.038, g);
  g.scale.setScalar(s); return g;
}

/* ======================= WORLD ======================= */
const anim = { doorL: null, doorR: null, covers: new T.Group(), rings: [], spin: [], bob: [], bars: [], stage: [], rollers: [], zoneShields: [], outerShields: [], signOpen: null, signLocked: null, sparkT: 2 };
let envStage = 0;
const worldStart = scene.children.length;
(function buildWorld() {
  THEME = FRY;
  const neonB = glow(BLUE, 3), neonC = glow(CYAN, 2.4), deckM = std(0x121a2a, 0.3, 0.75), frameM = std(0x0a0f18, 0.4, 0.85), darkM = std(0x0e1522, 0.25, 0.9);
  // glossy tiled floor with glowing seams (it carries on past the shields into the closed-off wings)
  const tile = canvasTex(1024, 1024, (g, w) => { // dark steel plate: mottled, scuffed, stained, worn pale along the edges
    g.fillStyle = '#121b2c'; g.fillRect(0, 0, w, w); g.fillStyle = '#1b2944'; g.fillRect(26, 26, w - 52, w - 52);
    for (let i = 0; i < 520; i++) { const x = rand(w), y = rand(w), r = rand(18, 120), gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(42,60,92,' + rand(0.05, 0.16) + ')' : 'rgba(0,0,0,' + rand(0.06, 0.2) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 14000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(150,175,215,' + rand(0.02, 0.09) + ')' : 'rgba(0,0,0,' + rand(0.05, 0.18) + ')'; g.fillRect(rand(w), rand(w), rand(1, 2.6), rand(1, 2.6)); }   // grain
    for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(160,185,225,' + rand(0.03, 0.13) + ')'; g.lineWidth = rand(0.5, 1.8); const x = rand(w), y = rand(w), a = rand(6.28), l = rand(20, 260); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rand(-14, 14), y + Math.sin(a) * l * 0.5 + rand(-14, 14), x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }   // scratches
    for (let i = 0; i < 9; i++) { const x = rand(80, w - 80), y = rand(80, w - 80), r = rand(40, 130); g.save(); g.translate(x, y); g.scale(1, rand(0.4, 1)); const gr = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(0.8, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }   // old stains
    for (let i = 0; i < 600; i++) { const e = Math.floor(rand(4)), t = rand(w), q = rand(24, 44); g.fillStyle = 'rgba(120,145,190,' + rand(0.04, 0.16) + ')'; g.fillRect(e < 2 ? t : (e === 2 ? q : w - q), e < 2 ? (e ? q : w - q) : t, rand(2, 22), rand(1, 3)); }   // worn edges
    g.strokeStyle = '#05080e'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, w - 18); g.strokeStyle = 'rgba(70,95,140,.3)'; g.lineWidth = 2; g.strokeRect(21, 21, w - 42, w - 42);
    for (const [x, y] of [[52, 52], [w - 52, 52], [52, w - 52], [w - 52, w - 52], [w / 2, 52], [w / 2, w - 52], [52, w / 2], [w - 52, w / 2]]) { g.fillStyle = '#060a11'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = '#26354f'; g.beginPath(); g.arc(x - 1, y - 1, 8, 0, 7); g.fill(); g.strokeStyle = '#0a0f18'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.stroke(); }   // bolts
  });
  const tileGlow = canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = '#fff'; g.shadowBlur = 8;
    g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(2, 0); g.lineTo(2, w); g.stroke();
  });
  for (const t of [tile, tileGlow]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(OUT_X / 2, HZ / 2); }
  const floorN = normalFrom(512, (g, w) => { // bevelled seams, a recessed centre plate, bolts and scratches
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); g.fillStyle = '#9a9a9a'; g.fillRect(14, 14, w - 28, w - 28); g.fillStyle = '#8a8a8a'; g.fillRect(40, 40, w - 80, w - 80);
    g.strokeStyle = '#202020'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, w - 10);
    g.fillStyle = '#e0e0e0'; for (const [x, y] of [[26, 26], [w - 26, 26], [26, w - 26], [w - 26, w - 26]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(40,40,40,' + rand(0.15, 0.5) + ')'; g.lineWidth = rand(0.6, 1.6); const x = rand(w), y = rand(w), a = rand(6.28), l = rand(20, 120); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let x = 60; x < w - 60; x += 14) for (let y = 60; y < w - 60; y += 14) { g.fillStyle = 'rgba(190,190,190,.35)'; g.fillRect(x, y, 6, 2); }   // tread pattern
  }, 2.6);
  const floorR = canvasTex(512, 512, (g, w) => { // roughness stays high everywhere (0.72 to 1), so the floor can never flash
    g.fillStyle = 'rgb(0,236,0)'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 80; i++) { const x = rand(w), y = rand(w), r = rand(20, 90), gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(0,255,0,.6)' : 'rgba(0,186,0,.6)'); gr.addColorStop(1, 'rgba(0,220,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
  floorR.colorSpace = T.NoColorSpace;
  for (const t of [floorN, floorR]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(OUT_X / 2, HZ / 2); }
  const wallN = normalFrom(512, (g, w) => { // inset panels, ribs and rivets
    g.fillStyle = '#707070'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#a0a0a0' : '#909090'; g.fillRect(6, i * 128 + 6, w - 12, 116); for (let x = 20; x < w; x += 40) { g.fillStyle = '#e6e6e6'; g.beginPath(); g.arc(x, i * 128 + 16, 3.5, 0, 7); g.arc(x, i * 128 + 112, 3.5, 0, 7); g.fill(); } }
    g.fillStyle = '#c8c8c8'; g.fillRect(60, 150, 120, 14); g.fillRect(330, 300, 90, 60); g.fillRect(380, 40, 70, 10);
    for (let y = 310; y < 352; y += 8) { g.fillStyle = '#303030'; g.fillRect(338, y, 74, 3); }
    g.strokeStyle = '#181818'; g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } g.beginPath(); g.moveTo(3, 0); g.lineTo(3, w); g.stroke();
  }, 3);
  const mkFloor = anim.mkFloor = (extra = []) => { // the floor, with a round hole cut in it for the grinder pit (and, later, whatever the roof knocks through it)
    const sh = new T.Shape(); sh.moveTo(-OUT_X, -HZ); sh.lineTo(OUT_X, -HZ); sh.lineTo(OUT_X, HZ); sh.lineTo(-OUT_X, HZ); sh.closePath();
    const hole = new T.Path(); hole.absarc(PIT.x, -PIT.z, PIT.r, 0, Math.PI * 2, true); sh.holes.push(hole); for (const h of extra) sh.holes.push(h);
    const g = new T.ShapeGeometry(sh, 56), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + OUT_X) / (OUT_X * 2), (p.getY(i) + HZ) / (HZ * 2)); return g;
  }, floorGeo = mkFloor();
  const floor = new T.Mesh(floorGeo, reflective(new T.MeshStandardMaterial({ map: tile, roughness: 0.4, roughnessMap: floorR, normalMap: floorN, normalScale: new T.Vector2(0.55, 0.55), metalness: 0.45, envMapIntensity: 0.4, emissiveMap: tileGlow, emissive: new T.Color(BLUE), emissiveIntensity: 0.02 })));   // polished: it mirrors the room
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); refl.hide.push(floor); anim.floor = floor;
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
    const nm = wallN.clone(); nm.needsUpdate = true; nm.repeat.set(len / 9, WALL_H / 9);
    const m = new T.Mesh(new T.PlaneGeometry(len, WALL_H), isTouch ? new T.MeshStandardMaterial({ map: t, normalMap: nm, normalScale: new T.Vector2(1.1, 1.1), roughness: 0.2, metalness: 0.7 })
      : new T.MeshPhysicalMaterial({ map: t, normalMap: nm, normalScale: new T.Vector2(1.1, 1.1), roughness: FRY ? 0.3 : 0.2, metalness: FRY ? 0.1 : 0.7, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: FRY ? 0.5 : 1.3 }));   // lacquered panels
    m.position.set(x, WALL_H / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m);
  };
  wall(OUT_X * 2, 0, -HZ, 0); wall(OUT_X * 2, 0, HZ, Math.PI); wall(HZ * 2, -OUT_X, 0, Math.PI / 2); wall(HZ * 2, OUT_X, 0, -Math.PI / 2);
  const ceil = new T.Mesh(new T.PlaneGeometry(OUT_X * 2, HZ * 2), std(0x070b13, 0.7, 0.3)); ceil.rotation.x = Math.PI / 2; ceil.position.y = WALL_H; scene.add(ceil); anim.ceil = ceil;
  // ceiling beams and light bars (some of these die as the facility falls apart)
  let bi = 0;
  for (let x = -66; x <= 66; x += 12) {
    box(0.6, 0.6, HZ * 2, frameM, x + 6, WALL_H - 0.35, 0);
    for (const z of [-16, 0, 16]) {
      const m = box(1.0, 0.14, 8, glow(0xcfe6ff, Math.abs(x) > HX ? 1.6 : 3.2), x, WALL_H - 0.1, z);
      anim.bars.push({ m, die: Math.abs(x) > HX ? 99 : [99, 2, 99, 5, 3, 99, 6, 99, 8, 3, 99, 5, 7, 99, 8, 1][bi++ % 16], ph: rand(100) });
    }
  }
  for (const s of [-1, 1]) { // neon strips
    box(OUT_X * 2, 0.14, 0.08, glow(BLUE, 0.35), 0, 0.12, s * (HZ - 0.05)); box(OUT_X * 2, 0.1, 0.08, neonC, 0, 14.5, s * (HZ - 0.05));
    for (const z of [-HZ + 0.3, HZ - 0.3]) box(0.3, WALL_H, 0.3, neonB, s * HX, WALL_H / 2, z);
    box(0.3, 0.3, HZ * 2, neonB, s * HX, WALL_H - 0.2, 0); box(0.2, 0.16, HZ * 2, glow(CYAN, 0.3), s * HX, 0.1, 0);
  }
  // hologram shields that board off the outer wings
  for (const s of [-1, 1]) {
    const sh = new T.Mesh(new T.PlaneGeometry(HZ * 2, WALL_H), holoMat(BLUE, 3, 1.5, 0.55)); sh.rotation.y = Math.PI / 2; sh.position.set(s * HX, WALL_H / 2, 0); sh.renderOrder = 3; scene.add(sh);
    anim.outerShields.push(sh);
    for (let z = -HZ + 6.5; z < HZ; z += 6.5) { solid(box(0.5, WALL_H, 0.5, darkM, s * HX, WALL_H / 2, z)); box(0.56, 0.3, 0.56, neonC, s * HX, 3.2, z); }
  }
  // the fry factory's closed-off wings: three enormous potatoes a side, sat on the floor, breathing, plugged into the building by hoses in their backs
  const giantSpud = (s, x, z, sc, col, i) => {
    const G0 = new T.Group(); G0.position.set(x, 0, z); G0.rotation.y = -s * Math.PI / 2 + (i - 1) * s * 0.18; scene.add(G0);                    // facing in toward the factory floor
    const skin = new T.MeshStandardMaterial({ color: col, map: skinTex, bumpMap: skinBump, bumpScale: 5, roughness: 0.78 }), B = new T.Group(); G0.add(B);
    const body = new T.Mesh(GEO.body, skin), F = new T.Group(); for (const o of [body, F]) { o.scale.set(sc * 1.4, sc * 0.95, sc * 1.35); o.position.y = 0.76 * sc * 0.95; B.add(o); }
    const black = new T.MeshBasicMaterial({ color: 0x080303 }), tooth = std(0xf2ecd8, 0.3, 0), red = glow(0xff1408, 4.5);
    anim.giantEyes = anim.giantEyes || [];
    for (const sd of [-1, 1]) { // deep sockets, burning red eyes, heavy brows
      mesh(GEO.sphere, black, sd * 0.125, 0.4, 0.262, 0.075, 0.06, 0.045, F); const e = mesh(GEO.sphere, red, sd * 0.125, 0.395, 0.292, 0.04, 0.034, 0.02, F); anim.giantEyes.push(e); mesh(GEO.sphere, glow(0xfff2c0, 5), sd * 0.125 - 0.012, 0.402, 0.31, 0.011, 0.011, 0.006, F);
      box(0.17, 0.035, 0.05, std(0x3a2a18, 0.8, 0), sd * 0.125, 0.47, 0.285, F).rotation.z = -sd * 0.42;
      const arm = new T.Mesh(GEO.body, skin); arm.scale.set(sc * 0.36, sc * 0.5, sc * 0.36); arm.position.set(sd * 0.56 * sc, 0.42 * sc, 0.12 * sc); arm.rotation.set(0.5, 0, sd * 0.5); B.add(arm);
      const leg = new T.Mesh(GEO.body, skin); leg.scale.set(sc * 0.42, sc * 0.5, sc * 0.42); leg.position.set(sd * 0.3 * sc, 0.2 * sc, 0.5 * sc); leg.rotation.set(Math.PI / 2 - 0.12, 0, sd * 0.25); G0.add(leg);   // legs stuck out in front: it is sitting down
    }
    mesh(GEO.sphere, black, 0, 0.17, 0.3, 0.19, 0.075, 0.05, F);                                                                                        // a wide, dark mouth
    for (let k = 0; k < 9; k++) { const u = (k - 4) / 4, x2 = u * 0.165, zz = 0.335 - u * u * 0.03; mesh(GEO.cone, tooth, x2, 0.215 - Math.abs(u) * 0.02, zz, 0.017, 0.06 + (k % 2) * 0.02, 0.012, F).rotation.x = Math.PI; if (k < 8) mesh(GEO.cone, tooth, x2 + 0.02, 0.125 + Math.abs(u) * 0.018, zz, 0.016, 0.05 + (k % 2) * 0.018, 0.012, F); }   // rows of sharp teeth
    const hoseM = std(0x242220, 0.45, 0.4), fluid = glow(0xff7a1a, 2.6);
    for (const [hx, hy] of [[-0.24, 1.0], [0.24, 1.0], [0, 0.55]]) { // fat hoses running from the ceiling into its back
      const c = new T.CatmullRomCurve3([new T.Vector3(hx * sc, hy * sc, -0.36 * sc), new T.Vector3(hx * sc * 1.6, (hy + 0.25) * sc, -0.85 * sc), new T.Vector3(hx * sc * 2.4, Math.min(WALL_H - 3, (hy + 0.9) * sc + 3), -1.25 * sc), new T.Vector3(hx * sc * 2.6, WALL_H, -1.3 * sc)]);
      G0.add(new T.Mesh(new T.TubeGeometry(c, 28, 0.085 * sc, 12), hoseM));
      for (const t of [0.03, 0.3, 0.55, 0.8]) { const r = new T.Mesh(new T.TorusGeometry(0.1 * sc, 0.022 * sc, 8, 22), t < 0.1 ? std(0xc8ccd0, 0.2, 1) : fluid), p = c.getPoint(t); r.position.copy(p); r.lookAt(p.clone().add(c.getTangent(t))); G0.add(r); }
    }
    (anim.giants = anim.giants || []).push({ B, ph: rand(6.28), spd: rand(0.7, 1.05) });
  };
  // the closed-off wings: big machinery you can see but never reach
  for (const s of [-1, 1]) {
    (FRY ? [] : [[52, -14, 0xff2a1a], [62, 4, 0x3fd04a], [54, 16, 0xffc21a], [71, -8, 0xff2a1a], [70, 17, 0x3fd04a]]).forEach(([x, z, col], i) => {
      const r = 3 + (i % 2), h = 9 + i % 3 * 2;
      mesh(GEO.cyl, darkM, s * x, 0.5, z, r + 0.3, 1, r + 0.3); mesh(GEO.cyl, darkM, s * x, h + 1.2, z, r + 0.3, 0.8, r + 0.3);
      mesh(GEO.cylLo, new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.25 }), s * x, h / 2 + 0.8, z, r - 0.5, h * 0.8, r - 0.5);
      mesh(GEO.cyl, new T.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false }), s * x, h / 2 + 0.9, z, r, h, r);
      const t = new T.Mesh(new T.TorusGeometry(r + 0.25, 0.1, 6, 28), i % 2 ? neonC : neonB); t.rotation.x = Math.PI / 2; t.position.set(s * x, 1.1, z); scene.add(t);
      const p = mesh(GEO.cylLo, std(0x1a2436, 0.3, 0.9), s * x, h + 5, z, 0.5, WALL_H - h - 2, 0.5);
    });
    box(30, 0.5, 5, deckM, s * 62, 12, -21); box(30, 0.12, 0.12, neonC, s * 62, 12.3, -18.5);           // catwalk
    if (FRY) [[57, -11, 7.2, 0xb08a52], [67, 4.5, 9, 0x8c6438], [56, 16.5, 5.6, 0xc9a56b]].forEach(([x, z, sc, col], i) => giantSpud(s, s * x, z, sc, col, i));
    if (!FRY) { box(26, 1.1, 3, frameM, s * 60, 0.55, -3); box(26, 0.08, 2.4, neonB, s * 60, 1.14, -3); }                // conveyor
    if (!FRY) for (let i = 0; i < 6; i++) solid(box(2.4, 2.4, 2.4, std(0x121b2b, 0.35, 0.8), s * (49 + i * 4.2), 1.2 + (i % 2) * 2.4, 22 - (i % 3))).rotation.y = i;
    for (const z of [-20, -6, 10, 22]) { mesh(GEO.cylLo, darkM, s * 76, WALL_H / 2, z, 1.2, WALL_H, 1.2); box(0.2, WALL_H - 2, 0.2, neonB, s * 74.7, WALL_H / 2, z); }
  }
  // upstairs: side balconies, the bridge, and two long staircases beside the tube
  for (const s of SURF) {
    if (s.solid) continue;
    const w = s.x1 - s.x0, d = s.z1 - s.z0, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
    if (!s.ramp) { solid(box(w, 0.35, d, deckM, cx, s.h - 0.175, cz)); box(w, 0.14, d, frameM, cx, s.h - 0.44, cz); continue; }
    const N = FRY ? 30 : 18, sgn = Math.sign(s.xh - s.xl), run = Math.abs(s.xh - s.xl), dx = run / N, a = Math.atan2(s.h, run), len = Math.hypot(s.h, run);
    const tr = [], nose = [];
    for (let i = 0; i < N; i++) {
      const x = s.xl + sgn * (i + 0.5) * dx, y = s.h * (i + 1) / N;
      tr.push([GEO.box, M4(x, y - 0.21, cz, dx + 0.02, 0.42, d), 0x1a2740]); nose.push([GEO.box, M4(x - sgn * dx * 0.46, y + 0.01, cz, 0.07, 0.04, d - 0.4), 0xffffff]);
    }
    scene.add(solid(new T.Mesh(merge(tr), std(0xffffff, 0.3, 0.7, { vertexColors: true }))));
    scene.add(new T.Mesh(merge(nose), neonB));
    const str = solid(box(len, 0.5, d, frameM, (s.xl + s.xh) / 2, s.h / 2 - 0.55, cz)); str.rotation.z = sgn * a;
    for (const [m, yo, zo] of [[neonC, 1.15, s.z1 - 0.05], [std(0x1a2436, 0.25, 0.95), 1.05, s.z1 - 0.05]]) { const r = box(len, 0.08, 0.08, m, (s.xl + s.xh) / 2, s.h / 2 + yo, zo); r.rotation.z = sgn * a; }
    const gl = box(len, 1.0, 0.04, new T.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false }), (s.xl + s.xh) / 2, s.h / 2 + 0.55, s.z1 - 0.05); gl.rotation.z = sgn * a;
  }
  // railings with glass panels along every balcony edge
  const posts = [], glassM = new T.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0, depthWrite: false });
  const railRun = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, alongX = Math.abs(x1 - x0) > 0.1;
    box(alongX ? len : 0.07, 0.07, alongX ? 0.07 : len, std(0x1a2436, 0.25, 0.95), cx, BAL_H + 1.1, cz); box(alongX ? len : 0.05, 0.04, alongX ? 0.05 : len, neonC, cx, BAL_H + 1.16, cz);
    box(alongX ? len : 0.03, 0.95, alongX ? 0.03 : len, glassM, cx, BAL_H + 0.55, cz).renderOrder = 2;
    box(alongX ? len : 0.14, 0.14, alongX ? 0.14 : len, neonC, cx, BAL_H + 0.07, cz); box(alongX ? len : 0.1, 0.1, alongX ? 0.1 : len, neonB, cx, BAL_H - 0.55, cz);
    for (let i = 0, n = Math.round(len / 3); i <= n; i++) posts.push([GEO.box, M4(x0 + (x1 - x0) * i / n, BAL_H + 0.55, z0 + (z1 - z0) * i / n, 0.07, 1.1, 0.07), 0x1a2436]);
  };
  railRun(-34, -20, -34, 16); railRun(34, -20, 34, 16); railRun(-34, 16, 34, 16);
  scene.add(new T.Mesh(merge(posts), propMat));
  // support columns and tall pillars
  PILLARS.forEach(([x, z, r], i) => {
    if (r > 1.5) return;
    const tall = r > 0.6, h = tall ? WALL_H : BAL_H - 0.3;
    solid(mesh(GEO.cyl, darkM, x, h / 2, z, r * 0.85, h, r * 0.85));
    for (const y of tall ? [1.2, 6, 11, 16] : [0.5, h - 0.3]) { const t = new T.Mesh(new T.TorusGeometry(r * 0.9, 0.05, 8, 28), i % 2 ? neonC : neonB); t.rotation.x = Math.PI / 2; t.position.set(x, y, z); scene.add(t); }
  });
  // sauce vats beside the tube
  (FRY ? [[-7, 0xe8a21a], [7, 0xf4efe2]] : [[-7, 0xff2a1a], [7, 0xffc21a]]).forEach(([x, col]) => {   // ketchup and mustard, or frying oil and salt
    const z = -23;
    solid(mesh(GEO.cyl, darkM, x, 0.4, z, 2.1, 0.8, 2.1)); solid(mesh(GEO.cyl, darkM, x, 7.3, z, 2.1, 0.6, 2.1));
    mesh(GEO.cyl, new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.2 }), x, 3.4, z, 1.7, 5.2, 1.7);
    mesh(GEO.cyl, new T.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, roughness: 0.03, metalness: 0, depthWrite: false }), x, 3.9, z, 2, 6.2, 2);
    for (const y of [0.9, 7]) { const t = new T.Mesh(new T.TorusGeometry(2.05, 0.06, 8, 32), neonC); t.rotation.x = Math.PI / 2; t.position.set(x, y, z); scene.add(t); }
    const p = mesh(GEO.cylLo, std(0x1a2436, 0.3, 0.9), x, 8.3, z, 0.3, 1.6, 0.3);
  });
  if (!FRY) {
  // the see-through hot dog tube with holo rings
  const tubeLen = HZ + TUBE.z;
  const tube = new T.Mesh(new T.CylinderGeometry(TUBE.r, TUBE.r, tubeLen, 40, 1, true),
    new T.MeshPhysicalMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, side: T.DoubleSide, depthWrite: false }));
  tube.rotation.x = Math.PI / 2; tube.position.set(TUBE.x, TUBE.y, TUBE.z - tubeLen / 2); tube.renderOrder = 2; scene.add(tube);
  for (const z of [TUBE.z, -HZ + 0.4]) { const t = new T.Mesh(new T.TorusGeometry(TUBE.r + 0.05, 0.16, 12, 40), std(0x1a2436, 0.2, 0.95)); t.position.set(TUBE.x, TUBE.y, z); scene.add(t); }
  mesh(new T.CircleGeometry(TUBE.r, 32), new T.MeshBasicMaterial({ color: 0x010204 }), TUBE.x, TUBE.y, -HZ + 0.05);
  for (let i = 0; i < 8; i++) {
    const R = TUBE.r + rand(0.12, 0.5), arc = Math.random() < 0.4 ? rand(2.5, 5) : Math.PI * 2;
    const t = new T.Mesh(new T.TorusGeometry(R, rand(0.025, 0.07), 8, 48, arc), glow(i % 3 ? CYAN : BLUE, rand(2.2, 4)));
    t.position.set(TUBE.x, TUBE.y, 0); scene.add(t);
    anim.rings.push({ m: t, off: rand(tubeLen), spd: rand(0.6, 2.2) * (Math.random() < 0.3 ? -1 : 1), rot: rand(-1.5, 1.5), len: tubeLen });
  }
  }
  const neonText = (w, h, draw, k = 1.7) => new T.MeshBasicMaterial({ map: canvasTex(w, h, draw), transparent: true, depthWrite: false, color: new T.Color(k, k, k), fog: false });
  const sign = (pw, ph, mat, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(pw, ph), mat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  const txt = (g, s, x, y, font, col, blur = 18) => { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = blur; g.fillStyle = col; const mw = g.canvas.width * 0.94; g.fillText(s, x, y, mw); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.75; g.fillText(s, x, y, mw); g.globalAlpha = 1; };
  sign(13, 3.25, neonText(1024, 256, (g, w, h) => { txt(g, FRY ? "CASEY'S FRIES" : 'HOT DOGS', w / 2, h / 2, '900 170px Arial Black, Arial', '#3df2ff', 30); }), 0, 15.5, -HZ + 0.12, 0);
  if (FRY) { // a holographic hover truck, backed in through the wall, tipping potatoes out of its open doors
    const K = anim.truck = new T.Group(); scene.add(K);
    const shell = new T.MeshPhysicalMaterial({ color: 0xf4f2ec, roughness: 0.18, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }), org = std(0xff7a1a, 0.25, 0.3), dkT = std(0x1c1c1f, 0.4, 0.6), inM = std(0x2a2622, 0.7, 0.2), chromeT = std(0xdfe6ee, 0.1, 1);
    const W2 = 2.7, Y0 = 4.3, Y1 = 8.9, Z0 = -HZ - 0.2, Z1 = -19.1, L = Z1 - Z0, zc = (Z0 + Z1) / 2;
    for (const sd of [-1, 1]) { // side walls with an orange band, a light bar and marker lights
      box(0.16, Y1 - Y0, L, shell, sd * W2, (Y0 + Y1) / 2, zc, K); box(0.18, 0.7, L, org, sd * W2, Y0 + 1.0, zc, K); box(0.19, 0.08, L, glow(CYAN, 2.2), sd * W2, Y0 + 1.42, zc, K);
      for (let z = Z0 + 1; z < Z1; z += 1.5) box(0.2, 0.1, 0.22, glow(0xffb347, 3), sd * W2, Y1 - 0.25, z, K);
      box(0.3, Y1 - Y0 + 0.2, 0.3, dkT, sd * W2, (Y0 + Y1) / 2, Z1, K);                                                        // rear door frame
      box(0.2, 0.5, 0.12, glow(0xff2a1a, 3), sd * (W2 - 0.02), Y0 + 0.5, Z1 + 0.16, K); box(0.2, 0.2, 0.12, glow(0xffb347, 3), sd * (W2 - 0.02), Y0 + 0.95, Z1 + 0.16, K);   // tail lights
      const hinge = new T.Group(); hinge.position.set(sd * W2, 0, Z1 + 0.1); hinge.rotation.y = sd * 2.0; K.add(hinge);                                                 // a door swung wide open
      box(W2 - 0.1, Y1 - Y0 - 0.2, 0.12, shell, -sd * (W2 - 0.1) / 2, (Y0 + Y1) / 2, 0, hinge); box(W2 - 0.5, 0.6, 0.14, org, -sd * (W2 - 0.1) / 2, Y0 + 1.0, 0, hinge); for (const y of [Y0 + 0.6, Y1 - 0.6]) box(0.1, 0.5, 0.2, chromeT, -sd * 0.1, y, 0, hinge);
      const lock = mesh(GEO.cylLo, chromeT, -sd * (W2 - 0.5), (Y0 + Y1) / 2, 0.1, 0.04, Y1 - Y0 - 0.6, 0.04, hinge);
      const holo = new T.Mesh(new T.PlaneGeometry(L, Y1 - Y0), holoMat(CYAN, 3, 1.6, 0.3)); holo.rotation.y = sd * Math.PI / 2; holo.position.set(sd * (W2 + 0.12), (Y0 + Y1) / 2, zc); holo.renderOrder = 4; K.add(holo); (anim.truckHolo = anim.truckHolo || []).push(holo);   // the hologram skin shimmering over the paint
      const lg = new T.Mesh(new T.PlaneGeometry(5.2, 1.5), neonText(1024, 300, (g, w, h) => { txt(g, "CASEY'S", w / 2, h * 0.36, '900 150px Arial Black, Arial', '#ffa53d', 22); txt(g, 'FARM FRESH POTATOES', w / 2, h * 0.8, '700 62px Arial', '#ffd9a8', 10); }, 1.5)); lg.rotation.y = sd * Math.PI / 2; lg.position.set(sd * (W2 + 0.16), Y1 - 1.3, zc + 0.4); K.add(lg);
      for (const z of [Z0 + 1.6, Z1 - 1.3]) { // hover pods: a thruster, a glowing ring and a cone of downwash
        mesh(GEO.cyl, dkT, sd * 1.75, Y0 - 0.3, z, 0.8, 0.6, 0.8, K); const ring = new T.Mesh(new T.TorusGeometry(0.72, 0.08, 10, 36), glow(CYAN, 3.2)); ring.rotation.x = Math.PI / 2; ring.position.set(sd * 1.75, Y0 - 0.62, z); K.add(ring);
        mesh(new T.CircleGeometry(0.66, 28), glow(0xffe2b0, 2.4), sd * 1.75, Y0 - 0.61, z, 1, 1, 1, K).rotation.x = Math.PI / 2;
        const wash = new T.Mesh(new T.CylinderGeometry(0.7, 1.7, Y0 - 0.9, 24, 1, true), holoMat(CYAN, 3, 1.4, 0.22)); wash.position.set(sd * 1.75, (Y0 - 0.6) / 2 + 0.1, z); wash.renderOrder = 4; scene.add(wash); anim.truckHolo.push(wash);
      }
    }
    box(W2 * 2 + 0.16, 0.18, L, shell, 0, Y1, zc, K); box(W2 * 2 + 0.16, 0.3, L, dkT, 0, Y0 - 0.02, zc, K); box(W2 * 2, Y1 - Y0, 0.1, inM, 0, (Y0 + Y1) / 2, Z0 + 0.4, K);   // roof, chassis, the dark inside
    for (const sd of [-1, 1]) box(0.05, Y1 - Y0 - 0.2, L - 0.5, inM, sd * (W2 - 0.1), (Y0 + Y1) / 2, zc, K); box(W2 * 2 - 0.2, 0.05, L - 0.5, inM, 0, Y0 + 0.16, zc, K);
    box(1.2, 0.08, L - 1.5, glow(0xffd9a8, 2.6), 0, Y1 - 0.14, zc, K);                                                                                                // strip light inside
    box(W2 * 2 + 0.4, 0.28, 0.4, chromeT, 0, Y0 - 0.1, Z1 + 0.25, K); box(1.6, 0.2, 0.06, glow(0xffffff, 2), 0, Y0 - 0.1, Z1 + 0.47, K);                               // bumper and plate light
    { const ramp = new T.Group(); ramp.position.set(0, Y0 + 0.12, Z1 + 0.2); ramp.rotation.x = 0.28; K.add(ramp); box(3.2, 0.1, 2.0, dkT, 0, 0, 1.0, ramp); for (const sd of [-1, 1]) box(0.12, 0.34, 2.0, org, sd * 1.6, 0.14, 1.0, ramp); for (let i = 0; i < 6; i++) { const r = mesh(GEO.cylLo, chromeT, 0, 0.09, 0.2 + i * 0.34, 0.07, 3.0, 0.07, ramp); r.rotation.z = Math.PI / 2; anim.spin.push({ m: r, spd: 5, ax: 'x' }); } }   // a roller ramp off the tailgate
    const spud = new T.MeshStandardMaterial({ color: 0xc9a56b, map: skinTex, bumpMap: skinBump, bumpScale: 2.6, roughness: 0.75 });
    for (let i = 0; i < 26; i++) { const m = new T.Mesh(GEO.body, spud); m.scale.setScalar(rand(0.55, 0.85)); m.position.set(rand(-2.1, 2.1), Y0 + 0.5 + rand(1.4) * (1 - i / 40), rand(Z0 + 1.2, Z1 - 0.6)); m.rotation.set(rand(6), rand(6), rand(6)); K.add(m); }   // the load
    // the gap in the wall it has backed through: a frame of light and a sheet of hologram
    const gate = new T.Mesh(new T.PlaneGeometry(9.6, 8.2), holoMat(CYAN, 3, 1.8, 0.5)); gate.position.set(0, 6.5, -HZ + 0.1); gate.renderOrder = 3; scene.add(gate);
    for (const [w, h, x, y] of [[10, 0.22, 0, 2.3], [10, 0.22, 0, 10.7], [0.22, 8.4, -4.9, 6.5], [0.22, 8.4, 4.9, 6.5]]) box(w, h, 0.22, glow(CYAN, 3), x, y, -HZ + 0.12);
    sign(6.4, 0.8, neonText(1024, 130, (g, w, h) => { txt(g, 'DELIVERY BAY 1 · LIVE POTATOES', w / 2, h / 2, '700 72px Arial', '#ffd9a8', 10); }, 1.5), 0, 11.5, -HZ + 0.14, 0);
  }
  // cover: armoured barricades to hide behind
  const stripe = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#10161f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b7cff'; for (let x = -64; x < w; x += 48) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 24, h); g.lineTo(x + 56, 0); g.lineTo(x + 32, 0); g.fill(); } });
  stripe.wrapS = T.RepeatWrapping;
  scene.add(anim.covers); anim.covers.position.y = -3.3; anim.covers.visible = false;
  for (const [x, z, w, d] of COVERS) {
    solid(box(w, COVER_H, d, std(0x141c2b, 0.3, 0.85), x, COVER_H / 2, z, anim.covers));
    box(w + 0.1, 0.5, d + 0.1, new T.MeshStandardMaterial({ map: stripe, roughness: 0.4, metalness: 0.6, emissiveMap: stripe, emissive: new T.Color(0x3366ff), emissiveIntensity: 0.9 }), x, 0.9, z, anim.covers);
    box(w + 0.06, 0.07, d + 0.06, neonC, x, COVER_H + 0.02, z, anim.covers); box(w + 0.16, 0.2, d + 0.16, frameM, x, 0.1, z, anim.covers);
  }
  // the shredder: a grinder pit set into the floor. The paste is pumped through a glass pipe, over the shield, into the canner
  const sx = SHRED.x, sz = SHRED.z, pitG = anim.pit = new T.Group(); pitG.position.set(PIT.x, 0, PIT.z); scene.add(pitG); refl.hide.push(pitG);
  const chromeG = isTouch ? std(0xdfe6ee, 0.1, 1) : new T.MeshPhysicalMaterial({ color: 0xdfe6ee, roughness: 0.08, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
  const steelG = isTouch ? std(0x1d2740, 0.15, 0.95) : new T.MeshPhysicalMaterial({ color: 0x1d2740, roughness: 0.12, metalness: 0.95, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5 });
  const stripeM = new T.MeshStandardMaterial({ map: stripe, roughness: 0.3, metalness: 0.6, emissiveMap: stripe, emissive: new T.Color(0xff5522), emissiveIntensity: 1.1 });
  const pwall = new T.Mesh(new T.CylinderGeometry(PIT.r, PIT.r * 0.72, 1.9, 44, 1, true), std(FRY ? 0xb4b8bc : 0x2a0c10, 0.25, FRY ? 0.95 : 0.7, { side: T.BackSide })); pwall.position.y = -0.95; pitG.add(pwall);
  anim.pitGlow = new T.Mesh(new T.CircleGeometry(PIT.r * 0.72, 36), new T.MeshBasicMaterial({ color: 0x3a0406, fog: false })); anim.pitGlow.rotation.x = -Math.PI / 2; anim.pitGlow.position.y = -1.88; pitG.add(anim.pitGlow);
  anim.pitBlood = new T.Mesh(new T.CircleGeometry(PIT.r * 0.9, 36), new T.MeshStandardMaterial({ color: FRY ? 0xd08a0e : 0x5a0408, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.92, emissive: new T.Color(FRY ? 0x6a3a00 : 0), emissiveIntensity: 0.5 })); anim.pitBlood.rotation.x = -Math.PI / 2; anim.pitBlood.position.y = -1.86; anim.pitBlood.visible = false; pitG.add(anim.pitBlood); anim.rollMat = null;
  for (const [r, tb, m, y] of [[PIT.r + 0.1, 0.13, steelG, 0.08], [PIT.r + 0.32, 0.03, glow(0xff5a22, 1.6), 0.04], [PIT.r - 0.12, 0.05, chromeG, -0.05]]) { const t = new T.Mesh(new T.TorusGeometry(r, tb, 10, 56), m); t.rotation.x = Math.PI / 2; t.position.y = y; pitG.add(t); }
  const hz2 = new T.Mesh(new T.RingGeometry(PIT.r + 0.45, PIT.r + 1.0, 56, 1), new T.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: 0.05, depthWrite: false })); hz2.rotation.x = -Math.PI / 2; hz2.position.y = 0.013; pitG.add(hz2);
  const rollMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.95, emissive: new T.Color(0xff3300), emissiveIntensity: 0.04, envMapIntensity: 1 });
  const roller = (len, rad) => { const p = [[new T.CylinderGeometry(rad, rad, len, 16), M4(0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2), 0x4a5568]]; for (let i = 0, n = Math.floor(len / 0.33); i < n; i++) for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + i * 0.5; p.push([GEO.cone, M4(-len / 2 + 0.2 + i * 0.33, Math.cos(a) * (rad + 0.08), Math.sin(a) * (rad + 0.08), 0.09, 0.28, 0.09, a + Math.PI / 2, 0, 0), 0x7d8898]); } return merge(p); };
  const bigRoll = roller(4.0, 0.42), smallRoll = roller(2.6, 0.3);
  if (FRY) { // a deep fryer instead: a vat of hot oil with a wire basket hanging in it
    anim.pitBlood.visible = true; anim.pitBlood.position.y = -0.34; const wire = std(0xc8ccd0, 0.2, 1);
    for (const [r, y] of [[PIT.r - 0.3, -0.22], [PIT.r - 0.45, -0.3], [PIT.r * 0.45, -0.3]]) { const t = new T.Mesh(new T.TorusGeometry(r, 0.035, 8, 48), wire); t.rotation.x = Math.PI / 2; t.position.y = y; pitG.add(t); }
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI; box(0.03, 0.03, (PIT.r - 0.45) * 2, wire, 0, -0.3, 0, pitG).rotation.y = a; }
    for (const sd of [-1, 1]) { box(0.07, 0.5, 0.07, wire, sd * (PIT.r - 0.3), 0.02, 0, pitG); box(0.5, 0.07, 0.07, wire, sd * (PIT.r - 0.08), 0.27, 0, pitG); }   // basket handles hooked over the rim
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; box(0.5, 0.24, 0.3, steelG, Math.cos(a) * (PIT.r + 0.42), 0.12, Math.sin(a) * (PIT.r + 0.42), pitG).rotation.y = -a; box(0.3, 0.05, 0.1, glow(0xff5a22, 3), Math.cos(a) * (PIT.r + 0.42), 0.26, Math.sin(a) * (PIT.r + 0.42), pitG).rotation.y = -a; }   // heater blocks
  } else for (const s of [-1, 1]) { // two big toothed rollers turning inward, and a second pair of cutters deeper down, set crossways
    anim.rollMat = rollMat; const r = new T.Mesh(bigRoll, rollMat); r.position.set(0, -0.42, s * 0.52); pitG.add(r); anim.rollers.push({ m: r, dir: -s });
    const r2 = new T.Mesh(smallRoll, rollMat); r2.rotation.y = Math.PI / 2; const hold = new T.Group(); hold.position.set(s * 0.4, -1.2, 0); hold.rotation.y = Math.PI / 2; const inner = new T.Mesh(smallRoll, rollMat); hold.add(inner); pitG.add(hold); anim.rollers.push({ m: inner, dir: s });
    box(0.14, 0.5, 2.9, steelG, s * 2.05, -0.3, 0, pitG);                                                                                   // bearing blocks
  }
  sign(7, 1.6, neonText(1024, 230, (g, w, h) => { txt(g, FRY ? 'FRYER' : 'SHREDDER', w / 2, h / 2, '900 150px Arial Black, Arial', '#ff7a3a', 24); }, 1.9), sx, 5.6, sz, Math.PI);
  sign(5.4, 0.7, neonText(1024, 140, (g, w, h) => { txt(g, FRY ? 'THROW POTATOES IN THE FRYER' : 'THROW HOT DOGS INTO THE PIT', w / 2, h / 2, '700 70px Arial', '#ffb38a', 10); }, 1.5), sx, 4.55, sz, Math.PI);
  // the pump that sucks the paste out of the pit
  solid(box(1.2, 1.3, 1.4, steelG, -3.2, 0.65, sz)); box(1.24, 0.3, 1.44, stripeM, -3.2, 0.95, sz); box(0.8, 0.34, 0.8, steelG, -2.55, 0.17, sz);
  anim.piston = mesh(GEO.cyl, chromeG, -3.2, 1.5, sz + 0.4, 0.14, 0.5, 0.14); mesh(GEO.cyl, steelG, -3.2, 1.36, sz + 0.4, 0.2, 0.14, 0.2);
  { const dial = new T.Mesh(new T.CircleGeometry(0.2, 24), glow(0xcfe6ff, 1.2)); dial.position.set(-3.2, 0.72, sz - 0.705); dial.rotation.y = Math.PI; scene.add(dial); anim.needle = box(0.02, 0.17, 0.01, glow(0xff2d2d, 3), -3.2, 0.72, sz - 0.71); }
  // the glass pipe: up out of the pump, over the top of the shield, and down into the canner
  anim.pipe = new T.CatmullRomCurve3((FRY ? [[-3.2, 1.3, sz - 0.25], [-3.2, 2.7, sz - 0.2], [-3.5, 3.55, sz + 0.9], [-4.6, 3.75, 14.4], [-6.1, 3.75, 16.5], [-6.95, 3.4, 18.4], [-7.05, 2.35, 19.2]] : [[-3.2, 1.3, sz - 0.25], [-3.2, 2.7, sz - 0.2], [-3.2, 3.55, sz + 0.9], [-3.05, 3.6, 14.6], [-2.6, 3.5, 16.4], [-2.5, 3.1, 17.3], [-2.5, 2.55, 17.4]]).map(p => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.3);
  const glassP = new T.Mesh(new T.TubeGeometry(anim.pipe, 72, 0.34, 22), new T.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, depthWrite: false, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02, side: T.DoubleSide })); glassP.renderOrder = 4; scene.add(glassP);
  { const edge = new T.Mesh(new T.TubeGeometry(anim.pipe, 72, 0.355, 22), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {}, vertexShader: 'varying float vF; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vF = 1.0 - abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vF; void main(){ float f = clamp(pow(clamp(vF, 0.0, 1.0), 3.0), 0.0, 1.0); gl_FragColor = vec4(vec3(0.45, 0.75, 1.0) * f * 0.5, 1.0); }' })); edge.renderOrder = 5; scene.add(edge);   // the thick rim of the glass catching the light
    const sludgeTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#b8605c'; g.fillRect(0, 0, w, w); for (let i = 0; i < 420; i++) { const r = rand(3, 13); g.fillStyle = ['#7a0a10', '#d99088', '#e8b0a4', '#94201e', '#c9746c', '#f0d8c8'][i % 6]; g.globalAlpha = rand(0.35, 0.9); g.beginPath(); g.ellipse(rand(w), rand(w), r * rand(1, 2.4), r, 0, 0, 6.3); g.fill(); } });
    sludgeTex.wrapS = sludgeTex.wrapT = T.RepeatWrapping; sludgeTex.repeat.set(7, 2);
    anim.sludge = new T.Mesh(new T.TubeGeometry(anim.pipe, 120, 0.25, 12), new T.MeshStandardMaterial({ map: sludgeTex, roughness: 0.16, metalness: 0 })); anim.sludge.visible = false; anim.sludge.frustumCulled = false; scene.add(anim.sludge); anim.sludgeTex = sludgeTex; }
  anim.pipeStain = new T.Mesh(new T.TubeGeometry(anim.pipe, 72, 0.31, 16), new T.MeshStandardMaterial({ color: FRY ? 0xe0a030 : 0x6e050b, roughness: 0.15, transparent: true, opacity: 0, depthWrite: false })); anim.pipeStain.renderOrder = 3; scene.add(anim.pipeStain);
  for (const t of [0.02, 0.2, 0.4, 0.6, 0.8, 0.98]) { // bolted flanges where the glass sections join
    const c = new T.Group(), p = anim.pipe.getPoint(t); c.position.copy(p); c.lookAt(p.clone().add(anim.pipe.getTangent(t))); scene.add(c);
    for (const dz of [-0.035, 0.035]) { const f = new T.Mesh(new T.CylinderGeometry(0.43, 0.43, 0.035, 24, 1, true), steelG); f.material.side = T.DoubleSide; f.rotation.x = Math.PI / 2; f.position.z = dz; const rg = new T.Mesh(new T.RingGeometry(0.345, 0.43, 24), steelG); rg.position.z = dz * 1.5; c.add(f, rg); }
    c.add(new T.Mesh(new T.TorusGeometry(0.36, 0.03, 8, 28), new T.MeshStandardMaterial({ color: 0x15181c, roughness: 0.7 })));   // rubber gasket
    for (let k = 0; k < 8; k++) { const b = new T.Mesh(GEO.cylLo, chromeG); b.scale.set(0.022, 0.13, 0.022); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(k / 8 * 6.283) * 0.4, Math.sin(k / 8 * 6.283) * 0.4, 0); c.add(b); }
  }
  for (const [x, z] of FRY ? [[-3.95, 13.2], [-5.1, 15.2]] : [[-3.1, 13.2], [-3.1, 15.2]]) { box(0.07, 3.3, 0.07, steelG, x, 1.65, z); box(0.5, 0.06, 0.07, steelG, x, 3.2, z); }                 // pipe stands
  anim.pasteMesh = new T.InstancedMesh(GEO.ball, isTouch ? new T.MeshStandardMaterial({ roughness: 0.2 }) : new T.MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }), 150);
  for (let i = 0; i < 150; i++) anim.pasteMesh.setColorAt(i, new T.Color(1, 1, 1)); anim.pasteMesh.count = 0; anim.pasteMesh.frustumCulled = false; scene.add(anim.pasteMesh);
  if (!FRY) {
  // the canner behind the shield: paste in the top, cans out of the side
  solid(box(1.8, 2.6, 1.7, steelG, -2.5, 1.3, 17.4)); box(1.84, 0.4, 1.74, stripeM, -2.5, 2.05, 17.4); mesh(GEO.cyl, chromeG, -2.5, 2.68, 17.4, 0.42, 0.18, 0.42);
  { const sp = mesh(GEO.cyl, chromeG, -1.45, 1.72, 17.4, 0.27, 0.5, 0.27); sp.rotation.z = Math.PI / 2; const lip = new T.Mesh(new T.TorusGeometry(0.27, 0.04, 8, 24), glow(0x2bff88, 3)); lip.rotation.y = Math.PI / 2; lip.position.set(-1.2, 1.72, 17.4); scene.add(lip);
    const gear = new T.Mesh(new T.TorusGeometry(0.34, 0.08, 6, 10), chromeG); gear.position.set(-2.5, 1.2, 17.4 - 0.87); scene.add(gear); anim.spin.push({ m: gear, spd: 1.6, ax: 'z' });
    anim.canLight = mesh(GEO.sphere, new T.MeshBasicMaterial({ color: 0x2bff88, fog: false }), -1.9, 2.75, 16.8, 0.09); }
  sign(1.5, 0.4, neonText(512, 130, (g, w, h) => { txt(g, 'CANNER', w / 2, h / 2 + 2, '900 84px Arial Black, Arial', '#2bff88', 12); }, 1.7), -2.5, 2.42, 17.4 - 0.87, Math.PI);
  } else { // the fry line behind the shield: fried potatoes drop into the crusher, a ram shoves them through the fry maker's cutting grid, and cartons of fries ride the belt across to the front of the SELL chute
    const FL = new T.Group(); FL.position.set(-7, 0, 19.2); FL.rotation.y = Math.PI / 2; scene.add(FL);   // built along its own z axis: that runs toward the chute, and its +x side faces the room
    const glassC = new T.MeshPhysicalMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0, depthWrite: false, side: T.DoubleSide, envMapIntensity: 2 });
    const fb = (w, h, d, m, x, y, z) => box(w, h, d, m, x, y, z, FL), fsign = (pw, ph, str, x, y, z, px) => { const m = new T.Mesh(new T.PlaneGeometry(pw, ph), neonText(512, 110, (g, w, h) => { txt(g, str, w / 2, h / 2 + 2, '900 74px Arial Black, Arial', '#ffa53d', 12); }, 1.7)); m.position.set(x, y, z); m.rotation.y = Math.PI / 2; FL.add(m); };
    solid(fb(1.9, 1.1, 3.0, steelG, 0, 0.55, 0.1)); fb(1.94, 0.3, 3.04, stripeM, 0, 0.8, 0.1);                                                  // the bed everything sits on
    fb(1.5, 1.3, 0.9, steelG, 0, 1.75, -0.9); for (const sd of [-1, 1]) mesh(GEO.cyl, chromeG, sd * 0.45, 1.75, -0.9, 0.16, 0.92, 0.16, FL).rotation.x = Math.PI / 2;   // hydraulic block
    const ch = fb(1.5, 1.25, 1.2, glassC, 0, 1.73, 0.16); ch.renderOrder = 4; for (const sd of [-1, 1]) for (const y of [1.12, 2.36]) fb(0.07, 0.07, 1.24, chromeG, sd * 0.75, y, 0.16);   // the glass crushing chamber
    fb(1.6, 0.08, 1.24, steelG, 0, 2.4, 0.16); mesh(GEO.cyl, chromeG, 0, 2.5, 0, 0.42, 0.2, 0.42, FL);                                            // lid, and the collar the pipe drops into
    anim.press = new T.Group(); anim.press.position.set(0, 1.73, -0.4); FL.add(anim.press); box(1.36, 1.1, 0.14, chromeG, 0, 0, 0, anim.press); for (const [x, y] of [[-0.4, 0.3], [0.4, 0.3], [-0.4, -0.3], [0.4, -0.3]]) box(0.22, 0.22, 0.06, steelG, x, y, 0.1, anim.press);
    { const rod = mesh(GEO.cyl, chromeG, 0, 0, -0.6, 0.09, 1.2, 0.09, anim.press); rod.rotation.x = Math.PI / 2; }
    fb(1.9, 1.7, 0.4, steelG, 0, 1.9, 0.98); fb(1.94, 0.22, 0.44, stripeM, 0, 2.64, 0.98);                                                        // the fry maker: a frame holding a grid of blades
    { const bars = []; for (let k = -4; k <= 4; k++) bars.push([GEO.box, M4(k * 0.15, 1.73, 0.98, 0.018, 1.2, 0.42), 0xe6ebf0], [GEO.box, M4(0, 1.73 + k * 0.135, 0.98, 1.36, 0.018, 0.42), 0xe6ebf0]); FL.add(new T.Mesh(merge(bars), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 1 })));
      fb(1.36, 1.2, 0.02, new T.MeshBasicMaterial({ color: 0x0a0806 }), 0, 1.73, 0.9); }
    { const st = []; for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) if ((i * 7 + j * 3) % 5) st.push([GEO.box, M4((i + 0.5) * 0.15 + rand(-0.01, 0.01), 1.73 + (j + 0.5) * 0.135, 0.5, 0.1, 0.09, 1, 0, 0, 0), (i + j) % 3 ? 0xf2c84a : 0xe8b030]);
      anim.fryOut = new T.Mesh(merge(st), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); anim.fryOut.position.z = 1.18; anim.fryOut.scale.z = 0.01; FL.add(anim.fryOut); }   // fries squeezing out of the grid
    fb(1.7, 0.5, 0.45, steelG, 0, 1.25, 1.38); fb(1.5, 0.04, 0.5, chromeG, 0, 1.14, 1.42).rotation.x = 0.35;                                     // chute onto the belt
    anim.canLight = mesh(GEO.sphere, new T.MeshBasicMaterial({ color: 0x2bff88, fog: false }), 0.7, 2.86, 0.98, 0.09, 0.09, 0.09, FL);
    fsign(1.5, 0.34, 'CRUSHER', 0.96, 0.32, -0.2); fsign(1.5, 0.34, 'FRY MAKER', 0.0, 3.0, 0.9);
    // the belt: 4.4 m of it, wide and clear, ending in front of the chute
    const bl = FBELT.x1 - FBELT.x0, zc = 1.6 + bl / 2, dk = std(0x141c2b, 0.3, 0.85), fr = std(0x0e1522, 0.25, 0.9);
    anim.fbeltTex = canvasTex(128, 128, (g) => { g.fillStyle = '#16181c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#3a3e46'; g.lineWidth = 9; for (let y = -20; y < 150; y += 42) { g.beginPath(); g.moveTo(8, y); g.lineTo(64, y + 30); g.lineTo(120, y); g.stroke(); } g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, 5, 128); g.fillRect(123, 0, 5, 128); });
    anim.fbeltTex.wrapS = anim.fbeltTex.wrapT = T.RepeatWrapping; anim.fbeltTex.repeat.set(1, bl / 1.4);
    solid(fb(1.9, 0.16, bl, fr, 0, 0.9, zc)); const top = new T.Mesh(new T.PlaneGeometry(1.66, bl), new T.MeshStandardMaterial({ map: anim.fbeltTex, roughness: 0.75 })); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.985, zc); top.receiveShadow = true; FL.add(top);
    for (const sd of [-1, 1]) { fb(0.1, 0.24, bl, dk, sd * 0.9, 1.06, zc); fb(0.04, 0.04, bl, neonC, sd * 0.9, 1.2, zc); for (let z = 1.9; z < 1.6 + bl; z += 1.3) fb(0.14, 0.86, 0.14, fr, sd * 0.8, 0.43, z); }
    for (const z of [1.6, 1.6 + bl]) mesh(GEO.cylLo, std(0x8a96a8, 0.25, 0.95), 0, 0.9, z, 0.13, 1.8, 0.13, FL).rotation.z = Math.PI / 2;
    fb(0.55, 0.6, 0.7, dk, -1.3, 0.7, 2.2); fb(0.08, 0.08, 0.08, glow(0x2bff88, 4), -1.3, 1.04, 2.2);                                             // the motor
    { const pad = new T.Mesh(new T.RingGeometry(0.7, 0.85, 40), new T.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0.2, 0.014, 19.2); scene.add(pad); }   // a painted ring where the fries land
  }
  // the sell zone under the bridge: portal + energy shield
  const zw = ZONE.x1 - ZONE.x0, zd = ZONE.z1 - ZONE.z0, zh = BAL_H - 0.5;
  const zs = (w, x, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, zh), holoMat(CYAN, 3, 2.2, 1)); m.position.set(x, zh / 2, z); m.rotation.y = ry; m.renderOrder = 4; scene.add(m); anim.zoneShields.push(m); };
  zs(zw, 0, ZONE.z0, 0); zs(zd, ZONE.x0, (ZONE.z0 + ZONE.z1) / 2, Math.PI / 2); zs(zd, ZONE.x1, (ZONE.z0 + ZONE.z1) / 2, Math.PI / 2);
  for (const x of [ZONE.x0, ZONE.x1]) { box(0.3, zh, 0.3, darkM, x, zh / 2, ZONE.z0); box(0.34, zh, 0.1, neonC, x, zh / 2, ZONE.z0 - 0.16); }
  for (const z of [18.5, 21.5]) box(zw - 2, 0.1, 0.6, glow(0xcfe6ff, 2.4), 0, BAL_H - 0.56, z);
  const hz = HZ - 0.06, face = m => { m.rotation.y = Math.PI; return m; };
  { // the SELL chute: a huge polished funnel, tipped back at an angle, swallowing cans
    const g = new T.Group(), R = HOLE.r; g.position.set(HOLE.x, HOLE.y, HOLE.z); g.rotation.set(HOLE.tilt, Math.PI, 0); scene.add(g);
    const gloss = isTouch ? std(FRY ? 0x26221e : 0x0a1a3a, 0.08, 0.9) : new T.MeshPhysicalMaterial({ color: FRY ? 0x26221e : 0x0a1a3a, roughness: 0.05, metalness: 0.9, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2 });
    const inner = gloss.clone(); inner.side = T.DoubleSide; inner.color.set(FRY ? 0x4a2208 : 0x10306a); inner.emissive = new T.Color(FRY ? 0x5a2400 : 0x0a2a66); inner.emissiveIntensity = FRY ? 0.25 : 0.35;
    const fun = new T.Mesh(new T.LatheGeometry([[R, 0], [R * 0.93, -0.3], [R * 0.76, -0.9], [R * 0.56, -1.6], [R * 0.42, -2.2], [R * 0.36, -2.8]].map(p => new T.Vector2(p[0], p[1])), 64), inner); fun.rotation.x = Math.PI / 2; g.add(fun);   // the mirror-smooth throat
    const drum = new T.Mesh(new T.CylinderGeometry(R + 0.34, R + 0.34, 3.4, 56, 1, true), gloss); drum.rotation.x = Math.PI / 2; drum.position.z = -1.55; g.add(drum);
    const back = new T.Mesh(new T.CircleGeometry(R + 0.34, 56), new T.MeshBasicMaterial({ color: 0x000103, side: T.DoubleSide })); back.position.z = -3.25; g.add(back);
    const lipR = new T.Mesh(new T.RingGeometry(R - 0.02, R + 0.36, 64), gloss); lipR.position.z = 0.15; g.add(lipR);
    for (const [r, tb, m, z] of [[R + 0.17, 0.3, gloss, 0.12], [R - 0.12, 0.04, glow(CYAN, 1.5), 0.2], [R + 0.56, 0.03, glow(BLUE, 1.6), 0.05]]) { const t = new T.Mesh(new T.TorusGeometry(r, tb, 14, 72), m); t.position.z = z; g.add(t); }
    const throat = new T.Mesh(new T.CircleGeometry(R * 0.37, 40), new T.MeshBasicMaterial({ color: 0x000103 })); throat.position.z = -2.78; g.add(throat);
    const sw = new T.Mesh(new T.CircleGeometry(R * 0.36, 40), holoMat(BLUE, 1, 3.2)); sw.position.z = -2.74; g.add(sw);
    for (const [r, z, spd] of [[R * 0.84, -0.62, 0.5], [R * 0.62, -1.4, -0.8], [R * 0.45, -2.1, 1.2]]) { const rg = new T.Mesh(new T.TorusGeometry(r, 0.028, 6, 56, 4.4), glow(CYAN, 2.2)); rg.position.z = z; g.add(rg); anim.spin.push({ m: rg, spd, ax: 'z' }); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = new T.Mesh(GEO.ball, chromeG); b.scale.setScalar(0.1); b.position.set(Math.cos(a) * (R + 0.17), Math.sin(a) * (R + 0.17), 0.42); g.add(b); }
    const sg = new T.Mesh(new T.PlaneGeometry(5, 1.02), neonText(512, 100, (g2, w, h) => { txt(g2, 'SELL', w / 2, h / 2 + 2, '900 88px Arial Black, Arial', '#3df2ff', 14); }, 1.9)); sg.position.set(0, R + 0.78, 0.6); sg.rotation.x = HOLE.tilt; g.add(sg);
    for (const sx of [-1, 1]) { const leg = box(0.5, 2.4, 0.5, steelG, sx * (R + 0.1), 1.2, HOLE.z - 1.1); leg.rotation.x = -0.25; }   // struts propping it up
  }
  anim.signLocked = sign(9, 1.3, neonText(1024, 150, (g, w, h) => { txt(g, 'SELL ZONE  LOCKED', w / 2, h / 2, '900 86px Arial Black, Arial', '#ff2d5e', 14); }, 2), 0, BAL_H + 2.2, ZONE.z0 - 0.3, Math.PI);
  anim.signOpen = sign(9, 1.3, neonText(1024, 150, (g, w, h) => { txt(g, 'SELL ZONE  OPEN', w / 2, h / 2, '900 86px Arial Black, Arial', '#3df2ff', 14); }, 2), 0, BAL_H + 2.2, ZONE.z0 - 0.3, Math.PI);
  // the exit, upstairs on the bridge: a heavy blast door. Pay here to leave
  const dz = HZ - 0.46, dy = BAL_H + 2.3, steelD = std(0x1a2436, 0.28, 0.92), chromeD = std(0xdfe6ee, 0.12, 1), plateD = std(0x24324c, 0.3, 0.9);
  const hazD = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc21a'; for (let x = -64; x < w; x += 48) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 24, h); g.lineTo(x + 56, 0); g.lineTo(x + 32, 0); g.fill(); } });
  hazD.wrapS = hazD.wrapT = T.RepeatWrapping;
  const hazM = rp => { const t = hazD.clone(); t.needsUpdate = true; t.repeat.set(rp, 1); return new T.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.4, emissiveMap: t, emissive: new T.Color(0x6a4a00), emissiveIntensity: 1 }); };
  box(7.4, 6.4, 0.5, std(0x0c121d, 0.3, 0.9), 0, BAL_H + 3.2, HZ - 0.25); box(4.4, 4.6, 0.05, glow(0xff1a1a, 2.6), 0, dy, HZ - 0.36);                       // bulkhead and the red glow behind the doors
  box(5.6, 0.5, 0.5, hazM(5), 0, BAL_H + 4.95, HZ - 0.6); for (const s of [-1, 1]) box(0.5, 4.7, 0.5, hazM(4), s * 2.55, dy, HZ - 0.6).rotation.z = 0; // hazard-striped frame
  for (const s of [-1, 1]) {
    box(0.1, 5.2, 0.1, glow(0xff2d5e, 3), s * 2.95, BAL_H + 2.6, HZ - 0.55);
    mesh(GEO.cylLo, steelD, s * 3.3, BAL_H + 2.3, HZ - 0.7, 0.16, 4.2, 0.16); mesh(GEO.cylLo, chromeD, s * 3.3, BAL_H + 3.6, HZ - 0.7, 0.09, 2.2, 0.09);  // hydraulic rams
    for (const y of [0.3, 4.3]) mesh(GEO.cyl, steelD, s * 3.3, BAL_H + y, HZ - 0.7, 0.24, 0.3, 0.24);
    mesh(GEO.cyl, steelD, s * 2.6, BAL_H + 5.75, HZ - 0.75, 0.2, 0.2, 0.2); const bc = mesh(GEO.sphere, glow(0xff7a1a, 3.5), s * 2.6, BAL_H + 5.98, HZ - 0.75, 0.17); anim.bob.push({ m: bc, y: BAL_H + 5.98, ph: s });   // warning beacons
    for (let i = 0; i < 6; i++) mesh(GEO.ball, chromeD, s * 3.55, BAL_H + 0.5 + i * 1.05, HZ - 0.52, 0.06);                                              // bolts
  }
  anim.doorL = box(2.2, 4.6, 0.16, steelD, -1.1, dy, dz); anim.doorR = box(2.2, 4.6, 0.16, steelD, 1.1, dy, dz);
  for (const [dr, sx] of [[anim.doorL, 0.48], [anim.doorR, -0.48]]) { // (children use fractions of the door's own size)
    box(0.03, 1, 0.3, glow(0xff2d5e, 3), sx, 0, -0.3, dr);                                                                                               // glowing seam
    for (const y of [0.27, -0.27]) box(0.74, 0.34, 0.3, plateD, -sx * 0.06, y, -0.45, dr);                                                               // inset armour plates
    box(0.42, 0.06, 0.3, glow(0xff3a2a, 1.8), -sx * 0.06, 0.3, -0.64, dr); box(0.5, 0.09, 0.3, steelD, -sx * 0.06, 0.3, -0.6, dr);                       // a slit window
    box(0.05, 0.3, 0.7, chromeD, sx * 0.7, -0.03, -0.8, dr);                                                                                             // handle
    box(0.8, 0.035, 0.3, hazM(3), -sx * 0.06, -0.47, -0.5, dr);                                                                                          // kick stripe
    for (const x of [-0.42, 0.42]) for (const y of [-0.45, -0.02, 0.45]) mesh(GEO.ball, chromeD, x, y, -0.6, 0.026, 0.012, 0.36, dr);                     // rivets
  }
  const fl = new T.Mesh(new T.PlaneGeometry(6, 1.2), hazM(5)); fl.rotation.x = -Math.PI / 2; fl.position.set(0, BAL_H + 0.012, HZ - 1.6); scene.add(fl);
  sign(3.4, 1.0, neonText(512, 150, (g, w, h) => { txt(g, 'EXIT', w / 2, h / 2 + 2, '900 120px Arial Black, Arial', '#ff2d5e', 16); }, 2), 0, BAL_H + 9.0, HZ - 0.5, Math.PI);
  sign(11.5, 1.15, neonText(2048, 200, (g, w, h) => { txt(g, FRY ? 'STAFF EXIT · LOCKED DURING SHIFTS' : 'PAY OFF YOUR DEBT OF $200,000 TO ESCAPE', w / 2, h / 2 + 2, '900 86px Arial Black, Arial', '#ffd23c', 14); }, 1.8), 0, BAL_H + 7.75, HZ - 0.5, Math.PI);
  sign(7.4, 0.85, neonText(1024, 120, (g, w, h) => { txt(g, FRY ? 'YOUR SHIFT IS NOT OVER' : 'SOMETHING GUARDS THE DOOR', w / 2, h / 2 + 2, '900 62px Arial Black, Arial', '#ff2d2d', 12); }, 1.9), 0, BAL_H + 6.75, HZ - 0.5, Math.PI);
  box(0.6, 1.3, 0.5, std(0x0c121d, 0.3, 0.9), 4.3, BAL_H + 0.65, HZ - 1.2);                                                                              // pay terminal
  sign(0.5, 0.36, neonText(256, 180, (g, w, h) => { g.fillStyle = 'rgba(255,194,26,.18)'; g.fillRect(0, 0, w, h); txt(g, 'PAY', w / 2, 60, '900 60px Arial', '#ffd23c', 8); txt(g, '$200,000', w / 2, 130, '900 46px Arial', '#ffd23c', 8); }, 1.8), 4.3, BAL_H + 1.05, HZ - 1.46, Math.PI);
  // floating holo screens
  const lines = [FRY ? ["CASEY'S FRY FACTORY", 'FRY OUTPUT  98.2%', 'FRYER LINE  ONLINE'] : ['FACILITY 7', 'HOT DOG OUTPUT  99.7%', 'CANNING LINE  ONLINE'], FRY ? ['WORKER STATUS', 'CONTRACT SIGNED', 'DEBT  $ 0'] : ['WORKER STATUS', 'DEBT REMAINING', '$ 200,000'], ['CAUTION', 'LIVE PRODUCT', 'KEEP HANDS CLEAR'], ['SECTOR B', 'SEALED', 'AUTHORISED STAFF ONLY']];
  [[-22, 12, -HZ + 0.2, 0], [22, 12, -HZ + 0.2, 0], [-16, 4.6, -HZ + 0.2, 0], [26, 12.5, HZ - 0.2, Math.PI]].forEach(([x, y, z, ry], i) => {
    const m = sign(7, 3.5, neonText(512, 256, (g, w, h) => {
      g.fillStyle = 'rgba(27,124,255,.14)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3df2ff'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      txt(g, lines[i][0], w / 2, 56, '900 46px Arial', '#3df2ff', 10); txt(g, lines[i][1], w / 2, 132, '700 32px Arial', '#8fc7ff', 6); txt(g, lines[i][2], w / 2, 196, '700 32px Arial', '#8fc7ff', 6);
      for (let y2 = 0; y2 < h; y2 += 6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y2, w, 2); }
    }, 1.4), x, y, z, ry);
    anim.bob.push({ m, y, ph: i * 2 });
  });
  // ---- things that change as the facility gets run down (stage 0 = brand new, +1 after each boss) ----
  const edgePoint = () => { const r = Math.random(); return r < 0.3 ? [-34, rand(-19, 15), 1, 0] : r < 0.6 ? [34, rand(-19, 15), -1, 0] : [rand(-33, 33), 16, 0, -1]; };
  const greens = [0x1f7a3a, 0x2a9a4a, 0x176a2e, 0x38b05a, 0x145a2a];
  for (let st = 0; st <= 8; st++) {
    const g = new T.Group(), vines = [], tips = [];
    for (let i = 0, n = st ? 16 : 12; i < n; i++) { // hanging plants
      const [x, z, ox, oz] = edgePoint(), L = rand(1.2, 3 + st * 0.7), pts = [], top = BAL_H + (Math.random() < 0.5 ? 1.1 : -0.3), wob = rand(6.28);
      for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(new T.Vector3(x + ox * (0.12 + Math.sin(t * 3) * 0.25) + Math.sin(wob + t * 4) * 0.12, top - t * L + (k === 1 ? 0.1 : 0), z + oz * (0.12 + Math.sin(t * 3) * 0.25) + Math.cos(wob + t * 5) * 0.12)); }
      const curve = new T.CatmullRomCurve3(pts);
      vines.push([new T.TubeGeometry(curve, 12, 0.03, 5), new T.Matrix4(), greens[i % 5]]);
      for (let k = 1; k <= 9; k++) { const p = curve.getPoint(k / 9.3); vines.push([GEO.ball, M4(p.x + rand(-0.12, 0.12), p.y, p.z + rand(-0.12, 0.12), rand(0.1, 0.2), 0.03, rand(0.07, 0.12), rand(-0.6, 0.6), rand(6.28), rand(-0.6, 0.6)), greens[(i + k) % 5]]); }
      const e = pts[6]; tips.push([GEO.ball, M4(e.x, e.y - 0.05, e.z, 0.05), 0xffffff]);
    }
    g.add(new T.Mesh(merge(vines), leafMat), new T.Mesh(merge(tips), glow(0x5affc0, 2)));
    if (st) { // grime, cracks and knocked-over junk
      const grime = canvasTex(256, 256, (c, w) => {
        for (let i = 0; i < 26; i++) { const x = rand(40, w - 40), y = rand(40, w - 40), r = rand(10, 46), gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,' + rand(0.4, 0.8) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
        c.strokeStyle = 'rgba(0,0,0,.9)'; c.lineWidth = 2;
        for (let i = 0; i < 5; i++) { let x = rand(40, w - 40), y = rand(40, w - 40); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rand(-26, 26); y += rand(-26, 26); c.lineTo(clamp(x, 30, w - 30), clamp(y, 30, w - 30)); } c.stroke(); }
      });
      const gm = new T.MeshBasicMaterial({ map: grime, transparent: true, depthWrite: false, opacity: 0.85 });
      for (let i = 0; i < 9; i++) { const p = new T.Mesh(new T.PlaneGeometry(1, 1), gm), s = rand(6, 13); p.rotation.x = -Math.PI / 2; p.rotation.z = rand(6.28); p.scale.set(s, s, 1); p.position.set(rand(-40, 40), 0.012 + st * 0.002 + i * 0.0004, rand(-22, 14)); g.add(p); }
      for (let i = 0; i < 4; i++) { const p = new T.Mesh(new T.PlaneGeometry(1, 1), gm), s = rand(6, 10); p.scale.set(s, s, 1); p.position.set(rand(-30, 30), rand(4, 16), -HZ + 0.06 + st * 0.004); g.add(p); }
      for (let i = 0; i < 3; i++) { const s = rand(0.7, 1.5), x = (Math.random() < 0.5 ? -1 : 1) * rand(36, 42), b = box(s, s, s, std(0x121b2b, 0.5, 0.7), x, s * 0.42, rand(-12, 12), g); b.rotation.set(rand(-0.4, 0.4), rand(6.28), rand(-0.4, 0.4)); }
      const cable = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(rand(-30, 30), WALL_H, rand(-14, 8)), new T.Vector3(rand(-30, 30), WALL_H - rand(4, 9), rand(-14, 8)), new T.Vector3(rand(-30, 30), WALL_H - rand(2, 5), rand(-14, 8))]), 16, 0.06, 5), std(0x0a0d12, 0.7, 0.2));
      g.add(cable);
    }
    if (st) { // broken glass, stains on the ceiling, residue on the floor, and creepers that spread with every stage
      const shards = [];
      for (let c = 0; c < 2; c++) {
        const [x, z, ox, oz] = edgePoint(), bx = x + ox * rand(0.8, 2.2), bz = z + oz * rand(0.8, 2.2);
        for (let i = 0; i < 18; i++) shards.push([GEO.cone, M4(bx + rand(-1.5, 1.5), 0.03, bz + rand(-1.5, 1.5), rand(0.08, 0.3), 0.02, rand(0.05, 0.2), 0, rand(6.28), 0), 0xcfeaff]);
        for (let i = 0; i < 4; i++) shards.push([GEO.cone, M4(x + (ox ? 0 : rand(-0.5, 0.5)), BAL_H + rand(0.25, 0.95), z + (oz ? 0 : rand(-0.5, 0.5)), 0.2, rand(0.3, 0.6), 0.015, 0, ox ? Math.PI / 2 : 0, rand(-2.6, 2.6)), 0x05080c]);   // a jagged hole punched in the railing glass
      }
      g.add(new T.Mesh(merge(shards), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.75 })));
      const stain = new T.MeshBasicMaterial({ color: 0x030405, transparent: true, opacity: 0.6, depthWrite: false });
      for (let i = 0; i < 6; i++) { const p = new T.Mesh(new T.CircleGeometry(1, 14), stain), s2 = rand(1.5, 4.5); p.rotation.x = Math.PI / 2; p.scale.set(s2, s2 * rand(0.5, 1), 1); p.position.set(rand(-40, 40), WALL_H - 0.02 - st * 0.002, rand(-22, 22)); g.add(p); }
      for (let i = 0; i < 6; i++) { const p = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshStandardMaterial({ color: i % 2 ? 0x10180a : 0x0e0a05, roughness: 0.85, envMapIntensity: 0.1, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })), s2 = rand(0.8, 2.6); p.rotation.x = -Math.PI / 2; p.scale.set(s2, s2 * rand(0.5, 1), 1); p.position.set(rand(-40, 40), 0.014, rand(-22, 14)); g.add(p); }
      const cv = [];
      for (let i = 0, n = st * 3; i < n; i++) {
        const onWall = Math.random() < 0.5, x = rand(-40, 40), z = onWall ? (Math.random() < 0.5 ? -1 : 1) * (HZ - 0.15) : rand(-20, 14), L = rand(3, 5 + st * 1.2), pts = [], wob = rand(6.28), top = onWall ? rand(12, WALL_H) : WALL_H;
        for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(new T.Vector3(x + Math.sin(wob + t * 5) * 0.3, top - t * L, z + (onWall ? 0 : Math.cos(wob + t * 4) * 0.3))); }
        const curve = new T.CatmullRomCurve3(pts); cv.push([new T.TubeGeometry(curve, 12, 0.045, 5), new T.Matrix4(), greens[i % 5]]);
        for (let k = 1; k <= 10; k++) { const p = curve.getPoint(k / 10.3); cv.push([GEO.ball, M4(p.x + rand(-0.2, 0.2), p.y, p.z + rand(-0.15, 0.15), rand(0.14, 0.3), 0.04, rand(0.1, 0.18), rand(-0.6, 0.6), rand(6.28), rand(-0.6, 0.6)), greens[(i + k) % 5]]); }
      }
      g.add(new T.Mesh(merge(cv), leafMat));
    }
    g.visible = false; scene.add(g); anim.stage.push(g);
  }
  THEME = false;
})();
// everything built so far is the main facility; group it so other rooms can swap in
const mainWorld = new T.Group();
for (const o of scene.children.slice(worldStart)) mainWorld.add(o);
scene.add(mainWorld);
const blobLight = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 63); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
(function dressRoom() { // extra atmosphere and hardware for the main facility
  THEME = FRY;
  if (FRY) { // things only the fry factory has: sacks and crates of potatoes, heat lamps, painted lanes on the floor
    const D = mainWorld, burlap = new T.MeshStandardMaterial({ color: 0xb8956a, roughness: 0.95, map: canvasTex(64, 64, (g) => { g.fillStyle = '#d8c4a0'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(90,60,30,.35)'; for (let i = 0; i < 64; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }) });
    const woodT = canvasTex(128, 128, (g) => { g.fillStyle = '#a8763e'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#9a6a36' : '#b07e44'; g.fillRect(0, i * 32 + 2, 128, 28); } g.fillStyle = '#6a4420'; g.fillRect(0, 0, 10, 128); g.fillRect(118, 0, 10, 128); g.fillStyle = 'rgba(40,20,5,.5)'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillText("CASEY'S", 64, 74, 96); });
    const wood = new T.MeshStandardMaterial({ map: woodT, roughness: 0.8 }), spud = new T.MeshStandardMaterial({ color: 0xc9a56b, map: skinTex, roughness: 0.78 });
    for (const [x, z, ry] of PILES) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; D.add(g);
      for (const [cx, cy, cz, q] of [[-0.8, 0.6, -0.5, 1.2], [0.55, 0.55, -0.6, 1.1], [-0.6, 1.7, -0.55, 1.0]]) { const c = box(q, q, q, wood, cx, cy, cz, g); c.rotation.y = rand(-0.15, 0.15); c.castShadow = true; }
      for (let k = 0; k < 6; k++) { const m = new T.Mesh(GEO.body, spud); m.scale.setScalar(rand(0.28, 0.4)); m.position.set(0.55 + rand(-0.35, 0.35), 1.2 + rand(0.12), -0.6 + rand(-0.35, 0.35)); m.rotation.set(rand(6), rand(6), rand(6)); g.add(m); }
      for (let k = 0; k < 7; k++) { const sk = mesh(GEO.sphere, burlap, -0.9 + (k % 3) * 0.75 + (k > 2 ? 0.35 : 0) + (k > 4 ? 0.3 : 0), 0.22 + (k > 2 ? 0.38 : 0) + (k > 4 ? 0.36 : 0), 0.75 + rand(-0.08, 0.08), 0.52, 0.24, 0.36, g); sk.rotation.y = rand(-0.3, 0.3); sk.castShadow = true; } }
    for (let i = 0; i < 6; i++) { const x = -20 + i * 8; box(0.04, 6.5, 0.04, std(0x1c1c1f, 0.5, 0.5), x, WALL_H - 3.25, -4, D); const shade = new T.Mesh(new T.ConeGeometry(0.95, 0.75, 24, 1, true), std(0xf2f2ee, 0.3, 0.4, { side: T.DoubleSide })); shade.position.set(x, WALL_H - 6.6, -4); D.add(shade);
      mesh(GEO.sphere, glow(0xff8a2a, 2.6), x, WALL_H - 6.85, -4, 0.3, 0.2, 0.3, D); }                                                                                                    // a row of orange heat lamps
    const paint = [], lane = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    for (const sx of [-1, 1]) for (let z = -15; z < 7.5; z += 2.2) paint.push([GEO.box, M4(sx * 4.2, 0.012, z, 0.22, 0.004, 1.3), 0xff7a1a]);                                            // dashed lanes from the delivery bay to the fryer
    for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) paint.push([GEO.box, M4(sx * 0.42, 0.012, 4.2 + k * 1.3, 0.2, 0.004, 1.0, 0, sx * 0.7, 0), 0xff7a1a]);                          // chevrons pointing at it
    D.add(new T.Mesh(merge(paint), lane));
  }
  { const dirt = canvasTex(1024, 512, (g, w, h) => { for (let i = 0; i < 150; i++) { const x = rand(w), y = rand(h), r = rand(30, 150), gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,' + rand(0.12, 0.42) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(0,0,0,' + rand(0.1, 0.3) + ')'; g.lineWidth = rand(2, 7); const x = rand(w), y = rand(h); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rand(-90, 90), y + rand(-50, 50), x + rand(-140, 140), y + rand(-70, 70), x + rand(-200, 200), y + rand(-90, 90)); g.stroke(); } });
    const m = new T.Mesh(new T.PlaneGeometry(HX * 2, HZ * 2), new T.MeshBasicMaterial({ map: dirt, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; mainWorld.add(m); }   // grime and tyre marks so no two plates look alike
  const W = mainWorld, metal = std(0x141c2b, 0.3, 0.9), pipeM = std(0x2a3446, 0.22, 0.95);
  const shaftMat = new T.ShaderMaterial({ uniforms: { t: TIME }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float t; varying vec2 vUv; void main(){ float h = clamp(vUv.y, 0., 1.); float a = h * sqrt(h) * smoothstep(0., .12, h) * (.085 + .015 * sin(vUv.x * 40. + t * .6)); gl_FragColor = vec4(vec3(.55, .78, 1.) * 1.4, a); }' });
  for (const b of anim.bars) { // soft shafts of light under every working ceiling lamp
    if (Math.abs(b.m.position.x) > HX) continue;
    const c = new T.Mesh(new T.CylinderGeometry(0.5, 3.4, WALL_H - 2.5, 14, 1, true), shaftMat); c.scale.z = 2.3; c.position.set(b.m.position.x, (WALL_H - 2.5) / 2 + 2.25, b.m.position.z); c.renderOrder = 6; W.add(c); b.cone = c;   // (the shaft stops well above the floor)
    const pl = new T.Mesh(new T.PlaneGeometry(9, 17), new T.MeshBasicMaterial({ map: blobLight, transparent: true, opacity: 0.015, blending: T.AdditiveBlending, depthWrite: false, color: 0x9fc4ff, fog: false })); pl.rotation.x = -Math.PI / 2; pl.position.set(b.m.position.x, 0.02, b.m.position.z); pl.renderOrder = 4; W.add(pl); b.pool = pl;   // the pool of light it throws on the floor
  }
  const mistTex = canvasTex(256, 256, (g, w) => { for (let i = 0; i < 46; i++) { const x = rand(w), y = rand(w), r = rand(30, 90), gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,' + rand(0.1, 0.3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) g.fillRect(x - r + ox, y - r + oy, 2 * r, 2 * r); } });
  anim.mist = [];
  for (const [y, rp, op] of [[0.35, 5, 0.032], [0.95, 3, 0.022]]) { // ground mist drifting across the floor
    const t = mistTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rp * 1.6, rp);
    const m = new T.Mesh(new T.PlaneGeometry(HX * 2, HZ * 2), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, color: 0x2f66ff, fog: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 5; W.add(m); anim.mist.push(t);
  }
  { const pt = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
    anim.puffs = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + rand(0.4), r = rand(1.5, 8), sp = new T.Sprite(new T.SpriteMaterial({ map: pt, transparent: true, opacity: rand(0.07, 0.13), blending: T.AdditiveBlending, depthWrite: false, color: 0x86aaff, fog: false })); sp.scale.set(rand(6, 11), rand(3, 5), 1); sp.position.set(TUBE.x + Math.cos(a) * r, rand(0.7, 2.6), TUBE.z + 2.5 + Math.sin(a) * r * 0.8); sp.renderOrder = 6; W.add(sp); refl.hide.push(sp); anim.puffs.push({ m: sp, x: sp.position.x, y: sp.position.y, ph: rand(6.28) }); } }
  { const fade = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#999'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
    for (const [dy, op, sz] of [[0.3, 0.2, 26], [1.0, 0.16, 22], [2.0, 0.11, 18], [3.4, 0.07, 14]]) { // cold mist rolling off the hot dog tube
      const t = mistTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(sz / 11, sz / 11);
      const m = new T.Mesh(new T.PlaneGeometry(sz, sz), new T.MeshBasicMaterial({ map: t, alphaMap: fade, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, color: 0x8fb4ff, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(TUBE.x, dy, TUBE.z + 3); m.renderOrder = 5; W.add(m); anim.mist.push(t); refl.hide.push(m);
    } }
  for (const [w, d, x, z] of [[10, HZ * 2, -39, 0], [10, HZ * 2, 39, 0], [68, 10, 0, 21]]) for (const [dy, op] of [[0.4, 0.075], [1.2, 0.05], [2.2, 0.03]]) { // a thin haze hanging over the balcony
    const t = mistTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / 13, d / 13);
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, color: 0x7fa8ff, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, BAL_H + dy, z); m.renderOrder = 5; W.add(m); anim.mist.push(t); refl.hide.push(m);
  }
  if (FRY) { // the roof is lost in a bank of warm fog
    const N = isTouch ? 5 : 8;
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1), y = BAL_H + 5 + k * (WALL_H - BAL_H - 6.5), t = mistTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3 + (i % 3), 2 + (i % 2)); t.offset.set(rand(1), rand(1));
      const m = new T.Mesh(new T.PlaneGeometry(OUT_X * 2, HZ * 2), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.2 + 0.5 * k, depthWrite: false, side: T.DoubleSide, color: new T.Color().setRGB(0.5 - 0.2 * k, 0.43 - 0.18 * k, 0.36 - 0.16 * k), fog: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 5; scene.add(m); anim.mist.push(t); refl.hide.push(m); (anim.roofFog = anim.roofFog || []).push(m);
    }
  }
  for (const s of [-1, 1]) { // pipe runs along the long walls, ducts across the ceiling
    for (const [y, r] of [[17.2, 0.28], [17.9, 0.2], [18.5, 0.34]]) { const p = mesh(GEO.cylLo, pipeM, 0, y, s * (HZ - 0.5 - r), r, HX * 2, r, W); p.rotation.z = Math.PI / 2; }
    for (let x = -40; x <= 40; x += 10) box(0.3, 1.9, 0.5, metal, x, 17.9, s * (HZ - 0.3), W);
    const d = box(HX * 2, 1.2, 2.2, metal, 0, WALL_H - 1.5, s * 8, W); for (let x = -36; x <= 36; x += 12) box(2.4, 0.06, 1.2, glow(BLUE, 1.6), x, WALL_H - 2.13, s * 8, W);
  }
  anim.fans = [];
  for (const x of [-30, 30]) { // big extractor fans on the back wall
    const hub = new T.Group(); hub.position.set(x, 15.2, -HZ + 0.5); W.add(hub);
    mesh(new T.CircleGeometry(1.9, 32), glow(0x1b4cff, 0.9), x, 15.2, -HZ + 0.12, 1, 1, 1, W);
    const fr = new T.Mesh(new T.TorusGeometry(2, 0.16, 8, 32), metal); fr.position.set(x, 15.2, -HZ + 0.5); W.add(fr);
    for (let i = 0; i < 5; i++) { const bl = box(0.5, 1.8, 0.06, std(0x0c111b, 0.4, 0.8), 0, 0, 0, hub); bl.rotation.z = i / 5 * 6.283; bl.position.set(-Math.sin(bl.rotation.z) * 0.95, Math.cos(bl.rotation.z) * 0.95, 0); bl.rotation.y = 0.5; }
    mesh(GEO.cyl, metal, 0, 0, 0, 0.3, 0.3, 0.3, hub).rotation.x = Math.PI / 2; anim.fans.push(hub);
  }
  const haz = canvasTex(512, 512, (g, w) => { g.lineWidth = 34; g.strokeStyle = '#ffc21a'; g.setLineDash([36, 36]); g.strokeRect(24, 24, w - 48, w - 48); });
  for (const [x, z, sx, sz] of [[SHRED.x, SHRED.z, 9.5, 9.5], [TUBE.x, TUBE.z + 5, 10, 10]]) { const m = new T.Mesh(new T.PlaneGeometry(sx, sz), new T.MeshBasicMaterial({ map: haz, transparent: true, opacity: 0.04, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.011, z); W.add(m); }
  THEME = false;
})();
themeObj(mainWorld);
// dust hanging in the air (both rooms)
const dust = (() => { const n = isTouch ? 250 : 600, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = rand(-HX, HX); p[i * 3 + 1] = rand(0.3, WALL_H - 1); p[i * 3 + 2] = rand(-HZ, HZ); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.Points(g, new T.PointsMaterial({ size: 0.07, color: 0xa8d4ff, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; scene.add(m); return m; })();
const SURF_MAIN = SURF, PILLARS_MAIN = PILLARS, SURF_BOSS = [], PILLARS_BOSS = [[-16, -12, 1.3], [16, -12, 1.3], [-16, 9, 1.3], [16, 9, 1.3], [-31, -2, 1.3], [31, -2, 1.3]];
const neonMat = (w, h, draw, k = 1.7) => new T.MeshBasicMaterial({ map: canvasTex(w, h, draw), transparent: true, depthWrite: false, color: new T.Color(k, k, k), fog: false });
const glowTxt = (g, s, x, y, font, col, blur = 18) => { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = blur; g.fillStyle = col; const mw = g.canvas.width * 0.94; g.fillText(s, x, y, mw); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.75; g.fillText(s, x, y, mw); g.globalAlpha = 1; };
const squigglePath = () => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(new T.Vector3(Math.sin(i * 1.6) * 0.09, i * 0.055, 0)); return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.028, 8); };
/* ---------- the red room behind the exit, where the Big Bun waits ---------- */
const bossRoom = new T.Group(), room = {}; bossRoom.visible = false; scene.add(bossRoom);
(function buildBossRoom() {
  const R = bossRoom, redGlow = glow(0xff2a1a, 3), darkM = std(0x1a0808, 0.3, 0.85);
  const tile = canvasTex(512, 512, (g, w) => { g.fillStyle = '#1c0808'; g.fillRect(0, 0, w, w); g.fillStyle = '#280b0b'; g.fillRect(14, 14, w - 28, w - 28); g.strokeStyle = '#0c0303'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, w - 10); });
  const tg = canvasTex(512, 512, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 3; g.shadowColor = '#fff'; g.shadowBlur = 8; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(2, 0); g.lineTo(2, w); g.stroke(); });
  for (const t of [tile, tg]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(HX / 2, HZ / 2); }
  const fl = new T.Mesh(new T.PlaneGeometry(HX * 2, HZ * 2), reflective(new T.MeshStandardMaterial({ map: tile, roughness: 0.35, metalness: 0.3, envMapIntensity: 0.35, color: 0xff8a8a, emissiveMap: tg, emissive: new T.Color(0xff2a1a), emissiveIntensity: 0.05 }))); refl.hide.push(fl);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; R.add(fl);
  const wt = canvasTex(256, 256, (g, w) => { g.fillStyle = '#7a1010'; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#8e1616' : '#6a0c0c'; g.fillRect(4, i * 64 + 4, w - 8, 56); } g.strokeStyle = '#2a0505'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } g.beginPath(); g.moveTo(2, 0); g.lineTo(2, w); g.stroke(); });
  wt.wrapS = wt.wrapT = T.RepeatWrapping;
  const wall = (len, x, z, ry) => { const t = wt.clone(); t.needsUpdate = true; t.repeat.set(len / 8, WALL_H / 8); const m = new T.Mesh(new T.PlaneGeometry(len, WALL_H), new T.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.3, emissive: new T.Color(0x4a0606), emissiveIntensity: 1 })); m.position.set(x, WALL_H / 2, z); m.rotation.y = ry; R.add(m); };
  wall(HX * 2, 0, -HZ, 0); wall(HX * 2, 0, HZ, Math.PI); wall(HZ * 2, -HX, 0, Math.PI / 2); wall(HZ * 2, HX, 0, -Math.PI / 2);
  const cl = new T.Mesh(new T.PlaneGeometry(HX * 2, HZ * 2), std(0x140404, 0.7, 0.3)); cl.rotation.x = Math.PI / 2; cl.position.y = WALL_H; R.add(cl);
  for (let x = -36; x <= 36; x += 12) for (const z of [-14, 0, 14]) box(1, 0.14, 7, glow(0xff5a4a, 3), x, WALL_H - 0.1, z, R);
  for (const s of [-1, 1]) {
    box(HX * 2, 0.14, 0.08, redGlow, 0, 0.12, s * (HZ - 0.05), R); box(0.08, 0.14, HZ * 2, redGlow, s * (HX - 0.05), 0.12, 0, R);
    box(HX * 2, 0.1, 0.08, redGlow, 0, 12, s * (HZ - 0.05), R); box(0.08, 0.1, HZ * 2, redGlow, s * (HX - 0.05), 12, 0, R);
    for (const z of [-HZ + 0.3, HZ - 0.3]) box(0.3, WALL_H, 0.3, redGlow, s * (HX - 0.3), WALL_H / 2, z, R);
  }
  for (const [x, z, r] of PILLARS_BOSS) {
    solid(mesh(GEO.cyl, darkM, x, WALL_H / 2, z, r * 0.9, WALL_H, r * 0.9, R));
    for (const y of [1.2, 6, 11, 16]) { const t = new T.Mesh(new T.TorusGeometry(r * 0.95, 0.06, 8, 28), redGlow); t.rotation.x = Math.PI / 2; t.position.set(x, y, z); R.add(t); }
  }
  box(6.4, 7.4, 0.3, darkM, 0, 3.7, HZ - 0.2, R); box(5.4, 6.6, 0.1, glow(0x1a0000, 1), 0, 3.3, HZ - 0.38, R);                      // the way you came in
  box(8.2, 8.8, 0.4, darkM, 0, 4.4, -HZ + 0.2, R); box(6.4, 7.4, 0.05, glow(0xfff4e0, 1.25), 0, 3.7, -HZ + 0.44, R);                  // the way out, daylight behind it
  const gold = new T.MeshStandardMaterial({ color: 0xffc64a, roughness: 0.22, metalness: 1, envMapIntensity: 2.2 }), gold2 = new T.MeshStandardMaterial({ color: 0xc8922a, roughness: 0.35, metalness: 1, envMapIntensity: 1.8 });
  room.gold = gold;
  room.exL = box(3.2, 7.4, 0.3, gold, -1.6, 3.7, -HZ + 0.6, R); room.exR = box(3.2, 7.4, 0.3, gold, 1.6, 3.7, -HZ + 0.6, R);
  for (const [dr, sx] of [[room.exL, 1], [room.exR, -1]]) { // (children use fractions of the door's size)
    for (const y of [0.3, -0.3]) box(0.78, 0.3, 0.4, gold2, -sx * 0.04, y, 0.45, dr); for (const y of [-0.46, -0.15, 0.15, 0.46]) for (const x of [-0.42, 0.42]) mesh(GEO.ball, gold, x, y, 0.7, 0.03, 0.013, 0.5, dr);
    box(0.03, 1, 0.5, gold2, sx * 0.485, 0, 0.3, dr);
  }
  box(0.5, 8.4, 0.6, gold2, -3.5, 4.2, -HZ + 0.5, R); box(0.5, 8.4, 0.6, gold2, 3.5, 4.2, -HZ + 0.5, R); box(7.5, 0.6, 0.6, gold2, 0, 8.1, -HZ + 0.5, R);
  room.wheel = new T.Group(); room.wheel.position.set(0, 2.6, -HZ + 1.0); R.add(room.wheel);                                   // the huge vault wheel
  { const W = room.wheel, rim = new T.Mesh(new T.TorusGeometry(1.35, 0.11, 14, 56), gold); rim.castShadow = true; W.add(rim); W.add(new T.Mesh(new T.TorusGeometry(1.1, 0.04, 8, 48), gold2));
    for (let i = 0; i < 6; i++) { const sp = mesh(GEO.cylLo, gold, 0, 0, 0, 0.07, 2.7, 0.07, W); sp.rotation.z = i * Math.PI / 6 * 2 / 2; sp.rotation.z = i * Math.PI / 6; }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, kn = mesh(GEO.ball, gold2, Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0.02, 0.16, 0.16, 0.16, W); kn.castShadow = true; }   // grips around the rim
    const hub = mesh(GEO.cyl, gold2, 0, 0, 0.05, 0.36, 0.3, 0.36, W); hub.rotation.x = Math.PI / 2; const cap = mesh(GEO.cyl, gold, 0, 0, 0.22, 0.22, 0.08, 0.22, W); cap.rotation.x = Math.PI / 2;
    const ax = mesh(GEO.cyl, gold2, 0, 0, -0.2, 0.16, 0.5, 0.16, W); ax.rotation.x = Math.PI / 2; }
  // a hot dog arrow that points at the door once you have the key
  room.arrow = new T.Group(); room.arrow.position.set(0, 10.6, -HZ + 2.2); room.arrow.visible = false; R.add(room.arrow);
  { const A = room.arrow, sm = glossy(0xc9543a, { emissive: new T.Color(0x3a0c06) }), bn = std(0xd9a55a, 0.5, 0);
    const shaft = mesh(GEO.cap, sm, 0, 0.9, 0, 1.3, 1.5, 1.3, A), bun = mesh(GEO.cap, bn, 0, 0.9, -0.22, 1.5, 1.45, 0.9, A);
    for (const s of [-1, 1]) { const hd = mesh(GEO.cap, sm, s * 0.52, -0.52, 0, 1.2, 0.95, 1.2, A); hd.rotation.z = s * 0.82; }
    const sq = new T.Mesh(squigglePath(), glossy(0xffc21a, { emissive: new T.Color(0x4a3000) })); sq.position.set(0, 0.25, 0.38); sq.scale.set(3.2, 2.0, 1); A.add(sq); }

  room.hole = mesh(GEO.body, glow(0xffc21a, 3), 0, 3.4, -HZ + 0.76, 0.55, 0.55, 0.2, R); room.hole.rotation.z = Math.PI / 2;
  const sg = new T.Mesh(new T.PlaneGeometry(5, 1.2), neonMat(512, 120, (g, w, h) => { glowTxt(g, 'EXIT', w / 2, h / 2 + 2, '900 96px Arial Black, Arial', '#ffd23c', 14); }, 2)); sg.position.set(0, 9.6, -HZ + 0.5); R.add(sg);
  room.beam = mesh(new T.CylinderGeometry(2.4, 2.4, 9, 40, 1, true), holoMat(0xffc21a, 0, 1.6), 0, 4.5, -HZ + 3, 1, 1, 1, R); room.beam.visible = false;
})();
// the hot dog key the Big Bun drops: a polished gold frankfurter in a bun, cut as a key
const keyObj = new T.Group(); keyObj.visible = false; scene.add(keyObj);
{ const gold = new T.MeshStandardMaterial({ color: 0xffcc55, roughness: 0.16, metalness: 1, envMapIntensity: 2.6, emissive: new T.Color(0x3a2600) }), rose = new T.MeshStandardMaterial({ color: 0xe8a25a, roughness: 0.22, metalness: 1, envMapIntensity: 2.2, emissive: new T.Color(0x2a1200) });
  const bunM = new T.MeshStandardMaterial({ color: 0xd9973a, roughness: 0.34, metalness: 0.9, envMapIntensity: 1.8 }), K = new T.Group(); K.rotation.z = Math.PI / 2; keyObj.add(K); keyObj.userData.K = K;
  const dog = new T.Mesh(GEO.body, rose); dog.scale.set(0.42, 0.92, 0.42); dog.castShadow = true; K.add(dog);                                                   // the sausage is the shaft (nubs and all)
  for (const s of [-1, 1]) { const b = new T.Mesh(GEO.cap, bunM); b.scale.set(0.34, 0.5, 0.5); b.position.set(s * 0.1, 0.34, -0.03); b.castShadow = true; K.add(b); }   // a bun wrapped round the handle end
  for (let i = 0; i < 16; i++) mesh(GEO.ball, gold, rand(-0.2, 0.2), 0.34 + rand(-0.3, 0.3), 0.14 + rand(0.02), 0.012, 0.018, 0.008, K);                        // sesame seeds
  const sq = new T.Mesh(squigglePath(), gold); sq.position.set(0, -0.6, 0.125); sq.scale.set(1, 1.25, 1); K.add(sq);                                              // mustard, in solid gold
  const bow = new T.Mesh(new T.TorusGeometry(0.2, 0.05, 14, 40), gold); bow.position.y = 0.92; bow.castShadow = true; K.add(bow);                               // the ring you hold it by
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, lk = new T.Mesh(GEO.cap, rose); lk.scale.set(0.1, 0.085, 0.1); lk.position.set(Math.cos(a) * 0.2, 0.92 + Math.sin(a) * 0.2, 0); lk.rotation.z = a; K.add(lk); }   // little sausage links round the ring
  for (const [y, len] of [[-0.42, 0.2], [-0.54, 0.13], [-0.64, 0.24]]) { const t = new T.Mesh(GEO.cap, gold); t.scale.set(0.12, len / 1.5 + 0.05, 0.12); t.rotation.z = Math.PI / 2; t.position.set(0.12 + len / 2, y, 0); t.castShadow = true; K.add(t); }   // the teeth are tiny franks
  const collar = new T.Mesh(new T.TorusGeometry(0.135, 0.02, 10, 30), gold); collar.rotation.x = Math.PI / 2; collar.position.y = 0.05; K.add(collar);
  const halo = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: blobLight, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, color: 0xffd98a, fog: false })); keyObj.add(halo); keyObj.userData.halo = halo;
  mesh(new T.CylinderGeometry(1.3, 1.3, 7, 32, 1, true), holoMat(0xffc21a, 0, 0.55), 0, 2.6, 0, 1, 1, 1, keyObj); }
// you, in the cutscenes: a person in a glossy hazmat suit matching the first-person arms (dark navy suit, blue gloves, glowing cyan cuffs)
const hero = new T.Group(), heroLimbs = []; hero.visible = false; scene.add(hero);
{ const folds = canvasTex(256, 256, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { const x = rand(256), y = rand(256), rx = rand(20, 70), ry = rand(3, 9), gr = g.createRadialGradient(x, y, 1, x, y, rx); gr.addColorStop(0, Math.random() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.save(); g.translate(x, y); g.rotate(rand(-0.5, 0.5)); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = gr; g.fillRect(x - rx, y - rx, rx * 2, rx * 2); g.restore(); } });
  folds.wrapS = folds.wrapT = T.RepeatWrapping; folds.repeat.set(2, 2); folds.colorSpace = T.NoColorSpace;
  const phys = (o) => isTouch ? new T.MeshStandardMaterial({ color: o.color, roughness: o.roughness, bumpMap: o.bumpMap, bumpScale: o.bumpScale }) : new T.MeshPhysicalMaterial(o);
  const suit = phys({ color: 0x0f2a78, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, bumpMap: folds, bumpScale: 2.2 }), dark = phys({ color: 0x08122e, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
  const glove = phys({ color: 0x1a4bd6, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 }), rubber = phys({ color: 0x090b10, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }), metal = std(0x9aa6b6, 0.25, 0.95), cy = glow(CYAN, 2.6), tape = glow(0xcfe8ff, 0.9);
  const lathe = (par, mat, pts, x, y, z, sx = 1, sz = 1) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 40), mat); m.position.set(x, y, z); m.scale.set(sx, 1, sz); m.castShadow = true; par.add(m); return m; };
  const BALL = new T.SphereGeometry(1, 36, 24), ball = (par, mat, x, y, z, sx, sy, sz) => { const m = new T.Mesh(BALL, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; par.add(m); return m; };
  const band = (par, mat, r, tb, y, sx = 1, sz = 1) => { const t = new T.Mesh(new T.TorusGeometry(r, tb, 10, 36), mat); t.rotation.x = Math.PI / 2; t.position.y = y; t.scale.set(sx, sz, 1); par.add(t); return t; };
  // torso, with the hood draping onto the shoulders
  lathe(hero, suit, [[0.001, 0.83], [0.17, 0.83], [0.186, 0.9], [0.178, 0.98], [0.168, 1.07], [0.176, 1.18], [0.2, 1.3], [0.218, 1.4], [0.21, 1.46], [0.17, 1.51], [0.12, 1.545], [0.09, 1.57], [0.001, 1.58]], 0, 0, 0, 1.2, 0.76);
  ball(hero, suit, 0, 0.9, 0.035, 0.2, 0.13, 0.15); band(hero, dark, 0.172, 0.022, 1.0, 1.2, 0.78); ball(hero, metal, 0, 1.0, -0.135, 0.03, 0.022, 0.012);            // seat, belt, buckle
  for (const s of [-1, 1]) lathe(hero, dark, [[0.001, 0.07], [0.03, 0.068], [0.04, 0.03], [0.04, -0.03], [0.03, -0.068], [0.001, -0.07]], s * 0.19, 1.0, 0.05, 1.1, 0.7);   // belt pouches
  lathe(hero, suit, [[0.001, 1.915], [0.05, 1.905], [0.092, 1.87], [0.116, 1.81], [0.122, 1.74], [0.115, 1.67], [0.1, 1.61], [0.092, 1.565]], 0, 0, 0.004, 1, 1.1);     // hood
  band(hero, dark, 0.094, 0.012, 1.585, 1, 1.1); const hs = new T.Mesh(new T.TorusGeometry(0.119, 0.004, 6, 30, Math.PI), dark); hs.position.set(0, 1.74, 0.004); hs.rotation.y = Math.PI / 2; hs.scale.set(1.1, 1.45, 1); hero.add(hs);   // neck gasket and the seam over the top
  const visor = new T.Mesh(new T.SphereGeometry(1, 30, 16, 0, Math.PI, 0.9, 1.0), phys({ color: 0x06121c, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 })); visor.scale.set(0.118, 0.12, 0.128); visor.position.set(0, 1.755, 0.002); visor.rotation.y = Math.PI; hero.add(visor);
  for (const s of [-1, 1]) { const c = new T.Mesh(new T.CylinderGeometry(0.034, 0.038, 0.05, 20), dark); c.position.set(s * 0.085, 1.665, -0.075); c.rotation.set(1.2, 0, -s * 0.6); hero.add(c); }   // respirator filters
  // air pack on the back, with hoses up into the hood
  lathe(hero, dark, [[0.001, 0.2], [0.07, 0.195], [0.1, 0.16], [0.11, 0.08], [0.11, -0.12], [0.095, -0.18], [0.001, -0.19]], 0, 1.25, 0.175, 1.25, 0.62);
  for (const s of [-1, 1]) { const tk = new T.Mesh(new T.CapsuleGeometry(0.036, 0.22, 8, 20), metal); tk.position.set(s * 0.055, 1.25, 0.245); tk.castShadow = true; hero.add(tk); band(hero, dark, 0.038, 0.006, 0, 1, 1).position.set(s * 0.055, 1.31, 0.245);
    const hose = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(s * 0.06, 1.42, 0.2), new T.Vector3(s * 0.13, 1.56, 0.16), new T.Vector3(s * 0.13, 1.66, 0.06), new T.Vector3(s * 0.1, 1.67, -0.04)]), 24, 0.014, 10), rubber); hose.castShadow = true; hero.add(hose); }
  box(0.13, 0.012, 0.01, cy, 0, 1.4, 0.243, hero); box(0.02, 0.02, 0.01, glow(0x2bff88, 3), 0.09, 1.12, 0.238, hero);                                                   // status lights
  const tag = new T.Mesh(new T.PlaneGeometry(0.16, 0.056), new T.MeshBasicMaterial({ map: canvasTex(256, 90, (g) => { g.fillStyle = '#081530'; g.fillRect(0, 0, 256, 90); g.strokeStyle = '#3df2ff'; g.lineWidth = 5; g.strokeRect(3, 3, 250, 84); g.fillStyle = '#9fe8ff'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillText('FACILITY 7', 128, 38); g.font = '700 22px Arial'; g.fillText('WORKER 0417', 128, 70); }) }));
  tag.position.set(0, 1.09, 0.243); hero.add(tag);
  for (const s of [-1, 1]) {
    ball(hero, suit, s * 0.262, 1.45, 0, 0.088, 0.078, 0.09);                                                                                                           // shoulder
    const arm = new T.Group(); arm.position.set(s * 0.285, 1.445, 0); arm.rotation.z = s * 0.08; hero.add(arm);
    lathe(arm, suit, [[0.001, 0.03], [0.058, 0.02], [0.067, -0.05], [0.064, -0.14], [0.055, -0.26], [0.05, -0.31], [0.001, -0.32]], 0, 0, 0); band(arm, tape, 0.064, 0.008, -0.13);
    const fore = new T.Group(); fore.position.y = -0.31; arm.add(fore); ball(fore, suit, 0, 0, 0, 0.054, 0.05, 0.054);
    lathe(fore, suit, [[0.001, 0.02], [0.05, 0.01], [0.055, -0.06], [0.05, -0.16], [0.045, -0.25], [0.001, -0.255]], 0, 0, 0);
    lathe(fore, dark, [[0.049, -0.2], [0.053, -0.205], [0.053, -0.275], [0.046, -0.28]], 0, 0, 0); band(fore, cy, 0.053, 0.0045, -0.215); band(fore, cy, 0.053, 0.0045, -0.262);   // the glowing cuff rings from first person
    ball(fore, glove, 0, -0.335, 0, 0.04, 0.056, 0.024); ball(fore, rubber, 0, -0.325, 0.014, 0.03, 0.036, 0.012);                                                       // glove: palm, back plate, fingers, thumb
    for (let f = 0; f < 4; f++) { const fx = -0.027 + f * 0.018, fl = [0.06, 0.068, 0.064, 0.05][f]; const fg = new T.Mesh(new T.CapsuleGeometry(0.0095, fl, 6, 12), f % 1 ? rubber : glove); fg.position.set(fx, -0.385 - fl / 2 + 0.012, 0.004); fg.rotation.x = -0.3; fore.add(fg); ball(fore, rubber, fx, -0.385 - fl + 0.004, 0.019, 0.0095, 0.012, 0.0095); }
    const th = new T.Mesh(new T.CapsuleGeometry(0.011, 0.04, 6, 12), glove); th.position.set(-s * 0.042, -0.345, -0.012); th.rotation.z = -s * 0.7; fore.add(th);
    const leg = new T.Group(); leg.position.set(s * 0.105, 0.9, 0); hero.add(leg);
    lathe(leg, suit, [[0.001, 0.04], [0.085, 0.03], [0.1, -0.05], [0.097, -0.16], [0.082, -0.32], [0.07, -0.43], [0.001, -0.44]], 0, 0, 0, 1, 1.05);
    const shin = new T.Group(); shin.position.y = -0.44; leg.add(shin); ball(shin, suit, 0, 0, -0.006, 0.071, 0.066, 0.074); lathe(shin, dark, [[0.06, 0.03], [0.068, 0.015], [0.068, -0.015], [0.06, -0.03]], 0, 0, -0.03, 0.9, 0.7);   // knee and knee pad
    lathe(shin, suit, [[0.001, 0.02], [0.068, 0.01], [0.076, -0.08], [0.072, -0.16], [0.06, -0.3], [0.001, -0.31]], 0, 0, 0.004); band(shin, tape, 0.071, 0.008, -0.17);
    lathe(shin, rubber, [[0.001, -0.26], [0.066, -0.262], [0.072, -0.28], [0.066, -0.36], [0.064, -0.44], [0.001, -0.45]], 0, 0, 0); band(shin, dark, 0.07, 0.009, -0.268);   // boot shaft
    const ft = new T.Mesh(new T.CapsuleGeometry(1, 1.6, 10, 24), rubber); ft.rotation.x = Math.PI / 2; ft.scale.set(0.058, 0.066, 0.046); ft.position.set(0, -0.435, -0.07); ft.castShadow = true; shin.add(ft);
    box(0.112, 0.022, 0.3, std(0x030303, 0.95, 0), 0, -0.468, -0.06, shin); box(0.1, 0.03, 0.09, std(0x030303, 0.95, 0), 0, -0.462, 0.045, shin); for (let q = 0; q < 5; q++) box(0.112, 0.006, 0.014, std(0x1a1a1a, 0.9, 0), 0, -0.48, -0.19 + q * 0.055, shin);   // sole, heel, tread
    heroLimbs.push([leg, s * 0.5], [arm, -s * 0.42], [shin, s * 0.5, 'knee'], [fore, -s * 0.42, 'elbow']);
  } }
function poseHero(w) { // w swings -1..1 with each stride
  for (const [g, a, k] of heroLimbs) g.rotation.x = k === 'knee' ? -0.1 - Math.max(0, -w * a) * 2 : k === 'elbow' ? 0.3 + Math.max(0, w * a) * 0.9 : w * a;
  hero.rotation.y = w * 0.045;
}
// the dark office where the boss makes his offer
const OFF_Y = -300, office = new T.Group(); office.visible = false; office.position.y = OFF_Y; scene.add(office);
let paper = null;
{ const B = (w, h, d, col, x, y, z, k = 1) => box(w, h, d, glow(col, k), x, y, z, office);
  B(16, 9, 0.2, 0x04060a, 0, 3.4, -4.4); B(16, 0.2, 12, 0x030405, 0, -0.1, 0);
  for (let i = 0; i < 10; i++) B(5.2, 0.1, 0.05, 0x5a78a8, 0, 2.0 + i * 0.26, -4.25, 1.2);            // light leaking through the blinds
  B(3.6, 0.1, 1.8, 0x2a1a0e, 0, 0.95, -0.2); B(3.4, 0.9, 1.6, 0x140b06, 0, 0.45, -0.2);                // the desk
  B(2.0, 2.6, 0.25, 0x010101, 0, 1.9, -2.7); B(1.6, 1.4, 0.55, 0x000000, 0, 1.75, -2.0);               // chair and a shape in it
  mesh(GEO.sphere, glow(0x000000, 1), 0, 2.78, -2.0, 0.34, 0.4, 0.34, office);
  mesh(GEO.cyl, glow(0x000000, 1), 0, 3.06, -2.0, 0.6, 0.05, 0.6, office); mesh(GEO.cyl, glow(0x000000, 1), 0, 3.22, -2.0, 0.34, 0.3, 0.34, office);
  for (const s of [-1, 1]) { B(0.3, 0.16, 1.1, 0x000000, s * 0.62, 1.08, -1.35); for (let f = 0; f < 4; f++) B(0.05, 0.07, 0.2, 0x000000, s * 0.62 - 0.11 + f * 0.073, 1.05, -0.74); B(0.5, 0.012, 0.02, 0x2a3d5a, s * 0.6, 2.47, -1.74, 1.3); }   // forearms, fingers, light catching his shoulders
  B(1.2, 0.012, 0.02, 0x2a3d5a, 0, 3.09, -1.42, 1.3); B(0.26, 0.012, 0.02, 0x3a2a1a, 0, 2.62, -1.67, 1.2);                                    // hat brim and a hint of jaw
  mesh(GEO.cylLo, glow(0x1a120a, 1), 0.2, 2.55, -1.62, 0.016, 0.16, 0.016, office).rotation.x = Math.PI / 2 - 0.2; mesh(GEO.ball, glow(0xff5a1a, 3.5), 0.2, 2.565, -1.535, 0.02, 0.02, 0.02, office);   // a cigar, glowing
  B(0.05, 0.55, 0.05, 0x0a0a0a, 1.3, 1.27, -0.5); mesh(GEO.cone, glow(0x202020, 1), 1.15, 1.6, -0.5, 0.22, 0.24, 0.22, office);
  const pool = new T.Mesh(new T.CircleGeometry(0.75, 32), new T.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, fog: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(0.55, 1.012, -0.25); office.add(pool);
  paper = B(0.5, 0.012, 0.68, 0xf2ecd8, 0, 1.02, -0.9, 1.15);
  for (let i = 0; i < 6; i++) box(0.7, 1.2, 0.03, glow(0x4a4a4a, 1), 0, 2, -0.3 + i * 0.1, paper); }
function setLevel(lv) {
  G.level = lv; mainWorld.visible = lv === 'main'; bossRoom.visible = lv === 'boss';
  SURF = lv === 'main' ? SURF_MAIN : SURF_BOSS; PILLARS = lv === 'main' ? PILLARS_MAIN : PILLARS_BOSS;
  anim.doorL.position.x = -1.1; anim.doorR.position.x = 1.1; room.exL.position.x = -1.6; room.exR.position.x = 1.6; room.wheel.position.x = 0; room.wheel.rotation.z = 0; room.arrow.visible = false; room.hole.visible = true; room.beam.visible = false;
  if (lv === 'main') applyStage(); else { scene.fog.density = 0.006; scene.fog.color.setRGB(0.06, 0.008, 0.008); }
}
/* ---------- the conveyor: carries cans from the shredder toward the SELL hole; once it is long enough it sells them for you ---------- */
const BELT = { x: FRY ? -5 : 0, z0: FRY ? 19.0 : 16.9, y: 1.0, len: FRY ? [0, 3.5] : [0, 3, 5.2, 7.2, 9.05, 9.05, 9.05], spd: FRY ? [0, 1.5] : [0, 1.4, 1.8, 2.4, 3, 6, 11], g: null, surf: { x0: (FRY ? -5 : 0) - 1.15, x1: (FRY ? -5 : 0) + 1.15, z0: FRY ? 19.0 : 16.9, z1: FRY ? 19.0 : 16.9, h: 1.0, solid: true, belt: true },
  tex: canvasTex(128, 128, (g) => { g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#1e2a40'; g.lineWidth = 9; for (let y = -20; y < 150; y += 42) { g.beginPath(); g.moveTo(8, y + 30); g.lineTo(64, y); g.lineTo(120, y + 30); g.stroke(); } g.fillStyle = '#05070a'; g.fillRect(0, 0, 6, 128); g.fillRect(122, 0, 6, 128); }) };
BELT.tex.wrapS = BELT.tex.wrapT = T.RepeatWrapping; SURF.push(BELT.surf);
function buildBelt() {
  if (BELT.g) { mainWorld.remove(BELT.g); BELT.g = null; }
  const lv = beltLv(), BX = BELT.x, len = BELT.len[lv], z1 = BELT.z0 + len; BELT.surf.z1 = z1; if (!lv) return;
  const g = BELT.g = new T.Group(), zc = BELT.z0 + len / 2, dk = std(0x141c2b, 0.3, 0.85), fr = std(0x0e1522, 0.25, 0.9), neon = glow(lv >= 5 ? 0xff5ad2 : CYAN, 2.4);
  solid(box(2.3, 0.16, len, fr, BX, 0.9, zc, g)); BELT.tex.repeat.set(1, len / 1.4);
  const top = new T.Mesh(new T.PlaneGeometry(2.04, len), new T.MeshStandardMaterial({ map: BELT.tex, roughness: 0.75 })); top.rotation.x = -Math.PI / 2; top.position.set(BX, 0.985, zc); top.receiveShadow = true; g.add(top);
  for (const s of [-1, 1]) { box(0.1, 0.24, len, dk, BX + s * 1.1, 1.06, zc, g); box(0.04, 0.04, len, neon, BX + s * 1.1, 1.2, zc, g); for (let z = BELT.z0 + 0.3; z < z1; z += 2.2) box(0.14, 0.86, 0.14, fr, BX + s * 0.95, 0.43, z, g); }
  for (const z of [BELT.z0, z1]) { const r = mesh(GEO.cylLo, std(0x8a96a8, 0.25, 0.95), BX, 0.9, z, 0.13, 2.2, 0.13, g); r.rotation.z = Math.PI / 2; }
  box(0.55, 0.6, 0.7, dk, BX + 1.5, 0.7, BELT.z0 + 0.5, g); box(0.08, 0.08, 0.08, glow(0x2bff88, 4), BX + 1.5, 1.04, BELT.z0 + 0.5, g);                                           // the motor
  if (lv >= 4) { box(2.5, 0.14, 0.9, fr, 0, 2.1, HZ - 0.5, g); for (const s of [-1, 1]) box(0.14, 1.2, 0.9, fr, s * 1.2, 1.55, HZ - 0.5, g); box(2.5, 0.06, 0.06, neon, 0, 2.03, HZ - 0.94, g); }   // a hood where it feeds the hole
  else if (!FRY) box(2.3, 0.3, 0.1, std(0xffc21a, 0.5, 0.2), 0, 1.1, z1 + 0.05, g);                                                                                               // an end plate: the cans tip off here
  themeObj(g); mainWorld.add(g);
}
BRANCHES.push({ key: 'belt', title: 'Conveyor', icon: 'belt', need: () => !FRY && !!G.ends.job, nodes: [
  { name: 'Conveyor Belt', cost: 15000, desc: 'A short belt behind the shredder carries your cans toward the SELL hole.' },
  { name: 'Longer Belt I', cost: 30000, desc: 'Reaches further across the sell zone.' },
  { name: 'Longer Belt II', cost: 55000, desc: 'Nearly at the wall.' },
  { name: 'Full Line', cost: 90000, desc: 'Reaches the SELL hole: cans now sell themselves.' },
  { name: 'Fast Motor', cost: 140000, desc: 'Twice the speed.' },
  { name: 'Turbo Motor', cost: 220000, desc: 'Nearly twice as fast again.' },
] });
function applyStage() {
  envStage = FRY ? 0 : clamp(Math.floor((G.wave - 1) / 5), 0, 8);   // the fry factory is brand new: no wear yet
  anim.stage.forEach((g, i) => { g.visible = i <= envStage; });
  scene.fog.density = 0.0055 + envStage * 0.0007;
  scene.fog.color.setRGB(0.016 + envStage * 0.0025, 0.027 + envStage * 0.0045, 0.055); if (FRY) scene.fog.color.setRGB(0.14, 0.115, 0.09);
  for (const s of anim.outerShields) s.material.uniforms.op.value = 0.55 - envStage * 0.03;
}

/* ---------- cans (instanced) ---------- */
const CAN_MAX = 600;
function drawCanLabel(g, name, gold) { // steel bands top and bottom, a paper label in between
  const w = 512, h = 256;
  const st = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 8; i++) st.addColorStop(i / 8, i % 2 ? '#f4f7fa' : '#9aa6b4'); g.fillStyle = st; g.fillRect(0, 0, w, h);
  g.fillStyle = gold ? '#1a1206' : '#f3ead2'; g.fillRect(0, 40, w, 176);
  g.fillStyle = gold ? '#ffc21a' : '#c8141a'; g.fillRect(0, 40, w, 14); g.fillRect(0, 202, w, 14); g.fillStyle = gold ? '#8a5a00' : '#ffd23c'; g.fillRect(0, 54, w, 4); g.fillRect(0, 198, w, 4);
  for (const cx of [128, 384]) {
    g.fillStyle = gold ? '#ffc21a' : '#c8141a'; g.beginPath(); g.ellipse(cx, 128, 112, 56, 0, 0, 7); g.fill(); g.strokeStyle = gold ? '#fff2b0' : '#ffd23c'; g.lineWidth = 4; g.stroke();
    g.fillStyle = gold ? '#1a1206' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (gold) { g.font = '900 36px Arial Black, Arial'; g.fillText(name, cx, 120, 196); g.font = '700 17px Arial'; g.fillText('PREMIUM BOSS MEAT', cx, 152, 190); }
    else { g.font = '900 34px Arial Black, Arial'; g.fillText('CANNED', cx, 110, 190); g.fillText('WEINERS', cx, 146, 190); }
    g.fillStyle = gold ? '#ffc21a' : '#7a3320'; g.font = '700 13px Arial'; g.fillText(gold ? 'FACILITY 7 RESERVE' : 'FACILITY 7 · NET WT 12 OZ', cx, 78, 200);
    g.fillStyle = '#b8563c'; g.beginPath(); g.ellipse(cx, 184, 34, 8, -0.08, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(cx - 6, 181, 18, 2, -0.08, 0, 7); g.fill();   // a little sausage
  }
}
const canTex = canvasTex(512, 256, (g) => drawCanLabel(g, '', false)), canTexG = canvasTex(512, 256, (g) => drawCanLabel(g, 'BOSS', true));
const canRM = canvasTex(64, 256, (g) => { g.fillStyle = 'rgb(0,40,255)'; g.fillRect(0, 0, 64, 256); g.fillStyle = 'rgb(0,95,0)'; g.fillRect(0, 40, 64, 176); for (let y = 0; y < 256; y += 3) { g.fillStyle = 'rgba(0,' + (y % 2 ? 80 : 20) + ',255,.25)'; if (y < 40 || y > 216) g.fillRect(0, y, 64, 1); } });
canRM.colorSpace = T.NoColorSpace;
function setBossLabel(name) { const c = canTexG.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); drawCanLabel(g, name, true); canTexG.needsUpdate = true; }
const canGeo = (() => { // rolled rims and a recessed lid
  const pts = [[0.001, -0.17], [0.158, -0.17], [0.173, -0.166], [0.173, -0.15], [0.165, -0.145], [0.165, 0.145], [0.173, 0.15], [0.173, 0.166], [0.162, 0.171], [0.15, 0.158], [0.001, 0.158]].map(p => new T.Vector2(p[0], p[1]));
  const g = new T.LatheGeometry(pts, 22), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)); uv.setY(i, Math.abs(r - 0.165) < 0.002 && Math.abs(y) < 0.146 ? 0.16 + 0.68 * (y + 0.145) / 0.29 : y < 0 ? 0.04 : 0.96); }
  g.computeVertexNormals(); return g;
})();
const canMatOf = map => new T.MeshStandardMaterial({ map, roughness: 1, metalness: 1, roughnessMap: canRM, metalnessMap: canRM, envMapIntensity: 1.6 });
const fryGeo = FRY ? (() => { // a red carton, wider at the top, stuffed with fries
  const cup = new T.CylinderGeometry(0.2, 0.135, 0.27, 4, 1, true); cup.rotateY(Math.PI / 4); const p = [[cup, M4(0, -0.035, 0, 1, 1, 0.62), 0xd8261c], [GEO.box, M4(0, -0.165, 0, 0.19, 0.012, 0.118), 0xb81c14], [GEO.box, M4(0, -0.02, 0.079, 0.2, 0.07, 0.006, -0.12, 0, 0), 0xffc21a], [GEO.box, M4(0, -0.02, -0.079, 0.2, 0.07, 0.006, 0.12, 0, 0), 0xffc21a]];
  for (let i = 0; i < 15; i++) p.push([GEO.box, M4(-0.11 + (i % 5) * 0.055 + rand(-0.01, 0.01), 0.07 + rand(0.07), -0.045 + Math.floor(i / 5) * 0.045, 0.036, 0.3 + rand(0.08), 0.036, rand(-0.14, 0.14), 0, rand(-0.22, 0.22)), i % 4 ? 0xf2c84a : 0xe2ac34]);
  return merge(p);
})() : null;
const canMat = FRY ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide }) : canMatOf(canTex), canMesh = new T.InstancedMesh(FRY ? fryGeo : canGeo, canMat, CAN_MAX), canMeshG = new T.InstancedMesh(FRY ? fryGeo : canGeo, FRY ? new T.MeshStandardMaterial({ color: 0xffd640, metalness: 0.5, roughness: 0.22, emissive: 0x6a4c00, side: T.DoubleSide }) : canMatOf(canTexG), 200),
  canMeshS = new T.InstancedMesh(FRY ? fryGeo : canGeo, new T.MeshStandardMaterial({ color: 0xe3eaf2, metalness: 1, roughness: 0.18, envMapIntensity: 2, side: T.DoubleSide }), 200);   // solid gold and solid silver ones
for (const m of [canMesh, canMeshG, canMeshS]) { m.frustumCulled = false; m.count = 0; m.castShadow = true; scene.add(m); }
const cans = [];
const dummy = new T.Object3D(), tmpCol = new T.Color(), WHITE = new T.Color(0xffffff), GOLD = new T.Color(0xffc21a);
function spawnCan(x, y, z, vx, vy, vz, val, gold, thrown, silver) {
  if (cans.length >= CAN_MAX) sellCan(0);
  cans.push({ x, y, z, vx, vy, vz, val, gold, silver: !!silver, rest: false, noGrab: thrown ? 0.8 : 0, thrown: !!thrown, rx: rand(6), rz: rand(6), spin: rand(4, 10) });
}
let popAmt = 0, popT = 0;
function sellCan(i) {
  const c = cans[i];
  G.money += c.val; G.sold++; popAmt += c.val; SFX.sell();
  puff(c.x, c.y, c.z - 0.4, c.gold ? 0xffc81f : CYAN, 3, 3, 0.5, 0.1, -4);
  cans[i] = cans[cans.length - 1]; cans.pop();
}
const shieldUp = () => G.state === 'play' && !G.inBreak && G.level === 'main';
function suckToward(c, vr, room) { // returns true once the thing reaches the nozzle
  if (c.noGrab > 0) return false;
  const dx = P.x - c.x, dy = P.y + 1 - c.y, dz = P.z - c.z, d = Math.hypot(dx, dy, dz);
  if (d > vr) return false;
  if (room) { c.pull = 0.12; c.pd = d; }
  if (!room) { P.fullT = 0.3; return false; }
  if (d < 1.15) return true;
  const s = 16 / d; c.vx = dx * s; c.vy = dy * s; c.vz = dz * s; c.rest = false; c.thrown = false;
  return false;
}
function updateCans(dt) {
  const grabbing = isSucking(), vr = VAC_R[U.vac], cap = VAC_CAP[U.vac], locked = shieldUp();
  for (let i = cans.length - 1; i >= 0; i--) {
    const c = cans[i];
    if (c.noGrab > 0) c.noGrab -= dt;
    if (grabbing && !locked && suckToward(c, vr, P.carry.length < cap)) { P.carry.push({ k: 1, val: c.val, gold: c.gold, silver: c.silver }); SFX.pickup(); P.gulp = 1; cans[i] = cans[cans.length - 1]; cans.pop(); continue; }
    if (FRY && G.level === 'main' && !c.thrown && c.x >= FBELT.x0 - 0.15 && c.x < FBELT.x1 && Math.abs(c.z - FBELT.z) < 0.9 && Math.abs(c.y - (FBELT.y + 0.17)) < 0.09 && Math.abs(c.vy) < 2.5) { // riding the fry belt
      c.x += FBELT.spd * dt; c.z = clamp(c.z, FBELT.z - 0.6, FBELT.z + 0.6); c.y = FBELT.y + 0.17; c.vx = c.vy = c.vz = 0; c.rx = c.rz = 0; c.rest = true;
      if (c.x >= FBELT.x1) { c.rest = false; c.x = FBELT.x1 + 0.12; c.vx = 2.0; c.vy = 1.3; }   // tipped off the end, in front of the chute
    }
    if (beltLv() && G.level === 'main' && !c.thrown && c.z >= BELT.z0 - 0.15 && c.z < BELT.surf.z1 && Math.abs(c.x - BELT.x) < 1.15 && Math.abs(c.y - (BELT.y + 0.17)) < 0.09 && Math.abs(c.vy) < 2.5) { // riding the conveyor
      c.z += BELT.spd[beltLv()] * dt; c.x = clamp(c.x, BELT.x - 0.85, BELT.x + 0.85); c.y = BELT.y + 0.17; c.vx = c.vy = c.vz = 0; c.rx = c.rz = 0; c.rest = true;
      if (c.z >= Math.min(BELT.surf.z1, beltLv() >= 4 ? HOLE.beltZ : 99)) { if (beltLv() >= 4) { sellCan(i); continue; } c.rest = false; c.z = BELT.surf.z1 + 0.12; c.vz = BELT.spd[beltLv()]; c.vy = 1.2; }   // sold at the hole, or tipped off the end
      continue;
    }
    if (c.rest) continue;
    c.vy -= 20 * dt;
    const hx = HOLE.x - c.x, hy = HOLE.y - c.y, hzz = HOLE.z - c.z, hn = -(hy * HOLE.ny + hzz * HOLE.nz), hd = Math.hypot(hx, hy + hn * HOLE.ny, hzz + hn * HOLE.nz), inZ = c.thrown && c.z > ZONE.z0 && Math.abs(c.x) < ZONE.x1;   // hn: how far in front of the mouth, hd: how far off its centre
    if (inZ) { c.vx += hx * 5 * dt; c.vy += (hy * 5 + 14) * dt; }   // pulled toward the hole in the wall
    const gy = groundAt(c.x, c.z, c.y) + 0.17;
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.spin * dt; c.rz += c.spin * 0.7 * dt;
    if (Math.abs(c.x) > HX - 0.3) { c.x = Math.sign(c.x) * (HX - 0.3); c.vx *= -0.4; }
    if (Math.abs(c.z) > HZ - 0.3) { c.z = Math.sign(c.z) * (HZ - 0.3); c.vz *= -0.4; }
    if (inZ && hn < 0.35 && hd < HOLE.r + 0.2) { sellCan(i); continue; }
    if (G.level === 'main' && c.y < 0.7 && Math.hypot(PIT.x - c.x, PIT.z - c.z) < PIT.r - 0.1) { // the shredder doesn't take cans
      const dx = P.x - c.x, dy = P.y + 1.2 - c.y, dz = P.z - c.z, l = Math.hypot(dx, dy, dz) || 1; c.vx = dx / l * 17; c.vy = dy / l * 17 + 4; c.vz = dz / l * 17; c.thrown = false; c.noGrab = 0.4; c.spin = 14; SHRED.hot = 0.3; SFX.pop(); SFX.click();
      puff(c.x, c.y, c.z, 0xffb347, 5, 3, 0.3, 0.07); if (G.time - (G.spitT || -9) > 4) { G.spitT = G.time; showMsg('THE SHREDDER SPITS CANS BACK OUT', 2); }
    }
    if (c.y < gy) {
      c.y = gy; c.vy = -c.vy * 0.35; c.vx *= 0.7; c.vz *= 0.7; c.spin *= 0.6;
      if (Math.abs(c.vy) < 1.2 && Math.hypot(c.vx, c.vz) < 0.6) { c.rest = true; c.vx = c.vy = c.vz = 0; c.rx = 0; c.rz = 0; }
    }
  }
  let n0 = 0, n1 = 0, n2 = 0;
  for (const c of cans) {
    dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx, 0, c.rz); dummy.scale.setScalar(1); dummy.updateMatrix();
    if (c.gold && n1 < 200) canMeshG.setMatrixAt(n1++, dummy.matrix); else if (c.silver && n2 < 200) canMeshS.setMatrixAt(n2++, dummy.matrix); else canMesh.setMatrixAt(n0++, dummy.matrix);
  }
  canMesh.count = n0; canMeshG.count = n1; canMeshS.count = n2; canMesh.instanceMatrix.needsUpdate = true; canMeshG.instanceMatrix.needsUpdate = true; canMeshS.instanceMatrix.needsUpdate = true;
  popT -= dt;
  if (popAmt > 0 && popT <= 0) {
    const el = document.createElement('div'); el.className = 'pop'; el.textContent = '+$' + fmt(popAmt);
    el.style.left = rand(0, 60) + 'px'; $('pops').appendChild(el); setTimeout(() => el.remove(), 1000);
    popAmt = 0; popT = 0.25; save();
  }
  // the shredder spits a can out the back for every hot dog fed in
  SHRED.hot = Math.max(0, SHRED.hot - dt);
  for (let i = SHRED.queue.length - 1; i >= 0; i--) {
    const q = SHRED.queue[i]; q.t -= dt;
    if (q.t <= 0) { // a can pops out of the canner's spout
      if (FRY) spawnCan(FBELT.x0 + 0.25, FBELT.y + 0.17, FBELT.z + rand(-0.45, 0.45), 0, 0, 0, q.val, q.gold, false, q.silver);   // a carton of fries slides out onto the belt
      else if (U.belt) spawnCan(-0.8, 1.85, 17.5 + rand(-0.2, 0.2), rand(0.6, 1.2), 0.6, rand(-0.2, 0.2), q.val, q.gold, false); else spawnCan(-1.15, 1.72, 17.4 + rand(-0.15, 0.15), rand(1.6, 3.8), rand(1.2, 3), rand(-1.2, 1.2), q.val, q.gold, false);
      SHRED.kick = 1; SHRED.queue.splice(i, 1); tone('square', 520, 300, 0.05, 0.05); for (let k = 0; k < 3; k++) drop(-1.15, 1.75, 17.4, rand(0.5, 2), rand(0.5, 1.5), rand(-0.6, 0.6), 0xaab4c2, 0.6, 0.05, -1, 0);
    }
  }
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
function tracer(a, b, col, w = 0.03, k = 5) {
  const m = tracers.find(t => t.life <= 0) || tracers[0];
  m.material.color.set(col).multiplyScalar(k); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.scale.set(w, w, Math.max(0.1, a.distanceTo(b))); m.life = k < 3 ? 0.1 : 0.07; m.visible = true;
}
const blobTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.8)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const blobGeo = new T.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
const blobMesh = new T.InstancedMesh(blobGeo, new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }), 64);
blobMesh.frustumCulled = false; blobMesh.count = 0; scene.add(blobMesh);
Object.assign(SFX, {
  grind() { noise(0.35, 0.35, 500); tone('sawtooth', 90, 60, 0.3, 0.2); tone('square', 1200, 300, 0.12, 0.05, 0.05); },
  boom() { noise(0.5, 0.8, 500); tone('sine', 120, 30, 0.5, 0.6); },
  suck() { noise(0.22, 0.1, 900); noise(0.2, 0.06, 3400); tone('sawtooth', 70, 96, 0.22, 0.04); tone('sine', 420, 520, 0.2, 0.012); },
  zap() { tone('square', 700, 180, 0.09, 0.05); },
  power() { tone('sawtooth', 220, 55, 0.9, 0.18); },
});

/* ---------- wet sauce drops (lit and glossy, unlike the glowing sparks) ---------- */
const DN = isTouch ? 320 : 1500;
const dropMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.1, metalness: 0 }), DN);
dropMesh.frustumCulled = false; scene.add(dropMesh);
const drops = []; let dIdx = 0;
for (let i = 0; i < DN; i++) { drops.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.1, grav: 0, col: 0, mark: 0 }); dropMesh.setColorAt(i, WHITE); }
function drop(x, y, z, vx, vy, vz, col, life, size, grav, mark) {
  const p = drops[dIdx]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = life; p.size = size * 0.34; p.grav = grav; p.col = col; p.mark = mark || 0;
  dropMesh.setColorAt(dIdx, tmpCol.set(col)); dropMesh.instanceColor.needsUpdate = true; dIdx = (dIdx + 1) % DN;
}
function updateDrops(dt) {
  for (let i = 0; i < DN; i++) {
    const p = drops[i];
    if (p.life > 0) {
      p.life -= dt; p.vy -= p.grav * dt; if (p.mark) { const dr = Math.max(0, 1 - 1.3 * dt); p.vx *= dr; p.vz *= dr; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.mark && Math.abs(p.z) > HZ - 0.12) { p.life = 0; if (Math.random() < p.mark) splat(p.x, p.y, Math.sign(p.z) * (HZ - 0.07), p.size * rand(5, 10), p.col, true); }   // it hits the walls too
      else if (p.y < 0.6 && p.vy < 0 && p.y <= groundAt(p.x, p.z, p.y + 0.3) + 0.03) { p.life = 0; if (Math.random() < p.mark) { const hs = Math.hypot(p.vx, p.vz); if (hs > 2.5) splat(p.x, p.y, p.z, p.size * rand(2.5, 5), p.col, false, Math.atan2(p.vx, p.vz), rand(1.6, 3)); else splat(p.x, p.y, p.z, p.size * rand(3.5, 8), p.col); } }
      const sp = Math.hypot(p.vx, p.vy, p.vz), st = 1 + Math.min(1.1, sp * 0.07);
      dummy.position.set(p.x, p.y, p.z); if (sp > 0.05) { v3.set(p.x + p.vx, p.y + p.vy, p.z + p.vz); dummy.lookAt(v3); } dummy.scale.set(p.size / Math.sqrt(st), p.size / Math.sqrt(st), p.size * st);
    } else { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.0001); }
    dummy.updateMatrix(); dropMesh.setMatrixAt(i, dummy.matrix);
  }
  dropMesh.instanceMatrix.needsUpdate = true;
}
/* ---------- chunks knocked off the hot dogs ---------- */
const CHUNK_MAX = isTouch ? 70 : 180, MEAT = FRY ? 0xf2e3a8 : 0xf0a090;
const chunkMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0, flatShading: true }), CHUNK_MAX);
chunkMesh.frustumCulled = false; chunkMesh.count = 0; chunkMesh.castShadow = true; scene.add(chunkMesh);
for (let i = 0; i < CHUNK_MAX; i++) chunkMesh.setColorAt(i, WHITE);
const chunks = [];
function chunk(x, y, z, col, n, spd = 4, size = 1) {
  for (let k = 0; k < n; k++) {
    if (chunks.length >= CHUNK_MAX) chunks.shift();
    chunks.push({ x, y, z, vx: rand(-spd, spd), vy: rand(2, spd + 3), vz: rand(-spd, spd), s: rand(0.035, 0.075) * size, rx: rand(6), rz: rand(6), w: rand(-12, 12), life: rand(9, 15), col: new T.Color(k % 2 ? MEAT : col), rest: false });
  }
}
function updateChunks(dt) {
  for (let i = chunks.length - 1; i >= 0; i--) {
    const c = chunks[i]; c.life -= dt;
    if (c.life <= 0) { chunks.splice(i, 1); continue; }
    if (c.rest) continue;
    c.vy -= 20 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.w * dt; c.rz += c.w * 0.6 * dt;
    c.x = clamp(c.x, -HX + 0.2, HX - 0.2); c.z = clamp(c.z, -HZ + 0.2, HZ - 0.2);
    if (c.y < 0.3 && G.level === 'main' && Math.hypot(PIT.x - c.x, PIT.z - c.z) < PIT.r - 0.1) c.life = 0;   // anything that falls in the pit is gone
    const gy = groundAt(c.x, c.z, c.y + 0.3) + c.s * 0.7;
    if (c.y < gy) { c.y = gy; c.vy = -c.vy * 0.35; c.vx *= 0.6; c.vz *= 0.6; c.w *= 0.5; if (Math.abs(c.vy) < 1.2) { c.rest = true; if (!c.dry && Math.random() < 0.3) splat(c.x, c.y, c.z, rand(0.4, 0.8), 0xb00a12); } }
  }
  chunkMesh.count = chunks.length;
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i], k = Math.min(1, c.life);
    dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx, 0, c.rz); dummy.scale.set(c.s * k, c.s * 0.7 * k, c.s * 1.2 * k); dummy.updateMatrix();
    chunkMesh.setMatrixAt(i, dummy.matrix); chunkMesh.setColorAt(i, c.col);
  }
  chunkMesh.instanceMatrix.needsUpdate = true; chunkMesh.instanceColor.needsUpdate = true;
}
/* ---------- sauce splatter (hot dog blood): shapes are grown like real liquid and lit with a raised wet edge ---------- */
const SPLAT_EACH = isTouch ? 80 : 340, splatMeshes = [], growing = []; let splatId = 0;
function splatTextures(kind) { // 0, 1: pools with satellites · 2: a directional fan of droplets · 3: a long streak or drip
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.shadowColor = '#fff';
  const dot = (x, y, r, bl) => { g.shadowBlur = bl; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const ell = (x, y, rx, ry, a, bl) => { g.shadowBlur = bl; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  if (kind < 2) {
    for (let i = 0; i < 16; i++) { const a = rand(6.28), r = rand(0, 34) * Math.sqrt(Math.random()); dot(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rand(9, 30), 16); }
    for (let i = 0, n = 6 + kind * 5; i < n; i++) { const a = rand(6.28), len = rand(22, 58), cx = 128 + Math.cos(a) * (30 + len / 2), cy = 128 + Math.sin(a) * (30 + len / 2); ell(cx, cy, len / 2, rand(2, 5.5), a, 8); dot(128 + Math.cos(a) * (36 + len), 128 + Math.sin(a) * (36 + len), rand(2.5, 6), 7); }
    for (let i = 0; i < 34; i++) { const a = rand(6.28), r = rand(62, 122), q = rand(1, 4.2); ell(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, q * rand(1, 2.6), q, a, 5); }
  } else if (kind === 2) {
    for (let i = 0; i < 6; i++) dot(128 + rand(-10, 10), 34 + rand(-8, 10), rand(8, 17), 12);
    for (let i = 0; i < 70; i++) { const a = rand(-0.5, 0.5) * Math.random() * 1.6, r = 18 + Math.pow(Math.random(), 0.7) * 200, q = Math.max(0.9, 6.5 * (1 - r / 240) * rand(0.4, 1)); ell(128 + Math.sin(a) * r, 30 + Math.cos(a) * r, q, q * rand(1.4, 3.6), -a, 4 + q); }
  } else {
    for (let y = 16; y < 232; y += 5) { const t = (y - 16) / 216; dot(128 + Math.sin(y * 0.05) * 3, y, 11 * (1 - t * 0.75) * rand(0.8, 1.15), 8); }
    dot(128, 234, 9, 8); for (let i = 0; i < 10; i++) dot(128 + rand(-34, 34), rand(10, 90), rand(1.5, 5), 5);
  }
  const img = g.getImageData(0, 0, S, S), d = img.data, hgt = new Uint8ClampedArray(S * S), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  for (let i = 0; i < S * S; i++) { // threshold the soft blobs so neighbours merge the way liquid does
    const a = d[i * 4 + 3] / 255, e = ss(0.38, 0.6, a) * (0.82 + 0.18 * ss(0.6, 0.9, a)), sh = 255 * (1 - 0.6 * ss(0.58, 1, a));   // thin and see-through at the rim, dark and thick in the middle hgt[i] = 255 * ss(0.4, 0.97, a);
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = sh; d[i * 4 + 3] = 255 * e;
  }
  g.shadowBlur = 0; g.clearRect(0, 0, S, S); g.putImageData(img, 0, 0);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const nrm = normalFrom(S, (g2) => { const im = g2.createImageData(S, S); for (let i = 0; i < S * S; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = hgt[i]; im.data[i * 4 + 3] = 255; } g2.putImageData(im, 0, 0); }, 5);
  return { map, nrm };
}
const SPLAT_LIFE = 36, SPLAT_CAP = isTouch ? [70, 70, 70, 50, 260] : [440, 440, 440, 280, 1800];   // the last buffer is for the small spots
for (let v = 0; v < 5; v++) {
  const { map, nrm } = splatTextures(v < 4 ? v : 0), cap = SPLAT_CAP[v];
  const m = new T.InstancedMesh(blobGeo, new T.MeshStandardMaterial({ map, normalMap: nrm, normalScale: new T.Vector2(0.95, 0.95), transparent: true, depthWrite: false, roughness: 0.24, metalness: 0, envMapIntensity: 0.4, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cap);
  m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.userData = { n: 0, cap, info: new Array(cap) }; scene.add(m); splatMeshes.push(m);
  for (let i = 0; i < cap; i++) m.setColorAt(i, WHITE);
}
function setSplat(m, q, k) {
  if (q.drip) { dummy.position.set(q.x, q.y + q.sz * (1 - k) / 2, q.z); dummy.scale.set(q.sx, 1, q.sz * k); }   // a drip runs down from where it started
  else { dummy.position.set(q.x, q.y, q.z); dummy.scale.set(q.sx * k, 1, q.sz * k); }
  if (q.wall) dummy.rotation.set(Math.PI / 2, q.a, 0); else dummy.rotation.set(0, q.a, 0);
  dummy.updateMatrix(); m.setMatrixAt(q.i, dummy.matrix);
}
function updateSplats(dt) { // blood lands small, creeps outward like something thick, sits for over half a minute, then dries up
  const now = G.time;
  for (const m of splatMeshes) {
    const info = m.userData.info; let dirty = false;
    for (let i = 0, n = m.count; i < n; i++) {
      const q = info[i]; if (!q || q.dead) continue; const age = now - q.t0;
      if (age < q.dur) { setSplat(m, q, 0.12 + 0.88 * (1 - Math.pow(1 - age / q.dur, 3))); dirty = true; }
      else if (!q.full) { q.full = true; setSplat(m, q, 1); dirty = true; }
      else if (age > q.life) { const f = 1 - (age - q.life) / 5; if (f <= 0) { q.dead = true; setSplat(m, q, 0.0001); } else setSplat(m, q, f); dirty = true; }
    }
    if (dirty) m.instanceMatrix.needsUpdate = true;
  }
}
function clearSplats() { for (const m of splatMeshes) { m.count = 0; m.userData.n = 0; m.userData.info.fill(undefined); } }
function splat(x, y, z, size, col, wall, ang, stretch, grow) { // a pool, small spots, a fan of droplets thrown along a direction, or a drip down a wall
  if (!wall && G.level === 'main' && Math.hypot(x - PIT.x, z - PIT.z) < PIT.r + size * 0.2) return;   // nothing lands on the open pit
  const fan = !wall && stretch !== undefined, drip = wall && ang !== undefined, small = !wall && !fan && size < 0.34;
  const m = splatMeshes[drip ? 3 : fan ? 2 : small ? 4 : Math.floor(rand(2))], cap = m.userData.cap, i = m.userData.n++ % cap, a = ang === undefined ? rand(6.28) : ang;
  let sx = size, sz = size * (stretch || 1);
  if (fan) { sx = size * 1.7; sz = size * Math.max(1.6, stretch) * 1.25; x += Math.sin(a) * sz * 0.38; z += Math.cos(a) * sz * 0.38; }
  if (drip) sx = size * 5;
  const q = { i, x, y: wall ? y : groundAt(x, z, y) + 0.016 + (i % 30) * 0.0005, z, a, sx, sz, wall: !!wall, drip, t0: G.time, dur: drip ? rand(1.8, 3.2) : wall ? 0.25 : grow || (fan ? 0.3 : small ? 0.4 : 1.4), life: SPLAT_LIFE + rand(10), full: false, dead: false };
  m.userData.info[i] = q; setSplat(m, q, 0.12);
  if (wall && !drip) setTimeout(() => { for (let k = 0; k < 2; k++) { const L = rand(0.5, 1.5) * size * 0.6, wd = 0.06 * size + 0.04; splat(x + rand(-0.25, 0.25) * size, y - L * 0.5, z, wd, col, true, 0, L / wd); } }, 0);   // drips running down
  m.setColorAt(i, tmpCol.set(col).multiplyScalar(0.7)); m.count = Math.min(m.userData.n, cap);
  m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
}
function gore(n) { // blood spattering across your visor when it happens close up
  const box = $('gore'); if (box.childElementCount > 26) return;
  for (let i = 0; i < n; i++) { const d = document.createElement('i'), s = rand(14, 70); d.style.cssText = 'left:' + rand(4, 96) + '%;top:' + rand(6, 90) + '%;width:' + s + 'px;height:' + s * rand(0.8, 1.5) + 'px;animation-duration:' + rand(2.2, 4) + 's;transform:rotate(' + rand(360) + 'deg)'; box.appendChild(d); setTimeout(() => d.remove(), 4000); }
}
const BLOOD = () => [0x5a0408, 0x6e050b, 0x4a0306, 0x7a0810][Math.floor(Math.random() * 4)];   // real blood is dark
function bleed(d, n, big) { // ketchup mostly, with the odd squirt of mustard
  const col = Math.random() < 0.94 ? BLOOD() : 0xd9a400, cy = d.y + d.off + 0.8 * d.sc;
  for (let k = 0; k < n; k++) drop(d.x + rand(-0.2, 0.2), cy + rand(-0.3, 0.3), d.z + rand(-0.2, 0.2), rand(-3.5, 3.5), rand(1, 6.5), rand(-3.5, 3.5), col, rand(0.6, 1.3), big ? 0.06 : 0.04, 16, 0.15);
  if (big) splat(d.x + rand(-0.5, 0.5), d.y, d.z + rand(-0.5, 0.5), rand(1.8, 3.2) * Math.min(d.sc, 2.5), col);
}
/* ---------- hot dog types ---------- */
const DOGS = {
  plain: { color: 0xc9543a, hp: 1, speed: 3.2, dmg: 0, val: 1, scale: 1, flee: true, from: 1, w: n => n <= 2 ? 1 : Math.max(0.06, 0.9 - 0.1 * n) },
  angry: { color: 0xa3301f, hp: 1.3, speed: 3.3, dmg: 4, val: 1.3, scale: 1.05, from: 3, w: 1 },
  spicy: { color: 0xff2a12, hp: 0.9, speed: 5.4, dmg: 5, val: 1.6, scale: 0.9, from: 7, w: 0.6 },
  corn: { color: 0xd39a3c, hp: 2.2, speed: 4.3, dmg: 7, val: 2.2, scale: 1.1, from: 9, w: 0.45, extra: 'stick', lift: 0.32, matte: true },
  jumbo: { color: 0x7a3320, hp: 4.5, speed: 2.5, dmg: 10, val: 3.5, scale: 1.7, from: 11, w: 0.3 },
  chili: { color: 0xff5a1a, hp: 1.2, speed: 5.0, dmg: 0, val: 2.5, scale: 1, from: 14, w: 0.3, extra: 'stem', bomb: true },
  cheese: { color: 0xf2a41e, hp: 2.8, speed: 3.9, dmg: 8, val: 3, scale: 1.2, from: 17, w: 0.4, extra: 'drip' },
  gunner: { color: 0xb03a2a, hp: 1.6, speed: 3.2, dmg: 3, val: 3.5, scale: 1.05, from: 20, w: n => Math.min(0.7, 0.3 + (n - 20) * 0.03), gun: 1, extra: 'gun1' },
  frost: { color: 0xa9dcff, hp: 7, speed: 2.2, dmg: 12, val: 5, scale: 1.5, from: 23, w: 0.25, extra: 'ice' },
  shotgunner: { color: 0xc98a1a, hp: 2.2, speed: 3.4, dmg: 3, val: 4.5, scale: 1.15, from: 26, w: 0.35, gun: 2, extra: 'gun2' },
  heavy: { color: 0x5a2a1a, hp: 6, speed: 2.2, dmg: 4, val: 8, scale: 1.7, from: 32, w: 0.15, gun: 3, extra: 'gun3' },
};
if (FRY) { // the fry factory's line-up: every few stages something bigger, faster or better armed climbs out of the truck
  for (const k in DOGS) delete DOGS[k];
  Object.assign(DOGS, {
    plain: { color: 0xd2ad72, hp: 1, speed: 3.3, dmg: 0, val: 1, scale: 1, flee: true, from: 1, w: n => n <= 1 ? 1 : Math.max(0.05, 0.8 - 0.12 * n) },
    russet: { color: 0xa87b45, hp: 1.4, speed: 3.4, dmg: 5, val: 1.3, scale: 1.05, from: 1, w: n => n <= 1 ? 0.5 : 1 },
    red: { color: 0xc04a3c, hp: 0.8, speed: 5.8, dmg: 4, val: 1.5, scale: 0.72, from: 3, w: 0.7 },
    sweet: { color: 0xe07c2c, hp: 2.4, speed: 4.2, dmg: 8, val: 2.3, scale: 1.2, from: 5, w: 0.55 },
    baker: { color: 0x8c6438, hp: 5.5, speed: 2.5, dmg: 12, val: 3.6, scale: 1.8, from: 7, w: 0.35 },
    purple: { color: 0x74428a, hp: 3.4, speed: 4.4, dmg: 10, val: 3, scale: 1.3, from: 10, w: 0.45 },
    hot: { color: 0xff7426, hp: 1.3, speed: 5.2, dmg: 0, val: 2.6, scale: 1, from: 12, w: 0.3, bomb: true },
    gunner: { color: 0xb08a52, hp: 1.8, speed: 3.2, dmg: 3, val: 3.6, scale: 1.1, from: 14, w: n => Math.min(0.7, 0.3 + (n - 14) * 0.03), gun: 1, extra: 'gun1' },
    golden: { color: 0xf0c64a, hp: 4.5, speed: 4.1, dmg: 11, val: 4.5, scale: 1.35, from: 16, w: 0.4 },
    giant: { color: 0x7a5a36, hp: 12, speed: 2.1, dmg: 18, val: 8, scale: 2.5, from: 19, w: 0.22 },
    shotgunner: { color: 0xc99a4a, hp: 2.6, speed: 3.4, dmg: 3, val: 4.8, scale: 1.2, from: 22, w: 0.35, gun: 2, extra: 'gun2' },
    heavy: { color: 0x5e4426, hp: 7, speed: 2.2, dmg: 4, val: 9, scale: 1.8, from: 27, w: 0.18, gun: 3, extra: 'gun3' },
  });
}
const BOSSN = ['BIG FRANK', 'BIGGER FRANK', 'FRANK THE TANK', 'SIR FRANKS-A-LOT', 'GENERAL FRANKFURTER', 'THE WURST'];
const dogs = [];
const EYE = new T.SphereGeometry(1, 16, 12), MOUTH = new T.TorusGeometry(0.303, 0.02, 6, 16, 0.95);
const mouthM = new T.Matrix4().makeTranslation(0, 1.17, 0).multiply(new T.Matrix4().makeRotationY(-(Math.PI / 2 - 0.475))).multiply(new T.Matrix4().makeRotationX(Math.PI / 2));
function faceParts(kind, dy = 0) {
  const p = [[MOUTH, new T.Matrix4().makeTranslation(0, dy, 0).multiply(mouthM), 0x1a0806]];
  for (const s of [-1, 1]) {
    if (kind === 'dead') { for (const r of [-0.78, 0.78]) p.push([GEO.box, M4(s * 0.13, 1.45 + dy, 0.285, 0.2, 0.04, 0.04, 0, 0, r), 0x120504]); continue; }
    p.push([EYE, M4(s * 0.135, 1.45 + dy, 0.235, 0.125, 0.14, 0.09), 0xffffff], [EYE, M4(s * 0.125, 1.44 + dy, 0.305, 0.062, 0.07, 0.04), 0x05070a],
      [EYE, M4(s * 0.125 + 0.03, 1.48 + dy, 0.335, 0.02, 0.02, 0.012), 0xffffff]);
    if (kind === 'angry') p.push([GEO.box, M4(s * 0.13, 1.63 + dy, 0.29, 0.2, 0.05, 0.06, 0, 0, s * 0.45), 0x150604]);
  }
  return merge(p);
}
const FACE = { calm: bendGeo(faceParts('calm'), 1.1), angry: bendGeo(faceParts('angry'), 1.1), dead: bendGeo(faceParts('dead', -1.1), 0) };
const faceMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0 });
const TORUS = new T.TorusGeometry(1, 0.1, 8, 24);
const gunParts = (k, x) => { // the little guns the hot dogs carry
  const big = k === 3, col = k === 2 ? 0xffc21a : 0xd8161a, p = [];
  p.push([GEO.box, M4(x, 0.8, 0.14, big ? 0.15 : 0.09, big ? 0.15 : 0.1, big ? 0.52 : 0.32), 0x343c4c], [GEO.box, M4(x, 0.7, 0.04, 0.06, 0.14, 0.07), 0x1a1f29]);
  if (big) p.push([GEO.cylLo, MR(x, 0.8, 0.5, 0, 0.045, 0.3, 0.045), 0x10141c], [GEO.cylLo, M4(x - Math.sign(x) * 0.1, 0.74, 0.1, 0.09, 0.07, 0.09, 0, 0, Math.PI / 2), 0x24492a]);
  else {
    p.push([GEO.cylLo, MR(x, 0.8, 0.4, 0, 0.055, 0.17, 0.055), col], [GEO.cylLo, MR(x, 0.8, 0.5, 0, 0.022, 0.04, 0.022), 0xf2f2f2]);
    for (const o of k === 2 ? [-0.022, 0.022] : [0]) p.push([GEO.cylLo, MR(x + o, 0.8, 0.36, 0, 0.02, 0.16, 0.02), 0xc8d0da]);
  }
  const grow = new T.Matrix4().makeTranslation(x * 1.15, 0.8, 0.14).multiply(new T.Matrix4().makeScale(1.7, 1.7, 1.7)).multiply(new T.Matrix4().makeTranslation(-x, -0.8, -0.14));
  for (const q of p) q[1] = grow.clone().multiply(q[1]);
  return p;
};
const KITS = {}, loose = [];
function extraKit(k) { // what a hot dog wears: marks that are part of it, plus gear that can be shot off
  if (KITS[k]) return KITS[k];
  const base = [], items = [], it = (c, r, hp, parts, tag) => items.push({ c, r, hp, tag, geo: merge(parts) });
  if (k === 'stick') base.push([GEO.cylLo, M4(0, 0.2, 0, 0.04, 0.5, 0.04), 0xd9b77a]);
  if (k === 'drip') for (let i = 0; i < 6; i++) base.push([GEO.ball, M4(Math.sin(i * 1.05) * 0.29, 1.3 - (i % 3) * 0.13, Math.cos(i * 1.05) * 0.29, 0.07, 0.11 + (i % 2) * 0.06, 0.05), 0xffd23c]);
  if (k === 'stem') it([0, 1.56, 0], 0.2, 1, [[GEO.cone, M4(0, 1.58, 0, 0.09, 0.2, 0.09), 0x2a9a3a], [GEO.ball, M4(0.08, 1.52, 0, 0.1, 0.02, 0.05, 0, 0, 0.5), 0x38b04a], [GEO.ball, M4(-0.08, 1.52, 0, 0.1, 0.02, 0.05, 0, 0, -0.5), 0x38b04a]]);
  if (k === 'ice') it([0, 1.55, 0], 0.3, 2, [0, 1, 2, 3, 4].map(i => [GEO.cone, M4(Math.sin(i * 1.26) * 0.2, 1.52, Math.cos(i * 1.26) * 0.2, 0.07, 0.3, 0.07, Math.cos(i * 1.26) * 0.5, 0, -Math.sin(i * 1.26) * 0.5), 0xdff3ff]));
  if (k === 'gun1' || k === 'gun2') { it([0.48, 0.8, 0.3], 0.3, 2, gunParts(k === 'gun1' ? 1 : 2, 0.42), 'gun'); it([0, 1.33, 0], 0.36, 2, [[TORUS, MR(0, 1.33, 0, 0, 0.3, 0.3, 0.45), k === 'gun1' ? 0xd8161a : 0xffc21a]]); }
  if (k === 'gun3') { it([0.53, 0.8, 0.3], 0.34, 3, gunParts(3, 0.46), 'gun'); it([0, 1.45, 0], 0.36, 3, [[EYE, M4(0, 1.47, 0, 0.33, 0.15, 0.33), 0x1a1f29], [TORUS, MR(0, 1.4, 0, 0, 0.32, 0.32, 0.3), 0x3df2ff]]); }
  return KITS[k] = { base: base.length ? merge(base) : null, items };
}
function bossKit(tier, fin) { // grill marks and teeth are part of the boss; the collar, launchers, helmet, armour, guns and crown are gear
  const base = [], items = [], it = (c, r, hp, parts, tag) => items.push({ c, r, hp, tag, geo: merge(parts) });
  for (const y of [0.55, 0.75, 0.95]) base.push([TORUS, new T.Matrix4().makeTranslation(0, y, 0).multiply(new T.Matrix4().makeRotationZ(0.3)).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)).multiply(new T.Matrix4().makeScale(0.303, 0.303, 0.12)), 0x2a0d08]);
  for (let i = 0; i < 6; i++) { const a = -0.38 + i * 0.152; base.push([GEO.box, M4(Math.sin(a) * 0.3, 0.775, Math.cos(a) * 0.3, 0.036, 0.06, 0.03, 0, a, 0), 0xf6f2e6]); }
  { const p = [[TORUS, MR(0, 0.33, 0, 0, 0.31, 0.31, 0.4), 0x1a1f29]]; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; p.push([GEO.cone, MR(Math.sin(a) * 0.36, 0.33, Math.cos(a) * 0.36, a, 0.03, 0.12, 0.03), 0xdfe6ee]); } it([0, 0.33, 0], 0.42, 4, p); }
  if (tier >= 2) for (const s of [-1, 1]) it([s * 0.43, 1.0, 0.1], 0.22, 3, [[GEO.cylLo, MR(s * 0.43, 1.0, 0.08, 0, 0.07, 0.34, 0.07), 0x2f8a3a], [GEO.box, M4(s * 0.36, 1.0, 0, 0.1, 0.1, 0.12), 0x1a1f29], [GEO.ball, M4(s * 0.43, 1.0, 0.26, 0.06), 0x56d06a]], 'pick' + s);
  if (tier >= 3) { it([0, 1.2, 0], 0.34, 5, [[EYE, M4(0, 1.13, 0, 0.33, 0.15, 0.33), 0x2a3344], [GEO.cone, M4(0, 1.32, 0, 0.05, 0.16, 0.05), 0xdfe6ee]]); for (const y of [0.18, 0.5]) it([0, y, 0.3], 0.2, 3, [[GEO.box, M4(0, y, 0.3, 0.3, 0.14, 0.05), 0x3a4558]]); }
  if (tier >= 4 && !fin) for (const s of [-1, 1]) { const p = gunParts(3, s * 0.5); for (const q of p) q[1] = new T.Matrix4().makeTranslation(0, -0.2, 0).multiply(q[1]); it([s * 0.57, 0.6, 0.3], 0.34, 5, p, 'gun' + s); }
  if (fin) { const p = [[TORUS, MR(0, 1.2, 0, 0, 0.2, 0.2, 0.5), 0xffc21a]]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.push([GEO.cone, M4(Math.sin(a) * 0.2, 1.28, Math.cos(a) * 0.2, 0.035, 0.14, 0.035), 0xffd84a]); } it([0, 1.26, 0], 0.26, 6, p);
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, a = rand(-1.2, 1.2), y = rand(0.1, 1.3); base.push([GEO.ball, M4(s * (0.36 + Math.cos(a) * 0.27), y, -0.08 + Math.sin(a) * 0.45, 0.022, 0.03, 0.022), 0xf7ecc8]); } }
  return { base: merge(base), items };
}
function addKit(g, kit) {
  const u = g.userData; u.items = u.items || []; u.gone = u.gone || {}; if (kit.base) g.add(new T.Mesh(kit.base, propMat));
  for (const q of kit.items) { const m = new T.Mesh(q.geo, propMat); m.castShadow = true; g.add(m); u.items.push({ m, par: g, c: new T.Vector3(q.c[0], q.c[1], q.c[2]), r: q.r, hp: q.hp, tag: q.tag }); }
}
const lost = (d, tag) => !!(d.g.userData.gone && d.g.userData.gone[tag]);
function knockItems(d, hx, hy, hz, ux, uz) { // gear near where the shot landed takes the hit, and comes off once it has had enough
  const u = d.g.userData, list = u.items; if (!list || !list.length) return; let best = -1, bd = 0.16 * d.sc;
  for (let i = 0; i < list.length; i++) { const q = list[i]; v3.copy(q.c); q.par.localToWorld(v3); const dd = Math.hypot(v3.x - hx, v3.y - hy, v3.z - hz) - q.r * d.sc; if (dd < bd) { bd = dd; best = i; } }
  if (best < 0) return; const q = list[best]; v3.copy(q.c); q.par.localToWorld(v3);
  puff(v3.x, v3.y, v3.z, 0xffd9a0, 4, 3, 0.25, 0.05, 12); tone('square', 900 + rand(500), 500, 0.05, 0.05);
  if (--q.hp > 0) return;
  list.splice(best, 1); (u.gone = u.gone || {})[q.tag || '-'] = true; if (q.tag === 'gun') d.noGun = true;
  const piv = new T.Group(); piv.position.copy(v3); scene.add(piv); piv.attach(q.m);                                   // it comes off and clatters to the floor
  loose.push({ g: piv, vx: ux * rand(2, 5) + rand(-2, 2), vy: rand(3, 6.5), vz: uz * rand(2, 5) + rand(-2, 2), wx: rand(-9, 9), wz: rand(-9, 9), life: 25, r: Math.max(0.08, q.r * d.sc * 0.45), rest: false });
  if (loose.length > 40) { scene.remove(loose[0].g); loose.shift(); }
  SFX.click(); tone('triangle', 1400, 700, 0.12, 0.08);
}
function updateLoose(dt) {
  for (let i = loose.length - 1; i >= 0; i--) {
    const o = loose[i], p = o.g.position; o.life -= dt;
    if (o.life <= 0) { scene.remove(o.g); loose.splice(i, 1); continue; }
    if (o.life < 1) o.g.scale.setScalar(Math.max(0.001, o.life));
    if (o.rest) continue;
    o.vy -= 20 * dt; p.x = clamp(p.x + o.vx * dt, -HX + 0.3, HX - 0.3); p.y += o.vy * dt; p.z = clamp(p.z + o.vz * dt, -HZ + 0.3, HZ - 0.3); o.g.rotation.x += o.wx * dt; o.g.rotation.z += o.wz * dt;
    const gy = groundAt(p.x, p.z, p.y + 0.3) + o.r;
    if (p.y < gy) { p.y = gy; o.vy = -o.vy * 0.35; o.vx *= 0.6; o.vz *= 0.6; o.wx *= 0.5; o.wz *= 0.5; if (Math.abs(o.vy) < 1.2) o.rest = true; else tone('triangle', 900 + rand(400), 500, 0.06, 0.05); }
  }
}
const squiggleGeo = (() => { const pts = []; for (let i = 0; i <= 12; i++) pts.push(new T.Vector3(Math.sin(i * 1.6) * 0.09, 0.45 + i * 0.055, 0.3 + Math.cos(i * 1.6) * 0.004)); return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.028, 8); })();
let ELITE_GEO = null;
const ELITE_NAMES = ['CHUNK', 'THE BRAT', 'KNACK', 'FAT LINK', 'BOLOGNA BILL', 'SIR LOIN', 'BIG WIENER'];
const barBg = new T.PlaneGeometry(1.36, 0.17), barFill = new T.PlaneGeometry(1.28, 0.1).translate(0.64, 0, 0);
function nameTag(d) { // its name, floating just over the little health bar
  const m = new T.Mesh(new T.PlaneGeometry(1.5, 0.3), new T.MeshBasicMaterial({ map: canvasTex(512, 100, (g, w, h) => { g.font = '900 62px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = '#000'; g.strokeText(d.name, w / 2, h / 2, w * 0.96); g.fillStyle = '#fff'; g.fillText(d.name, w / 2, h / 2, w * 0.96); }), transparent: true, depthWrite: false, fog: false }));
  m.position.y = 0.26; d.bar.add(m);
}
function addBar(d) { // a small health bar floating above it
  const g = new T.Group(); g.add(new T.Mesh(barBg, new T.MeshBasicMaterial({ color: 0x05080d, transparent: true, opacity: 0.8, fog: false, depthWrite: false })), new T.Mesh(barFill, glow(0xff2d5e, 1.6)));
  g.children[1].position.set(-0.64, 0, 0.002); g.scale.setScalar(1.5); g.renderOrder = 8; scene.add(g); d.bar = g;
}
const TOOTHPICK = merge([[GEO.cylLo, M4(0, 0, 0, 0.014, 0.8, 0.014), 0xe8cf9a], [GEO.cone, M4(0, 0.47, 0, 0.014, 0.14, 0.014), 0xe8cf9a], [GEO.cone, M4(0, -0.47, 0, 0.014, 0.14, 0.014, Math.PI), 0xe8cf9a]]);
const TOOTHPICK_Z = TOOTHPICK.clone().rotateX(Math.PI / 2), woodMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
const chunkGeo = (() => { // a torn lump: yellow skin on one side, raw pink and red meat on the other
  const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, c = [], col = new T.Color(), v = new T.Vector3(), seen = {};
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const key = v.x.toFixed(2) + v.y.toFixed(2) + v.z.toFixed(2), k = seen[key] || (seen[key] = [0.72 + 0.2 * Math.sin(v.x * 5.1 + v.y * 3.3) + 0.14 * Math.sin(v.z * 8.7 + v.x * 6.1) + rand(-0.05, 0.05), Math.random()]);
    const skin = v.y > 0.25; v.multiplyScalar(k[0] * (skin ? 1.06 : 1)); p.setXYZ(i, v.x, v.y * 0.8, v.z);
    col.set(skin ? 0xe9b616 : k[1] < 0.25 ? 0x7a1014 : k[1] < 0.5 ? 0xb8433a : 0xf0a090); c.push(col.r, col.g, col.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
})();
const meatMat = isTouch ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }) : new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 });
const cheeseMat = glossy(0xffc21a, { emissive: new T.Color(0x4a3000) }), UPV = new T.Vector3(0, 1, 0), tmpQ = new T.Quaternion();
function cheese(d, k) { // stringy cheese stretching from the wound to the chunk in his hand (k: 0 = just grabbed, 1 = about to snap, <0 = gone)
  const u = d.g.userData; if (!u.strands) { u.strands = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(GEO.cylLo, cheeseMat); m.visible = false; d.g.add(m); u.strands.push(m); } }
  if (k < 0) { for (const m of u.strands) m.visible = false; return; }
  u.chunk.getWorldPosition(v2); d.g.worldToLocal(v2);
  u.strands.forEach((m, i) => {
    const ox = (i - 2.5) * 0.035, oy = Math.sin(i * 2.3) * 0.05, sag = Math.sin(i * 1.7 + 1) * 0.03 * (1 - k);
    v3.set(ox, 0.55 + oy, 0.27); v1.set(v2.x + ox * 0.5, v2.y + oy * 0.5 + sag, v2.z); const len = v1.distanceTo(v3);
    m.visible = len > 0.02 && k < 0.6 + i * 0.07;                                                   // they snap one by one
    m.position.copy(v3).lerp(v1, 0.5); v1.sub(v3).normalize(); m.quaternion.setFromUnitVectors(UPV, v1); const r = Math.max(0.004, 0.022 * (1 - k * 0.85)); m.scale.set(r, len, r);
  });
}
function introRip(d, t, dt) { // his entrance: he slowly, graphically, tears a chunk out of his own stomach
  const u = d.g.userData, A = u.arms[0], Q = THROWQ, wound = () => { v1.set(0, 0.55, 0.3); d.g.localToWorld(v1); return v1; };
  if (t < 1.1) { A.quaternion.slerp(Q.grab, Math.min(1, dt * 4)); d.g.rotation.x = 0.12 * Math.min(1, t); return; }
  if (t < 3.9) {
    if (!d.rip1) { d.rip1 = true; const w = wound(); gouge(d.body, d.mat.color, w.x, w.y, w.z, 1.5); u.chunk.visible = true; SFX.splat(); SFX.punch(); for (let k = 0; k < 20; k++) drop(w.x, w.y, w.z, rand(-3, 3), rand(0, 5), rand(-3, 3), BLOOD(), 1.3, rand(0.05, 0.1), 15, 0.8); }
    const k = (t - 1.1) / 2.8, sh = 0.03 + 0.05 * k;                                                // straining harder and harder
    tmpQ.slerpQuaternions(Q.grab, Q.pull, k * k * 0.9); A.quaternion.copy(tmpQ); A.rotateZ(Math.sin(t * 61) * sh); A.rotateX(Math.sin(t * 47) * sh);
    d.g.rotation.x = 0.12 + Math.sin(t * 38) * 0.02 * (1 + k); d.g.rotation.z = Math.sin(t * 53) * 0.025 * (1 + k); cheese(d, k * 0.55);
    const w = wound(); if (Math.random() < 0.7) drop(w.x + rand(-0.3, 0.3), w.y, w.z, rand(-1, 1), rand(-1, 2), rand(0, 2), Math.random() < 0.3 ? 0xffc21a : BLOOD(), 1.3, rand(0.04, 0.08), 15, 0.8);
    if (Math.floor(t * 3) !== Math.floor((t - dt) * 3)) { SFX.grind(); gouge(d.body, d.mat.color, w.x + rand(-0.2, 0.2), w.y + rand(-0.2, 0.2), w.z, 0.9); }   // the hole keeps tearing wider
    return;
  }
  if (!d.rip2) { // it comes free
    d.rip2 = true; cheese(d, -1); const w = wound(); SFX.splat(); SFX.punch(); SFX.roar();
    for (let k = 0; k < 40; k++) drop(w.x, w.y, w.z, rand(-5, 5), rand(0, 7), rand(-2, 6), k % 4 ? BLOOD() : 0xffc21a, 1.4, rand(0.05, 0.11), 15, 0.8);
    chunk(w.x, w.y, w.z, d.def.color, 12, 6, 1.8); for (let k = 0; k < 4; k++) splat(d.x + rand(-3, 3), 0, d.z + rand(0, 4), rand(1.2, 2.6), k % 2 ? BLOOD() : 0xd9a400);
  }
  d.g.rotation.x = 0; d.g.rotation.z = 0;
  if (t < 4.7) A.quaternion.slerp(Q.wind, Math.min(1, dt * 7));                                     // holds it up...
  else { if (!d.rip3) { d.rip3 = true; u.chunk.visible = false; u.chunk.getWorldPosition(v1); shoot(v1, 0xf0a090, 1, 20, 0, 0.6); SFX.throw_(); } A.quaternion.slerp(Q.toss, Math.min(1, dt * 16)); }   // ...and hurls it at you
}
const armQ = (x, y, z) => new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(x, y, z).normalize());
const THROWQ = { idle: armQ(-0.25, -1, 0.1), grab: armQ(0.31, -0.43, 0.28), pull: armQ(0.2, -0.3, 0.9), wind: armQ(-0.3, 0.8, -0.5), toss: armQ(0.1, 0.2, 1) };
let MEANER_FACE = null;
function addStyle(g, def, mat) {
  const arms = []; g.userData.arms = arms;
  if (def.style === 'meaner') { // Weiner the Meaner: glowing red eyes, a wide smirk full of toothpick teeth, toothpicks for arms
    if (!MEANER_FACE) {
      const p = [[EYE, M4(0, 0.8, 0.25, 0.2, 0.1, 0.07, 0, 0, 0.2), 0x2a0306], [EYE, M4(0.02, 0.775, 0.27, 0.1, 0.04, 0.05, 0, 0, 0.2), 0x8a1418]], cs = Math.cos(0.2), sn = Math.sin(0.2);
      for (let i = 0; i < 8; i++) for (const up of [1, -1]) {
        const x = -0.165 + i * 0.047 + (up < 0 ? 0.023 : 0), k = Math.sqrt(Math.max(0, 1 - (x / 0.2) * (x / 0.2))), yo = up * (0.08 * k - 0.03), len = (0.07 + 0.03 * ((i * 7) % 3)) * (0.5 + 0.5 * k);
        p.push([GEO.cone, M4(x * cs - yo * sn, 0.8 + x * sn + yo * cs, 0.262 + 0.05 * k, 0.012, len, 0.012, up > 0 ? Math.PI : 0, 0, 0.2), 0xf0dcae]);
      }
      for (const s of [-1, 1]) p.push([EYE, M4(s * 0.127, 1.095, 0.292, 0.014, 0.05, 0.02, 0, 0, s * 0.4), 0x050505], [GEO.box, M4(s * 0.13, 1.2, 0.26, 0.2, 0.045, 0.06, 0, 0, s * 0.5), 0x050505]);
      MEANER_FACE = { geo: merge(p), eyes: merge([-1, 1].map(s => [EYE, M4(s * 0.13, 1.1, 0.247, 0.105, 0.068, 0.05, 0, 0, s * 0.4), 0xffffff])) };
    }
    g.add(new T.Mesh(MEANER_FACE.geo, propMat), new T.Mesh(MEANER_FACE.eyes, glow(0xff1010, 3.2)));
    for (const s of [-1, 1]) { const arm = new T.Group(); arm.position.set(s * 0.29, 0.9, 0.02); const pk = new T.Mesh(TOOTHPICK, woodMat); pk.position.y = 0.45; pk.castShadow = true; arm.add(pk); arm.rotation.set(0.5, 0, -s * 1.15); g.add(arm); arms.push(arm); }
  } else { // the wave-25 boss: hot dog arms, a toothpick in his left hand, and he throws bits of himself
    for (const s of [-1, 1]) {
      const arm = new T.Group(); arm.position.set(s * 0.31, 0.98, 0.02); g.add(arm); arms.push(arm);
      const up = new T.Mesh(GEO.cap, mat); up.scale.set(0.3, 0.35, 0.3); up.position.y = -0.26; up.castShadow = true; arm.add(up); mesh(EYE, mat, 0, -0.55, 0, 0.09, 0.09, 0.09, arm);
      if (s > 0) { const pk = new T.Mesh(TOOTHPICK, woodMat); pk.position.set(0, -0.55, 0.18); pk.rotation.x = Math.PI / 2 - 0.5; pk.scale.setScalar(0.85); arm.add(pk); (g.userData.items = g.userData.items || []).push({ m: pk, par: arm, c: new T.Vector3(0, -0.55, 0.18), r: 0.3, hp: 3 }); arm.rotation.set(-0.4, 0, 0.25); }
      else { arm.quaternion.copy(THROWQ.idle); g.userData.chunk = mesh(chunkGeo, meatMat, 0, -0.68, 0, 0.17, 0.17, 0.17, arm); g.userData.chunk.castShadow = true; g.userData.chunk.visible = false; }
    }
  }
}
function styleBrain(d, dt, wm) {
  const u = d.g.userData, dist = Math.hypot(P.x - d.x, P.z - d.z);
  if (d.def.style === 'meaner') {
    const close = dist < d.r + 3.5;                                                    // jabs with both toothpicks up close
    u.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.x = 0.5 + (close ? Math.max(0, Math.sin(d.t * 13 + i * Math.PI)) * 1.0 : Math.sin(d.t * 2 + i) * 0.15); a.rotation.z = -s * (close ? 0.6 : 1.15); });
    d.t5 = (d.t5 ?? 3) - dt;
    if (d.t5 <= 0 && dist > 6) { d.t5 = 7; v1.set(d.x, d.y + d.h * 0.6, d.z); for (const o of [-0.28, -0.14, 0, 0.14, 0.28]) shoot(v1, 0xe8cf9a, 11 * wm, 23, o, 0.55); SFX.throw_(); }   // and flings them from range
    return;
  }
  const A = u.arms[0], Q = THROWQ; d.tt = (d.tt ?? 2.5) - dt;
  if (!d.tp) { A.quaternion.slerp(Q.idle, Math.min(1, dt * 6)); if (d.tt <= 0 && dist > 4) { d.tp = 1; d.tt = 0.45; } }
  else if (d.tp === 1) { // reaches into his own stomach...
    A.quaternion.slerp(Q.grab, Math.min(1, dt * 14));
    if (d.tt <= 0) { // ...and rips a piece out
      v1.set(0, 0.55, 0.3); d.g.localToWorld(v1); gouge(d.body, d.mat.color, v1.x, v1.y, v1.z, 1.3); SFX.splat(); SFX.punch();
      for (let k = 0; k < 14; k++) drop(v1.x, v1.y, v1.z, rand(-3, 3), rand(0, 5), rand(-3, 3), BLOOD(), 1.2, rand(0.05, 0.09), 15, 0.7);
      chunk(v1.x, v1.y, v1.z, d.def.color, 5, 5, 1.6); u.chunk.visible = true; d.tp = 2; d.tt = 0.55;
    }
  }
  else if (d.tp === 2) { cheese(d, 1 - d.tt / 0.55); if (d.tt <= 0) { cheese(d, -1); u.chunk.getWorldPosition(v1); for (let k = 0; k < 6; k++) drop(v1.x, v1.y, v1.z, rand(-2, 2), rand(0, 3), rand(-2, 2), 0xffc21a, 1, 0.05, 15, 0.5); } A.quaternion.slerp(Q.pull, Math.min(1, dt * 8)); if (Math.random() < 0.5) { u.chunk.getWorldPosition(v1); drop(v1.x, v1.y, v1.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), BLOOD(), 1, 0.05, 15, 0.7); } if (d.tt <= 0) { d.tp = 3; d.tt = 0.35; } }
  else if (d.tp === 3) { A.quaternion.slerp(Q.wind, Math.min(1, dt * 12)); if (d.tt <= 0) { d.tp = 4; d.tt = 0.3; u.chunk.visible = false; u.chunk.getWorldPosition(v1); shoot(v1, 0xf0a090, 100, 21, 0, 0.6); SFX.throw_(); SFX.swing(); } }   // 100 damage if it lands
  else { A.quaternion.slerp(Q.toss, Math.min(1, dt * 18)); if (d.tt <= 0) { d.tp = 0; d.tt = rand(3, 4.2); } }
  u.arms[1].rotation.x = -0.4 + Math.sin(d.t * 3) * 0.25;
  d.t1 -= dt; if (d.t1 <= 0) { d.t1 = 0.9; d.side = -(d.side || 1); v1.set(d.x, d.y + d.h * 0.78, d.z); shoot(v1, d.side < 0 ? 0xff2a1a : 0xffc21a, 8 * wm, 16, rand(-0.08, 0.08), 0.34); }   // plus ketchup and mustard
}
function makeDogMesh(def, kind, tier) {
  const g = new T.Group(), lift = def.lift || 0;
  const mat = sausageMat(def.color, def.matte);
  const body = new T.Mesh(GEO.body, mat); body.position.y = 0.75 + lift; body.castShadow = true; g.add(body);
  if (def.style !== 'meaner') { const f = new T.Mesh(def.flee ? FACE.calm : FACE.angry, faceMat); f.position.y = -0.35 + lift; g.add(f); }
  if (def.extra) addKit(g, extraKit(def.extra));
  if (def.elite) { addKit(g, ELITE_GEO || (ELITE_GEO = bossKit(1, false))); const m = new T.Mesh(squiggleGeo, glossy(0xffc21a)); m.position.y = -0.35; g.add(m); }
  if (kind && def.style !== 'meaner' && !def.fb) {
    const m = new T.Mesh(squiggleGeo, glossy(0xffc21a)); m.position.y = -0.35; g.add(m);
    const k = new T.Mesh(squiggleGeo, glossy(0xd8161a)); k.position.y = -0.35; k.rotation.y = 0.5; k.scale.x = -1; g.add(k);
    addKit(g, bossKit(def.style ? 1 : tier, kind === 'final'));
  }
  if (def.style) addStyle(g, def, mat);
  if (def.fb) fryBossMesh(g, def, mat);
  if (def.bun) { // a mini Big Bun
    for (const s of [-1, 1]) { const bun = new T.Mesh(GEO.cap, std(0xd9a55a, 0.55, 0)); bun.scale.set(0.9, 1.02, 1.5); bun.position.set(s * 0.36, 0.72, -0.08); bun.castShadow = true; g.add(bun); }
    const m = new T.Mesh(squiggleGeo, glossy(0xffc21a)); m.position.y = -0.35; g.add(m); const k = new T.Mesh(squiggleGeo, glossy(0xd8161a)); k.position.y = -0.35; k.rotation.y = 0.5; k.scale.x = -1; g.add(k);
  }
  if (kind === 'final') {
    for (const s of [-1, 1]) {
      const bun = new T.Mesh(GEO.cap, std(0xd9a55a, 0.55, 0)); bun.scale.set(0.9, 1.02, 1.5); bun.position.set(s * 0.36, 0.72, -0.08); bun.castShadow = true; g.add(bun);
      const mg = new T.Group(); g.add(mg); (g.userData.items = g.userData.items || []).push({ m: mg, par: g, c: new T.Vector3(s * 0.95, 1.1, 0.2), r: 0.36, hp: 14, tag: 'mach' + s });
      mesh(GEO.cyl, std(0x1a2436, 0.2, 0.95), s * 0.95, 0.95, 0.1, 0.22, 0.6, 0.22, mg);
      const b = makeBottle(s < 0 ? 'k' : 'm', 4.2); b.position.set(s * 0.95, 1.24, 0.1); mg.add(b); (g.userData.bottles = g.userData.bottles || []).push(b);
      const nz = mesh(GEO.cylLo, std(0xdfe6ee, 0.12, 1), s * 0.95, 1.05, 0.38, 0.07, 0.4, 0.07, mg); nz.rotation.x = Math.PI / 2;
      mesh(GEO.sphere, glow(s < 0 ? 0xff2a1a : 0xffc21a, 3), s * 0.95, 1.05, 0.6, 0.05, 0.05, 0.05, mg);
    }
  }
  return { g, mat, body };
}
function spawnDog(type, opt = {}) {
  const def = opt.def || DOGS[type];
  const { g, mat, body } = makeDogMesh(def, opt.kind, opt.tier || 0);
  const sc = def.scale;
  const d = { g, mat, body, def, sc, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'air', hp: hpBase() * def.hp, r: 0.4 * sc, h: 1.6 * sc,
    speed: def.speed * rand(0.9, 1.1), dmg: def.dmg * (1 + 0.04 * WV()), atk: 0.5, flash: 0, t: rand(10), wa: rand(6.28), hop: rand(1), off: 0, jumpCd: 1, spin: true,
    boss: opt.kind || null, tier: opt.tier || 0, t1: rand(1.5, 3), t2: 3, t3: 8, t4: 2, burst: 0, kx: 0, kz: 0, stun: 0, flinch: 0, strafe: Math.random() < 0.5 ? 1 : -1, name: opt.name || '',
    val: Math.max(1, Math.round(3 * (1 + 0.25 * (WV() - 1)) * def.val)) };
  d.maxHp = d.hp; if (FRY && !opt.kind) frySpawn(d);
  if (opt.at) { d.x = opt.at.x + rand(-2, 2); d.z = opt.at.z + rand(-2, 2); d.y = opt.at.y; d.state = 'walk'; puff(d.x, d.y + 1, d.z, 0xffffff, 6, 3, 0.4, 0.15); }
  else if (opt.kind && !opt.tubeIn) { d.state = 'rise'; d.rise = 0; d.riseDur = 1.6; d.x = 0; d.z = G.level === 'boss' ? -8 : -3; d.y = -d.h - 0.6; d.spin = false; SFX.rumble(); }
  else { d.state = 'tube'; d.x = TUBE.x + rand(-1, 1); d.y = TUBE.y + rand(-1.2, 0.5); d.z = -HZ + 0.6; d.vz = rand(8, 12); }
  g.scale.setScalar(sc); g.position.set(d.x, d.y, d.z); scene.add(g); dogs.push(d);
  return d;
}
const v3 = new T.Vector3();
let hitPow = 0; // 0 = fists ... 1 = the best gun: stronger weapons tear bigger holes
function gouge(body, tint, hx, hy, hz, pow, kk = 1) { // carve a crater out of a sausage body, exposing the meat underneath
  if (!body.userData.own) { body.geometry = GEO.body.clone(); body.userData.own = true; }
  body.updateWorldMatrix(true, false); v3.set(hx, hy, hz); body.worldToLocal(v3);
  const geo = body.geometry, pos = geo.attributes.position, col = geo.attributes.color, n = pos.count;
  let bi = 0, bd = 1e9;
  for (let i = 0; i < n; i++) { const dx = pos.getX(i) - v3.x, dy = pos.getY(i) - v3.y, dz = pos.getZ(i) - v3.z, q = dx * dx + dy * dy + dz * dz; if (q < bd) { bd = q; bi = i; } }
  const cx = pos.getX(bi), cy = pos.getY(bi), cz = pos.getZ(bi), R = (0.1 + 0.15 * pow) * rand(0.85, 1.15) * kk, depth = (0.045 + 0.1 * pow) * rand(0.85, 1.15) * kk;
  const tr = Math.max(0.03, tint.r), tg = Math.max(0.03, tint.g), tb = Math.max(0.03, tint.b);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), dist = Math.hypot(x - cx, y - cy, z - cz);
    if (dist >= R) { // a blotchy splat of blood around the wound, and blood running down from it
      if (dist < R * 2.7) { const nz = Math.sin(x * 61.3 + y * 47.7 + z * 83.1 + cx * 31) + Math.sin(x * 23.1 - y * 71.3 + cz * 17), k3 = (1 - (dist - R) / (R * 1.7)) * (nz > -0.2 ? 0.9 : 0.2); col.setXYZ(i, lerp(col.getX(i), 0.3 / tr, k3), lerp(col.getY(i), 0.015 / tg, k3), lerp(col.getZ(i), 0.02 / tb, k3)); }
      if (y < cy && cy - y < 0.5) { const hd = Math.hypot(x - cx, z - cz); if (hd < 0.08) { const k2 = 0.75 * (1 - (cy - y) / 0.5) * (1 - hd / 0.08); col.setXYZ(i, lerp(col.getX(i), 0.3 / tr, k2), lerp(col.getY(i), 0.02 / tg, k2), lerp(col.getZ(i), 0.02 / tb, k2)); } }
      continue;
    }
    const f = 0.5 + 0.5 * Math.cos(Math.PI * dist / R), rag = 0.75 + 0.5 * Math.abs(Math.sin(x * 91.7 + y * 137.3 + z * 53.1));   // ragged, but the same for vertices that share a spot
    const bend = 0.1 * (y / 0.75) * (y / 0.75), rl = Math.hypot(x, z + bend) || 1, nr = Math.max(0.06, rl - depth * f * rag);
    pos.setXYZ(i, x * nr / rl, y + Math.sin(x * 51.3 + z * 77.7) * 0.012 * f, (z + bend) * nr / rl - bend);
    const k = Math.min(1, f * 1.7), deep = f > 0.55, mr = (FRY ? (deep ? 0.8 : 0.97) : deep ? 0.36 : 0.92) / tr, mg = (FRY ? (deep ? 0.66 : 0.9) : deep ? 0.035 : 0.46) / tg, mb = (FRY ? (deep ? 0.3 : 0.6) : deep ? 0.035 : 0.4) / tb;   // raw meat, or pale potato flesh
    col.setXYZ(i, lerp(col.getX(i), mr, k), lerp(col.getY(i), mg, k), lerp(col.getZ(i), mb, k));
  }
  pos.needsUpdate = true; col.needsUpdate = true; geo.computeVertexNormals();
  return { x: cx, y: cy, z: cz };
}
function bloodStain(body, tint, n) { // spatter big blood patches across a body
  if (!body.userData.own) { body.geometry = GEO.body.clone(); body.userData.own = true; }
  const pos = body.geometry.attributes.position, col = body.geometry.attributes.color, tr = Math.max(0.03, tint.r), tg = Math.max(0.03, tint.g), tb = Math.max(0.03, tint.b);
  for (let q = 0; q < n; q++) {
    const a = rand(6.28), cx = Math.sin(a) * 0.3, cy = rand(-0.6, 0.6), cz = Math.cos(a) * 0.3, R = rand(0.16, 0.3), ph = rand(6.28);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), dist = Math.hypot(x - cx, (y - cy) * 0.7, z - cz); if (dist >= R) continue;
      const nz = Math.sin(x * 53 + y * 41 + ph) + Math.sin(z * 67 - y * 29 + ph * 2), k = Math.min(1, (1 - dist / R) * 1.8) * (nz > -0.5 ? 0.92 : 0.25);
      col.setXYZ(i, lerp(col.getX(i), 0.28 / tr, k), lerp(col.getY(i), 0.012 / tg, k), lerp(col.getZ(i), 0.018 / tb, k));
    }
  }
  col.needsUpdate = true;
}
function juice(x, y, z, ux, uz, n) { // greasy juice squirting out
  for (let k = 0; k < n; k++) drop(x, y, z, ux * rand(0, 4) + rand(-2, 2), rand(1, 4.5), uz * rand(0, 4) + rand(-2, 2), k % 3 ? 0x8a3418 : 0x6e050b, 1.1, rand(0.025, 0.05), 15, 0.5);
}
function dent(d, hx, hy, hz) {
  chunk(hx, hy, hz, d.def.color, 1 + Math.round(hitPow * 3), 3.5 + hitPow * 3, Math.min(1.3, d.sc));
  const big = d.boss || d.def.elite, body = d.body; if (!body || G.time - (d.lastW || -1) < (big ? 0.03 : 0.09)) return; d.lastW = G.time;
  const c = gouge(body, d.mat.color, hx, hy, hz, hitPow, big ? Math.max(0.42, 1.5 / d.sc) : 1);   // bosses only get a small dent per shot
  if (Math.random() < 0.3) bloodStain(body, d.mat.color, 1);
  if ((d.leaks = d.leaks || []).length < (big ? 8 : 5)) d.leaks.push({ x: c.x, y: c.y, z: c.z, t: rand(3, 5.5), e: 0, s: rand(0.3) });   // and it bleeds for a while
}
function hitCorpse(c, hx, hy, hz, ux, uz) { // bodies on the floor can be shot up too
  if (c.shred !== undefined) return;
  if (G.time - (c.lastW || -1) > 0.09) { c.lastW = G.time; gouge(c.g.children[0], c.mat.color, hx, hy, hz, hitPow); }
  juice(hx, hy, hz, ux, uz, 3 + Math.round(hitPow * 4)); chunk(hx, hy, hz, c.col, 1 + Math.round(hitPow * 2), 3, Math.min(1.2, c.sc));
  if (Math.random() < 0.4) splat(c.x + ux * rand(0.5, 1.6), c.y, c.z + uz * rand(0.5, 1.6), rand(0.5, 1), c.gold ? 0xd9a400 : c.silver ? 0x8794a6 : 0xb00a12, false, Math.atan2(ux, uz), rand(1.5, 2.5));
  c.anim = null; c.rest = false; c.thrown = false; c.vx += ux * 2.5; c.vz += uz * 2.5; c.vy = Math.max(c.vy, 2.2 + hitPow * 2); c.wx = rand(-8, 8); c.wz = rand(-5, 5);
}
function rayCorpse(ox, oy, oz, dx, dy, dz, range) {
  let best = null, bt = range;
  for (const c of corpses) { const t = (c.x - ox) * dx + (c.y - oy) * dy + (c.z - oz) * dz; if (t < 0 || t > bt) continue; if (Math.hypot(ox + dx * t - c.x, oy + dy * t - c.y, oz + dz * t - c.z) < 0.42 * c.sc) { bt = t; best = c; } }
  return best ? { c: best, t: bt } : null;
}
function damageDog(d, amt, hx, hy, hz) {
  if (d.hp <= 0 || d.state === 'dying') return;
  if (FRY) { if (d.def.fb && d.arm === 0) return; if (d.def.fb && d.arm > 1) amt *= d.arm; if (d.def.fb === 'baron' && curW === 'sixer') amt *= 1.6; if (d.def.mini) { if (G.time - (d.hitT || -9) < 0.12) return; d.hitT = G.time; amt = d.maxHp / 16 + 0.001; } else amt = fryHit(d, amt); }   // a mini boss goes down in 16 hits
  const dx = d.x - P.x, dz = d.z - P.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  if (hx === undefined) { hx = d.x - ux * d.r; hz = d.z - uz * d.r; hy = d.y + d.off + rand(0.4, 1.3) * d.sc; }
  d.hp -= amt; d.flash = 0.07; d.mat.emissive.setRGB(1.2, 1.2, 1.2); dent(d, hx, hy, hz); knockItems(d, hx, hy, hz, ux, uz);
  if (d.boss || d.def.elite) { for (let k = 0; k < 16; k++) drop(hx, hy, hz, ux * rand(-2, 5) + rand(-3, 3), rand(0, 6), uz * rand(-2, 5) + rand(-3, 3), BLOOD(), 1.6, rand(0.04, 0.08), 15, 1); splat(hx + rand(-1.2, 1.2), d.y, hz + rand(-1.2, 1.2), rand(0.5, 1.2), BLOOD()); }   // bosses bleed buckets
  for (let k = 0; k < 10; k++) drop(hx, hy, hz, ux * rand(1, 6) + rand(-1.5, 1.5), rand(0.5, 4.5), uz * rand(1, 6) + rand(-1.5, 1.5), BLOOD(), 1.2, rand(0.03, 0.055), 15, 0.85);
  for (let k = 0; k < 12; k++) drop(hx, hy, hz, ux * rand(6, 14) + rand(-2.5, 2.5), rand(-0.5, 3), uz * rand(6, 14) + rand(-2.5, 2.5), 0x6e050b, 0.45, rand(0.01, 0.02), 8, 0.12);   // a fine mist out the back   // spray out the far side
  if (Math.random() < 0.3) splat(d.x + ux * rand(1.5, 3.5), d.y, d.z + uz * rand(1.5, 3.5), rand(0.5, 1), BLOOD(), false, Math.atan2(ux, uz) + rand(-0.5, 0.5), rand(2, 3.4));
  if (G.state === 'play' && l < 2.6 && Math.random() < 0.35) gore(1);
  if (Math.random() < 0.9) splat(d.x + ux * rand(0.5, 1.4), d.y, d.z + uz * rand(0.5, 1.4), rand(0.6, 1.2) * (0.8 + hitPow), BLOOD(), false, Math.atan2(ux, uz) + rand(-0.25, 0.25), rand(1.6, 2.8));   // thrown out behind them in a fan
  juice(hx, hy, hz, ux, uz, 2 + Math.round(hitPow * 5));
  for (let k = 0; k < 5; k++) splat(d.x + ux * rand(0, 2.5) + rand(-1.3, 1.3), d.y, d.z + uz * rand(0, 2) + rand(-0.9, 0.9), rand(0.1, 0.28), BLOOD());   // spots of spatter all around
  d.flinch = 1; if (!d.boss) { d.kx += ux * 3.2 / d.sc; d.kz += uz * 3.2 / d.sc; d.stun = 0.14; }                                                                  // and they feel it
  if (d.hp <= 0) { if (d.boss) startBossDeath(d); else killDog(d); }
}
/* ---------- ragdolls: the dead hot dog itself flops over, dents and all, and waits to be sucked up ---------- */
const CORPSE_MAX = isTouch ? 70 : 150;
const corpses = [];
function freeCorpse(c) { scene.remove(c.g); c.g.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); c.mat.dispose(); }
function shredValue(c) { SHRED.queue.push({ t: PASTE_T_() + rand(0.4), val: c.val, gold: c.gold, silver: c.silver }); }   // the can appears once the paste has made it down the pipe
const paste = []; // blobs of hot dog paste and blood on their way through the glass pipe
function emitPaste(col, gold, silver) {
  if (FRY) { for (let k = 0; k < 4; k++) paste.push({ t: -k * 0.045, sp: 1 / PASTE_T_(), a: rand(6.28), r: rand(0, 0.05), s: rand(0.19, 0.25), w: rand(-2.5, 2.5), col: gold ? 0xffc21a : silver ? 0xd8dee6 : [0xc98a2a, 0xd9a03a, 0xb87a22, 0xcf932c][k] }); return; }   // whole fried chunks tumbling along
  for (let k = 0; k < 22; k++) paste.push({ t: -k * 0.012 - rand(0.01), sp: 1 / PASTE_T_() * rand(0.93, 1.07), a: rand(6.28), r: rand(0.12, 0.2), s: rand(0.08, 0.15), w: rand(-3, 3), col: k % 3 === 0 ? 0x6e050b : gold ? 0xd9a400 : k % 3 === 1 ? 0xd98a8a : col }); }
function updatePaste(dt) {
  const m = anim.pasteMesh, st = anim.pipeStain.material; let n = 0;
  for (let i = paste.length - 1; i >= 0; i--) { const p = paste[i]; p.t += dt * p.sp; if (p.t >= 1) paste.splice(i, 1); }
  for (const p of paste) {
    if (p.t < 0 || n >= 150) continue; anim.pipe.getPoint(p.t, v1); p.a += p.w * dt; const sq = 1 + 0.28 * Math.sin(p.t * 46 + p.a);   // squeezed along by the pump, pulse by pulse
    dummy.position.set(v1.x + Math.cos(p.a) * p.r, v1.y + Math.sin(p.a) * p.r * 0.8, v1.z + Math.sin(p.a * 1.3) * p.r * 0.6); dummy.rotation.set(p.a, p.a * 0.7, 0); dummy.scale.set(p.s * sq, p.s / sq, p.s * 1.3); dummy.updateMatrix();
    m.setMatrixAt(n, dummy.matrix); m.setColorAt(n, tmpCol.set(p.col)); n++;
  }
  { let lo = 2, hi = -1; for (const p of paste) { if (p.t > hi) hi = p.t; if (p.t < lo) lo = p.t; } const S = anim.sludge; S.visible = hi > 0.01 && !FRY;   // the sludge fills the pipe from the back of the slug to the front
    if (S.visible) { const a = Math.floor(clamp(lo, 0, 1) * 120), b = Math.ceil(clamp(hi, 0, 1) * 120); S.geometry.setDrawRange(a * 72, Math.max(1, b - a) * 72); anim.sludgeTex.offset.x -= dt * 3.2; anim.sludgeTex.offset.y += dt * 0.4;
      if (hi > 0.97 && Math.random() < dt * 30) drop(-2.5 + rand(-0.15, 0.15), 2.7, 17.4 + rand(-0.15, 0.15), rand(-0.6, 0.6), rand(0, 1.5), rand(-0.6, 0.6), 0x8a0a10, 0.8, rand(0.04, 0.07), 15, 0); } }
  m.count = n; st.opacity = clamp(st.opacity + (n ? dt * 0.55 : -dt * 0.035), 0, 0.5); anim.pipeStain.visible = st.opacity > 0.01;   // the glass stays smeared red for a while
  if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}
function addCorpse(c) { if (corpses.length >= CORPSE_MAX) { const o = corpses.shift(); shredValue(o); freeCorpse(o); } scene.add(c.g); corpses.push(c); }   // too many bodies: the cleaning bots take the oldest
function makeCorpse(g, mat, x, y, z, vx, vy, vz, sc, col, val, gold, ry) {
  g.rotation.order = 'YXZ';
  return { g, mat, x, y, z, vx, vy, vz, sc, col, val, gold, rest: false, spurt: gold ? 0 : rand(4, 6.5), sdir: rand(6.28), noGrab: 0.25, thrown: false, rx: rand(-0.4, 0.4), ry, rz: rand(-0.4, 0.4), wx: rand(4, 9) * (Math.random() < 0.5 ? -1 : 1), wz: rand(-4, 4), jig: 0 };
}
function spawnCorpse(x, y, z, vx, vy, vz, sc, color, val, gold, silver) { // a fresh body; golden ones come out of bosses, silver ones out of mini bosses
  const g = new T.Group(), mat = gold ? glossy(0xffc21a, { emissive: new T.Color(0x4a3200) }) : silver ? new T.MeshStandardMaterial({ color: 0xe3eaf2, roughness: 0.16, metalness: 1, envMapIntensity: 2.2 }) : sausageMat(color);
  const b = new T.Mesh(GEO.body, mat); b.castShadow = true; g.add(b, new T.Mesh(FACE.dead, faceMat));
  const c = makeCorpse(g, mat, x, y, z, vx, vy, vz, sc, gold ? 0xffc21a : silver ? 0xc8d0da : color, val, gold, rand(6.28)); if (silver) { c.silver = true; c.spurt = 0; } addCorpse(c);
}
const D90 = Math.PI / 2, POSE = {}; let deathN = Math.floor(Math.random() * 17);
const landE = e => e < 0.82 ? Math.pow(e / 0.82, 2) : 1 - Math.sin((e - 0.82) / 0.18 * Math.PI) * 0.07, arcE = e => Math.sin(Math.PI * clamp(e, 0, 1)), part = (e, a, b) => clamp((e - a) / (b - a), 0, 1);
const DEATHS = [ // [seconds, pose(e 0..1, o)]: rx pitches toward the player, rz tips sideways, ry spins, hop lifts, sq squashes, fwd/side slide
  [0.7, (e, o) => { o.rx = landE(e) * D90; }],                                                                                         // face-plant
  [0.75, (e, o) => { o.rx = -landE(e) * D90; }],                                                                                       // flat on its back
  [0.7, (e, o) => { o.rz = landE(e) * D90; }],                                                                                         // timber, left
  [0.7, (e, o) => { o.rz = -landE(e) * D90; }],                                                                                        // timber, right
  [1.2, (e, o) => { o.ry = (1 - Math.pow(1 - Math.min(1, e / 0.65), 2)) * 12.566; o.rz = landE(part(e, 0.5, 1)) * D90 * o.s; }],       // spins like a top, then drops
  [1.2, (e, o) => { const a = Math.min(1, e / 0.5); o.fwd = -0.9 * smooth(a); o.rx = -0.25 * Math.sin(a * 9.4) * (1 - a) - 0.12 * a + landE(part(e, 0.5, 1)) * (D90 + 0.12); }],   // staggers back, then pitches forward
  [0.8, (e, o) => { o.hop = arcE(e) * 0.9; o.rx = -smooth(e * 1.15) * D90; o.fwd = -1.6 * e; }],                                       // knocked clean off its feet
  [0.95, (e, o) => { o.hop = arcE(e) * 1.5; o.rx = -smooth(e) * (D90 + 6.283); o.fwd = -1.3 * e; }],                                   // backflip
  [0.95, (e, o) => { o.hop = arcE(e) * 1.4; o.rx = smooth(e) * (D90 + 6.283); o.fwd = 1.0 * e; }],                                     // front flip
  [1.3, (e, o) => { o.sq = 1 - 0.5 * Math.sin(Math.min(1, e / 0.6) * D90) + 0.5 * part(e, 0.6, 1); o.rz = landE(part(e, 0.6, 1)) * D90 * o.s; }],   // deflates, then slumps over
  [1.3, (e, o) => { const a = Math.min(1, e / 0.7); o.rz = Math.sin(a * 15) * a * 0.6 * (1 - part(e, 0.7, 0.8)) + landE(part(e, 0.7, 1)) * D90 * o.s; }],   // wobbles like a bowling pin
  [1.0, (e, o) => { o.ry = e * e * 15; o.rx = landE(e) * D90; }],                                                                      // corkscrews into the floor
  [1.1, (e, o) => { const a = part(e, 0, 0.35); o.hop = arcE(a) * 0.6; o.sq = 1 + 0.28 * arcE(a); o.rx = -landE(part(e, 0.35, 1)) * D90; }],   // jumps in shock, falls back stiff
  [1.4, (e, o) => { const r = part(e, 0.5, 1); o.sq = 1 - 0.3 * arcE(part(e, 0, 0.25)); o.rz = landE(part(e, 0.2, 0.5)) * D90 * o.s; o.rx = smooth(r) * 6.283; o.side = -o.s * 1.8 * smooth(r); }],   // buckles, tips, and rolls away
  [0.85, (e, o) => { o.ry = smooth(part(e, 0, 0.3)) * 0.8 * o.s; o.rx = landE(e) * D90; }],                                            // twists and falls diagonally
  [1.3, (e, o) => { o.rx = e < 0.6 ? e / 0.6 * 0.35 : 0.35 + Math.pow((e - 0.6) / 0.4, 2) * (D90 - 0.35); }],                          // slow lean... then slam
  [1.2, (e, o) => { const q = 1 - Math.pow(1 - e, 2); o.rz = landE(part(e, 0, 0.3)) * D90 * o.s; o.fwd = -2.2 * q; o.ry = q * 9.42; }], // swept off its feet, spinning across the floor
];
function animCorpse(c, dt) { // returns true once it has hit the floor
  const A = c.anim, o = POSE; A.t += dt; const e = Math.min(1, A.t / A.dur);
  o.rx = o.rz = o.ry = o.hop = o.fwd = o.side = 0; o.sq = 1; o.s = A.s; A.fn(e, o);
  const ct = Math.abs(Math.cos(o.rx) * Math.cos(o.rz)), yaw = A.ry0 + o.ry, s0 = Math.sin(A.ry0), c0 = Math.cos(A.ry0), sy = Math.sin(yaw), cy = Math.cos(yaw);
  const tz = 0.45 * c.sc * Math.sin(clamp(o.rx, -D90, D90)) * Math.abs(Math.cos(o.rz)), tx = -0.45 * c.sc * Math.sin(clamp(o.rz, -D90, D90));   // the body pivots about its base
  c.x = clamp(A.x0 + (s0 * o.fwd + c0 * o.side) * c.sc + sy * tz + cy * tx, -HX + 0.5, HX - 0.5); c.z = clamp(A.z0 + (c0 * o.fwd - s0 * o.side) * c.sc + cy * tz - sy * tx, -HZ + 0.5, HZ - 0.5);
  c.y = A.gy + c.sc * (0.75 * ct * o.sq + 0.32 * Math.sqrt(1 - ct * ct)) + o.hop + A.off * Math.max(0, 1 - e * 4);
  c.rx = o.rx; c.rz = o.rz; c.ry = yaw;
  c.g.position.set(c.x, c.y, c.z); c.g.rotation.set(c.rx, c.ry, c.rz); c.g.scale.set(c.sc * (2 - o.sq > 1 ? Math.sqrt(1 / o.sq) : 1), c.sc * o.sq, c.sc * (2 - o.sq > 1 ? Math.sqrt(1 / o.sq) : 1));
  if (Math.random() < dt * 9) drop(c.x + rand(-0.2, 0.2), c.y + rand(-0.2, 0.3), c.z + rand(-0.2, 0.2), rand(-1.5, 1.5), rand(0.5, 3), rand(-1.5, 1.5), BLOOD(), 1.1, rand(0.03, 0.05), 15, 0.6);
  return e >= 1;
}
let slicing = false; // true while a katana swing is landing
const BONE = 0xe8e2d0;
const INNARDS = (() => { // what is inside a hot dog: a proper rib cage and spine, and some very hot-dog organs
  const top = [], bot = [], V = (x, y, z) => new T.Vector3(x, y, z), GRISTLE = 0xcfd6c8;
  const along = (pts, n, fn) => { const c = new T.CatmullRomCurve3(pts), q = new T.Quaternion(), up = V(0, 1, 0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; q.setFromUnitVectors(up, c.getTangent(t)); fn(c.getPoint(t), q, 1 / n * c.getLength()); } };
  const rib = (arr, y, R, droop, full) => { for (const s of [-1, 1]) { // each rib leaves the spine, swings round the side and drops toward the breastbone
    const pts = [V(s * 0.02, y, -0.14), V(s * R * 0.7, y + 0.012, -0.125), V(s * R, y - droop * 0.4, -0.01), V(s * R * 0.8, y - droop * 0.85, 0.105)]; if (!full) pts.pop();
    arr.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, 0.0125, 5), new T.Matrix4(), BONE]);
    if (full) arr.push([new T.TubeGeometry(new T.CatmullRomCurve3([pts[3], V(s * R * 0.45, y - droop * 0.8, 0.15), V(s * 0.018, y - droop * 0.55, 0.166)]), 6, 0.011, 5), new T.Matrix4(), GRISTLE]);   // cartilage joining it to the breastbone
  } };
  const spine = (arr, y0, n, dy) => { for (let i = 0; i < n; i++) { const y = y0 + i * dy; arr.push([GEO.cylLo, M4(0, y, -0.14, 0.033, 0.038, 0.03), BONE], [GEO.cylLo, M4(0, y + dy / 2, -0.14, 0.024, 0.012, 0.022), 0x9fb0c0], [GEO.cone, M4(0, y - 0.008, -0.178, 0.014, 0.045, 0.014, -2.0, 0, 0), BONE]); for (const s of [-1, 1]) arr.push([GEO.cone, M4(s * 0.045, y, -0.145, 0.011, 0.035, 0.011, 0, 0, -s * 1.5), BONE]); } };
  // the top half: seven pairs of ribs on a breastbone
  spine(top, 0.03, 9, 0.05);
  [[0.42, 0.105, 0.03], [0.365, 0.14, 0.04], [0.31, 0.165, 0.05], [0.255, 0.18, 0.055], [0.2, 0.186, 0.06], [0.145, 0.186, 0.06], [0.09, 0.18, 0.055]].forEach(r => rib(top, r[0], r[1], r[2], true));
  top.push([GEO.box, M4(0, 0.33, 0.17, 0.05, 0.1, 0.014), BONE], [GEO.box, M4(0, 0.2, 0.17, 0.036, 0.18, 0.012), BONE], [GEO.cone, M4(0, 0.085, 0.17, 0.016, 0.06, 0.007, Math.PI, 0, 0), GRISTLE]);
  for (const s of [-1, 1]) top.push([GEO.cylLo, M4(s * 0.07, 0.4, 0.15, 0.011, 0.13, 0.011, 0, 0, s * 1.35), BONE]);   // collar bones
  // heart: a proper cartoon love-heart, ketchup red
  top.push([EYE, M4(0.0, 0.245, 0.055, 0.04, 0.04, 0.035), 0xd01616], [EYE, M4(0.06, 0.245, 0.055, 0.04, 0.04, 0.035), 0xd01616], [GEO.cone, M4(0.03, 0.19, 0.055, 0.062, 0.085, 0.036, Math.PI, 0, 0), 0xd01616], [GEO.cylLo, M4(0.03, 0.3, 0.05, 0.012, 0.07, 0.012), 0x8a2a3a]);
  for (const s of [-1, 1]) { // lungs: a pair of pickles, warts and all
    top.push([EYE, M4(s * 0.105, 0.26, -0.01, 0.05, 0.115, 0.055, 0, 0, s * 0.12), 0x5f8a2a]); for (let k = 0; k < 7; k++) top.push([GEO.ball, M4(s * (0.105 + Math.cos(k * 2.3) * 0.04), 0.19 + k * 0.024, -0.01 + Math.sin(k * 2.3) * 0.045, 0.011), 0x86a83a]);
  }
  top.push([EYE, M4(0, 0.455, -0.02, 0.07, 0.035, 0.045), 0xd9a25a], [EYE, M4(0, 0.468, -0.02, 0.058, 0.026, 0.02), 0xc45a4a], [GEO.cylLo, M4(0, 0.468, -0.02, 0.004, 0.03, 0.03, 0, 0, Math.PI / 2), 0xf0d040]);   // brain: a tiny hot dog in a bun, mustard and all
  along([V(0.05, 0.1, 0.05), V(0.12, -0.02, 0.1), V(0.04, -0.17, 0.13), V(-0.08, -0.12, 0.09), V(-0.06, 0.05, 0.04)], 9, (p, q, len) => { top.push([EYE, new T.Matrix4().compose(p, q, V(0.027, len * 0.46, 0.027)), 0xe39a8f]); });   // a string of little sausage links hanging out of the cut
  // the bottom half: floating ribs, hips and the belly
  spine(bot, -0.03, 9, -0.05);
  rib(bot, -0.04, 0.178, 0.055, true); rib(bot, -0.095, 0.17, 0.05, false); rib(bot, -0.15, 0.15, 0.04, false);
  for (const s of [-1, 1]) bot.push([EYE, M4(s * 0.1, -0.37, -0.07, 0.085, 0.07, 0.022, 0.3, s * 0.7, s * 0.25), BONE], [GEO.ball, M4(s * 0.085, -0.42, -0.03, 0.03), BONE]);   // hip bones
  bot.push([TORUS, M4(0, -0.43, -0.03, 0.085, 0.085, 0.12, Math.PI / 2, 0, 0), BONE]);
  bot.push([EYE, M4(-0.07, -0.1, 0.05, 0.085, 0.065, 0.07, 0, 0, 0.5), 0xe8b820], [GEO.cylLo, M4(-0.12, -0.045, 0.05, 0.02, 0.05, 0.02, 0, 0, 0.5), 0xd8261c], [GEO.cone, M4(-0.136, -0.012, 0.05, 0.018, 0.035, 0.018, 0, 0, 0.5), 0xd8261c]);   // stomach: a squeezy mustard bottle, red cap on top
  for (const s of [-1, 1]) bot.push([EYE, M4(s * 0.11, -0.2, -0.07, 0.035, 0.05, 0.03, 0, 0, s * 0.4), 0xb5522a], [GEO.ball, M4(s * 0.095, -0.2, -0.065, 0.016), 0xd98a4a]);   // kidneys: two baked beans
  for (const [x, y, z, r] of [[0.08, -0.07, 0.04, 0.05], [0.09, -0.1, 0.06, 0.038], [0.07, -0.13, 0.03, 0.028]]) bot.push([TORUS, M4(x, y, z, r, r, r * 1.6, 1.2, 0.4, 0), 0xf0e6c0]);   // liver: a stack of onion rings
  for (let k = 0; k < 12; k++) bot.push([GEO.box, M4(0.03 + Math.cos(k * 2.4) * 0.05, -0.03 - (k % 3) * 0.012, 0.07 + Math.sin(k * 2.4) * 0.05, 0.016, 0.016, 0.016, k, k * 2, 0), k % 4 ? 0x4f9a2a : 0x8fc23a]);   // a dollop of relish
  along([V(-0.1, -0.2, 0.02), V(0.06, -0.22, 0.1), V(0.12, -0.27, 0.0), V(0.0, -0.28, -0.07), V(-0.11, -0.31, 0.02), V(0.0, -0.33, 0.1), V(0.1, -0.36, 0.02), V(0.0, -0.38, -0.04), V(0.02, -0.02, 0.12), V(0.13, 0.05, 0.15)], 26, (p, q, len) => { bot.push([EYE, new T.Matrix4().compose(p, q, V(0.03, len * 0.46, 0.03)), 0xe39a8f]); });   // intestines: one long string of sausage links, the end flopping out of the cut
  return { top: merge(top), bot: merge(bot) };
})();
const organMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0 }), HALF_LINER = new T.CylinderGeometry(0.215, 0.215, 0.5, 20), linerMat = new T.MeshStandardMaterial({ color: 0x5a0c10, roughness: 0.3, side: T.BackSide });
const HALF_RIM = new T.RingGeometry(0.2, 0.299, 28).rotateX(-Math.PI / 2), rimMat = new T.MeshStandardMaterial({ color: 0xd98a80, roughness: 0.28, side: T.DoubleSide });
function halfGeo(src, top) { // one half of a body (dents and all), cut straight across the middle
  const g = new T.BufferGeometry(), idx = src.index.array, pos = src.attributes.position, out = [];
  for (let i = 0; i < idx.length; i += 3) { const y = pos.getY(idx[i]) + pos.getY(idx[i + 1]) + pos.getY(idx[i + 2]); if (top ? y > 0 : y <= 0) out.push(idx[i], idx[i + 1], idx[i + 2]); }
  for (const k of ['position', 'normal', 'uv', 'color']) g.setAttribute(k, src.attributes[k].clone()); g.setIndex(out); return g;
}
function organs(x, y, z, n, sc = 1) { // bits of what was inside
  const cols = [0xd01616, 0x5f8a2a, 0xe8b820, 0xe39a8f, BONE, 0xb5522a];   // heart, pickle, mustard, sausage link, bone, bean
  for (let k = 0; k < n; k++) { if (chunks.length >= CHUNK_MAX) chunks.shift(); const bone = k % 6 === 4; chunks.push({ x, y, z, vx: rand(-4, 4), vy: rand(2, 6), vz: rand(-4, 4), s: (bone ? rand(0.03, 0.05) : rand(0.06, 0.11)) * Math.min(1.4, sc), rx: rand(6), rz: rand(6), w: rand(-12, 12), life: rand(12, 18), col: new T.Color(cols[k % 6]), rest: false }); }
}
function splitBody(o) { // two halves fly apart, rib cage and organs showing in the cut
  const src = o.geo, sr = Math.sin(o.rx), ax = Math.sin(o.ry) * sr, ay = Math.cos(o.rx), az = Math.cos(o.ry) * sr;   // which way its long axis points
  o.mat.emissive.setRGB(0, 0, 0);
  for (const top of [true, false]) {
    const g = new T.Group(), mat = top ? o.mat : o.mat.clone(), m = new T.Mesh(halfGeo(src, top), mat), s = top ? 1 : -1; m.userData.own = true; m.castShadow = true; g.add(m);
    const ln = new T.Mesh(HALF_LINER, linerMat); ln.position.y = s * 0.25; g.add(ln, new T.Mesh(HALF_RIM, rimMat), new T.Mesh(top ? INNARDS.top : INNARDS.bot, organMat)); if (top) g.add(new T.Mesh(FACE.dead, faceMat));
    const c = makeCorpse(g, mat, o.x, o.y, o.z, ax * s * 3 + o.px * s * rand(2, 4.5) + rand(-0.6, 0.6), ay * s * 2.5 + (top ? 4.6 : 1.4), az * s * 3 + o.pz * s * rand(2, 4.5) + rand(-0.6, 0.6), o.sc, o.col, Math.max(1, Math.ceil(o.val / 2)), false, o.ry);
    c.rx = o.rx; c.rz = o.rz || 0; c.half = true; c.cook = o.cook; c.raw = o.raw; c.wx = (top ? 7 : 2.5) * (Math.random() < 0.5 ? -1 : 1); c.wz = rand(-3, 3); c.g.position.set(o.x, o.y, o.z); c.g.rotation.set(c.rx, c.ry, c.rz); c.g.scale.setScalar(o.sc); addCorpse(c);
  }
  if (o.own) src.dispose();
  for (let k = 0; k < 46; k++) { const a = rand(6.28), sp = rand(2, 9); drop(o.x, o.y + rand(-0.1, 0.1), o.z, Math.cos(a) * sp, rand(0, 4.5), Math.sin(a) * sp, BLOOD(), 1.5, rand(0.04, 0.09), 15, 1); }   // a sheet of blood out of the cut
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + rand(0.5); splat(o.x + Math.cos(a) * rand(0.6, 1.6), o.y, o.z + Math.sin(a) * rand(0.6, 1.6), rand(0.8, 1.5) * o.sc, BLOOD(), false, Math.PI / 2 - a, rand(1.8, 3.2)); }
  splat(o.x, o.y, o.z, 2.6 * o.sc, 0x4a0306, false, undefined, undefined, 4); organs(o.x, o.y, o.z, 7, o.sc); gore(4); SFX.cut(); SFX.splat(); G.hitstop = 0.065; P.rk = Math.min(0.06, P.rk + 0.02); P.bladeBlood = Math.min(0.85, (P.bladeBlood || 0) + 0.3);
}
function slashHit(d, dmg) { // a katana cut: a long gash across the body, blood flung along the swing
  const dx = d.x - P.x, dz = d.z - P.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, px = -uz * P.side, pz = ux * P.side, by = d.y + d.off;
  const hx = d.x - ux * d.r, hz = d.z - uz * d.r, hy = clamp(P.y + 1.45, by + 0.35 * d.sc, by + 1.25 * d.sc), big = d.boss || d.def.elite;
  if (!big) dmg = d.maxHp / cutsNeeded() + 0.01;   // an ordinary hot dog takes a set number of cuts
  if (d.body && d.hp > dmg) for (const q of [-0.5, 0.5]) gouge(d.body, d.mat.color, hx + px * q * d.r, hy, hz + pz * q * d.r, 0.3, big ? Math.max(0.42, 1.5 / d.sc) : 1);
  for (let k = 0; k < 14; k++) drop(hx, hy, hz, px * rand(3, 9) + rand(-1, 1), rand(0, 3.2), pz * rand(3, 9) + rand(-1, 1), BLOOD(), 1.4, rand(0.04, 0.07), 15, 1);
  P.bladeBlood = Math.min(0.85, (P.bladeBlood || 0) + 0.22); slicePx = px; slicePz = pz; damageDog(d, dmg, hx, hy, hz);
}
let slicePx = 1, slicePz = 0;
function forkHit(d, dmg) { // the tines go in: three neat holes, the hot dog is skewered for a moment, and blood comes out when the fork does
  const dx = d.x - P.x, dz = d.z - P.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, px = -uz, pz = ux, by = d.y + d.off;
  const hx = d.x - ux * d.r, hz = d.z - uz * d.r, hy = clamp(P.y + 1.35, by + 0.35 * d.sc, by + 1.25 * d.sc), big = d.boss || d.def.elite, sp = 0.09 * Math.min(d.sc, 1.6);
  if (d.body && d.hp > dmg) for (const q of [-1, 0, 1]) gouge(d.body, d.mat.color, hx + px * q * sp, hy, hz + pz * q * sp, 0.13, big ? Math.max(0.4, 1.5 / d.sc) : 1);
  for (const q of [-1, 0, 1]) for (let k = 0; k < 4; k++) drop(hx + px * q * sp, hy, hz + pz * q * sp, -ux * rand(1.5, 5) + rand(-0.6, 0.6), rand(0.3, 2.6), -uz * rand(1.5, 5) + rand(-0.6, 0.6), BLOOD(), 1.3, rand(0.03, 0.06), 15, 1);   // three little jets back along the fork
  P.stuck = 0.16; SFX.cut(); SFX.splat(); damageDog(d, dmg, hx, hy, hz);
  if (d.hp > 0 && !d.boss) { d.stun = 0.4; d.kx -= ux * 4.4 / d.sc; d.kz -= uz * 4.4 / d.sc; }   // held on the tines, then yanked a step toward you as it comes free
}
function sliceCorpse(c) { // a body on the floor can be cut in two as well
  const i = corpses.indexOf(c); if (i >= 0) corpses.splice(i, 1); scene.remove(c.g); const b = c.g.children[0];
  splitBody({ x: c.x, y: c.y, z: c.z, rx: c.rx, ry: c.ry, rz: c.rz, sc: c.sc, geo: b.geometry, own: b.userData.own, mat: c.mat, col: c.col, val: c.val, cook: c.cook, raw: c.raw, px: Math.cos(P.yaw) * P.side, pz: -Math.sin(P.yaw) * P.side });
}
function eliteDrop(d, cy) { if (!d.def.elite) return; SFX.pop(); for (let k = 0; k < 6; k++) spawnCorpse(d.x + rand(-0.6, 0.6), cy + rand(1), d.z + rand(-0.6, 0.6), rand(-5, 5), rand(5, 10), rand(-5, 5), 0.8, 0, Math.round(15 * (1 + 0.25 * (G.wave - 1)) * moneyMult()), false, true); }   // six silver franks
function removeDog(d) { const i = dogs.indexOf(d); if (i >= 0) dogs.splice(i, 1); scene.remove(d.g); if (d.bar) { scene.remove(d.bar); if (G.state === 'play' && d.hp <= 0) showMsg(d.name + ' IS DOWN', 1.8); } }
function killDog(d) {
  removeDog(d); G.kills++; SFX.scream(); if (FRY) fryKill(d);
  const dx = d.x - P.x, dz = d.z - P.z, l = Math.hypot(dx, dz) || 1, cy = d.y + d.off + (0.75 + (d.def.lift || 0)) * d.sc;
  bleed(d, 40, true); chunk(d.x, cy, d.z, d.def.color, 7, 5, Math.min(1.5, d.sc)); if (l < 5) gore(l < 2.8 ? 5 : 2);
  for (let k = 0; k < 4; k++) { const a = rand(6.28); splat(d.x + Math.cos(a) * rand(0.4, 1.4), d.y, d.z + Math.sin(a) * rand(0.4, 1.4), rand(0.6, 1.3) * d.sc, BLOOD(), false, Math.PI / 2 - a, rand(1.6, 3)); }   // a burst in every direction
  organs(d.x, cy, d.z, slicing ? 0 : 3, d.sc);
  if (slicing) { splitBody({ x: d.x, y: cy, z: d.z, rx: 0, ry: d.g.rotation.y, sc: Math.min(d.sc, 1.5), geo: d.body.geometry, own: d.body.userData.own, mat: d.mat, col: d.def.color, val: Math.max(1, Math.round(d.val * moneyMult())), cook: d.cook, raw: d.raw, px: slicePx, pz: slicePz }); eliteDrop(d, cy); return; }   // the katana cuts them clean in half
  const g = new T.Group(), body = d.body; d.g.remove(body); body.position.set(0, 0, 0); g.add(body, new T.Mesh(FACE.dead, faceMat)); d.mat.emissive.setRGB(0, 0, 0);
  const co = makeCorpse(g, d.mat, d.x, cy, d.z, dx / l * rand(3, 6) + rand(-1, 1), rand(4, 7), dz / l * rand(3, 6) + rand(-1, 1), Math.min(d.sc, 1.5), d.def.color, Math.max(1, Math.round(d.val * moneyMult())), !!d.golden, d.g.rotation.y);
  co.cook = d.cook; co.raw = d.raw; bloodStain(body, d.mat.color, 2 + Math.floor(rand(3)));
  if (d.state === 'walk') { // collapse in one of many ways (they cycle so no two in a row match)
    const k = DEATHS[(deathN += 7) % DEATHS.length]; co.anim = { fn: k[1], dur: k[0] * rand(0.9, 1.15), t: 0, s: Math.random() < 0.5 ? 1 : -1, ry0: d.g.rotation.y, x0: d.x, z0: d.z, gy: d.y, off: d.off };
    co.vx = co.vy = co.vz = 0; co.rx = co.rz = 0; co.ry = co.anim.ry0;
  }
  addCorpse(co);
  eliteDrop(d, cy);
}
/* ---------- boss death: slump, fall on its face, bleed out, sink, and a fountain of golden franks ---------- */
const pools = [];
function addPool(x, z, col) {
  const m = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0, envMapIntensity: 0.2, transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); m.scale.setScalar(0.01); m.receiveShadow = true; scene.add(m); pools.push(m);
  if (pools.length > 4) scene.remove(pools.shift()); return m;
}
function updatePools(dt) {
  for (let i = pools.length - 1; i >= 0; i--) { const m = pools[i], a = m.userData.age = (m.userData.age || 0) + dt; if (a > 14) { m.material.opacity = 0.94 * Math.max(0, 1 - (a - 14) / 6); if (a > 20) { scene.remove(m); m.material.dispose(); pools.splice(i, 1); } } }
}
function startBossDeath(d) { setBossLabel(d.name); d.state = 'dying'; d.dieT = 0; d.hp = 0; d.mat.emissive.setRGB(0, 0, 0); G.kills++; SFX.roar(); }
function bossDying(d, dt) {
  if (d.def.fb) { const gy = groundAt(d.x, d.z, d.y + 0.5); d.y = Math.max(gy, d.y - dt * 16); d.off = 0; d.g.visible = true; }
  d.dieT += dt; const t = d.dieT, g = d.g, sc = d.sc, ry = g.rotation.y, cx = d.x + Math.sin(ry) * d.h * 0.45, cz = d.z + Math.cos(ry) * d.h * 0.45;
  let fall = 0;
  if (t < 1.1) { // its legs give out and it drops onto its base
    const e = smooth(t / 0.9), w = 1 - e; g.scale.set(sc * (1 + 0.2 * e), sc * (1 - 0.3 * e), sc * (1 + 0.2 * e)); g.rotation.x = -0.2 * e + Math.sin(t * 40) * 0.04 * w; g.rotation.z = Math.sin(t * 23) * 0.06 * w;
    if (Math.random() < 0.5) drop(d.x + rand(-d.r, d.r), d.y + d.h * rand(0.3, 0.8), d.z + rand(-d.r, d.r), rand(-3, 3), rand(1, 5), rand(-3, 3), 0xb00a12, 1.2, 0.07, 15, 0.5);
  } else { // then topples face first
    const e = clamp((t - 1.1) / 0.8, 0, 1); fall = e * e; g.rotation.x = -0.2 + (Math.PI / 2 + 0.2) * fall; g.rotation.z = 0;
    const s = lerp(0.3, 0, fall); g.scale.set(sc * (1 + 0.2 * (s / 0.3)), sc * (1 - s), sc * (1 + 0.2 * (s / 0.3)));
  }
  if (t >= 1.9 && !d.thud) { // the thud, and the pool starts to spread
    d.thud = true; SFX.boom(); SFX.thump();
    for (let k = 0; k < 8; k++) { const a = rand(6.28), r = k ? rand(0.3, 1.3) * sc : 0; splat(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r, sc * rand(1.5, 2.4) * (k ? 0.75 : 1.6), k % 2 ? 0x3a0205 : 0x4a0306, false, undefined, undefined, rand(7, 14)); }   // thick blood creeping slowly outward, lobe by lobe
    for (let k = 0; k < 40; k++) drop(cx + rand(-1, 1) * sc, 0.4, cz + rand(-1, 1) * sc, rand(-7, 7), rand(2, 9), rand(-7, 7), BLOOD(), 1.4, rand(0.06, 0.12), 15, 1);
    for (let k = 0; k < 7; k++) { const a = rand(6.28), r = rand(1, 2.6) * sc; splat(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r, rand(1.6, 3.4), BLOOD(), false, Math.PI / 2 - a, rand(1.5, 2.6)); }
    chunk(cx, 1, cz, d.def.color, 26, 9, 1.5);
  }
  if (d.thud && Math.random() < dt * 22) drop(cx + rand(-1, 1) * sc * 0.8, 0.3 + rand(0.6), cz + rand(-1, 1) * sc * 0.8, rand(-2, 2), rand(0.5, 3.5), rand(-2, 2), BLOOD(), 1.4, rand(0.05, 0.09), 15, 1);   // still welling out of it
  const sink = smooth((t - 3.3) / 2.5);                                                    // it slowly sinks into the puddle
  g.position.set(d.x, d.y + 0.3 * sc * fall - sink * sc * 0.75, d.z);
  if (sink > 0 && sink < 1 && Math.random() < 0.3) drop(cx + rand(-1, 1) * sc, 0.1, cz + rand(-1, 1) * sc, rand(-0.5, 0.5), rand(1, 3), rand(-0.5, 0.5), 0xb00a12, 0.8, 0.05, 15, 0);
  if (t >= 5.9) { // and then the golden hot dogs come shooting up out of it
    if (G.level === 'main' && G.paidBoss !== G.wave && (d.spout = (d.spout || 0) + dt) > 0.07 && (d.spouted || 0) < (d.def.mini ? 8 : 16)) {
      d.spout = 0; d.spouted = (d.spouted || 0) + 1; SFX.pop();
      spawnCorpse(cx + rand(-0.5, 0.5), 0.6, cz + rand(-0.5, 0.5), rand(-4.5, 4.5), rand(12, 19), rand(-4.5, 4.5), 0.8, 0, Math.round(d.val * (d.def.mini ? 4 : 8) * moneyMult()), !d.def.mini, !!d.def.mini);
      for (let k = 0; k < 3; k++) drop(cx, 0.3, cz, rand(-3, 3), rand(6, 13), rand(-3, 3), BLOOD(), 1.2, 0.06, 15, 1);
    }
    if (t >= 7.2 || G.level !== 'main') { G.paidBoss = G.wave; if (d.boss === 'final') G.keyPos = { x: cx, z: cz }; removeDog(d); d.mat.dispose(); if (d.body.userData.own) d.body.geometry.dispose(); }
  }
}
function clearCorpses() {
  for (const c of corpses) freeCorpse(c); corpses.length = 0;
  for (const it of P.carry) if (it.c) freeCorpse(it.c); P.carry.length = 0;
  for (const m of pools) scene.remove(m); pools.length = 0; globs.length = 0;
}
function updateCorpses(dt) {
  const grabbing = isSucking(), vr = VAC_R[U.vac], cap = VAC_CAP[U.vac];
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i];
    if (c.shred !== undefined && FRY) { // dropped in the fryer: it bobs and sizzles in the oil, turns golden, then gets sucked down into the pipe
      const was = c.shred; c.shred -= dt; const e = 1 - clamp(c.shred / SHRED_T_(), 0, 1), in1 = smooth(Math.min(1, e / 0.14)), out = smooth((e - 0.84) / 0.16), bx = PIT.x + c.sox, bz = PIT.z + (c.soz || 0); SHRED.hot = 0.75;
      if (!c.fz) { c.fz = 1; SFX.splat(); noise(0.5, 0.12, 5200); for (let q = 0; q < 18; q++) { const a = rand(6.28), sp = rand(1, 3.5); drop(bx, -0.25, bz, Math.cos(a) * sp, rand(2.5, 6), Math.sin(a) * sp, 0xf0b93a, 0.9, rand(0.04, 0.08), 15, 0); } }   // splash
      c.g.position.set(lerp(c.sx0, bx, in1), lerp(c.sy0, -0.36, in1) + Math.sin(e * 26) * 0.035 * in1 - out * 1.0, lerp(c.sz0, bz, in1));
      c.g.rotation.set(e * 5, lerp(c.ry || 0, 0.6, in1), lerp(c.rz || 0, Math.PI / 2, in1)); c.g.scale.setScalar(c.sc * (1 - out * 0.55));
      if (!c.gold && !c.silver) c.mat.color.lerp(tmpCol.set(e < 0.8 ? 0xd9962e : 0xb5701c), dt * 1.3); c.mat.roughness = Math.max(0.3, c.mat.roughness - dt * 0.25);                              // crisping up
      for (let q = 0; q < 2; q++) drop(bx + rand(-0.6, 0.6) * c.sc, -0.3, bz + rand(-0.4, 0.4), rand(-0.5, 0.5), rand(0.8, 2.6), rand(-0.5, 0.5), q ? 0xf7d267 : 0xffe9a8, 0.45, rand(0.025, 0.055), 12, 0);   // bubbles spitting
      if (Math.random() < dt * 16) drop(bx + rand(-0.8, 0.8), 0, bz + rand(-0.6, 0.6), rand(-0.2, 0.2), rand(0.7, 1.7), rand(-0.2, 0.2), 0xe6e2da, 1.3, rand(0.07, 0.14), -0.7, 0);                         // steam
      if (Math.floor(was * 5) !== Math.floor(c.shred * 5)) noise(0.3, 0.07, rand(4200, 6200));
      if (c.shred <= 0) { shredValue(c); emitPaste(c.col, c.gold, c.silver); SHRED.kick = Math.max(SHRED.kick, 0.3); tone('sine', 220, 90, 0.25, 0.08); freeCorpse(c); corpses.splice(i, 1); }
      continue;
    }
    if (c.shred !== undefined) { // it drops onto the rollers, the teeth catch it, and it is slowly crushed flat and dragged down through the gap
      const was = c.shred; c.shred -= dt; const e = 1 - clamp(c.shred / SHRED_T_(), 0, 1), in1 = smooth(Math.min(1, e / 0.16)), col = c.gold ? 0xd9a400 : c.silver ? 0x9aa6b6 : BLOOD(); SHRED.hot = 0.75;
      const cr = clamp((e - 0.16) / 0.84, 0, 1), bite = Math.floor(cr * 9) / 9, sq = lerp(bite, cr, 0.35), bx = PIT.x + c.sox, jolt = Math.floor(was * 8) !== Math.floor(c.shred * 8) && cr > 0;   // it goes down a bite at a time
      c.g.position.set(lerp(c.sx0, bx, in1) + rand(-0.02, 0.02) * (cr > 0), lerp(c.sy0, 0.06 * c.sc, in1) - sq * (0.75 + 0.3 * c.sc) + (cr > 0 ? rand(-0.025, 0.025) : 0), lerp(c.sz0, PIT.z, in1));
      c.g.rotation.set(lerp(c.rx || 0, 0, in1) + Math.sin(e * 50) * 0.05 * (cr > 0), 0, lerp(c.rz || 0, Math.PI / 2, in1));
      c.g.scale.set(c.sc * (1 + sq * 1.5), c.sc * (1 + sq * 0.35), c.sc * Math.max(0.1, 1 - sq * 1.15));                                               // squeezed thin between the rollers, squashed out long below them
      if (cr > 0) {
        SHRED.blood = Math.min(1, SHRED.blood + dt * 0.3);
        for (let q = 0; q < 2; q++) drop(bx + rand(-0.8, 0.8) * c.sc, -0.05, PIT.z + rand(-0.12, 0.12), rand(-1.2, 1.2), rand(1.5, 4.5), (q ? 1 : -1) * rand(0.5, 3), col, 1.5, rand(0.04, 0.09), 15, 1);   // blood squeezing out along the gap
        if (Math.random() < dt * 14) drop(bx + rand(-0.7, 0.7), -0.3, PIT.z + rand(-0.4, 0.4), 0, rand(-1, 0.5), 0, 0x8a0a10, 1.2, rand(0.07, 0.12), 15, 1);
        if (jolt) { // each bite: a crunch, a burst of blood and a few bits thrown clear
          SFX.crunch();
          for (let q = 0; q < 16; q++) { const a = rand(6.28), sp = rand(1.5, 5.5); drop(bx + rand(-0.8, 0.8), 0, PIT.z, Math.cos(a) * sp, rand(4, 9.5), Math.sin(a) * sp, q % 5 ? col : 0x8a3418, 1.6, rand(0.05, 0.1), 15, 1); }
          chunk(bx + rand(-0.6, 0.6), 0.1, PIT.z + rand(-0.3, 0.3), c.col, 2, 3.5, 1.1); chunks[chunks.length - 1].vy = rand(4, 8);
          if (Math.random() < 0.5) organs(bx, 0.2, PIT.z, 1, c.sc);
          for (let q = 0; q < 3; q++) spark(bx + rand(-1, 1), -0.2, PIT.z + rand(-0.5, 0.5), rand(-3, 3), rand(3, 7), rand(-3, 3), 0xffb347, 0.4, 0.06, 14);
          if (Math.random() < 0.6) { const a = rand(6.28), rr = PIT.r + rand(0.5, 1.9); splat(PIT.x + Math.cos(a) * rr, 0, PIT.z + Math.sin(a) * rr, rand(0.5, 1.1), BLOOD(), false, Math.PI / 2 - a, rand(1.5, 2.6)); }   // spatter on the floor round the rim
        }
      }
      if (c.shred <= 0) { // gone: the paste heads off down the pipe
        shredValue(c); emitPaste(c.col, c.gold); SHRED.kick = Math.max(SHRED.kick, 0.5); SFX.splat();
        for (let q = 0; q < 22; q++) drop(PIT.x + rand(-1, 1), 0.05, PIT.z + rand(-0.4, 0.4), rand(-3.5, 3.5), rand(5, 11), rand(-3.5, 3.5), col, 1.6, rand(0.05, 0.1), 15, 1);
        for (let q = 0; q < 3; q++) { const a = rand(6.28), rr = PIT.r + rand(0.5, 2.2); splat(PIT.x + Math.cos(a) * rr, 0, PIT.z + Math.sin(a) * rr, rand(0.7, 1.4), BLOOD(), false, Math.PI / 2 - a, rand(1.5, 2.8)); }
        freeCorpse(c); corpses.splice(i, 1);
      }
      continue;
    }
    if (c.noGrab > 0) c.noGrab -= dt;
    if (c.jig > 0) c.jig -= dt;
    if (c.pull > 0) { c.pull -= dt; c.ry = Math.atan2(c.vx, c.vz); c.rx = Math.PI / 2 + Math.sin(G.time * 40) * 0.2; c.rz = 0; }   // dragged nose-first toward the nozzle
    if (grabbing && suckToward(c, vr, P.carry.length < cap)) { scene.remove(c.g); P.carry.push({ k: 0, val: c.val, gold: c.gold, col: c.col, c }); SFX.pickup(); P.gulp = 1; corpses.splice(i, 1); continue; }
    if (c.anim) { // still going down
      if (c.pull > 0) c.anim = null;
      else {
        if (animCorpse(c, dt)) {
          c.anim = null; if (shieldUp()) zonePush(c, 0.4); const g2 = groundAt(c.x, c.z, c.y + 0.3) + 0.32 * c.sc;
          if (c.y - g2 > 0.5) { c.rest = false; c.wx = c.wz = 0; }   // it went over an edge: let it drop
          else { c.y = g2; c.rest = true; c.jig = 0.45; SFX.splat(); splat(c.x, c.y, c.z, rand(2.6, 3.9) * c.sc, 0x4a0306, false, undefined, undefined, 5); splat(c.x + rand(-0.3, 0.3), c.y, c.z + rand(-0.3, 0.3), rand(0.7, 1.1) * c.sc, BLOOD()); for (let k = 0; k < 6; k++) drop(c.x, c.y, c.z, rand(-3, 3), rand(1, 3.5), rand(-3, 3), BLOOD(), 1, 0.04, 15, 0.6); }
        }
        continue;
      }
    }
    if (c.spurt > 0) { // the body keeps pumping it out in weakening spurts
      c.spurt -= dt;
      if ((c.sq = (c.sq || 0) - dt) <= 0) { c.sq = 0.3; const p = Math.min(1, c.spurt / 2), cs = Math.cos(c.sdir), sn = Math.sin(c.sdir); for (let k = 0; k < 9; k++) drop(c.x, c.y + 0.1, c.z, cs * rand(1.5, 5) * p + rand(-0.5, 0.5), rand(2, 5.5) * p + 0.5, sn * rand(1.5, 5) * p + rand(-0.5, 0.5), BLOOD(), 1.5, rand(0.03, 0.06), 15, 1); }
      if (Math.random() < dt * 14) drop(c.x + rand(-0.3, 0.3), c.y, c.z + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(0.2, 1.2), rand(-0.6, 0.6), BLOOD(), 1, rand(0.02, 0.04), 15, 1);
    }
    if (FRY && U.fbelt && c.rest && !c.anim && !(c.pull > 0)) fryMagnet(c, dt);
    if (c.rest && G.level === 'main' && Math.hypot(PIT.x - c.x, PIT.z - c.z) < PIT.r - 0.25) c.rest = false;   // resting over the pit: in it goes
    if (!c.rest) {
      c.vy -= 20 * dt;
      if (G.level === 'main') { // the pit: thrown bodies are drawn toward it, and anything that drops in gets shredded
        const pd = Math.hypot(PIT.x - c.x, PIT.z - c.z);
        if (c.thrown && pd < 10 && c.y < 9) { c.vx += (PIT.x - c.x) * 4 * dt; c.vz += (PIT.z - c.z) * 4 * dt; }
        if (pd < PIT.r - 0.25 && c.y < 0.75) { c.shred = SHRED_T_(); c.anim = null; c.sx0 = c.x; c.sy0 = c.y; c.sz0 = c.z; c.sox = clamp(c.x - PIT.x, -1.2, 1.2); c.soz = FRY ? clamp(c.z - PIT.z, -1.1, 1.1) : 0; SFX.grind(); SFX.splat(); continue; }
      }
      const half = 0.32 * c.sc, gy = groundAt(c.x, c.z, c.y) + half;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.wx * dt; c.rz += c.wz * dt;
      if (Math.abs(c.x) > HX - 0.5) { c.x = Math.sign(c.x) * (HX - 0.5); c.vx *= -0.4; }
      if (Math.abs(c.z) > HZ - 0.5) { c.z = Math.sign(c.z) * (HZ - 0.5); c.vz *= -0.4; }
      if (shieldUp() && !c.thrown) zonePush(c, 0.4);
      if (c.y < gy) {
        c.y = gy; c.vy = -c.vy * 0.3; c.vx *= 0.6; c.vz *= 0.6; c.wx *= 0.5; c.wz *= 0.5; c.jig = 0.5;
        if (Math.abs(c.vy) < 1.6 && Math.hypot(c.vx, c.vz) < 0.8) { c.rest = true; c.thrown = false; c.vx = c.vy = c.vz = 0; c.rx = Math.PI / 2; c.rz = rand(-0.15, 0.15); if (!c.gold && !c.silver) { splat(c.x, c.y, c.z, rand(2.6, 3.9) * c.sc, 0x4a0306, false, undefined, undefined, 5); splat(c.x + rand(-0.2, 0.2), c.y, c.z + rand(-0.2, 0.2), rand(0.7, 1.1) * c.sc, BLOOD()); } }
      }
    } else if (c.jig <= 0) continue;
    const j = c.jig > 0 ? Math.sin(c.jig * 40) * c.jig * 0.3 : 0;
    const pk = c.pull > 0 ? clamp(c.pd / 3.2, 0.3, 1) : 1, stq = c.pull > 0 ? 1.4 : 1;   // stretched thin and shrinking as it goes in
    c.g.position.set(c.x, c.y, c.z); c.g.rotation.set(c.rx, c.ry, c.rz); c.g.scale.set(c.sc * (1 + j) * pk / Math.sqrt(stq), c.sc * (1 - j) * pk * stq, c.sc * (1 + j) * pk / Math.sqrt(stq));
  }
}
function clearDogs() { for (const d of dogs) { scene.remove(d.g); if (d.bar) scene.remove(d.bar); d.mat.dispose(); if (d.body.userData.own) d.body.geometry.dispose(); } dogs.length = 0; for (const p of shots) { p.mesh.visible = false; shotPool.push(p.mesh); } shots.length = 0; }
const v1 = new T.Vector3(), v2 = new T.Vector3(), fwd = new T.Vector3();
function updateDogs(dt) {
  const doomed = [], locked = shieldUp();
  const pUp0 = G.level === 'main' && (P.y > 3.4 || (P.y > 2.2 && P.z < -19.9 && Math.abs(P.x) > 12)), pStair = P.z < -19.9 && Math.abs(P.x) > 11.5 && Math.abs(P.x) < 34.5 ? Math.sign(P.x) : 0;   // is the player upstairs, or on a staircase?
  for (let i = 0; i < dogs.length; i++) {
    const d = dogs[i], g = d.g, def = d.def, gunK = d.noGun ? 0 : def.gun; d.t += dt; d.off = 0;
    if (d.flash > 0) { d.flash -= dt; if (d.flash <= 0) d.mat.emissive.setRGB(0, 0, 0); }
    else if (def.bomb) { const p = 0.5 + 0.5 * Math.sin(d.t * 12); d.mat.emissive.setRGB(0.9 * p, 0.12 * p, 0); }
    if (d.cook > 0.35 && Math.random() < dt * 5) drop(d.x + rand(-0.2, 0.2), d.y + d.off + d.h, d.z + rand(-0.2, 0.2), 0, rand(1, 2), 0, 0x24262a, 1, 0.06, -1.2, 0);   // still smoking
    if (d.leaks) for (let q = d.leaks.length - 1; q >= 0; q--) { // wounds dribble a trail behind them
      const L = d.leaks[q]; if ((L.t -= dt) <= 0) { d.leaks.splice(q, 1); continue; }
      if ((L.e -= dt) <= 0) { L.e = 0.07; v3.set(L.x * 1.06, L.y, L.z * 1.06); d.body.localToWorld(v3); const ox = v3.x - d.x, oz = v3.z - d.z, ol = Math.hypot(ox, oz) || 1; drop(v3.x, v3.y, v3.z, ox / ol * 1.2 + rand(-0.4, 0.4), rand(-0.5, 0.8), oz / ol * 1.2 + rand(-0.4, 0.4), BLOOD(), 1.3, rand(0.02, 0.04), 15, 1);
        if ((L.s -= 0.07) <= 0) { L.s = 0.45; for (let k = 0; k < 6; k++) drop(v3.x, v3.y, v3.z, ox / ol * rand(2.5, 5.5) + rand(-0.6, 0.6), rand(1.5, 4), oz / ol * rand(2.5, 5.5) + rand(-0.6, 0.6), BLOOD(), 1.4, rand(0.025, 0.05), 15, 1); } }   // it comes out in pulses
    }
    if (d.state === 'dying') { bossDying(d, dt); continue; }
    if (d.state === 'rise') riseBoss(d, dt);
    else if (d.state === 'tube') { // sliding down the glass pipe
      d.z += d.vz * dt; g.rotation.set(Math.PI / 2, 0, d.t * 5); g.scale.setScalar(d.sc);
      if (d.z > TUBE.z - 0.5) { d.state = 'air'; d.vx = rand(-11, 11); d.vy = rand(1, 5); d.vz = rand(5, 15); g.rotation.z = 0; if (def.mini) { d.vx = 0; d.vy = 13; d.vz = 10; SFX.roar(); puff(d.x, d.y, d.z, 0xffb347, 20, 8, 0.5, 0.2); } }
    } else if (d.state === 'air') {
      const py = d.y;
      d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      d.x = clamp(d.x, -HX + d.r, HX - d.r); d.z = clamp(d.z, -HZ + d.r, HZ - d.r);
      const gy = groundAt(d.x, d.z, py);
      g.rotation.x = d.spin ? d.t * 6 : 0; g.scale.set(d.sc * 0.92, d.sc * 1.12, d.sc * 0.92);
      if (d.y <= gy && d.vy <= 0) {
        d.y = gy; d.state = 'walk'; d.hop = 0; d.spin = false; g.rotation.x = 0;
        if (d.boss) { SFX.roar(); puff(d.x, d.y + 0.3, d.z, CYAN, 20, 6, 0.5, 0.2); }
        if (def.mini) { SFX.boom(); SFX.thump(); puff(d.x, d.y + 0.4, d.z, 0xffb347, 34, 10, 0.6, 0.25); showMsg('MINI BOSS: ' + d.name, 2.6); }   // it lands with a crash
      }
    } else if (def.fb) fryBoss(d, dt);
    else {
      const dx = P.x - d.x, dz = P.z - d.z, dist = Math.hypot(dx, dz) || 0.001, ux = dx / dist, uz = dz / dist;
      let mx = 0, mz = 0; const reach = d.r + (d.boss ? 1.2 : 0.9), flee = def.flee, away = flee || (gunK && dist < [0, 10, 7, 12][gunK]);
      if (away) {
        if (!flee || dist < 16) { mx = -ux; mz = -uz; } else { d.wa += rand(-1, 1) * dt * 3; mx = Math.sin(d.wa) * 0.5; mz = Math.cos(d.wa) * 0.5; }
        const ex = HX - 2.5 - Math.abs(d.x), ez = HZ - 2.5 - Math.abs(d.z);
        if (ex < 3) mx -= Math.sign(d.x) * (3 - ex) / 3 * 1.6;
        if (ez < 3) mz -= Math.sign(d.z) * (3 - ez) / 3 * 1.6;
        const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
      } else if (gunK && dist < [0, 18, 12, 20][gunK]) { mx = -uz * d.strafe * 0.6; mz = ux * d.strafe * 0.6; if (Math.random() < dt * 0.3) d.strafe = -d.strafe; }
      else if (dist > reach * 0.85) { mx = ux; mz = uz; }
      let nav = false; const pUp = pUp0 && !flee && !gunK, onStairs = d.z < -19.9 && Math.abs(d.x) > 11.5 && Math.abs(d.x) < 34.2 && d.y > 0.03, top = d.y > BAL_H - 0.6 && !onStairs;
      if (!pUp) d.stairs = 0;
      else if (onStairs && pStair === Math.sign(d.x)) { if (dist > reach * 0.85) { mx = ux; mz = uz; } nav = true; }   // you are on the same staircase
      else if (!top && (onStairs ? P.y > d.y - 1 : P.y > d.y + 1.5)) { // you are upstairs: walk to the nearest staircase and climb it, step by step
        const sx = d.stairs || (d.stairs = Math.abs(d.x) > 4 ? Math.sign(d.x) : (P.x < 0 ? -1 : 1));
        const tx = onStairs || (Math.abs(d.x - sx * 11) < 1.3 && Math.abs(d.z + 23) < 2.2) ? sx * 37 : sx * 11, wx = tx - d.x, wz = -23 - d.z, wl = Math.hypot(wx, wz) || 1; mx = wx / wl; mz = wz / wl; nav = true;
      } else if (top && d.z < 15.5 && Math.abs(d.x) > 33 && !(Math.abs(P.x) > 33.5 && P.x * d.x > 0 && P.z < 17)) { // up on a side balcony while you are elsewhere up here: follow it round to the bridge
        const wx = Math.sign(d.x) * 39 - d.x, wz = 21 - d.z, wl = Math.hypot(wx, wz) || 1; mx = wx / wl; mz = wz / wl; nav = true;
      }
      if (d.stun > 0) { d.stun -= dt; mx = 0; mz = 0; }
      const ox = d.x, oz = d.z;
      if (d.kx || d.kz) { d.x += d.kx * dt; d.z += d.kz * dt; const kd = Math.max(0, 1 - 7 * dt); d.kx *= kd; d.kz *= kd; }
      d.flinch = Math.max(0, d.flinch - dt * 5);
      // hop: squash on the ground, stretch in the air, travel mostly while airborne
      d.hop += dt * (2.3 / Math.sqrt(d.sc)) * (mx || mz ? 1 : 0.7);
      const ph = d.hop % 1, s = Math.sin(Math.PI * ph), amp = (mx || mz ? 0.5 : 0.16) * Math.sqrt(d.sc);
      d.off = s * amp;
      const hurt = 1 - clamp(d.hp / d.maxHp, 0, 1), limp = Math.sin(d.t * 3.1) > 0.2 ? 1 : 1 - hurt * 0.75;   // limping, lurching and listing as the damage adds up
      const go = d.speed * (0.35 + 1.05 * s) * (1 - 0.45 * hurt) * limp * (FRY ? gravyK(d, dist, dt) : 1) * dt;
      d.x += -uz * Math.sin(d.t * 4.3) * hurt * 1.1 * dt; d.z += ux * Math.sin(d.t * 4.3) * hurt * 1.1 * dt;
      d.x += mx * go; d.z += mz * go;
      if (!d.boss) {
        for (const [px, pz, pr] of PILLARS) {
          const ax = d.x - px, az = d.z - pz, a = Math.hypot(ax, az), min = pr + d.r;
          if (a < min && a > 0.001) { d.x = px + ax / a * min; d.z = pz + az / a * min; }
        }
        for (const sf of SURF) { // slide around cover instead of getting stuck on it
          if (!sf.solid || !live(sf) || sf.h <= d.y + 0.6 || !inSurf(sf, d.x, d.z, d.r)) continue;
          const l = d.x - (sf.x0 - d.r), r = (sf.x1 + d.r) - d.x, n = d.z - (sf.z0 - d.r), f = (sf.z1 + d.r) - d.z, m = Math.min(l, r, n, f);
          if (m === l) d.x = sf.x0 - d.r; else if (m === r) d.x = sf.x1 + d.r; else if (m === n) d.z = sf.z0 - d.r; else d.z = sf.z1 + d.r;
          if (m === l || m === r) d.z += (dz >= 0 ? 1 : -1) * d.speed * dt; else d.x += (dx >= 0 ? 1 : -1) * d.speed * dt;
        }
      }
      if (locked && d.y < BAL_H - 1) zonePush(d, d.r);
      if (d.y < 1) pitPush(d, d.r);
      d.x = clamp(d.x, -HX + d.r + 0.2, HX - d.r - 0.2); d.z = clamp(d.z, -HZ + d.r + 0.2, HZ - d.r - 0.2);
      if (d.y > 3.2 && P.y > d.y - 2 && groundAt(d.x, d.z, d.y) < d.y - 1.2) { // up top with you: the railing holds them in (they only go over it to drop down after you)
        if (groundAt(d.x, oz, d.y) >= d.y - 1.2) d.z = oz; else if (groundAt(ox, d.z, d.y) >= d.y - 1.2) d.x = ox; else { d.x = ox; d.z = oz; }
      }
      const gy = groundAt(d.x, d.z, d.y);
      if (gy < d.y - 0.7) { d.state = 'air'; d.vx = mx * d.speed; d.vz = mz * d.speed; d.vy = 0; d.y += d.off; } else d.y = gy;
      if (flee || (nav && dist > 4)) { if (mx || mz) g.rotation.y = Math.atan2(mx, mz); } else g.rotation.y = Math.atan2(dx, dz);
      g.rotation.x = ((mx || mz) ? 0.12 * s : 0) - d.flinch * 0.4 + hurt * 0.3; g.rotation.z = Math.sin(d.t * 50) * d.flinch * 0.08 + hurt * (0.22 + 0.2 * Math.sin(d.t * 5.5)) * (d.strafe || 1);
      const sq = 0.8 + 0.34 * s, wd = 1.12 - 0.17 * s; g.scale.set(d.sc * wd, d.sc * sq, d.sc * wd);
      d.jumpCd -= dt; // a hop up onto cover after you (the stairs are the only way up to the balcony)
      if (!flee && !gunK && d.jumpCd <= 0 && P.ground && P.y > d.y + 2 && P.y < 3.4 && dist < 8) {
        const t = 1.0; d.vx = dx / t; d.vz = dz / t; d.vy = (P.y - d.y) / t + 10 * t; d.state = 'air'; d.spin = false; d.jumpCd = 3;
      }
      if (def.bomb && dist < 2.3 && Math.abs(P.y - d.y) < 3) { // chili dogs blow up
        hurtPlayer(16 * (1 + 0.04 * G.wave)); SFX.boom(); puff(d.x, d.y + 1, d.z, 0xff7a12, 26, 8, 0.6, 0.3); doomed.push(d);
      } else if (!flee && !gunK && !def.bomb && dist < reach && Math.abs(P.y - d.y) < d.h + 0.4) {
        d.atk -= dt;
        if (d.atk <= 0) { d.atk = 1; hurtPlayer(d.dmg); d.hop = 0.25; }
      }
      if (gunK) dogGun(d, dt, dist);
      if (d.boss) bossBrain(d, dt);
    }
    g.position.set(d.x, d.y + d.off, d.z);
    if (d.bar) { d.bar.visible = d.state !== 'tube'; d.bar.position.set(d.x, d.y + d.off + d.h + 0.5, d.z); d.bar.quaternion.copy(camera.quaternion); d.bar.children[1].scale.x = Math.max(0.001, d.hp / d.maxHp); }
  }
  for (const d of doomed) killDog(d);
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
/* ---------- enemy fire ---------- */
const shots = [], shotPool = [];
const SHOT = { c: { col: 0x7a0810, g: 4, mat: meatMat }, t: { col: 0xe8cf9a, g: 0, mat: woodMat }, k: { col: 0xb00a12, g: 0, mat: glossy(0xc8141a, { emissive: new T.Color(0x3a0204) }) }, m: { col: 0xd9a400, g: 5, mat: glossy(0xffc21a, { emissive: new T.Color(0x3a2a00) }) },
  r: { col: 0x3f8a2a, g: 5, mat: isTouch ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }) : new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15 }) }, b: { col: 0x9fe8ff, g: 0, mat: glow(0x9fe8ff, 2.4) } };
const relishGeo = (() => { // a lumpy ball of chopped pickle
  const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, c = [], col = new T.Color(), v = new T.Vector3(), lump = {};
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const key = v.x.toFixed(2) + v.y.toFixed(2) + v.z.toFixed(2), k = lump[key] || (lump[key] = [rand(0.78, 1.18), Math.random()]);
    v.multiplyScalar(k[0]); p.setXYZ(i, v.x, v.y, v.z); col.set(k[1] < 0.12 ? 0xe8e0b0 : k[1] < 0.2 ? 0xb8281a : k[1] < 0.6 ? 0x3f8a2a : 0x2a6a1e); c.push(col.r, col.g, col.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
})();
function shoot(from, col, dmg, speed, yawOff, size) {
  const kind = col === 0xf0a090 ? 'c' : col === 0xe8cf9a ? 't' : col === 0x39d353 ? 'r' : col === 0xffc21a ? 'm' : col === 0x9fe8ff ? 'b' : 'k', K = SHOT[kind];
  let m = shotPool.find(q => q.userData.kind === kind);
  if (m) shotPool.splice(shotPool.indexOf(m), 1); else { m = new T.Mesh(kind === 'r' ? relishGeo : kind === 'c' ? chunkGeo : kind === 't' ? TOOTHPICK_Z : GEO.sphere, K.mat); m.userData.kind = kind; m.castShadow = true; scene.add(m); }
  m.visible = true;
  let dx = P.x - from.x, dy = P.y + 1.2 - from.y, dz = P.z - from.z; const l = Math.hypot(dx, dy, dz) || 1;
  dx /= l; dy /= l; dz /= l;
  if (yawOff) { const c = Math.cos(yawOff), s = Math.sin(yawOff), nx = dx * c - dz * s; dz = dx * s + dz * c; dx = nx; }
  shots.push({ mesh: m, kind, g: K.g, x: from.x, y: from.y, z: from.z, vx: dx * speed, vy: dy * speed + 0.5 * K.g * l / speed, vz: dz * speed, dmg, life: 7, col: K.col, size, tr: 0, t: rand(6) });
}
function dogGun(d, dt, dist) {
  const k = d.def.gun;
  const muzzle = () => { v1.set(0.5, 0.8, 0.85); d.g.localToWorld(v1); return v1; };
  if (d.burst > 0) { d.t4 -= dt; if (d.t4 <= 0) { d.t4 = 0.13; d.burst--; shoot(muzzle(), 0x9fe8ff, d.dmg, 21, rand(-0.08, 0.08), 0.18); SFX.zap(); } }
  d.t1 -= dt;
  if (d.t1 > 0 || dist > 30 || shots.length > 70) return;
  if (k === 1) { shoot(muzzle(), 0xff2a1a, d.dmg, 18, rand(-0.05, 0.05), 0.22); d.t1 = rand(1.5, 2.3); }
  else if (k === 2) { for (const o of [-0.16, 0, 0.16]) shoot(muzzle(), 0xffc21a, d.dmg, 15, o + rand(-0.03, 0.03), 0.2); d.t1 = rand(2.3, 3.1); }
  else { d.burst = 4; d.t4 = 0; d.t1 = rand(2.8, 3.6); }
  SFX.zap();
}
function bossBrain(d, dt) {
  const fin = d.boss === 'final', wm = 1 + 0.03 * G.wave;
  if (d.def.style) styleBrain(d, dt, wm);
  if (fin) {
    d.t1 -= dt;
    if (d.t1 <= 0) { // ketchup + mustard machines take turns
      d.t1 = 0.45; d.side = -(d.side || 1);
      v1.set(d.side * 0.95, 1.05, 0.65); d.g.localToWorld(v1);
      if (!lost(d, 'mach' + d.side)) shoot(v1, d.side < 0 ? 0xff2a1a : 0xffc21a, 12 * wm, 16, rand(-0.06, 0.06), 0.36);
    }
  } else if (d.tier >= 4) { // later bosses carry machine guns
    d.t1 -= dt;
    if (d.t1 <= 0) { d.t1 = 0.28; d.side = -(d.side || 1); v1.set(d.side * 0.5, 0.6, 0.6); d.g.localToWorld(v1); if (!lost(d, 'gun' + d.side)) shoot(v1, 0x9fe8ff, 5 * wm, 20, rand(-0.07, 0.07), 0.24); }
  }
  if (fin || d.tier >= 2) { // pickles! (unless both launchers have been shot off)
    d.t2 -= dt;
    if (d.t2 <= 0 && !(lost(d, 'pick1') && lost(d, 'pick-1'))) {
      d.t2 = fin ? 2.6 : Math.max(1.2, 2.6 - d.tier * 0.3);
      v1.set(d.x, d.y + d.h * 0.7, d.z);
      const n = fin || d.tier >= 3 ? 3 : 1;
      for (let k = 0; k < n; k++) shoot(v1, 0x39d353, (fin ? 17 : d.def.style ? 11 : 10) * wm, d.def.style ? 13 : 12, (k - (n - 1) / 2) * 0.22, 0.45);
      SFX.throw_();
    }
  }
  if (fin || d.tier >= 3) { // call for backup
    d.t3 -= dt;
    if (d.t3 <= 0 && dogs.length < 40) {
      if (fin) { d.t3 = 7; for (let k = 0; k < 4; k++) spawnDog(null, { at: d, def: { color: 0xc03a22, hp: 0.3, speed: 4.4, dmg: 7, val: 1, scale: 0.8, bun: true } }); SFX.pop(); }   // little copies of himself
      else { d.t3 = 9; for (let k = 0; k < 3; k++) spawnDog(d.tier >= 5 ? 'gunner' : 'spicy', { at: d }); }
    }
  }
}
const shotBlob = new T.InstancedMesh(blobGeo, blobMesh.material, 96); shotBlob.frustumCulled = false; shotBlob.count = 0; scene.add(shotBlob);
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], m = s.mesh, wet = s.kind === 'k' || s.kind === 'm';
    s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.life -= dt; s.t += dt * 22;
    m.position.set(s.x, s.y, s.z);
    if (wet) { const w = Math.sin(s.t) * 0.14, st = s.kind === 'm' ? 2.1 : 1.6; v1.set(s.x + s.vx, s.y + s.vy, s.z + s.vz); m.lookAt(v1); m.scale.set(s.size * (1 - w), s.size * (1 + w), s.size * st); }   // a stretched, wobbling glob
    else if (s.kind === 'r' || s.kind === 'c') { m.rotation.x += dt * 5; m.rotation.z += dt * 3; m.scale.setScalar(s.size); }
    else if (s.kind === 't') { v1.set(s.x + s.vx, s.y + s.vy, s.z + s.vz); m.lookAt(v1); m.scale.setScalar(s.size * 2.4); } else m.scale.setScalar(s.size);
    if (wet && (s.tr -= dt) <= 0) { s.tr = s.kind === 'm' ? 0.035 : 0.06; drop(s.x, s.y, s.z, s.vx * 0.2 + rand(-0.5, 0.5), s.vy * 0.2, s.vz * 0.2 + rand(-0.5, 0.5), s.col, 0.9, s.size * rand(0.2, 0.4), 12, 0.25); }
    const floor = s.y < 0.12, zwall = Math.abs(s.z) > HZ - 0.2;
    let dead = s.life <= 0 || floor || zwall || Math.abs(s.x) > HX, mark = floor || zwall;
    if (!dead) for (const sf of SURF) if (sf.solid && live(sf) && s.y < sf.h && inSurf(sf, s.x, s.z, s.size * 0.5)) { dead = true; break; }   // cover stops it
    if (!dead) for (const [px, pz, pr] of PILLARS) if (pr < 1.5 && (pr > 0.6 || s.y < BAL_H) && Math.hypot(s.x - px, s.z - pz) < pr) { dead = true; break; }
    if (!dead && Math.hypot(s.x - P.x, s.y - (P.y + 1), s.z - P.z) < 0.75 + s.size * 0.5) { hurtPlayer(s.dmg); dead = true; mark = false; }
    if (dead) {
      if (s.kind === 'b' || s.kind === 't') puff(s.x, Math.max(0.1, s.y), s.z, s.col, 4, 3, 0.3, s.kind === 't' ? 0.05 : 0.1);
      else { // sauce bursts and leaves a mark
        const big = s.kind === 'm' ? 1.5 : 1;
        for (let k = 0, n = s.kind === 'm' ? 10 : 6; k < n; k++) drop(s.x, Math.max(0.1, s.y), s.z, rand(-3, 3), rand(0.5, 5), rand(-3, 3), s.col, 1, s.size * rand(0.25, 0.45), 14, 0.3);
        if (s.kind === 'r') chunk(s.x, Math.max(0.2, s.y), s.z, 0x3f8a2a, 4, 3, 1.2);
        if (s.kind === 'c') { chunk(s.x, Math.max(0.2, s.y), s.z, 0xf2c21a, 9, 5, 1.6); SFX.splat(); }
        if (mark) { if (floor) splat(s.x, 0, s.z, s.size * 5 * big, s.col); else splat(s.x, s.y, Math.sign(s.z) * (HZ - 0.07), s.size * 6 * big, s.col, true); }
        if (Math.random() < 0.3) SFX.splat();
      }
      m.visible = false; shotPool.push(m); shots.splice(i, 1);
    }
  }
  const nb = Math.min(96, shots.length); shotBlob.count = nb;   // a soft shadow on the floor under each one
  for (let i = 0; i < nb; i++) { const q = shots[i], gy = groundAt(q.x, q.z, q.y), k = q.size * 3.4 * Math.max(0.35, 1 - (q.y - gy) * 0.09); dummy.position.set(q.x, gy + 0.035, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(k, 1, k); dummy.updateMatrix(); shotBlob.setMatrixAt(i, dummy.matrix); }
  shotBlob.instanceMatrix.needsUpdate = true;
}

/* ======================= PLAYER: GLOVES, WEAPONS, SUCKER GUN ======================= */
const input = { fireM: false, fireT: false, grabM: false, blastT: false, jumpT: false, fire: false, alt: false, jump: false };
const isSucking = () => P.sucker && input.fire && G.deadT <= 0 && !G.cine;
const keys = {}, joy = { x: 0, y: 0 };
const GLOVE = (() => { // a padded work glove: jointed fingers, armoured knuckles, rubber tips, a strapped wrist and a knit cuff
  const B = 0x1a4bd6, B2 = 0x10328f, D = 0x0b0e14, GR = 0x2c3444, SLEEVE = 0x0a1630, CAPU = new T.CapsuleGeometry(1, 1.4, 5, 12), UP = new T.Vector3(0, 1, 0), p = [];
  const seg = (x, y, z, dx, dy, dz, len, r, col) => { // one rounded segment from a point along a direction; returns where it ends
    const d = new T.Vector3(dx, dy, dz).normalize(), q = new T.Quaternion().setFromUnitVectors(UP, d), c = new T.Vector3(x, y, z).addScaledVector(d, len / 2);
    p.push([CAPU, new T.Matrix4().compose(c, q, new T.Vector3(r, (len + r * 1.2) / 3.4, r)), col]); return [x + d.x * len, y + d.y * len, z + d.z * len];
  };
  const cylZ = (rNear, rFar, len) => { const g = new T.CylinderGeometry(rNear, rFar, len, 20); g.rotateX(Math.PI / 2); return g; };
  p.push([EYE, M4(0, 0, 0, 0.056, 0.04, 0.066), B], [EYE, M4(0, -0.027, 0.002, 0.046, 0.014, 0.056), D], [EYE, M4(0.05, 0, 0.006, 0.012, 0.03, 0.05), B2]);   // palm, grip pad, side panel
  p.push([EYE, M4(0, 0.031, 0.006, 0.04, 0.014, 0.044), D]); for (const x of [-0.016, 0, 0.016]) p.push([GEO.box, M4(x, 0.0445, 0.004, 0.006, 0.004, 0.05), GR]);   // moulded plate on the back of the hand
  for (let i = 0; i < 4; i++) {
    const x = -0.042 + i * 0.028, L = [0.95, 1.06, 1, 0.82][i], sp = (i - 1.5) * 0.035; let e = [x, 0.012, -0.05];
    p.push([EYE, M4(x, 0.027, -0.052, 0.0165, 0.012, 0.019), D], [GEO.box, M4(x, 0.0385, -0.052, 0.012, 0.003, 0.016), GR]);                                      // armoured knuckle
    [[0.35, 0.044, 0.0168, B], [1.25, 0.034, 0.0158, B], [2.35, 0.026, 0.015, D]].forEach(([a, len, r, col], k) => {
      if (k) p.push([EYE, M4(e[0], e[1], e[2], r * 1.13), B2]);                                                                                                  // the joint
      e = seg(e[0], e[1], e[2], sp * (k ? 0.3 : 1), -Math.sin(a), -Math.cos(a), len * L, r, col);
    });
    p.push([GEO.box, M4(x + sp * 0.04, -0.012 * L, -0.096, 0.021, 0.005, 0.011), 0x2a3550], [GEO.box, M4(x + sp * 0.04, -0.03 * L, -0.103, 0.021, 0.005, 0.011), 0x2a3550]);   // grip strips
  }
  let t = seg(-0.046, -0.006, -0.004, -0.5, -0.3, -0.81, 0.046, 0.019, B); p.push([EYE, M4(t[0], t[1], t[2], 0.0195), B2]); seg(t[0], t[1], t[2], -0.08, -0.6, -0.8, 0.034, 0.0165, D);   // thumb
  p.push([cylZ(0.055, 0.05, 0.04), M4(0, -0.004, 0.078), D], [GEO.box, M4(0, 0.05, 0.078, 0.062, 0.01, 0.032), GR], [GEO.box, M4(0.022, 0.056, 0.078, 0.012, 0.004, 0.02), 0x4a5670]);   // wrist strap with its tab
  p.push([cylZ(0.058, 0.055, 0.07), M4(0, -0.004, 0.132), B2]); for (const z of [0.104, 0.118, 0.132, 0.146, 0.16]) p.push([TORUS, M4(0, -0.004, z, 0.057, 0.057, 0.035), B]);   // ribbed knit cuff
  p.push([cylZ(0.095, 0.058, 1.5), M4(0, -0.012, 0.915), SLEEVE]);
  const torus = new T.TorusGeometry(0.058, 0.0035, 6, 24);
  const weave = canvasTex(64, 64, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i, 0, 1.5, 64); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i, 64, 1.5); } });
  weave.wrapS = weave.wrapT = T.RepeatWrapping; weave.repeat.set(5, 5); weave.colorSpace = T.NoColorSpace;
  return { geo: merge(p), glowGeo: merge([[torus, M4(0, -0.004, 0.097), 0xffffff], [GEO.box, M4(0, 0.0475, 0.006, 0.006, 0.003, 0.04), 0xffffff]]),
    mat: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, metalness: 0.04, bumpMap: weave, bumpScale: 1.6 }), glowMat: glow(CYAN, 2.2) };
})();
function makeGlove(left) {
  const g = new T.Group(); g.add(new T.Mesh(GLOVE.geo, GLOVE.mat), new T.Mesh(GLOVE.glowGeo, GLOVE.glowMat));
  if (left) g.scale.x = -1; return g;
}
const holdPose = (g, x, y, z) => { g.position.set(x, y, z); g.rotation.set(0.22, g.scale.x < 0 ? -0.1 : 0.1, g.scale.x < 0 ? 1.4 : -1.4); };
const vm = new T.Group(); camera.add(vm);
const hands = { R: null, L: null, tool: null, bottle: null, Lx: 0, Ly: 0, Lz: 0, by: 0, bz: 0 };
// the sucker gun: shown whenever you are sucking things up or carrying them
const suckVM = new T.Group(); camera.add(suckVM); suckVM.visible = false;
const suckDog = new T.Mesh(GEO.body, FRY ? new T.MeshStandardMaterial({ color: 0xc9a56b, map: skinTex, roughness: 0.7 }) : glossy(0xc9543a));
const countCv = document.createElement('canvas'); countCv.width = 160; countCv.height = 104;
const countTex = new T.CanvasTexture(countCv); countTex.colorSpace = T.SRGBColorSpace;
const countMat = new T.MeshBasicMaterial({ map: countTex, fog: false }); countMat.color.setScalar(1.7);
function drawCount(dogsIn, cansIn, full) { // the little screen on the sucker gun
  const g = countCv.getContext('2d'); g.fillStyle = '#04100c'; g.fillRect(0, 0, 160, 104); g.strokeStyle = full ? '#ff2d5e' : '#3df2ff'; g.lineWidth = 4; g.strokeRect(2, 2, 156, 100);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = full ? '#ff5a7a' : '#7dffb0'; g.font = '900 60px Arial Black, Arial'; g.fillText(String(dogsIn), 80, 44, 150);
  g.font = '700 17px Arial'; g.fillStyle = '#9fe8ff'; g.fillText(LX(full ? 'TANK FULL' : cansIn ? 'HOT DOGS · ' + cansIn + ' CANS' : 'HOT DOGS'), 80, 86, 150);
  countTex.needsUpdate = true;
}
drawCount(0, 0, false);
const suck = { tip: -0.6, bulge: null, rings: [], r: 0.055 };
function buildSucker() { // level 0 is a bare tube; by level 6 it is a long, finned, glowing monster
  while (suckVM.children.length) suckVM.remove(suckVM.children[0]);
  const lv = U.vac, len = 0.4 + lv * 0.075, rT = 0.05 + lv * 0.0045, noz = 0.105 + lv * 0.016, nl = 0.18 + lv * 0.02, zB = 0.06, zF = zB - len, tip = zF - nl;
  const tint = [CYAN, CYAN, 0x5affc0, 0x5affc0, 0xb48cff, 0xb48cff, 0xff5ad2][lv], gl = glow(tint, 3.2);
  const metal = std(lv >= 4 ? 0x262f44 : 0x1a2130, 0.28, 0.92), chrome = std(0xe3eaf2, 0.1, 1), dark = std(0x0d1119, 0.55, 0.4), glassM = new T.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false });
  const cz = (rNear, rFar, l, m, x, y, z, open) => { const o = new T.Mesh(new T.CylinderGeometry(rNear, rFar, l, 24, 1, !!open), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); suckVM.add(o); return o; };
  const b = (w, h, d, m, x, y, z) => box(w, h, d, m, x, y, z, suckVM);
  const ring = (r, tb, m, z, y = 0.1) => { const t = new T.Mesh(new T.TorusGeometry(r, tb, 8, 28), m); t.position.set(0, y, z); suckVM.add(t); return t; };
  const R = makeGlove(false); holdPose(R, 0, 0, 0); suckVM.add(R); const lz = -0.28 - lv * 0.03, L = makeGlove(true); holdPose(L, -0.005, 0.01, lz); suckVM.add(L);
  b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; b(0.03, 0.09, 0.035, dark, 0, 0.01, lz);
  cz(rT, rT, len, metal, 0, 0.1, (zB + zF) / 2); cz(rT + 0.006, noz, nl, std(0xe3eaf2, 0.1, 1, { side: T.DoubleSide }), 0, 0.1, zF - nl / 2, true);
  ring(noz, 0.007 + lv * 0.001, glow(tint, 3.6), tip); cz(rT + 0.01, rT + 0.01, 0.03, chrome, 0, 0.1, zB);
  suck.rings = []; for (let i = 0, n = 3 + lv; i < n; i++) { const z = zB - 0.04 - (len - 0.08) * i / (n - 1); suck.rings.push(ring(rT + 0.004, 0.006, gl, z)); }
  const tr = 0.058 + lv * 0.006, th = 0.15 + lv * 0.022, ty = 0.1 + rT + th / 2 + 0.03;                                    // the tank on top
  mesh(GEO.cyl, glassM, 0, ty, -0.1, tr, th, tr, suckVM).renderOrder = 5; mesh(GEO.cyl, metal, 0, ty + th / 2 + 0.01, -0.1, tr + 0.005, 0.02, tr + 0.005, suckVM); mesh(GEO.cyl, metal, 0, ty - th / 2 - 0.01, -0.1, tr + 0.005, 0.02, tr + 0.005, suckVM);
  suck.tank = []; for (let q = 0; q < 6; q++) { // what you've sucked up rattles around in the tank
    const m = new T.Mesh(GEO.cap, glossy(0xc9543a)), sc = 0.045 + lv * 0.004; m.scale.setScalar(sc); m.userData.x = (q % 2 ? 1 : -1) * tr * 0.3;
    m.position.set(m.userData.x, ty - th / 2 + 0.03 + q * (th - 0.05) / 6, -0.1 + (q % 3 - 1) * tr * 0.25); m.rotation.set(rand(-0.5, 0.5), 0, Math.PI / 2 + rand(-0.6, 0.6)); m.visible = false; suckVM.add(m); suck.tank.push(m);
  }
  { const bx = -(tr + 0.068), by = ty - 0.005, bz = -0.085;                                                             // the hot dog counter
    b(0.112, 0.076, 0.014, dark, bx, by, bz - 0.009); b(0.12, 0.084, 0.006, metal, bx, by, bz - 0.014); b(0.012, 0.012, 0.03, metal, bx + 0.06, by, bz - 0.02);
    const scr = new T.Mesh(new T.PlaneGeometry(0.102, 0.066), countMat); scr.position.set(bx, by, bz); suckVM.add(scr); }
  suck.leds = []; for (let q = 0; q < 5; q++) { b(0.006, 0.014, 0.022, dark, -rT - 0.006, 0.1 + rT * 0.4, zB - 0.06 - q * 0.03); const led = b(0.007, 0.012, 0.02, glow(q > 3 ? 0xff2d5e : tint, 3.5), -rT - 0.007, 0.1 + rT * 0.4, zB - 0.06 - q * 0.03); led.visible = false; suck.leds.push(led); }   // fill gauge
  if (lv >= 1) { cz(0.012, 0.012, 0.16, chrome, 0.05, 0.1 + rT + 0.02, -0.2); b(0.02, 0.03, 0.02, gl, 0.05, 0.1 + rT + 0.02, -0.29); }                      // feed line
  if (lv >= 2) { mesh(GEO.cyl, glow(tint, 1.6), -rT - 0.035, 0.1, -0.12, 0.025, 0.14, 0.025, suckVM).rotation.x = Math.PI / 2; cz(0.03, 0.03, 0.02, metal, -rT - 0.035, 0.1, -0.04); cz(0.03, 0.03, 0.02, metal, -rT - 0.035, 0.1, -0.2); }   // power cell
  if (lv >= 3) { for (let i = 0; i < 6; i++) b(0.004, 0.05, 0.05, chrome, rT + 0.02, 0.1, zF + 0.06 + i * 0.022).rotation.z = 0.3; b(0.02, 0.012, len * 0.7, dark, 0, 0.1 - rT - 0.012, (zB + zF) / 2); }   // cooling fins and an under-rail
  if (lv >= 4) { for (const s of [-1, 1]) { b(0.01, 0.014, len + nl * 0.6, chrome, s * (rT + 0.03), 0.1 + rT * 0.6, (zB + tip) / 2 + 0.03); b(0.006, 0.006, len * 0.8, gl, s * (rT + 0.03), 0.1 + rT * 0.6 + 0.012, (zB + zF) / 2); } ring(noz * 0.6, 0.004, gl, tip + nl * 0.45); }   // twin rails
  if (lv >= 5) { for (const [dz, k] of [[0.07, 1.25], [0.15, 1.55]]) { const t = ring(noz * k, 0.004, glow(tint, 4), tip - dz); t.userData.spin = k; suck.rings.push(t); } }   // rings of light floating ahead of the nozzle
  if (lv >= 6) { mesh(GEO.sphere, glow(0xffffff, 5), 0, ty + th / 2 + 0.05, -0.1, 0.022, 0.022, 0.022, suckVM); b(0.004, 0.16, 0.004, chrome, 0.03, ty + th / 2 + 0.08, -0.06); for (const s of [-1, 1]) { const f = b(0.12, 0.006, 0.14, metal, s * (noz + 0.03), 0.1, tip + 0.1); f.rotation.z = s * 0.5; b(0.1, 0.004, 0.01, gl, s * (noz + 0.03), 0.104, tip + 0.04).rotation.z = s * 0.5; } }   // core, antenna and wings
  suck.bulge = mesh(GEO.sphere, metal, 0, 0.1, zF, rT * 1.6, rT * 1.6, 0.09, suckVM); suck.bulge.visible = false;
  suck.tip = tip - 0.03; suck.r = rT; suck.zB = -0.1;
  suck.vortex = new T.Mesh(new T.CylinderGeometry(noz * 0.85, 1.25 + lv * 0.08, 2.8, 32, 1, true), new T.ShaderMaterial({ uniforms: { t: TIME, col: { value: new T.Color(tint) }, op: { value: 0 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float t, op; uniform vec3 col; varying vec2 vUv; void main(){ float s = sin(vUv.x * 31.4 + vUv.y * 13. - t * 17.) * .5 + .5, s2 = sin(vUv.x * 12.6 - vUv.y * 21. + t * 23.) * .5 + .5; float a = (pow(s, 9.) * .55 + pow(s2, 14.) * .35) * smoothstep(0., .3, vUv.y) * (.25 + .75 * vUv.y); gl_FragColor = vec4(col * 1.6, a * .5 * op); }' }));
  suck.vortex.rotation.x = Math.PI / 2; suck.vortex.position.set(0, 0.1, tip - 1.4); suck.vortex.visible = false; suck.vortex.renderOrder = 7; suckVM.add(suck.vortex);
}
buildSucker();
const katanaGeo = (() => { // a long, slightly curved blade with a pointed tip
  const g = new T.BoxGeometry(0.034, 0.92, 0.007, 1, 16, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.46, t = y / 0.92, tip = Math.max(0, (t - 0.9) / 0.1); p.setXYZ(i, p.getX(i) * (1 - tip * 0.95) + 0.07 * t * t - (p.getX(i) < 0 ? 0 : tip * 0.012), y, p.getZ(i) * (p.getX(i) > 0 ? 0.25 : 1)); }
  g.computeVertexNormals(); return g;
})();
const katanaMat = new T.MeshStandardMaterial({ color: 0xb8c2ce, roughness: 0.16, metalness: 1, envMapIntensity: 0.85 });
const slashFx = new T.Mesh(new T.PlaneGeometry(2.9, 1.25), new T.MeshBasicMaterial({ map: canvasTex(512, 220, (g) => { // the bright arc a blade leaves behind
  for (const [w, a] of [[46, 0.1], [26, 0.25], [10, 0.7], [3, 1]]) { const gr = g.createLinearGradient(20, 0, 492, 0); gr.addColorStop(0, 'rgba(160,220,255,0)'); gr.addColorStop(0.55, 'rgba(210,240,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 150); g.quadraticCurveTo(256, -30, 488, 150); g.stroke(); }
}), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, fog: false }));
slashFx.position.set(0, -0.1, -1.25); slashFx.renderOrder = 20; slashFx.visible = false; camera.add(slashFx);
function buildVM() {
  while (vm.children.length) vm.remove(vm.children[0]);
  const W = WEAPONS[P.wsel], w = W.id, tool = new T.Group(); vm.add(tool); hands.tool = tool; hands.bottle = null; hands.rl = null; hands.spinPart = null; let par = tool;
  const R = makeGlove(false), L = makeGlove(true); hands.R = R; hands.L = L; vm.add(R);
  const metal = std(0x1a2130, 0.3, 0.9), dark = std(0x0d1119, 0.55, 0.4), chrome = std(0xe3eaf2, 0.1, 1), steel = std(0x8a96a8, 0.22, 1);
  const b = (sx, sy, sz, m, x, y, z) => box(sx, sy, sz, m, x, y, z, par);
  const cz = (rNear, rFar, len, m, x, y, z) => { const o = new T.Mesh(new T.CylinderGeometry(rNear, rFar, len, 20), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); par.add(o); return o; };
  const cyy = (r, len, m, x, y, z) => mesh(GEO.cyl, m, x, y, z, r, len, r, par);
  const ring = (r, t, m, x, y, z) => { const o = new T.Mesh(new T.TorusGeometry(r, t, 8, 24), m); o.position.set(x, y, z); par.add(o); return o; };
  const hold = holdPose;
  const lhand = (x, y, z) => { vm.add(L); hold(L, x, y, z); hands.Lx = x; hands.Ly = y; hands.Lz = z; };
  const bottle = (kind, y, z) => { // the sauce bottle lies along the gun and its nozzle is the muzzle
    y += 0.012; const bt = makeBottle(kind, 1.55, true); bt.position.set(0, y, z); bt.rotation.x = -Math.PI / 2; vm.add(bt); hands.bottle = bt; hands.by = y; hands.bz = z; hands.kind = kind;
    const sauceM = glossy(BOTTLE[kind][0]), rubber = std(0x0a0c10, 0.7, 0.1);
    ring(0.064, 0.009, steel, 0, y, z - 0.012); b(0.02, 0.022, 0.03, chrome, 0.045, y - 0.05, z - 0.012); b(0.012, 0.012, 0.05, steel, 0.05, y - 0.06, z + 0.01);   // collar, band and latch
    b(0.06, 0.012, 0.15, steel, 0, y - 0.068, z - 0.06); b(0.012, 0.03, 0.1, steel, 0.064, y - 0.045, z - 0.04);                                   // cradle under the bottle
    const hose = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0.045, y + 0.02, z - 0.02), new T.Vector3(0.066, y + 0.04, z + 0.05), new T.Vector3(0.045, 0.125, z + 0.12)]), 12, 0.007, 6), sauceM); tool.add(hose);
    const hose2 = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.045, y - 0.01, z - 0.02), new T.Vector3(-0.064, 0.07, z + 0.05), new T.Vector3(-0.03, 0.04, z + 0.1)]), 10, 0.006, 6), rubber); tool.add(hose2);
    for (const sx of [-1, 1]) for (const bz of [-0.01, -0.09, -0.17]) { const bo = mesh(GEO.cylLo, chrome, sx * 0.028, 0.085, bz, 0.007, 0.008, 0.007, tool); bo.rotation.z = Math.PI / 2; }   // bolts
    b(0.006, 0.03, 0.08, glow(BOTTLE[kind][0], 2.2), -0.03, 0.09, -0.1);                                                                                        // sauce level window
    for (let i = 0; i < 5; i++) b(0.03, 0.007, 0.01, metal, 0, 0.146, -0.02 - i * 0.022);                                                                      // top rail
    b(0.008, 0.032, 0.012, chrome, 0, 0.042, -0.04).rotation.x = -0.3;                                                                                           // trigger
    const tg = new T.Mesh(new T.TorusGeometry(0.03, 0.004, 6, 14, Math.PI), steel); tg.rotation.set(0, Math.PI / 2, Math.PI); tg.position.set(0, 0.056, -0.045); tool.add(tg);
    for (let i = 0; i < 4; i++) b(0.04, 0.006, 0.052, rubber, 0, -0.035 + i * 0.022, 0.004 + i * 0.004).rotation.x = 0.2;                                       // grip ridges
    b(0.014, 0.014, 0.05, chrome, 0.03, 0.11, 0.03); b(0.01, 0.02, 0.01, glow(0xff2d5e, 3), 0.03, 0.125, 0.05);                                                 // charging handle + light
  };
  if (FRY) { // ---------- the fry factory's weapons ----------
    const wood = std(0x8a5a2e, 0.6, 0), white = std(0xf2f2ee, 0.3, 0.2), org = glossy(0xff7a1a), red = glossy(0xd8261c), fryM = std(0xf2c84a, 0.55, 0), foil = std(0xd8dce0, 0.25, 1), spudM = new T.MeshStandardMaterial({ color: 0xc9a56b, map: skinTex, bumpMap: skinBump, bumpScale: 2, roughness: 0.75 });
    const spud = (x, y, z, sc, rx = 0) => { const m = new T.Mesh(GEO.body, spudM); m.scale.setScalar(sc); m.position.set(x, y, z); m.rotation.x = rx; par.add(m); return m; };
    const GZ = -0.085, GY = 0.014;   // the gun sits forward of the grip, so the hand wrapped round it stays in view
    const stock = () => { b(0.036, 0.12, 0.045, dark, 0, 0, 0).rotation.x = 0.2; for (let i = 0; i < 4; i++) b(0.04, 0.006, 0.05, std(0x0a0c10, 0.7, 0.1), 0, -0.035 + i * 0.022, 0.004 + i * 0.004).rotation.x = 0.2; b(0.008, 0.032, 0.012, chrome, 0, 0.044, -0.045).rotation.x = -0.3; b(0.03, 0.03, 0.07, dark, 0, 0.066, -0.025);
      par = new T.Group(); par.position.set(0, GY, GZ); tool.add(par); };
    const lh = (x, y, z) => lhand(x, y + GY, z + GZ);
    if (w === 'masher') { // a long-handled smash hammer with a spiked steel head
      hold(R, 0, 0, 0); tool.rotation.x = -0.55;
      cyy(0.019, 0.56, wood, 0, 0.2, 0); for (const y of [-0.04, 0.02, 0.08]) ring(0.021, 0.004, dark, 0, y, 0).rotation.x = Math.PI / 2; cyy(0.026, 0.05, steel, 0, 0.47, 0);
      b(0.26, 0.13, 0.13, steel, 0, 0.54, 0); for (const sx of [-1, 1]) { b(0.02, 0.15, 0.15, chrome, sx * 0.135, 0.54, 0); for (let i = 0; i < 9; i++) { const sp = mesh(GEO.cone, chrome, sx * 0.158, 0.495 + Math.floor(i / 3) * 0.045, -0.045 + (i % 3) * 0.045, 0.014, 0.035, 0.014, par); sp.rotation.z = -sx * Math.PI / 2; } }
      b(0.2, 0.012, 0.132, glow(0xff7a1a, 2.4), 0, 0.54, 0);
    }
    if (w === 'peeler') { // a swivel peeler: orange grip, steel bow, a slotted blade and a wicked point
      hold(R, 0, 0, 0); tool.rotation.x = -0.75;
      cyy(0.021, 0.18, org, 0, 0, 0); for (const y of [-0.05, 0, 0.05]) ring(0.022, 0.003, dark, 0, y, 0).rotation.x = Math.PI / 2; cyy(0.017, 0.03, steel, 0, 0.105, 0);
      for (const sx of [-1, 1]) { b(0.008, 0.25, 0.012, steel, sx * 0.034, 0.245, 0); b(0.03, 0.008, 0.012, steel, sx * 0.02, 0.122, 0); }
      b(0.05, 0.22, 0.004, steel, 0, 0.25, 0).rotation.y = 0.5; b(0.01, 0.17, 0.006, dark, 0, 0.25, 0); b(0.076, 0.012, 0.014, steel, 0, 0.37, 0); mesh(GEO.cone, chrome, 0, 0.435, 0, 0.026, 0.12, 0.008, par);
    }
    if (w === 'spade') { // a short digging shovel, edge ground sharp
      hold(R, 0, 0, 0); tool.rotation.x = -0.55;
      cyy(0.017, 0.56, wood, 0, 0.2, 0); ring(0.05, 0.012, wood, 0, -0.12, 0); cyy(0.022, 0.08, steel, 0, 0.48, 0);
      b(0.2, 0.22, 0.012, steel, 0, 0.62, 0.006); for (const sx of [-1, 1]) b(0.012, 0.22, 0.03, steel, sx * 0.1, 0.62, 0.014); const tip = mesh(GEO.cone, steel, 0, 0.77, 0.006, 0.1, 0.09, 0.006, par); b(0.19, 0.012, 0.014, chrome, 0, 0.73, 0.006);
    }
    const mag = (x, y, z, fn, o = {}) => { const m = new T.Group(), p0 = par; vm.add(m); m.position.set(x, y + GY, z + GZ); par = m; fn(); par = p0; hands.rl = Object.assign({ mag: m, seat: [x, y + GY, z + GZ], style: 'mag', from: [0, -0.24, 0], tilt: [0.08, 0.2, 0.2] }, o); return m; };   // the thing you load it with
    const bolt = (o, dir) => { hands.rl.bolt = o; hands.rl.bolt0 = o.position.clone(); hands.rl.boltDir = dir; hands.rl.boff = [0, GY, GZ]; };                                                                     // and the part you rack afterwards
    if (w === 'sixer') { // a fat revolver with six potatoes in the cylinder
      hold(R, 0, 0, 0); lhand(-0.075, -0.04, -0.012); stock();
      b(0.036, 0.06, 0.2, metal, 0, 0.1, -0.02); cz(0.02, 0.02, 0.3, steel, 0, 0.118, -0.27); b(0.016, 0.02, 0.24, dark, 0, 0.09, -0.24); b(0.008, 0.02, 0.012, chrome, 0, 0.145, -0.4); b(0.012, 0.045, 0.02, chrome, 0, 0.14, 0.07).rotation.x = -0.5;
      const cyl = new T.Group(), p0 = par; cyl.position.set(0, 0.1, -0.04); par.add(cyl); par = cyl; cz(0.052, 0.052, 0.1, steel, 0, 0, 0);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mesh(GEO.sphere, spudM, Math.cos(a) * 0.031, Math.sin(a) * 0.031, 0.05, 0.014, 0.014, 0.01, cyl); cz(0.006, 0.006, 0.102, dark, Math.cos(a + 0.52) * 0.05, Math.sin(a + 0.52) * 0.05, 0); }
      par = p0; mag(-0.07, 0.1, 0.02, () => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mesh(GEO.sphere, spudM, Math.cos(a) * 0.031, Math.sin(a) * 0.031, -0.012, 0.014, 0.014, 0.022, par); } cz(0.04, 0.04, 0.008, chrome, 0, 0, 0.012); cz(0.012, 0.012, 0.04, dark, 0, 0, 0.034); }, { style: 'six', part: cyl, part0: cyl.position.clone(), tilt: [0.1, 0.25, 0.5] });
    }
    if (w === 'ak') { // Tater-47: the whole gun is carved out of potato: skin-on body, handguard and magazine, eyes and all, with a steel barrel through it
      hold(R, 0, 0, 0); lh(-0.005, 0.025, -0.36); stock();
      const skinA = new T.MeshStandardMaterial({ color: 0xc9a56b, map: skinTex, bumpMap: skinBump, bumpScale: 3, roughness: 0.82 }), skinB = new T.MeshStandardMaterial({ color: 0x9a7444, map: skinTex, bumpMap: skinBump, bumpScale: 3, roughness: 0.85 }), eye = std(0x4a3420, 0.9, 0), flesh = std(0xf2e3a8, 0.6, 0);
      const lump = (m, x, y, z, sx, sy, sz) => { const o = mesh(GEO.sphere, m, x, y, z, sx, sy, sz, par); o.castShadow = true; return o; };
      lump(skinA, 0, 0.1, -0.1, 0.034, 0.042, 0.19); lump(skinA, 0.004, 0.092, 0.03, 0.03, 0.036, 0.07); lump(skinB, 0, 0.092, -0.37, 0.036, 0.036, 0.115);                      // receiver, rear and handguard
      lump(skinB, 0, 0.134, -0.4, 0.016, 0.014, 0.1); b(0.03, 0.006, 0.2, flesh, 0, 0.141, -0.09);                                                                              // gas tube, and a peeled strip along the top
      for (const [x, y, z] of [[0.033, 0.105, -0.02], [0.03, 0.085, -0.2], [-0.033, 0.11, -0.13], [0.034, 0.1, -0.36], [-0.03, 0.09, -0.42], [0.02, 0.13, 0.03]]) mesh(GEO.sphere, eye, x, y, z, 0.006, 0.006, 0.008, par);   // potato eyes
      cz(0.013, 0.013, 0.34, steel, 0, 0.098, -0.62); cz(0.02, 0.02, 0.05, dark, 0, 0.098, -0.8); b(0.008, 0.045, 0.014, dark, 0, 0.125, -0.72); b(0.03, 0.02, 0.03, dark, 0, 0.155, -0.2); const ch = b(0.034, 0.014, 0.022, chrome, 0.04, 0.118, -0.14);
      mag(0, 0.05, -0.2, () => { for (let i = 0; i < 4; i++) lump(skinB, 0, -0.03 - i * 0.052, -0.004 - 0.012 * i * i, 0.02, 0.036, 0.04).rotation.x = -0.15 * i; mesh(GEO.cylLo, std(0xd9962e, 0.7, 0), 0, 0.008, 0, 0.014, 0.05, 0.014, par).rotation.x = Math.PI / 2; }, { from: [0, -0.24, -0.08], tilt: [0.1, 0.22, 0.28] }); bolt(ch, [0, 0, 0.075]);
    }
    if (w === 'freezer') { // Frozen Fry Blaster: a carton of frozen fries drops in the top, then you pump it
      hold(R, 0, 0, 0); lh(-0.005, -0.005, -0.4); stock(); const ice = glossy(0x9fd8ff, { emissive: new T.Color(0x123a5a) });
      b(0.085, 0.085, 0.3, white, 0, 0.105, -0.08); b(0.12, 0.04, 0.3, steel, 0, 0.105, -0.38); b(0.13, 0.05, 0.03, chrome, 0, 0.105, -0.53); b(0.11, 0.022, 0.012, dark, 0, 0.105, -0.547);
      for (const sx of [-1, 1]) { cz(0.024, 0.024, 0.2, ice, sx * 0.058, 0.105, -0.12); b(0.006, 0.02, 0.26, glow(0x7fd0ff, 2.4), sx * 0.044, 0.15, -0.08); }
      const pump = b(0.075, 0.04, 0.12, dark, 0, 0.06, -0.4);
      mag(0, 0.2, -0.08, () => { b(0.07, 0.085, 0.05, glossy(0x2a6fd6), 0, 0, 0); b(0.072, 0.02, 0.052, white, 0, 0.01, 0); for (let i = 0; i < 6; i++) b(0.011, 0.05 + (i % 3) * 0.012, 0.011, std(0xf6efc8, 0.6, 0), -0.024 + (i % 3) * 0.024, 0.06, -0.012 + Math.floor(i / 3) * 0.024); }, { from: [-0.1, 0.16, 0.06], tilt: [0.16, 0.1, -0.3], top: true }); bolt(pump, [0, 0, 0.09]);
    }
    if (w === 'seeker') { // Sprout Seeker: a green pod with a targeting screen; it eats pea pods
      hold(R, 0, 0, 0); lh(-0.005, 0.0, -0.22); stock(); const pod = std(0x2f6a34, 0.45, 0.1), leafM = std(0x4caf3a, 0.5, 0), gl = glow(0x8dff5a, 3);
      mesh(GEO.sphere, pod, 0, 0.105, -0.12, 0.05, 0.05, 0.2, par); for (const [x, y] of [[-0.028, 0.09], [0.028, 0.09], [0, 0.135]]) b(0.008, 0.008, 0.3, chrome, x, y, -0.42); mesh(GEO.sphere, gl, 0, 0.105, -0.58, 0.022, 0.022, 0.022, par); for (const z of [-0.36, -0.46]) ring(0.04, 0.004, gl, 0, 0.105, z);
      for (const sx of [-1, 1]) mesh(GEO.sphere, leafM, sx * 0.06, 0.13, 0.02, 0.05, 0.008, 0.09, par).rotation.z = sx * 0.6;
      b(0.066, 0.046, 0.01, dark, 0, 0.174, -0.016).rotation.x = -0.5; b(0.056, 0.036, 0.008, gl, 0, 0.176, -0.021).rotation.x = -0.5;
      mag(0, 0.05, -0.3, () => { mesh(GEO.sphere, leafM, 0, 0, 0, 0.022, 0.026, 0.1, par); for (let i = 0; i < 4; i++) mesh(GEO.sphere, gl, 0, 0.012, -0.06 + i * 0.04, 0.014, 0.014, 0.014, par); }, { from: [-0.08, -0.2, 0.02], tilt: [0.1, 0.25, 0.22] });
    }
    if (w === 'coil') { // Curly Fry Coil: a curly fry wound round the barrel, powered by a potato battery
      hold(R, 0, 0, 0); lh(-0.005, 0.02, -0.26); stock(); const fry2 = glossy(0xf2c84a, { emissive: new T.Color(0x5a3a00) });
      b(0.06, 0.08, 0.26, metal, 0, 0.1, -0.06); cz(0.012, 0.012, 0.5, chrome, 0, 0.1, -0.44); b(0.03, 0.09, 0.035, dark, 0, 0.01, -0.26);
      const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283 * 6; pts.push(new T.Vector3(Math.cos(a) * 0.042, 0.1 + Math.sin(a) * 0.042, -0.22 - i / 60 * 0.42)); } par.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 150, 0.011, 6), fry2));
      for (const sx of [-1, 1]) { mesh(GEO.sphere, glow(0xffe27a, 4), sx * 0.02, 0.1, -0.7, 0.012, 0.012, 0.012, par); cz(0.018, 0.018, 0.1, std(0x2a6fd6, 0.3, 0.6), sx * 0.045, 0.085, -0.05); }
      mag(0, 0.172, -0.06, () => { mesh(GEO.sphere, spudM, 0, 0, 0, 0.034, 0.03, 0.05, par); b(0.006, 0.05, 0.006, std(0xc87533, 0.3, 1), 0, 0.03, -0.02); b(0.006, 0.05, 0.006, steel, 0, 0.03, 0.02); mesh(GEO.sphere, glow(0xffe27a, 3), 0, 0.058, -0.02, 0.008, 0.008, 0.008, par); }, { from: [-0.1, 0.14, 0.04], tilt: [0.14, 0.1, -0.3], top: true });
    }
    if (w === 'mortar') { // Spud Mortar: you drop a foil-wrapped potato down the muzzle
      hold(R, 0, 0, 0); lh(-0.005, 0.0, -0.36); stock();
      cz(0.08, 0.08, 0.5, white, 0, 0.12, -0.2); cz(0.09, 0.09, 0.03, chrome, 0, 0.12, -0.45); cz(0.086, 0.086, 0.04, org, 0, 0.12, -0.3); cz(0.086, 0.086, 0.04, org, 0, 0.12, -0.05); b(0.03, 0.09, 0.035, dark, 0, 0.0, -0.36); b(0.012, 0.05, 0.012, dark, 0.07, 0.2, -0.1);
      mag(0, 0.12, -0.44, () => { mesh(GEO.sphere, foil, 0, 0, 0, 0.066, 0.06, 0.08, par); mesh(GEO.sphere, spudM, 0, 0.012, -0.03, 0.045, 0.045, 0.06, par); }, { from: [0, 0.1, -0.3], tilt: [-0.1, 0.12, -0.2], noToss: true, hideEmpty: true, top: true });
    }
    if (w === 'gatling') { // Mash-ine Gun: six spinning barrels fed from a box of tots
      hold(R, 0, 0, 0); lh(-0.005, -0.01, -0.4); stock();
      b(0.1, 0.11, 0.3, metal, 0, 0.11, -0.08); b(0.03, 0.09, 0.035, dark, 0, 0.0, -0.4); b(0.02, 0.02, 0.2, dark, 0, 0.21, -0.08); for (const z of [-0.16, 0]) b(0.02, 0.05, 0.02, dark, 0, 0.185, z);
      const sp = new T.Group(), p0 = par; sp.position.set(0, 0.11, 0); par.add(sp); par = sp; for (let q = 0; q < 6; q++) cz(0.012, 0.012, 0.5, steel, Math.cos(q / 6 * 6.283) * 0.032, Math.sin(q / 6 * 6.283) * 0.032, -0.5); for (const z of [-0.3, -0.52, -0.74]) cz(0.052, 0.052, 0.02, chrome, 0, 0, z); par = p0; hands.spinPart = sp;
      const cover = b(0.09, 0.012, 0.2, chrome, 0, 0.172, -0.08);
      mag(-0.115, 0.08, -0.1, () => { b(0.1, 0.12, 0.15, red, 0, 0, 0); b(0.104, 0.02, 0.154, steel, 0, 0.05, 0); for (let i = 0; i < 5; i++) mesh(GEO.cylLo, std(0xd9962e, 0.7, 0), 0.03 + i * 0.022, 0.07 + Math.sin(i / 4 * 3.14) * 0.03, 0, 0.013, 0.05, 0.013, par).rotation.x = Math.PI / 2; }, { from: [-0.22, -0.16, 0], tilt: [0.05, -0.28, -0.22] }); bolt(cover, [0, 0.035, 0]);
    }
    if (w === 'micro') { // Microwave Cannon: half kitchen appliance, half radar dish; runs on glowing power cells
      hold(R, 0, 0, 0); lh(-0.005, 0.0, -0.3); stock();
      b(0.15, 0.1, 0.26, white, 0, 0.115, -0.1); b(0.004, 0.07, 0.14, new T.MeshBasicMaterial({ color: 0x120805 }), -0.077, 0.115, -0.13); for (let i = 0; i < 4; i++) b(0.006, 0.004, 0.12, glow(0xff8a2a, 2), -0.078, 0.092 + i * 0.016, -0.13); b(0.004, 0.07, 0.04, dark, -0.077, 0.115, -0.01);
      const dish = new T.Mesh(new T.ConeGeometry(0.1, 0.12, 22, 1, true), std(0xdfe6ee, 0.15, 1, { side: T.DoubleSide })); dish.rotation.x = Math.PI / 2; dish.position.set(0, 0.115, -0.3); par.add(dish);
      mesh(GEO.sphere, glow(0xff5a2a, 4), 0, 0.115, -0.28, 0.025, 0.025, 0.025, par); for (const z of [-0.236, -0.25]) ring(0.06, 0.008, steel, 0, 0.115, z); b(0.03, 0.09, 0.035, dark, 0, 0.0, -0.3); b(0.02, 0.02, 0.18, dark, -0.04, 0.2, -0.1); for (const z of [-0.18, -0.02]) b(0.02, 0.04, 0.02, dark, -0.04, 0.18, z);
      mag(0.04, 0.18, -0.1, () => { cz(0.026, 0.026, 0.13, glow(0xff8a2a, 2.2), 0, 0, 0); for (const z of [-0.07, 0.07]) cz(0.03, 0.03, 0.015, chrome, 0, 0, z); }, { from: [-0.1, 0.12, 0.1], tilt: [0.14, 0.1, -0.3], top: true });
    }
  }
  if (w === 'fists') { vm.add(L); R.rotation.set(0.3, 0.12, -0.35); L.position.set(-0.6, 0, 0.02); L.rotation.set(0.3, -0.12, 0.35); }
  if (w === 'fork') { // giant chrome fork
    hold(R, 0, 0, 0); tool.rotation.x = -0.75;
    cyy(0.017, 0.16, dark, 0, 0, 0); cyy(0.01, 0.34, chrome, 0, 0.24, 0); b(0.085, 0.05, 0.012, chrome, 0, 0.43, 0);
    for (const x of [-0.034, 0, 0.034]) mesh(new T.CylinderGeometry(0.002, 0.007, 0.17, 8), chrome, x, 0.54, 0, 1, 1, 1, tool);
  }
  if (w === 'katana') { // katana: polished blade, brass guard, wrapped grip
    hold(R, 0, 0, 0); tool.rotation.x = -0.5; const brass = std(0xc8a24a, 0.25, 1);
    cyy(0.019, 0.27, dark, 0, 0.02, 0); for (let i = 0; i < 7; i++) { const wr = b(0.043, 0.01, 0.043, std(0x8a1418, 0.6, 0), 0, -0.1 + i * 0.037, 0); wr.rotation.y = 0.785; wr.rotation.z = i % 2 ? 0.3 : -0.3; }
    cyy(0.024, 0.02, brass, 0, -0.125, 0); cyy(0.052, 0.012, brass, 0, 0.165, 0); cyy(0.024, 0.03, brass, 0, 0.186, 0);
    const bl = new T.Mesh(katanaGeo, katanaMat); bl.position.set(-0.012, 0.2, 0); tool.add(bl); hands.blade = bl;
    hands.bloodMat = new T.MeshStandardMaterial({ color: 0x6e050b, roughness: 0.12, transparent: true, opacity: 0, depthWrite: false }); const bb = new T.Mesh(katanaGeo, hands.bloodMat); bb.scale.set(1.04, 1, 1.6); bl.add(bb);
  }
  if (w === 'pan') { // frying pan
    hold(R, 0, 0, 0); tool.rotation.x = -0.75;
    cyy(0.018, 0.2, dark, 0, 0.02, 0); cyy(0.01, 0.1, chrome, 0, 0.17, 0);
    const pan = new T.Mesh(new T.CylinderGeometry(0.2, 0.17, 0.04, 32), std(0x161a22, 0.35, 0.85)); pan.rotation.x = Math.PI / 2; pan.position.set(0, 0.42, 0); tool.add(pan);
    const inn = new T.Mesh(new T.CylinderGeometry(0.175, 0.175, 0.01, 32), std(0x2a303c, 0.2, 0.9)); inn.rotation.x = Math.PI / 2; inn.position.set(0, 0.42, 0.018); tool.add(inn);
    ring(0.2, 0.008, chrome, 0, 0.42, 0.02);
  }
  if (w === 'pistol') { // ketchup pistol: brushed-metal body with a real ketchup bottle feeding it from the top
    hold(R, 0, 0, 0); lhand(-0.3, -0.3, 0.1);
    b(0.036, 0.12, 0.05, dark, 0, 0, 0).rotation.x = 0.2; b(0.044, 0.05, 0.25, steel, 0, 0.085, -0.08); b(0.05, 0.03, 0.2, metal, 0, 0.122, -0.06);
    cz(0.017, 0.017, 0.14, chrome, 0, 0.095, -0.26); cz(0.022, 0.022, 0.03, metal, 0, 0.095, -0.335); ring(0.03, 0.005, steel, 0, 0.04, -0.05).rotation.y = Math.PI / 2;
    cyy(0.03, 0.02, steel, 0, 0.145, -0.07); ring(0.03, 0.004, glow(0xff3322, 3), 0, 0.157, -0.07).rotation.x = Math.PI / 2;
    b(0.046, 0.006, 0.1, glow(0xff3322, 3), 0, 0.107, -0.2); b(0.01, 0.02, 0.01, glow(CYAN, 3), 0, 0.125, -0.3);
    bottle('k', 0.1, -0.2);
  }
  if (w === 'shotgun') { // mustard shotgun: twin steel barrels with a mustard bottle on top
    hold(R, 0, 0, 0); lhand(-0.005, 0.045, -0.42);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; b(0.056, 0.08, 0.3, steel, 0, 0.085, -0.08); b(0.046, 0.06, 0.1, dark, 0, 0.07, 0.1);
    for (const x of [-0.02, 0.02]) { cz(0.019, 0.019, 0.58, std(0x4a5466, 0.2, 1), x, 0.1, -0.48); cz(0.023, 0.023, 0.03, chrome, x, 0.1, -0.77); }
    cz(0.038, 0.038, 0.17, dark, 0, 0.062, -0.42); b(0.06, 0.02, 0.16, metal, 0, 0.13, -0.06);
    cyy(0.032, 0.02, steel, 0, 0.148, -0.07); ring(0.032, 0.004, glow(0xffc21a, 3), 0, 0.16, -0.07).rotation.x = Math.PI / 2;
    b(0.012, 0.006, 0.2, glow(0xffc21a, 3), 0, 0.123, -0.3);
    bottle('m', 0.1, -0.6);
  }
  if (w === 'flame') { // flamethrower
    hold(R, 0, 0, 0); lhand(-0.005, 0.02, -0.34); const org = glossy(0xff6a12);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; cz(0.04, 0.04, 0.46, metal, 0, 0.09, -0.16); cz(0.062, 0.062, 0.3, org, 0, -0.02, -0.22);
    cz(0.03, 0.052, 0.12, chrome, 0, 0.09, -0.45); for (const z of [-0.1, -0.2, -0.3]) ring(0.043, 0.006, chrome, 0, 0.09, z);
    mesh(GEO.sphere, glow(0x3ad0ff, 5), 0, 0.135, -0.5, 0.012, 0.012, 0.012, tool); b(0.03, 0.02, 0.2, glow(0xff6a12, 3), 0, 0.134, -0.12);
  }
  if (w === 'mg') { // two-handed machine gun
    hold(R, 0, 0, 0); lhand(-0.005, 0.0, -0.44);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; b(0.09, 0.12, 0.44, metal, 0, 0.1, -0.12); b(0.03, 0.09, 0.035, dark, 0, 0.0, -0.44);
    cz(0.036, 0.036, 0.46, std(0x0e131c, 0.3, 0.95), 0, 0.1, -0.56); for (const z of [-0.4, -0.5, -0.6, -0.7]) ring(0.039, 0.006, chrome, 0, 0.1, z);
    cz(0.046, 0.046, 0.07, chrome, 0, 0.1, -0.82);
    const drum = mesh(GEO.cyl, std(0x24492a, 0.35, 0.7), -0.09, 0.05, -0.14, 0.085, 0.07, 0.085, tool); drum.rotation.z = Math.PI / 2;
    b(0.03, 0.02, 0.3, dark, 0, 0.17, -0.1); b(0.094, 0.01, 0.26, glow(CYAN, 3), 0, 0.125, -0.12); b(0.01, 0.03, 0.01, glow(0xff2d5e, 3), 0, 0.195, -0.22);
  }
  if (w === 'smg') { // sriracha SMG
    hold(R, 0, 0, 0); lhand(-0.005, 0.02, -0.3);
    b(0.036, 0.12, 0.05, dark, 0, 0, 0).rotation.x = 0.2; b(0.05, 0.07, 0.34, metal, 0, 0.09, -0.1); b(0.03, 0.1, 0.035, dark, 0, 0.01, -0.3);
    cz(0.024, 0.024, 0.2, std(0x0e131c, 0.3, 0.95), 0, 0.095, -0.36); for (const z of [-0.3, -0.36, -0.42]) ring(0.027, 0.004, chrome, 0, 0.095, z); cz(0.03, 0.03, 0.03, chrome, 0, 0.095, -0.47);
    b(0.03, 0.15, 0.05, steel, 0, -0.01, -0.17).rotation.x = -0.15; cyy(0.03, 0.02, steel, 0, 0.135, -0.06); b(0.052, 0.006, 0.2, glow(0xff5a22, 3), 0, 0.127, -0.16);
    bottle('s', 0.095, -0.28);
  }
  if (w === 'rifle') { // relish rifle: long barrel and a scope
    hold(R, 0, 0, 0); lhand(-0.005, 0.03, -0.4);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; b(0.05, 0.07, 0.4, steel, 0, 0.085, -0.1); b(0.045, 0.07, 0.12, dark, 0, 0.065, 0.12);
    cz(0.014, 0.014, 0.7, std(0x2a3344, 0.2, 1), 0, 0.095, -0.62); cz(0.022, 0.022, 0.08, chrome, 0, 0.095, -0.96); b(0.04, 0.05, 0.2, dark, 0, 0.06, -0.4);
    cz(0.022, 0.022, 0.2, metal, 0, 0.15, -0.27); ring(0.022, 0.004, glow(0x6dff5a, 3), 0, 0.15, -0.37); b(0.012, 0.006, 0.3, glow(0x6dff5a, 3), 0, 0.123, -0.52);
    cyy(0.03, 0.02, steel, 0, 0.135, -0.03); bottle('r', 0.095, -0.82);
  }
  if (w === 'meatball') { // meatball launcher
    hold(R, 0, 0, 0); lhand(-0.005, 0.0, -0.36);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; cz(0.075, 0.075, 0.5, metal, 0, 0.11, -0.2); cz(0.085, 0.1, 0.1, chrome, 0, 0.11, -0.48); b(0.03, 0.09, 0.035, dark, 0, 0.0, -0.36);
    for (const z of [-0.05, -0.2, -0.35]) ring(0.078, 0.006, glow(0xff8a3a, 3), 0, 0.11, z);
    mesh(GEO.sphere, std(0x6a3a22, 0.6, 0), 0, 0.11, -0.5, 0.07, 0.07, 0.07, tool); mesh(GEO.cyl, std(0x3a2a1a, 0.4, 0.6), 0, 0.02, -0.14, 0.07, 0.08, 0.07, tool);
  }
  if (w === 'laser') { // hot sauce laser
    hold(R, 0, 0, 0); lhand(-0.005, 0.02, -0.34);
    b(0.036, 0.11, 0.045, dark, 0, 0, 0).rotation.x = 0.2; b(0.07, 0.09, 0.4, metal, 0, 0.09, -0.12); b(0.03, 0.09, 0.035, dark, 0, 0.01, -0.34);
    for (const [x, y] of [[-0.03, 0.06], [0.03, 0.06], [0, 0.13]]) b(0.012, 0.012, 0.32, chrome, x, y, -0.46);
    mesh(GEO.sphere, glow(0xff7a1a, 5), 0, 0.09, -0.6, 0.022, 0.022, 0.022, tool); for (const z of [-0.36, -0.46, -0.56]) ring(0.045, 0.004, glow(0xff7a1a, 3), 0, 0.09, z);
    cyy(0.03, 0.02, steel, 0, 0.145, -0.06); bottle('h', 0.09, -0.4);
  }
  P.ammo = P.ammoBy[P.wsel] ?? (W.mag || 0); P.reload = 0;
}
function hurtPlayer(dmg) {
  if (G.deadT > 0 || G.inBreak || G.cine || dmg <= 0 || (DEBUG && params.has('god'))) return;
  if (FRY) { dmg = fryGuard(dmg); if (dmg <= 0) return; }
  P.hp -= dmg; SFX.hurt(); $('hurt').style.opacity = 1; setTimeout(() => { $('hurt').style.opacity = 0; }, 150);
  if (P.hp <= 0) { P.hp = 0; G.deadT = 3; SFX.die(); showMsg('YOU GOT HOT-DOGGED', 2.8); input.fireM = false; }
}
function look(dx, dy) { P.yaw -= dx; P.pitch = clamp(P.pitch - dy, -1.5, 1.5); }
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
function updatePlayer(dt) {
  if (keys.ArrowLeft) P.yaw += 2.2 * dt; if (keys.ArrowRight) P.yaw -= 2.2 * dt;
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
  let mz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
  let l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  P.dashCd -= dt; P.bombCd -= dt;
  if (P.dashT > 0) { P.dashT -= dt; if (l < 0.1) { mx = 0; mz = 1; l = 1; } else { mx /= l; mz /= l; } if (Math.random() < 0.7) spark(P.x, P.y + 0.8, P.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), CYAN, 0.3, 0.1, 0); }
  const run = (keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.97) && l > 0.1 && P.stam > 0 && !P.tired;
  if (run) { P.stam = Math.max(0, P.stam - 24 * dt); P.stamWait = 0.7; if (P.stam <= 0) P.tired = true; }
  else { if ((P.stamWait -= dt) <= 0) P.stam = Math.min(100, P.stam + 24 * dt); if (P.stam > 30) P.tired = false; }
  const fov = run ? 83 : 75; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = lerp(camera.fov, fov, dt * 7); camera.updateProjectionMatrix(); }
  if (run && P.ground) P.bob += dt * 5;
  const sin = Math.sin(P.yaw), cos = Math.cos(P.yaw), sp = (P.dashT > 0 ? 30 : run ? 13.5 : 8.5) * (1 + 0.06 * FU('fbutter') + 0.05 * CARD('feet'));
  const nx = P.x + (-sin * mz + cos * mx) * sp * dt, nz = P.z + (-cos * mz - sin * mx) * sp * dt;
  const stuck = blocked(P.x, P.z, P.y), curG = groundAt(P.x, P.z, P.y), rail = (x, z) => curG > 3.2 && P.y - curG < 1.6 && groundAt(x, z, P.y) < curG - 1.2;   // railings are solid: a normal jump will not clear them
  if ((stuck || !blocked(nx, P.z, P.y)) && !rail(nx, P.z)) P.x = nx;
  if ((stuck || !blocked(P.x, nz, P.y)) && !rail(P.x, nz)) P.z = nz;
  for (const [px, pz, pr] of PILLARS) {
    const ax = P.x - px, az = P.z - pz, a = Math.hypot(ax, az), min = pr + 0.45;
    if (a < min && a > 0.001) { P.x = px + ax / a * min; P.z = pz + az / a * min; }
  }
  if (shieldUp() && P.y < BAL_H - 1) zonePush(P, 0.5);
  if (P.y < 1.2) pitPush(P, 0.5);
  P.x = clamp(P.x, -HX + 0.6, HX - 0.6); P.z = clamp(P.z, -HZ + 0.5, HZ - 0.5);
  // jumping, double jump, jetpack
  const jump = input.jump, pressed = jump && !P.prevJump; P.prevJump = jump;
  if (pressed) {
    if (P.ground) { P.vy = 8.5; P.ground = false; SFX.jump(); }
    else if (U.moves >= 1 && !P.dj) { P.vy = 8.5; P.dj = true; SFX.jump(); puff(P.x, P.y, P.z, CYAN, 6, 2, 0.3, 0.1); }
  }
  if (!P.ground && jump && U.moves >= 3 && P.fuel > 0 && P.vy < 3 && (P.dj || U.moves < 1)) {
    P.vy = Math.min(7, P.vy + 45 * dt); P.fuel -= dt;
    if (Math.random() < 0.5) { spark(P.x, P.y, P.z, rand(-1, 1), -5, rand(-1, 1), Math.random() < 0.5 ? CYAN : BLUE, 0.4, 0.16, 0); SFX.jet(); }
  }
  const gy = groundAt(P.x, P.z, P.y) - (BRK.on && P.y < 0.3 && inOil(P.x, P.z) ? 0.5 : 0);   // wading in an oil pit
  P.vy -= (FRY && G.special === 'grav' && !G.inBreak ? 10 : 25) * dt; let ny = P.y + P.vy * dt;
  for (const s of SURF) if (!s.solid && inSurf(s, P.x, P.z)) { // bump your head under the balcony
    const bot = surfH(s, P.x) - 0.35;
    if (P.y + 1.8 <= bot + 0.01 && ny + 1.8 > bot) { ny = bot - 1.8; P.vy = Math.min(P.vy, 0); }
  }
  if (ny > WALL_H - 2) { ny = WALL_H - 2; P.vy = Math.min(P.vy, 0); }
  if (ny <= gy || (P.ground && P.vy <= 0 && ny - gy < 0.5)) { ny = gy; P.vy = 0; P.ground = true; P.dj = false; } else P.ground = false;
  P.y = ny;
  if (P.ground) P.fuel = Math.min(5, P.fuel + 2.5 * dt);
  if (l > 0.1 && P.ground) P.bob += dt * 10;
  camera.position.set(P.x, P.y + 1.7 + Math.sin(P.bob) * 0.04, P.z);
  P.rk *= Math.exp(-11 * dt); camera.rotation.set(clamp(P.pitch + P.rk, -1.55, 1.55), P.yaw + P.rk * 0.25 * P.side, 0);
  // what's in your hands
  const W = WEAPONS[P.wsel], melee = W.kind === 'melee';
  P.kick = Math.max(0, P.kick - dt * 8);
  const k = P.kick, sw = Math.sin(P.bob) * 0.012, sw2 = Math.cos(P.bob * 0.5) * 0.008;
  const sucking = isSucking(), useSucker = P.sucker;
  vm.visible = !useSucker; suckVM.visible = useSucker;
  if (useSucker) {
    P.gulp = Math.max(0, P.gulp - dt * 3.4); const gq = 1 - P.gulp, bz = lerp(suck.tip + 0.12, suck.zB, gq), on = P.gulp > 0;   // a lump travels down the tube when something goes in
    const pw = suck.pw = lerp(suck.pw || 0, sucking ? 1 : 0, dt * (sucking ? 6 : 10));   // the motor spins up and winds down
    suck.vortex.visible = pw > 0.04; suck.vortex.material.uniforms.op.value = pw; suck.vortex.rotation.y += dt * 9 * pw;
    suckVM.position.set(0.2 + sw2 + (sucking ? rand(-0.003, 0.003) : 0), -0.27 + sw + (on || sucking ? rand(-0.004, 0.004) : 0), -0.5 + k * 0.1 + (on ? Math.sin(gq * Math.PI) * 0.025 : 0)); suckVM.rotation.set(k * 0.12, 0, 0);
    suck.bulge.visible = on; if (on) { const sw3 = 1 + Math.sin(gq * Math.PI) * 0.3; suck.bulge.position.z = bz; suck.bulge.scale.set(suck.r * 1.65 * sw3, suck.r * 1.65 * sw3, 0.1); }
    for (const r of suck.rings) { if (r.userData.spin) { r.visible = pw > 0.04; r.scale.setScalar(0.3 + 0.7 * pw); r.rotation.z += dt * 6 * r.userData.spin * pw; continue; } const near = on ? Math.max(0, 1 - Math.abs(r.position.z - bz) / 0.09) : 0; r.scale.setScalar(1 + near * 0.55 + (sucking ? 0.22 * Math.max(0, Math.sin(G.time * 22 + r.position.z * 26)) : 0)); }
    const fill = P.carry.length / VAC_CAP[U.vac], shown = P.carry.length ? Math.max(1, Math.ceil(fill * suck.tank.length)) : 0;
    suck.tank.forEach((m, q) => { m.visible = q < shown; if (!m.visible) return; const it = P.carry[Math.max(0, P.carry.length - 1 - q)]; m.material.color.setHex(it.gold ? 0xffc21a : it.silver ? 0xe3eaf2 : it.k ? 0xc9d2dc : it.col); m.rotation.y += dt * (0.5 + pw * 10) * (q % 2 ? 1 : -1); m.position.x = m.userData.x + Math.sin(G.time * 33 + q * 2) * 0.004 * (pw + (on ? 1.5 : 0)); });
    suck.leds.forEach((l, q) => { l.visible = fill > q / 5 + 0.001; });
    let nd = 0; for (const it of P.carry) if (!it.k) nd++; const ck = nd + '|' + P.carry.length + '|' + (fill >= 1);
    if (ck !== suck.ck) { suck.ck = ck; drawCount(nd, P.carry.length - nd, fill >= 1); }
    if (pw > 0.5 && Math.random() < 0.35) { v2.set(rand(-0.03, 0.03), 0.1, 0.12); suckVM.localToWorld(v2); drop(v2.x, v2.y, v2.z, -fwd.x * 2 + rand(-0.5, 0.5), rand(0.3, 1.2), -fwd.z * 2 + rand(-0.5, 0.5), 0x8794a6, 0.5, rand(0.02, 0.04), -1, 0); }   // exhaust out the back
    if (sucking) { // air, dust and grit spiralling into the nozzle
      camera.getWorldDirection(fwd); v1.set(0, 0.1, suck.tip); suckVM.localToWorld(v1);
      const e = camera.matrixWorld.elements;
      for (let q = 0; q < 2; q++) {
        const r = rand(1.2, 4.5), a = rand(6.28), rho = r * rand(0.15, 0.5), ca = Math.cos(a) * rho, sa = Math.sin(a) * rho;
        const sx = v1.x + fwd.x * r + e[0] * ca + e[4] * sa, sy = v1.y + fwd.y * r + e[1] * ca + e[5] * sa, sz = v1.z + fwd.z * r + e[2] * ca + e[6] * sa, tw = 5;
        spark(sx, sy, sz, (v1.x - sx) * 3.6 + (e[0] * -sa + e[4] * ca) * tw / rho * 0.25, (v1.y - sy) * 3.6 + (e[1] * -sa + e[5] * ca) * tw / rho * 0.25, (v1.z - sz) * 3.6 + (e[2] * -sa + e[6] * ca) * tw / rho * 0.25, q ? 0xffffff : CYAN, 0.28, q ? 0.025 : 0.05, 0);
      }
      for (const c of chunks) { const dx = v1.x - c.x, dy = v1.y - c.y, dz = v1.z - c.z, dd = Math.hypot(dx, dy, dz); if (dd > 5.5 || -(dx * fwd.x + dy * fwd.y + dz * fwd.z) / dd < 0.55) continue; c.rest = false; c.vx = dx / dd * 10; c.vy = dy / dd * 10; c.vz = dz / dd * 10; if (dd < 0.6) c.life = 0; }   // loose bits go up the nozzle too
      const fy = groundAt(P.x + fwd.x * 2.5, P.z + fwd.z * 2.5, P.y) + 0.05;   // and it lifts dust off the floor in front of you
      if (Math.random() < 0.5) { const gx = P.x + fwd.x * rand(1.5, 4) + rand(-1, 1), gz = P.z + fwd.z * rand(1.5, 4) + rand(-1, 1); drop(gx, fy, gz, (v1.x - gx) * 2.2, (v1.y - fy) * 2.2 + 1, (v1.z - gz) * 2.2, 0x6a7686, 0.42, rand(0.02, 0.04), -2, 0); }
      if (Math.random() < 0.2) SFX.suck();
    }
  } else if (W.id === 'fists') { // alternate punches
    vm.position.set(0.3 + sw2, -0.3 + sw, -0.5); vm.rotation.set(0, 0, 0);
    hands.R.position.set(0, 0, P.side > 0 ? -k * 0.4 : 0); hands.L.position.set(-0.6, 0, 0.02 + (P.side < 0 ? -k * 0.4 : 0));
  } else if (W.id === 'katana') { // a wide slash across the screen, from alternate sides
    P.slashT = Math.max(0, (P.slashT || 0) - dt); const on = P.slashT > 0, p = 1 - P.slashT / 0.3, sd = P.slashDir || 1;
    const c = on ? Math.sin(Math.min(1, p / 0.42) * Math.PI / 2) : 0, r = on ? smooth((p - 0.5) / 0.5) : 1, arc = Math.sin(c * Math.PI) * (1 - r);
    vm.position.set(lerp(lerp(0.2 + 0.22 * sd, 0.2 - 0.36 * sd, c), 0.3, r) + sw2, -0.36 + sw + 0.12 * arc, -0.5 - 0.24 * arc);
    vm.rotation.set(-0.3 * arc, 0, lerp(lerp(-1.3 * sd, 1.85 * sd, c), 0.2, r));
    P.bladeBlood = Math.max(0, (P.bladeBlood || 0) - dt * 0.035); if (hands.bloodMat) hands.bloodMat.opacity = P.bladeBlood;
    if (P.bladeBlood > 0.15 && Math.random() < dt * 6 && hands.blade) { v1.set(0.03, rand(0.2, 0.9), 0); hands.blade.localToWorld(v1); drop(v1.x, v1.y, v1.z, rand(-0.3, 0.3), -0.5, rand(-0.3, 0.3), BLOOD(), 1.2, 0.035, 15, 1); }   // it drips
    slashFx.visible = slashFx.material.opacity > 0.02; slashFx.material.opacity = Math.max(0, slashFx.material.opacity - dt * 4.5);
  } else if (W.stab) { // a proper jab: draw back, level the point, drive the whole arm forward, hold, recover (it sticks for a moment when it lands)
    P.stuck = Math.max(0, (P.stuck || 0) - dt); P.stabT = Math.max(0, (P.stabT || 0) - dt); let lv = 0, th = 0; if (DEBUG && params.has('stab')) { P.stabD = 0.36; P.stabT = 0.36 * (1 - +params.get('stab')); }
    if (P.stabT > 0) { const p = 1 - P.stabT / P.stabD;
      if (p < 0.16) { const e = smooth(p / 0.16); lv = e; th = -0.25 * e; } else if (p < 0.38) { lv = 1; th = lerp(-0.25, 1, 1 - Math.pow(1 - (p - 0.16) / 0.22, 3)); } else if (p < 0.62) { lv = 1; th = 1; } else { const e = smooth((p - 0.62) / 0.38); lv = 1 - e; th = 1 - e; } }
    if (P.stuck > 0) { lv = 1; th = Math.max(th, 0.92); }
    vm.position.set(0.3 - lv * 0.1 - Math.max(0, th) * 0.1 + sw2, -0.3 + sw + lv * 0.03, -0.5 - th * 0.5 + (P.stuck > 0 ? rand(-0.006, 0.006) : 0)); vm.rotation.set(-lv * 0.08, lv * 0.12, 0);
    hands.tool.rotation.x = -0.75 - lv * 0.6;   // the wrist snaps the point level
  } else if (melee) {
    vm.position.set(0.3 + sw2, -0.3 + sw - k * 0.05, -0.5 - k * 0.2); vm.rotation.set(-k * 0.9, k * 0.25, 0);
  } else if (hands.bottle) { // bottle guns: the empty pops off the front and a fresh one gets pushed on
    const p = P.reload > 0 ? 1 - P.reload / P.reloadMax : 1, bt = hands.bottle, L = hands.L;
    let ox = 0, oy = 0, oz = 0, grip = 0; bt.visible = p >= 0.4;
    if (p < 0.4) { const e = smooth(p / 0.3); L.position.set(lerp(hands.Lx, -0.32, e), lerp(hands.Ly, -0.55, e), lerp(hands.Lz, 0.1, e)); }   // reach down for a new bottle
    else {
      if (p < 0.82) { const e = smooth((p - 0.4) / 0.42); ox = -0.3 * (1 - e); oy = -0.5 * (1 - e); oz = lerp(0.1, -0.14, e); grip = 1; }      // bring it up in front of the gun
      else if (p < 1) { const e = (p - 0.82) / 0.18; oz = -0.14 * (1 - Math.min(1, e / 0.6)); grip = 1 - Math.max(0, (e - 0.6) / 0.4); if (e > 0.6 && !P.seated) { P.seated = true; SFX.click(); P.kick = 0.4; } }   // shove it home
      L.position.set(lerp(hands.Lx, ox, grip), lerp(hands.Ly, hands.by + oy - 0.06, grip), lerp(hands.Lz, hands.bz + oz + 0.1, grip));
    }
    bt.position.set(ox, hands.by + oy, hands.bz + oz); bt.rotation.set(-Math.PI / 2 + ox * 1.2, 0, ox * 1.5);
    const tilt = p < 1 ? Math.sin(p * Math.PI) : 0;
    vm.position.set(0.24 + sw2 - tilt * 0.03, -0.3 + sw + tilt * 0.02, -0.48 + k * 0.07); vm.rotation.set(k * 0.1 + tilt * 0.08, tilt * 0.18, tilt * 0.14);
  } else if (hands.rl) { // fry factory guns: the left hand really does load every one of them
    if (DEBUG && params.has('rp')) { P.reloadMax = P.reloadMax || 2; P.reload = P.reloadMax * (1 - +params.get('rp')); }
    const r = hands.rl, p = P.reload > 0 ? 1 - P.reload / P.reloadMax : 1, L = hands.L, m = r.mag, S = r.seat, HO = r.top ? [-0.085, -0.02, 0.01] : [-0.03, -0.055, 0.035], FX = -0.3, FY = -0.62, FZ = 0.12;
    const carry = (x, y, z) => { m.position.set(x, y, z); L.position.set(x + HO[0], y + HO[1], z + HO[2]); };
    let tilt = 0;
    if (hands.spinPart) hands.spinPart.rotation.z += dt * 42 * (P.spin || 0);
    if (r.style === 'six') r.part.rotation.z += ((P.cylT || 0) - r.part.rotation.z) * Math.min(1, dt * 20);
    if (p >= 1) { m.visible = r.style !== 'six' && (!r.hideEmpty || P.ammo > 0); m.position.set(S[0], S[1], S[2]); m.rotation.set(0, 0, 0); L.position.set(hands.Lx, hands.Ly, hands.Lz); if (r.bolt) r.bolt.position.copy(r.bolt0); if (r.part) r.part.position.copy(r.part0); }
    else if (r.style === 'six') { // the cylinder swings out, the six spent ones shoot out the back, a ring of six fresh potatoes is slammed in, and it flicks shut with a spin
      const open = smooth(p / 0.12) * (1 - smooth((p - 0.86) / 0.08)), az = S[2] + 0.17; tilt = open; r.part.position.set(r.part0.x - 0.07 * open, r.part0.y, r.part0.z);
      if (p > 0.13 && !P.seated) { P.seated = true; SFX.pop(); SFX.click(); P.kick = 0.55; camera.getWorldDirection(fwd); v1.set(S[0], S[1], S[2] + 0.02); vm.localToWorld(v1);
        for (let q = 0; q < 6; q++) { const g = new T.Mesh(GEO.ball, huskMat); g.scale.set(0.016, 0.016, 0.024); g.position.copy(v1); scene.add(g); junk.push({ g, vx: -fwd.x * rand(2, 4) + rand(-1.2, 1.2), vy: rand(1.5, 3.5), vz: -fwd.z * rand(2, 4) + rand(-1.2, 1.2), life: 9, w: rand(8, 16), rest: false }); }
        while (junk.length > 20) { scene.remove(junk[0].g); junk.shift(); } }
      if (p < 0.3) { m.visible = false; const e = smooth(p / 0.26); L.position.set(lerp(hands.Lx, FX, e), lerp(hands.Ly, FY, e), lerp(hands.Lz, FZ, e)); }
      else if (p < 0.62) { m.visible = true; const e = smooth((p - 0.3) / 0.32); carry(lerp(FX, S[0], e), lerp(FY, S[1], e), lerp(FZ, az, e)); m.rotation.set((1 - e) * 1.2, 0, (1 - e) * 0.8); }
      else if (p < 0.72) { const e = (p - 0.62) / 0.1; carry(S[0], S[1], lerp(az, S[2], e * e)); m.rotation.set(0, 0, 0); if (e > 0.8 && P.sixI !== 1) { P.sixI = 1; SFX.click(); SFX.thump(); P.kick = 0.5; } }
      else { m.visible = false; const e = smooth((p - 0.72) / 0.2); L.position.set(lerp(S[0] + HO[0], hands.Lx, e), lerp(S[1] + HO[1], hands.Ly, e), lerp(S[2] + HO[2], hands.Lz, e)); if (p > 0.88 && !P.racked) { P.racked = true; SFX.click(); P.kick = 0.6; P.cylT = (P.cylT || 0) + Math.PI * 2; } }
    } else {
      tilt = smooth(p / 0.12) * (1 - smooth((p - 0.88) / 0.12)); const F = r.from, ax = S[0] + F[0], ay = S[1] + F[1], az = S[2] + F[2];
      if (p < 0.3) { m.visible = false; const e = smooth(p / 0.26); L.position.set(lerp(hands.Lx, FX, e), lerp(hands.Ly, FY, e), lerp(hands.Lz, FZ, e)); }                                             // the hand drops away for a fresh one
      else if (p < 0.62) { m.visible = true; const e = smooth((p - 0.3) / 0.32); carry(lerp(FX, ax, e), lerp(FY, ay, e), lerp(FZ, az, e)); m.rotation.set((1 - e) * 1.2, 0, (1 - e) * 0.8); }           // brings it up to the gun
      else if (p < 0.72) { const e = (p - 0.62) / 0.1, q = e * e; carry(lerp(ax, S[0], q), lerp(ay, S[1], q), lerp(az, S[2], q)); m.rotation.set(0, 0, 0); if (e > 0.85 && !P.seated) { P.seated = true; SFX.click(); SFX.thump(); P.kick = 0.5; } }   // and shoves it home
      else { m.position.set(S[0], S[1], S[2]); m.rotation.set(0, 0, 0); const e = (p - 0.72) / 0.28;
        if (r.bolt) { // then racks the bolt, pump or cover
          const B = r.boltDir, q = e < 0.3 ? 0 : e < 0.5 ? smooth((e - 0.3) / 0.2) : 1 - smooth((e - 0.5) / 0.1), bx = r.bolt0.x + B[0] * q, by = r.bolt0.y + B[1] * q, bz = r.bolt0.z + B[2] * q; r.bolt.position.set(bx, by, bz);
          const hx = bx + r.boff[0] + HO[0], hy = by + r.boff[1] + HO[1] + 0.03, hz = bz + r.boff[2] + HO[2];
          if (e < 0.3) { const u = smooth(e / 0.3); L.position.set(lerp(S[0] + HO[0], hx, u), lerp(S[1] + HO[1], hy, u), lerp(S[2] + HO[2], hz, u)); } else if (e < 0.62) L.position.set(hx, hy, hz); else { const u = smooth((e - 0.62) / 0.38); L.position.set(lerp(hx, hands.Lx, u), lerp(hy, hands.Ly, u), lerp(hz, hands.Lz, u)); }
          if (e > 0.5 && !P.racked) { P.racked = true; SFX.click(); P.kick = 0.55; }
        } else { const u = smooth(e / 0.6); L.position.set(lerp(S[0] + HO[0], hands.Lx, u), lerp(S[1] + HO[1], hands.Ly, u), lerp(S[2] + HO[2], hands.Lz, u)); if (e > 0.25 && !P.racked) { P.racked = true; SFX.click(); P.kick = 0.4; } }
      }
    }
    L.rotation.x = 0.22 + (r.top ? 0.5 * tilt : 0);   // loading from above: the forearm comes up from below, out of your eyeline
    const T3 = r.tilt; vm.position.set(0.24 + sw2 - tilt * 0.03, -0.3 + sw + tilt * (r.top ? -0.13 : 0.03), -0.48 + k * 0.07 - (r.top ? tilt * 0.1 : 0)); vm.rotation.set(k * 0.1 + tilt * T3[0], tilt * T3[1], tilt * T3[2]);
  } else {
    const rl = P.reload > 0 ? 0.3 : 0;
    vm.position.set(0.24 + sw2, -0.3 + sw - rl, -0.48 + k * 0.07); vm.rotation.set(k * 0.1 - rl * 2, 0, 0);
  }
  camera.updateMatrixWorld(true);
}
const junk = [], huskMat = std(0x6a4a2a, 0.8, 0); // empty bottles, magazines and spent potato skins thrown away on reload
function tossBottle() { // the empty bottle pops off the muzzle and clatters onto the floor
  const g = makeBottle(hands.kind, 1.55, true); camera.updateMatrixWorld(true); hands.bottle.getWorldPosition(g.position); hands.bottle.getWorldQuaternion(g.quaternion); scene.add(g);
  camera.getWorldDirection(fwd); const c = Math.cos(P.yaw), sn = Math.sin(P.yaw), side = rand(-1.2, 1.2);
  junk.push({ g, vx: fwd.x * 4.5 + c * side, vy: 3.2 + fwd.y * 3, vz: fwd.z * 4.5 - sn * side, life: 14, w: rand(6, 12), rest: false });
  if (junk.length > 14) { scene.remove(junk[0].g); junk.shift(); }
  SFX.pop(); P.kick = 0.8;
  for (let q = 0; q < 6; q++) drop(g.position.x, g.position.y, g.position.z, fwd.x * 3 + rand(-1.5, 1.5), rand(0.5, 3), fwd.z * 3 + rand(-1.5, 1.5), BOTTLE[hands.kind][0], 1, 0.035, 14, 0.4);
}
function updateJunk(dt) {
  for (let i = junk.length - 1; i >= 0; i--) {
    const j = junk[i], p = j.g.position; j.life -= dt;
    if (j.life <= 0) { scene.remove(j.g); junk.splice(i, 1); continue; }
    if (j.rest) continue;
    j.vy -= 18 * dt; p.x += j.vx * dt; p.y += j.vy * dt; p.z += j.vz * dt; j.g.rotation.x += j.w * dt; j.g.rotation.z += j.w * 0.5 * dt;
    const gy = groundAt(p.x, p.z, p.y + 0.3) + 0.05;
    if (p.y < gy) { p.y = gy; j.vy = -j.vy * 0.3; j.vx *= 0.5; j.vz *= 0.5; if (Math.abs(j.vy) < 1) { j.rest = true; j.g.rotation.set(Math.PI / 2, 0, rand(6.28)); } }
  }
}
const RECOIL = { sixer: 0.03, ak: 0.009, freezer: 0.028, seeker: 0.006, coil: 0.02, mortar: 0.03, gatling: 0.005, micro: 0.02, pistol: 0.011, smg: 0.005, shotgun: 0.028, rifle: 0.034, meatball: 0.026, mg: 0.006, laser: 0.0012 };   // just a little kick
const CHAR = new T.Color(0x0c0806);
function cook(o, mat, amt, x, y, z) { // scorch a sausage (alive or dead) toward black
  o.cook = Math.min(1, (o.cook || 0) + amt); if (!o.raw) o.raw = mat.color.clone();
  mat.color.copy(o.raw).lerp(CHAR, o.cook * 0.94); mat.roughness = lerp(0.34, 0.95, o.cook); if (mat.clearcoat !== undefined) mat.clearcoat = 0.9 * (1 - o.cook);
  if (Math.random() < 0.3) drop(x + rand(-0.2, 0.2), y, z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(1, 2.4), rand(-0.3, 0.3), 0x24262a, 1.1, rand(0.04, 0.08), -1.2, 0);   // smoke
}
function startReload() {
  const W = WEAPONS[P.wsel];
  if (!W.mag || P.reload > 0 || P.ammo >= W.mag) return;
  P.reload = P.reloadMax = W.reload * Math.pow(0.8, U.reload) * Math.pow(0.93, FU('fbutter')); P.seated = false; SFX.reload();
  if (hands.bottle && vm.visible) tossBottle();
  P.racked = false; P.sixI = -1;
  if (hands.rl && vm.visible && !hands.rl.noToss && hands.rl.style !== 'six') { // the empty one drops out and clatters on the floor
    const g = hands.rl.mag.clone(); g.visible = true; camera.updateMatrixWorld(true); hands.rl.mag.getWorldPosition(g.position); hands.rl.mag.getWorldQuaternion(g.quaternion); scene.add(g);
    const c = Math.cos(P.yaw), sn = Math.sin(P.yaw), side = rand(0.4, 1.4) * (hands.rl.seat[0] < -0.01 ? -1 : 1);
    junk.push({ g, vx: c * side, vy: 1.2, vz: -sn * side, life: 12, w: rand(5, 10), rest: false }); if (junk.length > 14) { scene.remove(junk[0].g); junk.shift(); }
    hands.rl.mag.visible = false;
  }
}
function rayDogs(ox, oy, oz, dx, dy, dz, range, assist) {
  let best = null, bt = range; const h2 = dx * dx + dz * dz;
  for (const d of dogs) {
    if (d.state === 'tube' || d.state === 'rise' || d.state === 'dying') continue;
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
    if (d.state === 'tube' || d.state === 'rise' || d.state === 'dying') continue;
    const by = d.y + d.off, tx = d.x - ex, ty = clamp(ey, by + 0.2, by + d.h) - ey, tz = d.z - ez, dist = Math.hypot(tx, ty, tz);
    if (dist > range + d.r) continue;
    if (dist > d.r + 0.5 && (tx * fwd.x + ty * fwd.y + tz * fwd.z) / dist < minDot) continue;
    out.push({ d, dist });
  }
  return out.sort((a, b) => a.dist - b.dist);
}
function eject() { // fire whatever is in the sucker gun: hot dogs for the shredder, cans for the portal
  const inZone = !shieldUp() && P.z > ZONE.z0 - 6 && Math.abs(P.x) < 12, want = inZone ? 1 : 0;
  const n = U.throw >= 5 ? 3 : U.throw >= 3 ? 2 : 1, spd = 12 + 4 * U.throw;
  camera.getWorldDirection(fwd);
  for (let q = 0; q < n && P.carry.length; q++) {
    let i = P.carry.length - 1; while (i >= 0 && P.carry[i].k !== want) i--;
    if (i < 0) i = P.carry.length - 1;
    const it = P.carry.splice(i, 1)[0], x = P.x + fwd.x * 0.8, y = P.y + 1.5 + fwd.y * 0.8, z = P.z + fwd.z * 0.8;
    const vx = fwd.x * spd + rand(-0.8, 0.8), vy = fwd.y * spd + 3 + rand(-0.5, 0.5), vz = fwd.z * spd + rand(-0.8, 0.8);
    if (it.k) spawnCan(x, y, z, vx, vy, vz, it.val, it.gold, true, it.silver);
    else { const c = it.c; Object.assign(c, { x, y, z, vx, vy, vz, rest: false, thrown: true, noGrab: 0.8, wx: rand(4, 9), wz: rand(-4, 4) }); c.g.position.set(x, y, z); addCorpse(c); }
  }
  SFX.throw_(); P.kick = 1; P.cd = 1 / (5 + 2 * U.throw);
}
function updateFire(dt) {
  const W = WEAPONS[P.wsel];
  P.cd -= dt; P.bloom = Math.max(0, (P.bloom || 0) - dt * 1.6); if (!input.fire || P.reload > 0 || P.sucker) P.spin = Math.max(0, (P.spin || 0) - dt * 0.9);
  if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) P.ammo = W.mag; }
  if (P.sucker) { if (input.alt && P.cd <= 0 && P.carry.length) eject(); return; }   // sucker gun: fire sucks, alt-fire blasts it back out
  if (!input.fire || P.cd > 0) return;
  if (W.kind !== 'melee') { if (P.reload > 0) return; if (P.ammo <= 0) { startReload(); return; } P.ammo--; }
  P.cd = W.cd || 1 / (W.rate * speedMult() * (W.spin ? 0.25 + 0.75 * (P.spin = Math.min(1, (P.spin || 0) + 0.05)) : 1)); P.kick = 1; if (W.id === 'sixer') P.cylT = (P.cylT || 0) + Math.PI / 3; if (W.stab) P.stabT = P.stabD = Math.min(0.36, P.cd * 0.96); P.side = -P.side; P.rk = Math.min(0.06, P.rk + (RECOIL[W.id] || 0));
  camera.getWorldDirection(fwd); hitPow = W.pow ?? P.wsel / 10; curW = W.id;
  const dmg = W.dmg * dmgMult();
  if (W.kind === 'melee') {
    const hits = coneDogs(W.range, W.arc).slice(0, W.multi);
    if (W.slice) { P.slashT = 0.3; P.slashDir = P.side; slashFx.material.opacity = 0.95; slashFx.scale.x = P.side; slashFx.rotation.z = rand(-0.3, 0.3) + P.side * 0.12; SFX.slash(); slicing = true; }
    if (hits.length) { if (W.slice) { SFX.cut(); for (const h of hits) slashHit(h.d, dmg); } else if (W.stab) for (const h of hits) forkHit(h.d, dmg); else { SFX.punch(); for (const h of hits) { puff(h.d.x, h.d.y + h.d.h * 0.6, h.d.z, 0xffffff, 3, 2, 0.25, 0.08); damageDog(h.d, dmg); } } }
    else if (W.slice) { const c = corpses.find(q => { const tx = q.x - P.x, ty = q.y - P.y - 1.4, tz = q.z - P.z, dd = Math.hypot(tx, ty, tz); return dd < W.range + 0.6 && (tx * fwd.x + ty * fwd.y + tz * fwd.z) / dd > 0.5; }); if (c) { if (!c.half && !c.gold && !c.silver && c.shred === undefined && (c.cuts = (c.cuts || 0) + 1) >= cutsNeeded()) sliceCorpse(c); else { SFX.cut(); hitCorpse(c, c.x, c.y, c.z, fwd.x, fwd.z); } } }
    else { const c = corpses.find(q => { const tx = q.x - P.x, ty = q.y - P.y - 1.4, tz = q.z - P.z, dd = Math.hypot(tx, ty, tz); return dd < W.range + 0.6 && (tx * fwd.x + ty * fwd.y + tz * fwd.z) / dd > 0.5; }); if (c) { SFX.punch(); hitCorpse(c, c.x, c.y, c.z, fwd.x, fwd.z); } else SFX.swing(); }
    slicing = false;
  } else if (W.kind === 'flame') {
    SFX.flame();
    v1.set(0, 0.09, -1.5); vm.localToWorld(v1);
    for (let k = 0; k < 3; k++) spark(v1.x, v1.y, v1.z, fwd.x * 14 + rand(-2, 2), fwd.y * 14 + rand(-2, 2), fwd.z * 14 + rand(-2, 2),
      [0xffd23c, 0xff7a12, 0xff2a12][k], 0.55, 0.2, -3);
    for (const h of coneDogs(W.range, 0.88)) { const d = h.d; damageDog(d, dmg); cook(d, d.mat, 0.07, d.x, d.y + d.h, d.z); }
    for (const c of corpses) { const tx = c.x - P.x, ty = c.y - P.y - 1.5, tz = c.z - P.z, dd = Math.hypot(tx, ty, tz); if (dd < W.range && (tx * fwd.x + ty * fwd.y + tz * fwd.z) / dd > 0.86) cook(c, c.mat, 0.1, c.x, c.y + 0.3, c.z); }
  } else if (W.kind === 'lob') {
    SFX.thump(); v1.set(0, 0.11, -0.7); vm.localToWorld(v1);
    const m = new T.Mesh(ballGeo, FRY ? foilBallMat : ballMat); scene.add(m);
    balls.push({ m, x: v1.x, y: v1.y, z: v1.z, vx: fwd.x * 26, vy: fwd.y * 26 + 4, vz: fwd.z * 26, dmg, R: W.radius, cluster: W.cluster || 0 });
    if (P.ammo <= 0) startReload();
  } else if (W.kind === 'wave') { // a cone of microwaves: everything in front of you cooks, and whatever it kills bursts
    SFX.zap(); tone('sawtooth', 95, 55, 0.3, 0.12); v1.set(0, 0.1, -0.75); vm.localToWorld(v1);
    for (let q = 0; q < 16; q++) spark(v1.x, v1.y, v1.z, fwd.x * rand(10, 24) + rand(-6, 6), fwd.y * rand(10, 24) + rand(-5, 5), fwd.z * rand(10, 24) + rand(-6, 6), q % 2 ? 0xff5a2a : 0xffb347, 0.32, 0.15, 0);
    let pops = 0;
    for (const h of coneDogs(W.range, 0.8)) { const d = h.d, bx = d.x, by = d.y + d.off + d.h * 0.5, bz = d.z; cook(d, d.mat, 0.14, d.x, d.y + d.h, d.z); damageDog(d, dmg); if (d.hp <= 0 && !d.boss && pops++ < 4) explode(bx, by, bz, 3, dmg * 0.4, 0xffb347); }
    for (const c of corpses) { const tx = c.x - P.x, ty = c.y - P.y - 1.5, tz = c.z - P.z, dd = Math.hypot(tx, ty, tz); if (dd < W.range && (tx * fwd.x + ty * fwd.y + tz * fwd.z) / dd > 0.8) cook(c, c.mat, 0.12, c.x, c.y + 0.3, c.z); }
    if (P.ammo <= 0) startReload();
  } else {
    if (W.kind !== 'beam' || Math.random() < 0.3) SFX[W.sfx]();
    if (hands.bottle) v1.set(0, hands.by, hands.bz - 0.31); else v1.set(0, 0.1, -0.9); vm.localToWorld(v1);
    if (W.sauce) for (let q = 0; q < 4; q++) drop(v1.x, v1.y, v1.z, fwd.x * rand(5, 12) + rand(-1.5, 1.5), fwd.y * rand(5, 12) + rand(-1, 2), fwd.z * rand(5, 12) + rand(-1.5, 1.5), W.sauce, 0.6, rand(0.02, 0.04), 12, 0.3);   // a spurt at the nozzle
    else spark(v1.x, v1.y, v1.z, 0, 0, 0, W.col, 0.06, 0.16, 0);
    const ox = camera.position.x, oy = camera.position.y, oz = camera.position.z, assist = (isTouch ? 1.8 : 1.15) * (W.seek || 1), spr = W.spread + (W.bloom ? (P.bloom = Math.min(1, (P.bloom || 0) + 0.09)) * 0.055 : 0);
    for (let k = 0; k < W.pellets; k++) {
      let dx = fwd.x + rand(-spr, spr), dy = fwd.y + rand(-spr, spr), dz = fwd.z + rand(-spr, spr);
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      if (W.sauce) { fireGlob(v1, dx, dy, dz, W, dmg); continue; }
      const reach = coverT(ox, oy, oz, dx, dy, dz, W.range), hits = rayDogsAll(ox, oy, oz, dx, dy, dz, reach, assist).slice(0, W.pierce || 1);
      const t = hits.length && !W.pierce ? hits[0].t : Math.min(reach, 60);
      v2.set(ox + dx * t, oy + dy * t, oz + dz * t);
      if (W.seek && hits.length) { const d0 = hits[0].d; v2.set(d0.x, d0.y + d0.off + d0.h * 0.6, d0.z); }   // the seed bends to its target
      if (SLUG[W.id]) fireSlug(W.id, v1, v2); else
      if (k < 3) tracer(v1, v2, W.sauce || W.col, W.sauce ? 0.055 : 0.03, W.sauce ? 1.5 : 5);
      for (const h of hits) { const qx = ox + dx * h.t, qy = oy + dy * h.t, qz = oz + dz * h.t; if (!W.sauce) puff(qx, qy, qz, W.col, 3, 2, 0.25, 0.08); damageDog(h.d, dmg, qx, qy, qz); }
      if (W.chain && hits.length) fryChain(hits[0].d, dmg, W);
      if (W.sauce) { // real sauce: a wet squirt that drips and leaves a mark where it lands
        for (let q = 0; q < 2; q++) { const f = rand(0.15, 0.95); drop(v1.x + (v2.x - v1.x) * f, v1.y + (v2.y - v1.y) * f, v1.z + (v2.z - v1.z) * f, dx * 6 + rand(-1, 1), dy * 6 + rand(-1, 1), dz * 6 + rand(-1, 1), W.sauce, 1.2, 0.05, 14, 0.5); }
        if (!hits.length) { if (v2.y < 0.35) splat(v2.x, 0, v2.z, rand(0.7, 1.3), W.sauce); else if (Math.abs(v2.z) > HZ - 0.4) splat(v2.x, v2.y, Math.sign(v2.z) * (HZ - 0.07), rand(0.8, 1.5), W.sauce, true); for (let q = 0; q < 4; q++) drop(v2.x, v2.y, v2.z, rand(-2, 2), rand(0, 3), rand(-2, 2), W.sauce, 1, 0.05, 14, 0.3); }
      }
      if (!hits.length) { const rc = rayCorpse(ox, oy, oz, dx, dy, dz, reach); if (rc) hitCorpse(rc.c, ox + dx * rc.t, oy + dy * rc.t, oz + dz * rc.t, dx, dz); else if (reach < W.range) puff(v2.x, v2.y, v2.z, W.col, 2, 1.5, 0.2, 0.06); }
    }
    if (P.ammo <= 0) startReload();
  }
}
function rayDogsAll(ox, oy, oz, dx, dy, dz, range, assist) { // every hot dog along the shot, nearest first
  const out = [], h2 = dx * dx + dz * dz;
  for (const d of dogs) {
    if (d.state === 'tube' || d.state === 'rise' || d.state === 'dying') continue;
    const cx = d.x - ox, cz = d.z - oz, r = d.r * assist, by = d.y + d.off; let t;
    if (h2 < 1e-6) { if (cx * cx + cz * cz > r * r) continue; t = Math.abs(oy - by - d.h); }
    else {
      t = (cx * dx + cz * dz) / h2; if (t < 0) continue;
      const ex = cx - dx * t, ez = cz - dz * t; if (ex * ex + ez * ez > r * r) continue;
      const y = oy + dy * t; if (y < by - 0.25 || y > by + d.h + 0.25) continue;
      t = Math.max(0, t - r * 0.5);
    }
    if (t < range) out.push({ d, t });
  }
  return out.sort((a, b) => a.t - b.t);
}
/* ---------- sauce shots: actual flying globs that arc, drip and splat where they land ---------- */
const GLOB_MAX = 110, GLOB = { pistol: [62, 0.085, 0], smg: [62, 0.065, 0], shotgun: [48, 0.06, 0], rifle: [115, 0.1, 5], ak: [70, 0.03, 0], freezer: [50, 0.045, 0] };
const globMesh = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), glossy(0xffffff), GLOB_MAX);
globMesh.frustumCulled = false; globMesh.count = 0; scene.add(globMesh);
for (let i = 0; i < GLOB_MAX; i++) globMesh.setColorAt(i, WHITE);
const globs = [];
function fireGlob(o, dx, dy, dz, W, dmg) {
  if (globs.length >= GLOB_MAX) globs.shift();
  const q = GLOB[W.id], spd = q[0], ax = camera.position.x + dx * 30 - o.x, ay = camera.position.y + dy * 30 - o.y, az = camera.position.z + dz * 30 - o.z, l = Math.hypot(ax, ay, az);   // converge on the crosshair
  globs.push({ x: o.x, y: o.y, z: o.z, vx: ax / l * spd, vy: ay / l * spd + 75 / spd, vz: az / l * spd, col: W.sauce, dmg, size: q[1], pierce: q[2], hit: [], life: 2.5, tr: 0, t: rand(6), pow: hitPow, frz: W.freeze, sh: W.id === 'ak' ? 1 : W.id === 'freezer' ? 2 : 0 });
}
function globSplash(g, floorHit, wallHit) {
  const sp = Math.hypot(g.vx, g.vz) || 1;
  for (let k = 0; k < 6; k++) drop(g.x, Math.max(0.08, g.y), g.z, -g.vx * 0.03 + rand(-2.5, 2.5), rand(0.5, 4.5), -g.vz * 0.03 + rand(-2.5, 2.5), g.col, 1, g.size * rand(0.3, 0.55), 15, 0.35);
  if (floorHit) splat(g.x, g.y, g.z, g.size * rand(8, 12), g.col, false, Math.atan2(g.vx, g.vz), rand(1.4, 2.4));
  if (wallHit) splat(g.x, g.y, Math.sign(g.z) * (HZ - 0.07), g.size * rand(9, 13), g.col, true);
  if (Math.random() < 0.4) SFX.splat();
}
function updateGlobs(dt) {
  const assist = isTouch ? 1.7 : 1.05;
  for (let i = globs.length - 1; i >= 0; i--) {
    const g = globs[i]; let dead = (g.life -= dt) <= 0;
    for (let st = 0; st < 4 && !dead; st++) {
      const h = dt / 4; g.vy -= 5 * h; g.x += g.vx * h; g.y += g.vy * h; g.z += g.vz * h;
      for (const d of dogs) {
        if (d.state === 'tube' || d.state === 'rise' || d.state === 'dying' || g.hit.includes(d)) continue;
        const by = d.y + d.off; if (g.y < by - 0.25 || g.y > by + d.h + 0.4 || Math.hypot(d.x - g.x, d.z - g.z) > d.r * assist + g.size) continue;
        const sp = Math.hypot(g.vx, g.vz) || 1, ux = g.vx / sp, uz = g.vz / sp;
        hitPow = g.pow; damageDog(d, g.dmg, g.x, g.y, g.z); if (g.frz && d.hp > 0) d.frz = g.frz;
        for (let k = 0; k < 3; k++) drop(g.x, g.y, g.z, rand(-2, 2), rand(1, 4), rand(-2, 2), g.col, 1, g.size * 0.4, 15, 0.4);                                    // the sauce bursts on them
        if (Math.random() < 0.5) splat(d.x + ux * rand(1, 3.2), d.y, d.z + uz * rand(1, 3.2), rand(0.7, 1.4), Math.random() < 0.5 ? g.col : 0xb00a12, false, Math.atan2(ux, uz), rand(1.8, 3.2));   // and sprays out behind
        if (g.pierce > 0) { g.pierce--; g.hit.push(d); } else { dead = true; break; }
      }
      if (dead) break;
      for (const c of corpses) if (!g.hit.includes(c) && Math.hypot(c.x - g.x, c.y - g.y, c.z - g.z) < 0.45 * c.sc + g.size) { const sp = Math.hypot(g.vx, g.vz) || 1; hitPow = g.pow; hitCorpse(c, g.x, g.y, g.z, g.vx / sp, g.vz / sp); if (g.pierce > 0) { g.pierce--; g.hit.push(c); } else dead = true; break; }
      if (dead) break;
      const floorHit = g.y <= groundAt(g.x, g.z, g.y + 0.5) + 0.04, wallHit = Math.abs(g.z) > HZ - 0.15;
      let block = floorHit || wallHit || Math.abs(g.x) > HX - 0.15 || g.y > WALL_H - 0.2;
      if (!block) for (const s of SURF) if (s.solid && live(s) && g.y < s.h && inSurf(s, g.x, g.z, 0.05)) { block = true; break; }
      if (!block) for (const [px, pz, pr] of PILLARS) if ((pr > 0.6 || g.y < BAL_H) && Math.hypot(g.x - px, g.z - pz) < pr) { block = true; break; }
      if (block) { globSplash(g, floorHit, wallHit && !floorHit); dead = true; }
    }
    if (dead) { globs.splice(i, 1); continue; }
    if ((g.tr -= dt) <= 0) { g.tr = 0.012; drop(g.x - g.vx * 0.01, g.y - g.vy * 0.01, g.z - g.vz * 0.01, g.vx * 0.35 + rand(-0.6, 0.6), g.vy * 0.35 + rand(-0.6, 0.6), g.vz * 0.35 + rand(-0.6, 0.6), g.col, 0.35, g.size * rand(0.3, 0.6), 12, 0.25); }   // a broken stream trailing behind
  }
  globMesh.count = globs.length;
  for (let i = 0; i < globs.length; i++) {
    const g = globs[i], w = Math.sin((g.t += dt * 30)) * 0.15;
    dummy.position.set(g.x, g.y, g.z); v3.set(g.x + g.vx, g.y + g.vy, g.z + g.vz); dummy.lookAt(v3); if (g.sh === 1) dummy.scale.set(g.size * 0.9, g.size * 0.9, g.size * 1.5); else if (g.sh === 2) dummy.scale.set(g.size * 0.5, g.size * 0.5, g.size * 4.5); else dummy.scale.set(g.size * (1 - w), g.size * (1 + w), g.size * 3.2);   // a tater tot, a frozen fry, or a glob of sauce dummy.updateMatrix();
    globMesh.setMatrixAt(i, dummy.matrix); globMesh.setColorAt(i, tmpCol.set(g.col));
  }
  globMesh.instanceMatrix.needsUpdate = true; globMesh.instanceColor.needsUpdate = true;
}
const balls = [], ballGeo = new T.SphereGeometry(0.2, 12, 10), ballMat = std(0x6a3a22, 0.6, 0), foilBallMat = std(0xd8dce0, 0.25, 1), cA = new T.Vector3(), cB = new T.Vector3();
function explode(x, y, z, R, dmg, col) {
  hitPow = 0.8; for (const c of corpses) { const dd = Math.hypot(c.x - x, c.y - y, c.z - z); if (dd < R) hitCorpse(c, c.x, c.y, c.z, (c.x - x) / (dd || 1), (c.z - z) / (dd || 1)); }
  SFX.boom(); puff(x, y, z, col, 22, R * 1.6, 0.6, 0.25); puff(x, y, z, 0xb00a12, 12, R, 0.7, 0.14, 16); splat(x, y, z, R * 1.3, 0x3a1206);
  for (const d of dogs.slice()) {
    if (d.state === 'tube' || d.state === 'rise' || d.state === 'dying') continue;
    const dist = Math.hypot(d.x - x, d.y + d.h * 0.5 - y, d.z - z) - d.r;
    if (dist < R) damageDog(d, dmg * (1 - 0.5 * Math.max(0, dist) / R));
  }
}
function updateBalls(dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.vy -= 18 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.m.position.set(b.x, b.y, b.z); b.m.rotation.x += dt * 9;
    let hit = b.y <= groundAt(b.x, b.z, b.y + 0.5) + 0.2 || Math.abs(b.x) > HX - 0.3 || Math.abs(b.z) > HZ - 0.3 || b.y > WALL_H - 0.3;
    if (!hit) for (const s of SURF) if (s.solid && live(s) && b.y < s.h && inSurf(s, b.x, b.z, 0.2)) { hit = true; break; }
    if (!hit) for (const d of dogs) if (d.state !== 'tube' && d.state !== 'rise' && d.state !== 'dying' && Math.hypot(d.x - b.x, d.z - b.z) < d.r + 0.25 && b.y > d.y + d.off - 0.2 && b.y < d.y + d.off + d.h + 0.2) { hit = true; break; }
    if (hit) { explode(b.x, b.y, b.z, b.R, b.dmg, 0xff7a22); scene.remove(b.m); balls.splice(i, 1);
      for (let q = 0; q < (b.cluster || 0); q++) { const m = new T.Mesh(ballGeo, b.m.material), a = rand(6.28); m.scale.setScalar(0.55); scene.add(m); balls.push({ m, x: b.x, y: b.y + 0.5, z: b.z, vx: Math.cos(a) * rand(4, 8), vy: rand(7, 11), vz: Math.sin(a) * rand(4, 8), dmg: b.dmg * 0.4, R: b.R * 0.6 }); } }
  }
}
function syncSucker() { document.body.classList.toggle('sucker', P.sucker); $('fireUse').setAttribute('href', P.sucker ? '#i-vortex' : '#i-gun'); $('btnGrab').classList.toggle('lit', P.sucker); }
function toggleSucker() { if (G.state !== 'play' || G.cine || G.paused) return; P.sucker = !P.sucker; P.kick = 0.6; SFX.click(); syncSucker(); }
function selectWeapon(i) {
  if (G.state !== 'play' || G.cine || !owns(i)) return;
  if (i === P.wsel) { if (P.sucker) { P.sucker = false; syncSucker(); } return; }
  P.ammoBy[P.wsel] = P.ammo; P.wsel = i; P.sucker = false; syncSucker(); buildVM(); SFX.click();
}
function tryDash() { if (U.moves < 2 || P.dashCd > 0 || G.state !== 'play' || G.cine) return; P.dashT = 0.16; P.dashCd = 1.5; SFX.dash(); }
function sauceBomb() {
  if (U.moves < 4 || P.bombCd > 0 || G.state !== 'play' || G.inBreak || G.cine || G.deadT > 0) return;
  P.bombCd = 18; explode(P.x, P.y + 1, P.z, 8, 50 * dmgMult(), 0xffc21a); puff(P.x, P.y + 1, P.z, 0xd8161a, 30, 12, 0.8, 0.22);
}
function syncAbilities() { document.body.classList.toggle('has-dash', U.moves >= 2); document.body.classList.toggle('has-bomb', U.moves >= 4); if (FRY) { syncBuds(); buildFryBelt(); syncBroken(); } }
function setCovers(announce) {
  const on = G.wave >= 20;
  if (on && !coversOn) { if (announce) setTimeout(() => showMsg('COVER DEPLOYED: HIDE FROM THEIR SHOTS', 3), 2800); for (const s of SURF) if (s.cover && inSurf(s, P.x, P.z, 0.6)) P.z = s.z1 + 0.8; }
  coversOn = on;
}
/* ---------- boss entrance: up through the floor, with a cutscene ---------- */
const hatch = new T.Group(); scene.add(hatch); hatch.visible = false;
{ const d = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0x050000 })); d.rotation.x = -Math.PI / 2; d.position.y = 0.03;
  const r = new T.Mesh(new T.TorusGeometry(1, 0.03, 8, 48), glow(0xff2d2d, 4)); r.rotation.x = Math.PI / 2; r.position.y = 0.06;
  const p = new T.Mesh(new T.CircleGeometry(1, 40), holoMat(0xff2d2d, 1, 3)); p.rotation.x = -Math.PI / 2; p.position.y = 0.045;
  hatch.add(d, r, p); }
const stew = new T.Group(); scene.add(stew); stew.visible = false;
{ const s0 = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshStandardMaterial({ color: 0xc49a18, emissive: 0x6a4a00, emissiveIntensity: 0.12, roughness: 0.3 })); s0.rotation.x = -Math.PI / 2; s0.position.y = 0.035; stew.add(s0);
  const rim = new T.Mesh(new T.TorusGeometry(1, 0.045, 8, 48), std(0xa87a10, 0.3, 0.1)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.04; stew.add(rim);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.2 + (i % 5) * 0.15; mesh(GEO.sphere, std([0xe07c2c, 0x5fae3a, 0xf2e3a8][i % 3], 0.6, 0), Math.cos(a) * r, 0.05, Math.sin(a) * r, 0.06, 0.03, 0.045, stew); } }
function riseBoss(d, dt) {
  d.rise += dt; const t = clamp(d.rise / d.riseDur, 0, 1), e = t * t * (3 - 2 * t);
  d.y = lerp(-d.h - 0.6, 0, e); if (!d.out) d.g.rotation.set(0, G.cine ? Math.atan2(camera.position.x - d.x, camera.position.z - d.z) : Math.atan2(P.x - d.x, P.z - d.z), Math.sin(d.rise * 34) * 0.025); d.g.scale.setScalar(d.sc);
  const H = FRY ? stew : hatch; H.visible = true; H.position.set(d.x, 0, d.z); const hs = d.r * 2.5 * clamp(d.rise * 2.5, 0, 1); H.scale.set(hs, 1, hs); stew.userData.s = hs;
  if (Math.random() < 0.8) { const a = rand(6.28), r = d.r * 2.4; spark(d.x + Math.cos(a) * r, 0.1, d.z + Math.sin(a) * r, rand(-1, 1), rand(4, 11), rand(-1, 1), FRY ? 0xf2c21a : Math.random() < 0.5 ? 0xff2d2d : 0xff8a1f, 0.7, 0.1, 12); }
  if (t >= 1 && !d.out) { d.out = true; SFX.roar(); SFX.boom(); puff(d.x, 0.4, d.z, FRY ? 0xf2c21a : 0xff3b2d, 40, 9, 0.7, 0.25); }
  if (d.out) { // hold a roaring pose until the cutscene is over
    if (d.def.style === 'thrower' && G.cine && G.cine.d === d) introRip(d, d.rise - d.riseDur, dt);
    else { const k = Math.abs(Math.sin((d.rise - d.riseDur) * 9)) * 0.08; d.g.scale.set(d.sc * (1 + k), d.sc * (1 - k * 0.6), d.sc * (1 + k)); }
    if (!G.cine || G.cine.d !== d) { d.state = 'walk'; d.hop = 0; hatch.visible = false; if (d.def.style === 'thrower') { cheese(d, -1); d.g.userData.chunk.visible = false; d.g.rotation.x = d.g.rotation.z = 0; d.tp = 0; d.tt = 1.5; } }
  }
}
function clearView(ax, ay, az, bx, by, bz) { // can the camera at a see the point b, or is cover, the shredder or a pillar in the way?
  const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 1;
  if (coverT(ax, ay, az, dx / len, dy / len, dz / len, len) < len - 0.6) return false;
  for (const [px, pz, pr] of PILLARS) { const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(ax + dx * t - px, az + dz * t - pz) < pr + 0.5) return false; }
  if (G.level === 'main' && az > 9.8 && Math.abs(ax) < 6 && ay < 6) return false;   // never from behind the shredder
  return true;
}
function findCam(tx, ty, tz, dist, h, a0, out) { // sweep around the subject until the view is clear
  for (let k = 0; k < 16; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4, x = clamp(tx + Math.sin(a) * dist, -HX + 2, HX - 2), z = clamp(tz + Math.cos(a) * dist, -HZ + 2, HZ - 2);
    if (k === 15 || clearView(x, h, z, tx, ty, tz)) { out.x = x; out.z = z; out.a = a; return out; }
  }
}
function startCine(d) {
  G.cine = { t: 0, d, dur: d.riseDur + (d.def.style === 'thrower' ? 5.6 : 2.4) }; document.body.classList.add('cine');
  $('cineName').textContent = d.name; $('cineSub').textContent = G.isFinal ? 'FINAL BOSS' : d.def.mini ? 'WAVE ' + G.wave + ' MINI BOSS' : 'WAVE ' + G.wave + ' BOSS';
  input.fireM = input.grabM = false;
}
function updateCine(dt) {
  if (G.cine.kind) { CINES[G.cine.kind](G.cine, dt); return; }
  const c = G.cine, d = c.d; c.t += dt;
  const rising = c.t < d.riseDur, rip = !rising && d.def.style === 'thrower', sh = rising ? 0.06 : 0, ty = Math.max(1.4, d.y + d.off + d.h * (rip ? 0.45 : 0.62));
  const dist = rip ? 3.2 + d.h * 1.0 : 4 + d.h * Math.min(1.8, 1.45 + Math.max(0, c.t - d.riseDur) * 0.12), h = 1.3 + Math.min(c.t, 6) * 0.35;
  if (!c.cam) c.cam = findCam(d.x, d.h * 0.6, d.z, 4 + d.h * 1.8, 2.5, 0.45, {});                     // pick a clear side once, in front of the boss
  const a = c.cam.a - c.t * 0.07; c.cx = lerp(c.cx ?? d.x + Math.sin(a) * dist, d.x + Math.sin(a) * dist, dt * 3); c.cz = lerp(c.cz ?? d.z + Math.cos(a) * dist, d.z + Math.cos(a) * dist, dt * 3);
  camera.position.set(clamp(c.cx, -HX + 1, HX - 1) + rand(-sh, sh), h + rand(-sh, sh), clamp(c.cz, -HZ + 1, G.level === 'main' ? 9.6 : HZ - 1));
  camera.lookAt(d.x, ty, d.z);
  vm.visible = false; suckVM.visible = false;
  if (c.t >= c.dur || !dogs.includes(d)) { G.cine = null; document.body.classList.remove('cine'); G.countdown = 0.4; }
}

/* ======================= WAVES ======================= */
const BOSS_EVERY = 10;
function buildWave() {
  const n = G.wave, q = [];
  let count = Math.round((FRY ? 5 : 3) + (FRY ? 1.7 : 1.5) * (n - 1) + (FRY ? 0.09 : 0.12) * (n - 1) * (n - 1));
  if (FRY) count = Math.round(count * (G.special === 'stampede' ? 1.6 : G.special === 'big' ? 0.55 : 1));
  const fb = FRY ? fbossAt(n) : null; G.bossWave = FRY ? !!fb : (G.isFinal || n % BOSS_EVERY === 0 || n === 25);
  if (G.isFinal) { q.push('FINAL'); count = 0; }
  else if (G.bossWave) { q.push(fb ? 'FBOSS' : 'BOSS'); count = Math.round(count * (fb && fb.mini ? 0.35 : 1 / 3)); }
  const w = {}; let tot = 0;
  for (const k in DOGS) { const d = DOGS[k]; if (n >= d.from) { w[k] = typeof d.w === 'function' ? d.w(n) : d.w; tot += w[k]; } }
  for (let i = 0; i < count; i++) { let r = Math.random() * tot; for (const k in w) { r -= w[k]; if (r <= 0) { q.push(k); break; } } }
  if (!FRY && !G.bossWave && n % 5 === 0 && q.length) q.splice(Math.floor(q.length * 0.35), 0, 'ELITE');   // a mini boss turns up part-way through
  G.spawnQ = q; G.spawnT = 0;
}
function spawnNext() {
  const t = G.spawnQ.shift();
  if (t === 'FBOSS') { const b = fbossAt(G.wave); spawnDog(null, { kind: 'mini', tier: 1, name: b.name, def: b.def, tubeIn: !!b.mini }); if (b.mini) { const d = dogs[dogs.length - 1]; addBar(d); nameTag(d); } return; }
  if (t === 'ELITE') {
    const d = spawnDog(null, { name: ELITE_NAMES[Math.floor(G.wave / 5) % ELITE_NAMES.length], def: { color: 0x8a2a18, hp: 16, speed: 3.5, dmg: 12, val: 3, scale: 2.1, elite: true } });
    addBar(d); showMsg('MINI BOSS: ' + d.name, 2.4); return;
  }
  if (t === 'BOSS') {
    const tier = Math.floor(G.wave / BOSS_EVERY);
    const style = G.wave === 20 ? 'meaner' : G.wave === 25 ? 'thrower' : undefined;
    spawnDog(null, { kind: 'mini', tier, name: G.wave === 20 ? 'WEINER THE MEANER' : G.wave === 25 ? 'THE FOREMAN' : BOSSN[Math.min(tier, BOSSN.length) - 1],
      def: { style, color: style === 'meaner' ? 0x121216 : style ? 0xf2c21a : 0x7a2616, hp: 160 * Math.sqrt(tier) * (style ? 3.2 : 1), speed: style ? 4.3 : 3.6, dmg: (16 + 3 * tier) * (style ? 1.3 : 1), val: 2, scale: Math.min(4.6, 3 + 0.3 * tier) } });
  } else if (t === 'FINAL') {
    spawnDog(null, { kind: 'final', tier: 3, name: 'THE BIG BUN', def: { color: 0xc03a22, hp: 500, speed: 2.3, dmg: 38, val: 4, scale: 5.5 } });
  } else if (FRY && G.special === 'big') { const b = DOGS[t]; spawnDog(null, { def: Object.assign({}, b, { scale: b.scale * 1.45, hp: b.hp * 2.4, val: b.val * 3 }) }); }
  else spawnDog(t);
}
function startWave() {
  if (G.state !== 'play' || !G.inBreak || G.level !== 'main' || G.cine || G.picking) return;
  if (G.treeOpen) closeTree(); G.cardT = 0;
  if (G.paused) resume();
  G.inBreak = false; G.isFinal = false; buildWave(); G.countdown = 2.5; SFX.power();
  if (P.y < BAL_H - 1) zonePush(P, 0.5);
  P.sucker = false; syncSucker(); setCovers(true);
  const fresh = Object.keys(DOGS).find(k => DOGS[k].from === G.wave && G.wave > 1);
  showMsg(G.isFinal ? 'FINAL BOSS: THE BIG BUN' : G.bossWave ? (FRY && fbossAt(G.wave).mini ? 'MINI BOSS WAVE ' : 'BOSS WAVE ') + G.wave : G.wave === (FRY ? 14 : 21) ? 'THE WEINERS HAVE GUNS. BE CAREFUL' : 'WAVE ' + G.wave, G.wave === (FRY ? 14 : 21) ? 5 : 2.6);
  if (FRY && G.special && G.wave !== 14) showMsg('WAVE ' + G.wave + ' · ' + SPECIALS[G.special][0] + ': ' + SPECIALS[G.special][1], 4);
  setSong(G.bossWave ? (FRY ? fbossAt(G.wave).song : 'boss') : calmSong()); refreshBreak();
  if (G.bossWave && !(FRY && fbossAt(G.wave).mini)) { // the boss gets a proper entrance
    G.countdown = 0; msgTimer = 0; $('msg').style.opacity = 0; spawnNext();
    const d = dogs[dogs.length - 1]; d.riseDur = 3.4; startCine(d);
  }
}
function restartNow() { // the restart button
  if (G.state !== 'play' || G.cine || G.deadT > 0) return;
  if (G.inBreak) { showMsg('NO WAVE RUNNING TO RESTART', 1.6); return; }
  if (G.paused) resume();
  if (G.level !== 'main') return restartWave();
  // back to the break before this wave, with the upgrade tree open, in case you forgot to buy something
  clearDogs(); for (const c of corpses) freeCorpse(c); corpses.length = 0; G.spawnQ = []; G.countdown = 0; G.inBreak = true; G.combo = 0;
  Object.assign(P, { hp: maxHp(), x: 0, y: 0, z: 6, vy: 0 }); setSong(calmSong()); refreshBreak();
  showMsg('WAVE ' + G.wave + ' RESET: UPGRADE, THEN START IT AGAIN', 3.5); openTree();
}
function restartWave() {
  clearDogs(); P.hp = maxHp(); P.x = 0; P.z = 6; if (G.level === 'boss') G.isFinal = true; P.y = 0; P.vy = 0; buildWave(); G.countdown = 2.5;
  showMsg('TRY AGAIN: WAVE ' + G.wave, 2.2);
}
function endWave() {
  G.inBreak = true; P.hp = maxHp(); setSong(calmSong()); SFX.power();
  if (G.isFinal) { // he drops the key to the way out
    G.isFinal = false; const k = G.keyPos || { x: 0, z: -8 }; keyObj.position.set(clamp(k.x, -HX + 6, HX - 6), -1.6, clamp(k.z, -HZ + 8, HZ - 8)); keyObj.visible = true;
    G.cine = { kind: 'key', t: 0 }; document.body.classList.add('cine'); $('cineName').textContent = ''; $('cineSub').textContent = ''; P.sucker = false; syncSucker(); setSong(null); heavenOn(); SFX.win(); refreshBreak(); return;
  }
  const boss = G.bossWave && !FRY, st0 = envStage; G.wave++; if (FRY) fryStageEnd(); save(); SFX.buy(); refreshBreak(); applyStage();
  const worn = envStage > st0; if (worn) { G.flicker = 3.5; SFX.zap(); SFX.power(); }   // every 5 waves the lights flicker and the place gets worse
  if (boss && G.wave === 26 && !G.won) startCollapse();
  else if (boss) showMsg('FACILITY SEEMS TO BE GETTING DAMAGED. KEEP MOVING', worn ? 7 : 3.6);
  else if (worn) showMsg('THE FACILITY IS WEARING DOWN', 7);
  if (worn || boss) startWearCine(); else showMsg('WAVE CLEARED: SHIELD DOWN', 2.2);
  if (G.quakeNow) startQuake();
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
BRANCHES.splice(BRANCHES.findIndex(x => x.key === 'free'), 1);   // freedom is now bought at the exit door itself
{ const b = BRANCHES.find(x => x.key === 'vac'); b.title = 'Sucker Gun'; b.nodes.forEach(n => { n.desc = 'Suck from farther, hold more'; });
  BRANCHES.find(x => x.key === 'throw').nodes.forEach(n => { n.name = n.name.replace('Throw', 'Blast'); n.desc = 'Shoot hot dogs & cans out farther and faster'; });
  BRANCHES.find(x => x.key === 'throw').title = 'Blast Power'; }
if (FRY) { // potato upgrades replace the plain ones (what you bought at the hot dog factory still counts underneath)
  for (const k of ['dmg', 'speed', 'money', 'health', 'reload']) BRANCHES.find(x => x.key === k).need = () => false;
  BRANCHES.splice(1, 0,
    leveled('fsalt', 'Salt Shaker', 'salt', 8, 400, 2.4, 'Salt', '+20% damage'),
    leveled('fcrit', 'Eye Shot', 'eye', 5, 1500, 2.8, 'Eye', '+6% chance of a triple-damage hit'),
    leveled('fbutter', 'Buttered Up', 'bolt', 6, 600, 2.6, 'Butter', 'Move, shoot and reload faster'),
    leveled('fskin', 'Thick Skin', 'heart', 8, 500, 2.3, 'Skin', '+40 max health'),
    leveled('flife', 'Loaded Potato', 'spud', 5, 1200, 2.6, 'Loaded', 'Heal a little for every potato you mash'),
    leveled('fcrisp', 'Double Fried', 'coin', 8, 500, 2.5, 'Crispy', '+30% money for every carton'),
    leveled('ffrenzy', 'Fry Frenzy', 'star', 5, 900, 2.8, 'Frenzy', 'Kill streaks last longer and pay more'),
    { key: 'fbelt', title: 'Potato Conveyor', icon: 'belt', nodes: Array.from({ length: 5 }, (_, i) => ({ name: 'Conveyor ' + ROMAN[i], cost: nice(2500 * Math.pow(3, i)), desc: i ? 'A longer belt that carries more at once' : 'A belt down the middle that carries bodies to the fryer' })) },
    { key: 'fbud', title: 'Spud Buds', icon: 'sprout', nodes: Array.from({ length: 6 }, (_, i) => ({ name: 'Spud Bud ' + ROMAN[i], cost: nice(1500 * Math.pow(2.6, i)), desc: i ? 'One more sprout turret, and they all hit harder' : 'A friendly sprout turret that shoots for you' })) });
  const mv = BRANCHES.find(x => x.key === 'moves').nodes; ['Spud Spring', 'Butter Dash', 'Steam Jetpack', 'Gravy Bomb'].forEach((n, i) => { mv[i].name = n; }); mv[3].desc = 'Q: a blast of boiling gravy all around you.';
}
const FTREE = [['DAMAGE', ['fsalt', 'fcrit', 'fbutter']], ['STAYING ALIVE', ['fskin', 'flife']], ['MONEY', ['fcrisp', 'ffrenzy']], ['THE FACTORY', ['fbelt', 'fbud', 'vac', 'throw']], ['MOVES', ['moves']]];
function renderFryTree() { // one tidy row per upgrade, grouped by what it is for
  const el = $('branches'); el.innerHTML = ''; el.className = 'ftree';
  const wb = BRANCHES[0], wl = U.weapon, sec = (title, cls) => { const s = document.createElement('div'); s.className = 'fsec' + (cls ? ' ' + cls : ''); s.innerHTML = '<h3></h3>'; s.firstChild.textContent = title; el.appendChild(s); return s; };
  const buyBtn = (b, lvl) => { const n = b.nodes[lvl], bt = document.createElement('button'); if (!n) { bt.className = 'fbuy max'; bt.textContent = 'MAXED'; return bt; } bt.className = 'fbuy ' + (G.money >= n.cost ? 'avail' : 'poor'); bt.textContent = '$' + fmt(n.cost); bt.onclick = () => buy(b, lvl); return bt; };
  const ws = sec('WEAPONS', 'wide'), strip = document.createElement('div'); strip.className = 'wstrip';
  WEAPONS.slice(0, 11).forEach((w, i) => { const d = document.createElement('div'); d.className = 'wt' + (i <= wl ? ' own' : i === wl + 1 ? ' next' : ''); d.innerHTML = wpic(w.id, '#' + (w.sauce || w.col || 0xffb04d).toString(16).padStart(6, '0')) + '<span></span>'; d.lastChild.textContent = i <= wl + 1 ? w.name : '???'; strip.appendChild(d); });
  ws.appendChild(strip);
  if (wb.nodes[wl]) { const r = document.createElement('div'); r.className = 'frow'; r.innerHTML = icon('gun') + '<div><b></b><small></small></div>'; r.children[1].children[0].textContent = 'NEXT: ' + wb.nodes[wl].name; r.children[1].children[1].textContent = wb.nodes[wl].desc; r.appendChild(buyBtn(wb, wl)); ws.appendChild(r); }
  for (const [title, keys] of FTREE) {
    const s = sec(title);
    for (const k of keys) {
      const b = BRANCHES.find(x => x.key === k), lvl = U[k], n = b.nodes[lvl] || b.nodes[b.nodes.length - 1], r = document.createElement('div'); r.className = 'frow' + (treeGrow === k ? ' grow' : '');
      r.innerHTML = icon(b.icon) + '<div><b></b><span class="pips"></span><small></small></div>';
      r.children[1].children[0].textContent = b.title; r.children[1].children[1].innerHTML = b.nodes.map((_, i) => '<i' + (i < lvl ? ' class="on"' : '') + '></i>').join('');
      r.children[1].children[2].textContent = LX(k === 'moves' && b.nodes[lvl] ? n.name + ': ' + n.desc : n.desc);
      r.appendChild(buyBtn(b, lvl)); s.appendChild(r);
    }
  }
  treeGrow = null; $('treeMoney').textContent = '$' + fmt(G.money);
}
const WBOX = { masher: ['HAMMER', 'pan'], peeler: ['PEELER', 'fork'], spade: ['SHOVEL', 'pan'], sixer: ['SIX-SPUD', 'gun'], ak: ['TATER-47', 'gun'], freezer: ['FREEZER', 'gun'], seeker: ['SEEKER', 'gun'], coil: ['COIL', 'beam'], mortar: ['MORTAR', 'ball'], gatling: ['MASH-INE', 'gun'], micro: ['MICROWAVE', 'beam'], katana: ['KATANA', 'katana'], fists: ['FISTS', 'hand'], fork: ['FORK', 'fork'], pan: ['PAN', 'pan'], pistol: ['KETCHUP', 'bottle'], smg: ['SRIRACHA', 'bottle'], shotgun: ['MUSTARD', 'bottle'], rifle: ['RELISH', 'bottle'], flame: ['FLAME', 'flame'], meatball: ['MEATBALL', 'ball'], mg: ['MACHINE', 'gun'], laser: ['LASER', 'beam'] };
function wpic(id, c) { // a little side-on picture of each weapon for the weapon bar
  const M = '#a9b8cb', D = '#2a3446', K = '#10151d', r = (x, y, w, h, f, rx = 0, ex = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '" ' + ex + '/>';
  const bottle = (x, y, w, h) => r(x, y, w, h, c, 2.5) + r(x + 2, y + 1.6, w - 5, h - 3.2, '#fff', 0, 'opacity=".85"') + r(x + w, y + h / 2 - 1.3, 3.5, 2.6, '#eee') + r(x + w + 3.5, y + h / 2 - 0.6, 2, 1.2, c);
  const grip = (x, y) => r(x, y, 4.5, 8, K, 1, 'transform="rotate(14 ' + (x + 2) + ' ' + y + ')"');
  const P_ = {
    fists: r(4, 8, 9, 9, K, 2) + r(12, 5.5, 20, 13, '#1a4bd6', 5) + r(28, 7, 9, 4.5, '#10328f', 2) + r(15, 4.5, 4, 3, K, 1) + r(20, 4.5, 4, 3, K, 1) + r(25, 4.5, 4, 3, K, 1),
    fork: r(3, 10.8, 22, 2.6, K, 1.3) + r(25, 7.5, 5, 9, M, 1) + r(30, 7.6, 14, 1.7, M, 0.8) + r(30, 11.2, 14, 1.7, M, 0.8) + r(30, 14.8, 14, 1.7, M, 0.8),
    pan: r(2, 10.8, 18, 2.6, K, 1.3) + '<ellipse cx="32" cy="12" rx="12" ry="8.5" fill="' + D + '"/><ellipse cx="32" cy="12" rx="9" ry="6" fill="#4a5568"/>',
    pistol: r(6, 9, 20, 6, M, 1) + grip(9, 14.5) + r(14, 15, 5, 1.2, D) + bottle(26, 8, 12, 8),
    smg: r(3, 8.5, 25, 6.5, M, 1) + grip(7, 14.5) + r(17, 15, 4, 7.5, D, 1) + r(1, 9.5, 3, 2, D) + bottle(28, 8, 12, 7.5),
    shotgun: r(2, 9.5, 14, 5.5, D, 1) + r(16, 8.5, 16, 2.2, M) + r(16, 11.6, 16, 2.2, M) + r(19, 14.6, 9, 2.6, K, 1) + grip(6, 14.5) + bottle(32, 7.5, 10, 8),
    rifle: r(2, 10.5, 14, 4.5, D, 1) + r(16, 11.5, 17, 2, M) + r(8, 5.5, 13, 3.4, K, 1.7) + r(11, 8.6, 1.6, 2.4, K) + r(17, 8.6, 1.6, 2.4, K) + grip(6, 14.5) + bottle(33, 8.5, 9.5, 7),
    flame: r(4, 9, 22, 4.5, M, 1) + r(9, 14, 13, 6, '#ff6a12', 3) + grip(5, 13) + r(26, 9.7, 6, 3, K) + '<path d="M32 11.200c5-6 9-3 14 0-5 3-9 6-14 0z" fill="#ff8a1f"/><path d="M33 11.200c3-3 6-1.500 9 0-3 1.500-6 3-9 0z" fill="#ffe14d"/>',
    meatball: r(6, 6.5, 26, 11, D, 4) + r(8, 8, 22, 2, M, 1) + grip(10, 17) + r(32, 7.5, 3, 9, M, 1) + '<circle cx="40.500" cy="12" r="5" fill="#7a4526"/><circle cx="39" cy="10.500" r="1" fill="#4a2a16"/><circle cx="42" cy="13.500" r="1" fill="#4a2a16"/>',
    mg: r(3, 6.5, 23, 9.5, D, 1.5) + r(26, 9.5, 17, 3.4, M) + r(40, 8.5, 3.5, 5.4, K, 1) + '<circle cx="14" cy="18" r="5" fill="#2f6a34"/>' + r(5, 4.5, 14, 2, K) + r(28, 9, 1.2, 4.4, K) + r(32, 9, 1.2, 4.4, K) + r(36, 9, 1.2, 4.4, K),
    laser: r(3, 7.5, 19, 9, D, 2) + grip(6, 16) + r(22, 7.6, 12, 1.5, M) + r(22, 11.2, 12, 1.5, M) + r(22, 14.9, 12, 1.5, M) + r(33, 10.8, 13, 2.4, c, 1.2) + '<circle cx="35" cy="12" r="2.400" fill="#fff"/>',
    katana: r(3, 10.6, 11, 2.8, K, 1.4) + r(4.5, 10.6, 1.2, 2.8, '#b01818') + r(7.5, 10.6, 1.2, 2.8, '#b01818') + r(10.5, 10.6, 1.2, 2.8, '#b01818') + r(13.6, 7.6, 1.8, 8.8, '#c8a24a', 0.6) + '<path d="M15.4 10.3h25l5 1.9-5 1.2h-25z" fill="#e3eaf2"/><path d="M15.4 12.3h28" stroke="#8a96a8" stroke-width=".5"/>',
    sucker: r(4, 9, 24, 6.5, D, 2) + '<path d="M28 9l14-6v18l-14-6z" fill="' + M + '"/>' + r(11, 1.5, 9, 7.5, '#bfe6ff', 2, 'opacity=".6"') + r(9, 9, 1.4, 6.5, c) + r(15, 9, 1.4, 6.5, c) + r(21, 9, 1.4, 6.5, c) + grip(6, 15),
  };
  const T_ = '#c9a56b', W_ = '#f2f2ee', O_ = '#ff7a1a', Y_ = '#f2c84a', spud = (cx, cy, rx, ry) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + T_ + '"/>';
  Object.assign(P_, {
    masher: r(2, 10.8, 26, 2.6, '#8a5a2e', 1.3) + r(27, 4, 12, 16, M, 2) + r(39, 5, 2, 14, D) + r(25, 5, 2, 14, D),
    peeler: r(2, 9.6, 16, 5, O_, 2.4) + r(18, 8, 24, 1.6, M, 0.8) + r(18, 14.4, 24, 1.6, M, 0.8) + r(22, 10.8, 18, 2.4, '#e3eaf2', 1) + r(41, 8, 2, 8, M, 1),
    spade: r(2, 10.8, 24, 2.6, '#8a5a2e', 1.3) + r(1, 8, 3, 8, K, 1) + '<path d="M26 5h12l7 7-7 7H26z" fill="' + M + '"/>',
    sixer: r(8, 8, 22, 6, M, 1) + r(28, 9.5, 16, 3, M) + '<circle cx="19" cy="12" r="5.5" fill="' + D + '"/>' + spud(19, 12, 2.4, 2.4) + grip(9, 14),
    ak: r(3, 9, 24, 5.5, D, 1) + r(27, 10, 10, 4, '#8a5a2e', 1) + r(37, 11, 9, 1.6, M) + r(0, 10, 4, 3.5, '#8a5a2e', 1) + grip(8, 14.5) + '<path d="M18 14.5h6l4 8h-6z" fill="' + T_ + '"/>',
    freezer: r(4, 7.5, 22, 9, W_, 2) + r(26, 9, 16, 6, '#9fd8ff', 1) + r(42, 8, 3, 8, D, 1) + r(12, 1.5, 8, 6, '#2a6fd6', 1) + grip(7, 16),
    seeker: '<ellipse cx="18" cy="12" rx="13" ry="4.5" fill="#2f6a34"/>' + r(30, 11.2, 12, 1.6, M) + '<circle cx="43" cy="12" r="2.6" fill="#8dff5a"/>' + grip(9, 15) + '<path d="M8 8c-4-4-6-1-5 3z" fill="#4caf3a"/>',
    coil: r(3, 8.5, 16, 7, D, 1.5) + r(19, 11.2, 24, 1.6, M) + '<path d="M21 8v8M25 8v8M29 8v8M33 8v8M37 8v8" stroke="' + Y_ + '" stroke-width="2.2"/>' + '<circle cx="44" cy="12" r="2.4" fill="' + Y_ + '"/>' + grip(6, 15),
    mortar: r(8, 6, 30, 11, W_, 5) + r(36, 5, 4, 13, M, 1) + r(14, 6, 3, 11, O_) + grip(12, 17) + '<ellipse cx="42" cy="11.5" rx="4" ry="3.6" fill="#c8ccd0"/>',
    gatling: r(3, 6.5, 18, 10, D, 1.5) + r(21, 8, 22, 1.6, M) + r(21, 11.2, 22, 1.6, M) + r(21, 14.4, 22, 1.6, M) + r(30, 7, 2, 10, K) + r(40, 7, 2, 10, K) + r(6, 15, 9, 8, '#d8261c', 1.5) + grip(15, 16),
    micro: r(4, 5, 24, 13, W_, 2) + r(7, 8, 12, 7, K, 1) + r(21, 8, 5, 2, O_) + r(21, 12, 5, 2, D) + '<path d="M28 6l12-3v18l-12-3z" fill="' + M + '"/>' + '<circle cx="38" cy="12" r="2.6" fill="' + O_ + '"/>' + grip(8, 18),
  });
  return '<svg class="pic" viewBox="0 0 48 24">' + (P_[id] || '') + '</svg>';
}
let msgTimer = 0;
function showMsg(t, secs) { const m = $('msg'); m.textContent = LX(t); m.style.opacity = 1; msgTimer = secs; }
function refreshBreak() {
  show($('breakBar'), G.state === 'play' && G.inBreak && !G.treeOpen && G.level === 'main' && !G.cine && !G.picking);
  $('nextLbl').textContent = 'Start wave ' + G.wave + (FRY && G.special ? ' · ' + SPECIALS[G.special][0] : '');
}
function updateHud(dt) {
  if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0) $('msg').style.opacity = 0; }
  setText($('money'), '$' + fmt(G.money));
  const mh = maxHp(); $('hpFill').style.width = (100 * P.hp / mh) + '%'; setText($('hpTxt'), Math.ceil(P.hp) + ' / ' + mh + (FRY && P.sh > 0.5 ? '  +' + Math.ceil(P.sh) + ' shield' : '')); if (FRY) fryHud();
  $('stamFill').style.width = P.stam + '%'; $('stamFill').style.opacity = P.tired ? 0.4 : 1;
  show($('fuelBar'), U.moves >= 3); $('fuelFill').style.width = (20 * P.fuel) + '%';
  setText($('waveTxt'), 'WAVE ' + G.wave);
  setText($('leftTxt'), G.inBreak ? 'Break time' : (dogs.length + G.spawnQ.length) + ' left');
  const W = WEAPONS[P.wsel];
  setText($('ammoTxt'), P.sucker ? 'Sucker Gun' : W.mag ? W.name + ' · ' + (P.reload > 0 ? 'RELOADING' : P.ammo + '/' + W.mag) : W.name);
  const waiting = cans.length + SHRED.queue.length;
  setText($('cansTxt'), 'Tank ' + P.carry.length + '/' + VAC_CAP[U.vac] + (corpses.length ? ' · ' + corpses.length + ' down' : '') + (waiting ? ' · ' + waiting + ' cans' : ''));
  const boss = dogs.find(d => d.boss && !d.def.mini);
  show($('bossWrap'), !!boss);
  if (boss) { setText($('bossName'), boss.name); $('bossFill').style.width = (100 * boss.hp / boss.maxHp) + '%'; }
  P.fullT -= dt;
  const ab = [];
  if (U.moves >= 2) ab.push(P.dashCd > 0 ? 'Dash ' + Math.ceil(P.dashCd) + 's' : 'Dash ready');
  if (U.moves >= 4) ab.push(P.bombCd > 0 ? 'Bomb ' + Math.ceil(P.bombCd) + 's' : 'Bomb ready');
  setText($('abilTxt'), ab.join(' · '));
  const fireN = isTouch ? 'the FIRE button' : 'CLICK', blastN = isTouch ? 'the BLAST button' : 'RIGHT-CLICK', swapN = isTouch ? 'Tap the HAND button' : 'Press E';
  const full = P.fullT > 0 ? 'Tank full! ' : '', hasDog = P.carry.some(c => !c.k), hasCan = P.carry.some(c => c.k);
  let h = '';
  if (P.sucker) {
    if (hasDog) h = full + 'Aim at the SHREDDER and hold ' + blastN + ' to blast the hot dogs in';
    else if (hasCan) h = full + 'Aim at the SELL hole in the wall and hold ' + blastN + ' to blast your cans in';
    else if (G.inBreak && waiting && !corpses.length) h = 'The shield is down: suck up the cans by the canner with ' + fireN;
    else h = 'Sucker gun: hold ' + fireN + ' to suck things up. ' + swapN + ' to switch back to your weapon';
  }
  else if (P.carry.length) h = swapN + ' for the sucker gun to unload your tank';
  else if (corpses.length && (G.inBreak || G.wave <= 3)) h = swapN + ' to switch to the sucker gun and suck up the hot dogs';
  else if (G.inBreak && waiting) h = 'The shield is down: ' + swapN.toLowerCase() + ' for the sucker gun and collect your cans';
  else if (G.inBreak) h = isTouch ? 'Upgrade, then start the next wave' : 'Press U to upgrade, ENTER to start the next wave';
  else if (G.wave === 1 && !G.won) h = 'Chase the hot dogs and hold ' + fireN + ' to punch them';
  document.body.classList.toggle('paused', G.paused);
  const wk = U.weapon + '|' + P.wsel + '|' + P.sucker + '|' + U.katana;
  if (wk !== updateHud.wk) { // the row of weapon boxes, bottom left
    updateHud.wk = wk; const bar = $('wbar'); bar.innerHTML = '';
    const mk = (key, ic, name, sel, col, fn) => { const d = document.createElement('div'); d.className = 'wb' + (sel ? ' sel' : ''); d.style.borderBottomColor = col; d.innerHTML = '<kbd>' + key + '</kbd>' + wpic(ic, col) + '<span></span>'; d.lastChild.textContent = name; d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); }); bar.appendChild(d); };
    for (let i = 0; i <= U.weapon; i++) { const w = WEAPONS[i], m = WBOX[w.id]; mk('1234567890-'[i], w.id, m[0], i === P.wsel && !P.sucker, '#' + (w.sauce || w.col || 0x3df2ff).toString(16).padStart(6, '0'), () => selectWeapon(i)); }
    if (U.katana) mk('K', 'katana', 'KATANA', P.wsel === KATANA && !P.sucker, '#dfe6ee', () => selectWeapon(KATANA));
    mk('E', 'sucker', 'SUCKER', P.sucker, '#3df2ff', () => toggleSucker());
  }
  const pr = getPrompt(); setText($('prompt'), pr); if (pr) h = '';
  document.body.classList.toggle('has-use', canUseExit());
  show($('tut'), !!G.tut && !G.treeOpen && !G.paused && !G.cine); if (G.tut) h = '';
  setText($('hint'), h);
}
let treeGrow = null;
function renderTree() {
  if (FRY) return renderFryTree();
  const el = $('branches'); el.innerHTML = '';
  for (const b of BRANCHES) {
    if (b.need && !b.need()) continue;
    const col = document.createElement('div'); col.className = 'branch' + (b.key === 'weapon' ? ' wide' : '');
    const hd = document.createElement('div'); hd.className = 'bhead'; hd.innerHTML = icon(b.icon) + b.title; col.appendChild(hd);
    const lvl = U[b.key];
    b.nodes.forEach((n, i) => {
      if (i > lvl + 1) return;                                                   // you only ever see two steps ahead
      const st = i < lvl ? 'bought' : i === lvl ? (G.money >= n.cost ? 'avail' : 'poor') : 'locked';
      const d = document.createElement('button'); d.className = 'node ' + st + (i % 2 ? ' zr' : ' zl') + (n.cls ? ' ' + n.cls : '') + (treeGrow === b.key && i >= lvl ? ' grow' : '');
      d.innerHTML = '<i class="jt"></i><b></b><small></small><span></span>';
      d.children[1].textContent = n.name; d.children[2].textContent = LX(n.desc); d.children[3].textContent = i < lvl ? 'OWNED' : '$' + fmt(n.cost);
      d.onclick = () => buy(b, i);
      if (!FRY && b.key === 'weapon' && i === 2) { // the katana branches off the side of the ketchup pistol
        const row = document.createElement('div'), k = document.createElement('button'), ks = U.katana ? 'bought' : lvl >= 3 ? (G.money >= KATANA_COST ? 'avail' : 'poor') : 'locked';
        row.className = 'fork'; k.className = 'node side ' + ks + (treeGrow === 'katana' ? ' grow' : ''); k.innerHTML = '<b>Katana</b><small>Optional. A few cuts slice a hot dog in half. Fewer with Damage upgrades.</small><span></span>'; k.lastChild.textContent = U.katana ? 'OWNED' : '$' + fmt(KATANA_COST);
        k.onclick = buyKatana; row.appendChild(d); row.appendChild(k); col.appendChild(row);
      } else col.appendChild(d);
    });
    const hidden = b.nodes.length - Math.min(b.nodes.length, lvl + 2);
    if (hidden > 0) { const m = document.createElement('div'); m.className = 'more'; m.innerHTML = '<i></i><i></i><i></i><span>' + hidden + ' more hidden</span>'; col.appendChild(m); }
    else if (lvl >= b.nodes.length) { const m = document.createElement('div'); m.className = 'more done'; m.innerHTML = '<span>MAXED OUT</span>'; col.appendChild(m); }
    el.appendChild(col);
  }
  treeGrow = null;
  $('treeMoney').textContent = '$' + fmt(G.money);
}
(function diamonds() { // small blue diamonds drifting up behind the tree
  const box = $('diamonds'); for (let i = 0; i < 44; i++) { const d = document.createElement('i'), s = rand(5, 18); d.style.cssText = 'left:' + rand(100) + '%;width:' + s + 'px;height:' + s + 'px;animation-duration:' + rand(9, 24) + 's;animation-delay:-' + rand(24) + 's;opacity:' + rand(0.25, 0.8); box.appendChild(d); }
})();
function buyKatana() {
  if (U.katana || U.weapon < 3 || G.money < KATANA_COST) { SFX.nope(); return; }
  G.money -= KATANA_COST; U.katana = 1; SFX.buy(); SFX.slash(); treeGrow = 'katana'; P.ammoBy[P.wsel] = P.ammo; P.wsel = KATANA; buildVM(); save(); renderTree(); refreshBreak();
}
function buy(b, i) {
  const n = b.nodes[i];
  if (i !== U[b.key] || G.money < n.cost) { SFX.nope(); return; }
  G.money -= n.cost; U[b.key]++; SFX.buy(); treeGrow = b.key;
  if (b.key === 'weapon') { P.ammoBy[P.wsel] = P.ammo; P.wsel = U.weapon; buildVM(); }
  if (b.key === 'moves') syncAbilities();
  if (b.key === 'vac') buildSucker();
  if (b.key === 'belt') buildBelt();
  if (b.key === 'health' || b.key === 'fskin') P.hp = maxHp();
  if (b.key === 'fbud') syncBuds();
  if (b.key === 'fbelt') buildFryBelt();
  if (b.key === 'free') { G.finalPending = true; closeTree(); showMsg('FREEDOM PAID FOR... BUT THE EXIT IS GUARDED', 4); SFX.roar(); }
  save(); renderTree(); refreshBreak();
}
function openTree() {
  if (G.state !== 'play' || !G.inBreak || G.treeOpen || G.level !== 'main' || G.cine || G.picking) return;
  G.treeOpen = true; G.paused = false; show($('pause'), false);
  if (document.pointerLockElement) document.exitPointerLock();
  renderTree(); show($('tree'), true); refreshBreak();
}
function closeTree() { if (!G.treeOpen) return; G.treeOpen = false; show($('tree'), false); refreshBreak(); lock(); }
function victory(signed) {
  G.state = 'win'; if (document.pointerLockElement) document.exitPointerLock();
  const n = (G.ends.job ? 1 : 0) + (G.ends.free ? 1 : 0);
  $('winTitle').innerHTML = signed ? 'CONTRACT SIGNED<small>ENDING: THE NEW JOB</small>' : 'YOU WALKED AWAY<small>ENDING: FREE AT LAST</small>';
  $('winStats').textContent = (signed ? 'You signed on for Facility 8: the Fry Factory. It is still being built, so for now you are back on the hot dog line. A new upgrade is now in the tree: the CONVEYOR BELT. '
    : 'You left the contract on the desk and walked out a free worker. ') + 'Endings found: ' + n + ' of 2. Hot dogs canned: ' + G.kills.toLocaleString() + ' · Cans sold: ' + G.sold.toLocaleString() + ' · Waves survived: ' + (G.wave - 1)
    + '. Keep playing and go back through the exit to find the other ending.';
  show($('win'), true); refreshBreak();
}
const COST = 200000;
const fade = (op, col) => { const f = $('fade'); if (col) f.style.background = col; f.style.opacity = op; };
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const nearExit = () => !FRY && G.level === 'main' && P.y > BAL_H - 0.5 && Math.abs(P.x) < 5.5 && P.z > HZ - 6;
const canUseExit = () => nearExit() && G.inBreak && !G.cine && G.state === 'play' && (U.free || G.money >= COST);
function getPrompt() {
  if (G.state !== 'play' || G.cine || G.deadT > 0) return '';
  if (G.keyPhase === 1) return 'Grab the hot dog key';
  if (G.keyPhase === 2) return 'Take the key to the EXIT door';
  if (!nearExit()) return '';
  if (!G.inBreak) return 'Finish the wave before using the exit';
  const key = isTouch ? 'Tap the DOOR button' : 'Press F';
  if (U.free) return key + (G.won ? ' to face the Big Bun again' : ' to go through the exit');
  return G.money >= COST ? key + ' to pay $200,000 and open the exit' : 'The exit costs $200,000. You have $' + fmt(G.money);
}
function interact() {
  if (FRY || !nearExit() || G.state !== 'play' || G.cine) return;
  if (!canUseExit()) { SFX.nope(); return; }
  if (!U.free) { G.money -= COST; U.free = 1; save(); SFX.buy(); }
  if (G.treeOpen) closeTree();
  G.cine = { kind: 'exit', t: 0, step: 0, fs: 0 }; document.body.classList.add('cine'); $('cineName').textContent = ''; $('cineSub').textContent = '';
  P.sucker = false; syncSucker(); input.fireM = input.grabM = false; SFX.power(); SFX.rumble(); refreshBreak();
}
function enterBossRoom() { // anything left lying around gets sold for you on the way out
  for (const c of cans) G.money += c.val; for (const c of corpses) G.money += c.val; for (const c of P.carry) G.money += c.val;
  cans.length = 0; clearCorpses(); SHRED.queue.length = 0; clearSplats(); chunks.length = 0; clearDogs();
  coversOn = false; setLevel('boss');
}
function endCineNow() { G.cine = null; document.body.classList.remove('cine'); }
const TALK = [ // 0 = the man in the dark, 1 = you
  [0, 'Sit. ...You made quite a mess of my hot dog line.'],
  [1, 'I paid my debt. Two hundred thousand. I\'m done.'],
  [0, 'You did. Nobody has ever paid it off before.'],
  [1, 'So what do you want from me?'],
  [0, 'A worker like you is wasted out there. I own another factory.'],
  [1, '...Another one?'],
  [0, 'This one makes fries. And the fries... are restless.'],
  [1, 'And if I say no?'],
  [0, 'Then you walk out that door, and we never speak again. Your choice.'],
];
const CINES = {
  exit(c, dt) { // the door opens, you walk into the red room, and the Big Bun comes up to meet you
    c.t += dt; const t = c.t; vm.visible = false; suckVM.visible = false;
    if (t < 3.2) {
      const k = smooth((t - 0.5) / 2);
      anim.doorL.position.x = -1.1 - k * 2.2; anim.doorR.position.x = 1.1 + k * 2.2;
      camera.position.set(rand(-0.012, 0.012) * (1 - k), BAL_H + 1.7, HZ - 7 + t * 1.1); camera.lookAt(0, BAL_H + 2.1, HZ);
      if (t > 2.4) fade(1, '#000');
    } else if (c.step === 0) {
      c.step = 1; enterBossRoom(); Object.assign(P, { x: 0, y: 0, z: HZ - 4, yaw: 0, pitch: 0, vy: 0, ground: true }); fade(0);
    } else if (t < 8.2) {
      P.z = lerp(HZ - 4, 6, smooth((t - 3.2) / 5));
      camera.position.set(Math.sin(t * 2.2) * 0.06, 1.7 + Math.abs(Math.sin(t * 4.4)) * 0.07, P.z); camera.rotation.set(0.05 + Math.sin(t * 0.9) * 0.05, Math.sin((t - 3.2) * 0.75) * 0.4, 0);
      if ((c.fs -= dt) <= 0) { c.fs = 0.36; SFX.step(); }
    } else {
      if (c.step === 1) {
        c.step = 2; G.isFinal = true; G.bossWave = true; G.inBreak = false; G.spawnQ = ['FINAL']; G.spawnT = 0; setSong('final'); spawnNext();
        const d = dogs[dogs.length - 1]; d.riseDur = 3.6; c.d = d; $('cineName').textContent = d.name; $('cineSub').textContent = 'FINAL BOSS';
      }
      const d = c.d, rt = t - 8.2, sh = rt < d.riseDur ? 0.05 : 0;
      camera.position.set(rand(-sh, sh), 1.7 + rand(-sh, sh), 6 - Math.min(rt, 5) * 0.3); camera.lookAt(d.x, Math.max(1.5, d.y + d.h * 0.6), d.z);
      (d.g.userData.bottles || []).forEach((b, i) => { // he slams fresh sauce bottles into his machines
        const q = clamp((rt - d.riseDur - 0.3 - i * 0.8) / 1.0, 0, 1), up = Math.sin(q * Math.PI);
        b.position.y = 1.24 + up * 0.8; b.rotation.z = up * (i ? -1 : 1) * 2.6; b.visible = !(q > 0.42 && q < 0.5);
        if (q >= 1 && !b.userData.done) { b.userData.done = true; SFX.reload(); SFX.thump(); }
      });
      if (rt > d.riseDur + 2.6 || !dogs.includes(d)) { endCineNow(); Object.assign(P, { x: 0, z: 4.5, yaw: 0, pitch: 0.2 }); G.countdown = 0; }
    }
  },
  key(c, dt) { // the hot dog key rises out of the floor in a fountain of ketchup and mustard
    c.t += dt; const t = c.t, kx = keyObj.position.x, kz = keyObj.position.z, e = smooth((t - 0.8) / 3.2); vm.visible = false; suckVM.visible = false;
    keyObj.position.y = lerp(-1.6, 1.6, e); keyObj.rotation.y += dt * (1 + 5 * (1 - e)); keyObj.userData.halo.lookAt(camera.position);
    const jets = t < 4.6 ? 1 : Math.max(0, 1 - (t - 4.6) / 0.8);
    for (let j = 0; j < 8; j++) if (Math.random() < 0.85 * jets) { // eight jets in a ring, ketchup and mustard in turn
      const a = j / 8 * 6.283 + t * 0.5, r = 2.4, col = j % 2 ? 0xffc21a : 0xd8161a; drop(kx + Math.cos(a) * r, 0.1, kz + Math.sin(a) * r, Math.cos(a) * rand(-0.6, 0.6), rand(9, 14) * (0.6 + 0.4 * Math.sin(t * 3 + j)), Math.sin(a) * rand(-0.6, 0.6), col, 2, rand(0.07, 0.13), 15, 0.25);
    }
    if (Math.random() < 0.6) { const a = rand(6.28), r = rand(0.9, 2.0); spark(kx + Math.cos(a) * r, rand(0, 4), kz + Math.sin(a) * r, 0, rand(1, 3), 0, 0xffe9a0, 0.8, 0.028, 0); }   // golden sparkles rising
    if (!c.ring && t > 0.3) { c.ring = true; SFX.rumble(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; splat(kx + Math.cos(a) * 2.4, 0, kz + Math.sin(a) * 2.4, rand(1.2, 2), k % 2 ? 0xd9a400 : 0xb00a12); } }
    const a = 0.6 + t * 0.35, dist = lerp(8.5, 5, smooth(t / 4)); camera.position.set(clamp(kx + Math.sin(a) * dist, -HX + 2, HX - 2), lerp(1.2, 2.3, smooth(t / 4)), clamp(kz + Math.cos(a) * dist, -HZ + 2, HZ - 2)); camera.lookAt(kx, Math.max(0.8, keyObj.position.y), kz);
    if (t > 5.6) { endCineNow(); G.keyPhase = 1; heavenOff(); showMsg('GRAB THE HOT DOG KEY', 4); refreshBreak(); }
  },
  end(c, dt) { // out through the door, then the office and the contract
    c.t += dt; const t = c.t; vm.visible = false; suckVM.visible = false;
    if (t < 10.6) {
      const z0 = -HZ + 1.95, turn = smooth(t / 3.2), open = smooth((t - 3.3) / 2.2), wt = clamp((t - 5.2) / 4.6, 0, 1), walking = t > 5.2;
      room.hole.visible = false; room.beam.visible = false; room.wheel.rotation.z = -turn * 7.5; room.exL.position.x = -1.6 - open * 3.1; room.exR.position.x = 1.6 + open * 3.1; room.wheel.position.x = -open * 3.1;
      const hz = lerp(z0, -HZ - 1.2, wt), w = walking ? Math.sin(t * 7) : 0; hero.visible = true; hero.position.set(0, 0.012 + Math.abs(w) * 0.022, hz); poseHero(w);
      if (t < 3.6) { // both hands on the wheel, hauling it round hand over hand
        const grip = 1 - smooth((t - 3.2) / 0.4); heroLimbs.forEach(([g, a, k], i) => { if (i % 4 === 1) { g.rotation.x = lerp(0, 1.25 + Math.sin(t * 5 + (i > 3 ? Math.PI : 0)) * 0.3 * (1 - turn * 0.3), grip); g.rotation.z = (i > 3 ? 1 : -1) * lerp(0.08, -0.12, grip); } if (i % 4 === 3) g.rotation.x = lerp(0.3, 0.5 + Math.sin(t * 5 + (i > 3 ? Math.PI : 0)) * 0.25, grip); });
        hero.rotation.y = Math.sin(t * 5) * 0.06 * grip; hero.position.y = 0.012 + Math.abs(Math.sin(t * 5)) * 0.012 * grip;
        if (Math.floor(t * 5) !== Math.floor((t - dt) * 5) && t < 3.2) { SFX.click(); if (Math.random() < 0.4) SFX.grind(); }
      }
      if (!c.clunk && t > 3.25) { c.clunk = true; SFX.thump(); SFX.power(); }
      const zoom = smooth((t - 3.0) / 2.4);                                                                   // close on the hands and the wheel, then pull back behind him
      v1.set(lerp(1.25, 0.62, zoom) + Math.sin(t * 0.7) * 0.04, lerp(2.05, 1.72, zoom), lerp(z0 + 1.15, hz + 2.3, zoom)); camera.position.copy(v1);
      camera.lookAt(lerp(-0.35, -0.05, zoom), lerp(2.2, 1.3, zoom), lerp(-HZ + 0.9, hz - 2.5, zoom));
      if (walking && (c.fs -= dt) <= 0) { c.fs = 0.45; SFX.step(); }
      if (t > 8.6) fade(1, '#fff');
    } else if (c.step === 0) { c.step = 1; hero.visible = false; fade(1, '#000'); bossRoom.visible = false; office.visible = true; paper.position.set(0, 1.02, -0.9); paper.rotation.set(0, 0, 0); setSong(null); acOn(); }
    else if (t > 11.8) {
      if (c.step === 1) { c.step = 2; fade(0); c.li = -1; c.lt = 2.2; c.ch = 0; c.shown = -1; G.skip = false; }
      camera.position.set(Math.sin(t * 0.4) * 0.03, OFF_Y + 1.62, 1.15); camera.lookAt(0, OFF_Y + 1.72, -2);
      if (Math.random() < dt * 7) drop(0.2 + rand(-0.01, 0.01), OFF_Y + 2.58, -1.52, rand(-0.08, 0.08), rand(0.25, 0.5), rand(-0.05, 0.05), 0x5a6068, 2.6, rand(0.02, 0.04), -0.15, 0);   // cigar smoke curling up
      if (Math.floor(t) !== Math.floor(t - dt)) tone('square', Math.floor(t) % 2 ? 1900 : 1500, 900, 0.02, 0.022);                                              // a clock ticking somewhere
      if (c.step === 2) { // the conversation (click, tap or Enter moves it along)
        c.lt -= dt; c.ch += dt * 34; const cur = TALK[c.li];
        if (cur) { const n = Math.min(cur[1].length, Math.floor(c.ch)); if (n !== c.shown) { c.shown = n; $('dlgTxt').textContent = cur[1].slice(0, n); if (n % 2 === 0 && n < cur[1].length && cur[1][n] !== ' ') { const m = cur[0] ? 55 + Math.floor(rand(7)) : 38 + Math.floor(rand(6)), tt = A.ctx ? A.ctx.currentTime : 0; if (A.ctx) { voiceAt(tt, 'sawtooth', m, 0.085, cur[0] ? 0.05 : 0.075, cur[0] ? 1400 : 520, cur[0] ? 900 : 380, rand(-20, 20), 0.012); voiceAt(tt, 'triangle', m + 12, 0.07, 0.02, 2200, 1200, 0, 0.01); } } } }   // a murmur for each of them: his low, yours higher
        if (G.skip && cur && c.shown < cur[1].length) c.ch = 999;            // first press finishes the line
        else if (c.lt <= 0 || (G.skip && cur)) {
          c.li++; c.ch = 0; c.shown = -1; const nx = TALK[c.li];
          if (nx) { c.lt = 1.9 + nx[1].length * 0.06; $('dlgWho').textContent = nx[0] ? 'YOU' : '? ? ?'; $('dlg').className = nx[0] ? 'you' : 'boss'; $('dlgTxt').textContent = ''; }
          else { c.step = 3; c.pt = 0; $('dlg').className = 'hidden'; SFX.slide(); }
        }
        G.skip = false;
      } else { // then he slides the contract across the desk
        c.pt += dt; const e = 1 - Math.pow(1 - clamp(c.pt / 1.6, 0, 1), 3), up = smooth((c.pt - 2.0) / 1.1);   // it slides across... then you pick it up
        paper.position.set(0, 1.02 + up * 0.42, lerp(-0.9, 0.55, e) + up * 0.28); paper.rotation.set(up * 1.05, (1 - e) * 0.5, Math.sin(up * Math.PI) * 0.12);
        if (!c.lift && c.pt > 2.0) { c.lift = true; SFX.rustle(); }
        if (c.pt > 3.4 && c.step === 3) { c.step = 4; G.dialog = true; show($('contract'), true); if (document.pointerLockElement) document.exitPointerLock(); }
      }
    }
  },
};
const debris = [];
function startWearCine() {
  const lamps = anim.bars.filter(b => Math.abs(b.m.position.x) < HX && b.m.visible), lamp = Math.random() < 0.6 && lamps.length ? lamps[Math.floor(rand(lamps.length))] : null;
  const g = new T.Group(), x = lamp ? lamp.m.position.x : rand(-24, 24), z = lamp ? lamp.m.position.z : rand(-12, 8);
  if (lamp) { box(1.0, 0.14, 8, glow(0xcfe6ff, 3.2), 0, 0, 0, g); box(1.3, 0.2, 8.3, std(0x0c121d, 0.5, 0.7), 0, 0.14, 0, g); for (const q of [-3, 3]) box(0.05, 1.2, 0.05, std(0x0a0d12, 0.7, 0.2), 0, 0.8, q, g); }   // a light fitting
  else { box(3.6, 0.3, 3.2, std(0x121a2a, 0.4, 0.8), 0, 0, 0, g); const p = mesh(GEO.cylLo, std(0x2a3446, 0.22, 0.95), 0.6, -0.32, 0, 0.26, 4.4, 0.26, g); p.rotation.z = Math.PI / 2; box(1.2, 0.5, 1.2, std(0x1a2436, 0.3, 0.9), -1, -0.3, 0.6, g); }   // a ceiling panel and a length of pipe
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.position.set(x, WALL_H - 0.35, z); mainWorld.add(g);
  G.cine = { kind: 'wear', t: 0, g, vy: 0, lamp: !!lamp, hit: false, ht: 0, cam: findCam(x, 1.5, z, 13, 2.1, rand(6.28), {}) };
  document.body.classList.add('cine'); $('cineName').textContent = ''; $('cineSub').textContent = ''; P.sucker = false; syncSucker(); refreshBreak();
}
CINES.wear = (c, dt) => {
  c.t += dt; const g = c.g, p = g.position; vm.visible = false; suckVM.visible = false;
  if (c.t < 1.0) { // it sparks and sags first
    g.rotation.z = Math.sin(c.t * 44) * 0.035 * c.t; p.y = WALL_H - 0.35 - c.t * 0.15;
    if (Math.random() < 0.5) puff(p.x + rand(-0.5, 0.5), p.y, p.z + rand(-3, 3), Math.random() < 0.5 ? 0xffb347 : 0x9fe8ff, 3, 2.5, 0.6, 0.07, 14);
    if (Math.random() < dt * 6) SFX.zap();
  } else if (!c.hit) {
    c.vy -= 24 * dt; p.y += c.vy * dt; g.rotation.x += dt * 1.1; g.rotation.z += dt * 0.7;
    const gy = groundAt(p.x, p.z, p.y) + 0.25;
    if (p.y <= gy) { // and smashes into the floor
      p.y = gy; c.hit = true; c.ht = c.t; g.rotation.set(rand(-0.15, 0.15), rand(6.28), rand(-0.12, 0.12)); SFX.boom(); SFX.quake();
      puff(p.x, p.y + 0.3, p.z, 0xffb347, 30, 7, 0.8, 0.1, 14); puff(p.x, p.y + 0.3, p.z, 0x9fe8ff, 14, 5, 0.6, 0.08, 14);
      for (let k = 0; k < 22; k++) { if (chunks.length >= CHUNK_MAX) chunks.shift(); const q = rand(0.12, 0.3); chunks.push({ x: p.x + rand(-1.5, 1.5), y: p.y + 0.3, z: p.z + rand(-2, 2), vx: rand(-6, 6), vy: rand(2, 8), vz: rand(-6, 6), s: rand(0.05, 0.16), rx: rand(6), rz: rand(6), w: rand(-10, 10), life: rand(8, 14), col: new T.Color(q, q * 1.05, q * 1.2), rest: false, dry: true }); }
      if (c.lamp) g.children[0].material = std(0x1a2436, 0.3, 0.6);   // the bulb goes out
    }
  }
  const sh = c.hit && c.t - c.ht < 0.5 ? 0.14 : 0;
  camera.position.set(c.cam.x + rand(-sh, sh), 2.1 + rand(-sh, sh), c.cam.z); camera.lookAt(p.x, Math.max(1.2, p.y), p.z);
  if (c.hit && c.t - c.ht > 1.4) { debris.push(g); if (debris.length > 8) mainWorld.remove(debris.shift()); endCineNow(); refreshBreak(); }
};
function updateKey(dt) {
  if (G.keyPhase === 1) {
    keyObj.rotation.y += dt * 2.2; keyObj.position.y = 1.3 + Math.sin(G.time * 3) * 0.15; keyObj.userData.halo.quaternion.copy(camera.quaternion); keyObj.userData.halo.rotation.y -= keyObj.rotation.y; keyObj.userData.halo.lookAt(camera.position);
    if (Math.random() < dt * 6) spark(keyObj.position.x + rand(-0.6, 0.6), keyObj.position.y + rand(-0.6, 0.8), keyObj.position.z + rand(-0.6, 0.6), 0, rand(0.3, 1.2), 0, 0xffe9a0, 0.6, 0.022, 0);
    if (Math.hypot(P.x - keyObj.position.x, P.z - keyObj.position.z) < 1.9) { G.keyPhase = 2; keyObj.visible = false; room.beam.visible = true; room.arrow.visible = true; SFX.buy(); showMsg('YOU GOT THE HOT DOG KEY. UNLOCK THE EXIT', 4); }
  } else if (G.keyPhase === 2) { room.arrow.position.y = 10.6 + Math.sin(G.time * 3.2) * 0.6; room.arrow.rotation.y = Math.sin(G.time * 1.4) * 0.5; }
  if (G.keyPhase === 2 && P.z < -HZ + 4.5 && Math.abs(P.x) < 4) {
    room.arrow.visible = false; G.keyPhase = 3; G.cine = { kind: 'end', t: 0, step: 0, fs: 0 }; refreshBreak(); document.body.classList.add('cine'); $('cineName').textContent = ''; $('cineSub').textContent = ''; SFX.buy(); SFX.power();
  }
}
function finishEnding(signed) {
  if (signed) { // off to the new job: the fry factory loads as its own map
    G.dialog = false; show($('contract'), false); acOff(); $('dlg').className = 'hidden'; G.ends.job = true; G.won = true; G.wave++; G.keyPhase = 0; save();
    lsSet('gahdFry', '1'); lsSet('gahdFryIntro', '1'); lsSet(MAP_KEY, 'fry'); fade(1, '#000'); setTimeout(() => { location.href = location.pathname; }, 1300); return;
  }
  G.dialog = false; show($('contract'), false); acOff(); $('dlg').className = 'hidden'; G.ends[signed ? 'job' : 'free'] = true;
  endCineNow(); office.visible = false; fade(0); G.won = true; G.wave++; G.keyPhase = 0; G.inBreak = true;
  setLevel('main'); Object.assign(P, { x: 0, y: 0, z: 6, yaw: 0, pitch: 0, hp: maxHp() }); setCovers(false); save(); syncCollapse(); setSong('happy');
  victory(signed);
}
function pause() { if (G.state !== 'play' || G.paused || G.treeOpen || G.dialog || G.picking) return; G.paused = true; show($('pause'), true); }
function resume() { G.paused = false; show($('pause'), false); lock(); }
function begin(fresh) {
  initAudio(); acOff(); $('dlg').className = 'hidden'; G.tut = null; tutArrow.visible = false;
  const opening = !FRY && (fresh || !readSave()) && (!G.noSave || params.has('intro')) && !params.has('nointro');
  const fryIn = FRY && (!!lsGet('gahdFryIntro') || params.has('fryintro'));   // first day at the new job: the walk up to the doors   // the opening plays on a new game or a first visit
  if (intro.built) { intro.H.visible = false; intro.F.visible = false; intro.hands.visible = false; setLights('game'); } document.body.classList.remove('intro'); show($('slip'), false); show($('flash'), false); show($('btnSkip'), false);
  if (fresh) { for (const k in U) U[k] = 0; Object.assign(G, { wave: 1, money: 0, won: false, finalPending: false, kills: 0, sold: 0 }); if (!G.noSave) try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
  else applySave(readSave());
  if (params.has('wave')) G.wave = +params.get('wave') || 1;
  if (params.has('money')) G.money = +params.get('money') || 0;
  if (params.has('weapon')) U.weapon = clamp(+params.get('weapon') || 0, 0, 10);
  if (params.has('belt')) U.belt = clamp(+params.get('belt') || 0, 0, 6);
  P.wsel = U.weapon; P.ammoBy = {}; if (params.has('katana')) { U.katana = 1; P.wsel = KATANA; }
  clearDogs(); cans.length = 0; clearCorpses(); SHRED.queue.length = 0;
  for (const b of balls) scene.remove(b.m); balls.length = 0; clearSplats(); chunks.length = 0; G.cine = null; document.body.classList.remove('cine'); hatch.visible = false;
  for (const g of debris) mainWorld.remove(g); debris.length = 0; for (const o of loose) scene.remove(o.g); loose.length = 0;
  G.keyPhase = 0; G.dialog = false; keyObj.visible = false; hero.visible = false; office.visible = false; show($('contract'), false); fade(0); setLevel('main');
  Object.assign(P, { x: 0, y: 0, z: 6, vy: 0, yaw: 0, pitch: 0, hp: maxHp(), fuel: 5, ground: true, stam: 100, tired: false, rk: 0, sucker: false, dashT: 0, dashCd: 0, bombCd: 0 });
  G.state = 'play'; G.inBreak = true; G.paused = false; G.deadT = 0; G.isFinal = false;
  show($('title'), false); show($('win'), false); show($('hud'), true);
  buildVM(); buildSucker(); buildBelt(); applyStage(); setCovers(false); syncSucker(); syncAbilities(); syncCollapse(); setSong(calmSong()); refreshBreak(); if (!opening && !fryIn) lock();
  if (opening) startIntro(); else if (fryIn) { lsSet('gahdFryIntro', null); startFryIntro(); } else showMsg(FRY ? (G.wave === 1 ? "WELCOME TO CASEY'S FRY FACTORY" : 'WELCOME BACK TO THE FRYERS') : G.wave === 1 ? 'WELCOME TO THE FACILITY' : 'WELCOME BACK', 2.5);
}

/* ======================= THE OPENING: a knock at the door ======================= */
const IY = -600, FZ = 300, intro = { built: false };   // the house sits far below the facility; the factory front is at z = FZ
const NOTE_LINES = [[1, '...Hello? Who are you?'], [0, '. . .'], [1, 'What are you doing here this late?'], [0, 'We need your help.']];
const MORE_LINES = [[0, 'That is what is waiting inside.'], [1, 'Why me?'], [0, 'Because nobody who works there is left to ask.'], [1, 'What if I don\'t?'], [0, 'You need to pay your debt anyway.'], [1, 'HOW DO YOU KN--', 0.8], [0, 'It\'s best that you just agree. Or you\'ll see ten more of me tomorrow.'], [1, '...'], [1, 'Fine. I\'m in.']];
const PA_LINES = [[2, 'Welcome to the factory, workers... or, well. Worker.'], [2, 'We have a few problems here. Every time someone presses START, the line spits out weird, mutated hot dogs.'], [2, 'Kill them all, and you won\'t spend the rest of your life in prison for that tax fraud.'], [2, 'After all, just look at this...'], [2, '...amazing facility.'],
  [2, 'You get the point. But I would move fast. This place is in the worst condition it has ever been in.'], [2, 'Good luck, worker.']];
const DX = 3.62, DZ = -1.6, FWD = new T.Vector3(0, 0, -1), aimV = new T.Vector3();
function reach(hand, world, k, roll, ox = 0, oy = 0, oz = 0) { // move a hand a fraction k of the way out to a point in the world, with the arm pointing at it from the shoulder
  camera.updateMatrixWorld(); aimV.copy(world); camera.worldToLocal(aimV); const sx = hand === intro.L ? -0.22 : 0.22;
  hand.position.set(lerp(sx * 1.4, aimV.x + ox, k), lerp(-0.7, aimV.y + oy, k), lerp(-0.4, aimV.z + oz, k));
  v3.set(hand.position.x - sx, hand.position.y + 0.42, hand.position.z - 0.25).normalize(); hand.quaternion.setFromUnitVectors(FWD, v3); hand.rotateZ(roll);
}
function speak(w) { // 0 = the stranger (low), 1 = you, 2 = the loudspeaker (tinny)
  if (!A.ctx) return; const t = A.ctx.currentTime;
  if (w === 2) { voiceAt(t, 'square', 47 + Math.floor(rand(6)), 0.075, 0.03, 2600, 1900, rand(-15, 15), 0.008); noiseAt(t, 0.04, 0.025, 2800, A.master, 'bandpass'); }
  else voiceAt(t, 'sawtooth', w ? 55 + Math.floor(rand(7)) : 36 + Math.floor(rand(5)), 0.085, w ? 0.05 : 0.04, w ? 1400 : 420, w ? 900 : 300, rand(-20, 20), 0.012);
}
const PANEL_TEXT = ['Three nights ago. A barrel that was never meant to be on the line.', 'It went into the mix.', 'The mix woke up.', 'They did not all make it to the doors.', 'Fourteen people never clocked out.'];
Object.assign(SFX, {
  bell() { for (const [f, w] of [[659, 0], [523, 0.5]]) { tone('sine', f, f, 1.6, 0.22, w); tone('sine', f * 2, f * 2, 0.9, 0.06, w); tone('triangle', f * 3, f * 3, 0.4, 0.03, w); } },
  creak() { tone('sawtooth', 190, 95, 1.0, 0.05); tone('square', 260, 120, 0.9, 0.025, 0.05); noise(0.9, 0.04, 900); },
  cricket() { for (let i = 0; i < 3; i++) tone('sine', 4300, 4300, 0.03, 0.012, i * 0.06); },
  drone() { tone('sawtooth', 55, 49, 3.6, 0.13); tone('sawtooth', 82.5, 80, 3.6, 0.05); noise(3.4, 0.06, 240); },
  sting() { tone('sawtooth', 220, 52, 0.9, 0.2); noise(0.5, 0.3, 700); tone('sine', 90, 30, 0.6, 0.4); },
  feedback() { tone('sine', 2100, 3300, 0.6, 0.03); noise(0.25, 0.1, 2500); tone('sine', 784, 784, 0.5, 0.12, 0.6); tone('sine', 622, 622, 0.8, 0.12, 1.0); },
  tvclick() { tone('square', 1200, 1200, 0.02, 0.04); noise(0.05, 0.05, 4000); },
});
function setLights(mode) { // the game's two lights are borrowed for the opening and handed back afterwards
  if (mode === 'house') { hemi.color.set(0x5a6f9c); hemi.groundColor.set(0x14100c); hemi.intensity = 0.2; sun.color.set(0x7fa8ff); sun.intensity = 0.8; sun.position.set(0, IY + 1.3, -3.2); sun.target.position.set(0.2, IY + 0.9, 1.6); sun.castShadow = false; }
  else if (mode === 'factory') { hemi.color.set(0x6f86b8); hemi.groundColor.set(0x0a0c12); hemi.intensity = 0.5; sun.color.set(0x9fc4ff); sun.intensity = 1.1; sun.position.set(8, IY + 26, FZ + 30); sun.target.position.set(0, IY + 3, FZ); sun.castShadow = false; }
  else { hemi.color.set(FRY ? 0xfff0dc : 0xa8ccff); hemi.groundColor.set(FRY ? 0x5a4a3a : 0x0a1830); hemi.intensity = FRY ? 0.6 : 1.2; sun.color.set(FRY ? 0xfff2e2 : 0xdcebff); sun.intensity = FRY ? 1.5 : 2.0; sun.position.set(14, 44, 12); sun.target.position.set(0, 0, 0); resize(); syncCollapse(); }
  sun.target.updateMatrixWorld();
}
const bareHand = (() => { // a bare hand and a pyjama sleeve, for the scenes before you get the suit
  const S = 0xd9a684, S2 = 0xc08a69, PJ = 0x2b3550, p = [], CAPU = new T.CapsuleGeometry(1, 1.4, 5, 12), UP = new T.Vector3(0, 1, 0);
  const seg = (x, y, z, dx, dy, dz, len, r, col) => { const d = new T.Vector3(dx, dy, dz).normalize(), q = new T.Quaternion().setFromUnitVectors(UP, d), c = new T.Vector3(x, y, z).addScaledVector(d, len / 2); p.push([CAPU, new T.Matrix4().compose(c, q, new T.Vector3(r, (len + r * 1.2) / 3.4, r)), col]); return [x + d.x * len, y + d.y * len, z + d.z * len]; };
  const cylZ = (a, b, len) => { const g = new T.CylinderGeometry(a, b, len, 20); g.rotateX(Math.PI / 2); return g; };
  p.push([EYE, M4(0, 0, 0, 0.05, 0.033, 0.062), S], [EYE, M4(0, -0.018, 0.004, 0.042, 0.016, 0.052), S2]);
  for (let i = 0; i < 4; i++) { const x = -0.039 + i * 0.026, L = [0.95, 1.05, 1, 0.8][i]; let e = [x, 0.008, -0.05]; [[0.3, 0.042, 0.0135], [1.15, 0.03, 0.0125], [2.2, 0.024, 0.0115]].forEach(([a, len, r], k) => { if (k) p.push([EYE, M4(e[0], e[1], e[2], r * 1.08), S2]); e = seg(e[0], e[1], e[2], 0, -Math.sin(a), -Math.cos(a), len * L, r, S); }); p.push([EYE, M4(e[0], e[1] + 0.006, e[2] + 0.004, 0.009, 0.004, 0.009), 0xf0cdb6]); }
  const t = seg(-0.042, -0.004, -0.004, -0.5, -0.3, -0.81, 0.045, 0.016, S); seg(t[0], t[1], t[2], -0.08, -0.6, -0.8, 0.032, 0.014, S);
  p.push([cylZ(0.034, 0.03, 0.12), M4(0, -0.004, 0.1), S], [cylZ(0.085, 0.046, 1.3), M4(0, -0.01, 0.8), PJ], [TORUS, M4(0, -0.006, 0.155, 0.048, 0.048, 0.06), 0x3a4870]);
  return { geo: merge(p), mat: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }) };
})();
function buildIntro() {
  if (intro.built) return; intro.built = true; THEME = FRY;
  const H = intro.H = new T.Group(); H.position.y = IY; H.visible = false; scene.add(H);
  const F = intro.F = new T.Group(); F.position.set(0, IY, FZ); F.visible = false; scene.add(F);
  const bx = (w, h, d, m, x, y, z, par) => box(w, h, d, typeof m === 'number' ? std(m, 0.85, 0) : m, x, y, z, par || H), black = glow(0x000000, 1);
  const tex = (w, h, rx, ry, draw) => { const t = canvasTex(w, h, draw); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  // ---------- the living room ----------
  const wood = tex(512, 512, 3, 3, (g) => { for (let i = 0; i < 8; i++) { const c = 60 + rand(-12, 12); g.fillStyle = 'rgb(' + (c + 26) + ',' + c + ',' + (c - 22) + ')'; g.fillRect(0, i * 64, 512, 64); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, i * 64, 512, 2); const o = rand(512); g.fillRect(o, i * 64, 2, 64); g.fillRect((o + 260) % 512, i * 64, 2, 64); for (let k = 0; k < 26; k++) { g.strokeStyle = 'rgba(30,18,8,' + rand(0.08, 0.25) + ')'; g.beginPath(); const y = i * 64 + rand(4, 60); g.moveTo(0, y); g.bezierCurveTo(170, y + rand(-5, 5), 340, y + rand(-5, 5), 512, y); g.stroke(); } } });
  const fl = new T.Mesh(new T.PlaneGeometry(9, 6.4), new T.MeshStandardMaterial({ map: wood, roughness: 0.42 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -0.5); H.add(fl);
  const wall = tex(128, 128, 4, 2, (g) => { g.fillStyle = '#6a6256'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.06)'; g.fillRect(rand(128), rand(128), 2, 2); } });
  const wm = new T.MeshStandardMaterial({ map: wall, roughness: 0.95 }), trim = std(0xd8d2c4, 0.6, 0);
  bx(9.2, 2.8, 0.2, wm, 0, 1.4, -3.8); bx(9.2, 2.8, 0.2, wm, 0, 1.4, 2.8); bx(0.2, 2.8, 6.8, wm, -4.6, 1.4, -0.5); bx(9.2, 0.2, 6.8, std(0x8a8478, 0.95, 0), 0, 2.9, -0.5);
  bx(0.2, 2.8, 1.72, wm, 4.6, 1.4, -2.94); bx(0.2, 2.8, 3.76, wm, 4.6, 1.4, 0.92); bx(0.2, 0.68, 1.0, wm, 4.6, 2.46, -1.5);                 // the wall with the front door in it
  bx(9, 0.1, 0.03, trim, 0, 0.05, -3.69); bx(0.03, 0.1, 6.6, trim, -4.49, 0.05, -0.5); for (const z of [-2.03, -0.97]) bx(0.24, 2.14, 0.07, trim, 4.6, 1.07, z); bx(0.24, 0.08, 1.14, trim, 4.6, 2.14, -1.5);
  bx(1.9, 0.46, 0.42, 0x2a2018, 0, 0.23, -3.45); bx(1.56, 0.9, 0.06, std(0x08090b, 0.3, 0.6), 0, 1.2, -3.55); bx(0.3, 0.04, 0.2, 0x08090b, 0, 0.5, -3.5);  // TV stand and TV
  intro.tv = new T.Mesh(new T.PlaneGeometry(1.46, 0.8), new T.MeshBasicMaterial({ color: 0x4a6aa8, fog: false })); intro.tv.position.set(0, 1.2, -3.515); H.add(intro.tv);
  intro.tvGlow = new T.Mesh(new T.PlaneGeometry(5, 3.4), new T.MeshBasicMaterial({ map: blobLight, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false, color: 0x4a6aa8, fog: false })); intro.tvGlow.position.set(0, 1.2, -3.5); H.add(intro.tvGlow);
  const clk = new T.Mesh(new T.PlaneGeometry(0.3, 0.1), new T.MeshBasicMaterial({ map: canvasTex(128, 44, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 44); g.fillStyle = '#ff2a1a'; g.font = '900 34px Courier New'; g.textAlign = 'center'; g.fillText('11:47', 64, 34); }), fog: false })); clk.position.set(0.6, 0.38, -3.235); H.add(clk);
  const sofa = new T.MeshStandardMaterial({ color: 0x3c4a5c, roughness: 0.95, bumpMap: tex(64, 64, 6, 6, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(i, 0, 2, 64); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, i, 64, 2); } }), bumpScale: 1.5 });
  bx(2.7, 0.42, 1.05, sofa, 0, 0.21, 1.6); bx(2.7, 0.75, 0.3, sofa, 0, 0.8, 2.1); for (const s of [-1, 1]) { bx(0.3, 0.64, 1.05, sofa, s * 1.5, 0.32, 1.6); const cu = mesh(GEO.sphere, sofa, s * 0.62, 0.5, 1.55, 0.6, 0.12, 0.46, H); }
  mesh(GEO.sphere, std(0x8a3a2a, 0.9, 0), -1.05, 0.66, 1.75, 0.3, 0.2, 0.22, H); bx(1.5, 0.05, 0.9, 0x5a4634, 0.3, 0.6, 1.72).rotation.set(0.05, 0.1, 0.04);        // a pillow, a blanket
  for (const s of [-1, 1]) { const lg = mesh(GEO.cap, std(0x2b3550, 0.9, 0), 0.15 + s * 0.11, 0.56, 0.72, 0.32, 0.62, 0.32, H); lg.rotation.x = Math.PI / 2 - 0.12; const ft = mesh(GEO.cap, std(0xdcdcdc, 0.9, 0), 0.15 + s * 0.11, 0.56, 0.14, 0.22, 0.17, 0.17, H); ft.rotation.x = -0.25; }   // your legs, feet up on the table
  bx(1.3, 0.05, 0.62, std(0x3a2a1c, 0.35, 0), 0.15, 0.43, 0.12); for (const [x, z] of [[-0.45, -0.14], [0.75, -0.14], [-0.45, 0.38], [0.75, 0.38]]) bx(0.05, 0.42, 0.05, 0x2a1c12, x, 0.21, z);
  mesh(GEO.cylLo, std(0xe8e2d6, 0.4, 0), -0.25, 0.51, 0.02, 0.045, 0.1, 0.045, H); bx(0.36, 0.035, 0.36, 0xb89a6a, 0.62, 0.475, 0.3).rotation.y = 0.3; bx(0.22, 0.012, 0.3, 0x9a2a2a, 0.05, 0.465, -0.08).rotation.y = -0.4;
  const rug = new T.Mesh(new T.PlaneGeometry(3, 2.1), new T.MeshStandardMaterial({ map: canvasTex(256, 180, (g) => { g.fillStyle = '#4a2420'; g.fillRect(0, 0, 256, 180); g.strokeStyle = '#b8935a'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 160); g.lineWidth = 2; g.strokeRect(24, 24, 208, 132); for (let i = 0; i < 6; i++) { g.strokeRect(50 + i * 28, 60, 16, 60); } }), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.15, 0.012, 0.3); H.add(rug);
  bx(0.06, 1.3, 1.5, trim, -4.48, 1.5, -0.6); const win = new T.Mesh(new T.PlaneGeometry(1.36, 1.16), new T.MeshBasicMaterial({ color: 0x1a2c4a, fog: false })); win.rotation.y = Math.PI / 2; win.position.set(-4.44, 1.5, -0.6); H.add(win);
  for (let i = 0; i < 11; i++) bx(0.02, 0.06, 1.38, 0xc8c2b4, -4.42, 0.98 + i * 0.105, -0.6).rotation.z = 0.5;                                                     // blinds
  const moon = new T.Mesh(new T.PlaneGeometry(2.2, 1.6), new T.MeshBasicMaterial({ map: canvasTex(128, 96, (g) => { for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(120,160,230,.5)'; g.fillRect(8, 6 + i * 10, 112, 5); } }), transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, fog: false })); moon.rotation.x = -Math.PI / 2; moon.rotation.z = 0.3; moon.position.set(-2.9, 0.014, -0.4); H.add(moon);
  bx(0.34, 2.0, 1.3, 0x2a2018, -4.3, 1.0, -2.7); for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) bx(0.22, rand(0.26, 0.38), 0.1, [0x7a2a2a, 0x2a4a6a, 0x3a5a3a, 0x8a7a3a, 0x4a3a5a][Math.floor(rand(5))], -4.22, 0.3 + r * 0.48, -3.25 + k * 0.135);   // bookshelf
  mesh(GEO.cylLo, 0x1a1a1a === 0 ? null : std(0x1a1a1a, 0.5, 0.5), 3.6, 0.8, 2.2, 0.025, 1.6, 0.025, H); mesh(new T.CylinderGeometry(0.14, 0.24, 0.3, 20, 1, true), std(0xc8b48a, 0.8, 0, { side: T.DoubleSide }), 3.6, 1.7, 2.2, 1, 1, 1, H);   // floor lamp (off)
  mesh(GEO.cylLo, std(0x6a4a3a, 0.8, 0), -3.7, 0.25, 2.2, 0.22, 0.5, 0.22, H); for (let i = 0; i < 7; i++) mesh(GEO.sphere, std(0x1f5a2e, 0.8, 0), -3.7 + rand(-0.25, 0.25), 0.75 + rand(0.5), 2.2 + rand(-0.25, 0.25), 0.22, 0.1, 0.12, H).rotation.set(rand(3), rand(3), rand(3));   // a plant
  for (const [x, y, w, h, c] of [[-2.2, 1.7, 0.6, 0.8, 0x4a5a7a], [2.3, 1.75, 0.9, 0.6, 0x7a5a4a], [3.2, 1.6, 0.4, 0.5, 0x5a6a4a]]) { bx(w + 0.08, h + 0.08, 0.03, 0x1a140e, x, y, -3.68); const pc = new T.Mesh(new T.PlaneGeometry(w, h), std(c, 0.9, 0)); pc.position.set(x, y, -3.66); H.add(pc); }
  bx(0.9, 0.02, 0.6, 0x3a3020, 4.0, 0.012, -1.5);                                                                                                               // doormat
  intro.hinge = new T.Group(); intro.hinge.position.set(4.56, 0, -1.03); H.add(intro.hinge);
  bx(0.06, 2.08, 0.94, std(0x5a3a26, 0.5, 0), 0, 1.04, -0.47, intro.hinge); for (const y of [0.55, 1.5]) bx(0.07, 0.62, 0.66, std(0x4a2e1e, 0.5, 0), 0, y, -0.47, intro.hinge);
  { const brass = std(0xc8a24a, 0.2, 1); mesh(GEO.sphere, brass, 0.06, 1.0, -0.84, 0.035, 0.035, 0.035, intro.hinge); bx(0.02, 0.17, 0.06, brass, -0.04, 1.0, -0.84, intro.hinge); bx(0.035, 0.03, 0.15, brass, -0.085, 1.0, -0.78, intro.hinge); intro.knob = mesh(GEO.sphere, brass, -0.085, 1.0, -0.84, 0.03, 0.03, 0.03, intro.hinge); }
  // ---------- outside: night, and someone on the step ----------
  const gnd = new T.Mesh(new T.PlaneGeometry(40, 40), std(0x0a0c0e, 1, 0)); gnd.rotation.x = -Math.PI / 2; gnd.position.set(24, -0.14, -1.5); H.add(gnd); bx(1.6, 0.14, 1.6, 0x2a2a2a, 5.5, -0.07, -1.5);
  const haze = new T.Mesh(new T.PlaneGeometry(22, 14), new T.MeshBasicMaterial({ map: blobLight, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, color: 0x2c4468, fog: false })); haze.rotation.y = -Math.PI / 2; haze.position.set(20, 3.5, -3); H.add(haze);
  bx(0.12, 6, 0.12, black, 17, 3, -7); mesh(GEO.sphere, glow(0xffe2a8, 4), 17, 6, -6.6, 0.16, 0.16, 0.16, H); for (const [x, z, w, h] of [[26, -14, 8, 6], [27, 6, 9, 7], [30, -3, 7, 5]]) { bx(1, h, w, black, x, h / 2, z); bx(0.05, 0.6, 0.5, glow(0xffc86a, 1.2), x - 0.53, h * 0.55, z + 1.2); }
  const fig = intro.fig = new T.Group(); fig.position.set(5.75, -0.14, -1.5); H.add(fig);                                                                      // blacked out against the streetlight
  mesh(new T.LatheGeometry([[0.001, 0], [0.3, 0], [0.27, 0.5], [0.2, 0.98], [0.23, 1.25], [0.26, 1.46], [0.1, 1.56], [0.001, 1.57]].map(p => new T.Vector2(p[0], p[1])), 24), black, 0, 0, 0, 1.15, 1, 0.75, fig);
  mesh(GEO.sphere, black, 0, 1.72, 0, 0.115, 0.14, 0.125, fig); mesh(GEO.cyl, black, 0, 1.83, 0, 0.26, 0.02, 0.26, fig); mesh(GEO.cyl, black, 0, 1.91, 0, 0.135, 0.15, 0.135, fig);
  intro.figArm = new T.Group(); intro.figArm.position.set(0.27, 1.42, 0); fig.add(intro.figArm); mesh(GEO.cap, black, 0, -0.3, 0, 0.26, 0.4, 0.26, intro.figArm); intro.figHand = new T.Object3D(); intro.figHand.position.set(0, -0.62, 0); intro.figArm.add(intro.figHand);
  mesh(GEO.cap, black, -0.27, 1.12, 0, 0.26, 0.4, 0.26, fig);
  intro.slip = new T.Mesh(new T.PlaneGeometry(0.15, 0.2), new T.MeshBasicMaterial({ map: canvasTex(96, 128, (g) => { g.fillStyle = '#e9e2cc'; g.fillRect(0, 0, 96, 128); g.fillStyle = '#3a3428'; for (let i = 0; i < 9; i++) g.fillRect(10, 16 + i * 12, 60 + (i * 37) % 18, 3); }), side: T.DoubleSide, fog: false })); intro.slip.material.color.setScalar(0.5); intro.slip.visible = false; H.add(intro.slip);
  // ---------- your hands, before the suit ----------
  const hands = intro.hands = new T.Group(); hands.visible = false; camera.add(hands);
  intro.R = new T.Group(); intro.L = new T.Group(); hands.add(intro.R, intro.L); intro.R.add(new T.Mesh(bareHand.geo, bareHand.mat)); const lm = new T.Mesh(bareHand.geo, bareHand.mat); lm.scale.x = -1; intro.L.add(lm);
  intro.remote = new T.Group(); intro.R.add(intro.remote); box(0.046, 0.02, 0.19, std(0x111316, 0.4, 0.2), 0, 0.045, -0.07, intro.remote); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) box(0.008, 0.004, 0.008, std(0x5a6068, 0.5, 0), -0.012 + k * 0.012, 0.057, -0.03 - r * 0.022, intro.remote); box(0.01, 0.005, 0.01, glow(0xff2a1a, 3), 0, 0.057, -0.15, intro.remote);
  // ---------- Joey's Brilliant Weiners, from the car park: black panels and neon, the same look as the inside ----------
  const nB = glow(BLUE, 3), nC = glow(CYAN, 2.4), dk = std(0x0e1522, 0.25, 0.9), dk2 = std(0x141c2b, 0.3, 0.85), lampM = glow(0xcfe6ff, 4);
  const asph = tex(512, 512, 10, 8, (g) => { g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 6000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(120,150,200,.05)' : 'rgba(0,0,0,.25)'; g.fillRect(rand(512), rand(512), rand(1, 3), rand(1, 3)); } for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = rand(1, 3); let x = rand(512), y = rand(512); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += rand(-50, 50); y += rand(-50, 50); g.lineTo(x, y); } g.stroke(); } });
  const lot = new T.Mesh(new T.PlaneGeometry(120, 90), new T.MeshStandardMaterial({ map: asph, roughness: 0.7, metalness: 0.2, envMapIntensity: 0.25 })); lot.rotation.x = -Math.PI / 2; lot.position.set(0, 0, 25); F.add(lot);
  for (let i = -4; i <= 4; i++) { const ln = new T.Mesh(new T.PlaneGeometry(0.14, 5), new T.MeshBasicMaterial({ color: 0x3df2ff, transparent: true, opacity: 0.28 })); ln.rotation.x = -Math.PI / 2; ln.position.set(i * 3.2 + (i >= 0 ? 4 : -4), 0.012, 13); F.add(ln); }
  const panel = tex(512, 512, 8, 2, (g) => { g.fillStyle = '#0a0f19'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#0d1422' : '#0b111c'; g.fillRect(6, i * 128 + 6, 500, 116); } g.strokeStyle = '#05080e'; g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); } g.beginPath(); g.moveTo(3, 0); g.lineTo(3, 512); g.stroke(); g.fillStyle = '#16233a'; g.fillRect(60, 150, 120, 14); g.fillRect(330, 300, 90, 60); g.fillRect(380, 40, 70, 10); });
  bx(48, 9, 22, new T.MeshStandardMaterial({ map: panel, roughness: 0.45, metalness: 0.5 }), 0, 4.5, -11, F); bx(48.3, 5, 22.3, std(0x0b111c, 0.4, 0.6), 0, 11.5, -11, F); bx(49, 0.4, 23, dk, 0, 14.2, -11, F);
  bx(48.4, 0.14, 0.1, nB, 0, 0.12, 0.06, F); bx(48.5, 0.1, 0.1, nC, 0, 9.0, 0.22, F); bx(49.1, 0.12, 0.12, nC, 0, 14.46, 0.52, F);                 // neon along the base, the middle and the roofline
  for (const s of [-1, 1]) bx(0.25, 14.2, 0.25, nB, s * 24.1, 7.1, 0.1, F); for (const x of [-20.5, -9.5, 9.5, 20.5]) bx(0.08, 8.7, 0.08, nB, x, 4.6, 0.06, F); for (const x of [-12, 12]) bx(8, 0.06, 0.06, nB, x, 11.6, 0.22, F);
  const sign = new T.Mesh(new T.PlaneGeometry(26, 5.6), new T.MeshBasicMaterial({ map: canvasTex(2048, 440, (g, w, h) => { // a neon sign
    g.fillStyle = '#04070d'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#3df2ff'; g.shadowColor = '#3df2ff'; g.shadowBlur = 26; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36);
    if (FRY) { // the mascot: a carton of fries in neon tubing
      g.save(); g.translate(250, 235); g.rotate(-0.12); g.lineWidth = 9; g.lineJoin = 'round'; g.shadowBlur = 26;
      g.strokeStyle = '#ffe14d'; g.shadowColor = '#ffd23c'; for (let i = 0; i < 7; i++) { const x = -78 + i * 26, top = -150 + Math.abs(i - 3) * 16 + (i % 2) * 14; g.beginPath(); g.moveTo(x, -20); g.lineTo(x + (i - 3) * 5, top); g.stroke(); }
      g.strokeStyle = '#ff5a3a'; g.shadowColor = '#ff2d1a'; g.beginPath(); g.moveTo(-110, -30); g.lineTo(-78, 130); g.lineTo(78, 130); g.lineTo(110, -30); g.quadraticCurveTo(0, 14, -110, -30); g.stroke();
      g.strokeStyle = '#fff'; g.shadowColor = '#ffb347'; g.lineWidth = 6; for (const ex of [-30, 30]) { g.beginPath(); g.ellipse(ex, 40, 15, 19, 0, 0, 7); g.stroke(); } g.beginPath(); g.arc(0, 74, 28, 0.3, 2.8); g.stroke(); g.restore();
    }
    g.save(); g.translate(250, 225); g.rotate(-0.25); g.lineWidth = 9; if (FRY) g.globalAlpha = 0;                                                                          // the mascot, in neon tubing
    g.strokeStyle = '#ffb347'; g.shadowColor = '#ff8a1f'; g.beginPath(); g.ellipse(0, 30, 190, 68, 0, 0, 7); g.stroke();
    g.strokeStyle = '#ff5a6e'; g.shadowColor = '#ff2d5e'; g.beginPath(); g.ellipse(0, -18, 215, 52, 0, 0, 7); g.stroke();
    g.strokeStyle = '#ffe14d'; g.shadowColor = '#ffd23c'; g.beginPath(); g.moveTo(-170, -22); for (let i = 0; i < 9; i++) g.quadraticCurveTo(-150 + i * 40, i % 2 ? -50 : 6, -130 + i * 40, -22); g.stroke();
    g.strokeStyle = '#fff'; g.shadowColor = '#3df2ff'; g.lineWidth = 6; for (const ex of [70, 130]) { g.beginPath(); g.ellipse(ex, -44, 17, 21, 0, 0, 7); g.stroke(); } g.beginPath(); g.arc(100, -8, 30, 0.3, 2.8); g.stroke(); g.restore(); g.globalAlpha = 1;
    const neon = (str, x, y, font, col) => { g.font = font; g.textAlign = 'center'; g.shadowColor = col; g.shadowBlur = 30; g.fillStyle = col; g.fillText(str, x, y); g.fillText(str, x, y); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.75; g.fillText(str, x, y); g.globalAlpha = 1; };
    neon(FRY ? "Casey's" : "Joey's", 1240, 170, 'italic 700 150px Georgia, serif', '#3df2ff'); neon(FRY ? 'FRY FACTORY' : 'BRILLIANT WEINERS', 1240, 330, '900 128px Arial Black, Arial', '#1b7cff'); neon(FRY ? 'FACILITY 8  ·  FRESH EVERY SHIFT  ·  "CRISPY. GOLDEN. ALIVE."' : 'PLANT No. 7  ·  FULLY AUTOMATED  ·  "A FRANK YOU CAN TRUST"', 1240, 392, '700 34px Arial', '#8fc7ff');
  }), fog: false })); sign.material.color.setScalar(1.7); sign.position.set(0, 17.6, 0.4); F.add(sign);
  bx(26.6, 6.2, 0.4, dk, 0, 17.6, 0.15, F); for (const x of [-11, -4, 4, 11]) bx(0.3, 1.4, 0.3, dk, x, 14.6, 0.2, F);
  for (let i = 0; i < 9; i++) { if (i === 4) continue; const x = -20 + i * 5, lit = i === 1 ? glow(BLUE, 1.4) : i === 6 ? glow(0xff2d5e, 1.3) : i === 3 ? glow(CYAN, 0.8) : null; bx(2.6, 1.9, 0.14, dk, x, 5.6, 0.02, F); const w = new T.Mesh(new T.PlaneGeometry(2.3, 1.6), lit || std(0x06090d, 0.08, 0.6)); w.position.set(x, 5.6, 0.1); F.add(w); for (const q of [-0.6, 0, 0.6]) bx(0.05, 1.6, 0.05, dk, x + q, 5.6, 0.12, F); bx(2.6, 0.05, 0.05, nB, x, 4.6, 0.1, F); }
  bx(4.4, 0.24, 2.0, dk, 0, 3.15, 1.0, F); bx(4.4, 0.06, 0.06, nC, 0, 3.05, 2.0, F); bx(2.5, 2.7, 0.3, dk, 0, 1.35, 0.02, F); mesh(GEO.sphere, lampM, 0, 2.95, 0.5, 0.11, 0.07, 0.11, F);   // awning, doorway, lamp
  for (const s of [-1, 1]) bx(0.07, 2.7, 0.07, nC, s * 1.32, 1.35, 0.22, F);
  const pool = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: blobLight, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, color: 0x9fc4ff, fog: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.02, 2.4); F.add(pool);
  intro.exitLight = bx(2.2, 2.5, 0.05, glow(0xffffff, 3), 0, 1.25, -0.2, F); intro.exitLight.visible = false; intro.fd = [];
  for (const s of [-1, 1]) { const hg = new T.Group(); hg.position.set(s * 1.1, 0, 0.2); F.add(hg); bx(1.08, 2.46, 0.07, std(0x151f31, 0.25, 0.9), -s * 0.55, 1.23, 0, hg); bx(0.36, 0.5, 0.02, glow(BLUE, 1.1), -s * 0.55, 1.7, 0.04, hg); bx(0.03, 2.46, 0.02, glow(CYAN, 3), -s * 1.06, 1.23, 0.04, hg); bx(0.05, 0.5, 0.05, std(0xc8ccd4, 0.2, 1), -s * 0.9, 1.1, 0.07, hg); bx(0.8, 0.03, 0.02, nB, -s * 0.55, 0.5, 0.04, hg); intro.fd.push(hg); }
  const plate = new T.Mesh(new T.PlaneGeometry(1.5, 0.3), new T.MeshBasicMaterial({ map: canvasTex(512, 100, (g) => { g.fillStyle = '#05080e'; g.fillRect(0, 0, 512, 100); g.fillStyle = '#3df2ff'; g.shadowColor = '#3df2ff'; g.shadowBlur = 14; g.font = '900 52px Arial'; g.textAlign = 'center'; g.fillText('STAFF ENTRANCE', 256, 68); }), fog: false })); plate.material.color.setScalar(1.5); plate.position.set(0, 2.72, 0.19); F.add(plate);
  const stripeB = tex(256, 64, 3, 1, (g) => { g.fillStyle = '#10161f'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1b7cff'; for (let x = -64; x < 256; x += 48) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 24, 64); g.lineTo(x + 56, 0); g.lineTo(x + 32, 0); g.fill(); } });
  const stripeM = new T.MeshStandardMaterial({ map: stripeB, roughness: 0.4, metalness: 0.6, emissiveMap: stripeB, emissive: new T.Color(0x3366ff), emissiveIntensity: 0.9 });
  const fenceT = tex(64, 64, 40, 3, (g) => { g.strokeStyle = 'rgba(61,242,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); });
  for (const s of [-1, 1]) {
    bx(6, 4.2, 0.2, dk2, s * 15, 2.5, 0.05, F); const sh = new T.Mesh(new T.PlaneGeometry(6, 4.2), holoMat(BLUE, 3, 1.5, 0.5)); sh.position.set(s * 15, 2.5, 0.2); F.add(sh);                  // loading docks sealed with holo shields
    bx(6.4, 0.3, 0.3, stripeM, s * 15, 0.5, 0.25, F); bx(7, 1.0, 2.2, dk, s * 15, 0.5, 1.2, F); bx(7, 0.06, 0.06, nC, s * 15, 1.02, 2.28, F);
    mesh(GEO.cyl, dk, s * 17, 20, -9, 1.15, 14, 1.15, F); for (const y of [15, 19, 23, 26.6]) { const t = new T.Mesh(new T.TorusGeometry(1.2, 0.07, 8, 32), y > 26 ? nB : nC); t.rotation.x = Math.PI / 2; t.position.set(s * 17, y, -9); F.add(t); }   // stacks
    const bl = mesh(GEO.sphere, glow(0xff2a1a, 4), s * 17, 27.3, -9, 0.2, 0.2, 0.2, F); (intro.blink = intro.blink || []).push(bl);
    bx(0.16, 7, 0.16, dk, s * 8.5, 3.5, 15, F); bx(1.6, 0.12, 0.16, dk, s * 7.8, 7, 15, F); mesh(GEO.sphere, lampM, s * 7.1, 6.9, 15, 0.2, 0.1, 0.2, F); bx(0.05, 6.4, 0.05, nB, s * 8.5, 3.4, 15.1, F);       // car park lamps
    const lp = new T.Mesh(new T.PlaneGeometry(11, 11), pool.material); lp.rotation.x = -Math.PI / 2; lp.position.set(s * 7.1, 0.02, 15); F.add(lp);
    const fence = new T.Mesh(new T.PlaneGeometry(40, 3), new T.MeshBasicMaterial({ map: fenceT, transparent: true, side: T.DoubleSide, opacity: 0.4 })); fence.rotation.y = Math.PI / 2; fence.position.set(s * 26, 1.5, 20); F.add(fence); for (let z = 0; z <= 40; z += 5) bx(0.1, 3.1, 0.1, dk, s * 26, 1.55, z, F);
  }
  bx(2.6, 3, 6, dk2, -17, 2.2, 6, F); bx(2.4, 2.1, 2, dk, -17, 1.55, 10.1, F); bx(2.2, 0.8, 0.06, glow(BLUE, 0.6), -17, 2.1, 11.12, F); bx(0.06, 0.1, 6, nC, -15.68, 1.2, 6, F); for (const x of [-17.9, -16.1]) bx(0.3, 0.14, 0.05, glow(0xff2d2d, 3), x, 1.0, 2.98, F);   // a delivery truck
  for (const [x, z] of [[-18.2, 4.4], [-15.8, 4.4], [-18.2, 9.8], [-15.8, 9.8]]) mesh(GEO.cyl, black, x, 0.45, z, 0.45, 0.3, 0.45, F).rotation.z = Math.PI / 2;
  for (const [x, z, r] of [[3.5, 9, 2.2], [-5, 17, 3], [9, 21, 1.8]]) { const pd = new T.Mesh(new T.CircleGeometry(r, 28), new T.MeshStandardMaterial({ color: 0x05070a, roughness: 0.04, metalness: 0.9, envMapIntensity: 0.6 })); pd.rotation.x = -Math.PI / 2; pd.scale.y = 0.6; pd.position.set(x, 0.016, z); F.add(pd); }
  for (const [x, q] of [[9, 1.8], [11.4, 1.3]]) { bx(q, q, q, std(0x121b2b, 0.35, 0.8), x, q / 2, 1.6, F); bx(q * 0.7, 0.06, q * 0.7, nB, x, q + 0.03, 1.6, F); }                                  // crates
  const mn = new T.Mesh(new T.CircleGeometry(3, 32), new T.MeshBasicMaterial({ color: 0xdfe8f5, fog: false })); mn.position.set(-26, 44, -80); F.add(mn); const mh = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ map: blobLight, transparent: true, opacity: 0.25, blending: T.AdditiveBlending, depthWrite: false, color: 0x6f86b8, fog: false })); mh.position.set(-26, 44, -79); F.add(mh);
  { // the suitcase you carry on your first day at the fry factory
    const c = intro.case = new T.Group(), lea = std(0x6a4426, 0.55, 0.05), dk = std(0x3a2414, 0.6, 0.05), br = std(0xc8a24a, 0.25, 1); c.visible = false; intro.R.add(c);
    box(0.1, 0.3, 0.44, lea, 0, -0.2, -0.03, c); for (const z of [-0.2, 0.14]) box(0.108, 0.3, 0.035, dk, 0, -0.2, z, c); for (const y of [-0.06, -0.34]) box(0.104, 0.02, 0.45, dk, 0, y, -0.03, c);
    for (const z of [-0.12, 0.06]) box(0.112, 0.045, 0.04, br, 0, -0.075, z, c); const h = new T.Mesh(new T.TorusGeometry(0.055, 0.011, 8, 20, Math.PI), dk); h.rotation.y = Math.PI / 2; h.position.set(0, -0.045, -0.03); c.add(h);
  }
  THEME = false; themeObj(intro.F);
}
/* ---------- the flashback: five still pictures ---------- */
function drawPanel(i, g) {
  const W = 960, Hh = 540; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.shadowBlur = 0; g.fillStyle = '#05060a'; g.fillRect(0, 0, W, Hh);
  const person = (x, y, s, lean = 0, up = 0) => { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(lean); g.fillStyle = g.strokeStyle = '#000'; g.lineCap = 'round'; g.beginPath(); g.arc(0, -98, 13, 0, 7); g.fill(); g.lineWidth = 26; g.beginPath(); g.moveTo(0, -78); g.lineTo(0, -34); g.stroke(); g.lineWidth = 11; g.beginPath(); g.moveTo(-4, -32); g.lineTo(-16, 0); g.moveTo(4, -32); g.lineTo(18, -2); g.moveTo(-8, -74); g.lineTo(-26, up ? -112 : -44); g.moveTo(8, -74); g.lineTo(27, up ? -108 : -48); g.stroke(); g.restore(); };
  const monster = (x, y, w, h, rot = 0, eyes = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#060000'; g.beginPath(); g.roundRect(-w / 2, -h, w, h, w / 2); g.fill(); if (eyes) { g.fillStyle = '#ff2a1a'; g.shadowColor = '#f00'; g.shadowBlur = 18; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * w * 0.2, -h * 0.76, w * 0.1, w * 0.06, s * 0.4, 0, 7); g.fill(); } g.shadowBlur = 0; g.fillStyle = '#e8dcc0'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-w * 0.28 + k * w * 0.11, -h * 0.6); g.lineTo(-w * 0.23 + k * w * 0.11, -h * 0.5); g.lineTo(-w * 0.18 + k * w * 0.11, -h * 0.6); g.fill(); } } g.restore(); };
  const glowAt = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  if (i === 0) { // someone tips a barrel into the vat
    glowAt(480, 380, 520, 'rgba(60,90,70,.5)'); g.fillStyle = '#1a2026'; g.fillRect(0, 150, W, 14); for (let x = 0; x < W; x += 60) g.fillRect(x, 96, 6, 60); g.fillRect(0, 92, W, 8);
    g.fillStyle = '#262e36'; g.beginPath(); g.moveTo(170, 290); g.lineTo(790, 290); g.lineTo(730, 540); g.lineTo(230, 540); g.fill(); g.fillStyle = '#c98a8a'; g.beginPath(); g.ellipse(480, 292, 310, 54, 0, 0, 7); g.fill(); g.fillStyle = '#b06e70'; g.beginPath(); g.ellipse(480, 298, 270, 38, 0, 0, 7); g.fill();
    person(560, 150, 1.25, -0.25); g.save(); g.translate(640, 96); g.rotate(1.9); g.fillStyle = '#c8b020'; g.fillRect(-34, -52, 68, 104); g.fillStyle = '#111'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.fillStyle = '#c8b020'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 20, k * 2.094, k * 2.094 + 1.05); g.fill(); } g.restore();
    g.strokeStyle = '#7dff5a'; g.shadowColor = '#3dff2a'; g.shadowBlur = 30; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(596, 120); g.quadraticCurveTo(540, 170, 520, 286); g.stroke(); g.shadowBlur = 0; glowAt(516, 292, 120, 'rgba(125,255,90,.75)');
  } else if (i === 1) { // the mix, glowing
    glowAt(480, 300, 560, 'rgba(70,200,60,.55)'); g.fillStyle = '#3f8a3a'; g.beginPath(); g.ellipse(480, 330, 460, 190, 0, 0, 7); g.fill(); glowAt(480, 330, 380, 'rgba(180,255,120,.55)');
    for (let k = 0; k < 40; k++) { g.strokeStyle = 'rgba(220,255,200,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(rand(120, 840), rand(200, 460), rand(4, 22), 0, 7); g.stroke(); }
    for (let k = 0; k < 9; k++) { const x = 150 + k * 82 + rand(-20, 20), y = rand(250, 420); g.fillStyle = '#7a2a1c'; g.beginPath(); g.ellipse(x, y, 34, 15, rand(-0.5, 0.5), 0, 7); g.fill(); g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 9, y - 3, 6, 0, 7); g.fill(); } g.fillStyle = '#000'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 9 + 1, y - 2, 2.6, 0, 7); g.fill(); } }
  } else if (i === 2) { // running down the corridor
    glowAt(480, 80, 560, 'rgba(220,30,20,.6)'); g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 4; for (const [x0, y0] of [[0, 0], [W, 0], [0, Hh], [W, Hh]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(480, 230); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(380, 170, 200, 130);
    monster(250, 330, 150, 330, -0.12); monster(700, 320, 170, 350, 0.1); monster(480, 290, 90, 190, 0, 1);
    person(330, 520, 1.5, 0.3, 1); person(520, 530, 1.9, -0.2, 0); person(690, 518, 1.4, 0.35, 1);
  } else if (i === 3) { // a shadow on the wall
    g.fillStyle = '#3a3226'; g.fillRect(0, 0, W, Hh); glowAt(180, 480, 620, 'rgba(255,214,150,.5)'); g.globalAlpha = 0.86; monster(560, 560, 330, 600, -0.1, 0); g.globalAlpha = 1;
    g.fillStyle = '#ff2a1a'; g.shadowColor = '#f00'; g.shadowBlur = 20; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(548 + s * 62, 118, 30, 16, s * 0.4, 0, 7); g.fill(); } g.shadowBlur = 0;
    g.save(); g.translate(250, 520); g.scale(1.5, 1.5); g.globalAlpha = 0.9; person(0, 0, 1, 0.5, 1); g.restore(); g.globalAlpha = 1;
    g.fillStyle = '#12202c'; g.fillRect(760, 110, 170, 250); g.strokeStyle = '#000'; g.lineWidth = 8; g.strokeRect(760, 110, 170, 250); g.strokeStyle = 'rgba(150,10,14,.9)'; g.lineWidth = 16; g.lineCap = 'round'; for (const x of [800, 835, 870]) { g.beginPath(); g.moveTo(x, 170 + rand(20)); g.lineTo(x + rand(-6, 6), 330); g.stroke(); }
  } else { // what was left
    g.fillStyle = '#20242a'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#14171c'; g.fillRect(0, 380, W, 160); glowAt(300, 0, 520, 'rgba(210,225,255,.4)'); g.fillStyle = 'rgba(110,8,12,.85)'; for (let k = 0; k < 60; k++) { const a = rand(-2.6, -0.5), r = rand(10, 220); g.beginPath(); g.ellipse(660 + Math.cos(a) * r, 300 + Math.sin(a) * r, rand(3, 16), rand(2, 7), a, 0, 7); g.fill(); } for (const x of [600, 640, 700]) g.fillRect(x, 300, 7, rand(40, 120));
    g.strokeStyle = '#000'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(180, 470); g.lineTo(300, 430); g.lineTo(330, 500); g.moveTo(300, 430); g.lineTo(380, 380); g.moveTo(205, 470); g.lineTo(190, 400); g.stroke();   // a chair on its side
    g.fillStyle = '#d8a81a'; g.beginPath(); g.ellipse(520, 470, 52, 30, 0, Math.PI, 0); g.fill(); g.fillRect(462, 466, 124, 9);                                              // a hard hat
    g.fillStyle = '#e9e2cc'; g.save(); g.translate(790, 440); g.rotate(-0.2); g.fillRect(-70, -50, 140, 100); g.fillStyle = '#a00a12'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillText('14 MISSING', 0, 10); g.restore();
    g.fillStyle = '#7a2a1c'; g.beginPath(); g.ellipse(120, 500, 46, 18, 0.2, 0, 7); g.fill(); g.fillStyle = '#ff2a1a'; g.beginPath(); g.arc(140, 496, 5, 0, 7); g.fill();
  }
  const vg = g.createRadialGradient(480, 270, 180, 480, 270, 600); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.92)'); g.fillStyle = vg; g.fillRect(0, 0, W, Hh);
  for (let k = 0; k < 2600; k++) { g.fillStyle = 'rgba(255,255,255,' + rand(0.02, 0.07) + ')'; g.fillRect(rand(W), rand(Hh), 1.5, 1.5); }
}
function talkStep(c, lines, dt) { // types a conversation into the dialogue box; true when it is finished
  if (c.li === undefined) { c.li = -1; c.lt = 0.6; c.ch = 0; c.shown = -1; G.skip = false; }
  c.lt -= dt; c.ch += dt * 34; const cur = lines[c.li];
  if (cur) { const n = Math.min(cur[1].length, Math.floor(c.ch)); if (n !== c.shown) { c.shown = n; $('dlgTxt').textContent = cur[1].slice(0, n); if (n % 2 === 0 && n < cur[1].length && /\w/.test(cur[1][n])) speak(cur[0]); } }
  if (G.skip && cur && c.shown < cur[1].length) c.ch = 999;
  else if (c.lt <= 0 || (G.skip && cur)) {
    c.li++; c.ch = 0; c.shown = -1; const nx = lines[c.li];
    if (nx) { c.lt = nx[2] || 1.7 + nx[1].length * 0.06; $('dlgWho').textContent = ['? ? ?', 'YOU', 'LOUDSPEAKER'][nx[0]]; $('dlg').className = nx[0] === 1 ? 'you' : 'boss'; $('dlgTxt').textContent = ''; }
    else { $('dlg').className = 'hidden'; c.li = undefined; G.skip = false; return true; }
  }
  G.skip = false; return false;
}
function I0() { intro.H.visible = false; intro.F.visible = true; setLights('factory'); fade(0); }
function startIntro() {
  buildIntro(); setLights('house'); intro.H.visible = true; intro.F.visible = false; intro.hands.visible = true; intro.slip.visible = false; intro.fig.visible = true; intro.fig.position.set(5.75, -0.14, -1.5); intro.fig.rotation.y = -Math.PI / 2; intro.exitLight.visible = false;
  G.cine = { kind: 'intro', s: 0, st: 0, t: 0, fs: 0 }; document.body.classList.add('cine', 'intro'); $('cineName').textContent = ''; $('cineSub').textContent = ''; setSong(null); show($('btnSkip'), true); fade(1, '#000'); setTimeout(() => fade(0), 60);
}
function startFryIntro() { // first person, suitcase in hand, up the path to Casey's Fry Factory and in through the doors
  buildIntro(); intro.H.visible = false; intro.F.visible = true; intro.hands.visible = true; intro.slip.visible = false; intro.remote.visible = false; intro.case.visible = true; intro.exitLight.visible = false;
  setLights('factory'); hemi.color.set(0xffe6c8); hemi.groundColor.set(0x6a5038); hemi.intensity = 0.95; sun.color.set(0xffd9a8); sun.intensity = 1.9; scene.background.set(0xf2a868); scene.fog.color.setRGB(0.75, 0.5, 0.3); scene.fog.density = 0.011;
  G.cine = { kind: 'intro', s: 11, st: 0, t: 0, fs: 0, fry: true }; document.body.classList.add('cine', 'intro'); $('cineName').textContent = ''; $('cineSub').textContent = ''; setSong(null); show($('btnSkip'), true); fade(1, '#000'); setTimeout(() => fade(0), 60);
}
function finishIntro(skip) {
  if (!G.cine || G.cine.kind !== 'intro') return;
  if (G.cine.fry) { // straight onto the floor: no loudspeaker, no lessons, you have done this before
    intro.F.visible = false; intro.hands.visible = false; intro.case.visible = false; intro.remote.visible = true; setLights('game'); scene.background.set(0x03050a); applyStage(); document.body.classList.remove('intro'); camera.fov = 75; camera.updateProjectionMatrix();
    Object.assign(P, { x: 0, y: 0, z: 6, yaw: 0, pitch: 0 }); fade(1, '#fff'); setTimeout(() => fade(0), 120); endCineNow(); show($('btnSkip'), false); setSong(calmSong()); refreshBreak(); save();
    showMsg("WELCOME TO CASEY'S FRY FACTORY", 4); if (skip) lock(); else if (!isTouch) setTimeout(() => showMsg('CLICK TO TAKE CONTROL', 4), 4200); return;
  }
  intro.H.visible = false; intro.F.visible = false; intro.hands.visible = false; setLights('game'); document.body.classList.remove('intro'); G.dialog = false;
  show($('slip'), false); show($('flash'), false); $('dlg').className = 'hidden'; camera.fov = 75; camera.updateProjectionMatrix();
  Object.assign(P, { x: 0, y: 0, z: 6, yaw: 0, pitch: 0 }); fade(1, '#fff'); setTimeout(() => fade(0), 120);
  G.cine = { kind: 'pa', t: 0 }; if (skip) { endPA(true); return; }
  SFX.feedback();
}
function endPA(gesture) {
  if (!G.cine || G.cine.kind !== 'pa') return;
  endCineNow(); show($('btnSkip'), false); $('dlg').className = 'hidden'; pa.led.visible = false; camera.fov = 75; camera.updateProjectionMatrix();
  setSong(calmSong()); refreshBreak(); save(); startTutorial();
  if (gesture) lock(); else if (!isTouch) showMsg('CLICK TO TAKE CONTROL', 4);
}
// the loudspeaker on the back wall
const pa = new T.Group(); pa.position.set(14, 10.6, -HZ + 0.9); pa.rotation.x = 0.22; mainWorld.add(pa);
{ const metal = std(0xb8c2d0, 0.3, 0.9, { side: T.DoubleSide }), dk = std(0x0e1522, 0.3, 0.9);
  pa.horn = new T.Mesh(new T.CylinderGeometry(0.8, 0.16, 1.2, 32, 1, true), metal); pa.horn.rotation.x = Math.PI / 2; pa.horn.position.z = 0.6; pa.add(pa.horn);
  const rim = new T.Mesh(new T.TorusGeometry(0.8, 0.05, 10, 40), std(0x8a96a8, 0.25, 0.95)); rim.position.z = 1.2; pa.add(rim);
  const drv = mesh(GEO.cyl, dk, 0, 0, -0.2, 0.24, 0.5, 0.24, pa); drv.rotation.x = Math.PI / 2; box(0.2, 0.2, 0.7, dk, 0, 0, -0.7, pa); box(0.7, 0.9, 0.08, dk, 0, 0, -0.95, pa);
  const cone = mesh(GEO.cyl, std(0x05070a, 0.8, 0), 0, 0, 0.12, 0.2, 0.04, 0.2, pa); cone.rotation.x = Math.PI / 2;
  pa.led = mesh(GEO.sphere, glow(0xff2d2d, 4), 0.42, 0.62, -0.5, 0.06, 0.06, 0.06, pa); pa.led.visible = false;
  for (const s of [-1, 1]) { const st = box(0.04, 0.04, 1.1, std(0x8a96a8, 0.25, 0.95), s * 0.45, -0.3, 0.3, pa); st.rotation.x = 0.55; } }
const PA_AT = new T.Vector3(14, 10.6, -HZ + 1.9), PA_A = new T.Vector3(15.9, 10.0, -HZ + 5.8), PA_B = new T.Vector3(9, 17.5, 21), PA_T = new T.Vector3(0, 3.5, -6);
CINES.pa = (c, dt) => { // the voice over the loudspeaker, a look at the whole place, then you are in
  c.t += dt; vm.visible = false; suckVM.visible = false;
  if (!c.done && c.t > 1.9 && talkStep(c, PA_LINES, dt)) { c.done = true; c.et = 0; }
  const talking = !c.done && c.li >= 0, wide = c.done || c.li >= 3;
  c.zk = clamp((c.zk || 0) + (wide ? dt / 3 : 0), 0, 1); const k = smooth(c.zk);
  pa.led.visible = talking && Math.sin(c.t * 30) > -0.3; pa.horn.scale.setScalar(1 + (talking ? Math.sin(c.t * 70) * 0.012 : 0));
  v1.lerpVectors(PA_A, PA_B, k); v1.x += Math.sin(c.t * 0.5) * 0.15 * (1 - k); v2.lerpVectors(PA_AT, PA_T, k); let fov = lerp(40, 72, k);
  if (c.done) { c.et += dt; const e = smooth(c.et / 2.2); v1.lerp(v3.set(P.x, 1.7, P.z), e); v2.lerp(v3.set(0, 1.7, -20), e); fov = lerp(fov, 75, e); if (c.et > 2.2) { endPA(false); return; } }
  camera.position.copy(v1); camera.lookAt(v2); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
};
/* ---------- the first-wave tutorial ---------- */
const tutArrow = new T.Mesh(new T.ConeGeometry(0.7, 1.6, 4), glow(0xffd23c, 2.5)); tutArrow.rotation.x = Math.PI; tutArrow.visible = false; scene.add(tutArrow);
const TUT = [
  ['MOVE', () => isTouch ? 'Use the left stick to walk and drag the screen to look around. Push the stick all the way to sprint.' : 'Click the game, then use W A S D to walk and the MOUSE to look. SPACE jumps and holding SHIFT sprints. Take a few steps.'],
  ['START THE LINE', () => (isTouch ? 'Tap START WAVE at the top of the screen.' : 'Press ENTER to start the wave.') + ' Hot dogs will drop out of the glass tube in front of you.'],
  ['KILL THE HOT DOGS', () => 'Chase one down and hold ' + (isTouch ? 'the FIRE button' : 'LEFT CLICK') + ' to punch it. These first ones run away from you. Later ones fight back.'],
  ['SUCK UP THE BODY', () => (isTouch ? 'Tap the HAND button' : 'Press E') + ' to pull out your sucker gun, walk up to the body and hold ' + (isTouch ? 'FIRE' : 'LEFT CLICK') + '. The counter on the gun shows how many you are carrying.'],
  ['FEED THE SHREDDER', () => 'Follow the arrow to the SHREDDER pit in the floor, aim into it and hold ' + (isTouch ? 'the BLAST button' : 'RIGHT CLICK') + '. The paste is pumped through the glass pipe and comes out as cans behind the blue shield.'],
  ['FINISH THE WAVE', () => (isTouch ? 'Tap the HAND button' : 'Press E') + ' to switch back to your fists and deal with the rest. The shield only comes down when every hot dog is dead.'],
  ['SELL YOUR CANS', () => 'The shield is down. Shred any bodies you have left, then go past the pit to the canner, suck up the cans, aim at the glowing SELL hole in the back wall and hold ' + (isTouch ? 'BLAST' : 'RIGHT CLICK') + '.'],
  ['UPGRADE', () => (isTouch ? 'Tap UPGRADES' : 'Press U') + ' to open the upgrade tree and spend what you earned on damage, weapons, health and more.'],
  ['YOU ARE READY', () => 'Start the next wave when you like. Earn $200,000 and pay off your debt at the EXIT door upstairs.' + (isTouch ? '' : ' Number keys switch weapons and R reloads.')],
];
function startTutorial() { if (FRY || G.wave !== 1 || G.won) return; G.tut = { step: 0, t: 0, moved: 0, px: P.x, pz: P.z, k0: G.kills, s0: G.sold, shown: -1 }; }
function updateTut(dt) {
  const t = G.tut; if (!t) return; t.t += dt; t.moved += Math.hypot(P.x - t.px, P.z - t.pz); t.px = P.x; t.pz = P.z;
  const hasDog = P.carry.some(c => !c.k), hasCan = P.carry.some(c => c.k), next = n => { t.step = n === undefined ? t.step + 1 : n; t.t = 0; SFX.buy(); }; let ax = null;
  const nothingLeft = !corpses.length && !hasDog && G.inBreak && !dogs.length;
  if (t.step === 0) { if (t.moved > 10 || t.t > 14) next(); }
  else if (t.step === 1) { if (!G.inBreak) next(); }
  else if (t.step === 2) { ax = [TUBE.x, 3.4, TUBE.z + 3]; if (G.kills > t.k0) next(); }
  else if (t.step === 3) { const c = corpses.find(q => q.rest) || corpses[0]; if (c) ax = [c.x, c.y + 1.8, c.z]; if (hasDog) next(); else if (nothingLeft && t.t > 2) next(6); }
  else if (t.step === 4) { ax = [INTAKE.x, INTAKE.y + 2.4, INTAKE.z - 0.6]; if (!hasDog && cans.length + SHRED.queue.length > 0) next(); else if (nothingLeft && t.t > 2) next(6); }
  else if (t.step === 5) { if (G.inBreak) next(); }
  else if (t.step === 6) { ax = hasCan ? [HOLE.x, 5.2, HOLE.z - 3.6] : hasDog || corpses.length ? [INTAKE.x, INTAKE.y + 2.4, INTAKE.z - 0.6] : [-0.6, 3.4, 17.6]; if (G.sold > t.s0) next(); }
  else if (t.step === 7) { if (G.treeOpen || !G.inBreak) next(); }
  else if (!G.treeOpen && t.t > 10) { G.tut = null; tutArrow.visible = false; return; }
  if (t.shown !== t.step) { t.shown = t.step; $('tutStep').textContent = 'TUTORIAL ' + (t.step + 1) + ' / ' + TUT.length + (isTouch ? '' : '  ·  T to skip'); $('tutTitle').textContent = TUT[t.step][0]; $('tutTxt').textContent = TUT[t.step][1](); }
  tutArrow.visible = !!ax && G.level === 'main'; if (ax) { tutArrow.position.set(ax[0], ax[1] + Math.sin(G.time * 4) * 0.3, ax[2]); tutArrow.rotation.y = G.time * 2; }
}
const introCam = (x, y, z, yaw, pitch, roll) => { camera.position.set(x, IY + y, z); camera.rotation.set(pitch, yaw, roll || 0); };
const introNext = (c, s) => { c.s = s === undefined ? c.s + 1 : s; c.st = 0; c.li = undefined; };
function introChoose(more) { const c = G.cine; if (!c || c.kind !== 'intro' || c.s !== 6) return; G.dialog = false; show($('slip'), false); intro.slip.visible = false; SFX.click(); introNext(c, more ? 7 : 9); }
CINES.intro = (c, dt) => {
  c.t += dt; c.st += dt; const st = c.st, t = c.t, I = intro; vm.visible = false; suckVM.visible = false;
  if (c.s < 11) { // the television flickers the whole time you are in the house
    if ((c.tvT = (c.tvT || 0) - dt) <= 0) { c.tvT = rand(0.08, 0.5); c.tvC = new T.Color().setHSL(rand(0.5, 0.72), rand(0.3, 0.7), rand(0.3, 0.62)); }
    I.tv.material.color.lerp(c.tvC, dt * 9); I.tvGlow.material.color.copy(I.tv.material.color); sun.color.copy(I.tv.material.color); sun.intensity = 0.55 + I.tv.material.color.b * 0.7;
    if (c.s < 3 && Math.random() < dt * 2.2 && A.ctx) voiceAt(A.ctx.currentTime, 'sawtooth', 50 + Math.floor(rand(12)), 0.09, 0.012, 900, 500);   // the TV muttering away
    if (c.s >= 3 && Math.random() < dt * 0.9) SFX.cricket();
    I.hinge.rotation.y = c.s < 3 ? 0 : c.s === 3 ? smooth((st - 1.25) / 1.3) * 1.75 : 1.75;
  }
  const R = I.R, L = I.L, bob = Math.sin(t * 1.3) * 0.004;
  R.position.set(0.3, -0.7, -0.4); L.position.set(-0.3, -0.7, -0.4); R.rotation.set(0.2, 0.1, -1.4); L.rotation.set(0.2, -0.1, 1.4);   // hands stay out of sight unless a scene raises them
  if (c.s === 0) { // on the couch, remote in hand
    introCam(0.15, 1.02 + bob, 1.32, Math.sin(t * 0.3) * 0.02, -0.12, 0.09);
    const press = Math.max(0, 1 - Math.abs(st - 1.6) * 6, 1 - Math.abs(st - 3.1) * 6); R.position.set(0.17, -0.23 - press * 0.012, -0.44); R.rotation.set(0.25 + press * 0.1, 0.12, -1.25); L.position.set(-0.24, -0.33, -0.38); L.rotation.set(0.5, -0.3, 0.6); I.remote.visible = true;
    if (!c.p1 && st > 1.6) { c.p1 = true; SFX.tvclick(); c.tvT = 0; } if (!c.p2 && st > 3.1) { c.p2 = true; SFX.tvclick(); c.tvT = 0; }
    if (st > 4.6) introNext(c);
  } else if (c.s === 1) { // the doorbell
    if (!c.rang) { c.rang = true; SFX.bell(); }
    const k = smooth((st - 0.7) / 1.0); introCam(0.15, 1.02 + bob, 1.32, -1.0 * k, -0.12 + 0.1 * k, 0.09 * (1 - k)); R.position.set(0.17, -0.23 - k * 0.25, -0.44); R.rotation.set(0.25, 0.12, -1.25); L.position.set(-0.24, -0.33 - k * 0.25, -0.38); L.rotation.set(0.5, -0.3, 0.6);
    if (st > 2.3) introNext(c);
  } else if (c.s === 2) { // up off the couch and across the room
    const up = smooth(st / 1.1), w = clamp((st - 0.9) / 3.4, 0, 1), pts = [[0.15, 1.32], [0.95, 0.78], [2.5, -0.55], [DX, DZ]], seg = Math.min(2, Math.floor(w * 3)), f = smooth(w * 3 - seg), a = pts[seg], b = pts[seg + 1];
    const x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f), step = w > 0 && w < 1 ? Math.abs(Math.sin(st * 6.5)) * 0.035 : 0;
    introCam(x, lerp(1.02, 1.62, up) + step, z, lerp(-1.0, -Math.PI / 2, smooth(w * 1.3)), 0, 0); R.position.set(0.3, -0.5, -0.4); L.position.set(-0.3, -0.5, -0.4); I.remote.visible = false;
    if (w > 0 && w < 1 && (c.fs -= dt) <= 0) { c.fs = 0.48; SFX.step(); }
    if (st > 4.5) introNext(c);
  } else if (c.s === 3) { // reach down, take hold of the handle, turn it and pull the door open
    const rk = smooth(st / 0.85), go = smooth((st - 2.0) / 0.5), lookK = rk * (1 - go), tw = Math.sin(clamp((st - 0.9) / 0.4, 0, 1) * Math.PI) * 0.5;
    introCam(DX, 1.62, DZ, -Math.PI / 2 + 0.14 * lookK, -0.36 * lookK, 0);
    I.H.updateMatrixWorld(true); I.knob.getWorldPosition(v1); reach(R, v1, lookK, -1.4 - tw, 0.05, 0, 0.03);
    if (!c.ck && st > 0.95) { c.ck = true; SFX.click(); } if (!c.cr && st > 1.25) { c.cr = true; SFX.creak(); }
    if (st > 3.0) introNext(c);
  } else if (c.s === 4) { introCam(DX, 1.62 + bob, DZ, -Math.PI / 2 + Math.sin(t * 0.5) * 0.015, 0.01, 0); R.position.set(0.3, -0.5, -0.4); if (talkStep(c, NOTE_LINES, dt)) introNext(c); }
  else if (c.s === 5) { // he steps up and holds out a slip of paper; you reach out and take it from his hand
    const give = smooth(st / 1.2), rk = smooth((st - 1.1) / 0.8), pull = smooth((st - 2.1) / 0.9);
    introCam(DX, 1.62 + bob, DZ, -Math.PI / 2, lerp(-0.2 * give, 0.04, pull), 0);
    I.fig.position.x = lerp(5.75, 5.05, smooth(st / 1.0)); I.figArm.rotation.x = -give * 1.3 * (1 - pull * 0.9);
    I.H.updateMatrixWorld(true); I.figHand.getWorldPosition(v1); if (pull > 0 && !c.gw) c.gw = v1.clone();
    reach(R, c.gw || v1, rk, -1.25, 0.06, 0, 0.02);
    if (c.gw) { R.position.lerp(v2.set(0.1, -0.2, -0.46), pull); v2.set(R.position.x - 0.07, R.position.y + 0.04, R.position.z - 0.02); camera.localToWorld(v2); } else v2.copy(v1);   // once you have it, it comes back with your hand
    I.slip.visible = st > 0.2; I.slip.position.set(v2.x, v2.y - IY, v2.z); I.slip.rotation.set(-0.25 - pull * 0.25, -Math.PI / 2, 0); I.slip.material.color.setScalar(0.45 + pull * 0.45);
    if (!c.grab && st > 1.95) { c.grab = true; SFX.rustle(); }
    if (st > 3.1) { I.slip.visible = false; G.dialog = true; show($('slip'), true); if (document.pointerLockElement) document.exitPointerLock(); introNext(c); }
  } else if (c.s === 6) { introCam(DX, 1.62 + bob, DZ, -Math.PI / 2, 0.04, 0); I.figArm.rotation.x = lerp(I.figArm.rotation.x, 0, dt * 3); }   // waiting on your answer
  else if (c.s === 7) { // "tell me more": what happened at the plant
    introCam(DX, 1.62, DZ, -Math.PI / 2, 0.04, 0); R.position.set(0.3, -0.5, -0.4);
    const n = Math.floor(st / 3.7);
    if (n !== c.pn) { c.pn = n; if (n >= 5) { show($('flash'), false); introNext(c); return; } show($('flash'), true); const cv = $('flashCv'); drawPanel(n, cv.getContext('2d')); cv.style.animation = 'none'; void cv.offsetWidth; cv.style.animation = 'kb' + (n % 2) + ' 3.9s linear forwards'; $('flashCap').textContent = PANEL_TEXT[n]; if (n === 0) SFX.drone(); else SFX.sting(); if (n === 1 || n === 3) SFX.drone(); }
  } else if (c.s === 8) { introCam(DX, 1.62 + bob, DZ, -Math.PI / 2 + Math.sin(t * 0.5) * 0.015, 0.01, 0); if (talkStep(c, MORE_LINES, dt)) introNext(c); }
  else if (c.s === 9) { introCam(DX, 1.62 + bob, DZ, -Math.PI / 2, 0.01, 0); R.position.set(0.3, -0.5, -0.4); if (talkStep(c, [[0, 'Great.']], dt)) introNext(c); }
  else if (c.s === 10) { // he turns and walks off into the dark
    introCam(DX + smooth(st / 2) * 0.5, 1.62 + bob, DZ, -Math.PI / 2, 0.01, 0);
    I.fig.rotation.y = -Math.PI / 2 + smooth(st / 0.8) * Math.PI; I.fig.position.x = 5.05 + Math.max(0, st - 0.7) * 1.5; I.fig.position.y = -0.14 + Math.abs(Math.sin(st * 5)) * 0.03 * (st > 0.7 ? 1 : 0);
    if (!c.w1 && st > 1.3) { c.w1 = true; $('dlgWho').textContent = 'YOU'; $('dlg').className = 'you'; $('dlgTxt').textContent = 'Wait!'; if (A.ctx) for (let k = 0; k < 4; k++) voiceAt(A.ctx.currentTime + k * 0.06, 'sawtooth', 60 + k, 0.09, 0.06, 1500, 900); R.position.set(0.2, -0.22, -0.5); }
    if (!c.w2 && st > 2.7) { c.w2 = true; $('dlgWho').textContent = ''; $('dlgTxt').textContent = 'No answer.'; }
    if (st > 3.6) fade(1, '#fff');
    if (st > 4.6) { $('dlg').className = 'hidden'; I.H.visible = false; I.F.visible = true; I.hands.visible = true; setLights('factory'); fade(0); introNext(c); }
  } else if (c.s === 11) { // outside Joey's Brilliant Weiners
    const w = smooth(st / 8.6), z = lerp(27, 2.0, w), step = Math.abs(Math.sin(st * 5.6)) * 0.035 * (w < 0.98 ? 1 : 0);
    introCam(Math.sin(st * 2.8) * 0.03, 1.66 + step, FZ + z, 0, lerp(0.42, 0.0, smooth(st / 4.2)), 0); R.position.set(0.3, -0.5, -0.4); L.position.set(-0.3, -0.5, -0.4);
    if (c.fry) { R.position.set(0.37, -0.17 + step * 1.6, -0.6 + Math.sin(st * 2.8) * 0.03); R.rotation.set(-0.1, 0, Math.sin(st * 2.8) * 0.05); L.position.set(-0.6, -1.2, -0.4); }   // the suitcase swings at your side
    for (const b of I.blink) b.visible = Math.sin(t * 3) > 0;
    if (Math.random() < dt * 8) { const s = Math.random() < 0.5 ? -1 : 1; drop(s * 17 + rand(-0.5, 0.5), IY + 27.5, FZ - 9, rand(0.4, 1), rand(0.6, 1.4), rand(-0.2, 0.2), 0x6a7480, 4, rand(0.25, 0.5), -0.12, 0); }   // steam off the stacks
    if ((c.fs -= dt) <= 0 && w < 0.98) { c.fs = 0.56; SFX.step(); } if (!c.fry && Math.random() < dt * 0.5) SFX.cricket();
    if (st > 8.9) introNext(c);
  } else { // push the doors open and go in
    const r = Math.sin(clamp(st / 1.4, 0, 1) * Math.PI), o = smooth((st - 0.5) / 1.5); introCam(0, 1.66, FZ + 2.0 - o * 0.9, 0, 0, 0); R.position.set(0.2, -0.28 + r * 0.05, -0.42 - r * 0.22); R.rotation.set(0.2, 0.1, -1.4); L.position.set(-0.2, -0.28 + r * 0.05, -0.42 - r * 0.22); L.rotation.set(0.2, -0.1, 1.4);
    if (c.fry) { R.position.set(0.37, -0.17, -0.6); R.rotation.set(-0.1, 0, 0); }   // one hand for the door, the other keeps hold of the case
    I.fd[0].rotation.y = o * 1.3; I.fd[1].rotation.y = -o * 1.3; I.exitLight.visible = o > 0.02; if (!c.cr2 && st > 0.45) { c.cr2 = true; SFX.creak(); SFX.thump(); }
    if (st > 1.5) fade(1, '#fff'); if (st > 2.6) finishIntro();
  }
};
$('btnSkip').onclick = () => { if (G.cine && G.cine.kind === 'pa') endPA(true); else finishIntro(true); };
$('tutSkip').onclick = () => { G.tut = null; tutArrow.visible = false; };
$('btnIn').onclick = () => introChoose(false);
$('btnMore').onclick = () => introChoose(true);

/* ======================= INPUT ======================= */
let everLocked = false, noLock = false;
function lockFail() { if (!everLocked) noLock = true; }
function setMouse(on) { G.mouseMode = on; document.body.classList.toggle('mouse', on); }
function toggleMouse() { // M: free the mouse without pausing, so you can click the buttons on screen. M again (or a click on the game) takes it back
  if (isTouch || G.state !== 'play' || G.cine || G.treeOpen || G.paused || G.picking) return;
  if (document.pointerLockElement === canvas) { setMouse(true); document.exitPointerLock(); } else { setMouse(false); lock(); }
}
function lock() {
  if (isTouch || G.state !== 'play' || document.pointerLockElement === canvas || (G.cine && (G.cine.kind === 'intro' || G.cine.kind === 'pa'))) return;   // the mouse stays free during the opening so you can click Skip
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(lockFail); } catch (e) { lockFail(); }
}
document.addEventListener('pointerlockerror', lockFail);
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) { everLocked = true; noLock = false; setMouse(false); if (G.paused) { G.paused = false; show($('pause'), false); } }
  else { input.fireM = input.grabM = false; if (!isTouch && !G.mouseMode) pause(); }
});
window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (G.safeOpen) { if (/^(Digit|Numpad)\d$/.test(e.code)) safeKey(e.code.slice(-1)); else if (e.code === 'Backspace') safeKey('C'); else if (e.code === 'Enter') safeKey('OK'); else if (e.code === 'Escape') closeSafe(); e.preventDefault(); return; }
  keys[e.code] = true; if (e.code === 'Enter' || e.code === 'Space') G.skip = true;
  if (e.code === 'KeyM') toggleMouse();
  if (e.code === 'KeyN') toggleMute();
  if (G.state === 'title' && e.code === 'Enter') begin(false);
  else if (G.state === 'play') {
    if (e.code === 'KeyU' || e.code === 'Tab') G.treeOpen ? closeTree() : openTree();
    if (e.code === 'Escape' && G.treeOpen) closeTree();
    if (e.code === 'Enter') startWave();
    if (e.code === 'KeyR') startReload();
    if (e.code === 'KeyE') toggleSucker();
    if (e.code === 'KeyF') interact();
    if (e.code === 'KeyT' && G.tut) { G.tut = null; tutArrow.visible = false; }
    if (e.code === 'Escape' && G.cine) { if (G.cine.kind === 'intro') finishIntro(true); else if (G.cine.kind === 'pa') endPA(true); }
    if (e.code === 'KeyQ') sauceBomb();
    if (e.code === 'KeyX' || e.code === 'ControlLeft') tryDash();
    if (e.code === 'Backspace') restartNow();
    if (/^Digit\d$/.test(e.code)) selectWeapon((+e.code[5] + 9) % 10);
    if (e.code === 'Minus') selectWeapon(10);
    if (e.code === 'KeyK') selectWeapon(KATANA);
    if (e.code === 'KeyP') G.paused ? resume() : (document.pointerLockElement ? document.exitPointerLock() : pause());
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; input.fireM = input.grabM = false; });
canvas.addEventListener('mousedown', e => {
  if (isTouch || G.state !== 'play') return;
  if (document.pointerLockElement !== canvas) { lock(); if (!noLock) return; }
  if (e.button === 0) input.fireM = true; if (e.button === 2) input.grabM = true;
});
window.addEventListener('mouseup', e => { if (e.button === 0) input.fireM = false; if (e.button === 2) input.grabM = false; });
window.addEventListener('mousemove', e => {
  if (G.state !== 'play') return;
  if (document.pointerLockElement === canvas || (noLock && e.buttons)) look(e.movementX * 0.0023, e.movementY * 0.0023);
});
window.addEventListener('contextmenu', e => e.preventDefault());
let wheelT = 0;
window.addEventListener('wheel', e => { if (G.state !== 'play' || G.treeOpen || performance.now() - wheelT < 140) return; wheelT = performance.now(); const a = ownedList(); selectWeapon(a[clamp(a.indexOf(P.wsel) + (e.deltaY > 0 ? 1 : -1), 0, a.length - 1)]); }, { passive: true });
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
bindTouch($('btnGrab'), () => toggleSucker());
bindTouch($('btnBlast'), () => { input.blastT = true; }, () => { input.blastT = false; });
bindTouch($('btnDash'), () => tryDash());
bindTouch($('btnUse'), () => interact());
bindTouch($('btnBomb'), () => sauceBomb());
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
$('btnNew').onclick = () => { if (FRY) { lsSet(SAVE_KEY, null); lsSet(MAP_KEY, null); lsSet('gahdFry', null); lsSet('gahdFryIntro', null); location.href = location.pathname; } else begin(true); };   // a new game always starts back at the sausage plant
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
$('ammoTxt').onclick = () => { const a = ownedList(); selectWeapon(a[(a.indexOf(P.wsel) + 1) % a.length]); };
$('btnKeep').onclick = () => { G.state = 'play'; show($('win'), false); refreshBreak(); lock(); };
$('btnAgain').onclick = () => $('btnNew').onclick();
/* ---------- owner's panel: a safe on the pause screen, opened with a code ---------- */
const OWNER_HASH = 3515097769; let safeCode = '', ownerOk = false, safeBusy = false;
const codeHash = c => { let a = 7; for (const ch of c) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return a; };
function drawSafe(msg, bad) { const d = $('safeDisp'); d.textContent = msg || (safeCode.replace(/./g, '●') + '○○○○○○').slice(0, 6); d.className = bad ? 'bad' : msg ? 'good' : ''; }
function openSafe() {
  if (G.state !== 'play') return;
  G.safeOpen = true; safeCode = ''; safeBusy = false; show($('safe'), true); $('safeWheel').className = ''; $('safeDoor').className = ownerOk ? 'gone' : ''; show($('safeIn'), ownerOk); drawSafe(); ownerSay('');
  $('safe').classList.toggle('opened', ownerOk); if (ownerOk) heavenOn();
}
function closeSafe() { G.safeOpen = false; show($('safe'), false); $('safe').classList.remove('opened'); heavenOff(); }
let heaven = null;
function heavenOn() { // a choir of angels for as long as the safe is open
  if (!A.ctx || heaven) return; const t = A.ctx.currentTime, out = A.ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.34, t + 1.6); out.connect(A.master);
  const nodes = [], lfo = A.ctx.createOscillator(), lg = A.ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 4; lfo.connect(lg); lfo.start(); nodes.push(lfo);
  for (const m of [60, 64, 67, 72, 76, 79]) for (const [type, det, v] of [['sine', -6, 0.07], ['sine', 7, 0.07], ['triangle', 0, 0.03]]) {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.type = type; o.frequency.value = mtof(m); o.detune.value = det; lg.connect(o.detune); g.gain.value = v * (m > 72 ? 0.6 : 1); o.connect(g); g.connect(out); o.start(); nodes.push(o);
  }
  const bell = setInterval(() => { if (A.ctx.state === 'running') { const f = mtof([84, 88, 91, 96, 91, 88][Math.floor(Math.random() * 6)]); toneAt(A.ctx.currentTime, 'sine', f, f, 1.6, 0.05); } }, 420);   // twinkling on top
  if (A.music) A.music.gain.value = 0.1; heaven = { out, nodes, bell };
}
function heavenOff() {
  if (!heaven) return; const h = heaven, t = A.ctx.currentTime; heaven = null; clearInterval(h.bell); h.out.gain.cancelScheduledValues(t); h.out.gain.setValueAtTime(h.out.gain.value, t); h.out.gain.linearRampToValueAtTime(0.0001, t + 0.5);
  setTimeout(() => { for (const n of h.nodes) try { n.stop(); } catch (e) {} }, 600); if (A.music) A.music.gain.value = 0.5;
}
const DOG_SVG = '<svg viewBox="0 0 60 30"><rect x="2" y="10" width="56" height="17" rx="8.500" fill="#d9a55a"/><rect x="4" y="12" width="52" height="5" rx="2.500" fill="#f0c98a"/><rect x="0" y="5" width="60" height="12" rx="6" fill="#b8402c"/><rect x="4" y="7" width="40" height="2.500" rx="1.200" fill="#e07a5a"/><path d="M6 11q4-5 8 0t8 0 8 0 8 0 8 0 8 0" stroke="#ffd23c" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>';
function safeBurst() { // hot dogs come flying out of the safe
  for (let i = 0; i < 34; i++) setTimeout(() => {
    const d = document.createElement('div'), a = rand(6.283), r = rand(40, 95); d.className = 'fly'; d.innerHTML = DOG_SVG;
    d.style.setProperty('--dx', Math.cos(a) * r + 'vmax'); d.style.setProperty('--dy', Math.sin(a) * r * 0.7 - 12 + 'vmax'); d.style.setProperty('--r', rand(-900, 900) + 'deg'); d.style.width = rand(44, 96) + 'px'; d.style.animationDuration = rand(1.3, 2.4) + 's';
    $('safe').appendChild(d); setTimeout(() => d.remove(), 2500); if (i % 6 === 0) SFX.pop();
  }, i * 38);
}
function ownerSay(m) { $('ownerMsg').textContent = m; }
function grantMoney(n) { G.money += n; save(); SFX.buy(); ownerSay('Added $' + n.toLocaleString() + '. You now have $' + Math.floor(G.money).toLocaleString() + '.'); }
function unlockAll() { // every weapon, upgrade and ability
  for (const b of BRANCHES) U[b.key] = b.nodes.length; U.katana = 1;
  P.ammoBy = {}; P.wsel = U.weapon; buildVM(); buildSucker(); buildBelt(); syncAbilities(); syncSucker(); P.hp = maxHp(); save(); SFX.win(); ownerSay('Every item unlocked.');
}
function safeKey(k) {
  if (ownerOk || safeBusy) return;
  if (k === 'C') { safeCode = ''; SFX.click(); drawSafe(); return; }
  if (k !== 'OK') { if (safeCode.length >= 6) return; safeCode += k; SFX.click(); drawSafe(); if (safeCode.length < 6) return; }
  if (codeHash(safeCode) === OWNER_HASH) { // the wheel spins, then the door swings open
    safeBusy = true; drawSafe('OPEN', false); SFX.buy(); SFX.power(); $('safeWheel').className = 'spin';
    setTimeout(() => { $('safeDoor').className = 'open'; SFX.thump(); $('safe').classList.add('opened'); heavenOn(); safeBurst(); }, 1300);
    setTimeout(() => { ownerOk = true; safeBusy = false; $('safeDoor').className = 'gone'; show($('safeIn'), true); }, 2100);
  } else { safeBusy = true; drawSafe('DENIED', true); SFX.nope(); $('safeBox').classList.add('shake'); setTimeout(() => { $('safeBox').classList.remove('shake'); safeCode = ''; safeBusy = false; drawSafe(); }, 900); }
}
function jumpToWave(n) { // owner's tool: skip straight to the break before any wave
  if (G.state !== 'play' || G.cine) return;
  clearDogs(); clearCorpses(); cans.length = 0; SHRED.queue.length = 0; clearSplats(); chunks.length = 0; for (const b of balls) scene.remove(b.m); balls.length = 0; globs.length = 0;
  if (G.level !== 'main') setLevel('main'); G.keyPhase = 0; keyObj.visible = false; G.isFinal = false; G.deadT = 0; G.spawnQ = []; G.countdown = 0;
  G.tut = null; tutArrow.visible = false; G.wave = n; G.inBreak = true; P.hp = maxHp(); Object.assign(P, { x: 0, y: 0, z: 6, vy: 0, sucker: false });
  applyStage(); setCovers(false); syncSucker(); syncCollapse(); if (FRY) syncBroken(); setSong(calmSong()); save(); closeSafe(); resume(); refreshBreak(); showMsg('SKIPPED TO WAVE ' + n, 2.6);
}
{ const keys = $('safeKeys'); for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK']) { const b = document.createElement('button'); b.textContent = k; if (k === 'OK') b.className = 'ok'; if (k === 'C') b.className = 'clr'; b.onclick = () => safeKey(k); keys.appendChild(b); }
  const grid = $('stageGrid'); for (let n = 1; n <= 30; n++) { const b = document.createElement('button'); b.textContent = n; if (n % 10 === 0 || n === 25) b.className = 'boss'; else if (n % 5 === 0) b.className = 'mini'; b.onclick = () => jumpToWave(n); grid.appendChild(b); } }
{ const mg = $('moneyGrid'); for (let n = 50000; n <= 200000; n += 25000) { const b = document.createElement('button'); b.textContent = '$' + n.toLocaleString(); b.onclick = () => grantMoney(n); mg.appendChild(b); }
  for (const tb of document.querySelectorAll('#ownerTabs button')) tb.onclick = () => { for (const o of document.querySelectorAll('#ownerTabs button')) o.classList.toggle('on', o === tb); for (const p of document.querySelectorAll('.otab')) show(p, p.id === 'tab-' + tb.dataset.t); ownerSay(''); SFX.click(); }; }
$('btnUnlockAll').onclick = unlockAll;
$('btnWorld').textContent = FRY ? 'SWITCH TO SAUSAGE WORLD' : 'SWITCH TO FRY WORLD';
$('btnWorld').onclick = () => { save(); lsSet('gahdFry', '1'); lsSet(MAP_KEY, FRY ? null : 'fry'); ownerSay('Switching worlds...'); setTimeout(() => { location.href = location.pathname; }, 300); };   // saves, then loads the other map
$('btnOwner').onclick = e => { e.stopPropagation(); openSafe(); };
$('safeClose').onclick = closeSafe;
$('btnRestart').onclick = restartNow;
$('btnRestart2').onclick = e => { e.stopPropagation(); restartNow(); if (G.paused) resume(); };
$('btnSign').onclick = () => finishEnding(true);
$('btnNoSign').onclick = () => finishEnding(false);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (G.state === 'play') pause(); A.ctx && A.ctx.suspend(); } else { A.ctx && A.ctx.resume(); Q.wait = 2; Q.acc = Q.n = 0; }
});
{ const s = readSave(), w = s ? (FRY ? s.fwave || 1 : s.wave) : 1; if (s && (s.wave > 1 || s.money > 0)) { $('btnPlay').textContent = 'Continue (' + (FRY ? 'fry factory, ' : '') + 'wave ' + w + ')'; show($('btnNew'), true); }
  if (FRY) { $('title').querySelector('p b').textContent = "Casey's Fry Factory: fight the live potatoes. Fry them. Sell the fries."; $('title').querySelector('h1 small').textContent = "TWO: CASEY'S FRY FACTORY"; }
  if (lsGet('gahdFry') || FRY) { const b = $('btnMap'); show(b, true); b.textContent = FRY ? 'Back to the Sausage Facility' : "Go to Casey's Fry Factory"; b.onclick = () => { lsSet(MAP_KEY, FRY ? null : 'fry'); location.href = location.pathname; }; }
  if (FRY && lsGet('gahdFryIntro')) { $('title').querySelector('h1').innerHTML = "ONE WEEK LATER<small>YOUR FIRST DAY AT CASEY'S FRY FACTORY</small>"; $('btnPlay').textContent = 'Clock in'; show($('btnNew'), false); show($('btnMap'), false); } }

/* ======================= MAIN LOOP ======================= */
let last = performance.now(), lum = 1, shieldOp = 0;
function syncCollapse() {
  const on = collapsing(); if (!on) clearCracks(); else if (!cracks.length) for (let k = 0; k < 12; k++) { addCrack(); cracks[cracks.length - 1].userData.k = 0.99; } document.body.classList.toggle('collapse', on);
  for (const b of anim.bars) b.m.material.color.set(on ? 0xff2a1a : FRY ? 0xfff0dc : 0xcfe6ff).multiplyScalar(Math.abs(b.m.position.x) > HX ? 1.6 : 3.2);
  sun.color.set(on ? 0xff8a78 : FRY ? 0xfff2e2 : 0xdcebff);
}
function startCollapse() {
  applyStage(); syncCollapse(); setSong('panic'); SFX.alarm(); SFX.quake(); G.quake = 2.5; G.quakeT = 9; rubble(26);
  const a = $('alert'); show(a, true); clearTimeout(startCollapse.t); startCollapse.t = setTimeout(() => show(a, false), 10000);
}
const cracks = [], crackTex = [0, 1, 2].map(() => canvasTex(512, 512, (g) => { // jagged cracks branching out from a point
  const branch = (x, y, a, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < len; i++) { a += rand(-0.55, 0.55); x += Math.cos(a) * rand(10, 22); y += Math.sin(a) * rand(10, 22); g.lineTo(x, y); if (w > 1.6 && Math.random() < 0.3) { g.stroke(); branch(x, y, a + rand(-1.2, 1.2), Math.floor(len * 0.5), w * 0.55); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(150,170,200,.5)'; for (let k = 0; k < 6; k++) branch(256, 256, k * 1.05 + rand(-0.3, 0.3), 9, 10);     // a faint hot glow underneath
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#000';
  const seed = Math.random; for (let k = 0; k < 6; k++) branch(256, 256, k * 1.05 + rand(-0.3, 0.3), 10, 5);
  g.fillStyle = '#000'; g.beginPath(); g.arc(256, 256, 14, 0, 7); g.fill();
}));
function addCrack(near) { // the floor splits open
  if (cracks.length >= 46) { mainWorld.remove(cracks.shift()); }
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: crackTex[Math.floor(rand(3))], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const x = near ? clamp(P.x + rand(-14, 14), -HX + 4, HX - 4) : rand(-HX + 4, HX - 4), z = near ? clamp(P.z + rand(-11, 11), -HZ + 4, 14) : rand(-HZ + 4, 14);
  m.rotation.x = -Math.PI / 2; m.rotation.z = rand(6.28); m.position.set(x, 0.022 + cracks.length * 0.0004, z); m.userData = { k: 0, s: rand(5, 12) }; m.scale.set(0.5, 0.5, 1); mainWorld.add(m); cracks.push(m);
  if (near) { SFX.thump(); for (let k = 0; k < 10; k++) drop(x + rand(-1.5, 1.5), 0.1, z + rand(-1.5, 1.5), rand(-2, 2), rand(1, 4), rand(-2, 2), 0x55606e, 0.8, rand(0.04, 0.09), 9, 0); }
}
function clearCracks() { for (const c of cracks) mainWorld.remove(c); cracks.length = 0; }
function rubble(n) { // bits of ceiling coming down
  for (let k = 0; k < n; k++) {
    if (chunks.length >= CHUNK_MAX) chunks.shift();
    const x = clamp(P.x + rand(-26, 26), -HX + 1, HX - 1), z = clamp(P.z + rand(-18, 18), -HZ + 1, HZ - 1), g = rand(0.12, 0.3);
    chunks.push({ x, y: WALL_H - 0.6, z, vx: rand(-1, 1), vy: rand(-3, 0), vz: rand(-1, 1), s: Math.random() < 0.2 ? rand(0.2, 0.42) : rand(0.06, 0.2), rx: rand(6), rz: rand(6), w: rand(-10, 10), life: rand(9, 15), col: new T.Color(g, g * 1.05, g * 1.2), rest: false, dry: true });
    drop(x, WALL_H - 0.7, z, rand(-0.6, 0.6), -1, rand(-0.6, 0.6), 0x55606e, 1.6, 0.035, 5, 0);
  }
}
function updateCollapse(dt) {
  if ((G.quakeT = (G.quakeT ?? 6) - dt) <= 0) { G.quakeT = rand(8, 16); G.quake = rand(1.2, 2); SFX.quake(); rubble(34); for (let k = 0; k < 3; k++) addCrack(true); }   // a tremor every so often
  G.quake = Math.max(0, (G.quake || 0) - dt);
  if (Math.random() < dt * 5) rubble(1);
  if (Math.random() < dt * 0.22) addCrack();
  for (const c of cracks) if (c.userData.k < 1) { c.userData.k = Math.min(1, c.userData.k + dt * 1.6); const q = c.userData.s * (0.15 + 0.85 * c.userData.k); c.scale.set(q, q, 1); }
  const a = 0.005 + 0.045 * Math.min(1, G.quake);
  camera.position.x += rand(-a, a); camera.position.y += rand(-a, a); camera.rotation.z = rand(-a, a) * 0.3; camera.updateMatrixWorld(true);
}
/* ======================= THE FRY FACTORY PLAYS BY ITS OWN RULES ======================= */
// kill streaks (Fry Frenzy), sprout turrets (Spud Buds), a free recipe card after every stage, and a Today's Special that bends the rules of the next stage
const SPECIALS = { stampede: ['STAMPEDE', 'way more potatoes, but weaker'], big: ['BIG BOYS', 'fewer potatoes, but huge, and they pay triple'], gold: ['GOLD RUSH', 'golden potatoes everywhere'],
  happy: ['HAPPY HOUR', 'fries sell for 50% more'], speed: ['SPEED SPUDS', 'fast potatoes that pay better'], grav: ['MOON GRAVITY', 'everybody floats'] };
const CARDS = {
  salt: ['Extra Salt', 'salt', '+10% damage'], dip: ['Secret Dip', 'coin', '+12% money for every carton'], hands: ['Hot Hands', 'bolt', '+8% hit and shoot speed'], feet: ['Greased Boots', 'jump', '+5% move speed'],
  skin: ['Jacket Potato', 'heart', '+15 max health, and hits hurt 5% less'], second: ['Second Helping', 'spud', '+8% chance a potato is worth double'], lucky: ['Lucky Spud', 'star', '+2% golden potatoes'],
  budrate: ['Chatty Buds', 'sprout', 'Spud Buds shoot 15% faster'], budpow: ['Angry Buds', 'sprout', 'Spud Buds hit 25% harder'], long: ['Slow Burn', 'flame', 'Frenzy lasts 0.6 seconds longer'],
  hot: ['Hot Potato', 'burst', '+7% chance a dead potato blows up'], cream: ['Sour Cream', 'shield', '+20 shield that soaks up hits and grows back'], tips: ['Tip Jar', 'coin', 'A fat tip from a happy customer, right now'],
};
const frenzyCap = () => 10 + 8 * U.ffrenzy, frenzyMult = () => 1 + Math.min(G.combo, frenzyCap()) * 0.04, frenzyDur = () => 3 + 0.8 * U.ffrenzy + 0.6 * CARD('long'), maxSh = () => 30 * U.fsour + 20 * CARD('cream');
let mashDepth = 0, curW = null;
function frySpawn(d) {
  const sp = G.special; d.hp *= 0.6;   // ordinary potatoes go down a few hits sooner
  if (sp === 'stampede') d.hp *= 0.65;
  if (sp === 'speed') { d.speed *= 1.3; d.val = Math.round(d.val * 1.4); }
  if (Math.random() < 0.015 + 0.025 * U.fgold + 0.02 * CARD('lucky') + (sp === 'gold' ? 0.18 : 0)) { d.golden = true; d.val *= 8; d.mat.color.set(0xffc93a); d.mat.metalness = 0.8; d.mat.roughness = 0.3; d.speed *= 1.15; }
  d.maxHp = d.hp;
}
function fryHit(d, amt) {
  if (U.fcrit && Math.random() < 0.06 * U.fcrit) { amt *= 3; for (let k = 0; k < 6; k++) spark(d.x, d.y + 1.1 * d.sc, d.z, rand(-4, 4), rand(2, 7), rand(-4, 4), 0xfff2a8, 0.35, 0.09, 12); tone('square', 1500, 900, 0.06, 0.04); }
  return amt;
}
function fryKill(d) {
  G.combo++; G.comboT = frenzyDur();
  d.val = Math.max(1, Math.round(d.val * frenzyMult() * (Math.random() < 0.08 * CARD('second') ? 2 : 1)));
  if (G.combo === 10 || G.combo === 25 || G.combo === 50 || G.combo === 100) { showMsg('FRY FRENZY: ' + G.combo + ' IN A ROW', 1.6); SFX.buy(); }
  if (U.flife && G.deadT <= 0) P.hp = Math.min(maxHp(), P.hp + 2 * U.flife);
  const cy = d.y + 0.8 * d.sc;
  if (U.fmash && mashDepth < 4) { // it bursts, and the mash hurts everything close by
    mashDepth++; const R = 2.2 + 0.5 * U.fmash, dm = d.maxHp * 0.14 * U.fmash; puff(d.x, cy, d.z, 0xf2e6c8, 14, 6, 0.45, 0.2);
    for (const o of dogs.slice()) if (o !== d && o.hp > 0 && (o.state === 'walk' || o.state === 'air') && Math.hypot(o.x - d.x, o.z - d.z) < R + o.r) damageDog(o, dm, o.x, o.y + 0.8 * o.sc, o.z);
    mashDepth--;
  }
  if (d.def.split && dogs.length < 55) for (let k = 0; k < 2; k++) spawnDog(null, { at: { x: d.x, z: d.z, y: d.y }, def: MASHBIT });   // a mashling comes apart into two smaller ones
  if (mashDepth < 2 && Math.random() < 0.07 * CARD('hot')) { mashDepth += 2; explode(d.x, cy, d.z, 5, d.maxHp * 0.8, 0xffb347); mashDepth -= 2; }
}
function fryGuard(dmg) { // jacket potato cards, then the sour cream shield
  dmg *= Math.pow(0.95, CARD('skin')); P.shT = 4;
  if (P.sh > 0) { const a = Math.min(P.sh, dmg); P.sh -= a; dmg -= a; tone('sine', 900, 500, 0.08, 0.06); puff(P.x, P.y + 1.2, P.z, 0xffffff, 5, 3, 0.25, 0.12); }
  return dmg;
}
function gravyK(d, dist, dt) { // frozen solid by the Frozen Fry Blaster, or frying in an oil pit
  if (BRK.on && d.y < 0.5 && inOil(d.x, d.z)) { d.off -= 0.5; d.hp -= d.maxHp * 0.4 * dt; cook(d, d.mat, dt * 0.5, d.x, d.y + d.h * 0.4, d.z); if (Math.random() < dt * 10) drop(d.x + rand(-0.4, 0.4), 0, d.z + rand(-0.4, 0.4), rand(-1, 1), rand(2, 4), rand(-1, 1), 0xf7d267, 0.5, rand(0.04, 0.08), 12, 0); if (d.hp <= 0) oilDoomed.push(d); return 0.45; }
  if (d.frz > 0) { d.frz -= dt; if (d.flash <= 0) d.mat.emissive.setRGB(0.04, 0.16, 0.4); if (d.frz <= 0) d.mat.emissive.setRGB(0, 0, 0); return 0.3; }
  return 1;
}
function fryChain(d0, dmg, W) { // the shot leaps on from the first potato to the nearest ones
  let prev = d0, k = 1; const seen = [d0];
  for (let n = 0; n < W.chain; n++) {
    let best = null, bd = 9; for (const o of dogs) { if (seen.includes(o) || o.hp <= 0 || (o.state !== 'walk' && o.state !== 'air')) continue; const q = Math.hypot(o.x - prev.x, o.y - prev.y, o.z - prev.z); if (q < bd) { bd = q; best = o; } }
    if (!best) break; k *= W.chainK; cA.set(prev.x, prev.y + prev.off + prev.h * 0.6, prev.z); cB.set(best.x, best.y + best.off + best.h * 0.6, best.z); tracer(cA, cB, W.col, 0.05, 4); seen.push(best);
    damageDog(best, dmg * k, cB.x, cB.y, cB.z); prev = best;
  }
}
const SLUG = { sixer: [0.085, 0.07, 0.12, 0xc9a56b, 1], seeker: [0.035, 0.035, 0.08, 0x8dff5a, 0], gatling: [0.04, 0.04, 0.075, 0xd9962e, 0] }, slugs = [], slugPool = [], slugMats = {};
function fireSlug(id, a, b) { // the thing the gun is loaded with, flying from the muzzle to where the shot landed
  const q = SLUG[id], m = slugPool.pop() || new T.Mesh(GEO.ball, null), len = a.distanceTo(b) || 1;
  m.material = slugMats[id] || (slugMats[id] = q[4] ? new T.MeshStandardMaterial({ color: q[3], map: skinTex, roughness: 0.75 }) : glow(q[3], 2.2)); m.scale.set(q[0], q[1], q[2]); m.position.copy(a); m.lookAt(b); m.visible = true; scene.add(m);
  slugs.push({ m, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len, dz: (b.z - a.z) / len, left: len, spin: q[4] });
}
function updateSlugs(dt) {
  for (let i = slugs.length - 1; i >= 0; i--) { const g = slugs[i], st = Math.min(g.left, 95 * dt); g.m.position.x += g.dx * st; g.m.position.y += g.dy * st; g.m.position.z += g.dz * st; g.left -= st; if (g.spin) g.m.rotation.z += dt * 30;
    if (g.left <= 0.01) { scene.remove(g.m); slugPool.push(g.m); slugs.splice(i, 1); } }
}
/* ---------- the Potato Conveyor: a belt down the middle of the floor that carries bodies to the fryer ---------- */
const FB = { z1: PIT.z - PIT.r + 0.25, w: 2.6, len: [0, 6, 11, 16, 21, 26], cap: [0, 3, 6, 10, 16, 30], g: null, tex: null, n: 0 };
function buildFryBelt() {
  if (FB.g) { scene.remove(FB.g); FB.g = null; } const lv = clamp(U.fbelt, 0, 5); if (!lv) return;
  const L = FB.len[lv], g = FB.g = new T.Group(), zc = FB.z1 - L / 2, steel = std(0x8a96a8, 0.3, 0.9), dark = std(0x1c1c1f, 0.5, 0.5); scene.add(g);
  if (!FB.tex) { FB.tex = canvasTex(128, 128, (c, w) => { c.fillStyle = '#17171a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#34343a'; c.lineWidth = 7; c.beginPath(); c.moveTo(14, 30); c.lineTo(64, 84); c.lineTo(114, 30); c.stroke(); c.fillStyle = '#0c0c0e'; c.fillRect(0, 0, w, 4); c.fillRect(0, 64, w, 3); }); FB.tex.wrapS = FB.tex.wrapT = T.RepeatWrapping; }
  FB.tex.repeat.set(1, L / FB.w);
  const top = new T.Mesh(new T.PlaneGeometry(FB.w, L), new T.MeshStandardMaterial({ map: FB.tex, roughness: 0.85 })); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.115, zc); top.receiveShadow = true; g.add(top); box(FB.w, 0.1, L, dark, 0, 0.06, zc, g);
  for (const sx of [-1, 1]) { box(0.09, 0.17, L + 0.3, steel, sx * (FB.w / 2 + 0.045), 0.085, zc, g); box(0.03, 0.02, L + 0.3, glow(0xff8a2a, 0.9), sx * (FB.w / 2 + 0.045), 0.18, zc, g); }
  for (const z of [FB.z1, FB.z1 - L]) mesh(GEO.cyl, steel, 0, 0.08, z, 0.09, FB.w, 0.09, g).rotation.z = Math.PI / 2;
  for (let z = FB.z1 - 2; z > FB.z1 - L; z -= 4) box(FB.w + 0.3, 0.05, 0.12, dark, 0, 0.03, z, g);
}
function fryMagnet(c, dt) { // a body lying on the belt rides it to the fryer (only so many at a time)
  const lv = clamp(U.fbelt, 0, 5);
  if (Math.abs(c.x) > FB.w / 2 || c.z < FB.z1 - FB.len[lv] - 0.2 || c.y > 1) { c.ride = false; return; }
  if (!c.ride) { if (FB.n >= FB.cap[lv]) return; c.ride = true; } FB.n++;
  c.z += (2.2 + 0.4 * lv) * dt; c.x = lerp(c.x, clamp(c.x, -0.8, 0.8), dt * 2); c.jig = Math.max(c.jig, 0.03);
}
/* ---------- Spud Buds: friendly sprouts in plant pots that shoot seeds ---------- */
const BUD_PADS = [[-13, 1.5], [13, 1.5], [-19, -9.5], [19, -9.5], [-5.5, -15], [5.5, -15]], buds = [];
function syncBuds() {
  while (buds.length < Math.min(U.fbud, BUD_PADS.length)) {
    const [x, z] = BUD_PADS[buds.length], g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    const pot = std(0xb5562a, 0.7, 0), soil = std(0x2a1a10, 0.95, 0), skin = std(0xc9a56b, 0.75, 0), leaf = std(0x4caf3a, 0.5, 0), dark = std(0x1c1c1f, 0.4, 0.6), white = std(0xf6f2e8, 0.3, 0), black = std(0x0a0806, 0.3, 0);
    solid(mesh(new T.CylinderGeometry(0.62, 0.45, 0.7, 22), pot, 0, 0.35, 0, 1, 1, 1, g));
    const rim = new T.Mesh(new T.TorusGeometry(0.62, 0.07, 8, 26), pot); rim.rotation.x = Math.PI / 2; rim.position.y = 0.7; g.add(rim);
    const band = new T.Mesh(new T.TorusGeometry(0.52, 0.025, 6, 26), glow(0xff8a2a, 1.6)); band.rotation.x = Math.PI / 2; band.position.y = 0.22; g.add(band);
    mesh(GEO.cyl, soil, 0, 0.69, 0, 0.57, 0.04, 0.57, g);
    const H = new T.Group(); H.position.y = 1.12; g.add(H);
    solid(mesh(GEO.sphere, skin, 0, 0, 0, 0.42, 0.5, 0.4, H));
    for (const sd of [-1, 1]) { mesh(GEO.sphere, white, sd * 0.15, 0.14, 0.31, 0.09, 0.1, 0.06, H); mesh(GEO.sphere, black, sd * 0.15, 0.14, 0.36, 0.04, 0.045, 0.025, H); box(0.16, 0.035, 0.04, std(0x5a3f22, 0.8, 0), sd * 0.15, 0.27, 0.33, H).rotation.z = -sd * 0.35;
      const lf = mesh(GEO.sphere, leaf, sd * 0.15, 0.78, 0, 0.17, 0.025, 0.09, H); lf.rotation.z = sd * 0.45; }
    mesh(GEO.cylLo, leaf, 0, 0.6, 0, 0.03, 0.32, 0.03, H);
    mesh(GEO.cyl, dark, 0, -0.1, 0.5, 0.1, 0.42, 0.1, H).rotation.x = Math.PI / 2;                                              // it spits seeds out of a stubby barrel
    const mz = new T.Mesh(new T.TorusGeometry(0.1, 0.02, 6, 18), glow(0xb6ff5a, 2)); mz.position.set(0, -0.1, 0.71); H.add(mz);
    PILLARS.push([x, z, 0.55]); buds.push({ g, H, x, z, cd: rand(1), kick: 0, yaw: rand(6.28) });
    if (G.state === 'play') puff(x, 1, z, 0x7dff6a, 16, 4, 0.5, 0.16);
  }
}
function updateBuds(dt) {
  for (const b of buds) {
    b.kick = Math.max(0, b.kick - dt * 6); b.H.scale.set(1 + b.kick * 0.1, 1 - b.kick * 0.12, 1 + b.kick * 0.1); b.H.position.y = 1.12 + Math.sin(G.time * 2 + b.x) * 0.03;
    let best = null, bd = 30;
    if (!G.inBreak) for (const d of dogs) { if ((d.state !== 'walk' && d.state !== 'air') || d.hp <= 0 || d.y > 6) continue; const q = Math.hypot(d.x - b.x, d.z - b.z); if (q < bd) { bd = q; best = d; } }
    if (best) b.yaw = Math.atan2(best.x - b.x, best.z - b.z); else b.yaw += dt * 0.4;
    b.H.rotation.y = b.yaw; b.cd -= dt;
    if (best && b.cd <= 0) {
      b.cd = 1.1 / (1 + 0.15 * CARD('budrate')); b.kick = 1;
      const ty = best.y + best.off + 0.8 * best.sc, sx = b.x + Math.sin(b.yaw) * 0.75, sz = b.z + Math.cos(b.yaw) * 0.75;
      for (let k = 1; k <= 6; k++) { const t = k / 7; spark(lerp(sx, best.x, t), lerp(1.02, ty, t), lerp(sz, best.z, t), 0, 0, 0, 0xb6ff5a, 0.1, 0.07, 0); }
      tone('square', 880, 420, 0.06, 0.03);
      damageDog(best, hpBase() * 0.13 * (1 + 0.15 * (U.fbud - 1)) * (1 + 0.25 * CARD('budpow')), best.x, ty, best.z);
    }
  }
}
/* ---------- recipe cards: one free pick after every stage ---------- */
function fryStageEnd() {
  const ks = Object.keys(SPECIALS); G.special = !fbossAt(G.wave) && G.wave % 2 === 0 ? ks[Math.floor(Math.random() * ks.length)] : null;   // every second wave is a special one
  G.cardT = G.wave % 2 ? 1.6 : 0; P.sh = maxSh(); if (G.wave === 21 && !BRK.on) G.quakeNow = true;                                                                                          // and a recipe card after every second wave
}
const CARD_COL = { salt: '#ff6a3a', hands: '#ff6a3a', hot: '#ff6a3a', dip: '#ffd23c', second: '#ffd23c', lucky: '#ffd23c', tips: '#ffd23c', long: '#ffd23c', skin: '#9fd8ff', cream: '#9fd8ff', feet: '#9fd8ff', budrate: '#8dff5a', budpow: '#8dff5a' };
const deckSize = () => Object.values(G.cards).reduce((a, b) => a + b, 0);
function offerCards() {
  const pool = Object.keys(CARDS).filter(k => !(k.startsWith('bud') && !U.fbud)), pick = [];
  while (pick.length < 3) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  G.picking = pick; G.pickAnim = false; if (G.treeOpen) closeTree();
  const row = $('cardRow'); row.innerHTML = '';
  pick.forEach((k, i) => {
    const c = CARDS[k], b = document.createElement('button'); b.className = 'rcard'; b.style.setProperty('--k', CARD_COL[k] || '#ffb04d'); b.style.animationDelay = (i * 0.11) + 's';
    b.innerHTML = '<u></u><s>' + icon(c[1]) + '</s><i>' + icon(c[1]) + '</i><b></b><small></small><em></em><s class="br">' + icon(c[1]) + '</s>';
    b.children[3].textContent = c[0]; b.children[4].textContent = c[2]; b.children[5].textContent = (G.cards[k] ? 'OWNED x' + G.cards[k] + '  ·  ' : '') + (isTouch ? 'TAP' : 'KEY ' + (i + 1));
    b.onclick = () => pickCard(i); row.appendChild(b);
  });
  const own = Object.keys(G.cards).filter(k => G.cards[k] > 0 && CARDS[k]); $('deckList').textContent = own.length ? 'YOUR DECK  ·  ' + own.map(k => CARDS[k][0] + (G.cards[k] > 1 ? ' x' + G.cards[k] : '')).join('  ·  ') : '';
  show($('cards'), true); input.fireM = input.grabM = false; if (document.pointerLockElement) document.exitPointerLock(); refreshBreak();
  for (let i = 0; i < 3; i++) tone('triangle', 500 + i * 120, 700 + i * 120, 0.07, 0.07, i * 0.11);
  if (params.has('bot')) pickCard(0);
}
function pickCard(i) {
  if (!G.picking || !G.picking[i] || G.pickAnim) return; const k = G.picking[i];
  if (k === 'tips') { const tip = nice(90 * (1 + 0.25 * (WV() - 1)) * moneyMult()); G.money += tip; showMsg('TIP JAR: +$' + fmt(tip), 2.2); }
  else G.cards[k] = (G.cards[k] || 0) + 1;
  P.hp = maxHp(); P.sh = maxSh(); save();
  const done = () => { G.picking = null; G.pickAnim = false; show($('cards'), false); refreshBreak(); const d = $('deck'); d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); SFX.buy(); if (!params.has('bot')) lock(); };
  if (params.has('bot')) return done();
  G.pickAnim = true; tone('triangle', 900, 1400, 0.12, 0.09); fryHud();
  const row = $('cardRow'), el = row.children[i], a = el.getBoundingClientRect(), d = $('deck').getBoundingClientRect();   // the card you chose flies off to the deck in the corner
  [...row.children].forEach((c, j) => { c.style.animationDelay = '0s'; c.classList.add(j === i ? 'take' : 'drop'); });
  requestAnimationFrame(() => { el.style.transform = 'translate(' + (d.left + d.width / 2 - a.left - a.width / 2) + 'px,' + (d.top + d.height / 2 - a.top - a.height / 2) + 'px) scale(.1) rotate(28deg)'; });
  setTimeout(done, 640);
}
window.addEventListener('keydown', e => { if (G.picking && /^(Digit|Numpad)[123]$/.test(e.code)) { e.preventDefault(); pickCard(+e.code.slice(-1) - 1); } }, true);
function updateFry(dt) {
  for (const d of oilDoomed.splice(0)) if (dogs.includes(d)) killDog(d);
  if (BRK.on) updateBreak(dt);
  if (G.combo) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  FB.n = 0; if (FB.tex && U.fbelt) FB.tex.offset.y += dt * (2.2 + 0.4 * U.fbelt) / FB.w;
  P.sh = P.sh || 0; P.shT = (P.shT || 0) - dt; const ms = maxSh(); if (P.shT <= 0 && P.sh < ms) P.sh = Math.min(ms, P.sh + ms * 0.25 * dt);
  if (G.cardT > 0 && G.inBreak && !G.cine) { G.cardT -= dt; if (G.cardT <= 0) offerCards(); }
  for (const d of dogs) if (d.golden && Math.random() < dt * 9) spark(d.x + rand(-0.4, 0.4) * d.sc, d.y + d.off + rand(0.2, 1.5) * d.sc, d.z + rand(-0.4, 0.4) * d.sc, 0, rand(0.5, 1.5), 0, 0xffe27a, 0.4, 0.07, 0);
  updateBuds(dt); updateBossFx(dt); updateSlugs(dt); curW = null;
}
function fryHud() {
  const on = G.combo >= 2 && !G.cine; show($('frenzy'), on);
  if (on) { setText($('frenzyX'), 'FRENZY x' + frenzyMult().toFixed(2)); setText($('frenzyN'), G.combo + ' IN A ROW' + (G.combo >= frenzyCap() ? ' · MAXED' : '')); $('frenzyBar').style.width = clamp(100 * G.comboT / frenzyDur(), 0, 100) + '%'; }
  setText($('specTxt'), G.special ? "TODAY'S SPECIAL: " + SPECIALS[G.special][0] : '');
  const n = deckSize(); show($('deck'), n > 0 || !!G.picking); setText($('deckN'), 'DECK ' + n);
}
/* ======================= THE EARTHQUAKE: after the wave 20 boss the roof comes in and the floor opens onto boiling oil ======================= */
const BRK = { on: false, built: false, holes: [[-8, 2.5, 2.6], [15, -13, 2.4], [-22.5, 7, 2.8], [22.5, 4, 2.6], [-16, -16, 2.2], [11, 10.5, 2.0]], pits: [], slabs: [], shafts: [], n: 0, fog: false }, oilDoomed = [];
const jag = (x, z, r, i) => Array.from({ length: 16 }, (_, k) => { const a = k / 16 * 6.283, q = r * (0.8 + 0.2 * Math.abs(Math.sin(k * 12.9898 + i * 78.233) * 43758.5453 % 1)); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; });   // a ragged outline
const jagPath = (pts, sz) => { const q = new T.Path(); pts.forEach(([x, z], k) => k ? q.lineTo(x, z * sz) : q.moveTo(x, z * sz)); q.closePath(); return q; };
function inOil(x, z) { for (let i = 0; i < BRK.pits.length; i++) { const h = BRK.holes[i]; if (BRK.pits[i].visible && Math.hypot(x - h[0], z - h[1]) < h[2] * 0.76) return true; } return false; }
function buildBreak() {
  if (BRK.built) return; BRK.built = true;
  const sh = new T.Shape(); sh.moveTo(-OUT_X, -HZ); sh.lineTo(OUT_X, -HZ); sh.lineTo(OUT_X, HZ); sh.lineTo(-OUT_X, HZ); sh.closePath();
  BRK.holes.forEach(([x, z, r], i) => sh.holes.push(jagPath(jag(x, z, r, i), 1))); anim.ceil.geometry.dispose(); anim.ceil.geometry = new T.ShapeGeometry(sh);
  const skyT = canvasTex(512, 512, (g, w) => { // a sick evening sky
    const gr = g.createRadialGradient(w * 0.5, w * 0.5, 10, w * 0.5, w * 0.5, w * 0.6); gr.addColorStop(0, '#f2e6a0'); gr.addColorStop(0.3, '#d9a04a'); gr.addColorStop(0.7, '#7a4a3a'); gr.addColorStop(1, '#2a1c2e'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 60; i++) { const x = rand(w), y = rand(w), r = rand(20, 80), c = g.createRadialGradient(x, y, 1, x, y, r); c.addColorStop(0, i % 4 ? 'rgba(40,30,40,.35)' : 'rgba(150,200,60,.25)'); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
  const sky = BRK.sky = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshBasicMaterial({ map: skyT, fog: false })); sky.rotation.x = Math.PI / 2; sky.position.y = WALL_H + 30; sky.visible = false; scene.add(sky);
  const rock = new T.MeshStandardMaterial({ color: 0x1c140d, roughness: 0.95, side: T.BackSide }), roofM = new T.MeshStandardMaterial({ color: 0x15171b, roughness: 0.8, side: T.DoubleSide }), tileM = std(0x9a968e, 0.5, 0.2), slabM = std(0x23262b, 0.55, 0.5), pipeM = std(0x8a96a8, 0.3, 0.9);
  const oilM = new T.MeshStandardMaterial({ color: 0xd9901a, emissive: 0x7a3a00, emissiveIntensity: 0.55, roughness: 0.12 });
  BRK.holes.forEach(([x, z, r], i) => {
    const pit = new T.Group(); pit.position.set(x, 0, z); pit.visible = false; scene.add(pit); refl.hide.push(pit); BRK.pits.push(pit);
    mesh(new T.CylinderGeometry(r * 1.02, r * 0.85, 1.5, 22, 1, true), rock, 0, -0.75, 0, 1, 1, 1, pit);
    const oil = new T.Mesh(new T.CircleGeometry(r * 1.02, 26), oilM); oil.rotation.x = -Math.PI / 2; oil.position.y = -0.5; pit.add(oil);
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + i, q = r * rand(0.98, 1.2), b = box(rand(0.4, 0.9), 0.1, rand(0.3, 0.7), tileM, Math.cos(a) * q, 0.04, Math.sin(a) * q, pit); b.rotation.set(rand(-0.3, 0.3), rand(6.28), rand(-0.3, 0.3)); b.castShadow = true; }   // broken tiles round the edge
    mesh(new T.CylinderGeometry(r * 1.03, r * 1.03, 1.6, 20, 1, true), roofM, x, WALL_H + 0.8, z);                                                                                                                     // the thickness of the roof round the hole above
    const sf = new T.Mesh(new T.CylinderGeometry(r * 0.85, r * 1.25, WALL_H, 20, 1, true), new T.MeshBasicMaterial({ color: 0xf2e6b0, transparent: true, opacity: 0.045, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    sf.position.set(x, WALL_H / 2, z); sf.visible = false; sf.renderOrder = 6; scene.add(sf); refl.hide.push(sf); BRK.shafts.push(sf);                                                                              // daylight coming down through it
    const g = new T.Group(), w = r * 2.25; box(w, 0.4, w, slabM, 0, 0, 0, g).castShadow = true; box(w * 0.3, 0.1, w * 0.8, std(0x3a3d42, 0.4, 0.4), w * 0.2, -0.24, 0, g); const pp = mesh(GEO.cylLo, pipeM, -w * 0.2, -0.3, 0, 0.12, w * 0.9, 0.12, g); pp.rotation.x = Math.PI / 2;
    g.position.set(x, WALL_H - 0.2, z); scene.add(g); BRK.slabs.push({ g, state: 0, vy: 0 });                                                                                                                        // the piece of ceiling that plugs it, for now
  });
}
function openPit(i) { // a slab has gone through the floor here
  BRK.pits[i].visible = true; BRK.shafts[i].visible = true; BRK.n = Math.max(BRK.n, i + 1);
  const old = anim.floor.geometry; anim.floor.geometry = anim.mkFloor(BRK.holes.map(([x, z, r], k) => BRK.pits[k].visible ? jagPath(jag(x, z, r * 0.94, k), -1) : null).filter(Boolean)); old.dispose();
  const s = BRK.slabs[i], h = BRK.holes[i]; s.state = 2; s.g.position.set(h[0] + h[2] * 0.42, -0.5, h[1] - h[2] * 0.3); s.g.rotation.set(0.5, i * 1.3, 0.3); s.g.scale.setScalar(0.36);                                           // what is left of it, half sunk
}
function thinFog() { if (BRK.fog) return; BRK.fog = true; for (const m of anim.roofFog || []) m.material.opacity *= 0.4; }
function syncBroken() { // past wave 20 the damage is already done
  if (G.wave <= 20 || BRK.on || G.quakeNow || (G.cine && G.cine.kind === 'quake')) return;
  buildBreak(); BRK.sky.visible = true; thinFog(); for (let i = 0; i < BRK.holes.length; i++) openPit(i); BRK.on = true;
}
function updateBreak(dt) {
  for (let i = 0; i < BRK.pits.length; i++) { if (!BRK.pits[i].visible) continue; const [x, z, r] = BRK.holes[i]; // the oil rolls and spits
    if (Math.random() < dt * 7) { const a = rand(6.28), q = rand(r * 0.8); drop(x + Math.cos(a) * q, -0.45, z + Math.sin(a) * q, rand(-0.4, 0.4), rand(1.2, 3), rand(-0.4, 0.4), Math.random() < 0.5 ? 0xf7d267 : 0xffe9a8, 0.45, rand(0.03, 0.07), 12, 0); }
    if (Math.random() < dt * 1.5) drop(x + rand(-r, r) * 0.6, -0.2, z + rand(-r, r) * 0.6, rand(-0.2, 0.2), rand(0.7, 1.5), rand(-0.2, 0.2), 0xe6e2da, 1.4, rand(0.09, 0.16), -0.7, 0); }
  for (const c of corpses) if (c.rest && c.y < 0.7 && c.y > -0.14 && inOil(c.x, c.z)) { c.y = Math.max(-0.15, c.y - dt * 0.8); c.g.position.y = c.y; c.mat.color.lerp(tmpCol.set(0xc98a2a), dt * 2); }   // dead ones sink in and fry; suck them out later
  const inIt = G.deadT <= 0 && P.y < 0.25 && inOil(P.x, P.z); $('hurt').style.opacity = inIt ? 0.75 : BRK.wasIn ? 0 : $('hurt').style.opacity; BRK.wasIn = inIt;
  if (inIt && !(DEBUG && params.has('god'))) { // it boils you: 20 health a second
    P.hp -= 20 * dt; P.shT = 4; if ((BRK.sz = (BRK.sz || 0) - dt) <= 0) { BRK.sz = 0.22; noise(0.18, 0.1, rand(4200, 6200)); SFX.hurt(); }
    for (let q = 0; q < 2; q++) drop(P.x + rand(-0.4, 0.4), P.y + 0.6, P.z + rand(-0.4, 0.4), rand(-1.5, 1.5), rand(2, 5), rand(-1.5, 1.5), 0xf7d267, 0.5, rand(0.04, 0.08), 12, 0);
    if (P.hp <= 0) { if (G.inBreak) P.hp = 1; else { P.hp = 0; G.deadT = 3; SFX.die(); showMsg('YOU GOT DEEP FRIED', 2.8); input.fireM = false; $('hurt').style.opacity = 0; BRK.wasIn = false; } }
  }
}
function startQuake() {
  G.quakeNow = false; buildBreak(); G.cine = { kind: 'quake', t: 0 }; document.body.classList.add('cine'); $('cineName').textContent = ''; $('cineSub').textContent = ''; P.sucker = false; syncSucker(); input.fireM = input.grabM = false; msgTimer = 0; $('msg').style.opacity = 0; refreshBreak(); setSong(null);
  const n = $('news'); n.className = ''; $('newsHead').textContent = 'NUCLEAR WASTE IS POURING INTO THE OCEAN'; show(n, true);
  [659, 784, 988, 1319].forEach((f, i) => tone('square', f, f, 0.16, 0.09, i * 0.13)); tone('sawtooth', 110, 110, 0.9, 0.07, 0.1);
}
CINES.quake = (c, dt) => {
  c.t += dt; const t = c.t, NEWS = 9, h0 = BRK.holes[0]; vm.visible = false; suckVM.visible = false;
  if (t < NEWS) { // the broadcast
    camera.position.set(-31, 5, 12); camera.lookAt(0, 15, -5);
    if (t > 4.6 && !c.n1) { c.n1 = 1; $('newsHead').textContent = 'MASSIVE EARTHQUAKE WARNING: TAKE COVER NOW'; $('news').classList.add('quake'); tone('square', 880, 880, 0.2, 0.1); tone('square', 880, 880, 0.2, 0.1, 0.3); SFX.quake(); }
    if (t > 7.7 && !c.n2) { c.n2 = 1; $('news').classList.add('lost'); noise(1.2, 0.2, 3000); SFX.quake(); }
    return;
  }
  if (!c.q1) { c.q1 = 1; show($('news'), false); SFX.alarm(); SFX.quake(); G.flicker = 5; BRK.sky.visible = true; thinFog(); }
  const q = t - NEWS;
  BRK.slabs.forEach((sl, i) => { // the roof lets go, one piece at a time
    const rel = i ? 6.6 + (i - 1) * 0.7 : 2.6, g = sl.g, h = BRK.holes[i];
    if (sl.state === 0) { if (q > rel - 1) { g.rotation.z = Math.sin(t * 44) * 0.03; if (Math.random() < 0.4) puff(h[0] + rand(-h[2], h[2]), WALL_H - 0.5, h[1] + rand(-h[2], h[2]), 0xffb347, 2, 2.5, 0.6, 0.08, 14); }
      if (q > rel) { sl.state = 1; sl.vy = -2; SFX.zap(); SFX.crunch(); BRK.shafts[i].visible = true; } }
    else if (sl.state === 1) { sl.vy -= 26 * dt; g.position.y += sl.vy * dt; g.rotation.x += dt * 0.55; g.rotation.z += dt * 0.35;
      if (Math.random() < 0.6) drop(g.position.x + rand(-2, 2), g.position.y + 0.5, g.position.z + rand(-2, 2), rand(-1, 1), rand(0, 2), rand(-1, 1), 0x6a6e76, 0.8, rand(0.05, 0.1), 6, 0);
      if (g.position.y <= 0.3) { // and goes straight through the floor
        openPit(i); SFX.boom(); SFX.quake(); SFX.thump(); c.jolt = 0.5;
        puff(h[0], 0.4, h[1], 0xb0a898, 40, 11, 0.9, 0.22, 12); puff(h[0], 0.3, h[1], 0xf7d267, 26, 9, 0.7, 0.16, 16);
        for (let k = 0; k < 34; k++) { const a = rand(6.28), sp = rand(2, 7); drop(h[0] + Math.cos(a) * rand(h[2]), 0, h[1] + Math.sin(a) * rand(h[2]), Math.cos(a) * sp, rand(5, 13), Math.sin(a) * sp, 0xf0b93a, 1.1, rand(0.06, 0.12), 15, 0); }   // oil thrown up out of the hole
        for (let k = 0; k < 20; k++) { if (chunks.length >= CHUNK_MAX) chunks.shift(); const v = rand(0.35, 0.6); chunks.push({ x: h[0] + rand(-2, 2), y: 0.3, z: h[1] + rand(-2, 2), vx: rand(-7, 7), vy: rand(3, 9), vz: rand(-7, 7), s: rand(0.07, 0.2), rx: rand(6), rz: rand(6), w: rand(-10, 10), life: rand(8, 14), col: new T.Color(v, v * 0.98, v * 0.94), rest: false, dry: true }); }
      } }
  });
  if (Math.random() < dt * 16) rubble(1); if (Math.random() < dt * 0.7) SFX.quake();
  c.jolt = Math.max(0, (c.jolt || 0) - dt); let sh = 0.07 + c.jolt * 0.5;
  if (q < 2.6) { camera.position.set(-31, 5, 12); camera.lookAt(0, 15, -5); }                                                                          // the whole place shaking
  else if (q < 6.2) { if (!c.cam) c.cam = findCam(h0[0], 1.5, h0[1], 13, 2.4, 0.9, {}); const sy = BRK.slabs[0].g.position.y; c.ly = lerp(c.ly ?? WALL_H * 0.6, Math.max(1, Math.min(sy, WALL_H * 0.6)), dt * 5);
    camera.position.set(c.cam.x, 2.4, c.cam.z); camera.lookAt(h0[0], c.ly, h0[1]); }                                                                   // the first piece, followed all the way down
  else if (q < 11.8) { camera.position.set(31, 8, 13); camera.lookAt(-2, 7 + Math.max(0, 9.5 - q) * 1.2, -5); }                                        // then the rest, from across the room
  else { sh = 0.02; camera.position.set(h0[0] + 5.5, 1.5, h0[1] + 5); camera.lookAt(h0[0], lerp(2, WALL_H, smooth((q - 11.8) / 1.6)), h0[1]); }        // and a look up through the hole at the sky
  camera.position.x += rand(-sh, sh); camera.position.y += rand(-sh, sh); camera.position.z += rand(-sh, sh);
  if (q > 15) { // back to work
    for (let i = 0; i < BRK.holes.length; i++) if (!BRK.pits[i].visible) openPit(i);
    BRK.on = true; G.cine = null; document.body.classList.remove('cine'); if (inOil(P.x, P.z)) { P.x = 0; P.z = 6; } setSong(calmSong()); save(); refreshBreak();
    showMsg('THE FLOOR IS OPEN: STAY OUT OF THE BOILING OIL', 6);
  }
};
/* ======================= FRY FACTORY BOSSES: five fights with nothing in common ======================= */
const MASHLING = { color: 0xf2ead8, hp: 0.9, speed: 4.6, dmg: 6, val: 1.2, scale: 0.75, split: true }, MASHBIT = { color: 0xf2ead8, hp: 0.35, speed: 5.6, dmg: 4, val: 0.6, scale: 0.45 };
const FBOSSES = [
  { name: 'POGO PETE', mini: true, song: 'fmini', def: { fb: 'hank', mini: true, color: 0xb5503c, hp: 26, speed: 3, dmg: 8, val: 2, scale: 2.6, lift: 0.4 } },            // wave 5: leaps on you and sends shockwaves across the floor
  { name: 'BARON VON BAKED', song: 'fboss', def: { fb: 'baron', color: 0xc9ced4, hp: 170, speed: 3, dmg: 16, val: 2.5, scale: 3.6 } },                                   // wave 10: foil armour and a bull charge; only hurts when he has hit a wall
  { name: 'MOTHER MASH', mini: true, song: 'fmini', def: { fb: 'mash', mini: true, color: 0xf2ead8, hp: 34, speed: 3, dmg: 8, val: 2.2, scale: 3.3 } },                 // wave 15: a slow blob that sheds mashlings, which split again
  { name: 'OLD ROOTY', song: 'fboss', def: { fb: 'root', color: 0x6b4a2a, hp: 320, speed: 3, dmg: 16, val: 3, scale: 3.8 } },                                            // wave 20: tunnels under the floor, bursts up beneath you, sprays fries
  { name: 'KING EDWARD THE FRIED', song: 'fking', def: { fb: 'lord', color: 0x6a3a8a, hp: 450, speed: 3, dmg: 16, val: 4, scale: 4.2, lift: 0.15 } },                    // wave 25: flies on a hover throne, rains oil, calls down heat lamps
];
function fbossAt(n) { return n % 5 === 0 ? FBOSSES[(n / 5 - 1) % 5] : null; }   // after wave 25 they come round again, tougher
function fryBossMesh(g, def, mat) {
  const k = def.fb, chrome = std(0xdfe6ee, 0.15, 1), dark = std(0x1c1c1f, 0.4, 0.6), gold = std(0xf2c21a, 0.25, 1);
  const add = (geo, m, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const o = mesh(geo, m, x, y, z, sx, sy, sz, g); o.rotation.x = rx; o.rotation.z = rz; o.castShadow = true; return o; };
  const tor = (r, t, m, y, x = 0, z = 0) => { const o = new T.Mesh(new T.TorusGeometry(r, t, 8, 26), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };
  if (k === 'hank') { // bolted to a giant pogo spring, crash helmet on
    for (let i = 0; i < 5; i++) tor(0.2, 0.035, chrome, 0.07 + i * 0.075); add(GEO.cyl, dark, 0, 0.02, 0, 0.32, 0.04, 0.32); add(GEO.cyl, dark, 0, 0.42, 0, 0.26, 0.05, 0.26);
    add(GEO.sphere, std(0xd8261c, 0.3, 0.3), 0, 1.78, -0.02, 0.3, 0.2, 0.31); add(GEO.cone, chrome, 0, 2.02, 0, 0.05, 0.2, 0.05); tor(0.3, 0.025, chrome, 1.72); tor(0.37, 0.05, std(0xf2c21a, 0.6, 0), 0.82);
  }
  if (k === 'baron') { // wrapped in foil, butter and sour cream on top, a bull's horns
    mat.metalness = 0.9; mat.roughness = 0.34;
    for (const sd of [-1, 1]) { add(GEO.cone, chrome, sd * 0.47, 1.28, 0.08, 0.085, 0.5, 0.085, 0, -sd * 1.05); add(GEO.sphere, dark, sd * 0.3, 1.16, 0.06, 0.1, 0.1, 0.1); }
    add(GEO.sphere, std(0xf8f6ee, 0.5, 0), 0, 1.5, 0, 0.26, 0.11, 0.26); add(GEO.box, std(0xffd84a, 0.35, 0), 0.03, 1.62, 0.02, 0.2, 0.07, 0.2, 0, 0.12);
    for (let i = 0; i < 7; i++) add(GEO.box, std(0x4caf3a, 0.5, 0), Math.cos(i * 2.2) * 0.16, 1.6, Math.sin(i * 2.2) * 0.16, 0.035, 0.02, 0.08).rotation.y = i;
  }
  if (k === 'mash') { // a heap of mash in a spreading puddle, gravy pooled on top, peas stuck in it
    const cream = std(0xf2ead8, 0.85, 0), gravy = glossy(0x5a3414), pea = std(0x5fae3a, 0.5, 0);
    add(GEO.sphere, cream, 0, 0.1, 0, 0.95, 0.16, 0.95); add(GEO.sphere, cream, 0.3, 0.25, -0.2, 0.45, 0.25, 0.45); add(GEO.sphere, cream, -0.35, 0.22, 0.1, 0.4, 0.22, 0.4);
    add(GEO.sphere, gravy, 0, 1.5, 0, 0.27, 0.07, 0.27); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; add(GEO.sphere, gravy, Math.cos(a) * 0.3, 1.32 - (i % 3) * 0.14, Math.sin(a) * 0.3 - 0.05, 0.05, 0.13, 0.04); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 2.2; add(GEO.sphere, pea, Math.cos(a) * 0.36, 0.7 + (i % 4) * 0.2, Math.sin(a) * 0.36, 0.05, 0.05, 0.05); }
  }
  if (k === 'root') { // gone to seed: pale sprouts all over it, a miner's lamp, and a pair of digging claws
    const sprout = std(0xd9c2e8, 0.6, 0), steel = std(0x8a96a8, 0.22, 1);
    for (let i = 0; i < 14; i++) { const a = 1.9 + i * 0.36, yy = 0.75 + (i % 5) * 0.2, r = 0.36 - Math.abs(yy - 0.95) * 0.12; add(GEO.cone, sprout, Math.cos(a) * r, yy, Math.sin(a) * r, 0.045, 0.3 + (i % 3) * 0.12, 0.045, Math.sin(a) * 1.1, -Math.cos(a) * 1.1); }
    add(GEO.box, dark, 0, 1.56, 0.12, 0.2, 0.09, 0.16); add(GEO.sphere, glow(0xffe27a, 3), 0, 1.56, 0.22, 0.06, 0.06, 0.03);
    for (const sd of [-1, 1]) { add(GEO.box, steel, sd * 0.52, 0.62, 0.22, 0.05, 0.3, 0.26, 0.5); for (let i = 0; i < 3; i++) add(GEO.cone, chrome, sd * 0.52, 0.5, 0.26 + i * 0.09, 0.03, 0.22, 0.03, 2.2); }
  }
  if (k === 'lord') { // a king: crown, cape, and a hover throne under him
    add(GEO.cyl, gold, 0, 1.72, 0, 0.25, 0.12, 0.25); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(GEO.cone, gold, Math.cos(a) * 0.23, 1.86, Math.sin(a) * 0.23, 0.045, 0.18, 0.045); add(GEO.sphere, glow(i % 2 ? 0xff2a1a : 0x3ad0ff, 2.5), Math.cos(a) * 0.255, 1.72, Math.sin(a) * 0.255, 0.025, 0.025, 0.025); }
    add(GEO.box, std(0xa0121a, 0.7, 0), 0, 0.85, -0.37, 0.85, 1.25, 0.04, 0.16); add(GEO.box, std(0xf6f2e8, 0.8, 0), 0, 1.46, -0.3, 0.9, 0.12, 0.1);
    add(GEO.cyl, dark, 0, 0.1, 0, 0.62, 0.1, 0.62); tor(0.62, 0.04, chrome, 0.1); tor(0.5, 0.03, glow(0xff8a2a, 2.4), 0.03);
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; add(GEO.cyl, dark, Math.cos(a) * 0.6, 0.05, Math.sin(a) * 0.6, 0.13, 0.16, 0.13); add(GEO.cyl, glow(0xffb347, 3), Math.cos(a) * 0.6, -0.04, Math.sin(a) * 0.6, 0.09, 0.02, 0.09); }
  }
}
/* ---------- things bosses leave in the world: shockwaves along the floor, and heat lamp strikes from the roof ---------- */
const fWaves = [], fZones = [], SHOCK_GEO = new T.TorusGeometry(1, 0.011, 6, 64), DISC_GEO = new T.CircleGeometry(1, 36);
function shockwave(x, y, z, max, dmg) {
  const m = new T.Mesh(SHOCK_GEO, new T.MeshBasicMaterial({ color: 0xd9641a, transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.set(x, y + 0.14, z); scene.add(m);
  fWaves.push({ m, x, y, z, r: 0.6, max, dmg, hit: false });
}
function heatLamp(x, z, r, delay, dmg) {
  x = clamp(x, -HX + 2, HX - 2); z = clamp(z, -HZ + 2, HZ - 2); const y = groundAt(x, z, P.y + 0.6), g = new T.Group(); g.position.set(x, y, z); scene.add(g);
  const disc = new T.Mesh(DISC_GEO, new T.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.12, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; disc.scale.setScalar(r); g.add(disc);
  const beam = new T.Mesh(GEO.cyl, new T.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })); beam.scale.set(r * 0.92, WALL_H, r * 0.92); beam.position.y = WALL_H / 2; g.add(beam);
  fZones.push({ g, disc, beam, x, y, z, r, t: delay, t0: delay, dmg, done: 0 });
}
function updateBossFx(dt) {
  if (stew.visible) { // it bubbles while the boss is alive, then drains away
    const s0 = stew.userData.s || 1;
    if (dogs.some(d => d.boss && d.state !== 'dying')) { if (Math.random() < dt * 9) drop(stew.position.x + rand(-0.8, 0.8) * s0, 0.08, stew.position.z + rand(-0.8, 0.8) * s0, 0, rand(1, 2.4), 0, 0xf7d267, 0.4, rand(0.05, 0.1), 12, 0); }
    else { const q = stew.userData.s = s0 - dt * 3; if (q <= 0.05) stew.visible = false; else stew.scale.set(q, 1, q); }
  }
  for (let i = fWaves.length - 1; i >= 0; i--) {
    const w = fWaves[i]; w.r += 13 * dt; w.m.scale.set(w.r, w.r, 5); w.m.material.opacity = 0.55 * Math.max(0, 1 - w.r / w.max);
    if (!w.hit && w.dmg > 0 && G.deadT <= 0 && Math.abs(Math.hypot(P.x - w.x, P.z - w.z) - w.r) < 0.7 && P.y - w.y < 0.8 && P.y - w.y > -1) { w.hit = true; hurtPlayer(w.dmg); }   // jump it
    if (w.r >= w.max) { scene.remove(w.m); w.m.material.dispose(); fWaves.splice(i, 1); }
  }
  for (let i = fZones.length - 1; i >= 0; i--) {
    const q = fZones[i]; q.t -= dt;
    if (!q.done) { const k = 1 - clamp(q.t / q.t0, 0, 1); q.disc.material.opacity = 0.1 + 0.3 * k * (0.7 + 0.3 * Math.sin(G.time * 30)); q.beam.material.opacity = 0.03 * k;
      if (q.t <= 0) { q.done = 1; q.t = 0.35; SFX.zap(); SFX.boom(); puff(q.x, q.y + 0.5, q.z, 0xff7a2a, 22, 8, 0.5, 0.22); if (G.deadT <= 0 && Math.hypot(P.x - q.x, P.z - q.z) < q.r && P.y > q.y - 1) hurtPlayer(q.dmg); } }
    else { q.beam.material.opacity = 0.55 * clamp(q.t / 0.35, 0, 1); q.disc.material.opacity = 0.4 * clamp(q.t / 0.35, 0, 1); if (q.t <= 0) { scene.remove(q.g); q.disc.material.dispose(); q.beam.material.dispose(); fZones.splice(i, 1); } }
  }
}
function fryBoss(d, dt) {
  const g = d.g, sc = d.sc, k = d.def.fb, dx = P.x - d.x, dz = P.z - d.z, dist = Math.hypot(dx, dz) || 0.001, ux = dx / dist, uz = dz / dist, enr = d.hp < d.maxHp * 0.5;
  d.flinch = Math.max(0, d.flinch - dt * 5); d.off = 0; d.arm = 1; g.visible = true; g.rotation.x = -d.flinch * 0.12; g.rotation.z = 0; g.scale.setScalar(sc);
  if (d.pt === undefined) { d.ph = 'idle'; d.pt = k === 'lord' ? 12 : k === 'root' ? 3 : k === 'hank' ? 6 : 1.2; d.t1 = 1; d.t2 = 3; d.t3 = 7; }
  if (enr && !d.mad && !d.def.mini) { d.mad = true; showMsg(d.name + ' IS FURIOUS', 2.2); SFX.roar(); }
  d.pt -= dt;
  const face = () => { g.rotation.y = Math.atan2(dx, dz); }, go = (ph, t) => { d.ph = ph; d.pt = t; };
  const touch = (r, dmg) => { if (dist < r && Math.abs(P.y - d.y) < d.h + 0.5) { d.atk -= dt; if (d.atk <= 0) { d.atk = 0.9; hurtPlayer(dmg); } } };
  const keepOut = () => { if (shieldUp()) zonePush(d, d.r); pitPush(d, d.r); };
  if (k === 'hank') { // ---- POGO PETE (mini boss, kept simple): he winds up for a long time, jumps to where you were standing, then sits still to get his breath back
    if (d.ph === 'jump') {
      const t = clamp(1 - d.pt / d.jd, 0, 1); d.x = lerp(d.j[0], d.j[2], t); d.z = lerp(d.j[1], d.j[3], t); d.y = lerp(d.j[4], d.j[5], t) + Math.sin(Math.PI * t) * 7; g.rotation.x = t * Math.PI * 2; g.scale.set(sc * 0.9, sc * 1.15, sc * 0.9);
      if (d.pt <= 0) { d.y = d.j[5]; g.rotation.x = 0; SFX.boom(); SFX.thump(); puff(d.x, d.y + 0.3, d.z, 0xffb347, 22, 8, 0.5, 0.22);
        if (Math.hypot(P.x - d.x, P.z - d.z) < d.r + 0.8 && Math.abs(P.y - d.y) < 2) hurtPlayer(d.dmg);   // only if he lands right on you
        go('idle', 9); }
    } else if (d.ph === 'crouch') {
      face(); const q = 0.72 + 0.05 * Math.sin(d.t * 40); g.scale.set(sc * 1.18, sc * q, sc * 1.18);
      if (d.pt <= 0) { const tg = { x: clamp(P.x, -HX + 3, HX - 3), z: clamp(P.z, -HZ + 3, HZ - 3) }; if (P.y < BAL_H - 1) { if (shieldUp()) zonePush(tg, d.r); pitPush(tg, d.r); }
        d.j = [d.x, d.z, tg.x, tg.z, d.y, groundAt(tg.x, tg.z, P.y + 0.6)]; d.jd = d.pt = 1.3; d.ph = 'jump'; SFX.jump(); tone('sine', 180, 620, 0.35, 0.12); }
    } else { face(); d.off = Math.abs(Math.sin(d.t * 4)) * 0.2; if (d.pt <= 0) go('crouch', 1.5); }
  } else if (k === 'baron') { // ---- BARON VON BAKED: the foil turns most damage; he charges in a straight line and is dazed (and soft) when he hits something
    d.arm = 0.3;
    if (d.ph === 'charge') {
      g.rotation.x = 0.3; const sp = (enr ? 31 : 24) * dt; d.x += d.cx * sp; d.z += d.cz * sp; d.off = Math.abs(Math.sin(d.t * 18)) * 0.25;
      if (Math.random() < 0.7) drop(d.x + rand(-1, 1), 0.2, d.z + rand(-1, 1), rand(-2, 2), rand(1, 3), rand(-2, 2), 0xd8d2c8, 0.5, 0.1, -1, 0);
      if (!d.gored && dist < d.r + 1.1 && P.y - d.y < d.h && P.y - d.y > -1) { d.gored = true; hurtPlayer(d.dmg * 1.6); P.vy = 9; P.ground = false; }
      let hit = Math.abs(d.x) > HX - d.r - 0.4 || Math.abs(d.z) > HZ - d.r - 0.4;
      for (const [px, pz, pr] of PILLARS) if (pr >= 0.9 && Math.hypot(d.x - px, d.z - pz) < pr + d.r * 0.7) hit = true;   // only walls and the big pillars stop him; he shoulders past anything smaller
      const zx = d.x, zz = d.z; if (shieldUp()) zonePush(d, d.r); if (zx !== d.x || zz !== d.z) hit = true; pitPush(d, d.r);
      if (hit) { d.x -= d.cx * 0.8; d.z -= d.cz * 0.8; SFX.boom(); SFX.crunch(); puff(d.x + d.cx * d.r, d.y + d.h * 0.5, d.z + d.cz * d.r, 0xdfe6ee, 30, 10, 0.5, 0.2); go('stun', enr ? 2.3 : 3.1); if (!d.told2) { d.told2 = true; showMsg('HE IS DAZED: HIT HIM NOW', 2.4); } }
      else if (d.pt <= 0) go('idle', 0.6);
    } else if (d.ph === 'stun') {
      d.arm = 2; g.rotation.z = Math.sin(d.t * 3) * 0.18; g.rotation.x = 0.1;
      if (Math.random() < dt * 16) { const a = d.t * 4 + rand(1); spark(d.x + Math.cos(a) * d.r, d.y + d.h + 0.3, d.z + Math.sin(a) * d.r, 0, 0, 0, 0xfff2a8, 0.4, 0.14, 0); }
      if (d.pt <= 0) { v1.set(d.x, d.y + d.h * 0.9, d.z); for (const o of [-0.3, 0, 0.3]) shoot(v1, 0xffc21a, d.dmg * 0.5, 14, o, 0.42); SFX.throw_(); go('idle', 0.8); }
    } else if (d.ph === 'aim') {
      face(); g.rotation.x = 0.16; d.off = Math.abs(Math.sin(d.t * 14)) * 0.12;
      if (Math.random() < dt * 20) drop(d.x + ux * d.r, d.y + d.h * 0.45, d.z + uz * d.r, ux * 3 + rand(-1, 1), rand(0.5, 2), uz * 3 + rand(-1, 1), 0xf2f2ee, 0.5, 0.09, -1.5, 0);
      if (d.pt <= 0) { let blk = false; for (const [px, pz, pr] of PILLARS) { if (pr < 0.9) continue; const t = (px - d.x) * ux + (pz - d.z) * uz; if (t > 0 && t < dist && Math.hypot(d.x + ux * t - px, d.z + uz * t - pz) < pr + d.r * 0.8) blk = true; }
        if (blk && (d.dodge = (d.dodge || 0) + 1) < 4) { d.sd = d.sd || (Math.random() < 0.5 ? 1 : -1); go('side', 0.9); }   // a pillar is in the way: step round it first
        else { d.dodge = 0; d.cx = ux; d.cz = uz; d.gored = false; go('charge', 2.4); SFX.roar(); } }
    } else if (d.ph === 'side') {
      face(); d.x += -uz * d.sd * 9 * dt; d.z += ux * d.sd * 9 * dt; d.off = Math.abs(Math.sin(d.t * 12)) * 0.2; if (d.pt <= 0) go('aim', 0.5);
    } else {
      face(); touch(d.r + 1, d.dmg);
      if (d.pt <= 0) { if (P.y > d.y + 3) { v1.set(d.x, d.y + d.h * 0.9, d.z); for (const o of [-0.4, -0.2, 0, 0.2, 0.4]) shoot(v1, 0xffc21a, d.dmg * 0.5, 15, o, 0.42); SFX.throw_(); go('idle', 1.6); } else go('aim', enr ? 0.7 : 1.1); }
    }
  } else if (k === 'mash') { // ---- MOTHER MASH (mini boss, kept simple): she just oozes slowly after you, and drops a couple of little ones along the way
    face(); const q = Math.sin(d.t * 3.2) * 0.07; g.scale.set(sc * (1 + q), sc * (1 - q), sc * (1 + q));
    if (dist > d.r + 0.6) { d.x += ux * 2 * dt; d.z += uz * 2 * dt; } keepOut(); touch(d.r + 0.7, d.dmg);
    if (Math.random() < dt * 6) drop(d.x + rand(-1, 1) * d.r, d.y + rand(0.3, 1) * d.h, d.z + rand(-1, 1) * d.r, rand(-0.5, 0.5), 0, rand(-0.5, 0.5), 0xf2ead8, 0.9, rand(0.06, 0.1), 12, 0);
    d.shed = d.shed ?? 0.66;
    if (d.hp / d.maxHp < d.shed && dogs.length < 45) { d.shed -= 0.33; SFX.pop(); puff(d.x, d.y + d.h * 0.5, d.z, 0xf2ead8, 20, 7, 0.5, 0.22); for (let n = 0; n < 2; n++) spawnDog(null, { at: { x: d.x, z: d.z, y: d.y }, def: MASHBIT }); }
  } else if (k === 'root') { // ---- OLD ROOTY: goes under the floor where nothing can touch him, hunts you, and bursts up beneath your feet
    if (d.ph === 'dig') { const t = clamp(1 - d.pt / 0.8, 0, 1); d.off = -d.h * 1.1 * t; g.rotation.y += dt * 10; for (let n = 0; n < 2; n++) drop(d.x + rand(-1.5, 1.5), 0.1, d.z + rand(-1.5, 1.5), rand(-3, 3), rand(3, 7), rand(-3, 3), 0x5a3f22, 0.6, rand(0.07, 0.13), 14, 0); if (d.pt <= 0) go('under', enr ? 2.2 : 3); }
    else if (d.ph === 'under' || d.ph === 'warn') {
      d.arm = 0; d.off = -d.h * 1.3; g.visible = false;
      if (d.ph === 'under') { const sp = (enr ? 13 : 10) * dt; if (dist > 0.6) { d.x += ux * sp; d.z += uz * sp; } keepOut();
        for (let n = 0; n < 2; n++) drop(d.x + rand(-0.9, 0.9), 0.05, d.z + rand(-0.9, 0.9), rand(-1.5, 1.5), rand(1.5, 4), rand(-1.5, 1.5), 0x5a3f22, 0.5, rand(0.06, 0.12), 14, 0);
        if (Math.random() < dt * 7) tone('sawtooth', 62, 44, 0.16, 0.09);
        if (d.pt <= 0 || dist < 0.8) go('warn', 0.6); }
      else { for (let n = 0; n < 3; n++) { const a = rand(6.28); drop(d.x + Math.cos(a) * 3.8, 0.05, d.z + Math.sin(a) * 3.8, 0, rand(2, 4.5), 0, 0xc9a56b, 0.4, 0.1, 10, 0); }
        if (d.pt <= 0) { go('erupt', 0.3); SFX.boom(); SFX.thump(); puff(d.x, 0.5, d.z, 0x8a6a3a, 40, 12, 0.7, 0.3); chunk(d.x, 0.5, d.z, 0x6b4a2a, 14, 9, 1.2);
          if (dist < 4.6 && P.y < 2.5) { hurtPlayer(d.dmg * 1.5); P.vy = 12; P.ground = false; }
          if (enr && dogs.length < 40) for (let n = 0; n < 3; n++) spawnDog('russet', { at: { x: d.x, z: d.z, y: 0 } }); } }
    }
    else if (d.ph === 'erupt') { d.off = -d.h * 1.1 * clamp(d.pt / 0.3, 0, 1); face(); if (d.pt <= 0) { go('up', enr ? 3.4 : 4.6); d.t1 = 0.6; } }
    else { face(); touch(d.r + 1, d.dmg); d.t1 -= dt;
      if (d.t1 <= 0 && shots.length < 60) { d.t1 = enr ? 0.75 : 1.0; d.sw = (d.sw || 0) + 1; v1.set(d.x, d.y + d.h * 0.6, d.z); for (let n = 0; n < 5; n++) shoot(v1, 0xe8cf9a, d.dmg * 0.45, 19, (n - 2) * 0.2 + Math.sin(d.sw * 1.7) * 0.1, 0.55); SFX.throw_(); }   // a fan of fries
      if (d.pt <= 0) go('dig', 0.8); }
  } else if (k === 'lord') { // ---- KING EDWARD THE FRIED: circles overhead out of reach, until his throne overheats and drops him on the floor
    if (d.ph === 'ground') {
      d.arm = 1.5; d.y = Math.max(0, d.y - dt * 12); face();
      if (d.y <= 0) { const sp = 3 * dt; if (dist > d.r + 0.8) { d.x += ux * sp; d.z += uz * sp; } keepOut(); touch(d.r + 1.1, d.dmg); }
      if (Math.random() < dt * 14) drop(d.x + rand(-1, 1) * d.r, d.y + 0.3, d.z + rand(-1, 1) * d.r, rand(-0.5, 0.5), rand(1.5, 3.5), rand(-0.5, 0.5), 0x24262a, 1.1, rand(0.1, 0.18), -1, 0);
      if (d.pt <= 0) { go('fly', enr ? 15 : 12); SFX.power(); }
    } else {
      d.y = Math.min(10, d.y + dt * 7); d.ang = (d.ang ?? 0) + dt * (enr ? 0.7 : 0.45); d.x = lerp(d.x, Math.sin(d.ang) * 26, dt * 1.5); d.z = lerp(d.z, Math.cos(d.ang) * 14 - 4, dt * 1.5);
      d.off = Math.sin(d.t * 2) * 0.3; g.rotation.z = Math.sin(d.t * 1.3) * 0.06; face();
      if (Math.random() < dt * 20) spark(d.x + rand(-1, 1) * d.r, d.y + d.off, d.z + rand(-1, 1) * d.r, 0, -6, 0, 0xffb347, 0.35, 0.12, 0);
      d.t1 -= dt; if (d.t1 <= 0 && shots.length < 70) { d.t1 = enr ? 0.55 : 0.85; v1.set(d.x, d.y + 0.3, d.z); shoot(v1, 0xffc21a, d.dmg * 0.3, 15, rand(-0.3, 0.3), 0.3); }   // hot oil
      d.t2 -= dt; if (d.t2 <= 0) { d.t2 = enr ? 3.2 : 4.6; tone('square', 880, 880, 0.12, 0.08); tone('square', 660, 660, 0.12, 0.08, 0.14); for (let n = 0; n < (enr ? 3 : 1); n++) heatLamp(P.x + (n ? rand(-7, 7) : 0), P.z + (n ? rand(-7, 7) : 0), 3.2, 1.25 + n * 0.25, d.dmg * 1.3); }
      d.t3 -= dt; if (d.t3 <= 0 && dogs.length < 30) { d.t3 = enr ? 8 : 12; SFX.pop(); for (let n = 0; n < (enr ? 3 : 2); n++) spawnDog('hot', { at: { x: d.x, z: d.z, y: 0 } }); }                      // drops live rounds
      if (d.pt <= 0) { go('ground', 6); SFX.zap(); if (!d.told2) { d.told2 = true; showMsg('HIS THRONE IS OVERHEATING: GET HIM WHILE HE IS DOWN', 3); } }
    }
  }
  if (d.y < 1 && d.arm !== 0 && !(k === 'hank' && d.ph === 'jump') && !(k === 'lord' && d.ph !== 'ground')) { // on the floor: slide round pillars, crates, cover and machines
    for (const [px, pz, pr] of PILLARS) { const ax = d.x - px, az = d.z - pz, a = Math.hypot(ax, az), min = pr + d.r * 0.6; if (a < min && a > 0.001) { d.x = px + ax / a * min; d.z = pz + az / a * min; } }
    for (const sf of SURF) { if (!sf.solid || !live(sf) || sf.h <= d.y + 0.6) continue; const m = d.r * 0.5; if (!inSurf(sf, d.x, d.z, m)) continue;
      const l = d.x - (sf.x0 - m), r = (sf.x1 + m) - d.x, n = d.z - (sf.z0 - m), f = (sf.z1 + m) - d.z, q = Math.min(l, r, n, f);
      if (q === l) d.x = sf.x0 - m; else if (q === r) d.x = sf.x1 + m; else if (q === n) d.z = sf.z0 - m; else d.z = sf.z1 + m;
      if (q === l || q === r) d.z += (dz >= 0 ? 1 : -1) * 4 * dt; else d.x += (dx >= 0 ? 1 : -1) * 4 * dt; }
  }
  d.x = clamp(d.x, -HX + d.r + 0.2, HX - d.r - 0.2); d.z = clamp(d.z, -HZ + d.r + 0.2, HZ - d.r - 0.2);
}
function update(dt) {
  G.time += dt;
  input.fire = input.fireM || input.fireT || keys.KeyV;
  input.alt = input.grabM || input.blastT || keys.KeyC;
  input.jump = input.jumpT || keys.Space;
  if (G.cine) { updateCine(dt); updateDogs(dt); updateCorpses(dt); updateCans(dt); return; }
  if (G.keyPhase) updateKey(dt);
  updateTut(dt);
  updateWave(dt); if (FRY) updateFry(dt);
  if (G.deadT <= 0) { updatePlayer(dt); updateFire(dt); }
  updateDogs(dt); updateShots(dt); updateBalls(dt); updateGlobs(dt); updateCorpses(dt); updateCans(dt);
  if (collapsing() && G.level === 'main' && G.deadT <= 0) updateCollapse(dt);
}
function animateWorld(now, dt) {
  const t = now / 1000; TIME.value = t;
  for (const r of anim.rings) {
    const z = (((r.off + t * r.spd) % r.len) + r.len) % r.len;
    r.m.position.z = -HZ + z; r.m.rotation.z = t * r.rot;
    r.m.scale.setScalar(0.6 + 0.4 * clamp(Math.min(z, r.len - z), 0, 1));
  }
  for (const s of anim.spin) s.m.rotation[s.ax || 'y'] = t * s.spd;
  if (beltLv()) BELT.tex.offset.y += dt * BELT.spd[beltLv()] / 1.4;
  { const hot = Math.min(1, SHRED.hot * 1.5), busy = SHRED.hot > 0 || paste.length > 0; SHRED.kick = Math.max(0, SHRED.kick - dt * 3);   // the grinder, the pump and the canner
    if (FRY) { // the oil shivers and spits; the ram slams forward and fries squeeze out of the grid when a potato lands in the crusher
      anim.pitBlood.position.y = -0.34 + Math.sin(t * 2.1) * 0.012; anim.press.position.z = -0.4 + Math.min(1, SHRED.kick * 1.6) * 1.0; anim.fbeltTex.offset.y -= dt * FBELT.spd / 1.4; anim.fryOut.scale.z = Math.max(0.01, Math.min(1, SHRED.kick * 1.4) * 0.5);
      if (Math.random() < dt * 5) drop(PIT.x + rand(-1.7, 1.7), -0.3, PIT.z + rand(-1.7, 1.7), 0, rand(0.5, 1.4), 0, 0xf7d267, 0.35, rand(0.02, 0.04), 12, 0);
      if (Math.random() < dt * 1.5) drop(PIT.x + rand(-1.5, 1.5), 0, PIT.z + rand(-1.5, 1.5), 0, rand(0.5, 1.1), 0, 0xe6e2da, 1.6, rand(0.08, 0.15), -0.5, 0);
    } else { SHRED.blood = Math.max(0, SHRED.blood - dt * 0.012); const b = SHRED.blood; anim.pitBlood.visible = b > 0.02; anim.pitBlood.position.y = -1.86 + b * 0.75; anim.pitBlood.scale.setScalar(1 + b * 0.06); anim.rollMat.color.setRGB(1, 1 - b * 0.8, 1 - b * 0.82); anim.rollMat.roughness = 0.16 - b * 0.08; }   // blood pools in the pit and coats the teeth, then slowly drains
    anim.pitGlow.material.color.setRGB(0.22 + hot * 1.9, 0.02 + hot * 0.25, 0.02); anim.piston.position.y = 1.5 + (busy ? Math.abs(Math.sin(t * 15)) * 0.28 : 0); anim.needle.rotation.z = busy ? -1.1 + Math.sin(t * 9) * 0.25 : 1.1;
    anim.canLight.material.color.setRGB(0.17 + SHRED.kick * 2, 1 + SHRED.kick, 0.53 + SHRED.kick * 2); updatePaste(dt);
    if (busy && !FRY && Math.random() < dt * 9) drop(PIT.x + rand(-1.6, 1.6), -0.3, PIT.z + rand(-0.8, 0.8), 0, rand(0.6, 1.6), 0, 0x5a1014, 1.1, rand(0.05, 0.1), -0.6, 0); }   // a red mist hanging over the pit
  for (const p of anim.puffs || []) { p.m.position.x = p.x + Math.sin(t * 0.13 + p.ph) * 1.6; p.m.position.y = p.y + Math.sin(t * 0.21 + p.ph * 2) * 0.3; }
  if (anim.giants) { for (const g of anim.giants) { const b = Math.sin(t * g.spd + g.ph); g.B.scale.set(1 + b * 0.022, 1 + b * 0.035, 1 + b * 0.03); } const fl = 3.6 + Math.sin(t * 2.3) * 0.9 + (Math.random() < 0.02 ? -2 : 0); for (const e of anim.giantEyes) e.material.color.setRGB(fl, fl * 0.07, fl * 0.03); }   // slow breathing; the eyes smoulder
  for (const f of anim.fans) f.rotation.z = t * 3; anim.mist.forEach((m, i) => { m.offset.x = t * 0.012 * (i ? -1 : 1); m.offset.y = t * 0.006; });
  dust.position.y = Math.sin(t * 0.13) * 0.6; dust.rotation.y = Math.sin(t * 0.021) * 0.06; matFinal.uniforms.time.value = t % 17;
  for (const s of anim.bob) s.m.position.y = s.y + Math.sin(t * 0.8 + s.ph) * 0.12;
  for (const r of anim.rollers) r.m.rotation[r.ax || 'x'] += dt * r.dir * ((r.k || 1.5) + SHRED.hot * (r.k ? 45 : 20));
  // the sell-zone shield drops and the lights dim when a wave ends
  const up = shieldUp();
  shieldOp = lerp(shieldOp, up ? 1 : 0, dt * 3);
  for (const m of anim.zoneShields) { m.visible = shieldOp > 0.02; m.material.uniforms.op.value = shieldOp * (0.9 + 0.1 * Math.sin(t * 9)); }
  anim.signLocked.visible = up; anim.signOpen.visible = !up && G.state !== 'title';
  lum = lerp(lum, G.state === 'play' && G.inBreak && G.level === 'main' && !G.cine ? 0.6 : 1, dt * 1.5);
  G.flicker = Math.max(0, (G.flicker || 0) - dt); const fl = G.flicker > 0 && Math.sin(t * 37) + Math.sin(t * 11.3) > 0.2 ? 0.5 : 1; if (G.flicker > 0 && Math.random() < dt * 5) SFX.zap();
  const ex = (FRY && G.level === 'main' ? 0.82 : 1.05) * lum * fl; matFinal.uniforms.exposure.value = ex; renderer.toneMappingExposure = ex;   // the white room needs less exposure
  anim.covers.position.y = lerp(anim.covers.position.y, coversOn ? 0 : -3.3, dt * 2.5); anim.covers.visible = anim.covers.position.y > -3.2;
  const bossUp = dogs.some(d => d.boss) && !(G.cine && G.cine.kind === 'end'), tn = matFinal.uniforms.tint.value;   // everything goes red while a boss is alive
  const red = collapsing() && G.state === 'play' && !(G.cine && G.cine.kind === 'end'), pulse = red ? 0.06 * Math.sin(t * 3.2) : 0;
  tn.set(lerp(tn.x, red ? 1.5 + pulse * 2 : bossUp ? 1.16 : 1, dt * 2), lerp(tn.y, red ? 0.5 : bossUp ? 0.8 : 1, dt * 2), lerp(tn.z, red ? 0.46 : bossUp ? 0.84 : 1, dt * 2));
  if (hatch.visible && !dogs.some(d => d.state === 'rise')) hatch.visible = false;
  // broken lights flicker and spit sparks as the place falls apart
  for (const b of anim.bars) { if (b.cone) { b.cone.visible = b.m.visible; b.pool.visible = false; } } for (const b of anim.bars) b.m.visible = (b.die > envStage || Math.sin(t * 31 + b.ph) + Math.sin(t * 7.3 + b.ph * 2) > (b.die === envStage ? 0.2 : 1.6)) && !(G.flicker > 0 && Math.sin(t * 43 + b.ph * 3) > -0.1);
  anim.sparkT -= dt;
  if (anim.sparkT <= 0 && envStage > 0 && G.level === 'main') {
    anim.sparkT = rand(0.6, Math.max(1.2, 3.5 - envStage * 0.3));
    const dead = anim.bars.filter(b => b.die <= envStage), b = dead[Math.floor(rand(dead.length))];
    if (b) puff(b.m.position.x + rand(-0.4, 0.4), WALL_H - 0.4, b.m.position.z + rand(-3, 3), Math.random() < 0.5 ? 0xffb347 : 0x9fe8ff, 8, 3, 0.9, 0.09, 14);
  }
  for (const s of anim.outerShields) s.visible = envStage < 5 || Math.sin(t * 23) + Math.sin(t * 5.1) > -1.75 + (8 - envStage) * 0.1;
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = clamp(raw, 0, 0.05); last = now;
  if (G.state === 'title') {
    const t = now / 5000; camera.position.set(Math.sin(t) * 24, 11, 2 + Math.cos(t) * 14); camera.lookAt(0, 5, 0); vm.visible = false; suckVM.visible = false;
  } else if (G.state === 'play' && !G.paused && !G.treeOpen && !G.picking) { if (G.hitstop > 0) G.hitstop -= raw; else update(dt); watchFps(raw); }
  if (G.state !== 'title') updateHud(dt);
  updateParts(dt); updateDrops(dt); updateSplats(dt); updateChunks(dt); updateJunk(dt); updateLoose(dt); updatePools(dt); animateWorld(now, dt);
  for (const m of tracers) if (m.life > 0) { m.life -= dt; if (m.life <= 0) m.visible = false; }
  renderFrame();
}
applyStage();
requestAnimationFrame(frame);

if (params.has('autostart')) { // test hook: index.html?autostart&wave=5&money=999&weapon=3
  G.noSave = true; begin(true); G.wave = +params.get('wave') || 1; G.money = +params.get('money') || 0; applyStage(); setCovers(false); refreshBreak();
  if (!params.has('break')) startWave();
  if (params.has('tree')) { G.inBreak = true; clearDogs(); G.spawnQ = []; openTree(); }
  if (params.has('yaw')) P.yaw = +params.get('yaw');
  if (params.has('pitch')) P.pitch = +params.get('pitch');
  if (params.has('px')) { P.x = +params.get('px'); P.z = +params.get('pz') || 0; P.y = groundAt(P.x, P.z, 99); }
  if (params.has('fire')) keys.KeyV = true;
  if (params.has('grab')) { P.sucker = true; syncSucker(); }
  if (params.has('fwd')) keys.KeyW = true;
  if (params.has('reload')) { P.ammo = 0; }
  if (params.has('vac')) { U.vac = +params.get('vac'); buildSucker(); }
  syncCollapse(); setSong(G.inBreak ? calmSong() : M.name);
  if (params.has('endwave')) { clearDogs(); G.spawnQ = []; G.countdown = 0; update(1 / 60); }
  if (params.has('dmg')) { U.dmg = +params.get('dmg'); U.health = 8; P.hp = maxHp(); }
  if (params.has('quake')) { G.wave = 21; G.inBreak = true; clearDogs(); G.spawnQ = []; startQuake(); for (let i = 0, n = (+params.get('quake') || 0) * 60; i < n; i++) { update(1 / 60); animateWorld(i * 16.7, 1 / 60); } }
  if (params.has('cantest')) { for (let i = 0; i < 9; i++) spawnCan(-1.6 + (i % 3) * 0.9, 0.4, 17.2 + Math.floor(i / 3) * 0.7, 0, 0, 0, 5, i % 3 === 0, false, i % 3 === 1); for (let i = 0; i < 3; i++) spawnCorpse(-2 + i * 1.6, 1, 14.6, 0, 0, 0, 0.9, 0xc9a56b, 5, i === 0, i === 1); G.inBreak = true; for (let i = 0; i < 90; i++) update(1 / 60); }
  if (params.has('rstest')) { for (let i = 0; i < 360; i++) update(1 / 60); restartNow(); }
  if (params.has('mtest')) { setMouse(true); }
  if (params.has('u')) { for (const kv of params.get('u').split(',')) { const [k, v] = kv.split(':'); if (k in U) U[k] = +v; else if (k === 'special') G.special = v; else G.cards[k] = +v; } syncAbilities(); P.hp = maxHp(); }
  if (params.has('exit')) { G.money = COST; G.inBreak = true; clearDogs(); G.spawnQ = []; P.x = 0; P.z = HZ - 3; P.y = BAL_H; interact(); for (let i = 0, n = (+params.get('exit') || 0) * 60; i < n; i++) update(1 / 60); }
  if (params.has('intro') && G.cine) { const c = G.cine, q = params.get('intro').split(',').map(Number); if (q[0] === 20) finishIntro(); else if (q[0] === 6) { c.s = 5; c.st = 3.05; } else if (q[0] === 12) { c.s = 11; c.st = 8.85; I0(); } else if (q[0] === 11) { c.s = 10; c.st = 4.59; c.w1 = c.w2 = true; } else { c.s = q[0]; c.st = 0; } if (q[0] === 71) { c.s = 7; c.st = (q[2] || 0) * 3.7; q[1] = 0.2; } for (let i = 0, n = (q[1] || 0) * 60; i < n; i++) { update(1 / 60); updateDrops(1 / 60); } }
  if (params.has('keyc')) { enterBossRoom(); G.isFinal = true; G.inBreak = false; G.keyPos = { x: 0, z: -8 }; endWave(); for (let i = 0, n = (+params.get('keyc') || 0) * 60; i < n; i++) { update(1 / 60); updateDrops(1 / 60); } }
  if (params.has('endc')) { enterBossRoom(); G.inBreak = true; G.keyPhase = 2; P.x = 0; P.y = 0; P.z = -HZ + 4; for (let i = 0, n = (+params.get('endc') || 0) * 60; i < n; i++) update(1 / 60); }
  if (params.has('dmg')) { U.dmg = +params.get('dmg'); U.health = 8; P.hp = maxHp(); }
  if (params.has('tut')) { G.wave = 1; startTutorial(); G.tut.step = +params.get('tut') || 0; updateTut(0); }
  for (let i = 0, n = (+params.get('sim') || 0) * 60; i < n; i++) {
    if (params.has('shredtest') && i % 50 === 0 && i < 60 * +params.get('shredtest')) spawnCorpse(PIT.x + rand(-0.8, 0.8), 2.5, PIT.z, 0, 0, 0, 1, 0xc9543e, 5, false, false);
    if (params.has('bot') && !G.cine) { // fight, suck up the bodies, feed the shredder, then sell once the shield drops
      keys.KeyV = keys.KeyC = keys.KeyW = false;
      if (G.keyPhase === 1 || G.keyPhase === 2) { const tx = G.keyPhase === 1 ? keyObj.position.x : 0, tz = G.keyPhase === 1 ? keyObj.position.z : -HZ + 2; P.yaw = Math.atan2(-(tx - P.x), -(tz - P.z)); keys.KeyW = true; update(1 / 60); continue; }
      if (!G.inBreak && dogs.length + G.spawnQ.length) { P.sucker = false; keys.KeyV = true; const d = dogs.find(q => q.state === 'walk'); if (d) { P.yaw = Math.atan2(-(d.x - P.x), -(d.z - P.z)); P.pitch = Math.atan2(d.y + d.h * 0.55 - P.y - 1.7, Math.hypot(d.x - P.x, d.z - P.z)); keys.KeyW = Math.hypot(d.x - P.x, d.z - P.z) > 2; } }
      else if (corpses.some(c => c.rest) && P.carry.length < VAC_CAP[U.vac]) { const c = corpses.find(q => q.rest); P.sucker = true; keys.KeyV = true; P.yaw = Math.atan2(-(c.x - P.x), -(c.z - P.z)); keys.KeyW = Math.hypot(c.x - P.x, c.z - P.z) > 2; }
      else if (P.carry.some(c => !c.k)) { P.sucker = true; const dx = SHRED.x - P.x, dz = SHRED.z - 3 - P.z; P.yaw = Math.atan2(-(SHRED.x - P.x), -(SHRED.z - P.z)); P.pitch = -0.2; if (Math.hypot(dx, dz) > 4) keys.KeyW = true; else keys.KeyC = true; }
      else if (G.inBreak && cans.length && !P.carry.length) { const c = cans[0]; if (P.z < 16.5) { P.x = 5; P.z = 17.5; } P.sucker = true; keys.KeyV = true; P.yaw = Math.atan2(-(c.x - P.x), -(c.z - P.z)); P.pitch = -0.3; keys.KeyW = Math.hypot(c.x - P.x, c.z - P.z) > 2.5; }
      else if (P.carry.length) { P.sucker = true; P.x = 4; P.z = 18; P.yaw = Math.atan2(-(HOLE.x - P.x), -(HOLE.z - P.z)); P.pitch = 0.2; keys.KeyC = true; }
    }
    update(1 / 60); if (params.has('reload') && i === 0) startReload();
  }
  if (params.has('bot')) keys.KeyV = keys.KeyC = false;
  if (params.has('rp')) { startReload(); P.reload = P.reloadMax * (1 - +params.get('rp')); updatePlayer(0); }
  keys.KeyW = false;
  if (params.has('cans')) { setBossLabel('BIG FRANK'); for (let i = 0; i < 7; i++) { spawnCan(-1.5 + i * 0.5, 0.17, 4.2, 0, 0, 0, 5, i > 3); const c = cans[cans.length - 1]; c.rest = true; c.rx = i === 3 ? 1.57 : 0; c.rz = 0; } updateCans(0); }
  if (params.has('tp')) { const q = params.get('tp').split(',').map(Number); P.x = q[0]; P.z = q[1]; P.yaw = q[2]; P.y = groundAt(P.x, P.z, 99); }
  if (params.has('look')) { P.pitch = +params.get('look'); P.sucker = false; syncSucker(); updatePlayer(0); for (let i = 0; i < 40; i++) updateSplats(0.05); }
  if (params.has('musictest')) { try { let n = 0; for (const k in ORCH) for (let i = 0; i < 128; i++) { playOrch(ORCH[k], i, A.ctx.currentTime + 0.2 + i * 0.01, 15 / ORCH[k].bpm); n++; } $('err').textContent += 'music ok ' + n + ' steps, ctx ' + A.ctx.state + '\n'; } catch (e) { $('err').textContent += 'MUSIC ERROR ' + e.message + '\n'; } }
  if (params.has('warm')) for (let i = 0; i < 80; i++) animateWorld(performance.now(), 0.05);
  if (DEBUG) $('err').textContent += 'wave ' + G.wave + ' stage ' + envStage + ' break ' + G.inBreak + ' P ' + [P.x, P.y, P.z].map(v => v.toFixed(2)).join(' ') + ' hp ' + P.hp.toFixed(0) + ' $' + G.money + ' dogs ' + dogs.length + ' corpses ' + corpses.length + ' cans ' + cans.length + ' carry ' + P.carry.length + ' kills ' + G.kills + ' sold ' + G.sold + ' level ' + G.level + ' key ' + G.keyPhase + ' up ' + dogs.filter(q => q.y > 6.5).length + ' loose ' + loose.length + ' collapse ' + collapsing() + ' cine ' + (G.cine ? (G.cine.kind || 'boss') + ' ' + G.cine.t.toFixed(1) : '-') + '\n';
  window.__game = { G, P, U, dogs, cans, corpses, input };
}
})();
